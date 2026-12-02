// Server-side moderation for all shared content.
import { isBlockedUrl } from "../_lib/blocklist.js";
import { cleanLongText, cleanText, db, instagramUrl, isAdmin, json, noDb, storyMediaList } from "../_lib/util.js";
import { AD_PLACE_KEYS, parseExtra, planRule } from "../_lib/plans.js";
import { CAT_KEYS } from "../_lib/story-cats.js";
import { cleanupOldRequests, KEEP_DAYS, REPLY_KINDS, REQUEST_COLUMNS, replyTemplate, resendWelcome, sendReply, shapeRequest } from "../_lib/ad-requests.js";
import { mailReady } from "../_lib/mail.js";
import { countTrust } from "../_lib/story-guard.js";
import { telegramDeleteStory } from "../_lib/telegram.js";
import { metaDeleteStory } from "../_lib/meta-social.js";
import { redrawAnyStory, redrawEditedStory } from "../_lib/news-auto.js"; // 2026-11-23; 2026-12-02 any story
import { mailClassifiedOwner } from "../_lib/classified-flow.js"; // 2026-11-27 (owner "UYGULA ilan 4")

const TABLES = { story: "stories", post: "reporter_posts", comment: "reporter_comments", submission: "submissions" };

export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: "unauthorized" }, 401);
  const database = await db(env);
  if (!database) return noDb();
  const read = (sql) => database.prepare(sql).all().then((r) => r.results);
  await cleanupOldRequests(database);
  const statsFrom = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  const [stories, posts, comments, submissions, users, ads, adRequests, adStats] = await Promise.all([
    read(`SELECT id, headline, subtext, kiez, kind, author, media_key, media_type, duration_hours, status, created_at, approved_at, link, deal, device, ai_check FROM stories ORDER BY created_at DESC LIMIT 200`),
    read(`SELECT id, title, description, kiez, category, author, media_key, user_id, status, created_at FROM reporter_posts ORDER BY created_at DESC LIMIT 100`),
    read(`SELECT id, post_id, target, kind, user_id, author, text, status, created_at FROM reporter_comments ORDER BY created_at DESC LIMIT 100`),
    read(`SELECT id, type, payload, status, created_at FROM submissions ORDER BY created_at DESC LIMIT 100`),
    read(`SELECT id, email, display_name, trusted, created_at FROM users ORDER BY created_at DESC LIMIT 200`),
    read(`SELECT * FROM ads ORDER BY active DESC, priority DESC, created_at DESC LIMIT 200`),
    read(`SELECT ${REQUEST_COLUMNS} FROM ad_requests ORDER BY created_at DESC LIMIT 100`),
    database.prepare(`SELECT ad_id, SUM(imp) AS imp, SUM(clk) AS clk FROM ad_stats WHERE day >= ? GROUP BY ad_id`).bind(statsFrom).all().then((r) => r.results),
  ]);
  const statsById = Object.fromEntries(adStats.map((s) => [s.ad_id, s]));
  const now = Date.now();
  const marked = stories.map((s) => (s.status === "approved" && s.approved_at > now ? { ...s, status: "scheduled" } : s.status === "approved" && s.approved_at + s.duration_hours * 3600000 < now ? { ...s, status: "expired" } : s));
  return json({
    stories: marked, posts, comments, users,
    submissions: submissions.map((s) => ({ ...s, payload: JSON.parse(s.payload) })),
    ads: ads.map((a) => ({ ...a, imp30: statsById[a.id]?.imp || 0, clk30: statsById[a.id]?.clk || 0 })),
    adRequests: adRequests.map(shapeRequest), requestKeepDays: KEEP_DAYS, mailReady: mailReady(env),
    stripe: Boolean(env.STRIPE_SECRET_KEY), stripeWebhook: Boolean(env.STRIPE_WEBHOOK_SECRET),
  });
}

// http(s) link for a story ("Mehr erfahren"), empty when invalid.
function storyLink(value) {
  const text = cleanText(value, 500);
  try {
    const url = new URL(text);
    if (isBlockedUrl(url.toString())) return "";
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : "";
  } catch {
    return "";
  }
}

async function createStory(database, body) {
  const headline = cleanText(body.headline, 300); // 2026-11-14 (owner): admin almost without limit
  if (!headline) return json({ error: "missing_fields" }, 400);
  const now = Date.now();
  const id = crypto.randomUUID();
  await database
    .prepare(`INSERT INTO stories (id, headline, subtext, kiez, kind, author, status, duration_hours, created_at, approved_at, link) VALUES (?, ?, ?, ?, ?, 'My Kiez Berlin', 'approved', ?, ?, ?, ?)`)
    .bind(id, headline, cleanLongText(body.subtext, 10000), cleanText(body.kiez, 60) || "Ganz Berlin", cleanText(body.kind, 30) || "news", Math.min(Number(body.durationHours) || 24, 720), now, now, storyLink(body.link))
    .run();
  return json({ id }, 201);
}

// Instagram videos of partner accounts: shown as a story with the post embedded, at least 48 hours.
const INSTAGRAM_MIN_HOURS = 48;
async function createInstagramStory(database, body) {
  const link = instagramUrl(body.link);
  if (!link) return json({ error: "bad_instagram_link" }, 400);
  const account = cleanText(body.account, 40).replace(/^@/, "");
  const headline = cleanText(body.headline, 120) || (account ? `Neues Video von @${account}` : "Neues Instagram-Video");
  const hours = Math.min(Math.max(Number(body.durationHours) || INSTAGRAM_MIN_HOURS, INSTAGRAM_MIN_HOURS), 720);
  const now = Date.now();
  const id = crypto.randomUUID();
  await database
    .prepare(`INSERT INTO stories (id, headline, subtext, kiez, kind, author, status, duration_hours, created_at, approved_at, link) VALUES (?, ?, ?, ?, 'instagram', ?, 'approved', ?, ?, ?, ?)`)
    .bind(id, headline, cleanLongText(body.subtext, 10000), cleanText(body.kiez, 60) || "Ganz Berlin", account ? `@${account}` : "Instagram", hours, now, now, link)
    .run();
  return json({ id, link, durationHours: hours }, 201);
}

// Sponsor ads (web + app). Links must be http(s), tel: or WhatsApp numbers.
const AD_TEXT_FIELDS = ["name", "headline_de", "headline_tr", "headline_en", "cta_de", "cta_tr", "cta_en", "kieze", "plan", "request_id"];
function adUrl(value) {
  const v = String(value ?? "").trim();
  if (isBlockedUrl(v)) return ""; // never store hijacked / adult domains (blocklist.js)
  return /^(https:\/\/|http:\/\/|\/media\/ads\/|assets\/)/.test(v) ? v.slice(0, 400) : "";
}
async function saveAd(database, ad) {
  const now = Date.now();
  const id = /^[\w-]{2,40}$/.test(ad.id || "") ? ad.id : `ad_${crypto.randomUUID().slice(0, 8)}`;
  const row = Object.fromEntries(AD_TEXT_FIELDS.map((k) => [k, cleanText(ad[k], k.startsWith("headline") ? 200 : 120)]));
  if (!row.name) return json({ error: "missing_fields" }, 400);
  const places = String(ad.places || "slider,home").split(",").map((p) => p.trim()).filter((p) => AD_PLACE_KEYS.includes(p)).join(",") || (planRule(ad.plan) ? "" : "slider,home");
  const values = [
    row.name, adUrl(ad.image), row.headline_de, row.headline_tr, row.headline_en, row.cta_de, row.cta_tr, row.cta_en,
    adUrl(ad.link_web), cleanText(ad.link_wa, 40).replace(/[^\d+]/g, ""), cleanText(ad.link_tel, 40).replace(/[^\d+ ]/g, ""), adUrl(ad.link_ig),
    places, row.kieze, Math.max(0, Math.min(Number(ad.priority) || 0, 100)), row.plan, row.request_id,
    Number(ad.start_at) || 0, Number(ad.end_at) || 0, ad.active === false || ad.active === 0 ? 0 : 1, now,
  ];
  const exists = await database.prepare(`SELECT id FROM ads WHERE id = ?`).bind(id).first();
  if (exists) {
    await database.prepare(`UPDATE ads SET name=?, image=?, headline_de=?, headline_tr=?, headline_en=?, cta_de=?, cta_tr=?, cta_en=?, link_web=?, link_wa=?, link_tel=?, link_ig=?, places=?, kieze=?, priority=?, plan=?, request_id=?, start_at=?, end_at=?, active=?, updated_at=? WHERE id=?`)
      .bind(...values, id).run();
  } else {
    await database.prepare(`INSERT INTO ads (name, image, headline_de, headline_tr, headline_en, cta_de, cta_tr, cta_en, link_web, link_wa, link_tel, link_ig, places, kieze, priority, plan, request_id, start_at, end_at, active, updated_at, id, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(...values, id, now).run();
  }
  // Extra details (logo, category, address, hours, coupon) – only changed when sent
  if (ad.extra && typeof ad.extra === "object") {
    const e = ad.extra;
    const pick = (o) => (o && typeof o === "object" ? { de: cleanText(o.de, 120), tr: cleanText(o.tr, 120), en: cleanText(o.en, 120) } : undefined);
    const extra = {
      logo: adUrl(e.logo), category: pick(e.category), address: cleanText(e.address, 120), hours: cleanText(e.hours, 80),
      coupon: e.coupon && cleanText(e.coupon.code, 30) ? { code: cleanText(e.coupon.code, 30), ...pick(e.coupon) } : undefined,
    };
    // 2026-11-13: e-mail (sponsor panel) and long description from the admin form
    if (e.email !== undefined) { const m = cleanText(e.email, 120); extra.email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m) ? m : ""; }
    // 2026-11-27 (owner "UYGULA c–f"): second e-mail address of the sponsor
    if (e.email2 !== undefined) { const m2 = cleanText(e.email2, 120); extra.email2 = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m2) ? m2 : ""; }
    if (e.description !== undefined) extra.description = String(e.description ?? "").replace(/[<>]/g, "").replace(/\r/g, "").slice(0, 5000).trim();
    // 2026-11-13: keep fields the admin form does not send (contact data, sponsor-panel text, media period)
    const old = await database.prepare(`SELECT extra FROM ads WHERE id = ?`).bind(id).first();
    const merged = { ...parseExtra(old?.extra) };
    for (const [k, v] of Object.entries(extra)) if (v !== undefined) merged[k] = v;
    if (!extra.coupon && e.coupon !== undefined) delete merged.coupon;   // coupon removed in the form
    await database.prepare(`UPDATE ads SET extra = ? WHERE id = ?`).bind(JSON.stringify(merged), id).run();
  }
  return json({ ok: true, id });
}

// Editorial comments always carry the fixed, visible "Kiez-Redaktion" label.
async function createEditorialComment(database, body) {
  const text = cleanText(body.text, 500);
  const target = body.target === "story" ? "story" : "post";
  const targetId = cleanText(body.targetId, 60);
  if (!text || !targetId) return json({ error: "missing_fields" }, 400);
  await database
    .prepare(`INSERT INTO reporter_comments (id, post_id, target, kind, author, text, status, created_at) VALUES (?, ?, ?, 'editorial', 'Kiez-Redaktion', ?, 'approved', ?)`)
    .bind(crypto.randomUUID(), targetId, target, text, Date.now())
    .run();
  return json({ ok: true }, 201);
}

export async function onRequestPost({ request, env, waitUntil }) {
  if (!(await isAdmin(request, env))) return json({ error: "unauthorized" }, 401);
  const database = await db(env);
  if (!database) return noDb();

  const body = await request.json().catch(() => ({}));
  const { type, id, action } = body;
  if (action === "createStory") return createStory(database, body);
  if (action === "createInstagramStory") return createInstagramStory(database, body);
  // 2026-11-27 (owner "UYGULA 1-7, c"): a NEW sponsor gets the welcome package automatically – only when the admin
  // switch "Willkommen automatisch" is on (off for now: the owner sends by hand)
  if (action === "adSave") {
    const adIn = body.ad || {};
    const before = /^[\w-]{2,40}$/.test(adIn.id || "") ? await database.prepare(`SELECT id FROM ads WHERE id = ?`).bind(adIn.id).first() : null;
    const res = await saveAd(database, adIn);
    if (!before && res.status === 200) {
      const saved = await res.clone().json().catch(() => null);
      if (saved && saved.id) {
        const job = import("../_lib/sponsor-welcome-send.js").then((m) => m.autoWelcomeNewAd(env, database, saved.id)).catch(() => null);
        if (typeof waitUntil === "function") waitUntil(job); else await job;
      }
    }
    return res;
  }
  if (action === "adDelete") {
    await database.prepare(`DELETE FROM ads WHERE id = ?`).bind(cleanText(body.id, 40)).run();
    return json({ ok: true });
  }
  if (action === "requestStatus") {
    const status = ["new", "contacted", "done", "paid", "canceled"].includes(body.status) ? body.status : "done";
    // done_at starts the 90-day countdown for finished requests (see _lib/ad-requests.js)
    const doneAt = status === "done" || status === "canceled" ? Date.now() : 0;
    await database.prepare(`UPDATE ad_requests SET status = ?, done_at = ? WHERE id = ?`).bind(status, doneAt, cleanText(body.id, 40)).run();
    return json({ ok: true });
  }
  if (["requestTemplate", "requestReply", "requestResend", "requestEdit", "requestDelete"].includes(action)) {
    return requestAction(database, env, request, body);
  }
  if (action === "editorialComment") return createEditorialComment(database, body);
  if (action === "trustUser") {
    await database.prepare(`UPDATE users SET trusted = ? WHERE id = ?`).bind(body.trusted ? 1 : 0, cleanText(body.userId, 60)).run();
    return json({ ok: true });
  }

  const table = TABLES[type];
  if (!table || !id) return json({ error: "bad_request" }, 400);

  if (action === "approve") {
    const sql = type === "story"
      ? `UPDATE stories SET status = 'approved', approved_at = ? WHERE id = ?`
      : `UPDATE ${table} SET status = 'approved', created_at = ? WHERE id = ?`;
    await database.prepare(sql).bind(Date.now(), id).run();
    if (type === "story") await countTrust(database, id, "approved").catch(() => {}); // 2026-11-14: trusted devices
    if (type === "submission") {
      // 2026-11-27: approved classified -> owner gets "your ad is online" (when the contact is an e-mail)
      const sub = await database.prepare(`SELECT type, payload FROM submissions WHERE id = ?`).bind(id).first().catch(() => null);
      if (sub && sub.type === "classified") { let p = {}; try { p = JSON.parse(sub.payload); } catch (e) { p = {}; } await mailClassifiedOwner(env, database, id, p, "online").catch(() => {}); }
    }
  } else if (action === "reject") {
    await database.prepare(`UPDATE ${table} SET status = 'rejected' WHERE id = ?`).bind(id).run();
    if (type === "story") await countTrust(database, id, "rejected").catch(() => {});
    if (type === "story") await telegramDeleteStory(env, database, id); // 2026-11-19: also out of the Telegram channel
    if (type === "story") await metaDeleteStory(env, database, id); // 2026-11-21: also the lasting Facebook post
  } else if (action === "extend" && type === "story") {
    await database.prepare(`UPDATE stories SET duration_hours = duration_hours + ? WHERE id = ?`).bind(Math.min(Number(body.hours) || 48, 720), id).run();
  } else if (action === "edit" && type === "story") {
    await database.prepare(`UPDATE stories SET headline = ?, subtext = ? WHERE id = ?`).bind(cleanText(body.headline, 300), cleanLongText(body.subtext, 10000), id).run();
    // 2026-11-23 (owner "UYGULA 10"): a news picture has the text inside -> drawn again with the new text,
    // Facebook/Telegram get the corrected story again (Instagram: the admin deletes the old one in the app)
    let redraw = await redrawEditedStory(env, database, id, new URL(request.url).origin, "story").catch((e) => ({ error: String((e && e.message) || e).slice(0, 120) }));
    // 2026-12-02 (owner "UYGULA"): every other picture story too (whoever uploaded it) – unless the admin said no (redraw: false)
    if (redraw && !redraw.redrawn && !redraw.error && body.redraw !== false)
      redraw = await redrawAnyStory(env, database, id, new URL(request.url).origin).catch((e) => ({ error: String((e && e.message) || e).slice(0, 120) }));
    if (redraw && (redraw.redrawn || redraw.error)) return json({ ok: true, redraw });
  } else if (action === "storyDeal" && type === "story") {
    // 2026-11-27 (owner): admin changes the offer of a story ("Güncel indirimler") or takes it out (remove -> "none")
    if (body.remove) {
      const row = await database.prepare(`SELECT cats FROM stories WHERE id = ?`).bind(id).first();
      const cats = String((row && row.cats) || "").split(",").filter((k) => k && k !== "angebote");
      await database.prepare(`UPDATE stories SET deal = 'none', cats = ? WHERE id = ?`).bind(cats.join(",") || "berlin", id).run();
    } else {
      const what = cleanText(body.what, 120), price = cleanText(body.price, 40), old = cleanText(body.old, 40);
      if (!what || !price) return json({ error: "missing_fields" }, 400);
      await database.prepare(`UPDATE stories SET deal = ? WHERE id = ?`).bind(JSON.stringify({ what, price, old }), id).run();
    }
  } else if (action === "storyImage" && type === "story") {
    // 2026-11-27 (owner): admin puts a new picture on a story (offer list) – always a new file name (/media is cached)
    if (!env.BUCKET) return json({ error: "r2_unbound" }, 503);
    const m = String(body.data || "").match(/^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/);
    if (!m) return json({ error: "bad_request" }, 400);
    const bin = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
    if (bin.length > 3 * 1024 * 1024) return json({ error: "file_too_large" }, 413);
    const ext = m[1] === "image/webp" ? "webp" : m[1] === "image/png" ? "png" : "jpg";
    const key = `stories/${id}-img-${Date.now().toString(36)}.${ext}`;
    await env.BUCKET.put(key, bin, { httpMetadata: { contentType: m[1] } });
    await database.prepare(`UPDATE stories SET media_key = ?, media_type = 'image' WHERE id = ?`).bind(key, id).run();
    return json({ ok: true, key });
  } else if (action === "storyMeta" && type === "story") {
    const kind = cleanText(body.kind, 30);
    const kiez = cleanText(body.kiez, 60);
    if (kind) await database.prepare(`UPDATE stories SET kind = ? WHERE id = ?`).bind(kind, id).run();
    if (kiez) await database.prepare(`UPDATE stories SET kiez = ? WHERE id = ?`).bind(kiez, id).run();
    if (body.link !== undefined) await database.prepare(`UPDATE stories SET link = ? WHERE id = ?`).bind(storyLink(body.link), id).run();
    // 2026-11-14 (owner): admin chooses the folders by hand ("a,b,c", main folder first; only known keys)
    if (body.cats !== undefined) {
      const list = String(body.cats || "").split(",").map((k) => k.trim()).filter((k) => CAT_KEYS.includes(k)).slice(0, 5);
      await database.prepare(`UPDATE stories SET cats = ? WHERE id = ?`).bind(list.join(","), id).run();
    }
    // Admin posts are not part of the weekly Kiez-Stars ranking
    if (body.byAdmin) await database.prepare(`UPDATE stories SET by_admin = 1 WHERE id = ?`).bind(id).run();
    const author = cleanText(body.author, 40);
    if (author) await database.prepare(`UPDATE stories SET author = ? WHERE id = ?`).bind(author, id).run();
  } else if (action === "reschedule" && type === "story") {
    // Story planner: new start / end (ms). Start in the past = now.
    const now = Date.now();
    const start = Math.max(Number(body.publishAt) || now, now);
    const end = Number(body.endAt) || 0;
    const hours = end > start ? Math.ceil((end - start) / 3600000) : Math.min(Math.max(Number(body.durationHours) || 24, 1), 720);
    await database.prepare(`UPDATE stories SET status = 'approved', approved_at = ?, duration_hours = ? WHERE id = ?`).bind(start, Math.min(hours, 720), id).run();
  } else if (action === "publishNow" && type === "story") {
    await database.prepare(`UPDATE stories SET status = 'approved', approved_at = ? WHERE id = ?`).bind(Date.now(), id).run();
  } else if (action === "delete") {
    if ((type === "story" || type === "post") && env.BUCKET) {
      const row = await database.prepare(`SELECT ${type === "story" ? "media_key, media_type, media_extra" : "media_key"} FROM ${table} WHERE id = ?`).bind(id).first();
      // 2026-11-13: admin stories can have several pictures/videos
      for (const m of type === "story" ? storyMediaList(row) : row?.media_key ? [{ key: row.media_key }] : []) await env.BUCKET.delete(m.key).catch(() => {});
    }
    if (type === "story") await telegramDeleteStory(env, database, id); // 2026-11-19: also out of the Telegram channel
    if (type === "story") await metaDeleteStory(env, database, id); // 2026-11-21: also the lasting Facebook post
    await database.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(id).run();
  } else {
    return json({ error: "bad_action" }, 400);
  }
  return json({ ok: true });
}

// Advertising requests: reply by mail, resend welcome, edit, delete (2026-11-12).
async function requestAction(database, env, request, body) {
  const id = cleanText(body.id, 40);
  const row = await database.prepare(`SELECT * FROM ad_requests WHERE id = ?`).bind(id).first();
  if (!row) return json({ error: "not_found" }, 404);
  const action = body.action;
  if (action === "requestTemplate") {
    const kind = REPLY_KINDS.includes(body.kind) ? body.kind : "free";
    return json({ ok: true, ...replyTemplate(row, kind, body.lang), kinds: REPLY_KINDS });
  }
  if (action === "requestReply") {
    if (!String(body.text || "").trim() || !String(body.subject || "").trim()) return json({ error: "empty" }, 400);
    const result = await sendReply(env, database, new URL(request.url).origin, row, body.subject, body.text);
    return json({ ok: result.ok, error: result.error }, result.ok ? 200 : 502);
  }
  if (action === "requestResend") {
    const result = await resendWelcome(env, database, row);
    return json({ ok: result.ok, error: result.error }, result.ok ? 200 : 502);
  }
  if (action === "requestEdit") {
    const f = body.fields || {};
    const email = cleanText(f.email ?? row.email, 120).toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "field", field: "email" }, 400);
    const company = cleanText(f.company ?? row.company, 120);
    if (company.length < 2) return json({ error: "field", field: "company" }, 400);
    const size = ["s", "m", "l", "banner", "gp"].includes(f.size) ? f.size : row.size;
    const lang = ["de", "tr", "en"].includes(f.lang) ? f.lang : row.lang || "de";
    await database
      .prepare(`UPDATE ad_requests SET company = ?, person = ?, email = ?, phone = ?, address = ?, size = ?, lang = ?, message = ?, note = ? WHERE id = ?`)
      .bind(
        company,
        cleanText(f.person ?? row.person, 80),
        email,
        cleanText(f.phone ?? row.phone, 40).replace(/[^\d+ ()/-]/g, ""),
        cleanText(f.address ?? row.address, 200),
        size,
        lang,
        String(f.message ?? row.message ?? "").replace(/[<>]/g, "").trim().slice(0, 1000),
        String(f.note ?? row.note ?? "").replace(/[<>]/g, "").trim().slice(0, 2000),
        id,
      )
      .run();
    return json({ ok: true });
  }
  // requestDelete: the request goes; linked ads only when withAds is set (otherwise they keep running, unlinked).
  if (body.withAds) await database.prepare(`DELETE FROM ads WHERE request_id = ?`).bind(id).run();
  else await database.prepare(`UPDATE ads SET request_id = '' WHERE request_id = ?`).bind(id).run();
  await database.prepare(`DELETE FROM ad_requests WHERE id = ?`).bind(id).run();
  return json({ ok: true });
}
