// 2026-12-08 (owner "UYGULA a) her gün otomatik"): POST (admin) -> today's 3 calendar stories (Türkiye · Deutschland · Dünya)
// now, if not made yet (normally from 07:00 by GET /api/stories). See _lib/takvim3-post.js.
import { isAdmin, json, db } from "../_lib/util.js";
import { t3PostSweep } from "../_lib/takvim3-post.js";

export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: "unauthorized" }, 401);
  const database = await db(env);
  return json(await t3PostSweep(env, database, new URL(request.url).origin, { force: true }), 200, { "cache-control": "no-store" });
}
