import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import type { JsonValue } from "../helpers/schema";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const eligibility = await db.selectFrom("users").select("adultVerified").where("id", "=", user.id).executeTakeFirst();
    if (!eligibility?.adultVerified) return Response.json({ error: "Adult eligibility review is required." }, { status: 403 });
    const input = await request.json() as { action?: string; identity?: string; subscription?: Record<string, unknown> };
    if (input.action === "deleteAll") {
      await db.deleteFrom("jljPushSubscriptions").where("userId", "=", String(user.id)).execute();
      return Response.json({ ok: true });
    }
    if (typeof input.identity !== "string" || input.identity.length < 10 || input.identity.length > 4096) return Response.json({ error: "Invalid push identity." }, { status: 400 });
    if (input.action === "delete") {
      await db.deleteFrom("jljPushSubscriptions").where("userId", "=", String(user.id)).where("identity", "=", input.identity).execute();
      return Response.json({ ok: true });
    }
    if (input.action !== "save" || !input.subscription || typeof input.subscription !== "object" || Array.isArray(input.subscription)) return Response.json({ error: "Invalid push subscription." }, { status: 400 });
    const sub = input.subscription;
    const actualIdentity = [sub.endpoint, sub.fcmToken, sub.apnsToken].find((value) => typeof value === "string");
    if (actualIdentity !== input.identity) return Response.json({ error: "Push identity does not match the subscription." }, { status: 400 });
    const existing = await db.selectFrom("jljPushSubscriptions").select(["id", "userId"]).where("identity", "=", input.identity).executeTakeFirst();
    if (existing && String(existing.userId) !== String(user.id)) return Response.json({ error: "This device subscription is already linked to another account." }, { status: 409 });
    if (existing) {
      await db.updateTable("jljPushSubscriptions").set({ subscription: sub as JsonValue, platform: typeof sub.platform === "string" ? sub.platform : "web", updatedAt: new Date() }).where("id", "=", existing.id).execute();
    } else {
      await db.insertInto("jljPushSubscriptions").values({ userId: String(user.id), identity: input.identity, subscription: sub as JsonValue, platform: typeof sub.platform === "string" ? sub.platform : "web" }).execute();
    }
    return Response.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Push subscription could not be saved.";
    return Response.json({ error: message }, { status: 400 });
  }
}
