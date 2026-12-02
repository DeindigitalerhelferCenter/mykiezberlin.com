// 2026-12-02 (owner "UYGULA" step 5): Berlin prayer times of Diyanet for a year that has NO static file yet
// (static files: public/assets/islam/namaz/berlin-YYYY.json, made with tools/gen_namaz.py – the page reads those first).
// GET /api/namaz?y=YYYY -> same format; reads Diyanet's yearly table once and keeps it in R2 (data/namaz/berlin-YYYY.json).
import { json } from "../_lib/util.js";

const SRC = "https://namazvakitleri.diyanet.gov.tr/tr-TR/11002/berlin-icin-namaz-vakti";
const MI = { Ocak: 1, Şubat: 2, Mart: 3, Nisan: 4, Mayıs: 5, Haziran: 6, Temmuz: 7, Ağustos: 8, Eylül: 9, Ekim: 10, Kasım: 11, Aralık: 12 };
const strip = (s) => s.replace(/<[^>]+>/g, "").replace(/&#(\d+);/g, (a, n) => String.fromCharCode(Number(n))).replace(/&amp;/g, "&").trim();

export async function onRequestGet({ request, env }) {
  const y = (new URL(request.url).searchParams.get("y") || "").replace(/\D/g, "").slice(0, 4);
  if (!/^20\d\d$/.test(y)) return json({ error: "bad_year" }, 400);
  const key = `data/namaz/berlin-${y}.json`;
  const have = env.BUCKET ? await env.BUCKET.get(key).catch(() => null) : null;
  if (have) return new Response(have.body, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=21600" } });
  // a not yet complete year (e.g. early January) is kept 6 hours in the edge cache -> Diyanet is read at most 4× a day, not on every visit
  const edge = typeof caches !== "undefined" ? caches.default : null;
  const ck = new Request("https://mykiezberlin.com/api/namaz?y=" + y);
  const hit = edge ? await edge.match(ck).catch(() => null) : null;
  if (hit) return hit;
  const r = await fetch(SRC, { headers: { "user-agent": "Mozilla/5.0 (MyKiezBerlin prayer times)" } }).catch(() => null);
  if (!r || !r.ok) return json({ error: "source_down" }, 502);
  const t = await r.text();
  const gunler = {};
  for (const row of t.split("<tr").slice(1)) {
    const c = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => strip(m[1]));
    if (c.length !== 8) continue;
    const m = /^(\d{2}) (\S+) (\d{4})/.exec(c[0]);
    if (!m || m[3] !== y || !MI[m[2]] || !c.slice(2, 8).every((x) => /^\d{2}:\d{2}$/.test(x))) continue;
    gunler[`${m[3]}-${String(MI[m[2]]).padStart(2, "0")}-${m[1]}`] = [...c.slice(2, 8), c[1]];
  }
  if (Object.keys(gunler).length < 7) { const miss = json({ error: "no_data_yet" }, 404, { "cache-control": "public, max-age=21600" }); if (edge) await edge.put(ck, miss.clone()).catch(() => {}); return miss; }
  const out = JSON.stringify({ kaynak: "Diyanet İşleri Başkanlığı – namazvakitleri.diyanet.gov.tr (Berlin)", sehir: "Berlin", gunler });
  if (env.BUCKET && Object.keys(gunler).length > 300) await env.BUCKET.put(key, out, { httpMetadata: { contentType: "application/json" } }); // only a full year is kept
  const res = new Response(out, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=21600" } });
  if (edge) await edge.put(ck, res.clone()).catch(() => {});
  return res;
}
