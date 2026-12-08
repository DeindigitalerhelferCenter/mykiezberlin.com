// 2026-12-08 (owner "UYGULA a) her gün otomatik"): every day the 3 calendar cards (Türkiye · Deutschland · Dünya) as 3 OWN
// admin stories (author "My Kiez Berlin", by_admin = 1) – so the existing sweeps send them on: Telegram, Facebook + Instagram
// and the TikTok / WhatsApp packages of the Social-Planer (the virtual "tarih3_" topic story is not in the database and was
// never sent anywhere). Same way as invite-daily.js. Runs from GET /api/stories (no cron on Pages), from 07:00 Berlin, at
// most once a day (table t3_daily). The pictures must already be in R2 (drawn on the PC, tools/prerender-cards.mjs) –
// this file NEVER draws (CPU limit); a missing picture = that calendar is left out today. Never throws.
import { tarihIsoNow } from "./tarih-card.js";
import { CATS, loadT3, t3Key } from "./takvim3.js";

const SITE = "https://mykiezberlin.com";
const MON_TR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const MON_DE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
let lastCheck = 0;

export function t3PostIds(iso) {
  return CATS.map((c) => `t3-${c.toLowerCase()}-${iso}`);
}

function texts(cat, iso, items) {
  const d = new Date(iso + "T12:00:00Z");
  const tr = d.getUTCDate() + " " + MON_TR[d.getUTCMonth()], de = d.getUTCDate() + ". " + MON_DE[d.getUTCMonth()];
  const lines = items.map((x) => `• ${x.y}: ${x.t}`).join("\n");
  if (cat === "DE") return { headline: `Heute in der Geschichte · Deutschland · ${de}`, subtext: `${lines}\n\nQuelle: Wikipedia (Datum steht im Artikel)` };
  const where = cat === "TR" ? "Türkiye" : "Dünya";
  return { headline: `Tarihte Bugün · ${where} · ${tr}`, subtext: `${lines}\n\nKaynak: Vikipedi (tarih makalede geçiyor)` };
}

export async function t3PostSweep(env, database, origin, { force = false, now = Date.now() } = {}) {
  if (!force && now - lastCheck < 10 * 60000) return { skipped: "recent" };
  lastCheck = now;
  try {
    if (!database || !env.BUCKET || !env.ASSETS) return { skipped: "no_storage" };
    const { iso } = tarihIsoNow(now); // the "day" starts 07:00 Berlin (same as all İslam cards)
    await database.prepare(`CREATE TABLE IF NOT EXISTS t3_daily (day TEXT PRIMARY KEY, ids TEXT, created_at INTEGER)`).run();
    if (!force && (await database.prepare(`SELECT day FROM t3_daily WHERE day = ?`).bind(iso).first())) return { skipped: "done_today" };
    const claim = await database.prepare(`INSERT OR IGNORE INTO t3_daily (day, ids, created_at) VALUES (?, '', ?)`).bind(iso, now).run();
    if (!force && (!claim.meta || !claim.meta.changes)) return { skipped: "claimed" };
    const day = await loadT3(env, origin || SITE, iso).catch(() => null);
    const made = [];
    if (day) {
      for (const cat of CATS) {
        const items = day[cat] || [];
        if (!items.length) continue;
        const key = t3Key(iso, cat, items);
        if (!(await env.BUCKET.head(key).catch(() => null))) continue; // picture not drawn yet -> never draw here
        const id = `t3-${cat.toLowerCase()}-${iso}`;
        const t = texts(cat, iso, items);
        const r = await database
          .prepare(`INSERT OR IGNORE INTO stories (id, headline, subtext, kiez, kind, author, media_key, media_type, duration_hours, status, ip, created_at, approved_at, link, by_admin, media_hash, text_hash, media_extra, deal, cats, overlay) VALUES (?, ?, ?, ?, ?, ?, ?, 'image', 24, 'approved', '', ?, ?, ?, 1, '', '', '[]', '', ?, NULL)`)
          .bind(id, t.headline, t.subtext.slice(0, 2000), "Ganz Berlin", "info", "My Kiez Berlin", key, now, now, `${SITE}/islam/#tarih3`, "islam")
          .run();
        if (r.meta && r.meta.changes) made.push(id);
      }
    }
    if (!made.length && !force) {
      await database.prepare(`DELETE FROM t3_daily WHERE day = ?`).bind(iso).run().catch(() => {}); // try again later (pictures missing)
      return { skipped: "no_pictures", iso };
    }
    await database.prepare(`UPDATE t3_daily SET ids = ? WHERE day = ?`).bind(made.join(","), iso).run();
    return { ok: true, iso, made };
  } catch (e) {
    return { error: String((e && e.message) || e) };
  }
}
