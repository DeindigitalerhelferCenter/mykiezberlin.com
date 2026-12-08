// 2026-12-08 (owner "UYGULA 1 + A + B"): news auto mode on the PC. The server does not draw pictures any more (CPU limit,
// Error 1102 / 503). This program asks the server for the next due topic (action autoNext), draws the picture here with
// the same code as the server (public/news-render/news-image.mjs) and shares the finished PNG. Up to 6 topics per run.
// The admin panel in the browser does the same while it is open; the server claims every topic (never shared twice).
//
// Run:   node tools/news-auto-pc.mjs
// Token: admin session token in C:\Users\mckin\MyKiezKeystore\news-pc-token.txt (NOT in the repo) or env MYKIEZ_ADMIN_TOKEN
// Log:   C:\Users\mckin\MyKiezKeystore\news-pc.log
// Windows Task Scheduler starts it every 20 min (tools/news-auto-pc.vbs = without a window).
import { readFileSync, appendFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SITE = process.env.MYKIEZ_SITE || "https://mykiezberlin.com";
const KEYDIR = process.env.MYKIEZ_KEYDIR || "C:\\Users\\mckin\\MyKiezKeystore";
const LOG = join(KEYDIR, "news-pc.log");
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function log(msg) {
  const line = `${new Date().toLocaleString("de-DE", { timeZone: "Europe/Berlin" })}  ${msg}`;
  console.log(line);
  try { appendFileSync(LOG, line + "\n"); } catch (e) { /* no log file */ }
}

const tokenFile = join(KEYDIR, "news-pc-token.txt");
const token = (process.env.MYKIEZ_ADMIN_TOKEN || (existsSync(tokenFile) ? readFileSync(tokenFile, "utf8") : "")).trim();
if (!token) { log("FEHLER: kein Admin-Token (" + tokenFile + ")"); process.exit(1); }

// the browser module loads wasm + fonts with fetch(file:...) – give Node a fetch for local files
const netFetch = globalThis.fetch;
globalThis.fetch = async (u, o) => {
  const s = String(u);
  if (s.startsWith("file:")) {
    const b = readFileSync(fileURLToPath(s));
    return new Response(b, { headers: { "content-type": s.endsWith(".wasm") ? "application/wasm" : "application/octet-stream" } });
  }
  return netFetch(u, o);
};

async function api(body, form) {
  const r = await netFetch(`${SITE}/api/news-stories`, {
    method: "POST",
    headers: form ? { "x-admin-token": token } : { "x-admin-token": token, "content-type": "application/json" },
    body: form || JSON.stringify(body),
    signal: AbortSignal.timeout(60000),
  });
  const t = await r.text();
  try { return JSON.parse(t); } catch (e) { return { error: `HTTP ${r.status}` + (/1102/.test(t) ? " (1102)" : "") }; }
}

const mod = await import(pathToFileURL(join(root, "public/news-render/news-image.mjs")).href);
let shared = 0;
for (let round = 0; round < 6; round++) {
  const n = await api({ action: "autoNext" });
  if (!n || !n.ok) { log("autoNext Fehler: " + ((n && n.error) || "?")); break; }
  if (!n.slot) { log(n.wait ? `nichts fällig, nächstes in ~${Math.round(n.wait / 60000)} Min.` : "nichts fällig" + (n.auto === false ? " (Automatik aus)" : "")); break; }
  const st = await api({ action: "drawData", slot: n.slot, id: n.id, next: "1" });
  if (!st || !st.ok) { log(`drawData ${n.slot}/${n.id} Fehler: ${(st && st.error) || "?"}`); break; }
  let background = null;
  if (st.bgKey) {
    const r = await netFetch(`${SITE}/media/${st.bgKey}`);
    if (r.ok) background = { bytes: new Uint8Array(await r.arrayBuffer()), mime: (r.headers.get("content-type") || "").includes("png") ? "image/png" : "image/jpeg" };
  }
  const t0 = Date.now();
  const png = await mod.renderNewsImage(st.parts, { background, theme: 0 });
  const fd = new FormData();
  for (const [k, v] of Object.entries({ action: "publish", slot: n.slot, ids: n.id, again: "0", auto: "1", gapMinutes: "0", template: "0" })) fd.append(k, v);
  if (st.bgKey) fd.append("bgPick", "b:" + st.bgKey);
  fd.append("png", new Blob([png], { type: "image/png" }), "news.png");
  const r = await api(null, fd);
  if (r && r.ok && r.published) { shared++; log(`✓ geteilt ${n.slot}/${n.id}${n.urgent ? " (EIL)" : ""} – Bild ${Math.round(png.length / 1024)} KB in ${Date.now() - t0} ms`); }
  else { log(`Teilen ${n.slot}/${n.id} Fehler: ${(r && r.error) || "nicht geteilt"}`); break; }
}
if (shared) log(`fertig: ${shared} geteilt`);
