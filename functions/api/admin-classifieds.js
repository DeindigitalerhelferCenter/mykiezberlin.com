// 2026-11-27 (owner "UYGULA ilan 1"): light list of classifieds for the admin – waiting ones first, with pictures.
// GET /api/admin-classifieds -> { pending: [...], live: [...], expired: [...] }
// Approve / reject: POST /api/admin {type:"submission", id, action:"approve"|"reject"} (existing).
import { db, isAdmin, json, noDb } from "../_lib/util.js";
import { ensureClassifieds } from "../_lib/classifieds.js";
import { FREE_DAYS } from "../_lib/classified-flow.js";

export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: "unauthorized" }, 401);
  const database = await db(env);
  if (!database) return noDb();
  await ensureClassifieds(database);
  const now = Date.now();
  const { results } = await database
    .prepare(`SELECT id, payload, status, created_at, paid_until FROM submissions WHERE type = 'classified' AND (status = 'pending' OR created_at > ?) ORDER BY created_at DESC LIMIT 60`)
    .bind(now - 30 * 86400000)
    .all();
  const out = { pending: [], live: [], expired: [], rejected: [] };
  for (const r of results || []) {
    let p = {};
    try { p = JSON.parse(r.payload); } catch (e) { p = {}; }
    const ends = Math.max(r.created_at + FREE_DAYS * 86400000, r.paid_until || 0);
    const row = { id: r.id, status: r.status, created_at: r.created_at, ends, ...p };
    if (r.status === "pending") out.pending.push(row);
    else if (r.status === "approved") (ends > now ? out.live : out.expired).push(row);
    else if (r.status === "hidden") (out.hidden = out.hidden || []).push(row); // 2026-11-30
    else out.rejected.push(row);
  }
  return json(out, 200, { "cache-control": "no-store" });
}

// 2026-11-30 (owner "UYGULA 6": "admin resim video veya metinleri düzenleyebilmeli, gizle, sil"):
// POST JSON {id, action:"hide"|"show"|"delete"} or multipart/JSON {id, action:"edit", fields:{…}, remove:[url…]} + files "file".
const TEXT_FIELDS = { title: 120, category: 40, kiezName: 60, price: 40, description: 800, contact: 120 };
const TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "video/webm": "webm" };
const keyOf = (url) => String(url || "").replace(/^\/media\//, "");
export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: "unauthorized" }, 401);
  const database = await db(env);
  if (!database) return noDb();
  await ensureClassifieds(database);
  const isForm = (request.headers.get("content-type") || "").includes("multipart/form-data");
  let body = {}, form = null;
  try {
    if (isForm) { form = await request.formData(); body = JSON.parse(form.get("data") || "{}"); } else body = await request.json();
  } catch (e) { return json({ error: "bad_request" }, 400); }
  const id = String(body.id || "").slice(0, 80);
  const row = await database.prepare(`SELECT id, payload, status FROM submissions WHERE id = ? AND type = 'classified'`).bind(id).first();
  if (!row) return json({ error: "not_found" }, 404);
  let p = {};
  try { p = JSON.parse(row.payload) || {}; } catch (e) { p = {}; }
  const media = Array.isArray(p.media) ? p.media : [];
  if (body.action === "hide" || body.action === "show") {
    await database.prepare(`UPDATE submissions SET status = ? WHERE id = ?`).bind(body.action === "hide" ? "hidden" : "approved", id).run();
    return json({ ok: true, status: body.action === "hide" ? "hidden" : "approved" });
  }
  if (body.action === "delete") {
    if (env.BUCKET) for (const m of media) { const k = keyOf(m.url); if (k.startsWith("classifieds/")) await env.BUCKET.delete(k).catch(() => {}); }
    await database.prepare(`DELETE FROM submissions WHERE id = ? AND type = 'classified'`).bind(id).run();
    return json({ ok: true, deleted: true });
  }
  if (body.action === "edit") {
    const f = body.fields || {};
    for (const [k, max] of Object.entries(TEXT_FIELDS)) if (f[k] !== undefined) p[k] = String(f[k] || "").replace(/\s+$/g, "").slice(0, max);
    if (!p.title) return json({ error: "missing_title" }, 400);
    const remove = new Set((Array.isArray(body.remove) ? body.remove : []).map(String));
    let keep = media.filter((m) => !remove.has(m.url));
    if (env.BUCKET) for (const m of media) if (remove.has(m.url)) { const k = keyOf(m.url); if (k.startsWith("classifieds/")) await env.BUCKET.delete(k).catch(() => {}); }
    const files = form ? form.getAll("file").filter((x) => x && typeof x !== "string" && x.size > 0) : [];
    if (files.length && !env.BUCKET) return json({ error: "r2_unbound" }, 503);
    let n = 0;
    for (const file of files) {
      const ext = TYPES[file.type];
      if (!ext) return json({ error: "unsupported_file" }, 415);
      const video = file.type.startsWith("video/");
      if (file.size > (video ? 50 : 5) * 1024 * 1024) return json({ error: "file_too_large" }, 413);
      if (video ? keep.filter((m) => m.type === "video").length >= 1 : keep.filter((m) => m.type !== "video").length >= 5) return json({ error: "too_many_files" }, 400);
      const key = `classifieds/${id}-a${Date.now()}-${++n}.${ext}`;
      await env.BUCKET.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
      keep.push({ url: `/media/${key}`, type: video ? "video" : "image" });
    }
    p.media = keep;
    p.edited_by_admin = Date.now();
    await database.prepare(`UPDATE submissions SET payload = ? WHERE id = ?`).bind(JSON.stringify(p), id).run();
    return json({ ok: true, item: { id, ...p } });
  }
  return json({ error: "bad_action" }, 400);
}
