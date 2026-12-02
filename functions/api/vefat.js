// 2026-12-02 (owner "UYGULA" step 4): death notices – public part.
// GET  /api/vefat            -> approved notices of the last 7 days (+ the automatic condolence text)
// POST /api/vefat (multipart) name, age?, died_on?, cenaze?, defin?, note?, sender, contact, consent=1, photo?, days? (3|7, default 7) -> status "pending" (admin approves)
import { cleanText, db, ipHash, json, noDb } from "../_lib/util.js";
import { PAGE_DAYS, TAZIYE, approvedVefat, cleanDays, publicVefat, vefatTable } from "../_lib/vefat.js";

export async function onRequestGet({ env }) {
  const database = await db(env);
  if (!database) return noDb();
  const rows = await approvedVefat(database, Date.now(), PAGE_DAYS);
  return json({ items: rows.map(publicVefat), taziye: TAZIYE }, 200, { "cache-control": "public, max-age=120" });
}

export async function onRequestPost({ request, env }) {
  const database = await db(env);
  if (!database) return noDb();
  await vefatTable(database);
  const form = await request.formData().catch(() => null);
  if (!form) return json({ error: "bad_form" }, 400);
  const name = cleanText(form.get("name"), 80), sender = cleanText(form.get("sender"), 80), contact = cleanText(form.get("contact"), 120);
  if (name.length < 3) return json({ error: "name" }, 400);
  if (sender.length < 2 || contact.length < 5) return json({ error: "sender" }, 400);
  if (form.get("consent") !== "1") return json({ error: "consent" }, 400);
  const ip = await ipHash(request, env), now = Date.now();
  const recent = await database.prepare(`SELECT COUNT(*) AS n FROM vefat WHERE ip = ? AND created_at > ?`).bind(ip, now - 3600000).first().catch(() => ({ n: 0 }));
  if (recent && recent.n >= 3) return json({ error: "too_many" }, 429);
  const id = crypto.randomUUID();
  let photoKey = "";
  const f = form.get("photo");
  if (f && typeof f.arrayBuffer === "function" && f.size) {
    if (!/^image\/(jpeg|png|webp)$/.test(f.type || "")) return json({ error: "photo_type" }, 400);
    if (f.size > 8 * 1024 * 1024) return json({ error: "photo_big" }, 400);
    if (!env.BUCKET) return json({ error: "no_bucket" }, 503);
    photoKey = `stories/vefat/${id}-foto.${f.type === "image/png" ? "png" : f.type === "image/webp" ? "webp" : "jpg"}`;
    await env.BUCKET.put(photoKey, await f.arrayBuffer(), { httpMetadata: { contentType: f.type } });
  }
  await database.prepare(`INSERT INTO vefat (id, name, age, died_on, cenaze, defin, note, photo_key, card_key, sender, contact, ip, status, created_at, approved_at, days)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, 'pending', ?, 0, ?)`)
    .bind(id, name, cleanText(form.get("age"), 12), cleanText(form.get("died_on"), 40), cleanText(form.get("cenaze"), 240), cleanText(form.get("defin"), 160),
      cleanText(form.get("note"), 400), photoKey, sender, contact, ip, now, cleanDays(form.get("days"))).run(); // days: 3 or 7 (sender's choice)
  return json({ ok: true, id, status: "pending" }, 201);
}
