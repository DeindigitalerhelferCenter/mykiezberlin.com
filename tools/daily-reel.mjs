// 2026-12-08 (owner "SIMDI HAZIRLA VE HEPSINI UYGULA" – automatic reels; "1 saat önce olsun" -> 06:45):
// every morning on THIS PC:
//  1) draws today's cards with the same code as the website (tools/prerender-cards.mjs, bundled with esbuild):
//     Günün Ayeti/Hadisi/Duası, Tarihte Bugün, Mübarek gün, Türkiye / Deutschland / Dünya
//  2) uploads them to R2 (so the website never has to draw them – no more "draw again before the end of January")
//  3) builds a short vertical video (Reel / TikTok) from the Ayet card + the 3 calendar cards (ffmpeg)
//  4) uploads the video and makes it an own admin video story (POST /api/reel-post) -> the existing sweeps send it on:
//     Instagram Reel + Facebook video + Telegram
//  5) copy to Downloads\MyKiez-Reels (TikTok: post it as a normal POST, not as a story – stories go after 24 h)
// The server does no drawing / video work. Day = the Berlin calendar date (06:45 already counts for the new day).
// Run:   node tools/daily-reel.mjs [--day 2026-12-09] [--force]
// Windows task "MyKiez Reel" daily 06:45 (tools/daily-reel.vbs = no window, runs later if the PC was off)
// Token: C:\Users\mckin\MyKiezKeystore\news-pc-token.txt (admin session)   Log: MyKiezKeystore\daily-reel.log
import { execFileSync } from "node:child_process";
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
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
const sh = (cmd, args, opts = {}) => execFileSync(cmd, args, { cwd: REPO, stdio: "ignore", shell: true, ...opts });

const argDay = process.argv.indexOf("--day");
const iso = argDay > 0 ? process.argv[argDay + 1] : new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(new Date());
const reelFile = join(OUTDIR, `reel-${iso}.mp4`);
if (existsSync(reelFile) && !process.argv.includes("--force")) { log(`schon gemacht: ${reelFile}`); process.exit(0); }
const token = readFileSync(join(KEYDIR, "news-pc-token.txt"), "utf8").trim();

// 1) draw today's cards with the website code
const work = join(tmpdir(), `mykiez-reel-${iso}`);
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
const bundle = join(work, "pre.mjs");
sh("npx", ["--yes", "esbuild@0.24.0", "tools/prerender-cards.mjs", "--bundle", "--platform=node", "--format=esm", "--loader:.wasm=binary", "--loader:.bin=binary", `--outfile=${bundle}`, "--log-level=error"]);
const cardDir = join(work, "cards");
execFileSync("node", [bundle, cardDir, iso, "1"], { cwd: REPO, stdio: "ignore" });
const tdir = join(cardDir, "stories", "tarih");
const cards = existsSync(tdir) ? readdirSync(tdir) : [];
log(`Karten gezeichnet: ${cards.length}`);

// 2) upload the cards (3 tries each)
let up = 0;
for (const f of cards) {
  for (let a = 0; a < 3; a++) {
    try { sh("npx", ["wrangler", "r2", "object", "put", `mykiezberlincom/stories/tarih/${f}`, "--file", join(tdir, f), "--content-type", "image/png", "--remote"]); up++; break; } catch (e) { /* again */ }
  }
}
log(`Karten hochgeladen: ${up}/${cards.length}`);

// 3) video: Ayet + Türkiye + Deutschland + Dünya, 5 s each, slow zoom, soft cross-fade
const pick = (re) => cards.find((f) => re.test(f));
const files = [pick(new RegExp(`^gun-${iso}-ayet-`)), pick(new RegExp(`^t3-${iso}-tr-`)), pick(new RegExp(`^t3-${iso}-de-`)), pick(new RegExp(`^t3-${iso}-world-`))]
  .filter(Boolean).map((f) => join(tdir, f));
if (files.length < 2) { log("FEHLER: zu wenige Karten für ein Reel"); process.exit(1); }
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
const dur = (5 + 4.4 * (files.length - 1)).toFixed(1);
const mp4 = join(work, `reel-${iso}.mp4`);
execFileSync("ffmpeg", [...args, "-filter_complex", fc, "-map", "[vout]", "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-movflags", "+faststart", "-t", dur, mp4], { stdio: "inherit" });
log(`Video gebaut: ${files.length} Karten, ${dur} s`);

// 4) upload the video and make the story
const key = `stories/reel-${iso}.mp4`;
let ok = false;
for (let a = 0; a < 3 && !ok; a++) {
  try { sh("npx", ["wrangler", "r2", "object", "put", `mykiezberlincom/${key}`, "--file", mp4, "--content-type", "video/mp4", "--remote"]); ok = true; } catch (e) { log(`Video-Upload Versuch ${a + 1} fehlgeschlagen`); }
}
if (!ok) { log("FEHLER: Video-Upload ging nicht"); process.exit(1); }
const gun = JSON.parse(readFileSync(join(REPO, "public", "assets", "islam", "gun", String(Math.min(365, Math.round((Date.parse(iso + "T12:00:00Z") - Date.parse(iso.slice(0, 4) + "-01-01T12:00:00Z")) / 86400000) + 1)).padStart(3, "0") + ".json"), "utf8"));
const d = new Date(iso + "T12:00:00Z");
const body = {
  iso, key,
  headline: `Günün Ayeti · Tarihte Bugün · ${d.getUTCDate()} ${MON_TR[d.getUTCMonth()]}`,
  subtext: `📖 ${gun.ayet.sure} ${gun.ayet.ref}\n🇹🇷 Türkiye · 🇩🇪 Deutschland · 🌍 Dünya – Tarihte Bugün / Heute in der Geschichte\n\n#berlin #mykiezberlin #tarihtebugün #gününayeti #berlintürk`,
};
const res = await fetch(`${SITE}/api/reel-post`, { method: "POST", headers: { "content-type": "application/json", "x-admin-token": token }, body: JSON.stringify(body) });
log(`Story: ${res.status} ${await res.text()}`);

// 5) copy for TikTok
mkdirSync(OUTDIR, { recursive: true });
copyFileSync(mp4, reelFile);
log(`Kopie für TikTok: ${reelFile}`);
