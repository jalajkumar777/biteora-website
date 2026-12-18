import { z } from "zod";
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { createNotification } from "../../helpers/createNotification";

const schema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("job"), id: z.coerce.number().int().positive(), decision: z.enum(["approve", "reject"]) }),
  z.object({ kind: z.literal("adult"), id: z.coerce.number().int().positive(), decision: z.literal("approve") }),
  z.object({ kind: z.literal("support"), id: z.coerce.number().int().positive(), decision: z.enum(["in_progress", "resolve", "close"]) }),
  z.object({ kind: z.literal("review"), id: z.coerce.number().int().positive(), decision: z.enum(["approve", "reject"]) }),
]);

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    if (user.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });
    const input = schema.parse(await request.json());
    if (input.kind === "adult") {
      return Response.json({ error: "Adult eligibility cannot be approved from this basic admin screen. A documented, privacy-preserving legal review process must be completed first." }, { status: 409 });
    }
    if (input.kind === "support") {
      const status = input.decision === "resolve" ? "resolved" : input.decision === "close" ? "closed" : "in_progress";
      const ticket = await db.updateTable("jljSupportTickets").set({ status, updatedAt: new Date(), closedAt: status === "closed" || status === "resolved" ? new Date() : null }).where("id", "=", String(input.id)).returning(["id", "ticketCode", "status"]).executeTakeFirst();
      if (!ticket) return Response.json({ error: "Support ticket not found." }, { status: 404 });
      return Response.json({ ok: true, ticket });
    }
    if (input.kind === "review") {
      const review = await db.updateTable("jljReviews").set({ moderationStatus: input.decision === "approve" ? "visible" : "hidden" }).where("id", "=", String(input.id)).returning(["id", "moderationStatus"]).executeTakeFirst();
      if (!review) return Response.json({ error: "Review not found." }, { status: 404 });
      return Response.json({ ok: true, review });
    }
    const job = await db.selectFrom("jljJobs").select(["id", "paymentStatus"]).where("id", "=", String(input.id)).executeTakeFirst();
    if (!job) return Response.json({ error: "Job not found" }, { status: 404 });
    await db.updateTable("jljJobs").set({ moderationStatus: input.decision === "approve" ? "approved" : "rejected", status: input.decision === "approve" ? "open" : "rejected", publishedAt: input.decision === "approve" ? new Date() : null }).where("id", "=", String(input.id)).execute();
    if (input.decision === "approve") {
      const approvedJob = await db.selectFrom("jljJobs").select(["id", "title", "workArea", "workType", "locationLat", "locationLng", "approximateRadiusKm", "skills"]).where("id", "=", String(input.id)).executeTakeFirst();
      if (approvedJob) {
        const profiles = await db.selectFrom("jljWorkerProfiles").innerJoin("users", "jljWorkerProfiles.userId", "users.id")
          .select(["jljWorkerProfiles.userId", "jljWorkerProfiles.skills", "jljWorkerProfiles.availability", "jljWorkerProfiles.locationLat", "jljWorkerProfiles.locationLng", "jljWorkerProfiles.radiusKm", "jljWorkerProfiles.preferredArea"])
          .where("jljWorkerProfiles.availability", "=", "Available").where("users.adultVerified", "=", true).limit(500).execute();
        const radians = (n: number) => n * Math.PI / 180;
        const distanceKm = (a: number, b: number, c: number, d: number) => { const dLat = radians(c-a); const dLng = radians(d-b); const h = Math.sin(dLat/2)**2 + Math.cos(radians(a))*Math.cos(radians(c))*Math.sin(dLng/2)**2; return 6371 * 2 * Math.asin(Math.sqrt(h)); };
        const matched = profiles.filter(profile => {
          if (approvedJob.workType === "remote") return true;
          if (approvedJob.locationLat !== null && approvedJob.locationLng !== null && profile.locationLat !== null && profile.locationLng !== null) {
            const distance = distanceKm(Number(approvedJob.locationLat), Number(approvedJob.locationLng), Number(profile.locationLat), Number(profile.locationLng));
            return distance <= Math.min(Number(profile.radiusKm || 5), Number(approvedJob.approximateRadiusKm || 5));
          }
          return String(profile.preferredArea || "").toLowerCase().includes(String(approvedJob.workArea).toLowerCase()) || String(approvedJob.workArea).toLowerCase().includes(String(profile.preferredArea || "").toLowerCase());
        }).slice(0, 100);
        await Promise.all(matched.filter(p => p.userId !== null).map(p => createNotification({ userId: p.userId!, type: "job", title: "New JLJ work nearby", body: `${approvedJob.title} · ${approvedJob.workArea}. Open JLJ to view details and apply.`, targetPath: "/" }).catch(error => console.error("JLJ job alert failed:", error))));
      }
    }
    return Response.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Review failed";
    return Response.json({ error: message }, { status: 400 });
  }
}
