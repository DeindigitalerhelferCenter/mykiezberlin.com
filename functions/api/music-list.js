// GET /api/music-list – 2026-12-15 (owner "C (a)"): free music / nature sounds / effects a story can carry.
// Only CC0 / public domain files (Wikimedia Commons); the files are in public/assets/music/.
import list from "../_lib/music-list.json";

export async function onRequestGet() {
  return new Response(JSON.stringify(list), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
