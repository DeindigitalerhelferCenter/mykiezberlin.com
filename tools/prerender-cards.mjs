// 2026-12-02: draws the daily İslam story cards ON THIS PC and writes them to <out>/<R2 key> (Tarihte Bugün, Ayet/Hadis/Dua, Mübarek gün).
// Why: drawing on the server costs ~0.5 s CPU per card; many drawings in a row made the whole worker fail ("exceeded CPU", 503
// also on /api/ads …). With the pictures already in R2 the server only serves them. Admin changes still get drawn on the server.
// Run (bundle first, the .wasm/.bin files need loaders):
//   esbuild tools/prerender-cards.mjs --bundle --platform=node --format=esm --loader:.wasm=binary --loader:.bin=binary --outfile=<tmp>/pre.mjs
//   node <tmp>/pre.mjs <out-dir> <first YYYY-MM-DD> <days>
// then upload every file:  npx wrangler r2 object put mykiezberlincom/<key> --file <out>/<key> --content-type image/png --remote
import fs from "node:fs";
import path from "node:path";
import * as T from "../functions/_lib/tarih-card.js";
import * as M from "../functions/_lib/mubarek-card.js";
import * as G from "../functions/_lib/islam-daily.js";
import * as K from "../functions/_lib/takvim3.js"; // 2026-12-08: 3 calendars Türkiye · Almanya · Dünya

const PUB = process.env.MK_PUBLIC || "C:/Users/mckin/mykiezberlin.com/public";
const [out, first, days] = [process.argv[2], process.argv[3], Number(process.argv[4] || 30)];
const read = (p) => fs.readFileSync(PUB + p);
const logo = { bytes: read("/assets/images/mykiez_logo.png"), mime: "image/png" };
const bg = (n) => ({ bytes: read("/assets/tarih/bg/bg" + n + ".jpg"), mime: "image/jpeg" });
const arabic = read("/assets/fonts/amiri-arabic.ttf");
const env = { ASSETS: { fetch: async (u) => new Response(read(new URL(u).pathname)) } };
const save = (key, png) => { const f = path.join(out, key); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, png); console.log(key); };
const dayNo = (iso) => Math.floor(Date.parse(iso + "T12:00:00Z") / 86400000);

for (let i = 0; i < days; i++) {
  const iso = new Date(Date.parse(first + "T12:00:00Z") + i * 86400000).toISOString().slice(0, 10);
  // same backgrounds as functions/media/[[path]].js
  const day = T.tarihDay(iso, {});
  if (T.tarihStoryText(day)) save(T.cardKey(day), await T.renderTarihCard(day, { bg: bg((dayNo(iso) % 3) + 1), logo }));
  const g = await G.loadGun(env, "https://x/", iso);
  for (const k of G.KINDS) save(G.gunKey(iso, g, k), await G.renderGunCard(iso, g, k, { bg: bg(((dayNo(iso) + 1) % 3) + 1), logo, arabic: k === "hadis" ? null : arabic }));
  // 2026-12-08: 3 calendars (never drawn on the server)
  const t3 = await K.loadT3(env, "https://x/", iso).catch(() => null);
  for (const c of K.CATS) if (t3 && t3[c] && t3[c].length) save(K.t3Key(iso, c, t3[c]), await K.renderT3Card(iso, c, t3[c], { bg: bg(((dayNo(iso) + 2) % 3) + 1), logo }));
  for (const c of M.mubarekDay(iso, {})) save(M.mubarekKey(c), await M.renderMubarekCard(c, { bg: bg((dayNo(iso) % 3) + 1), logo }));
}
