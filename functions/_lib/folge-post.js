// 2026-12-09 (owner "UYGULA A+2"): every SUNDAY one "Folge uns / Bizi takip edin" card (the owner's own ChatGPT templates)
// as an OWN admin story (author "My Kiez Berlin", by_admin = 1) -> the existing sweeps send it on: Telegram, Facebook +
// Instagram (same way as takvim3-post.js). Each week another card (6 cards, then again from the start).
// Pictures: public/assets/folge/<name>.jpg (static, 1080x1920) – served by functions/media as /media/stories/folge/<name>.jpg.
// Runs from GET /api/stories (no cron on Pages), from 07:00 Berlin on Sunday, at most once (table folge_weekly). Never throws.
import { tarihIsoNow } from "./tarih-card.js";

const SITE = "https://mykiezberlin.com";
export const FOLGE = [
  { name: "folge-tr", headline: "Bizi takip edin – MyKiezBerlin", subtext: "Berlin haberleri, etkinlikler, ipuçları, mekânlar, kültür ve daha fazlası. Instagram · WhatsApp · Facebook · TikTok", link: SITE },
  { name: "folge-telegram", headline: "Telegram-Kanal · Telegram Kanalımız", subtext: "Schnelle News & Hinweise aus Berlin · Hızlı haberler ve duyurular. Folge uns: MyKiezBerlin", link: SITE + "/davet/kanal" },
  { name: "folge-whatsapp", headline: "WhatsApp-Kanal · WhatsApp Kanalımız", subtext: "Direkte Berlin-Updates · Berlin'den anlık güncellemeler. Folge uns: MyKiezBerlin", link: SITE + "/davet/kanal" },
  { name: "folge-tiktok", headline: "TikTok'ta bizi takip edin · Follow us on TikTok", subtext: "Berlin videoları, haberleri ve keşif içerikleri · Berlin videos, news and discovery content", link: SITE },
  { name: "folge-web", headline: "Webseite · Web Sayfamız", subtext: "Alle Inhalte auf einen Blick · Tüm içerikler tek yerde: mykiezberlin.com", link: SITE },
  { name: "folge-de", headline: "MyKiezBerlin – Dein Kiez. Deine Stadt. Deine News.", subtext: "Folge uns auf unseren Kanälen: Kiez-News, Events, Tipps, Ausflüge, Berlin erleben", link: SITE },
];
let lastCheck = 0;

/** iso "YYYY-MM-DD" -> the card of that week (or null when it is not Sunday) */
export function folgeOf(iso) {
  const t = Date.parse(iso + "T12:00:00Z");
  if (new Date(t).getUTCDay() !== 0) return null;
  const week = Math.floor(t / (7 * 86400000));
  return FOLGE[week % FOLGE.length];
}

export async function folgePostSweep(env, database, { force = false, now = Date.now(), iso: forceIso = "" } = {}) {
  if (!force && now - lastCheck < 10 * 60000) return { skipped: "recent" };
  lastCheck = now;
  try {
    if (!database) return { skipped: "no_db" };
    const iso = forceIso || tarihIsoNow(now).iso; // the "day" starts 07:00 Berlin
    const card = force && forceIso ? FOLGE[Math.floor(Date.parse(iso + "T12:00:00Z") / (7 * 86400000)) % FOLGE.length] : folgeOf(iso);
    if (!card) return { skipped: "not_sunday", iso };
    await database.prepare(`CREATE TABLE IF NOT EXISTS folge_weekly (day TEXT PRIMARY KEY, id TEXT, created_at INTEGER)`).run();
    const claim = await database.prepare(`INSERT OR IGNORE INTO folge_weekly (day, id, created_at) VALUES (?, '', ?)`).bind(iso, now).run();
    if (!force && (!claim.meta || !claim.meta.changes)) return { skipped: "done_today", iso };
    const id = `folge-${iso}`;
    const key = `stories/folge/${card.name}.jpg`;
    const r = await database
      .prepare(`INSERT OR IGNORE INTO stories (id, headline, subtext, kiez, kind, author, media_key, media_type, duration_hours, status, ip, created_at, approved_at, link, by_admin, media_hash, text_hash, media_extra, deal, cats, overlay) VALUES (?, ?, ?, ?, ?, ?, ?, 'image', 24, 'approved', '', ?, ?, ?, 1, '', '', '[]', '', ?, NULL)`)
      .bind(id, card.headline, card.subtext + "\n\n#berlin #mykiezberlin #berlintürk", "Ganz Berlin", "info", "My Kiez Berlin", key, now, now, card.link, "")
      .run();
    await database.prepare(`UPDATE folge_weekly SET id = ? WHERE day = ?`).bind(id, iso).run();
    return { ok: true, iso, id, card: card.name, made: !!(r.meta && r.meta.changes) };
  } catch (e) {
    return { error: String((e && e.message) || e) };
  }
}
