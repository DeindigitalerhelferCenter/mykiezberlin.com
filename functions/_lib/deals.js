// 2026-12-03 (owner "UYGULA"): "🎁 Fırsatlar & Bedava" – free things in Berlin, new openings, coupon codes, market offers, online deals.
// Rules (legal): only OUR short text + the link of the source (no copied pictures / long texts), only codes the shop published
// for everybody, every deal has an end date (expired -> hidden), "Angaben ohne Gewähr". Affiliate links -> label "Anzeige".
// Sources for automatic SUGGESTIONS (the admin approves – nothing goes live by itself, except the official Museumssonntag rule):
//   DealDoktor + MyTopDeals RSS (online deals / codes / freebies, robots allow the feed), Mit Vergnügen RSS (Berlin: openings, free events).
//   mydealz refuses automatic reading (403) -> not used.
import { cleanText, fetchText, parseRss } from "./util.js";

export const CATS = {
  bedava: { tr: "Bedava", de: "Gratis", emoji: "🎁" },
  acilis: { tr: "Yeni açılış", de: "Neueröffnung", emoji: "🎉" },
  kupon: { tr: "Kupon kodu", de: "Gutscheincode", emoji: "🏷" },
  market: { tr: "Market", de: "Supermarkt", emoji: "🛒" },
  online: { tr: "Online indirim", de: "Online-Deal", emoji: "💻" },
  tarif: { tr: "Karşılaştır & tasarruf", de: "Vergleichen & sparen", emoji: "💡" }, // 2026-12-03 (owner): CHECK24, Vodafone, GASAG …
};
// 2026-12-03 (owner "UYGULA"): fixed partner entries (always shown, never expire). The link is the normal page of the company;
// when the admin pastes the affiliate link (Awin / CHECK24 partner program / Vodafone LinkUp …) into "Affiliate link",
// the entry becomes "Anzeige" and earns a commission. Checked 03.12.2026: all pages answer 200.
export const PARTNERS = [
  ["check24-strom", "CHECK24 – Strom vergleichen", "CHECK24 – elektrik fiyatlarını karşılaştır", "Stromanbieter in Berlin vergleichen und wechseln – oft hunderte Euro im Jahr sparen.", "Berlin'deki elektrik sağlayıcılarını karşılaştır, değiştir – yılda yüzlerce euro tasarruf mümkün.", "https://www.check24.de/strom/", 9],
  ["check24-gas", "CHECK24 – Gas vergleichen", "CHECK24 – doğalgaz fiyatlarını karşılaştır", "Gasanbieter vergleichen, online wechseln.", "Doğalgaz sağlayıcılarını karşılaştır, online değiştir.", "https://www.check24.de/gas/", 9],
  ["check24-dsl", "CHECK24 – Internet & DSL", "CHECK24 – internet ve DSL", "Internet-Tarife an deiner Adresse vergleichen.", "Adresindeki internet tarifelerini karşılaştır.", "https://www.check24.de/dsl/", 8],
  ["check24-handy", "CHECK24 – Handytarife", "CHECK24 – cep telefonu tarifeleri", "Handyverträge und Prepaid-Tarife vergleichen.", "Hat sözleşmelerini ve faturasız tarifeleri karşılaştır.", "https://www.check24.de/handytarife/", 8],
  ["check24-kfz", "CHECK24 – Kfz-Versicherung", "CHECK24 – araç sigortası", "Autoversicherung vergleichen und wechseln.", "Araç sigortanı karşılaştır ve değiştir.", "https://www.check24.de/kfz-versicherung/", 8],
  ["verivox-strom", "Verivox – Strom & Gas", "Verivox – elektrik ve doğalgaz", "Zweiter großer Vergleich für Strom und Gas.", "Elektrik ve doğalgaz için ikinci büyük karşılaştırma sitesi.", "https://www.verivox.de/strom/", 7],
  ["gasag", "GASAG – Gas & Strom in Berlin", "GASAG – Berlin'de doğalgaz ve elektrik", "Der Berliner Versorger: Tarife für Gas und Strom.", "Berlin'in enerji şirketi: doğalgaz ve elektrik tarifeleri.", "https://www.gasag.de/", 7],
  ["vattenfall", "Vattenfall – Strom in Berlin", "Vattenfall – Berlin'de elektrik", "Strom- und Wärmetarife in Berlin.", "Berlin'de elektrik ve ısınma tarifeleri.", "https://www.vattenfall.de/", 6],
  ["vodafone", "Vodafone – Handy & Internet", "Vodafone – telefon ve internet", "Mobilfunk-, Internet- und TV-Tarife.", "Cep telefonu, internet ve TV tarifeleri.", "https://www.vodafone.de/", 7],
  ["o2", "o2 – Handy & Internet", "o2 – telefon ve internet", "Mobilfunk- und Internettarife von o2.", "o2'nun telefon ve internet tarifeleri.", "https://www.o2online.de/", 7],
];
export async function partnerEntries(database, now) {
  for (const [k, tde, ttr, xde, xtr, url, prio] of PARTNERS) {
    await database.prepare(`INSERT OR IGNORE INTO deals (id, cat, title_tr, title_de, text_tr, text_de, url, source, src_key, status, prio, starts_at, ends_at, origin, created_at)
      VALUES (?, 'tarif', ?, ?, ?, ?, ?, ?, ?, 'live', ?, ?, 0, 'partner', ?)`)
      .bind("p_" + k, ttr, tde, xtr, xde, url, new URL(url).hostname.replace(/^www\./, ""), "partner:" + k, prio, now, now).run().catch(() => {});
  }
}
export const SOURCES = [
  { id: "dealdoktor", name: "DealDoktor", url: "https://www.dealdoktor.de/feed/", kind: "deal" },
  { id: "mytopdeals", name: "MyTopDeals", url: "https://www.mytopdeals.net/feed/", kind: "deal" },
  { id: "mitvergnuegen", name: "Mit Vergnügen Berlin", url: "https://www.mitvergnuegen.com/feed/", kind: "berlin" },
];

let ready = false;
export async function dealsTables(database) {
  if (ready) return;
  await database.batch([
    database.prepare(`CREATE TABLE IF NOT EXISTS deals (id TEXT PRIMARY KEY, cat TEXT, title_tr TEXT, title_de TEXT, text_tr TEXT, text_de TEXT,
      url TEXT, aff_url TEXT DEFAULT '', code TEXT DEFAULT '', kiez TEXT DEFAULT '', source TEXT DEFAULT '', src_key TEXT DEFAULT '',
      affiliate INTEGER DEFAULT 0, prio INTEGER DEFAULT 0, status TEXT DEFAULT 'pending', reports INTEGER DEFAULT 0, clicks INTEGER DEFAULT 0,
      starts_at INTEGER DEFAULT 0, ends_at INTEGER DEFAULT 0, origin TEXT DEFAULT 'auto', contact TEXT DEFAULT '', ip TEXT DEFAULT '', created_at INTEGER)`),
    database.prepare(`CREATE INDEX IF NOT EXISTS idx_deals_status ON deals(status, ends_at)`),
    database.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS idx_deals_src ON deals(src_key) WHERE src_key != ''`),
    database.prepare(`CREATE TABLE IF NOT EXISTS deals_state (id TEXT PRIMARY KEY, value TEXT)`),
  ]);
  ready = true;
}
export async function getState(database, id, def) {
  const r = await database.prepare(`SELECT value FROM deals_state WHERE id = ?`).bind(id).first().catch(() => null);
  if (!r) return def;
  try { return JSON.parse(r.value); } catch (e) { return def; }
}
export async function setState(database, id, value) {
  await database.prepare(`INSERT INTO deals_state (id, value) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET value = excluded.value`).bind(id, JSON.stringify(value)).run();
}

/** affiliate settings (admin): Amazon PartnerNet tag; other networks: the admin pastes the finished affiliate link (aff_url) */
export async function affSettings(database) { return getState(database, "aff", { amazonTag: "" }); }

/** the link the user is sent to: own affiliate link first, Amazon links get our tag */
export function outUrl(d, aff) {
  let u = d.aff_url || d.url || "";
  try {
    const x = new URL(u);
    if (aff && aff.amazonTag && /(^|\.)amazon\.(de|com|com\.tr|fr|it|es|nl)$/.test(x.hostname)) { x.searchParams.set("tag", aff.amazonTag); u = x.toString(); }
  } catch (e) { return ""; }
  return u;
}
export function isAffiliate(d, aff) {
  if (d.affiliate || d.aff_url) return true;
  try { return !!(aff && aff.amazonTag && /(^|\.)amazon\./.test(new URL(d.url).hostname)); } catch (e) { return false; }
}

export function publicDeal(d, aff) {
  return { id: d.id, cat: d.cat, title_tr: d.title_tr, title_de: d.title_de, text_tr: d.text_tr || "", text_de: d.text_de || "", code: d.code || "",
    kiez: d.kiez || "", source: d.source || "", ends_at: d.ends_at || 0, anzeige: isAffiliate(d, aff), go: "/go/" + d.id };
}

/** live deals: not expired, not reported 3x; money first (affiliate / prio), then newest */
let partnersDone = false;
export async function liveDeals(database, now, limit = 60) {
  await dealsTables(database);
  if (!partnersDone) { partnersDone = true; await partnerEntries(database, now).catch(() => {}); } // fixed partners exist at once
  // order: affiliate (earns money) first, then real deals, then the comparison partners without an affiliate link yet
  const { results } = await database.prepare(`SELECT * FROM deals WHERE status = 'live' AND (ends_at = 0 OR ends_at > ?) AND reports < 3
    ORDER BY (affiliate > 0 OR aff_url != '') DESC, (cat = 'tarif') ASC, prio DESC, created_at DESC LIMIT ?`).bind(now, limit).all();
  return results || [];
}

// ---------- automatic suggestions ----------
const SKIP = /gewinnspiel|adventskalender|verlosung|sex|erotik|casino|wett(en|anbieter)|krypto|bitcoin|zigarette|vape|alkohol/i;
export function catOf(title, kind) {
  const t = title.toLowerCase();
  if (kind === "berlin") {
    if (/neueröffnung|neu eröffnet|eröffnet|eröffnung|neue[rs]? (restaurant|café|cafe|laden|bar)/.test(t)) return "acilis";
    if (/kostenlos|gratis|umsonst|free|eintritt frei|freier eintritt/.test(t)) return "bedava";
    return "";
  }
  if (/gratis|kostenlos|geschenkt|for free|0[,.]00 ?€/.test(t)) return "bedava";
  if (/lidl|aldi|kaufland|rewe|edeka|netto|penny|dm\b|rossmann|norma|globus/.test(t)) return "market";
  if (/gutschein|rabattcode|code|coupon|promo/.test(t)) return "kupon";
  return "online";
}
function idOf() { return "d_" + crypto.randomUUID().replace(/-/g, "").slice(0, 16); }

/** reads the sources, saves new matching items as "pending" suggestions. At most every 6 h (unless force). */
export async function refreshSuggestions(env, database, force = false) {
  await dealsTables(database);
  const now = Date.now();
  const last = await getState(database, "lastFetch", 0);
  const firstAuto = !(await getState(database, "autoV2", 0)); // 2026-12-03: the new auto rule runs once at once, then every 6 h
  if (!force && !firstAuto && now - last < 6 * 3600000) return { skipped: true };
  if (firstAuto) await setState(database, "autoV2", now);
  await setState(database, "lastFetch", now);
  let added = 0;
  for (const s of SOURCES) {
    let items = [];
    try { items = parseRss(await fetchText(s.url, 8000), 15); } catch (e) { continue; }
    for (const it of items) {
      if (SKIP.test(it.title)) continue;
      const cat = catOf(it.title, s.kind);
      if (!cat) continue;
      const key = s.id + ":" + it.link.slice(0, 300);
      const days = s.kind === "berlin" ? 10 : 3;
      const r = await database.prepare(`INSERT OR IGNORE INTO deals (id, cat, title_tr, title_de, text_tr, text_de, url, source, src_key, status, starts_at, ends_at, origin, created_at)
        VALUES (?, ?, '', ?, '', ?, ?, ?, ?, 'pending', ?, ?, 'auto', ?)`)
        .bind(idOf(), cat, cleanText(it.title, 160), cleanText(it.summary, 280), it.link, s.name, key, now, now + days * 86400000, now).run().catch(() => null);
      if (r && r.meta && r.meta.changes) added++;
    }
  }
  // 2026-12-03 (owner "SIMDILIK SEN IYI SAGLAM OLANLARI OTOMATIK EKLE"): solid suggestions go live by themselves (strict rules),
  // max. 4 per run, own TR/DE texts by the AI. Everything else stays a suggestion for the admin. The admin can hide any of them.
  await autoApprove(env, database, now).catch(() => {});
  // old suggestions nobody approved are removed after 7 days
  await database.prepare(`DELETE FROM deals WHERE status = 'pending' AND origin = 'auto' AND created_at < ?`).bind(now - 7 * 86400000).run().catch(() => {});
  await museumssonntag(database, now);
  await partnerEntries(database, now);
  return { added };
}

/** official rule: every first Sunday of the month many Berlin museums are free (museumssonntag.berlin) – goes live by itself */
export async function museumssonntag(database, now) {
  const d = new Date(now), firstSunday = (y, m) => { const x = new Date(Date.UTC(y, m, 1)); while (x.getUTCDay() !== 0) x.setUTCDate(x.getUTCDate() + 1); return x; };
  let s = firstSunday(d.getUTCFullYear(), d.getUTCMonth());
  if (s.getTime() + 86400000 < now) s = firstSunday(d.getUTCFullYear() + (d.getUTCMonth() === 11 ? 1 : 0), (d.getUTCMonth() + 1) % 12);
  const iso = s.toISOString().slice(0, 10), label = s.getUTCDate() + "." + (s.getUTCMonth() + 1) + "." + s.getUTCFullYear();
  await database.prepare(`INSERT OR IGNORE INTO deals (id, cat, title_tr, title_de, text_tr, text_de, url, source, src_key, status, prio, starts_at, ends_at, origin, created_at)
    VALUES (?, 'bedava', ?, ?, ?, ?, 'https://www.museumssonntag.berlin/', 'museumssonntag.berlin', ?, 'live', 5, ?, ?, 'rule', ?)`)
    .bind(idOf(), "Müze Pazarı: " + label + " – Berlin müzeleri ücretsiz", "Museumssonntag: " + label + " – freier Eintritt in Berliner Museen",
      "Her ayın ilk pazarı Berlin'de birçok müze ücretsiz. Bazı müzelerde önceden online zaman bileti almak gerekiyor.",
      "Jeden ersten Sonntag im Monat freier Eintritt in viele Berliner Museen. Für manche Häuser vorher ein Zeitfenster-Ticket buchen.",
      "rule:museumssonntag:" + iso, now, s.getTime() + 86400000, now).run().catch(() => {});
}

/** AI: own short texts TR + DE from the title / summary (no copying). null when the AI is not there. */
export async function aiTexts(env, title, summary, cat) {
  if (!env.AI) return null;
  const prompt = `Du schreibst für die Berliner Stadtteil-App "My Kiez Berlin" eine sehr kurze, sachliche Angebots-Info (Kategorie: ${cat}).
Quelle (nur als Info, NICHT kopieren): Titel: "${title}". Text: "${summary}".
Antworte NUR als JSON: {"title_de":"max 70 Zeichen","text_de":"max 160 Zeichen, eigene Worte","title_tr":"max 70 karakter, Türkçe","text_tr":"max 160 karakter, kendi kelimelerinle Türkçe","code":"Gutscheincode nur wenn im Titel/Text genannt, sonst leer"}
Keine Übertreibung, keine erfundenen Preise oder Daten.`;
  for (const model of ["@cf/meta/llama-3.3-70b-instruct-fp8-fast", "@cf/meta/llama-3.1-8b-instruct"]) {
    try {
      const r = await env.AI.run(model, { messages: [{ role: "user", content: prompt }], max_tokens: 400, temperature: 0.2 });
      const raw = typeof r?.response === "string" ? r.response : JSON.stringify(r?.response ?? r);
      const m = raw.match(/\{[\s\S]*\}/);
      if (!m) continue;
      const j = JSON.parse(m[0]);
      if (j.title_de || j.title_tr) return { title_de: cleanText(j.title_de, 90), text_de: cleanText(j.text_de, 220), title_tr: cleanText(j.title_tr, 90), text_tr: cleanText(j.text_tr, 220), code: cleanText(j.code, 40) };
    } catch (e) { /* next model */ }
  }
  return null;
}

// ---------- 2026-12-03: automatic approval of solid suggestions ----------
// live by itself only: Berlin openings / free things (Mit Vergnügen), and freebies / coupon codes / supermarket offers of the deal blogs.
// never by itself: cars, travel abroad, contracts / tariffs / subscriptions, credit, insurance, raffles, very expensive things.
const NO_AUTO = /auto|bmw|mercedes|audi|vw|neuwagen|leasing|reise|flug|hotel|urlaub|kreuzfahrt|p\.p\.|vertrag|tarif|allnet|flat|mtl\.|monatlich|abo|abonnement|kredit|versicherung|darlehen|versand aus|import|gewinnspiel|verlosung|adventskalender|casino|wetten|erotik/i;
const TOO_EXPENSIVE = /(\d{3,})[.,]?\d*\s?€/;
// "free" with a price or a later fee is not free (e.g. "6 Monate gratis, danach 17,50 €", "Box für 9,99 € + Gratis-Geschenk")
const PAID_LATER = /danach|anschlie(ß|ss)end|ab dem \d+\.? monat|monate? gratis|probeabo|probe-abo|kündig/i;
const PRICE = /(\d+)[.,](\d{2})\s?€|(\d+)\s?€/;
export function solid(d) {
  const t = String(d.title_de || "") + " " + String(d.text_de || "");
  if (NO_AUTO.test(t) || PAID_LATER.test(t)) return false;
  if (d.cat === "bedava") { const p = t.match(PRICE); if (p && !/^0+$/.test(p[1] || p[3] || "") ) return false; }
  const m = t.match(TOO_EXPENSIVE); if (m && Number(m[1]) > 150) return false;
  if (d.source === "Mit Vergnügen Berlin") return d.cat === "acilis" || d.cat === "bedava";
  return d.cat === "bedava" || d.cat === "kupon" || d.cat === "market";
}
export async function autoApprove(env, database, now) {
  // deals that went live by themselves but do not pass the (stricter) rules any more -> hidden
  const { results: liveAuto } = await database.prepare(`SELECT id, cat, title_de, text_de, source FROM deals WHERE status = 'live' AND origin = 'auto-ok'`).all();
  for (const d of liveAuto || []) if (!solid(d)) await database.prepare(`UPDATE deals SET status = 'hidden' WHERE id = ?`).bind(d.id).run();
  const { results } = await database.prepare(`SELECT * FROM deals WHERE status = 'pending' AND origin = 'auto' AND created_at > ? ORDER BY created_at DESC LIMIT 40`).bind(now - 2 * 86400000).all();
  let n = 0;
  for (const d of results || []) {
    if (n >= 4) break;
    if (!solid(d)) continue;
    const t = await aiTexts(env, d.title_de, d.text_de, d.cat).catch(() => null);
    if (!t || !t.title_tr) continue; // no Turkish text -> stays a suggestion
    await database.prepare(`UPDATE deals SET title_tr = ?, title_de = ?, text_tr = ?, text_de = ?, code = ?, status = 'live', origin = 'auto-ok' WHERE id = ? AND status = 'pending'`)
      .bind(t.title_tr, t.title_de || d.title_de, t.text_tr, t.text_de || d.text_de, d.code || t.code || "", d.id).run();
    n++;
  }
  return n;
}
