// Serves story and community post images from R2.
// 2026-11-17 (owner: sponsor pictures load slowly): files with a unique id in the name never change, so they are
// kept 30 days in the browser and in the Cloudflare edge cache (before: 1 hour, every request read R2).
const UNIQUE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

import * as T from "../_lib/tarih-card.js"; // 2026-12-02: server-drawn "Tarihte Bugün" card
import * as GD from "../_lib/islam-daily.js"; // 2026-12-02: "Günün Ayeti · Hadisi · Duası" cards
import * as MB from "../_lib/mubarek-card.js"; // 2026-12-02: server-drawn religious-day card ("Mübarek gün")

export async function onRequestGet({ request, params, env, waitUntil }) {
  const key = (params.path || []).join("/");
  // 2026-11-30 (owner): "Günün Esması" cards live in /assets/esma/ (static), the story list points here
  const esma = /^stories\/esma\/(esma-\d{3}\.webp)$/.exec(key);
  if (esma && env.ASSETS) return env.ASSETS.fetch(new URL("/assets/esma/" + esma[1], request.url));
  // 2026-12-17 (owner "UYGULA"): voiced esma videos in /assets/esma/video/ – Range header passed on so players can seek
  const esmaVid = /^stories\/esma\/(esma-\d{3}\.mp4)$/.exec(key);
  if (esmaVid && env.ASSETS) return env.ASSETS.fetch(new Request(new URL("/assets/esma/video/" + esmaVid[1], request.url), request));
  // 2026-12-03 (owner "UYGULA"): background posters of the daily "Fırsat" story live in /assets/firsat/ (static)
  const firsat = /^stories\/firsat\/((?:bedava|acilis|kupon|market|online|tarif)(?:-\d)?)\.webp$/.exec(key); // 2026-12-09: -3 = owner's templates
  if (firsat && env.ASSETS) return env.ASSETS.fetch(new URL("/assets/firsat/" + firsat[1] + ".webp", request.url));
  // 2026-12-09 (owner "UYGULA A+2"): Sunday "Folge uns" cards live in /assets/folge/ (static)
  const folge = /^stories\/folge\/(folge-[a-z]{2,10}\.jpg)$/.exec(key);
  if (folge && env.ASSETS) return env.ASSETS.fetch(new URL("/assets/folge/" + folge[1], request.url));
  // 2026-12-13 (owner "UYGULA"): daily "Günün Peygamberi" cards live in /assets/peygamberler/ (static)
  const pey = /^stories\/peygamberler\/(pey-[a-z]{2,12}\.jpg)$/.exec(key);
  if (pey && env.ASSETS) return env.ASSETS.fetch(new URL("/assets/peygamberler/" + pey[1], request.url));
  // 2026-12-02 (owner "UYGULA" 7): "Yeni eklenenler" posters live in /assets/yeni/ (static)
  const yeni = /^stories\/yeni\/([a-z0-9-]{2,30}\.webp)$/.exec(key);
  if (yeni && env.ASSETS) return env.ASSETS.fetch(new URL("/assets/yeni/" + yeni[1], request.url));
  // 2026-12-02 (owner): "Tarihte Bugün" cards live in /assets/tarih/ (static)
  const tarih = /^stories\/tarih\/(tarih-\d\d-\d\d\.webp)$/.exec(key);
  if (tarih && env.ASSETS) return env.ASSETS.fetch(new URL("/assets/tarih/" + tarih[1], request.url));
  // 2026-12-02 (owner "UYGULA 1 2"): server-drawn "Tarihte Bugün" card – drawn once per content, kept in R2
  const tc = /^stories\/tarih\/card-(\d{4}-\d{2}-\d{2})-[a-z0-9]+\.png$/.exec(key);
  if (tc && env.BUCKET) {
    const have = await env.BUCKET.get(key).catch(() => null);
    if (have) return new Response(have.body, { headers: { "content-type": "image/png", "cache-control": "public, max-age=2592000, immutable" } });
    const day = T.tarihDay(tc[1], await T.loadEdits(env.DB || null, tc[1].slice(5)).catch(() => ({})));
    if (T.cardKey(day) !== key) return Response.redirect(new URL("/media/" + T.cardKey(day), request.url).toString(), 302); // content changed meanwhile
    const asset = async (p, mime) => ({ bytes: new Uint8Array(await (await env.ASSETS.fetch(new URL(p, request.url))).arrayBuffer()), mime });
    const n = Math.floor(Date.parse(tc[1] + "T12:00:00Z") / 86400000) % 3 + 1;
    const png = await T.renderTarihCard(day, { bg: await asset("/assets/tarih/bg/bg" + n + ".jpg", "image/jpeg"), logo: await asset("/assets/images/mykiez_logo.png", "image/png") });
    await env.BUCKET.put(key, png, { httpMetadata: { contentType: "image/png" } });
    return new Response(png, { headers: { "content-type": "image/png", "cache-control": "public, max-age=2592000, immutable" } });
  }
  // 2026-12-02 (owner "UYGULA"): religious-day card (Kandil, Bayram day …) – drawn once per content, kept in R2
  const mc = /^stories\/tarih\/mubarek-(\d{4}-\d{2}-\d{2})-([a-z_0-9]+)-[a-z0-9]+\.png$/.exec(key);
  if (mc && env.BUCKET) {
    const have = await env.BUCKET.get(key).catch(() => null);
    if (have) return new Response(have.body, { headers: { "content-type": "image/png", "cache-control": "public, max-age=2592000, immutable" } });
    if (!MB.mubarekKeys(mc[1]).includes(mc[2])) return new Response("Not found", { status: 404 });
    const card = MB.mubarekDay(mc[1], await MB.loadMubarekEdits(env.DB || null, [mc[2]]).catch(() => ({}))).find((c) => c.key === mc[2]);
    if (MB.mubarekKey(card) !== key) return Response.redirect(new URL("/media/" + MB.mubarekKey(card), request.url).toString(), 302); // text changed meanwhile
    const asset = async (p, mime) => ({ bytes: new Uint8Array(await (await env.ASSETS.fetch(new URL(p, request.url))).arrayBuffer()), mime });
    const n = Math.floor(Date.parse(mc[1] + "T12:00:00Z") / 86400000) % 3 + 1;
    const png = await MB.renderMubarekCard(card, { bg: await asset("/assets/tarih/bg/bg" + n + ".jpg", "image/jpeg"), logo: await asset("/assets/images/mykiez_logo.png", "image/png") });
    await env.BUCKET.put(key, png, { httpMetadata: { contentType: "image/png" } });
    return new Response(png, { headers: { "content-type": "image/png", "cache-control": "public, max-age=2592000, immutable" } });
  }
  // 2026-12-02 (owner "UYGULA" 2): daily Ayet / Hadis / Dua card – drawn once per content, kept in R2
  const gc = /^stories\/tarih\/gun-(\d{4}-\d{2}-\d{2})-(ayet|hadis|dua)-[a-z0-9]+\.png$/.exec(key);
  if (gc && env.BUCKET && env.ASSETS) {
    const have = await env.BUCKET.get(key).catch(() => null);
    if (have) return new Response(have.body, { headers: { "content-type": "image/png", "cache-control": "public, max-age=2592000, immutable" } });
    const g = await GD.loadGun(env, request.url, gc[1]);
    if (GD.gunKey(gc[1], g, gc[2]) !== key) return Response.redirect(new URL("/media/" + GD.gunKey(gc[1], g, gc[2]), request.url).toString(), 302);
    const asset = async (p, mime) => ({ bytes: new Uint8Array(await (await env.ASSETS.fetch(new URL(p, request.url))).arrayBuffer()), mime });
    const n = (Math.floor(Date.parse(gc[1] + "T12:00:00Z") / 86400000) + 1) % 3 + 1; // other background than "Tarihte Bugün" that day
    const png = await GD.renderGunCard(gc[1], g, gc[2], { bg: await asset("/assets/tarih/bg/bg" + n + ".jpg", "image/jpeg"), logo: await asset("/assets/images/mykiez_logo.png", "image/png"),
      arabic: gc[2] === "hadis" ? null : (await asset("/assets/fonts/amiri-arabic.ttf", "font/ttf")).bytes });
    await env.BUCKET.put(key, png, { httpMetadata: { contentType: "image/png" } });
    return new Response(png, { headers: { "content-type": "image/png", "cache-control": "public, max-age=2592000, immutable" } });
  }
  if (!env.BUCKET) return new Response("Not found", { status: 404 });
  // 2026-11-27: classified pictures (R2 classifieds/<id>-<n>.<ext>) were not served (404) – allowed now
  if (!key.startsWith("stories/") && !key.startsWith("posts/") && !key.startsWith("ads/") && !key.startsWith("classifieds/")) return new Response("Not found", { status: 404 });
  const unique = UNIQUE.test(key) && !request.headers.get("range");
  const edge = unique && typeof caches !== "undefined" ? caches.default : null;
  if (edge) {
    const hit = await edge.match(request).catch(() => null);
    if (hit) return hit;
  }
  // 2026-11-24: big videos (no size limit for trusted accounts) – answer "Range" requests with 206, so players can jump
  const range = request.headers.get("range");
  if (range && /^bytes=\d*-\d*$/.test(range)) {
    const part = await env.BUCKET.get(key, { range: request.headers }).catch(() => null);
    if (part && part.range) {
      const h = new Headers();
      part.writeHttpMetadata(h);
      const off = part.range.offset || 0;
      const len = part.range.length != null ? part.range.length : part.size - off;
      h.set("content-range", `bytes ${off}-${off + len - 1}/${part.size}`);
      h.set("content-length", String(len));
      h.set("accept-ranges", "bytes");
      h.set("cache-control", unique || UNIQUE.test(key) ? "public, max-age=2592000, immutable" : "public, max-age=3600");
      h.set("x-content-type-options", "nosniff");
      return new Response(part.body, { status: 206, headers: h });
    }
  }
  const object = await env.BUCKET.get(key);
  if (!object) return new Response("Not found", { status: 404 });
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("cache-control", unique ? "public, max-age=2592000, immutable" : "public, max-age=3600");
  headers.set("x-content-type-options", "nosniff");
  if (object.size) headers.set("content-length", String(object.size));
  const response = new Response(object.body, { headers });
  if (edge && object.size && object.size < 25 * 1024 * 1024) {
    try { waitUntil(edge.put(request, response.clone()).catch(() => {})); } catch (e) {}
  }
  return response;
}
