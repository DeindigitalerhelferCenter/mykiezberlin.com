// 2026-12-03 (owner "UYGULA"): "🎁 Fırsatlar" – admin part.
// GET  /api/admin-deals                      -> suggestions (pending) + live + hidden (last 30 days) + affiliate settings + clicks
// POST /api/admin-deals JSON {action, …}:
//   approve {id, fields?} · hide {id} · delete {id} · edit {id, fields} · ai {id} (KI writes own TR/DE texts)
//   add {url, cat?, title?, text?, code?, ends?, affiliate?, aff_url?} (manual) · refresh (read the sources now) · settings {amazonTag}
import { cleanText, db, isAdmin, json, noDb } from "../_lib/util.js";
import { isBlockedUrl } from "../_lib/blocklist.js";
import { CATS, affSettings, aiTexts, dealsTables, refreshSuggestions, setState } from "../_lib/deals.js";

const FIELDS = { cat: 12, title_tr: 120, title_de: 120, text_tr: 300, text_de: 300, url: 500, aff_url: 800, code: 40, kiez: 40, source: 60 };
function cleanFields(f) {
  const o = {};
  for (const [k, n] of Object.entries(FIELDS)) if (f && f[k] !== undefined) o[k] = cleanText(f[k], n);
  if (o.cat !== undefined && !CATS[o.cat]) delete o.cat;
  if (f && f.affiliate !== undefined) o.affiliate = f.affiliate ? 1 : 0;
  if (f && f.prio !== undefined) o.prio = Math.max(0, Math.min(9, Number(f.prio) || 0));
  if (f && f.ends !== undefined) { const t = Date.parse(String(f.ends)); o.ends_at = isNaN(t) ? 0 : t + 86399000; }
  return o;
}
async function update(database, id, o) {
  const keys = Object.keys(o); if (!keys.length) return;
  await database.prepare(`UPDATE deals SET ${keys.map((k) => k + " = ?").join(", ")} WHERE id = ?`).bind(...keys.map((k) => o[k]), id).run();
}

export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: "unauthorized" }, 401);
  const database = await db(env);
  if (!database) return noDb();
  await dealsTables(database);
  const { results } = await database.prepare(`SELECT * FROM deals WHERE status = 'pending' OR created_at > ? OR (status = 'live' AND (ends_at = 0 OR ends_at > ?))
    ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'live' THEN 1 ELSE 2 END, created_at DESC LIMIT 200`).bind(Date.now() - 30 * 86400000, Date.now()).all();
  return json({ items: (results || []).map((d) => ({ ...d, ip: undefined })), aff: await affSettings(database), cats: CATS, now: Date.now() });
}

export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: "unauthorized" }, 401);
  const database = await db(env);
  if (!database) return noDb();
  await dealsTables(database);
  const b = await request.json().catch(() => ({}));
  const id = cleanText(b.id, 40), now = Date.now();
  const urlOk = (u) => !u || (/^https?:\/\//i.test(u) && !isBlockedUrl(u));
  switch (b.action) {
    case "approve": {
      const o = cleanFields(b.fields || {});
      if (!urlOk(o.url) || !urlOk(o.aff_url)) return json({ error: "url" }, 400);
      await update(database, id, { ...o, status: "live", reports: 0 });
      return json({ ok: true });
    }
    case "edit": {
      const o = cleanFields(b.fields || {});
      if (!urlOk(o.url) || !urlOk(o.aff_url)) return json({ error: "url" }, 400);
      await update(database, id, o);
      return json({ ok: true });
    }
    case "hide": await update(database, id, { status: "hidden" }); return json({ ok: true });
    case "delete": await database.prepare(`DELETE FROM deals WHERE id = ?`).bind(id).run(); return json({ ok: true });
    case "ai": {
      const d = await database.prepare(`SELECT * FROM deals WHERE id = ?`).bind(id).first();
      if (!d) return json({ error: "not_found" }, 404);
      const t = await aiTexts(env, d.title_de || d.title_tr, d.text_de || d.text_tr, d.cat);
      if (!t) return json({ error: "ai_failed" }, 502);
      await update(database, id, { title_tr: t.title_tr || d.title_tr, title_de: t.title_de || d.title_de, text_tr: t.text_tr || d.text_tr, text_de: t.text_de || d.text_de, code: d.code || t.code || "" });
      return json({ ok: true, texts: t });
    }
    case "add": {
      const o = cleanFields({ ...b, title_tr: b.title || "", title_de: b.title || "", text_tr: b.text || "", text_de: b.text || "" });
      if (!o.url || !urlOk(o.url) || !urlOk(o.aff_url)) return json({ error: "url" }, 400);
      const nid = "d_" + crypto.randomUUID().replace(/-/g, "").slice(0, 16);
      await database.prepare(`INSERT INTO deals (id, cat, title_tr, title_de, text_tr, text_de, url, aff_url, code, kiez, source, affiliate, prio, status, starts_at, ends_at, origin, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, 'admin', ?)`)
        .bind(nid, o.cat || "online", o.title_tr || o.url, o.title_de || o.url, o.text_tr || "", o.text_de || "", o.url, o.aff_url || "", o.code || "", o.kiez || "",
          o.source || new URL(o.url).hostname.replace(/^www\./, ""), o.affiliate || 0, o.prio || 0, now, o.ends_at || now + 7 * 86400000, now).run();
      // texts by AI when the admin gave none
      if (!b.title) {
        const t = await aiTexts(env, o.url, b.text || "", o.cat || "online").catch(() => null);
        if (t) await update(database, nid, { title_tr: t.title_tr, title_de: t.title_de, text_tr: t.text_tr, text_de: t.text_de, code: o.code || t.code || "" });
      }
      return json({ ok: true, id: nid });
    }
    case "refresh": return json({ ok: true, ...(await refreshSuggestions(env, database, true)) });
    case "settings": {
      const tag = cleanText(b.amazonTag, 40).replace(/[^\w-]/g, "");
      await setState(database, "aff", { amazonTag: tag });
      return json({ ok: true, aff: { amazonTag: tag } });
    }
  }
  return json({ error: "bad_action" }, 400);
}
