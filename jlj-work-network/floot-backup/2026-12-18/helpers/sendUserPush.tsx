import { sendPushNotifications } from "@floot/push";
import { db } from "./db";

export async function sendUserPush(userId: string | number, payload: { title: string; body: string; url?: string; tag?: string; urgency?: "very-low" | "low" | "normal" | "high"; ttl?: number }) {
  const records = await db.selectFrom("jljPushSubscriptions").select(["identity", "subscription"])
    .where("userId", "=", String(userId)).execute();
  if (!records.length) return;
  type PushSubscriptionInput = Parameters<typeof sendPushNotifications>[0][number];
  const results = await sendPushNotifications(records.map((record) => record.subscription as unknown as PushSubscriptionInput), payload);
  await Promise.all(results.map((result, index) => result.gone
    ? db.deleteFrom("jljPushSubscriptions").where("identity", "=", records[index].identity).execute()
    : Promise.resolve()));
}
