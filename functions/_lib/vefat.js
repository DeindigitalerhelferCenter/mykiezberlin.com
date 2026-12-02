// 2026-12-02 (owner "UYGULA" step 4): death notices ("Vefat ilanları").
// Anyone may send one (İslam page form); the ADMIN approves it. On approval the admin page draws the black-framed card in the
// browser (no CPU on the server) and uploads it. Approved notices: İslam page 7 days, story (home page story bar, folder islam) 3 days.
// Under every notice the page shows the same condolence text automatically (TAZIYE).
export const TAZIYE = {
  tr: "Başımız sağ olsun.",
  ar: "إِنَّا لِلّٰهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ",
  okunus: "İnnâ lillâhi ve innâ ileyhi râciûn (Bakara 156)",
  dua: "Allah rahmet eylesin, mekânı cennet olsun. My Kiez Berlin olarak ailesine ve yakınlarına başsağlığı dileriz.",
};
export const PAGE_DAYS = 7, STORY_DAYS = 3;

let ready = false;
export async function vefatTable(database) {
  if (ready) return;
  await database.prepare(`CREATE TABLE IF NOT EXISTS vefat (
    id TEXT PRIMARY KEY, name TEXT, age TEXT, died_on TEXT, cenaze TEXT, defin TEXT, note TEXT, photo_key TEXT, card_key TEXT,
    sender TEXT, contact TEXT, ip TEXT, status TEXT, created_at INTEGER, approved_at INTEGER)`).run();
  // 2026-12-02 (owner "UYGULA" 5): the sender chooses 3 or 7 days (İslam page AND story); old rows without value: page 7, story 3
  await database.prepare(`ALTER TABLE vefat ADD COLUMN days INTEGER`).run().catch(() => {});
  ready = true;
}

/** public fields only (no contact / ip) */
export function publicVefat(r) {
  return { id: r.id, name: r.name, age: r.age || "", died_on: r.died_on || "", cenaze: r.cenaze || "", defin: r.defin || "", note: r.note || "",
    photo: r.photo_key ? "/media/" + r.photo_key : "", card: r.card_key ? "/media/" + r.card_key : "", approved_at: r.approved_at, days: r.days || PAGE_DAYS };
}

/** approved notices still shown: each row its own chosen days (3 or 7); rows without a choice use `days` */
export async function approvedVefat(database, now, days) {
  await vefatTable(database);
  const { results } = await database.prepare(`SELECT * FROM vefat WHERE status = 'approved' AND approved_at > ? - COALESCE(days, ?) * 86400000 ORDER BY approved_at DESC LIMIT 30`)
    .bind(now, days).all();
  return results || [];
}
export const cleanDays = (v) => (String(v) === "3" ? 3 : 7);

/** stories for /api/stories: approved in the last 3 days and with a drawn card */
export async function vefatStories(database, now) {
  const rows = (await approvedVefat(database, now, STORY_DAYS)).filter((r) => r.card_key);
  return rows.map((r) => ({
    id: "vefat_" + r.id, headline: "Vefat: " + r.name, subtext: TAZIYE.tr + " " + TAZIYE.okunus.replace(/ \(.*\)$/, "") + " · Allah rahmet eylesin.",
    kiez: "Vefat ilanı", kind: "info", author: "My Kiez Berlin", media_key: r.card_key, media_type: "image", duration_hours: (r.days || STORY_DAYS) * 24,
    approved_at: r.approved_at, link: "https://mykiezberlin.com/islam/#vefat", media: [{ key: r.card_key, type: "image", caption: "", overlay: null }], deal: null, cats: ["islam"],
  }));
}
