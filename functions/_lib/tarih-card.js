// 2026-12-02 (owner "UYGULA 1 2"): "Tarihte Bugün" card drawn on the server for one real date (YYYY-MM-DD):
//  - Miladi date + HIJRI date after the Diyanet calendar (month starts from Diyanet's "Dini Günler Listesi", no guessing)
//  - Diyanet religious day of that date (Kandil "Bu gece …", Bayram, Aşure …) as a gold band
//  - historical events of that hijri date (hicri_gunler, checked in tr.wikipedia) and of that calendar day (Wikipedia)
//  - the admin's own changes per calendar day (D1 table tarih_edits): delete / edit / add entries, hide the day, own picture
// Drawn as SVG -> PNG with resvg + Noto Sans (same tools as the news pictures, see news-image.js).
import { Resvg, initWasm } from "./render/resvg.mjs";
import wasmModule from "./render/resvg.wasm";
import fontBold from "./render/font-bold.bin";
import fontRegular from "./render/font-regular.bin";
// 2026-12-02: Arabic font (Amiri, SIL OFL) is NOT bundled (bigger bundle -> random 503 on all functions); it is read from
// /assets/fonts/amiri-arabic.ttf only for the Ayet / Dua cards and passed as DRAW.png(svg, [arabicBytes]).
import { ARABIC_CHARS, ARABIC_W } from "./render/widths-ar.js";
import { BOLD_CHARS, BOLD_W, REGULAR_CHARS, REGULAR_W } from "./render/widths.js";
import { BASE, HICRI, MONTHS, DINI } from "./tarih-data.js";

export const VERSION = "t4"; // t3 2026-12-02 (owner "UYGULA 2 hepsi"): no black window, text directly on the background
const _V2 = "t2"; // change when the drawing changes -> new picture keys (t2 2026-12-02: no gold band)
// 2026-12-02 (owner "1 kalksın"): religious days get their own card (mubarek-card.js) -> no gold band on this card any more.
// The data stays (day.dini, admin view); set true to show the band again.
export const SHOW_DINI_BAND = false;
const W = 1080, H = 1920;
const MON = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const HMON = ["Muharrem", "Safer", "Rebîülevvel", "Rebîülâhir", "Cemâziyelevvel", "Cemâziyelâhir", "Recep", "Şâban", "Ramazan", "Şevval", "Zilkade", "Zilhicce"];
const DAYN = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
const TYPE = { o: "OLAY", d: "DOĞUM", v: "VEFAT" };

// ---------- data ----------
function fnv(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); }
const DINI_MAP = new Map(DINI.map((r) => [r[0], r.slice(1)]));

/** Hijri date after Diyanet (null outside 2025-2035). */
export function hijriOf(iso) {
  let m = null;
  for (const r of MONTHS) { if (r[0] <= iso) m = r; else break; }
  if (!m) return null;
  const d = Math.round((Date.parse(iso + "T12:00:00Z") - Date.parse(m[0] + "T12:00:00Z")) / 86400000) + 1;
  if (d > 30) return null; // gap in the list -> no guess
  return { hd: d, hm: m[1], hy: m[2], label: d + " " + HMON[m[1] - 1] + " " + m[2] };
}

function trTitle(s) {
  const fix = { "MİRAC KANDİLİ": "Miraç Kandili", "REGAİB KANDİLİ": "Regaib Kandili", "BERAT KANDİLİ": "Berat Kandili", "MEVLİD KANDİLİ": "Mevlid Kandili",
    "KADİR GECESİ": "Kadir Gecesi", "RAMAZAN BAŞLANGICI": "Ramazan'ın ilk günü", "AREFE": "Arefe Günü", "HİCRİ YILBAŞI": "Hicri Yılbaşı",
    "AŞURE GÜNÜ": "Aşure Günü", "ÜÇ AYLARIN BAŞLANGICI": "Üç Ayların Başlangıcı" };
  const k = String(s).trim();
  if (fix[k]) return fix[k];
  return k.toLocaleLowerCase("tr").replace(/(^|[\s(])(\p{L})/gu, (a, b, c) => b + c.toLocaleUpperCase("tr")).replace(/\. Gün\)/, ". Gün)");
}
/** Diyanet religious days of the date, e.g. ["Bu gece: Regaib Kandili", "Bugün: Üç Ayların Başlangıcı"] */
function diniOf(iso) {
  return (DINI_MAP.get(iso) || []).map((n) => {
    const t = trTitle(n);
    return (/kandil|gecesi/i.test(t) ? "Bu gece: " : "Bugün: ") + t;
  });
}

/** Everything known for one date, admin changes applied. edits = {del:[], edit:{}, add:[], hide, img} */
export function tarihDay(iso, edits) {
  const ed = edits || {};
  const md = iso.slice(5);
  const h = hijriOf(iso);
  const all = [];
  for (const a of ed.add || []) all.push({ id: a.id, year: String(a.year || ""), text: a.text, type: a.type || "o", topic: "i", url: a.url || "", added: true, hijri: false });
  if (h) for (const r of HICRI) if (r[0] === h.hm && r[1] === h.hd) all.push({ id: "h" + fnv(r[0] + "|" + r[1] + "|" + r[3]), year: "H. " + r[2], text: r[3], type: r[4], topic: "i", url: r[5], hijri: true });
  for (const r of BASE[md] || []) all.push({ id: fnv(md + "|" + r[0] + "|" + r[1]), year: String(r[0]), text: r[1], type: r[2], topic: r[3], url: r[4], hijri: false });
  const del = new Set(ed.del || []);
  const items = all.map((x) => ({ ...x, deleted: del.has(x.id), text: (ed.edit && ed.edit[x.id]) || x.text, edited: !!(ed.edit && ed.edit[x.id]) }));
  const d = new Date(iso + "T12:00:00Z");
  return {
    iso, md, hijri: h ? h.label : "", dini: diniOf(iso), hide: !!ed.hide, img: ed.img || "",
    label: d.getUTCDate() + " " + MON[d.getUTCMonth()] + " " + d.getUTCFullYear(), weekday: DAYN[d.getUTCDay()],
    items,
  };
}

/** The entries shown on the card (max 4, max 3 with a religious-day band): admin additions, hijri, religious, Ottoman. */
export function cardItems(day) {
  const live = day.items.filter((x) => !x.deleted);
  const rank = (x) => (x.added ? 0 : x.hijri ? 1 : x.topic === "i" ? 2 : 3) * 10 + ({ o: 0, v: 1, d: 2 }[x.type] ?? 3);
  const max = SHOW_DINI_BAND && day.dini.length ? 3 : 4;
  const sel = live.slice().sort((a, b) => rank(a) - rank(b)).slice(0, max);
  const y = (x) => { const n = parseInt(String(x.year).replace(/^H\.\s*/, ""), 10); return x.hijri ? -100000 + n : isNaN(n) ? 0 : n; };
  const top = sel[0]; // most important (rank order) – used for the story text
  return { sel: sel.sort((a, b) => y(a) - y(b)), more: Math.max(0, live.length - sel.length), top };
}

/** Story text for the list (headline + subtext) – null when nothing to show / hidden. */
export function tarihStoryText(day) {
  const { sel, more, top } = cardItems(day);
  const dini = SHOW_DINI_BAND ? day.dini : [];
  if (day.hide || (!sel.length && !dini.length && !day.img)) return null;
  const first = dini[0] || (top ? top.year + ": " + top.text : "");
  const total = dini.length + sel.length + more;
  return { headline: "Tarihte Bugün – " + day.label.replace(/ \d{4}$/, "") + (day.hijri ? " · " + day.hijri : ""), subtext: first + (total > 1 ? " · +" + (total - 1) + " kayıt daha" : "") };
}

/** Short hash of what the card shows -> picture key changes when the content changes. */
export function cardKey(day) {
  const { sel, more } = cardItems(day);
  return `stories/tarih/card-${day.iso}-${fnv(VERSION + JSON.stringify([day.hijri, day.dini, sel.map((x) => [x.year, x.text, x.type]), more]))}.png`;
}

// ---------- drawing ----------
const WB = new Map([...BOLD_CHARS].map((c, i) => [c, BOLD_W[i]]));
const WR = new Map([...REGULAR_CHARS].map((c, i) => [c, REGULAR_W[i]]));
function textW(s, size, bold) { const m = bold ? WB : WR; let t = 0; for (const c of String(s)) t += m.has(c) ? m.get(c) : 700; return (t / 1000) * size; }
function wrap(text, size, maxW, bold) {
  const words = String(text || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const lines = []; let cur = "";
  for (const w of words) { const n = cur ? cur + " " + w : w; if (cur && textW(n, size, bold) > maxW) { lines.push(cur); cur = w; } else cur = n; }
  if (cur) lines.push(cur);
  return lines;
}
const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function toBase64(buffer) {
  let binary = ""; const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
let ready = null;
function init() { if (!ready) ready = initWasm(wasmModule).catch((e) => { ready = null; throw e; }); return ready; }
const GOLD = "#D4AF37", GOLD2 = "#F0D682", WHITE = "#FAF7EE", SOFT = "#D6E2DA";
// 2026-12-02 (owner): no black window any more – text straight on the background, readable through a soft shadow
// 2026-12-02: the blur filter (feDropShadow) made the live renderer fail (503, too much work) -> SHADOW is empty now and
// shadowed(svgPart) draws a dark copy of the part 3 px lower under it instead (no filter, cheap).
const SHADOW = "";
function shadowed(part) {
  const dark = part.replace(/(fill|stroke)="#[0-9A-Fa-f]{6}"/g, '$1="#000000"').replace(/<image[^>]*>/g, "");
  return `<g opacity="0.55" transform="translate(0,4)">${dark}</g><g opacity="0.45" transform="translate(2,2)">${dark}</g>` + part;
}
const VEIL = `<rect x="0" y="0" width="1080" height="1920" fill="#000000" fill-opacity="0.22"/>`;
const WA = new Map([...ARABIC_CHARS].map((c, i) => [c, ARABIC_W[i]]));
function textWAr(s, size) { let t = 0; for (const c of String(s)) t += WA.has(c) ? WA.get(c) : 500; return (t / 1000) * size; }
function wrapAr(text, size, maxW) {
  const words = String(text || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const lines = []; let cur = "";
  for (const w of words) { const n = cur ? cur + " " + w : w; if (cur && textWAr(n, size) > maxW) { lines.push(cur); cur = w; } else cur = n; }
  if (cur) lines.push(cur);
  return lines;
}
const txtAr = (x, y, s, size, fill) => `<text x="${x}" y="${y}" font-family="Amiri" font-size="${size}" fill="${fill}" direction="rtl" text-anchor="middle">${esc(s)}</text>`;
const txt = (x, y, s, size, fill, bold, anchor) => `<text x="${x}" y="${y}" font-family="Noto Sans" font-weight="${bold ? 700 : 400}" font-size="${size}" fill="${fill}"${anchor ? ` text-anchor="${anchor}"` : ""}>${esc(s)}</text>`;

/** day = tarihDay(); assets = {bg: {bytes,mime}, logo: {bytes,mime}} -> PNG bytes */
export async function renderTarihCard(day, assets) {
  await init();
  const { sel, more } = cardItems(day);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
  svg += `<image href="data:${assets.bg.mime};base64,${toBase64(assets.bg.bytes)}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>`;
  svg += VEIL;
  svg += `<circle cx="540" cy="180" r="92" fill="#FAF6E8" stroke="${GOLD}" stroke-width="5"/>`;
  if (assets.logo) svg += `<image href="data:${assets.logo.mime};base64,${toBase64(assets.logo.bytes)}" x="465" y="105" width="150" height="150" preserveAspectRatio="xMidYMid meet"/>`;
  svg += txt(540, 360, "TARİHTE BUGÜN", 72, GOLD2, true, "middle");
  svg += txt(540, 450, day.label.replace(/ \d{4}$/, ""), 80, WHITE, false, "middle");
  svg += txt(540, 512, day.weekday + (day.hijri ? " · " + day.hijri : ""), 38, SOFT, false, "middle");
  svg += `<line x1="260" y1="552" x2="500" y2="552" stroke="${GOLD}" stroke-width="2"/><line x1="580" y1="552" x2="820" y2="552" stroke="${GOLD}" stroke-width="2"/><circle cx="540" cy="552" r="12" fill="none" stroke="${GOLD}" stroke-width="3"/>`;
  let top = 600;
  for (const d of SHOW_DINI_BAND ? day.dini : []) { // gold band per religious day
    const lines = wrap(d, 44, W - 260, true);
    const hh = 40 + lines.length * 56;
    svg += `<rect x="100" y="${top}" width="${W - 200}" height="${hh}" rx="28" fill="${GOLD}"/>`;
    lines.forEach((l, i) => { svg += txt(540, top + 62 + i * 56, l, 44, "#1B2A1F", true, "middle"); });
    top += hh + 24;
  }
  const areaTop = top + 30, areaBot = H - 300, maxW = W - 260;
  let size = 52, blocks = [], need = 0;
  for (size of [54, 50, 46, 42, 38, 35, 32, 29, 26]) {
    blocks = sel.map((x) => ({ x, lines: wrap(x.text, size, maxW, false) }));
    need = blocks.reduce((a, b) => a + Math.round(size * 1.35) + 14 + b.lines.length * Math.round(size * 1.3), 0) + 48 * Math.max(0, blocks.length - 1);
    if (need <= areaBot - areaTop) break;
  }
  if (blocks.length) {
    let y = areaTop + Math.max(0, Math.round((areaBot - areaTop - need) / 2));
    const before = svg; svg = ""; // was: black window (rect fill-opacity 0.5) – removed 2026-12-02; text part gets a shadow
    const ys = Math.round(size * 1.35);
    blocks.forEach((b, i) => {
      const yr = b.x.year.startsWith("-") ? "MÖ " + b.x.year.slice(1) : b.x.year;
      svg += txt(130, y + ys - 8, yr, ys, GOLD2, true);
      const tag = b.x.hijri ? "HİCRÎ" : TYPE[b.x.type] || "OLAY";
      const lx = 130 + textW(yr, ys, true) + 22, ts = Math.round(size * 0.58), tw = textW(tag, ts, true);
      svg += `<rect x="${lx}" y="${y + Math.round(size * 0.35)}" width="${tw + 26}" height="${ts + 16}" rx="12" fill="none" stroke="${GOLD}" stroke-width="2"/>`;
      svg += txt(lx + 13, y + Math.round(size * 0.35) + ts + 3, tag, ts, GOLD2, true);
      y += ys + 14;
      for (const l of b.lines) { y += Math.round(size * 1.3); svg += txt(130, y - Math.round(size * 0.3), l, size, WHITE, false); }
      if (i < blocks.length - 1) { y += 24; svg += `<line x1="400" y1="${y}" x2="680" y2="${y}" stroke="${GOLD}" stroke-width="2"/><circle cx="540" cy="${y}" r="6" fill="${GOLD}"/>`; y += 32; }
    });
    svg = before + shadowed(svg);
  }
  if (more) svg += txt(540, H - 262, "+" + more + " kayıt daha", 30, SOFT, false, "middle");
  svg += txt(540, H - 190, "Kaynak: Vikipedi · Diyanet (Hicrî takvim)", 30, SOFT, false, "middle");
  svg += txt(540, H - 140, "mykiezberlin.com · İslam", 34, GOLD2, true, "middle");
  svg += `</svg>`;
  return renderPng(svg); // 2026-12-02: same renderer as the other cards (frees memory)
}

// 2026-12-02: drawing helpers shared with mubarek-card.js (religious-day cards)
export const DRAW = { W, H, GOLD, GOLD2, WHITE, SOFT, MON, DAYN, wrap, textW, txt, esc, toBase64, init, fnv, SHADOW, VEIL, shadowed, wrapAr, textWAr, txtAr,
  png: renderPng };
// 2026-12-02: free the wasm memory after every picture (before: it stayed used -> later cards in the same worker failed with 503)
function renderPng(svg, extraFonts) {
  const r = new Resvg(svg, { fitTo: { mode: "original" }, font: { fontBuffers: [new Uint8Array(fontBold), new Uint8Array(fontRegular), ...(extraFonts || []).map((f) => new Uint8Array(f))], defaultFontFamily: "Noto Sans", loadSystemFonts: false } });
  const img = r.render();
  try { return img.asPng(); } finally { try { img.free(); } catch (e) {} try { r.free(); } catch (e) {} }
}

// ---------- admin changes (D1) ----------
let tableReady = false;
async function table(database) {
  if (!tableReady) { await database.prepare(`CREATE TABLE IF NOT EXISTS tarih_edits (md TEXT PRIMARY KEY, data TEXT, updated_at INTEGER)`).run(); tableReady = true; }
}
export async function loadEdits(database, md) {
  if (!database) return {};
  await table(database);
  const row = await database.prepare(`SELECT data FROM tarih_edits WHERE md = ?`).bind(md).first().catch(() => null);
  try { return row ? JSON.parse(row.data) || {} : {}; } catch (e) { return {}; }
}
export async function saveEdits(database, md, data) {
  await table(database);
  await database.prepare(`INSERT INTO tarih_edits (md, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(md) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`)
    .bind(md, JSON.stringify(data), Date.now()).run();
}

/** Berlin calendar date of the story shown now (new card at 07:00 Berlin, like Günün Esması). */
export function tarihIsoNow(now) {
  const p = {};
  new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date(now)).forEach((x) => { p[x.type] = Number(x.value); });
  const day = Date.UTC(p.year, p.month - 1, p.day) - (p.hour < 7 ? 86400000 : 0);
  const mins = (p.hour < 7 ? 7 - p.hour : 31 - p.hour) * 60 - p.minute;
  return { iso: new Date(day).toISOString().slice(0, 10), endsInMs: mins * 60000 };
}

/** Story object for /api/stories + /api/topic-stories, or null. */
export async function tarihStory(env, now, site) {
  const { iso, endsInMs } = tarihIsoNow(now);
  const database = env && env.DB ? env.DB : null;
  const day = tarihDay(iso, await loadEdits(database, iso.slice(5)).catch(() => ({})));
  const t = tarihStoryText(day);
  if (!t) return null;
  const key = day.img || cardKey(day);
  return { id: "tarih_" + iso, author: "My Kiez Berlin", kiez: "Tarihte Bugün", kind: "info", headline: t.headline, subtext: t.subtext,
    media_key: key, image: (site || "") + "media/" + key, link: "https://mykiezberlin.com/islam/#tarih", cats: ["islam"], endsInMs }; // 2026-12-02: link -> İslam page
}
