// 2026-12-02 (owner "UYGULA"): own card for every religious day of the Diyanet calendar ("Mübarek gün kartı"):
// Kandils, Üç Aylar, Ramazan start, Kadir, Arefe, every Bayram day (Ramazan 3, Kurban 4), Hicri Yılbaşı, Aşure.
// Card: name, date + hijri date, "Ne oldu?" (what happened / why) and "Maneviyatı" (meaning, what to do), greeting.
// Texts: data/mubarek/mubarek_tr.json in islam-datenbank (-> tarih-data.js MUBAREK); admin may change them
// (D1 tarih_edits, md = "m:<key>", valid every year). Dates: Diyanet "Dini Günler Listesi" (DINI), no guessing.
// Story id starts with "tarih_" so web + app keep it in front, directly after Günün Esması.
import { DINI, MUBAREK } from "./tarih-data.js";
import { DRAW, hijriOf, loadEdits, tarihIsoNow } from "./tarih-card.js";

export const MVERSION = "m3"; // m2 2026-12-02 (owner "UYGULA 2 hepsi"): no black windows, text on the background // change when the drawing changes -> new picture keys
const DINI_MAP = new Map(DINI.map((r) => [r[0], r.slice(1)]));
const nextIso = (iso) => new Date(Date.parse(iso + "T12:00:00Z") + 86400000).toISOString().slice(0, 10);

/** Diyanet name -> text key (AREFE without bayram name: the next day decides). */
function keyOf(name, iso) {
  const n = String(name).toLocaleUpperCase("tr");
  if (/ÜÇ AYLAR/.test(n)) return "uc_aylar";
  if (/REGA[İI]/.test(n)) return "regaib";
  if (/M[İI]RA[CÇ]/.test(n)) return "mirac";
  if (/BERAT/.test(n)) return "berat";
  if (/MEVL[İI]/.test(n)) return "mevlid";
  if (/KAD[İI]R/.test(n)) return "kadir";
  if (/RAMAZAN BAŞLANGIC/.test(n)) return "ramazan_bas";
  if (/H[İI]CR[İI] YILBAŞI/.test(n)) return "hicri_yilbasi";
  if (/AŞURE/.test(n)) return "asure";
  if (/AREFE/.test(n)) {
    if (/RAMAZAN/.test(n)) return "ramazan_arefe";
    if (/KURBAN/.test(n)) return "kurban_arefe";
    return (DINI_MAP.get(nextIso(iso)) || []).some((x) => /RAMAZAN/i.test(x)) ? "ramazan_arefe" : "kurban_arefe";
  }
  const b = /(RAMAZAN|KURBAN) BAYRAMI\D*(\d)\.\s*GÜN/.exec(n);
  if (b) return (b[1] === "RAMAZAN" ? "ramazan_" : "kurban_") + b[2];
  return null;
}

/** Religious-day keys of one date (usually 0 or 1, sometimes 2 – e.g. Üç Aylar + Regaib). */
export function mubarekKeys(iso) {
  const out = [];
  for (const name of DINI_MAP.get(iso) || []) { const k = keyOf(name, iso); if (k && MUBAREK[k] && !out.includes(k)) out.push(k); }
  return out;
}

/** Admin changes per key: {nedir, manevi, tebrik, hide} – from D1 tarih_edits "m:<key>". */
export async function loadMubarekEdits(database, keys) {
  const e = {};
  for (const k of keys) e[k] = await loadEdits(database, "m:" + k).catch(() => ({}));
  return e;
}

/** Cards of one date, admin changes applied. */
export function mubarekDay(iso, edits) {
  const d = new Date(iso + "T12:00:00Z"), h = hijriOf(iso);
  return mubarekKeys(iso).map((key) => {
    const t = MUBAREK[key], ed = (edits && edits[key]) || {};
    return {
      key, iso, ad: t.ad, gece: !!t.gece, url: t.url,
      tebrik: ed.tebrik || t.tebrik, nedir: ed.nedir || t.nedir, manevi: ed.manevi || t.manevi,
      orig: { tebrik: t.tebrik, nedir: t.nedir, manevi: t.manevi },
      edited: !!(ed.tebrik || ed.nedir || ed.manevi), hide: !!ed.hide,
      label: d.getUTCDate() + " " + DRAW.MON[d.getUTCMonth()] + " " + d.getUTCFullYear(), weekday: DRAW.DAYN[d.getUTCDay()], hijri: h ? h.label : "",
    };
  });
}

export function mubarekKey(card) {
  return `stories/tarih/mubarek-${card.iso}-${card.key}-${DRAW.fnv(MVERSION + JSON.stringify([card.ad, card.gece, card.tebrik, card.nedir, card.manevi, card.hijri]))}.png`;
}

export function mubarekStoryText(card) {
  return { headline: card.ad + (card.gece ? " – bu gece" : ""), subtext: card.tebrik + " · " + card.label.replace(/ \d{4}$/, "") + (card.hijri ? " · " + card.hijri : "") };
}

/** card = mubarekDay()[i]; assets = {bg: {bytes,mime}, logo: {bytes,mime}} -> PNG bytes */
export async function renderMubarekCard(card, assets) {
  await DRAW.init();
  const { W, H, GOLD, GOLD2, WHITE, SOFT, wrap, txt, toBase64 } = DRAW;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
  svg += `<image href="data:${assets.bg.mime};base64,${toBase64(assets.bg.bytes)}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>`;
  svg += `<rect x="0" y="0" width="${W}" height="${H}" fill="#03130D" fill-opacity="0.4"/>`;
  svg += `<circle cx="540" cy="175" r="82" fill="#FAF6E8" stroke="${GOLD}" stroke-width="5"/>`;
  if (assets.logo) svg += `<image href="data:${assets.logo.mime};base64,${toBase64(assets.logo.bytes)}" x="472" y="107" width="136" height="136" preserveAspectRatio="xMidYMid meet"/>`;
  svg += txt(540, 315, card.gece ? "BU GECE" : "BUGÜN", 36, GOLD, true, "middle");
  let y = 315;
  const [main, sub] = card.ad.split(" · "); // "Kurban Bayramı · 1. Gün" -> big name + smaller day line
  const ts = wrap(main.toLocaleUpperCase("tr"), 76, W - 180, true).length > 2 ? 62 : 76;
  for (const l of wrap(main.toLocaleUpperCase("tr"), ts, W - 180, true)) { y += Math.round(ts * 1.18); svg += txt(540, y, l, ts, GOLD2, true, "middle"); }
  if (sub) { y += 66; svg += txt(540, y, sub.toLocaleUpperCase("tr"), 52, GOLD2, true, "middle"); }
  y += 62;
  svg += txt(540, y, card.label + " · " + card.weekday + (card.gece ? " akşamı" : ""), 36, WHITE, false, "middle");
  if (card.hijri) { y += 48; svg += txt(540, y, card.hijri, 34, SOFT, false, "middle"); }
  y += 40;
  svg += `<line x1="260" y1="${y}" x2="500" y2="${y}" stroke="${GOLD}" stroke-width="2"/><line x1="580" y1="${y}" x2="820" y2="${y}" stroke="${GOLD}" stroke-width="2"/><circle cx="540" cy="${y}" r="12" fill="none" stroke="${GOLD}" stroke-width="3"/>`;
  // two text boxes, font size so that everything fits above the greeting
  const top = y + 44, bot = H - 330, maxW = W - 250;
  let size = 40, parts = [], need = 0;
  for (size of [44, 42, 40, 38, 36, 34, 32, 30, 28, 26]) {
    parts = [["NE OLDU?", card.nedir], ["MANEVİYATI", card.manevi]].map(([h, t]) => ({ h, lines: wrap(t, size, maxW, false) }));
    need = parts.reduce((a, p) => a + 50 + Math.round(size * 1.38) * p.lines.length, 0) + 70;
    if (need <= bot - top) break;
  }
  let by = top + Math.max(0, Math.round((bot - top - need) / 2));
  const before = svg; svg = ""; // was: two black windows – removed 2026-12-02 (owner); text part gets a shadow
  parts.forEach((p, i) => {
    svg += txt(540, by + 34, p.h, 32, GOLD2, true, "middle");
    let ly = by + 50;
    for (const l of p.lines) { ly += Math.round(size * 1.38); svg += txt(540, ly - Math.round(size * 0.3), l, size, WHITE, false, "middle"); }
    by = ly;
    if (i < parts.length - 1) { by += 34; svg += `<line x1="400" y1="${by}" x2="680" y2="${by}" stroke="${GOLD}" stroke-width="2"/><circle cx="540" cy="${by}" r="6" fill="${GOLD}"/>`; by += 36; }
  });
  svg = before + DRAW.shadowed(svg);
  const g = wrap(card.tebrik, 54, W - 200, true);
  g.forEach((l, i) => { svg += txt(540, H - 250 + i * 62 - (g.length - 1) * 31, l, 54, GOLD2, true, "middle"); });
  svg += txt(540, H - 160, "Kaynak: Diyanet (takvim) · Kur'an-ı Kerim · Vikipedi", 28, SOFT, false, "middle");
  svg += txt(540, H - 110, "mykiezberlin.com · İslam", 34, GOLD2, true, "middle");
  svg += `</svg>`;
  return DRAW.png(svg);
}

/** Stories for /api/stories + /api/topic-stories (0, 1 or 2 per day). */
export async function mubarekStories(env, now, site) {
  const { iso, endsInMs } = tarihIsoNow(now);
  const keys = mubarekKeys(iso);
  if (!keys.length) return [];
  const database = env && env.DB ? env.DB : null;
  const cards = mubarekDay(iso, database ? await loadMubarekEdits(database, keys) : {});
  return cards.filter((c) => !c.hide).map((c) => {
    const t = mubarekStoryText(c), key = mubarekKey(c);
    return { id: "tarih_m_" + c.key + "_" + iso, author: "My Kiez Berlin", kiez: "Mübarek Gün", kind: "info", headline: t.headline, subtext: t.subtext,
      media_key: key, image: (site || "") + "media/" + key, link: "https://mykiezberlin.com/islam/#mubarek", cats: ["islam"], endsInMs };
  });
}
