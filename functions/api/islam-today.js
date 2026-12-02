// 2026-12-02 (owner "UYGULA" step 2): everything the İslam page (/islam/) shows for "today" (new day at 07:00 Berlin, like the stories):
// Günün Esması, Günün Ayeti · Hadisi · Duası (full text + Arabic), religious-day card(s), Tarihte Bugün, religious calendar (Diyanet).
// GET /api/islam-today[?d=YYYY-MM-DD]  (d only for checking other days)
import "../../public/esma-daily.js"; // globalThis.mkEsma
import { gunKey, KINDS, loadGun } from "../_lib/islam-daily.js";
import { loadMubarekEdits, mubarekDay, mubarekKey, mubarekKeys } from "../_lib/mubarek-card.js";
import { cardItems, cardKey, hijriOf, loadEdits, tarihDay, tarihIsoNow, tarihStoryText } from "../_lib/tarih-card.js";
import { DINI } from "../_lib/tarih-data.js";
import { json } from "../_lib/util.js";

const MON = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const DAYN = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
const NICE = (n) => String(n).toLocaleLowerCase("tr").replace(/(^|[\s(])(\p{L})/gu, (a, b, c) => b + c.toLocaleUpperCase("tr"))
  .replace("Mirac", "Miraç").replace("Bay. Arefesi", "Bayramı Arefesi").replace("Mevlit", "Mevlid");

export async function onRequestGet({ request, env }) {
  const now = Date.now();
  const q = new URL(request.url).searchParams.get("d");
  const cur = tarihIsoNow(now);
  const iso = q && /^\d{4}-\d{2}-\d{2}$/.test(q) ? q : cur.iso;
  const d = new Date(iso + "T12:00:00Z");
  const database = env.DB || null;
  const out = { iso, label: d.getUTCDate() + " " + MON[d.getUTCMonth()] + " " + d.getUTCFullYear(), weekday: DAYN[d.getUTCDay()], hijri: (hijriOf(iso) || {}).label || "" };
  // Esma of today (same as the story)
  const e = globalThis.mkEsma ? globalThis.mkEsma.esmaToday(q ? Date.parse(iso + "T10:00:00Z") : now) : null;
  out.esma = e ? { n: e.n, name: e.name, img: "/" + e.img } : null;
  // Ayet · Hadis · Dua
  try {
    const g = await loadGun(env, request.url, iso);
    out.gun = { ...g, cards: Object.fromEntries(KINDS.map((k) => [k, "/media/" + gunKey(iso, g, k)])) };
  } catch (x) { out.gun = null; }
  // religious-day card(s)
  const mk = mubarekKeys(iso);
  out.mubarek = mubarekDay(iso, database && mk.length ? await loadMubarekEdits(database, mk).catch(() => ({})) : {})
    .filter((c) => !c.hide).map((c) => ({ key: c.key, ad: c.ad, gece: c.gece, tebrik: c.tebrik, nedir: c.nedir, manevi: c.manevi, url: c.url, card: "/media/" + mubarekKey(c) }));
  // Tarihte Bugün
  const day = tarihDay(iso, database ? await loadEdits(database, iso.slice(5)).catch(() => ({})) : {});
  const st = tarihStoryText(day);
  out.tarih = st ? { headline: st.headline, card: "/media/" + (day.img || cardKey(day)), items: cardItems(day).sel.map((x) => ({ year: x.year, text: x.text, url: x.url })) } : null;
  // religious calendar: next days after Diyanet (+ hijri date)
  out.takvim = DINI.filter((r) => r[0] >= iso).slice(0, 24).map((r) => {
    const x = new Date(r[0] + "T12:00:00Z");
    return { iso: r[0], label: x.getUTCDate() + " " + MON[x.getUTCMonth()] + " " + x.getUTCFullYear(), weekday: DAYN[x.getUTCDay()], hijri: (hijriOf(r[0]) || {}).label || "", names: r.slice(1).map(NICE) };
  });
  // 2026-12-02 (owner "UYGULA" 2): the last 6 past days too (page shows them faded; next one blinks gold). Checked 02.12.2026: all 206 days = Diyanet.
  out.takvimGecmis = DINI.filter((r) => r[0] < iso).slice(-6).map((r) => {
    const x = new Date(r[0] + "T12:00:00Z");
    return { iso: r[0], label: x.getUTCDate() + " " + MON[x.getUTCMonth()] + " " + x.getUTCFullYear(), weekday: DAYN[x.getUTCDay()], hijri: (hijriOf(r[0]) || {}).label || "", names: r.slice(1).map(NICE), past: true };
  });
  out.kaynak = { takvim: "https://vakithesaplama.diyanet.gov.tr/dinigunler.php", ayet: "Diyanet meali (alquran.cloud)", hadis: "Sahih / Hasan hadis kaynakları" };
  return json(out, 200, { "cache-control": "public, max-age=" + Math.max(60, Math.min(1800, Math.floor(cur.endsInMs / 1000))) });
}
