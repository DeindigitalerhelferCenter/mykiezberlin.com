// 2026-11-30 (owner: "bunu hakikaten kendin yap"): one-time server tasks that need env (e-mail).
// Each task claims its id in the seeds table FIRST (INSERT OR IGNORE, only the request that inserted it runs),
// so it never runs twice – also not when several requests come at the same time.
import { sendMail, lastError } from "./mail.js";
import { welcomePackage } from "./sponsor-welcome-send.js";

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

export async function runOnceTasks(env, database) {
  await allianzWelcomeTest(env, database).catch(() => {});
}
