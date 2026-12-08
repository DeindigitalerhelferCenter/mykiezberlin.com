// 2026-12-02 (owner "UYGULA" step 2): "Günün Ayeti · Hadisi · Duası" – one story with 3 pictures every day 07:00 Berlin
// (folder "islam", right after Esma / religious-day card). Data: public/assets/islam/gun/NNN.json (tools/gen_islam_daily.py,
// source islam-datenbank data/daily – Diyanet meal, Sahih/Hasan hadith, Qur'an + Sahih/Hasan prayers). Day NNN = day of the year
// (29 Feb and 31 Dec in leap years use 365). The İslam page (/islam/) shows the same file in full (with Arabic).
// Cards are drawn on the server (resvg, Turkish text; Arabic is only on the page – the card font has no Arabic letters).
import { DRAW, hijriOf, tarihIsoNow } from "./tarih-card.js";

export const GVERSION = "g4"; // g4 2026-12-08: whole verse passage, verse text never cut // g2 2026-12-02: Arabic, paragraphs, no black window // change when the drawing changes -> new picture keys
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
  // 2026-12-08 (owner: "ayetler yarım yazılamaz"): ref can be a passage "82:13-16" -> "13–16. Âyetler"
  if (kind === "ayet") return { title: g.ayet.sure + " Sûresi · " + g.ayet.ref.split(":")[1].replace("-", "–") + (g.ayet.ref.indexOf("-") > 0 ? ". Âyetler" : ". Âyet"), body: g.ayet.tr, src: "Kur'ân-ı Kerîm " + g.ayet.ref + " · " + (/Vakf/.test(g.ayet.kaynak || "") ? "Diyanet Vakfı meali" : "Diyanet meali") + (g.ayet.tefsir ? " · Tefsir: kuran.diyanet.gov.tr" : "") }; // 2026-12-08: tefsir hint
  if (kind === "hadis") return { title: g.hadis.baslik, body: g.hadis.tr, extra: g.hadis.sunnet, src: g.hadis.kaynak + (g.hadis.no ? " " + g.hadis.no : "") + " · " + g.hadis.derece };
  return { title: g.dua.tur === "kuran" ? "Kur'ân'dan bir dua" : "Peygamberimiz'in duası", body: g.dua.tr + (g.dua.eksik ? " (duanın Arapça aslı İslam sayfasında)" : ""), src: g.dua.kaynak + (g.dua.no ? " " + g.dua.no : "") + (g.dua.derece && g.dua.derece !== "Kur'ân" ? " · " + g.dua.derece : "") };
}
export function gunKey(iso, g, kind) {
  return `stories/tarih/gun-${iso}-${kind}-${DRAW.fnv(GVERSION + JSON.stringify(cardText(g, kind)) + (kind === "ayet" ? g.ayet.ar : kind === "dua" ? g.dua.ar : ""))}.png`;
}

/** split a long hadith / prayer into paragraphs: narrator part, then the words, then groups of sentences (≈ 240 letters) */
export function paragraphs(text) {
  let t = String(text || "").replace(/\s+/g, " ").trim();
  const out = [];
  const m = /^(.{15,260}?(?:şöyle|dedi|buyurdu|demiştir|anlatıyor|rivayet)[^:]{0,60}:)\s*(.+)$/i.exec(t);
  if (m) { out.push(m[1]); t = m[2]; }
  const sent = t.split(/(?<=[.!?…]["”»’']?)\s+(?=["“«(]?[A-ZÇĞİÖŞÜÂÎÛ])/);
  let cur = "";
  for (const x of sent) { if (cur && (cur + " " + x).length > 240) { out.push(cur); cur = x; } else cur = cur ? cur + " " + x : x; }
  if (cur) out.push(cur);
  return out;
}

/** PNG of one card – 2026-12-02 (owner): no black window, Arabic on the Ayet card, paragraphs on the Hadis card */
export async function renderGunCard(iso, g, kind, assets) {
  await DRAW.init();
  const { W, H, GOLD, GOLD2, WHITE, SOFT, MON, DAYN, wrap, wrapAr, txt, txtAr, toBase64 } = DRAW;
  const c = cardText(g, kind), d = new Date(iso + "T12:00:00Z"), h = hijriOf(iso);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
  svg += `<image href="data:${assets.bg.mime};base64,${toBase64(assets.bg.bytes)}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>`;
  svg += DRAW.VEIL;
  svg += `<circle cx="540" cy="165" r="78" fill="#FAF6E8" stroke="${GOLD}" stroke-width="5"/>`;
  if (assets.logo) svg += `<image href="data:${assets.logo.mime};base64,${toBase64(assets.logo.bytes)}" x="475" y="100" width="130" height="130" preserveAspectRatio="xMidYMid meet"/>`;
  const before = svg; svg = ""; // text part gets a cheap shadow (DRAW.shadowed)
  svg += txt(540, 318, HEAD[kind], 62, GOLD2, true, "middle");
  svg += txt(540, 372, d.getUTCDate() + " " + MON[d.getUTCMonth()] + " · " + DAYN[d.getUTCDay()] + (h ? " · " + h.label : ""), 32, SOFT, false, "middle");
  svg += `<line x1="260" y1="408" x2="500" y2="408" stroke="${GOLD}" stroke-width="2"/><line x1="580" y1="408" x2="820" y2="408" stroke="${GOLD}" stroke-width="2"/><circle cx="540" cy="408" r="11" fill="none" stroke="${GOLD}" stroke-width="3"/>`;
  const top = 450, bot = H - 215, maxW = W - 200, left = kind === "hadis";
  let ar = kind === "ayet" ? g.ayet.ar : kind === "dua" && g.dua.tur === "kuran" ? g.dua.ar : ""; // hadith prayers: Arabic = whole narration -> only on the page
  const body = kind === "ayet" ? ["“" + c.body + "”"] : paragraphs(c.body);
  // build the lines for one font size s
  const build = (s, cutTo) => {
    const L = []; // {t, size, lh, fill, bold, ar, gap}
    const ref = kind === "ayet" ? c.title.toLocaleUpperCase("tr") : c.title;
    for (const l of wrap(ref, Math.round(s * 1.05), maxW, true)) L.push({ t: l, size: Math.round(s * 1.05), lh: Math.round(s * 1.3), fill: GOLD2, bold: true, center: true });
    L.push({ gap: Math.round(s * (ar ? 1.1 : 0.6)) }); // more room above Arabic: its high marks must not touch the title
    if (ar) {
      const as = Math.round(s * 1.45);
      // Qur'an pause marks (ۖ ۗ ۚ …) stand alone between spaces -> glue them to the word before, so a line never starts with one
      const arT = ar.replace(/\s+([ۖ-ۭ]+)(?=\s|$)/g, "$1");
      for (const l of wrapAr(arT, as, maxW * 1.12)) L.push({ t: l, size: as, lh: Math.round(as * 1.75), fill: WHITE, ar: true });
      L.push({ gap: Math.round(s * 0.4) }, { rule: true, lh: 40 }, { gap: Math.round(s * 0.3) });
    }
    body.forEach((p, i) => {
      for (const l of wrap(p, s, left ? maxW : maxW - 20, false)) L.push({ t: l, size: s, lh: Math.round(s * 1.42), fill: WHITE, center: !left, body: true });
      if (i < body.length - 1) L.push({ gap: Math.round(s * 0.7) });
    });
    if (c.extra) { L.push({ gap: Math.round(s * 0.8) }); for (const l of wrap("Sünnet: " + c.extra, Math.round(s * 0.85), maxW, false)) L.push({ t: l, size: Math.round(s * 0.85), lh: Math.round(s * 1.2), fill: GOLD2, center: !left }); }
    return L;
  };
  const height = (L) => L.reduce((a, x) => a + (x.gap || x.lh || 0), 0);
  let size = 46, L = [];
  for (size of [50, 47, 44, 41, 38, 36, 34]) { L = build(size); if (height(L) <= bot - top) break; }
  // 2026-12-08 (owner: "ayetler kesinlikle yarım yazılamaz"): a verse passage is NEVER cut – first without the Arabic
  // (it is on the İslam page), then smaller letters
  if (kind === "ayet" && height(L) > bot - top) {
    ar = "";
    for (size of [50, 47, 44, 41, 38, 36, 34, 32, 30, 28, 26, 24]) { L = build(size); if (height(L) <= bot - top) break; }
  }
  if (height(L) > bot - top) { // still too long: drop lines from the end of the text (Arabic too if needed), full text is on the İslam page
    const more = { t: "(devamı: mykiezberlin.com/islam)", size: Math.round(size * 0.72), lh: Math.round(size * 1.2), fill: SOFT, center: !left };
    // Turkish meal stays whole as long as possible: first shorten the Arabic (keep ≥ 2 lines), then the Turkish text
    const nAr = () => L.filter((x) => x.ar).length;
    const lastCut = () => { const want = nAr() > 2 ? "ar" : null; for (let k = L.length - 1; k >= 0; k--) if (want ? L[k].ar : L[k].body || L[k].ar) return k; return -1; };
    while (height(L) + more.lh > bot - top && lastCut() > 0) {
      const k = lastCut(); L.splice(k, 1);
      while (k - 1 >= 0 && (L[k - 1].gap || L[k - 1].rule) && !(L[k] && (L[k].body || L[k].ar))) L.splice(k - 1, 1), k > 0 && 0; // no loose gap/rule before the cut
    }
    const k = lastCut();
    if (k >= 0) { L[k] = { ...L[k], t: L[k].ar ? L[k].t + " …" : L[k].t.replace(/[\s,.;:]*$/, "") + " …" }; L.splice(k + 1, 0, more); }
  }
  let y = top + Math.max(0, Math.round((bot - top - height(L)) / 2));
  for (const x of L) {
    if (x.gap) { y += x.gap; continue; }
    if (x.rule) { const m = y + 20; svg += `<line x1="400" y1="${m}" x2="680" y2="${m}" stroke="${GOLD}" stroke-width="2"/><circle cx="540" cy="${m}" r="6" fill="${GOLD}"/>`; y += x.lh; continue; }
    const base = y + Math.round(x.lh * 0.5 + x.size * 0.36);
    svg += x.ar ? txtAr(540, base, x.t, x.size, x.fill) : x.center ? txt(540, base, x.t, x.size, x.fill, x.bold, "middle") : txt(100, base, x.t, x.size, x.fill, x.bold);
    y += x.lh;
  }
  svg = before + DRAW.shadowed(svg);
  for (const [i, l] of wrap(c.src, 28, W - 200, false).entries()) svg += txt(540, H - 165 + i * 36, l, 28, SOFT, false, "middle");
  svg += txt(540, H - 95, "mykiezberlin.com · İslam", 34, GOLD2, true, "middle");
  svg += `</svg>`;
  return DRAW.png(svg, assets.arabic ? [assets.arabic] : []);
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
