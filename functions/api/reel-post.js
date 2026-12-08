// 2026-12-08 (owner "SIMDI HAZIRLA VE HEPSINI UYGULA" – daily reels): the PC program tools/daily-reel.mjs builds a short
// video from today's cards (Günün Ayeti + Türkiye / Deutschland / Dünya), uploads it to R2 and calls this (admin).
// Here only a database row is made: an OWN admin VIDEO story -> the existing sweeps send it on: Instagram Reel +
// Facebook video (meta-social.js), Telegram, TikTok/WhatsApp packages. No drawing / video work on the server.
// POST {iso:"2026-12-08", key:"stories/reel-2026-12-08.mp4", headline?, subtext?}
import { isAdmin, json, db } from "../_lib/util.js";

export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: "unauthorized" }, 401);
  const body = await request.json().catch(() => ({}));
  const iso = String(body.iso || "");
  const key = String(body.key || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || !/^stories\/reel-\d{4}-\d{2}-\d{2}[a-z0-9-]*\.mp4$/.test(key)) return json({ error: "bad_request" }, 400);
  if (!env.BUCKET || !(await env.BUCKET.head(key).catch(() => null))) return json({ error: "video_missing" }, 404);
  const database = await db(env);
  const id = `reel-${iso}`;
  const now = Date.now();
  const headline = String(body.headline || "Günün Ayeti · Tarihte Bugün").slice(0, 200);
  const subtext = String(body.subtext || "").slice(0, 2000);
  const r = await database
    .prepare(`INSERT OR IGNORE INTO stories (id, headline, subtext, kiez, kind, author, media_key, media_type, duration_hours, status, ip, created_at, approved_at, link, by_admin, media_hash, text_hash, media_extra, deal, cats, overlay) VALUES (?, ?, ?, ?, ?, ?, ?, 'video', 24, 'approved', '', ?, ?, ?, 1, '', '', '[]', '', ?, NULL)`)
    .bind(id, headline, subtext, "Ganz Berlin", "info", "My Kiez Berlin", key, now, now, "https://mykiezberlin.com/islam/", "islam")
    .run();
  return json({ ok: true, id, created: !!(r.meta && r.meta.changes) }, 200, { "cache-control": "no-store" });
}
