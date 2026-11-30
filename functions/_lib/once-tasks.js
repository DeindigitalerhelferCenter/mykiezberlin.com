// 2026-11-30 (owner: "bunu hakikaten kendin yap"): one-time server tasks that need env (e-mail).
// Each task claims its id in the seeds table FIRST (INSERT OR IGNORE, only the request that inserted it runs),
// so it never runs twice – also not when several requests come at the same time.
import { sendMail, lastError } from "./mail.js";
import { sendWelcomePackage, welcomePackage } from "./sponsor-welcome-send.js";
import { farewellText } from "./sponsor-farewell.js";
import { metaReady, metaEnv } from "./meta-social.js";
const GRAPH = "https://graph.facebook.com/v21.0";

async function claim(database, id) {
  const r = await database.prepare(`INSERT OR IGNORE INTO seeds (id, created_at) VALUES (?, ?)`).bind(id, Date.now()).run();
  return !!(r && r.meta && r.meta.changes === 1);
}

// Test of the Allianz welcome package: the 3 mails ONLY to the owner's test address, subject "[TEST] …".
// Sponsor addresses, mail settings and welcome_log stay unchanged. Result is noted in the seeds table.
async function allianzWelcomeTest(env, database) {
  const id = "task:2026-11-30-allianz-welcome-test";
  if (await database.prepare(`SELECT id FROM seeds WHERE id = ?`).bind(id).first()) return;
  if (!(await claim(database, id))) return;
  const ad = await database.prepare(`SELECT * FROM ads WHERE id = 'allianz-efeoglu'`).first();
  if (!ad) return;
  const to = "mykiezberlin@gmail.com";
  const pkg = await welcomePackage(env, database, ad, { email: to });
  let ok = 0;
  for (const [s, t] of [[pkg.subject1, pkg.text1], [pkg.subject2, pkg.text2], [pkg.subject3, pkg.text3]]) {
    if (ok) await new Promise((r) => setTimeout(r, 1200));
    if (await sendMail(env, { to, subject: "[TEST] " + s, text: t })) ok++;
  }
  await database.prepare(`INSERT OR IGNORE INTO seeds (id, created_at) VALUES (?, ?)`)
    .bind(`${id}:result:${ok}/3${ok < 3 ? ":" + String(lastError || "").slice(0, 80) : ""}`, Date.now()).run().catch(() => {});
}

// 2026-11-30 (owner "TAMAM … Ceyhun ile İrem'e yolla, aynı anda JETGAS yolla"): the REAL welcome package (3 mails)
// to the sponsors' saved addresses (Allianz: E-Mail 1 + E-Mail 2, both). No force: an address that already got the
// package is skipped by sendWelcomePackage. Result goes into welcome_log (admin shows it) + a seeds note.
async function realWelcome(env, database, adId) {
  const id = `task:2026-11-30-welcome-real:${adId}`;
  if (await database.prepare(`SELECT id FROM seeds WHERE id = ?`).bind(id).first()) return;
  if (!(await claim(database, id))) return;
  const ad = await database.prepare(`SELECT * FROM ads WHERE id = ?`).bind(adId).first();
  if (!ad) return;
  const r = await sendWelcomePackage(env, database, ad, {});
  const note = r.error ? `err:${r.error}:${(r.already || []).join(",")}` : `ok:${r.count}:${r.email}`;
  await database.prepare(`INSERT OR IGNORE INTO seeds (id, created_at) VALUES (?, ?)`).bind(`${id}:result:${note}`.slice(0, 200), Date.now()).run().catch(() => {});
}

// 2026-11-30 (owner "UYGULA 1-2"): Aesthetic Laser Lyas stops. (1) analysis mail: everything the system has about
// the sponsor (nothing is deleted); (2) TEST of the farewell text to the owner + a WhatsApp link to the owner's number.
const OWNER_MAIL = "mykiezberlin@gmail.com";
const OWNER_WA = "4917640556109";
async function all(database, sql, ...b) {
  try { const r = await database.prepare(sql).bind(...b).all(); return r.results || []; } catch (e) { return [{ error: String(e.message || e).slice(0, 120) }]; }
}
async function lyasReport(env, database) {
  const id = "task:2026-11-30-lyas-report";
  if (await database.prepare(`SELECT id FROM seeds WHERE id = ?`).bind(id).first()) return;
  if (!(await claim(database, id))) return;
  const adId = "laser-lyas";
  const ad = await database.prepare(`SELECT * FROM ads WHERE id = ?`).bind(adId).first().catch(() => null);
  let x = {};
  try { x = JSON.parse((ad && ad.extra) || "{}") || {}; } catch (e) { x = {}; }
  const media = await all(database, `SELECT id, media_key, media_type, status, created_at FROM sponsor_media WHERE ad_id = ? ORDER BY created_at`, adId);
  const keys = media.map((m) => "sm-" + m.id);
  const like = "%lyas%";
  const stories = await all(database, `SELECT id, headline, author, status, media_key, created_at FROM stories WHERE lower(headline) LIKE ? OR lower(subtext) LIKE ? OR lower(author) LIKE ? OR lower(COALESCE(link,'')) LIKE ? OR lower(media_key) LIKE ?`, like, like, like, like, like);
  const ids = [...keys, ...stories.map((s) => s.id)];
  const q = ids.length ? ids.map(() => "?").join(",") : "''";
  const meta = ids.length ? await all(database, `SELECT story_id, sent_at, fb_post, fb_story, ig_post, ig_story, log FROM meta_sent WHERE story_id IN (${q})`, ...ids) : [];
  const items = ids.length ? await all(database, `SELECT channel, story_id, at, slot FROM social_items WHERE story_id IN (${q})`, ...ids) : [];
  const tg = ids.length ? await all(database, `SELECT story_id, sent_at, ok FROM telegram_sent WHERE story_id IN (${q})`, ...ids) : [];
  const jobs = await all(database, `SELECT id, slot, title, status, created, result FROM social_jobs WHERE lower(COALESCE(title,'')) LIKE ? OR lower(COALESCE(text,'')) LIKE ? OR lower(COALESCE(media,'')) LIKE ? OR lower(COALESCE(ids,'')) LIKE ?`, like, like, like, like);
  const tokens = await all(database, `SELECT COUNT(*) AS n, SUM(CASE WHEN expires_at > ? THEN 1 ELSE 0 END) AS active FROM sponsor_tokens WHERE ad_id = ?`, Date.now(), adId);
  const ledger = await all(database, `SELECT COUNT(*) AS n FROM ledger WHERE ad_id = ?`, adId);
  const reqs = await all(database, `SELECT id, status, created_at FROM ad_requests WHERE lower(COALESCE(company,'')) LIKE ? OR lower(COALESCE(email,'')) LIKE ?`, like, like);
  const d = (t) => (t ? new Date(Number(t)).toISOString().slice(0, 16).replace("T", " ") : "-");
  const L = [];
  L.push("ANALYSE · ANALİZ – Aesthetic Laser Lyas (laser-lyas) – nichts gelöscht · hiçbir şey silinmedi", "");
  L.push(ad ? `Sponsor: ${ad.name} · Paket ${ad.plan} · aktiv=${ad.active} · Start ${d(ad.start_at)} · Ende ${d(ad.end_at)}` : "Sponsor-Eintrag: NICHT gefunden · bulunamadı");
  L.push(`Kontakt: WhatsApp ${ad ? ad.link_wa : "-"} · Tel ${ad ? ad.link_tel : "-"} · Web ${ad ? ad.link_web : "-"} · Instagram ${ad ? ad.link_ig : "-"}`);
  L.push(`E-Mail: email=${x.email || "-"} · panel_email=${x.panel_email || "-"} · email2=${x.email2 || "-"} · Adresse ${x.address || "-"}`);
  L.push(`Willkommen-Log: ${JSON.stringify(x.welcome_log || [])}`, "");
  L.push(`Sponsor-Medien (${media.length}):`, ...media.map((m) => `  ${m.id} · ${m.media_type} · ${m.status} · ${m.media_key} · ${d(m.created_at)}`), "");
  L.push(`Stories (${stories.length}):`, ...stories.map((s) => `  ${s.id} · ${s.status} · ${String(s.headline || "").slice(0, 60)} · ${s.media_key || ""} · ${d(s.created_at)}`), "");
  L.push(`Facebook/Instagram (meta_sent, ${meta.length}):`, ...meta.map((m) => `  ${m.story_id} · ${d(m.sent_at)} · FB-Post ${m.fb_post || "-"} · FB-Story ${m.fb_story || "-"} · IG-Post ${m.ig_post || "-"} · IG-Story ${m.ig_story || "-"} ${m.log ? "· " + String(m.log).slice(0, 60) : ""}`), "");
  L.push(`Social-Planer Einträge (${items.length}):`, ...items.map((i) => `  ${i.channel} · ${i.story_id} · ${d(i.at)} · ${i.slot || ""}`), "");
  L.push(`Social-Planer Jobs (${jobs.length}):`, ...jobs.map((j) => `  ${j.id} · ${j.slot || ""} · ${String(j.title || "").slice(0, 50)} · ${j.status || ""} · ${d(j.created)} · ${String(j.result || "").slice(0, 80)}`), "");
  L.push(`Telegram-Kanal (${tg.length}) – Nachrichten-Nr. nicht gespeichert, Bot kann sie nicht löschen · mesaj no kayıtlı değil:`, ...tg.map((t) => `  ${t.story_id} · ${d(t.sent_at)} · ok=${t.ok}`), "");
  L.push(`Panel-Links: ${JSON.stringify(tokens[0] || {})}`);
  L.push(`Buchhaltung (ledger) Zeilen: ${JSON.stringify(ledger[0] || {})} – bleiben gesetzlich gespeichert · yasal olarak saklanır`);
  L.push(`Werbe-Anfragen: ${JSON.stringify(reqs)}`, "");
  L.push("Statische Dateien im Code (werden beim Löschen entfernt): assets/sponsors/laser-lyas*.webp, assets/sponsors/gallery/laser-lyas-* (11 Bilder + 3 Videos), assets/kiez-tipp/kiez-tipp-laser-lyas.jpg");
  L.push("Desktop (von Hand geteilt?): MyKiez-Sponsor-Karten/laser-lyas (2 Karten + Texte) – TikTok/WhatsApp-Status/Kanal bitte selbst prüfen · elle kontrol et");
  await sendMail(env, { to: OWNER_MAIL, subject: "[ANALYSE] Aesthetic Laser Lyas – alles, was das System hat", text: L.join("\n") });
}
async function lyasFarewellTest(env, database) {
  const id = "task:2026-11-30-lyas-farewell-test";
  if (await database.prepare(`SELECT id FROM seeds WHERE id = ?`).bind(id).first()) return;
  if (!(await claim(database, id))) return;
  const ad = (await database.prepare(`SELECT * FROM ads WHERE id = 'laser-lyas'`).first().catch(() => null)) || { name: "Aesthetic Laser Lyas" };
  const f = farewellText(ad);
  const wa = `https://wa.me/${OWNER_WA}?text=${encodeURIComponent("[TEST]\n" + f.text)}`;
  const head = `TEST – so geht die Nachricht per WhatsApp an +49 176 43459085 (nur WhatsApp, keine E-Mail an den Sponsor).\nBu mesaj sadece WhatsApp ile +49 176 43459085 numarasına gidecek.\n\n💬 WhatsApp-Test an deine Nummer · kendi numarana WhatsApp testi:\n${wa}\n\n==============================\n\n`;
  await sendMail(env, { to: OWNER_MAIL, subject: "[TEST] " + f.subject, text: head + f.text });
}

// 2026-11-30 (owner "GÖNDER VE SİL"): Aesthetic Laser Lyas – remove everything (site, app, server, Facebook),
// cancel panel links, then mail a deletion report to the owner. Accounting lines (ledger) stay (law).
async function lyasDelete(env, database) {
  const id = "task:2026-11-30-lyas-delete";
  if (await database.prepare(`SELECT id FROM seeds WHERE id = ?`).bind(id).first()) return;
  if (!(await claim(database, id))) return;
  const adId = "laser-lyas", like = "%lyas%", R = [];
  const run = async (label, sql, ...b) => { try { const r = await database.prepare(sql).bind(...b).run(); R.push(`✓ ${label}: ${(r.meta && r.meta.changes) || 0}`); } catch (e) { R.push(`✗ ${label}: ${String(e.message || e).slice(0, 100)}`); } };
  const media = await all(database, `SELECT id, media_key FROM sponsor_media WHERE ad_id = ?`, adId);
  const stories = await all(database, `SELECT id, media_key, media_extra FROM stories WHERE lower(headline) LIKE ? OR lower(subtext) LIKE ? OR lower(author) LIKE ? OR lower(COALESCE(link,'')) LIKE ? OR lower(media_key) LIKE ?`, like, like, like, like, like);
  const ids = [...media.filter((m) => m.id).map((m) => "sm-" + m.id), ...stories.filter((s) => s.id).map((s) => s.id)];
  // 1. Facebook: delete lasting posts + stories that are still there
  const q = ids.length ? ids.map(() => "?").join(",") : "''";
  const meta = ids.length ? await all(database, `SELECT story_id, fb_post, fb_story, ig_post, ig_story FROM meta_sent WHERE story_id IN (${q})`, ...ids) : [];
  const igLeft = [];
  let menv = null;
  try { menv = metaReady(env) ? await metaEnv(env, database) : null; } catch (e) { menv = null; }
  for (const m of meta) {
    for (const k of ["fb_post", "fb_story"]) {
      if (!m[k]) continue;
      if (!menv) { R.push(`✗ Facebook ${k} ${m[k]}: Meta-Token fehlt · yok`); continue; }
      try {
        const res = await fetch(`${GRAPH}/${m[k]}?access_token=${encodeURIComponent(menv.META_PAGE_TOKEN)}`, { method: "DELETE" });
        R.push(`${res.ok ? "✓" : "✗"} Facebook ${k} ${m[k]} gelöscht · silindi: ${res.ok ? "ja" : "nein " + res.status + " " + (await res.text().catch(() => "")).slice(0, 80)}`);
      } catch (e) { R.push(`✗ Facebook ${k} ${m[k]}: ${String(e.message || e).slice(0, 80)}`); }
    }
    if (m.ig_post) igLeft.push(`Instagram-Beitrag/Reel ID ${m.ig_post}`);
    if (m.ig_story) igLeft.push(`Instagram-Story ID ${m.ig_story} (nach 24 h von selbst weg · 24 saatte kendiliğinden kalkar)`);
  }
  // 2. files in R2 (sponsor folder + stories)
  let r2 = 0;
  if (env.BUCKET) {
    const keys = [];
    for (const m of media) if (m.media_key && !/^(https?:|\/)/.test(m.media_key)) keys.push(m.media_key);
    for (const s of stories) {
      if (s.media_key && !/^(https?:|\/)/.test(s.media_key)) keys.push(s.media_key);
      try { for (const x of JSON.parse(s.media_extra || "[]") || []) if (x && x.key && !/^(https?:|\/)/.test(x.key)) keys.push(x.key); } catch (e) { /* none */ }
    }
    for (const k of keys) { try { await env.BUCKET.delete(k); r2++; } catch (e) { R.push(`✗ R2 ${k}`); } }
  }
  R.push(`✓ Dateien im Speicher (R2) gelöscht · silinen dosya: ${r2}`);
  // 3. database rows
  await run("Sponsor-Medien · sponsor medyası", `DELETE FROM sponsor_media WHERE ad_id = ?`, adId);
  if (stories.length) await run("Stories", `DELETE FROM stories WHERE id IN (${stories.map(() => "?").join(",")})`, ...stories.map((s) => s.id));
  await run("Panel-Links (Sponsor-Link) · panel linkleri", `DELETE FROM sponsor_tokens WHERE ad_id = ?`, adId);
  await run("geplante Social-Posts gestoppt · planlanan paylaşımlar durduruldu", `UPDATE social_jobs SET status = 'cancelled' WHERE status NOT IN ('done','cancelled') AND (lower(COALESCE(title,'')) LIKE ? OR lower(COALESCE(text,'')) LIKE ? OR lower(COALESCE(media,'')) LIKE ? OR lower(COALESCE(ids,'')) LIKE ?)`, like, like, like, like);
  await run("Werbe-Anfragen (Kontaktdaten) · reklam talepleri", `DELETE FROM ad_requests WHERE lower(COALESCE(company,'')) LIKE ?`, like);
  await run("Sponsor-Eintrag inkl. Adresse/Telefon · sponsor kaydı (adres/telefon dahil)", `DELETE FROM ads WHERE id = ?`, adId);
  const left = await all(database, `SELECT COUNT(*) AS n FROM ads WHERE id = ?`, adId);
  const ledger = await all(database, `SELECT COUNT(*) AS n FROM ledger WHERE ad_id = ?`, adId);
  const L = ["LÖSCHBERICHT · SİLME RAPORU – Aesthetic Laser Lyas", new Date().toISOString(), "", ...R, "",
    `Kontrolle · kontrol: Sponsor-Eintrag noch da? · kayıt hâlâ var mı? ${JSON.stringify(left[0] || {})}`, "",
    "Statische Bilder/Videos im Code (Cover, Logo, 11 Bilder, 3 Videos, Kiez-Tipp-Karte) werden mit demselben Update entfernt · aynı güncellemeyle silindi.", "",
    "BITTE SELBST LÖSCHEN · LÜTFEN ELLE SİL:",
    ...(igLeft.length ? igLeft.map((x) => "• " + x + " – Instagram-App: Beitrag öffnen → ⋯ → Löschen") : ["• Instagram: keine Einträge im System · sistemde kayıt yok – trotzdem Profil kurz prüfen · yine de profile bak"]),
    "• Telegram-Kanal: Nachrichten mit Lyas von Hand löschen (Bot kann alte Nachrichten nicht löschen) · elle sil",
    "• TikTok, WhatsApp-Kanal/Status und von Hand geteilte Karten (Desktop/MyKiez-Sponsor-Karten/laser-lyas) · elle sil", "",
    `Buchhaltung (ledger) bleibt gesetzlich gespeichert · yasal olarak kalır: ${JSON.stringify(ledger[0] || {})}`];
  await sendMail(env, { to: OWNER_MAIL, subject: "[GELÖSCHT · SİLİNDİ] Aesthetic Laser Lyas – Löschbericht", text: L.join("\n") });
}

// 2026-11-30 (owner "ONAYLIYORUM EVET"): the REAL farewell for Lyas – only WhatsApp +49 176 43459085 (no e-mail).
// WhatsApp cannot be sent by the server: the owner gets a ready wa.me link by mail and presses "send" himself.
async function lyasFarewellWa(env, database) {
  const id = "task:2026-11-30-lyas-farewell-wa";
  if (await database.prepare(`SELECT id FROM seeds WHERE id = ?`).bind(id).first()) return;
  if (!(await claim(database, id))) return;
  const f = farewellText({ name: "Aesthetic Laser Lyas" });
  const wa = `https://wa.me/4917643459085?text=${encodeURIComponent(f.text)}`;
  const body = `👉 Hier tippen – WhatsApp öffnet die Nachricht an Aesthetic Laser Lyas (+49 176 43459085), dann "Senden" drücken:
👉 Buraya dokun – WhatsApp mesajı Aesthetic Laser Lyas'a (+49 176 43459085) hazır açar, sonra "Gönder"e bas:

${wa}

==============================
Text · Metin:

${f.text}`;
  await sendMail(env, { to: OWNER_MAIL, subject: "💬 JETZT SENDEN · ŞİMDİ GÖNDER – WhatsApp an Aesthetic Laser Lyas", text: body });
}

export async function runOnceTasks(env, database) {
  await lyasFarewellWa(env, database).catch(() => {});
  await lyasDelete(env, database).catch(() => {});
  await lyasReport(env, database).catch(() => {});
  await lyasFarewellTest(env, database).catch(() => {});
  await allianzWelcomeTest(env, database).catch(() => {});
  await realWelcome(env, database, "allianz-efeoglu").catch(() => {});
  await realWelcome(env, database, "jetgas").catch(() => {});
}
