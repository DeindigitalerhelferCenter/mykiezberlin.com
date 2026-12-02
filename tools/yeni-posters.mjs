// 2026-12-02 (owner "UYGULA" 7): draws every "Yeni eklenenler" poster (public/yeni-data.js) to PNG with a running Chrome:
//   chrome --headless=new --remote-debugging-port=9333 --user-data-dir=<tmp> about:blank
//   node tools/yeni-posters.mjs <outDir> [key …]       -> <outDir>/<key>.png (1080x1920); then make .webp (e.g. Pillow, quality 86)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const out = process.argv[2]; if (!out) { console.log("usage: node tools/yeni-posters.mjs <outDir> [key …]"); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
globalThis.window = globalThis;
await import(pathToFileURL(path.join(here, "../public/yeni-data.js")).href);
const keys = process.argv.slice(3).length ? process.argv.slice(3) : globalThis.mkYeni.ITEMS.map((x) => x.key);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const list = await (await fetch("http://127.0.0.1:9333/json/list")).json();
const ws = new WebSocket(list.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pend = new Map();
ws.addEventListener("message", (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send("Emulation.setDeviceMetricsOverride", { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
for (const k of keys) {
  await send("Page.navigate", { url: pathToFileURL(path.join(here, "yeni-poster.html")).href + "#" + k });
  await sleep(1500);
  const r = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: 1080, height: 1920, scale: 1 } });
  fs.writeFileSync(path.join(out, k + ".png"), Buffer.from(r.result.data, "base64"));
  console.log("ok", k);
}
process.exit(0);
