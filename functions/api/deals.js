// 2026-12-03 (owner "UYGULA"): "🎁 Fırsatlar & Bedava" – public part.
// GET  /api/deals[?cat=bedava|acilis|kupon|market|online]  -> live deals (affiliate / priority first) + categories
// POST /api/deals JSON {action:"report", id}               -> "Kod çalışmadı / Link geçersiz" (3 different users -> hidden)
// POST /api/deals JSON {action:"submit", title, text, url, cat, code?, kiez?, ends?, contact}  -> shop / user sends an opening or offer (admin approves)
import { cleanText, db, ipHash, json, noDb } from "../_lib/util.js";
import { isBlockedUrl } from "../_lib/blocklist.js";
import { CATS, affSettings, dealsTables, liveDeals, publicDeal, refreshSuggestions } from "../_lib/deals.js";

export async function onRequestGet({ request, env, waitUntil }) {
  const database = await db(env);
  if (!database) return noDb();
  const cat = new URL(request.url).searchParams.get("cat") || "";
  const rows = await liveDeals(database, Date.now(), 80);
  const aff = await affSettings(database);
  // new suggestions for the admin (at most every 6 h, in the background – the visitor does not wait)
  if (typeof waitUntil === "function") waitUntil(refreshSuggestions(env, database).catch(() => {}));
  const items = rows.filter((d) => !cat || d.cat === cat).map((d) => publicDeal(d, aff));
  return json({ items, cats: CATS, note: "Angaben ohne Gewähr · Bilgiler garanti edilmez" }, 200, { "cache-control": "public, max-age=300" });
}

export async function onRequestPost({ request, env }) {
  const database = await db(env);
  if (!database) return noDb();
  await dealsTables(database);
  const b = await request.json().catch(() => ({}));
  const ip = await ipHash(request, env), now = Date.now();
  if (b.action === "report") {
    const id = cleanText(b.id, 40);
    const key = "rep:" + id + ":" + ip;
    const seen = await database.prepare(`SELECT id FROM deals_state WHERE id = ?`).bind(key).first();
    if (!seen) {
      await database.batch([
        database.prepare(`INSERT INTO deals_state (id, value) VALUES (?, ?)`).bind(key, String(now)),
        database.prepare(`UPDATE deals SET reports = reports + 1 WHERE id = ?`).bind(id),
      ]);
    }
    return json({ ok: true });
  }
  if (b.action === "submit") {
    const recent = await database.prepare(`SELECT COUNT(*) AS n FROM deals WHERE ip = ? AND created_at > ?`).bind(ip, now - 3600000).first();
    if (recent && recent.n >= 3) return json({ error: "too_many" }, 429);
    const title = cleanText(b.title, 120), url = cleanText(b.url, 500), contact = cleanText(b.contact, 120);
    if (title.length < 5) return json({ error: "title" }, 400);
    if (!/^https:\/\/[^\s]+\.[a-z]{2,}/i.test(url) || isBlockedUrl(url)) return json({ error: "url" }, 400);
    if (contact.length < 5) return json({ error: "contact" }, 400);
    const cat = CATS[b.cat] ? b.cat : "acilis";
    const ends = Date.parse(String(b.ends || "")) || now + 14 * 86400000;
    await database.prepare(`INSERT INTO deals (id, cat, title_tr, title_de, text_tr, text_de, url, code, kiez, source, status, starts_at, ends_at, origin, contact, ip, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Bildirim · Meldung', 'pending', ?, ?, 'user', ?, ?, ?)`)
      .bind("d_" + crypto.randomUUID().replace(/-/g, "").slice(0, 16), cat, title, title, cleanText(b.text, 300), cleanText(b.text, 300), url,
        cleanText(b.code, 40), cleanText(b.kiez, 40), now, Math.min(ends, now + 90 * 86400000), contact, ip, now).run();
    return json({ ok: true, status: "pending" }, 201);
  }
  return json({ error: "bad_action" }, 400);
}
