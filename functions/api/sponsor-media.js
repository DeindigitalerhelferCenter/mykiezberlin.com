// Own pictures/videos of sponsors (2026-11-13).
// GET  /api/sponsor-media?ad=<id>  -> visible pictures/videos of one sponsor (contact sheet gallery)
// POST multipart (x-sponsor-token or x-admin-token + adId): file, caption
//      The sponsor's package decides how many per day or per week (see MEDIA_QUOTA in _lib/plans.js).
//      Uploads are online at once; the admin sees them in the admin panel and can hide or delete them.
import { cleanText, db, isAdmin, json, noDb } from "../_lib/util.js";
import { cleanStoryDays, mediaQuota, parseExtra } from "../_lib/plans.js";
import { ensureSponsorTables, MEDIA_ORDER, sponsorFromToken } from "../_lib/sponsor-panel.js";
import { isVipAd } from "../_lib/story-vip.js";
import { BIG_TYPES, bigRef } from "../_lib/big-upload.js";
import { polishHeadline, polishText } from "../_lib/story-offer.js"; // 2026-11-29 (owner "UYGULA 10")
import { fixWriting } from "../_lib/text-polish.js";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "video/webm": "webm" };

export async function onRequestGet({ request, env }) {
  const database = await db(env);
  if (!database) return noDb();
  await ensureSponsorTables(database);
  const adId = cleanText(new URL(request.url).searchParams.get("ad"), 40);
  if (!adId) return json({ media: [] });
  const { results } = await database
    .prepare(`SELECT id, media_key, media_type, caption, created_at FROM sponsor_media WHERE ad_id = ? AND status = 'live' ORDER BY ${MEDIA_ORDER} LIMIT 100`) // 2026-11-17: own order, more pictures
    .bind(adId)
    .all();
  return json({ media: results.map((m) => ({ ...m, url: m.media_key.startsWith("/") || m.media_key.startsWith("https://") ? m.media_key : `/media/${m.media_key}` /* 2026-11-14: instagram posts */ })) }, 200, { "cache-control": "public, max-age=60" });
}

export async function onRequestPost({ request, env, waitUntil }) {
  const database = await db(env);
  if (!database) return noDb();
  if (!env.BUCKET) return json({ error: "r2_unbound" }, 503);
  await ensureSponsorTables(database);
  const form = await request.formData();

  let ad = await sponsorFromToken(database, request.headers.get("x-sponsor-token") || "");
  let byAdmin = 0;
  if (!ad && (await isAdmin(request, env))) {
    ad = await database.prepare(`SELECT * FROM ads WHERE id = ?`).bind(cleanText(form.get("adId"), 40)).first();
    byAdmin = 1;
  }
  if (!ad) return json({ error: "unauthorized" }, 401);

  // 2026-11-24 (owner): admin + trusted sponsors (TEK, The Visit, Berlin Handel …) – no size limit; big files come in
  // parts through /api/big-upload and arrive here as "r2big:<key>|<type>|<size>"
  const vipAd = !byAdmin && (await isVipAd(database, ad.id).catch(() => false));
  const free = !!byAdmin || vipAd;
  const raw = form.get("file");
  const ref = free && typeof raw === "string" ? await bigRef(env, raw, `ads/media/${ad.id}/big-`) : null;
  const file = ref || raw;
  if (!file || (!ref && (typeof file === "string" || !file.size))) return json({ error: "missing_file" }, 400);
  const ext = TYPES[file.type] || (ref ? BIG_TYPES[file.type] : "");
  if (!ext) return json({ error: "unsupported_file" }, 415);
  const isVideo = file.type.startsWith("video/");
  if (!free && file.size > (isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES)) return json({ error: "file_too_large" }, 413);

  // Package limit for the chosen period (admin uploads do not count)
  // 2026-11-21 (owner): trusted sponsors (admin list "Güvenilir hesaplar") have no package limit
  if (!free) {
    const q = mediaQuota(ad.plan, parseExtra(ad.extra).media_period);
    const used = await database
      .prepare(`SELECT COUNT(*) AS n FROM sponsor_media WHERE ad_id = ? AND media_type = ? AND created_at > ? AND by_admin = 0`)
      .bind(ad.id, isVideo ? "video" : "image", Date.now() - q.windowMs)
      .first();
    const limit = isVideo ? q.videos : q.images;
    if ((used?.n || 0) >= limit) return json({ error: "quota_reached", period: q.period, limit }, 429);
  }

  const id = crypto.randomUUID();
  // 2026-11-29 (owner "UYGULA 10"): the caption is written correctly – fixed rules at once (capital letters, spaces,
  // punctuation, every part after " / " " · " " - " capital), then one AI pass in the background (grammar, German nouns);
  // names, shops, prices and web addresses stay, nothing is translated
  const rawCaption = cleanText(form.get("caption"), 300);
  let caption = rawCaption;
  try { caption = /[\n.!?]\s*\S/.test(rawCaption) ? polishText(rawCaption) : polishHeadline(rawCaption); } catch (e) { caption = rawCaption; }
  caption = String(caption || rawCaption).slice(0, 300);
  const key = ref ? ref.key : `ads/media/${ad.id}/${id}.${ext}`;
  if (!ref) await env.BUCKET.put(key, file.stream(), { httpMetadata: { contentType: file.type } });
  await database
    .prepare(`INSERT INTO sponsor_media (id, ad_id, media_key, media_type, caption, status, bytes, created_at, by_admin) VALUES (?, ?, ?, ?, ?, 'live', ?, ?, ?)`)
    .bind(id, ad.id, key, isVideo ? "video" : "image", caption, file.size, Date.now(), byAdmin)
    .run();
  // 2026-11-23 (owner "UYGULA 11"): 1, 2, 3 or 7 days in the sponsor story (default 1 = as before)
  // 2026-11-25 (owner): Basic 1/2/3/7, Plus up to 14, Premium any number (lib/plans.js cleanStoryDays)
  const days = cleanStoryDays(ad.plan, form.get("days"));
  if (days !== 1) await database.prepare(`UPDATE sponsor_media SET days = ? WHERE id = ?`).bind(days, id).run().catch(() => {});
  if (caption && env.AI) {
    const fix = fixWriting(env, caption).then((v) => (v && v !== caption ? database.prepare(`UPDATE sponsor_media SET caption = ? WHERE id = ? AND caption = ?`).bind(String(v).slice(0, 300), id, caption).run() : null)).catch(() => {});
    if (typeof waitUntil === "function") waitUntil(fix);
  }
  return json({ ok: true, id, url: `/media/${key}` }, 201);
}
