// 2026-12-13 (owner "UYGULA": a = every day another prophet card, the video once a week on Friday, this time the video
// tomorrow 14.12.; b = 07:00; d = Turkish + German): "Günün Peygamberi" as an OWN admin story (author "My Kiez Berlin",
// by_admin = 1, folder 🕌 İslam) -> the existing sweeps send it on: Telegram, Facebook + Instagram, Social-Planer packs.
// Cards: public/assets/peygamberler/pey-<slug>.jpg (1080x1920, made by the scratch tool pey_kart.py), served as
// /media/stories/peygamberler/pey-<slug>.jpg. 34 cards in the order of the site (25 prophets, then persons), then again.
// Videos (square, TR + DE, < 20 MB for Telegram) in R2: stories/peygamberler/video-tr.mp4 / video-de.mp4.
// Every button/link opens https://mykiezberlin.com/islam/peygamberler/. Runs from GET /api/stories from 07:00 Berlin,
// at most once a day (table pey_daily). Never throws.
import { tarihIsoNow } from "./tarih-card.js";

const SITE = "https://mykiezberlin.com";
const PAGE = SITE + "/islam/peygamberler/";
export const PEY = [{"slug": "adem", "tr": "Hz. Âdem (a.s.)", "de": "Adam", "pey": 1}, {"slug": "idris", "tr": "Hz. İdrîs (a.s.)", "de": "Idris (Henoch)", "pey": 1}, {"slug": "nuh", "tr": "Hz. Nûh (a.s.)", "de": "Nuh (Noah)", "pey": 1}, {"slug": "hud", "tr": "Hz. Hûd (a.s.)", "de": "Hud", "pey": 1}, {"slug": "salih", "tr": "Hz. Sâlih (a.s.)", "de": "Salih", "pey": 1}, {"slug": "ibrahim", "tr": "Hz. İbrâhîm (a.s.)", "de": "Ibrahim (Abraham)", "pey": 1}, {"slug": "lut", "tr": "Hz. Lût (a.s.)", "de": "Lut (Lot)", "pey": 1}, {"slug": "ismail", "tr": "Hz. İsmâîl (a.s.)", "de": "Ismail (Ismael)", "pey": 1}, {"slug": "ishak", "tr": "Hz. İshâk (a.s.)", "de": "Ishaq (Isaak)", "pey": 1}, {"slug": "yakub", "tr": "Hz. Ya'kûb (a.s.)", "de": "Yaqub (Jakob)", "pey": 1}, {"slug": "yusuf", "tr": "Hz. Yûsuf (a.s.)", "de": "Yusuf (Josef)", "pey": 1}, {"slug": "eyyub", "tr": "Hz. Eyyûb (a.s.)", "de": "Ayyub (Hiob)", "pey": 1}, {"slug": "suayb", "tr": "Hz. Şuayb (a.s.)", "de": "Schuaib", "pey": 1}, {"slug": "musa", "tr": "Hz. Mûsâ (a.s.)", "de": "Musa (Mose)", "pey": 1}, {"slug": "harun", "tr": "Hz. Hârûn (a.s.)", "de": "Harun (Aaron)", "pey": 1}, {"slug": "zulkifl", "tr": "Hz. Zülkifl (a.s.)", "de": "Dhul-Kifl", "pey": 1}, {"slug": "davud", "tr": "Hz. Dâvûd (a.s.)", "de": "Dawud (David)", "pey": 1}, {"slug": "suleyman", "tr": "Hz. Süleyman (a.s.)", "de": "Sulaiman (Salomo)", "pey": 1}, {"slug": "ilyas", "tr": "Hz. İlyâs (a.s.)", "de": "Ilyas (Elias)", "pey": 1}, {"slug": "elyesa", "tr": "Hz. Elyesâ (a.s.)", "de": "Alyasa (Elisa)", "pey": 1}, {"slug": "yunus", "tr": "Hz. Yûnus (a.s.)", "de": "Yunus (Jona)", "pey": 1}, {"slug": "zekeriyya", "tr": "Hz. Zekeriyyâ (a.s.)", "de": "Zakariya (Zacharias)", "pey": 1}, {"slug": "yahya", "tr": "Hz. Yahyâ (a.s.)", "de": "Yahya (Johannes)", "pey": 1}, {"slug": "isa", "tr": "Hz. Îsâ (a.s.)", "de": "Isa (Jesus)", "pey": 1}, {"slug": "muhammed", "tr": "Hz. Muhammed (s.a.v.)", "de": "Muhammad (Friede sei mit ihm)", "pey": 1}, {"slug": "hizir", "tr": "Hz. Hızır (a.s.)", "de": "Al-Khidr", "pey": 1}, {"slug": "uzeyr", "tr": "Hz. Üzeyr (a.s.)", "de": "Uzair (Esra)", "pey": 1}, {"slug": "lokman", "tr": "Hz. Lokmân", "de": "Luqman", "pey": 0}, {"slug": "zulkarneyn", "tr": "Zülkarneyn", "de": "Dhul-Qarnain", "pey": 0}, {"slug": "meryem", "tr": "Hz. Meryem", "de": "Maryam (Maria)", "pey": 0}, {"slug": "asiye", "tr": "Hz. Âsiye", "de": "Asiya", "pey": 0}, {"slug": "belkis", "tr": "Belkıs", "de": "Königin von Saba", "pey": 0}, {"slug": "karun", "tr": "Kârûn", "de": "Qarun (Korah)", "pey": 0}, {"slug": "haman", "tr": "Hâmân", "de": "Haman", "pey": 0}];
const START = Date.parse("2026-12-13T12:00:00Z"); // 13.12.2026 = card 1 (Hz. Âdem)
const VIDEO_EXTRA = ["2026-12-14"]; // owner: this time the video tomorrow, then every Friday
let lastCheck = 0;

export function peyOf(iso) {
  const k = Math.round((Date.parse(iso + "T12:00:00Z") - START) / 86400000);
  if (k < 0) return null;
  return { n: (k % PEY.length) + 1, ...PEY[k % PEY.length] };
}
export function videoDay(iso) {
  return VIDEO_EXTRA.includes(iso) || new Date(Date.parse(iso + "T12:00:00Z")).getUTCDay() === 5;
}

const TAGS = "\n\n#Kuran #Peygamberler #İslam #Koran #Propheten #MyKiezBerlin #berlintürk";
function cardTexts(c) {
  const headline = c.pey ? `Günün Peygamberi: ${c.tr} · Prophet des Tages: ${c.de}` : `Kur'an'dan bir şahıs: ${c.tr} · Eine Person aus dem Koran: ${c.de}`;
  const subtext = `📖 ${c.tr} – Kur'an'da adı geçen 25 peygamber ve 9 şahsın hayatı, her gün bir tanesi. Ücretsiz, reklamsız, 4 dilde video.\n` +
    `📖 ${c.de} – das Leben der 25 Propheten und 9 Personen im Koran, jeden Tag eine. Kostenlos, ohne Werbung, Video in 4 Sprachen.\n\n👉 ${PAGE}` + TAGS;
  return { headline, subtext };
}

async function insert(database, row, now) {
  const r = await database
    .prepare(`INSERT OR IGNORE INTO stories (id, headline, subtext, kiez, kind, author, media_key, media_type, duration_hours, status, ip, created_at, approved_at, link, by_admin, media_hash, text_hash, media_extra, deal, cats, overlay) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 24, 'approved', '', ?, ?, ?, 1, '', '', '[]', '', ?, NULL)`)
    .bind(row.id, row.headline, row.subtext.slice(0, 2000), "Ganz Berlin", "info", "My Kiez Berlin", row.key, row.type, now, now, PAGE, "islam")
    .run();
  return !!(r.meta && r.meta.changes);
}

export async function peygamberPostSweep(env, database, { force = false, now = Date.now(), iso: forceIso = "" } = {}) {
  if (!force && now - lastCheck < 10 * 60000) return { skipped: "recent" };
  lastCheck = now;
  try {
    if (!database) return { skipped: "no_db" };
    const iso = forceIso || tarihIsoNow(now).iso; // the "day" starts 07:00 Berlin
    const c = peyOf(iso);
    if (!c) return { skipped: "before_start", iso };
    await database.prepare(`CREATE TABLE IF NOT EXISTS pey_daily (day TEXT PRIMARY KEY, ids TEXT, created_at INTEGER)`).run();
    const claim = await database.prepare(`INSERT OR IGNORE INTO pey_daily (day, ids, created_at) VALUES (?, '', ?)`).bind(iso, now).run();
    if (!force && (!claim.meta || !claim.meta.changes)) return { skipped: "done_today", iso };
    const made = [];
    const t = cardTexts(c);
    if (await insert(database, { id: `pey-${iso}`, ...t, key: `stories/peygamberler/pey-${c.slug}.jpg`, type: "image" }, now)) made.push(`pey-${iso}`);
    if (videoDay(iso)) {
      const v = [
        { lang: "tr", headline: "🎬 Kur'an'da Geçen Peygamberler ve Şahıslar – tanıtım videosu",
          subtext: `25 peygamber • 9 şahıs • 350'den fazla resim · Ücretsiz • Reklamsız • Üyeliksiz\nVideo 4 dilde: Türkçe, Deutsch, Français, English\n\n👉 ${PAGE}` + TAGS },
        { lang: "de", headline: "🎬 Die Propheten und Personen im Koran – Vorstellungsvideo",
          subtext: `25 Propheten • 9 Personen • über 350 Bilder · Kostenlos • Ohne Werbung • Ohne Anmeldung\nVideo in 4 Sprachen: Deutsch, Türkçe, Français, English\n\n👉 ${PAGE}?lang=de` + TAGS },
      ];
      for (const x of v) {
        const id = `pey-video-${x.lang}-${iso}`;
        if (env.BUCKET && !(await env.BUCKET.head(`stories/peygamberler/video-${x.lang}.mp4`).catch(() => null))) continue;
        if (await insert(database, { id, headline: x.headline, subtext: x.subtext, key: `stories/peygamberler/video-${x.lang}.mp4`, type: "video" }, now + (x.lang === "de" ? 1 : 0))) made.push(id);
      }
    }
    await database.prepare(`UPDATE pey_daily SET ids = ? WHERE day = ?`).bind(made.join(","), iso).run();
    return { ok: true, iso, card: c.slug, n: c.n, made };
  } catch (e) {
    return { error: String((e && e.message) || e) };
  }
}
