// 2026-12-08 (owner: "Türkiye'de, Almanya'da ve dünyada olmuş olaylar – 3 ayrı takvim, 7'den 4-5'i paylaşılsın"):
// "Tarihte Bugün" in three calendars – one story, up to 3 pictures (Türkiye · Almanya/Deutschland · Dünya), 07:00 Berlin, 24 h.
// Data: public/assets/takvim3/MM-DD.json (tools/gen_takvim3.py from islam-datenbank data/tarihte_bugun/takvim3.json) –
// only events whose exact date is written in the linked Wikipedia article (proof, see islam-datenbank tools/build_takvim3.py).
// The pictures are drawn ON THE PC (tools/prerender-cards.mjs) and uploaded to R2 – the server NEVER draws them (CPU limit,
// Error 1102); functions/media only serves them from R2.
import { DRAW, tarihIsoNow, hijriOf } from "./tarih-card.js";

export const T3VERSION = "t2"; // t2 2026-12-08: own background colour per calendar // change when the drawing changes -> new picture keys
export const CATS = ["TR", "DE", "WORLD"];
const HEAD = {
  TR: { top: "TARİHTE BUGÜN", sub: "TÜRKİYE", src: "Kaynak: Vikipedi · tarih makalede doğrulandı" },
  DE: { top: "HEUTE IN DER GESCHICHTE", sub: "DEUTSCHLAND · ALMANYA", src: "Quelle: Wikipedia · Datum im Artikel geprüft" },
  WORLD: { top: "TARİHTE BUGÜN", sub: "DÜNYA", src: "Kaynak: Vikipedi · tarih makalede doğrulandı" },
};
// 2026-12-08 (owner: "her takvimin ayrı arka plan rengi olsun"): colour over the picture – TR red, DE dark blue, WORLD teal
const TINT = { TR: ["#8B0A14", "#3A0408"], DE: ["#16244A", "#070B1C"], WORLD: ["#0B5560", "#03252B"] };
const MON_DE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const DAY_DE = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];

export async function loadT3(env, origin, iso) {
  const r = await env.ASSETS.fetch(new URL("/assets/takvim3/" + iso.slice(5) + ".json", origin));
  if (!r.ok) return null;
  return r.json();
}
export function t3Key(iso, cat, items) {
  return `stories/tarih/t3-${iso}-${cat.toLowerCase()}-${DRAW.fnv(T3VERSION + JSON.stringify(items))}.png`;
}

/** PNG of one calendar card (drawn on the PC only) */
export async function renderT3Card(iso, cat, items, assets) {
  await DRAW.init();
  const { W, H, GOLD, GOLD2, WHITE, SOFT, MON, DAYN, wrap, txt, toBase64, textW } = DRAW;
  const d = new Date(iso + "T12:00:00Z"), h = hijriOf(iso), head = HEAD[cat];
  const date = cat === "DE" ? d.getUTCDate() + ". " + MON_DE[d.getUTCMonth()] + " · " + DAY_DE[d.getUTCDay()]
    : d.getUTCDate() + " " + MON[d.getUTCMonth()] + " · " + DAYN[d.getUTCDay()] + (h ? " · " + h.label : "");
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
  svg += `<image href="data:${assets.bg.mime};base64,${toBase64(assets.bg.bytes)}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>`;
  const [t1, t2] = TINT[cat];
  svg += `<defs><linearGradient id="tint" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t1}"/><stop offset="1" stop-color="${t2}"/></linearGradient></defs>`;
  svg += `<rect width="${W}" height="${H}" fill="url(#tint)" opacity="0.82"/>`;
  svg += DRAW.VEIL;
  svg += `<circle cx="540" cy="165" r="78" fill="#FAF6E8" stroke="${GOLD}" stroke-width="5"/>`;
  if (assets.logo) svg += `<image href="data:${assets.logo.mime};base64,${toBase64(assets.logo.bytes)}" x="475" y="100" width="130" height="130" preserveAspectRatio="xMidYMid meet"/>`;
  const before = svg; svg = "";
  svg += txt(540, 312, head.top, cat === "DE" ? 54 : 62, GOLD2, true, "middle");
  svg += txt(540, 372, head.sub, 44, WHITE, true, "middle");
  svg += txt(540, 422, date, 32, SOFT, false, "middle");
  svg += `<line x1="260" y1="458" x2="500" y2="458" stroke="${GOLD}" stroke-width="2"/><line x1="580" y1="458" x2="820" y2="458" stroke="${GOLD}" stroke-width="2"/><circle cx="540" cy="458" r="11" fill="none" stroke="${GOLD}" stroke-width="3"/>`;
  const top = 500, bot = H - 230, maxW = W - 260;
  // biggest letters that fit; if even the smallest does not fit, fewer events (a text is never cut)
  let size = 44, blocks = [], need = 0, n = items.length;
  const measure = (s, k) => {
    const b = items.slice(0, k).map((x) => ({ x, lines: wrap(String(x.t), s, maxW, false) }));
    return { b, need: b.reduce((a, q) => a + Math.round(s * 1.3) + 8 + q.lines.length * Math.round(s * 1.28), 0) + 44 * Math.max(0, b.length - 1) };
  };
  outer: for (n = items.length; n >= 1; n--) {
    for (size of [46, 43, 40, 37, 34, 32, 30, 28]) { ({ b: blocks, need } = measure(size, n)); if (need <= bot - top) break outer; }
  }
  let y = top + Math.max(0, Math.round((bot - top - need) / 2));
  const ys = Math.round(size * 1.3);
  blocks.forEach((b, i) => {
    const yr = String(b.x.y).startsWith("-") ? (cat === "DE" ? "v. Chr. " : "MÖ ") + String(b.x.y).slice(1) : String(b.x.y);
    svg += txt(130, y + ys - 8, yr, ys, GOLD2, true);
    y += ys + 8;
    for (const l of b.lines) { y += Math.round(size * 1.28); svg += txt(130, y - Math.round(size * 0.3), l, size, WHITE, false); }
    if (i < blocks.length - 1) { y += 18; svg += `<line x1="400" y1="${y}" x2="680" y2="${y}" stroke="${GOLD}" stroke-width="2"/><circle cx="540" cy="${y}" r="6" fill="${GOLD}"/>`; y += 26; }
  });
  svg = before + DRAW.shadowed(svg);
  svg += txt(540, H - 165, head.src, 28, SOFT, false, "middle");
  svg += txt(540, H - 95, cat === "DE" ? "mykiezberlin.com · Geschichte" : "mykiezberlin.com · Tarih", 34, GOLD2, true, "middle");
  svg += `</svg>`;
  void textW;
  return DRAW.png(svg);
}

/** one story with up to 3 pictures – null when no data */
export async function t3Story(env, now, origin) {
  const { iso, endsInMs } = tarihIsoNow(now);
  const day = await loadT3(env, origin, iso).catch(() => null);
  if (!day) return null;
  const cats = CATS.filter((c) => day[c] && day[c].length);
  if (!cats.length) return null;
  const keys = cats.map((c) => t3Key(iso, c, day[c]));
  const first = day.TR && day.TR[0] ? day.TR[0] : day.WORLD && day.WORLD[0] ? day.WORLD[0] : day.DE[0];
  const d = new Date(iso + "T12:00:00Z");
  return { id: "tarih3_" + iso, author: "My Kiez Berlin", kiez: "Tarihte Bugün", kind: "info",
    headline: "Tarihte Bugün · " + d.getUTCDate() + " " + DRAW.MON[d.getUTCMonth()] + ": " + cats.map((c) => ({ TR: "Türkiye", DE: "Almanya", WORLD: "Dünya" })[c]).join(" · "),
    subtext: first.y + ": " + first.t, media_key: keys[0], keys, link: "https://mykiezberlin.com/islam/#tarih3", cats: ["islam"], endsInMs };
}
