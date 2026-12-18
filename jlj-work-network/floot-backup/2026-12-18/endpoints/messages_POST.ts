import { z } from "zod";
import { publish } from "@floot/realtime";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { channels } from "../helpers/realtimeChannels";
import { createNotification } from "../helpers/createNotification";

const schema = z.object({ bookingId: z.coerce.number().int().positive(), body: z.string().trim().max(2000).default(""), attachmentStorageFilename: z.string().max(300).optional() }).refine(v => v.body.length > 0 || !!v.attachmentStorageFilename);

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(await request.json());
    const booking = await db.selectFrom("jljBookings").select(["id", "employerUserId", "workerUserId", "status"])
      .where("id", "=", String(input.bookingId)).executeTakeFirst();
    if (!booking) return Response.json({ error: "Booking not found." }, { status: 404 });
    if (![String(booking.employerUserId), String(booking.workerUserId)].includes(String(user.id))) return Response.json({ error: "Only booking participants can message here." }, { status: 403 });
    if (input.attachmentStorageFilename && !input.attachmentStorageFilename.startsWith(`booking-chat/${user.id}/`)) return Response.json({ error: "Attachment does not belong to this account." }, { status: 403 });
    if (["cancelled", "completed"].includes(booking.status)) return Response.json({ error: "This booking chat is closed. Contact support if you need help." }, { status: 409 });
    const storedBody = input.attachmentStorageFilename ? JSON.stringify({ text: input.body, attachmentStorageFilename: input.attachmentStorageFilename }) : input.body;
    const message = await db.insertInto("jljMessages").values({ bookingId: booking.id, senderUserId: String(user.id), body: storedBody })
      .returning(["id", "bookingId", "senderUserId", "body", "createdAt"]).executeTakeFirstOrThrow();
    const displayMessage = { ...message, body: input.body, attachmentName: input.attachmentStorageFilename?.split("/").pop() || null, attachmentStorageFilename: input.attachmentStorageFilename || null };
    const pushed = await publish(channels.room(String(booking.id)), { type: "message", message: displayMessage });
    if (!pushed.ok) console.error("JLJ realtime message delivery failed:", pushed.error.message);
    const otherUserId = String(booking.employerUserId) === String(user.id) ? booking.workerUserId : booking.employerUserId;
    await createNotification({ userId: otherUserId, type: "message", title: "New booking message", body: "You have a new message in your JLJ Deal chat." });
    return Response.json({ message: displayMessage }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Message could not be sent.";
    return Response.json({ error: message }, { status: 400 });
  }
}
