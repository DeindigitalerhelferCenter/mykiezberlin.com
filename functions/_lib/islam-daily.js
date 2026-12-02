// 2026-12-02 (owner "UYGULA" step 2): "Günün Ayeti · Hadisi · Duası" – one story with 3 pictures every day 07:00 Berlin
// (folder "islam", right after Esma / religious-day card). Data: public/assets/islam/gun/NNN.json (tools/gen_islam_daily.py,
// source islam-datenbank data/daily – Diyanet meal, Sahih/Hasan hadith, Qur'an + Sahih/Hasan prayers). Day NNN = day of the year
// (29 Feb and 31 Dec in leap years use 365). The İslam page (/islam/) shows the same file in full (with Arabic).
// Cards are drawn on the server (resvg, Turkish text; Arabic is only on the page – the card font has no Arabic letters).
import { DRAW, hijriOf, tarihIsoNow } from "./tarih-card.js";

export const GVERSION = "g1"; // change when the drawing changes -> new picture keys
export const KINDS = ["ayet", "hadis", "dua"];
const HEAD = { ayet: "GÜNÜN AYETİ", hadis: "GÜNÜN HADİSİ", dua: "GÜNÜN DUASI" };

/** day of the year 1..365 for an ISO date */
export function gunOf(iso) {
  const d = Date.parse(iso + "T12:00:00Z"), y0 = Date.parse(iso.slice(0, 4) + "-01-01T12:00:00Z");
  return Math.min(365, Math.round((d - y0) / 86400000) + 1);
}
export async function loadGun(env, origin, iso) {
  const r = await env.ASSETS.fetch(new URL("/assets/islam/gun/" + String(gunOf(iso)).padStart(3, "0") + ".json", origin));
  if (!r.ok) throw new Error("gun " + r.status);
  return r.json();
}

/** text + source line shown on the card of one kind */
export function cardText(g, kind) {
  if (kind === "ayet") return { title: g.ayet.sure + " sûresi, " + g.ayet.ref.split(":")[1] + ". âyet", body: g.ayet.tr, src: "Kur'ân-ı Kerîm " + g.ayet.ref + " · Diyanet meali" };
  if (kind === "hadis") return { title: g.hadis.baslik, body: g.hadis.tr, extra: g.hadis.sunnet, src: g.hadis.kaynak + (g.hadis.no ? " " + g.hadis.no : "") + " · " + g.hadis.derece };
  return { title: g.dua.tur === "kuran" ? "Kur'ân'dan bir dua" : "Peygamberimiz'in duası", body: g.dua.tr + (g.dua.eksik ? " (duanın Arapça aslı İslam sayfasında)" : ""), src: g.dua.kaynak + (g.dua.no ? " " + g.dua.no : "") + (g.dua.derece && g.dua.derece !== "Kur'ân" ? " · " + g.dua.derece : "") };
}
export function gunKey(iso, g, kind) {
  return `stories/tarih/gun-${iso}-${kind}-${DRAW.fnv(GVERSION + JSON.stringify(cardText(g, kind)))}.png`;
}

/** PNG of one card. assets = {bg, logo} like the other cards */
export async function renderGunCard(iso, g, kind, assets) {
  await DRAW.init();
  const { W, H, GOLD, GOLD2, WHITE, SOFT, MON, DAYN, wrap, txt, toBase64 } = DRAW;
  const c = cardText(g, kind), d = new Date(iso + "T12:00:00Z"), h = hijriOf(iso);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
  svg += `<image href="data:${assets.bg.mime};base64,${toBase64(assets.bg.bytes)}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>`;
  svg += `<circle cx="540" cy="175" r="82" fill="#FAF6E8" stroke="${GOLD}" stroke-width="5"/>`;
  if (assets.logo) svg += `<image href="data:${assets.logo.mime};base64,${toBase64(assets.logo.bytes)}" x="472" y="107" width="136" height="136" preserveAspectRatio="xMidYMid meet"/>`;
  svg += txt(540, 345, HEAD[kind], 70, GOLD2, true, "middle");
  svg += txt(540, 405, d.getUTCDate() + " " + MON[d.getUTCMonth()] + " · " + DAYN[d.getUTCDay()] + (h ? " · " + h.label : ""), 34, SOFT, false, "middle");
  svg += `<line x1="260" y1="445" x2="500" y2="445" stroke="${GOLD}" stroke-width="2"/><line x1="580" y1="445" x2="820" y2="445" stroke="${GOLD}" stroke-width="2"/><circle cx="540" cy="445" r="12" fill="none" stroke="${GOLD}" stroke-width="3"/>`;
  const top = 500, bot = H - 250, maxW = W - 250;
  let size = 44, tl = [], bl = [], xl = [], need = 0, cut = false;
  const measure = (s) => {
    tl = wrap(c.title, Math.round(s * 0.9), maxW, true);
    bl = wrap((kind === "ayet" ? "“" : "") + c.body + (kind === "ayet" ? "”" : ""), s, maxW, false);
    xl = c.extra ? wrap("Sünnet: " + c.extra, Math.round(s * 0.8), maxW, false) : [];
    return 45 + tl.length * Math.round(s * 1.15) + 24 + bl.length * Math.round(s * 1.35) + (xl.length ? 30 + xl.length * Math.round(s * 1.1) : 0) + 30;
  };
  for (size of [52, 48, 44, 41, 38, 35, 32, 30]) { need = measure(size); if (need <= bot - top) break; }
  if (need > bot - top) { // very long text: cut whole lines, the full text is on the İslam page
    const lh = Math.round(size * 1.35);
    while (need > bot - top - lh && bl.length > 3) { bl.pop(); need -= lh; }
    bl[bl.length - 1] = bl[bl.length - 1].replace(/[\s,.;:]*$/, "") + " …";
    bl.push("(devamı: mykiezberlin.com/islam)"); cut = true;
  }
  let y = top + Math.max(0, Math.round((bot - top - need) / 2));
  svg += `<rect x="80" y="${y}" width="${W - 160}" height="${need}" rx="34" fill="#000000" fill-opacity="0.55" stroke="${GOLD}" stroke-opacity="0.45" stroke-width="2"/>`;
  let cur = y + 45; // top of the next line; text baseline ≈ top + 0.95 × size
  const line = (l, s, lh, fill, bold) => { svg += txt(125, cur + Math.round(s * 0.95), l, s, fill, bold); cur += lh; };
  for (const l of tl) line(l, Math.round(size * 0.9), Math.round(size * 1.15), GOLD2, true);
  cur += 24;
  bl.forEach((l, i) => { const last = cut && i === bl.length - 1; line(l, last ? Math.round(size * 0.7) : size, Math.round(size * 1.35), last ? SOFT : WHITE, false); });
  if (xl.length) { cur += 30; for (const l of xl) line(l, Math.round(size * 0.8), Math.round(size * 1.1), GOLD2, false); }
  for (const [i, l] of wrap(c.src, 28, W - 200, false).entries()) svg += txt(540, H - 190 + i * 36, l, 28, SOFT, false, "middle");
  svg += txt(540, H - 110, "mykiezberlin.com · İslam", 34, GOLD2, true, "middle");
  svg += `</svg>`;
  return DRAW.png(svg);
}

/** one story with 3 pictures (ayet, hadis, dua) for /api/stories – null if the data file is missing */
export async function gunStory(env, now, origin) {
  const { iso, endsInMs } = tarihIsoNow(now);
  const g = await loadGun(env, origin, iso);
  const keys = KINDS.map((k) => gunKey(iso, g, k));
  return { id: "tarih_g_" + iso, author: "My Kiez Berlin", kiez: "Ayet · Hadis · Dua", kind: "info",
    headline: "Günün Ayeti, Hadisi ve Duası", subtext: g.ayet.sure + " " + g.ayet.ref + " · " + g.hadis.baslik,
    media_key: keys[0], keys, link: "https://mykiezberlin.com/islam/#gunun", cats: ["islam"], endsInMs };
}
