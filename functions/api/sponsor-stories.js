// 2026-11-21 (owner): sponsor stories on top of the page (web + app).
// GET /api/sponsor-stories ->
//   { sponsors: [{ id, name, logo, image, latest, media: [{ url, type, caption, created_at }] }],
//     deals:    [{ ad_id, name, what, price, old, url, type, created_at, ends }] }
// - sponsors: every active sponsor with own uploads (sponsor panel / admin) of the last 24 hours, ONE folder per
//   sponsor (e.g. Terra Verde TEK: 5 pictures + 1 video), newest sponsor first, pictures in upload order.
// - deals: uploads of the last 24 hours whose text has a price ("Ayran 1 L 0,99 €") -> shown under
//   "Exklusive Kiez-Vorteile / Mahalle hikâyelerindeki güncel indirimler" (owner: the text price is enough).
import { db, json, noDb } from "../_lib/util.js";
import { ensureSponsorTables, STORY_LIVE_SQL, storyStart, storyDays } from "../_lib/sponsor-panel.js";
import { dealFromText } from "../_lib/story-cats.js";
import { parseExtra } from "../_lib/plans.js";
import { ensureVip } from "../_lib/story-vip.js";

const WINDOW_MS = 24 * 3600000;
const MAX_PER_SPONSOR = 15;

function mediaUrl(key) {
  return key.startsWith("/") || key.startsWith("https://") ? key : `/media/${key}`;
}

export async function onRequestGet({ env }) {
  const database = await db(env);
  if (!database) return noDb();
  await ensureSponsorTables(database);
  const now = Date.now();
  const since = now - WINDOW_MS;
  // 2026-11-23 (owner "UYGULA 11"): every upload stays its own number of days (1, 2, 3 or 7; default 1 = 24 h as before)
  const { results } = await database
    .prepare(
      // 2026-11-29 (owner "UYGULA 1-3"): window-only pictures (days >= 3650) and the logo only when ticked (☑), see STORY_LIVE_SQL
      `SELECT m.id, m.ad_id, m.media_key, m.media_type, m.caption, m.created_at, COALESCE(m.days, 1) AS days, COALESCE(m.story_at, 0) AS story_at, COALESCE(m.story_days, 0) AS story_days,
              a.name, a.image, a.extra, a.kieze, a.link_tel, a.link_wa, a.link_web
       FROM sponsor_media m JOIN ads a ON a.id = m.ad_id
       WHERE m.status = 'live' AND ${STORY_LIVE_SQL} AND m.media_type IN ('image', 'video')
         AND a.active = 1 AND (a.start_at = 0 OR a.start_at <= ?) AND (a.end_at = 0 OR a.end_at > ?)
       LIMIT 2000`
    )
    .bind(now - 7 * 86400000, now, now, now, now)
    .all();
  // every package by its own story start (upload day or the day it was ticked), oldest first
  results.sort((x, y) => storyStart(x, now) - storyStart(y, now));

  // 2026-11-24 (owner): trusted sponsors (TEK, The Visit, Berlin Handel …) have no limit in their story folder
  await ensureVip(database).catch(() => {});
  const vipRows = await database.prepare(`SELECT ad_id FROM story_vip WHERE kind = 'ad'`).all().catch(() => ({ results: [] }));
  const vipAds = new Set((vipRows.results || []).map((r) => r.ad_id));
  const map = new Map();
  const deals = [];
  for (const r of results) {
    let s = map.get(r.ad_id);
    if (!s) {
      const extra = parseExtra(r.extra);
      // 2026-11-29 (owner "UYGULA 8"): the sponsor's saved contact data come with the story (address, Kiez, phone, web)
      s = { id: r.ad_id, name: r.name, logo: extra.logo || "", image: r.image || "", latest: 0, media: [],
        address: extra.address || "", kiez: String(r.kieze || "").split(",")[0].trim(), tel: r.link_tel || "", wa: r.link_wa || "", web: r.link_web || "" };
      map.set(r.ad_id, s);
    }
    const url = mediaUrl(r.media_key);
    // 2026-11-23: with 2–7 days more uploads are live -> the NEWEST 15 stay (was: the first 15)
    // created_at = start of this package in the story (upload day or the day it was ticked), days = how long it stays
    const start = storyStart(r, now), sdays = storyDays(r, now);
    s.media.push({ url, type: r.media_type, caption: r.caption || "", created_at: start, uploaded_at: r.created_at, days: sdays, ends: start + sdays * 86400000 });
    if (s.media.length > MAX_PER_SPONSOR && !vipAds.has(r.ad_id)) s.media.shift();
    s.latest = Math.max(s.latest, start);
    const d = r.caption ? dealFromText(r.caption, "") : "";
    if (d) {
      try {
        const deal = JSON.parse(d);
        deals.push({ ad_id: r.ad_id, name: r.name, what: deal.what, price: deal.price, old: deal.old || "", url, type: r.media_type, created_at: start, ends: start + sdays * 86400000 }); // 2026-11-23: own days
      } catch (e) {
        // no offer
      }
    }
  }
  const sponsors = [...map.values()].sort((a, b) => b.latest - a.latest);
  deals.sort((a, b) => b.created_at - a.created_at);
  return json({ sponsors, deals }, 200, { "cache-control": "public, max-age=60" });
}
