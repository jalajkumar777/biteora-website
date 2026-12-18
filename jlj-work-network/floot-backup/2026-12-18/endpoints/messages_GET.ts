import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { getUrl } from "@floot/storage";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const bookingId = new URL(request.url).searchParams.get("bookingId");
    if (!bookingId || !/^\d+$/.test(bookingId)) return Response.json({ error: "A valid bookingId is required." }, { status: 400 });
    const booking = await db.selectFrom("jljBookings").select(["id", "employerUserId", "workerUserId"])
      .where("id", "=", bookingId).executeTakeFirst();
    if (!booking || ![String(booking.employerUserId), String(booking.workerUserId)].includes(String(user.id))) return Response.json({ error: "Booking not found for this account." }, { status: 404 });
    const storedMessages = await db.selectFrom("jljMessages").select(["id", "senderUserId", "body", "createdAt", "readAt"])
      .where("bookingId", "=", booking.id).orderBy("createdAt", "asc").limit(200).execute();
    const messages = await Promise.all(storedMessages.map(async message => {
      try {
        const parsed = JSON.parse(message.body) as { text?: string; attachmentStorageFilename?: string };
        if (!parsed || typeof parsed !== "object" || !parsed.attachmentStorageFilename) return message;
        if (!parsed.attachmentStorageFilename.startsWith(`booking-chat/${message.senderUserId}/`)) return { ...message, body: parsed.text || "[Attachment unavailable]" };
        const file = await getUrl({ visibility: "private", filename: parsed.attachmentStorageFilename });
        return { ...message, body: parsed.text || "", attachmentName: parsed.attachmentStorageFilename.split("/").pop(), attachmentUrl: file.ok ? file.url : null };
      } catch { return message; }
    }));
    return Response.json({ messages });
  } catch {
    return Response.json({ error: "Sign in required." }, { status: 401 });
  }
}
