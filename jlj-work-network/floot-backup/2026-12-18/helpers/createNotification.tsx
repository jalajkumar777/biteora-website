import { publish } from "@floot/realtime";
import { db } from "./db";
import { channels } from "./realtimeChannels";
import { sendUserPush } from "./sendUserPush";

export async function createNotification(input: { userId: string | number; type: string; title: string; body: string; targetPath?: string }) {
  const userId = String(input.userId);
  const notification = await db.insertInto("jljNotifications").values({
    userId,
    notificationType: input.type,
    title: input.title,
    body: input.body,
    targetPath: input.targetPath ?? "/dashboard",
  }).returning(["id", "userId", "notificationType", "title", "body", "targetPath", "createdAt", "readAt"]).executeTakeFirstOrThrow();
  const result = await publish(channels.user(userId), { type: "notification", notification });
  if (!result.ok) console.error("JLJ notification realtime delivery failed:", result.error.message);
  // Chat uses realtime while the app is open. Defer chat push until a per-thread
  // last-read gate exists, so users aren't alerted for a conversation they are reading.
  if (input.type !== "message") {
    try {
      await sendUserPush(userId, { title: input.title, body: input.body, url: input.targetPath ?? "/dashboard", tag: `jlj-${notification.id}`, urgency: input.type === "booking" ? "high" : "normal", ttl: 86400 });
    } catch (error) {
      console.error("JLJ push notification send failed:", error);
    }
  }
  return notification;
}
