// 2026-12-02 (owner "UYGULA 2"): admin changes for "Tarihte Bugün" – per calendar day (MM-DD, every year):
// delete / bring back an entry, change its text, add an own entry, hide the whole story of that day, own picture instead of the card.
// GET  /api/admin-tarih?d=YYYY-MM-DD          -> day with all entries (+ flags), card picture url, story text
// POST /api/admin-tarih  JSON {d, action, id?, text?, year?, type?, url?}   actions: del, undel, edit, unedit, add, unadd, hide, unhide, noimg
// POST /api/admin-tarih  multipart {d, file}  -> own picture (R2 stories/tarih/own-<MM-DD>-<time>.<ext>)
import { cardItems, cardKey, loadEdits, saveEdits, tarihDay, tarihIsoNow, tarihStoryText } from "../_lib/tarih-card.js";
import { cleanText, db, isAdmin, json, noDb } from "../_lib/util.js";
// 2026-12-02 (owner "UYGULA"): religious-day cards – admin may change the texts (valid every year) or hide the card
//   POST JSON {d, action: "m_edit", key, nedir?, manevi?, tebrik?} | {d, action: "m_unedit"|"m_hide"|"m_unhide", key}
import { DINI, MUBAREK } from "../_lib/tarih-data.js";
import { loadMubarekEdits, mubarekDay, mubarekKey, mubarekKeys, mubarekStoryText } from "../_lib/mubarek-card.js";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

async function view(database, iso) {
  const edits = await loadEdits(database, iso.slice(5));
  const day = tarihDay(iso, edits);
  const shown = new Set(cardItems(day).sel.map((x) => x.id));
  return {
    day: { ...day, items: day.items.map((x) => ({ ...x, onCard: shown.has(x.id) })) },
    edits, story: tarihStoryText(day), card: day.img ? "/media/" + day.img : "/media/" + cardKey(day),
    upcoming: DINI.filter((r) => r[0] >= tarihIsoNow(Date.now()).iso).slice(0, 10).map((r) => [r[0], r.slice(1).join(" + ")]),
    mubarek: mubarekDay(iso, await loadMubarekEdits(database, mubarekKeys(iso))).map((c) => ({ ...c, card: "/media/" + mubarekKey(c), story: mubarekStoryText(c) })),
  };
}

export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: "unauthorized" }, 401);
  const database = await db(env);
  if (!database) return noDb();
  const d = new URL(request.url).searchParams.get("d");
  const iso = d && ISO.test(d) ? d : tarihIsoNow(Date.now()).iso;
  return json(await view(database, iso));
}

export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: "unauthorized" }, 401);
  const database = await db(env);
  if (!database) return noDb();
  const multipart = (request.headers.get("content-type") || "").includes("multipart/form-data");
  const body = multipart ? Object.fromEntries((await request.formData()).entries()) : await request.json().catch(() => ({}));
  const iso = ISO.test(String(body.d || "")) ? body.d : null;
  if (!iso) return json({ error: "bad_date" }, 400);
  if (/^m_/.test(String(body.action || ""))) { // religious-day card texts
    const key = String(body.key || "");
    if (!mubarekKeys(iso).includes(key)) return json({ error: "bad_key" }, 400);
    const me = await loadEdits(database, "m:" + key);
    if (body.action === "m_edit") { for (const f of ["nedir", "manevi", "tebrik"]) { const t = cleanText(body[f], f === "tebrik" ? 80 : 700); if (t && t !== MUBAREK[key][f]) me[f] = t; else delete me[f]; } }
    else if (body.action === "m_unedit") { delete me.nedir; delete me.manevi; delete me.tebrik; }
    else if (body.action === "m_hide") me.hide = true;
    else if (body.action === "m_unhide") me.hide = false;
    else return json({ error: "bad_action" }, 400);
    await saveEdits(database, "m:" + key, me);
    return json({ ok: true, ...(await view(database, iso)) });
  }
  const md = iso.slice(5);
  const e = await loadEdits(database, md);
  e.del = e.del || []; e.edit = e.edit || {}; e.add = e.add || [];
  const id = cleanText(body.id, 40);
  if (multipart) {
    const f = body.file;
    if (!f || typeof f.arrayBuffer !== "function" || !/^image\/(jpeg|png|webp)$/.test(f.type || "")) return json({ error: "bad_file" }, 400);
    if (f.size > 8 * 1024 * 1024) return json({ error: "too_big" }, 400);
    if (!env.BUCKET) return json({ error: "no_bucket" }, 503);
    const key = `stories/tarih/own-${md}-${Date.now()}.${f.type === "image/png" ? "png" : f.type === "image/webp" ? "webp" : "jpg"}`;
    await env.BUCKET.put(key, await f.arrayBuffer(), { httpMetadata: { contentType: f.type } });
    e.img = key;
  } else {
    switch (body.action) {
      case "del": if (id && !e.del.includes(id)) e.del.push(id); break;
      case "undel": e.del = e.del.filter((x) => x !== id); break;
      case "edit": { const t = cleanText(body.text, 400); if (id && t) e.edit[id] = t; break; }
      case "unedit": delete e.edit[id]; break;
      case "add": {
        const t = cleanText(body.text, 400);
        if (!t) return json({ error: "no_text" }, 400);
        e.add.push({ id: "a" + Date.now().toString(36), year: cleanText(body.year, 12), text: t, type: ["o", "d", "v"].includes(body.type) ? body.type : "o", url: /^https:\/\//.test(String(body.url || "")) ? cleanText(body.url, 300) : "" });
        break;
      }
      case "unadd": e.add = e.add.filter((x) => x.id !== id); break;
      case "hide": e.hide = true; break;
      case "unhide": e.hide = false; break;
      case "noimg": if (e.img && env.BUCKET) await env.BUCKET.delete(e.img).catch(() => {}); e.img = ""; break;
      default: return json({ error: "bad_action" }, 400);
    }
  }
  await saveEdits(database, md, e);
  return json({ ok: true, ...(await view(database, iso)) });
}
