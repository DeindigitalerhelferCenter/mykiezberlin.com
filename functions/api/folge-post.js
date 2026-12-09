// 2026-12-09 (owner "UYGULA A+2"): POST (admin) -> {preview:1} shows which card a day gets; {iso, force:1} makes the
// "Folge uns" story for that day now (normally every Sunday from 07:00 by GET /api/stories). See _lib/folge-post.js.
import { isAdmin, json, db } from "../_lib/util.js";
import { FOLGE, folgeOf, folgePostSweep } from "../_lib/folge-post.js";

export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: "unauthorized" }, 401);
  const body = await request.json().catch(() => ({}));
  if (body.preview) {
    const out = []; const t = Date.now();
    for (let i = 0; i < 49; i++) { const iso = new Date(t + i * 86400000).toISOString().slice(0, 10); const c = folgeOf(iso); if (c) out.push({ iso, card: c.name }); }
    return json({ cards: FOLGE.map((c) => c.name), next: out }, 200, { "cache-control": "no-store" });
  }
  const database = await db(env);
  return json(await folgePostSweep(env, database, { force: !!body.force, iso: body.force ? String(body.iso || "") : "" }), 200, { "cache-control": "no-store" });
}
