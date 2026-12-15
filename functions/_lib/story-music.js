// 2026-12-15 (owner "C (a)"): story music – stored as JSON { id, v } in stories.music, played by the viewer.
import list from "./music-list.json";

const IDS = new Set(list.items.map((m) => m.id));

/** Music of a story from the form fields music (id) and music_vol (0.1..1), or "" when none / unknown. */
export function storyMusicFrom(form) {
  const id = String(form.get("music") || "").trim();
  if (!id || !IDS.has(id)) return "";
  const v = Math.min(1, Math.max(0.1, Number(form.get("music_vol")) || 0.6));
  return JSON.stringify({ id, v: Math.round(v * 100) / 100 });
}

/** Saved value -> { id, v, url, title, artist, loop } for the clients, or null. */
export function storyMusicOut(value) {
  let m = null;
  try { m = JSON.parse(value || "null"); } catch (e) { return null; }
  const item = m && list.items.find((x) => x.id === m.id);
  return item ? { id: item.id, v: Number(m.v) || 0.6, url: item.url, title: item.title, artist: item.artist, loop: !!item.loop } : null;
}
