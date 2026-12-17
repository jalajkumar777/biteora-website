import { z } from "zod";
import { nanoid } from "nanoid";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { createNotification } from "../helpers/createNotification";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("accept"), applicationId: z.coerce.number().int().positive() }),
  z.object({ action: z.literal("issue_arrival_otp"), bookingId: z.coerce.number().int().positive() }),
  z.object({ action: z.literal("verify_arrival"), bookingId: z.coerce.number().int().positive(), code: z.string().regex(/^\\d{6}$/) }),
  z.object({ action: z.literal("start"), bookingId: z.coerce.number().int().positive() }),
  z.object({ action: z.literal("finish"), bookingId: z.coerce.number().int().positive() }),
  z.object({ action: z.literal("confirm"), bookingId: z.coerce.number().int().positive() }),
  z.object({ action: z.literal("cancel"), bookingId: z.coerce.number().int().positive(), reason: z.string().trim().max(500).default("") }),
  z.object({ action: z.literal("dispute"), bookingId: z.coerce.number().int().positive(), reason: z.string().trim().min(10).max(1000) }),
]);

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const eligibility = await db.selectFrom("users").select("adultVerified").where("id", "=", user.id).executeTakeFirst();
    if (!eligibility?.adultVerified) return Response.json({ error: "Adult eligibility review is required before booking." }, { status: 403 });
    const input = schema.parse(await request.json());

    if (input.action === "issue_arrival_otp") {
      const booking = await db.selectFrom("jljBookings").select(["id", "employerUserId", "status", "arrivalVerifiedAt"]).where("id", "=", String(input.bookingId)).executeTakeFirst();
      if (!booking || String(booking.employerUserId) !== String(user.id)) return Response.json({ error: "Only this booking's employer can issue the arrival code." }, { status: 403 });
      if (booking.status !== "confirmed" || booking.arrivalVerifiedAt) return Response.json({ error: "Arrival code is available only before arrival is verified." }, { status: 409 });
      const random = new Uint32Array(1); crypto.getRandomValues(random);
      const code = String(random[0] % 1000000).padStart(6, "0");
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code));
      const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
      await db.updateTable("jljBookings").set({ arrivalOtpHash: hash, arrivalOtpExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), arrivalOtpAttempts: 0, updatedAt: new Date() }).where("id", "=", booking.id).execute();
      return Response.json({ ok: true, code, expiresInHours: 24, message: "Share this one-time code with the assigned worker only when they arrive." });
    }

    if (input.action === "verify_arrival") {
      const booking = await db.selectFrom("jljBookings").select(["id", "workerUserId", "employerUserId", "status", "arrivalOtpHash", "arrivalOtpExpiresAt", "arrivalOtpAttempts", "arrivalVerifiedAt", "dealCode"]).where("id", "=", String(input.bookingId)).executeTakeFirst();
      if (!booking || String(booking.workerUserId) !== String(user.id)) return Response.json({ error: "Only the assigned worker can confirm arrival." }, { status: 403 });
      if (booking.status !== "confirmed" || booking.arrivalVerifiedAt) return Response.json({ error: "This booking is not waiting for arrival verification." }, { status: 409 });
      if (!booking.arrivalOtpHash || !booking.arrivalOtpExpiresAt || new Date(booking.arrivalOtpExpiresAt).getTime() < Date.now()) return Response.json({ error: "Arrival code is missing or expired. Ask the employer to generate a new code." }, { status: 410 });
      if (booking.arrivalOtpAttempts >= 5) return Response.json({ error: "Too many incorrect attempts. Ask the employer to issue a new code." }, { status: 429 });
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input.code));
      const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
      if (hash !== booking.arrivalOtpHash) {
        await db.updateTable("jljBookings").set({ arrivalOtpAttempts: booking.arrivalOtpAttempts + 1 }).where("id", "=", booking.id).execute();
        return Response.json({ error: "Incorrect arrival code." }, { status: 400 });
      }
      await db.updateTable("jljBookings").set({ arrivalVerifiedAt: new Date(), arrivalOtpHash: null, arrivalOtpExpiresAt: null, arrivalOtpAttempts: 0, updatedAt: new Date() }).where("id", "=", booking.id).execute();
      await createNotification({ userId: booking.employerUserId, type: "booking", title: "Worker arrival confirmed", body: `Arrival verified for Deal ${booking.dealCode}.` });
      return Response.json({ ok: true, message: "Arrival verified. You can now start the work." });
    }

    if (input.action === "accept") {
      const result = await db.transaction().execute(async (trx) => {
        const app = await trx.selectFrom("jljApplications")
          .innerJoin("jljJobs", "jljApplications.jobId", "jljJobs.id")
          .innerJoin("jljWorkerProfiles", "jljApplications.workerProfileId", "jljWorkerProfiles.id")
          .select(["jljApplications.id as applicationId", "jljApplications.status as applicationStatus", "jljApplications.workerProfileId as workerProfileId", "jljJobs.id as jobId", "jljJobs.ownerUserId as employerUserId", "jljJobs.payAmount as payAmount", "jljJobs.status as jobStatus", "jljJobs.paymentStatus as paymentStatus", "jljJobs.moderationStatus as moderationStatus", "jljJobs.workersNeeded as workersNeeded", "jljWorkerProfiles.userId as workerUserId", "jljWorkerProfiles.availability as workerAvailability"])
          .where("jljApplications.id", "=", String(input.applicationId)).executeTakeFirst();
        if (!app) throw new Error("Application not found.");
        if (String(app.employerUserId) !== String(user.id)) throw new Error("Only the job owner can accept this application.");
        if (!app.workerUserId) throw new Error("Worker account is not linked to this profile.");
        if (String(app.workerUserId) === String(user.id)) throw new Error("You cannot book yourself.");
        if (app.applicationStatus !== "pending" || app.jobStatus !== "open" || app.moderationStatus !== "approved") throw new Error("This application or job is no longer available.");
        if (app.workerAvailability !== "Available") throw new Error("This worker is currently unavailable or has not set availability to Available.");
        if (!app.payAmount || Number(app.payAmount) <= 0) throw new Error("The agreed work amount is missing.");
        const worker = await trx.selectFrom("users").select("adultVerified").where("id", "=", Number(app.workerUserId)).executeTakeFirst();
        if (!worker?.adultVerified) throw new Error("Worker adult eligibility review is required.");
        await trx.selectFrom("jljJobs").select("id").where("id", "=", app.jobId).forUpdate().executeTakeFirst();
        const currentBookings = await trx.selectFrom("jljBookings").select(({ fn }) => fn.countAll<number>().as("count")).where("jobId", "=", app.jobId).where("status", "!=", "cancelled").executeTakeFirst();
        if (Number(currentBookings?.count ?? 0) >= app.workersNeeded) throw new Error("All worker positions for this job have already been filled.");
        const booking = await trx.insertInto("jljBookings").values({
          dealCode: `JLJ-${nanoid(8).toUpperCase()}`,
          jobId: app.jobId,
          applicationId: app.applicationId,
          employerUserId: String(app.employerUserId),
          workerUserId: String(app.workerUserId),
          workerProfileId: app.workerProfileId,
          agreedPay: String(app.payAmount),
          status: "confirmed",
        }).returning(["id", "dealCode", "status", "agreedPay"]).executeTakeFirstOrThrow();
        await trx.updateTable("jljApplications").set({ status: "accepted" }).where("id", "=", app.applicationId).execute();
        const bookedCount = Number(currentBookings?.count ?? 0) + 1;
        await trx.updateTable("jljJobs").set({ status: bookedCount >= app.workersNeeded ? "filled" : "open" }).where("id", "=", app.jobId).execute();
        await trx.updateTable("jljWorkerProfiles").set({ availability: "Busy" }).where("id", "=", app.workerProfileId).execute();
        return { booking, employerUserId: app.employerUserId, workerUserId: app.workerUserId };
      });
      await createNotification({ userId: result.workerUserId, type: "booking", title: "You have a confirmed JLJ deal", body: `Deal ${result.booking.dealCode} is confirmed. Open your dashboard for details.` });
      return Response.json({ booking: result.booking, message: "Deal confirmed. Share details only through the booking chat." }, { status: 201 });
    }

    const booking = await db.selectFrom("jljBookings").selectAll().where("id", "=", String(input.bookingId)).executeTakeFirst();
    if (!booking) return Response.json({ error: "Booking not found." }, { status: 404 });
    const isEmployer = String(booking.employerUserId) === String(user.id);
    const isWorker = String(booking.workerUserId) === String(user.id);
    if (!isEmployer && !isWorker) return Response.json({ error: "You are not a participant in this booking." }, { status: 403 });

    if (input.action === "start") {
      if (!isWorker || booking.status !== "confirmed") return Response.json({ error: "Only the assigned worker can start a confirmed booking." }, { status: 409 });
      if (!booking.arrivalVerifiedAt) return Response.json({ error: "Confirm your arrival with the employer's one-time code before starting work." }, { status: 409 });
      await db.updateTable("jljBookings").set({ status: "in_progress", startedAt: new Date(), updatedAt: new Date() }).where("id", "=", booking.id).execute();
    } else if (input.action === "finish") {
      if (!isWorker || booking.status !== "in_progress") return Response.json({ error: "Only the assigned worker can mark work finished after starting it." }, { status: 409 });
      await db.updateTable("jljBookings").set({ status: "awaiting_employer_confirmation", workerFinishedAt: new Date(), updatedAt: new Date() }).where("id", "=", booking.id).execute();
    } else if (input.action === "confirm") {
      if (!isEmployer || booking.status !== "awaiting_employer_confirmation") return Response.json({ error: "Only the employer can confirm work marked finished by the worker." }, { status: 409 });
      await db.updateTable("jljBookings").set({ status: "completed", employerConfirmedAt: new Date(), updatedAt: new Date() }).where("id", "=", booking.id).execute();
      const otherActive = await db.selectFrom("jljBookings").select("id").where("workerUserId", "=", booking.workerUserId).where("id", "!=", booking.id).where("status", "in", ["confirmed", "in_progress", "awaiting_employer_confirmation", "disputed"]).executeTakeFirst();
      await db.updateTable("jljWorkerProfiles").set({ availability: otherActive ? "Busy" : "Available" }).where("userId", "=", booking.workerUserId).execute();
    } else if (input.action === "cancel") {
      if (booking.status !== "confirmed") return Response.json({ error: "Only a booking that has not started can be cancelled here. Contact support for other cases." }, { status: 409 });
      await db.updateTable("jljBookings").set({ status: "cancelled", cancelledAt: new Date(), cancellationReason: input.reason, updatedAt: new Date() }).where("id", "=", booking.id).execute();
      await db.updateTable("jljApplications").set({ status: "cancelled" }).where("id", "=", booking.applicationId).execute();
      const job = await db.selectFrom("jljJobs").select(["workersNeeded"]).where("id", "=", booking.jobId).executeTakeFirst();
      const remaining = await db.selectFrom("jljBookings").select(({ fn }) => fn.countAll<number>().as("count")).where("jobId", "=", booking.jobId).where("status", "!=", "cancelled").executeTakeFirst();
      if (Number(remaining?.count ?? 0) < Number(job?.workersNeeded ?? 1)) await db.updateTable("jljJobs").set({ status: "open" }).where("id", "=", booking.jobId).execute();
      const otherActive = await db.selectFrom("jljBookings").select("id").where("workerUserId", "=", booking.workerUserId).where("id", "!=", booking.id).where("status", "in", ["confirmed", "in_progress", "awaiting_employer_confirmation", "disputed"]).executeTakeFirst();
      await db.updateTable("jljWorkerProfiles").set({ availability: otherActive ? "Busy" : "Available" }).where("userId", "=", booking.workerUserId).execute();
    } else if (input.action === "dispute") {
      if (["completed", "cancelled"].includes(booking.status)) return Response.json({ error: "This booking is closed. Contact support to request a review." }, { status: 409 });
      await db.updateTable("jljBookings").set({ status: "disputed", disputeReason: input.reason, updatedAt: new Date() }).where("id", "=", booking.id).execute();
    }
    const updated = await db.selectFrom("jljBookings").select(["id", "dealCode", "status", "agreedPay", "updatedAt"]).where("id", "=", booking.id).executeTakeFirst();
    const otherUserId = isEmployer ? booking.workerUserId : booking.employerUserId;
    await createNotification({ userId: otherUserId, type: "booking", title: "JLJ deal updated", body: `Deal ${booking.dealCode} status is now ${updated?.status ?? "updated"}.` });
    return Response.json({ booking: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Booking action failed.";
    return Response.json({ error: message }, { status: 400 });
  }
}
