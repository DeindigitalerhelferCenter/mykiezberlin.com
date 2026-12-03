// 2026-12-03 (owner "UYGULA"): /go/<deal id> – counts the click and sends the user to the offer
// (own affiliate link first, Amazon links get the partner tag – see functions/_lib/deals.js outUrl).
import { db } from "../_lib/util.js";
import { isBlockedUrl } from "../_lib/blocklist.js";
import { affSettings, dealsTables, outUrl } from "../_lib/deals.js";

export async function onRequestGet({ params, env, waitUntil }) {
  const database = await db(env);
  const home = new Response(null, { status: 302, headers: { location: "/firsatlar/" } });
  if (!database) return home;
  await dealsTables(database);
  const id = String(params.id || "").slice(0, 40);
  const d = await database.prepare(`SELECT * FROM deals WHERE id = ? AND status = 'live'`).bind(id).first();
  if (!d) return home;
  const url = outUrl(d, await affSettings(database));
  if (!url || isBlockedUrl(url)) return home;
  const count = database.prepare(`UPDATE deals SET clicks = clicks + 1 WHERE id = ?`).bind(id).run().catch(() => {});
  if (typeof waitUntil === "function") waitUntil(count); else await count;
  return new Response(null, { status: 302, headers: { location: url, "cache-control": "no-store", "referrer-policy": "no-referrer-when-downgrade" } });
}
