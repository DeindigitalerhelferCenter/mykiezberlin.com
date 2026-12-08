// 2026-12-08 (owner "SIMDI HAZIRLA VE HEPSINI UYGULA" – automatic reels): builds every morning a short vertical video
// (Reel / TikTok) from today's cards – Günün Ayeti + Tarihte Bugün Türkiye / Deutschland / Dünya – on THIS PC (ffmpeg),
// uploads it to R2 and makes it an own admin video story (POST /api/reel-post). The existing sweeps send it on:
// Instagram Reel + Facebook video + Telegram. A copy goes to Downloads\MyKiez-Reels (TikTok: post it as a normal POST,
// not as a story – TikTok stories are deleted after 24 h). The server does no video work.
// Run:   node tools/daily-reel.mjs            (Windows task "MyKiez Reel" daily 07:45, tools/daily-reel.vbs = no window)
// Token: C:\Users\mckin\MyKiezKeystore\news-pc-token.txt (admin session)   Log: MyKiezKeystore\daily-reel.log
import { execFileSync } from "node:child_process";
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const SITE = "https://mykiezberlin.com";
const KEYDIR = "C:\\Users\\mckin\\MyKiezKeystore";
const OUTDIR = "C:\\Users\\mckin\\Downloads\\MyKiez-Reels";
const REPO = "C:\\Users\\mckin\\mykiezberlin.com";
const MON_TR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

function log(m) {
  const line = `${new Date().toLocaleString("de-DE", { timeZone: "Europe/Berlin" })}  ${m}`;
  console.log(line);
  try { appendFileSync(join(KEYDIR, "daily-reel.log"), line + "\n"); } catch (e) { /* no log */ }
}

const token = readFileSync(join(KEYDIR, "news-pc-token.txt"), "utf8").trim();
const stories = (await (await fetch(`${SITE}/api/stories`, { headers: { "cache-control": "no-cache" } })).json()).stories || [];
const gun = stories.find((s) => String(s.id).startsWith("tarih_g_"));
if (!gun) { log("FEHLER: keine Günün-Ayeti-Story heute"); process.exit(1); }
const iso = gun.id.slice("tarih_g_".length);
const reelFile = join(OUTDIR, `reel-${iso}.mp4`);
if (existsSync(reelFile) && !process.argv.includes("--force")) { log(`schon gemacht: ${reelFile}`); process.exit(0); }

// pictures: Ayet card + the 3 calendars (real stories t3-…, else the virtual tarih3 story)
const keys = [(gun.media || [])[0] && gun.media[0].key].filter(Boolean);
for (const c of ["tr", "de", "world"]) {
  const s = stories.find((x) => x.id === `t3-${c}-${iso}`);
  if (s) keys.push(s.media_key);
}
if (keys.length < 2) {
  const v = stories.find((x) => x.id === `tarih3_${iso}`);
  if (v) keys.push(...(v.media || []).map((m) => m.key));
}
const work = join(tmpdir(), `mykiez-reel-${iso}`);
mkdirSync(work, { recursive: true });
const files = [];
for (const [i, k] of keys.entries()) {
  const r = await fetch(`${SITE}/media/${k}`);
  if (!r.ok) { log(`Bild fehlt (${r.status}): ${k}`); continue; }
  const f = join(work, `p${i}.png`);
  writeFileSync(f, Buffer.from(await r.arrayBuffer()));
  files.push(f);
}
if (files.length < 2) { log("FEHLER: zu wenige Bilder"); process.exit(1); }

// video: 5 s per picture, slow zoom, soft cross-fade
const Z = "scale=1296:2304,zoompan=z=min(zoom+0.0006\\,1.08):d=150:x=iw/2-(iw/zoom/2):y=ih/2-(ih/zoom/2):s=1080x1920:fps=30,format=yuv420p";
const args = ["-y", "-loglevel", "error"];
files.forEach((f) => args.push("-loop", "1", "-t", "5", "-i", f));
let fc = files.map((_, i) => `[${i}:v]${Z}[v${i}]`).join(";");
let last = "v0", off = 4.4;
for (let i = 1; i < files.length; i++) {
  const o = i === files.length - 1 ? "vout" : `x${i}`;
  fc += `;[${last}][v${i}]xfade=transition=fade:duration=0.6:offset=${off.toFixed(1)}${o === "vout" ? ",format=yuv420p" : ""}[${o}]`;
  last = o; off += 4.4;
}
if (files.length === 1) fc += ";[v0]copy[vout]";
const dur = (5 + 4.4 * (files.length - 1)).toFixed(1);
const mp4 = join(work, `reel-${iso}.mp4`);
execFileSync("ffmpeg", [...args, "-filter_complex", fc, "-map", "[vout]", "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-movflags", "+faststart", "-t", dur, mp4], { stdio: "inherit" });
log(`Video gebaut: ${files.length} Bilder, ${dur} s`);

// upload to R2 (3 tries) and make the story
const key = `stories/reel-${iso}.mp4`;
let up = false;
for (let a = 0; a < 3 && !up; a++) {
  try { execFileSync("npx", ["wrangler", "r2", "object", "put", `mykiezberlincom/${key}`, "--file", mp4, "--content-type", "video/mp4", "--remote"], { cwd: REPO, stdio: "ignore", shell: true }); up = true; } catch (e) { log(`Upload-Versuch ${a + 1} fehlgeschlagen`); }
}
if (!up) { log("FEHLER: Upload ging nicht"); process.exit(1); }
const d = new Date(iso + "T12:00:00Z");
const ref = gun.subtext ? String(gun.subtext).split(" · ")[0] : "";
const body = {
  iso, key,
  headline: `Günün Ayeti · Tarihte Bugün · ${d.getUTCDate()} ${MON_TR[d.getUTCMonth()]}`,
  subtext: `📖 ${ref}\n🇹🇷 Türkiye · 🇩🇪 Deutschland · 🌍 Dünya – Tarihte Bugün / Heute in der Geschichte\n\n#berlin #mykiezberlin #tarihtebugün #gününayeti #berlintürk`,
};
const res = await fetch(`${SITE}/api/reel-post`, { method: "POST", headers: { "content-type": "application/json", "x-admin-token": token }, body: JSON.stringify(body) });
log(`Story: ${res.status} ${await res.text()}`);
mkdirSync(OUTDIR, { recursive: true });
copyFileSync(mp4, reelFile);
log(`Kopie für TikTok: ${reelFile}`);
