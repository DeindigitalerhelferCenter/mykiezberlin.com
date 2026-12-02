// 2026-12-02 (owner "UYGULA" step 4): death notices – admin part (approve / reject / edit / delete).
// GET  /api/admin-vefat                     -> pending + last 30 days (with contact of the sender)
// POST /api/admin-vefat JSON {id, action: "reject"|"delete"|"edit", name?, age?, died_on?, cenaze?, defin?, note?}
// POST /api/admin-vefat multipart {id, action: "approve", card: PNG}   – the card is drawn in the admin's browser (public/admin-vefat.js)
import { cleanText, db, isAdmin, json, noDb } from "../_lib/util.js";
import { vefatTable } from "../_lib/vefat.js";

export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: "unauthorized" }, 401);
  const database = await db(env);
  if (!database) return noDb();
  await vefatTable(database);
  const { results } = await database.prepare(`SELECT * FROM vefat WHERE status = 'pending' OR created_at > ? ORDER BY created_at DESC LIMIT 60`).bind(Date.now() - 30 * 86400000).all();
  return json({ items: (results || []).map((r) => ({ ...r, ip: undefined, photo: r.photo_key ? "/media/" + r.photo_key : "", card: r.card_key ? "/media/" + r.card_key : "" })) });
}

export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: "unauthorized" }, 401);
  const database = await db(env);
  if (!database) return noDb();
  await vefatTable(database);
  const multipart = (request.headers.get("content-type") || "").includes("multipart/form-data");
  const body = multipart ? Object.fromEntries((await request.formData()).entries()) : await request.json().catch(() => ({}));
  const id = cleanText(body.id, 60);
  const row = await database.prepare(`SELECT * FROM vefat WHERE id = ?`).bind(id).first();
  if (!row) return json({ error: "not_found" }, 404);
  if (body.action === "approve") {
    const f = body.card;
    if (!f || typeof f.arrayBuffer !== "function" || f.type !== "image/png" || f.size > 6 * 1024 * 1024) return json({ error: "bad_card" }, 400);
    if (!env.BUCKET) return json({ error: "no_bucket" }, 503);
    const key = `stories/vefat/${id}-kart-${Date.now().toString(36)}.png`;
    await env.BUCKET.put(key, await f.arrayBuffer(), { httpMetadata: { contentType: "image/png" } });
    if (row.card_key) await env.BUCKET.delete(row.card_key).catch(() => {});
    await database.prepare(`UPDATE vefat SET status = 'approved', card_key = ?, approved_at = CASE WHEN approved_at > 0 THEN approved_at ELSE ? END WHERE id = ?`).bind(key, Date.now(), id).run();
  } else if (body.action === "reject") {
    await database.prepare(`UPDATE vefat SET status = 'rejected' WHERE id = ?`).bind(id).run();
  } else if (body.action === "edit") {
    const v = (k, n) => cleanText(body[k] ?? row[k], n);
    await database.prepare(`UPDATE vefat SET name = ?, age = ?, died_on = ?, cenaze = ?, defin = ?, note = ? WHERE id = ?`)
      .bind(v("name", 80), v("age", 12), v("died_on", 40), v("cenaze", 240), v("defin", 160), v("note", 400), id).run();
  } else if (body.action === "delete") {
    for (const k of [row.photo_key, row.card_key]) if (k && env.BUCKET) await env.BUCKET.delete(k).catch(() => {});
    await database.prepare(`DELETE FROM vefat WHERE id = ?`).bind(id).run();
  } else return json({ error: "bad_action" }, 400);
  return json({ ok: true });
}
