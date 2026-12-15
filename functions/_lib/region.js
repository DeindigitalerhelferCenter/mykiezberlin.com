// 2026-12-15 (owner "UYGULA B"): stories that are not about Berlin get their real place instead of "Ganz Berlin":
// Türkiye, Deutschland, Europa or the city (Hamburg, İstanbul …). Berlin / a Berlin Kiez / a Berlin postal code in the
// text always wins (then nothing changes). Used by the KI fill (story-ai), the automatic news (news-auto) and admin
// stories sent with the default "Ganz Berlin" (stories POST).
import kiezData from "./kieze.json";

// Turkish capital letters first (İ -> i, I -> ı), then normal lower case
export function lowerTr(s) {
  return String(s || "").replace(/İ/g, "i").replace(/I/g, "ı").toLowerCase();
}

const KIEZ_WORDS = kiezData.kieze.map((k) => lowerTr(k.name)).filter((k) => k !== "berlin & umgebung");

// [label, words] – the first list that matches wins, so cities come before countries
const CITIES_DE = [
  ["Hamburg", ["hamburg"]], ["München", ["münchen", "munich", "münih"]], ["Köln", ["köln", "cologne", "kolonya"]],
  ["Frankfurt", ["frankfurt"]], ["Düsseldorf", ["düsseldorf"]], ["Stuttgart", ["stuttgart"]], ["Dortmund", ["dortmund"]],
  ["Essen", ["essen (ruhr)", "in essen"]], ["Bremen", ["bremen"]], ["Leipzig", ["leipzig"]], ["Dresden", ["dresden"]],
  ["Hannover", ["hannover"]], ["Nürnberg", ["nürnberg", "nuremberg"]], ["Duisburg", ["duisburg"]], ["Bochum", ["bochum"]],
  ["Wuppertal", ["wuppertal"]], ["Bielefeld", ["bielefeld"]], ["Bonn", ["bonn"]], ["Mannheim", ["mannheim"]],
  ["Karlsruhe", ["karlsruhe"]], ["Augsburg", ["augsburg"]], ["Wiesbaden", ["wiesbaden"]], ["Kiel", ["kiel"]],
  ["Magdeburg", ["magdeburg"]], ["Rostock", ["rostock"]], ["Erfurt", ["erfurt"]], ["Mainz", ["mainz"]],
];
const CITIES_TR = [
  ["İstanbul", ["istanbul"]], ["Ankara", ["ankara"]], ["İzmir", ["izmir"]], ["Antalya", ["antalya"]], ["Bursa", ["bursa"]],
  ["Adana", ["adana"]], ["Konya", ["konya"]], ["Gaziantep", ["gaziantep"]], ["Kayseri", ["kayseri"]], ["Mersin", ["mersin"]],
  ["Trabzon", ["trabzon"]], ["Samsun", ["samsun"]], ["Diyarbakır", ["diyarbakır", "diyarbakir"]], ["Eskişehir", ["eskişehir"]],
  ["Malatya", ["malatya"]], ["Erzurum", ["erzurum"]], ["Sivas", ["sivas"]], ["Denizli", ["denizli"]], ["Muğla", ["muğla", "bodrum", "marmaris", "fethiye"]],
];
const COUNTRIES = [
  ["Türkiye", ["türkiye", "türkei", "turkey", "nvi", "nüfus müdürlüğü", "e-devlet", "edevlet", "tbmm", "t.c.", "cumhurbaşkanlığı", "resmi gazete", "konsolosluk", "konsolosluğ", "konsolosluğu", "konsolosluğa", "yurt dışında yaşayan", "gurbetçi"]],
  ["Deutschland", ["deutschland", "almanya", "bundesweit", "bundesregierung", "bundestag", "bundesrat", "bundesagentur", "tagesschau", "ganz deutschland", "tüm almanya", "deutsche bahn"]],
  ["Europa", ["europa", "avrupa", "europäische union", "avrupa birliği", "eu-kommission", "europaparlament"]],
];

function hasWord(text, word) {
  const i = text.indexOf(word);
  if (i < 0) return false;
  // whole word: no letter right before or after
  const before = i > 0 ? text[i - 1] : " ", after = text[i + word.length] || " ";
  return !/\p{L}/u.test(before) && !/\p{L}/u.test(after) ? true : hasWord(text.slice(i + 1), word);
}

// true when the text is about Berlin (Berlin, a Kiez, a Berlin postal code)
export function isBerlinText(text) {
  const t = lowerTr(text);
  if (hasWord(t, "berlin") || hasWord(t, "berliner") || hasWord(t, "berlin'de") || /\b1[0-4]\d{3}\b/.test(t)) return true;
  return KIEZ_WORDS.some((k) => hasWord(t, k));
}

// Place for a story that is not about Berlin, else "" (caller keeps its Berlin value)
export function detectRegion(text) {
  const t = lowerTr(text);
  if (!t.trim() || isBerlinText(t)) return "";
  for (const list of [CITIES_DE, CITIES_TR, COUNTRIES]) {
    for (const [label, words] of list) if (words.some((w) => hasWord(t, w))) return label;
  }
  return "";
}

// Place name the picture KI read (e.g. "Leverkusen") – only a short plain name, no street/number, not Berlin
export function placeAsRegion(place) {
  const p = String(place || "").trim();
  if (!p || p.length > 30 || /\d/.test(p) || p.split(/\s+/).length > 2) return "";
  const l = lowerTr(p);
  if (isBerlinText(l) || /stra(ß|ss)e|str\.|platz|allee|damm|weg|ufer|caddesi|sokak|mahalle|gmbh|kiez/.test(l)) return "";
  return p.charAt(0).toLocaleUpperCase("tr") + p.slice(1);
}

// Admin story with the default "Ganz Berlin": the real place when the text is clearly about somewhere else
export function autoRegion(isAdminStory, kiez, headline, subtext) {
  if (!isAdminStory || kiez !== "Ganz Berlin") return kiez;
  return detectRegion(`${headline || ""}\n${subtext || ""}`) || kiez;
}
