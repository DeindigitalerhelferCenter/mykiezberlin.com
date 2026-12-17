// 2026-11-30 (owner "UYGULA B"): "Günün Esması" – one of the 100 cards (Allah + 99 names) every day 07:00 Berlin,
// visible 24 hours, starts 01.12.2026 with 001 Allah, after 100 days starts again with 001. Pictures: /assets/esma/esma-NNN.webp
// Used by public/topic-stories.js (web) and functions/api/topic-stories.js (app). KEEP ONE COPY: change only this file.
(function (root) {
  var NAMES = ["Allah", "Er-Rahman", "Er-Rahim", "El-Melik", "El-Kuddüs", "Es-Selam", "El-Mü'min", "El-Müheymin", "El-Aziz", "El-Cebbar", "El-Mütekebbir", "El-Halik", "El-Bari", "El-Musavvir", "El-Gaffar", "El-Kahhar", "El-Vehhab", "Er-Rezzak", "El-Fettah", "El-Alim", "El-Kabıd", "El-Basit", "El-Hafid", "Er-Rafi", "El-Muizz", "El-Müzill", "Es-Semi", "El-Basir", "El-Hakem", "El-Adl", "El-Latif", "El-Habir", "El-Halim", "El-Azim", "El-Gafur", "Eş-Şekur", "El-Aliyy", "El-Kebir", "El-Hafiz", "El-Mukit", "El-Hasib", "El-Celil", "El-Kerim", "Er-Rakib", "El-Mucib", "El-Vasi", "El-Hakim", "El-Vedud", "El-Mecid", "El-Bais", "Eş-Şehid", "El-Hakk", "El-Vekîl", "El-Kaviyy", "El-Metîn", "El-Veliyy", "El-Hamîd", "El-Muhsî", "El-Mübdi", "El-Mu'îd", "El-Muhyi", "El-Mümit", "El-Hayy", "El-Kayyum", "El-Vacid", "El-Macid", "El-Vahid", "El-Ehad", "Es-Samed", "El-Kadir", "El-Muktedir", "El-Mukaddim", "El-Muahhir", "El-Evvel", "El-Ahir", "Ez-Zahir", "El-Batın", "El-Vali", "El-Müteali", "El-Berr", "Et-Tevvab", "El-Müntakim", "El-Afuvv", "Er-Rauf", "Malikül-Mülk", "Zülcelali Vel-İkram", "El-Muksit", "El-Cami", "El-Ganiyy", "El-Muğni", "El-Mani", "Ed-Darr", "En-Nafi", "En-Nur", "El-Hadi", "El-Bedi", "El-Baki", "El-Varis", "Er-Reşid", "Es-Sabur"];
  var START = Date.UTC(2026, 11, 1); // 01.12.2026 = card 001
  var HOUR = 7;                      // new card at 07:00 Berlin time
  // 2026-12-17 (owner "UYGULA"): card numbers that have a voiced video (TR then DE, zooming card) in /assets/esma/video/esma-NNN.mp4 – the story shows the video instead of the picture
  var VIDEOS = {}; // 2026-12-17: 17 removed – first video was silent (owner: delete silent everywhere), back after owner OK

  // Berlin wall-clock parts of a moment (summer/winter time handled by Intl)
  function berlinParts(ms) {
    var p = {};
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date(ms)).forEach(function (x) { p[x.type] = Number(x.value); });
    return p;
  }

  /** Card of the moment, or null before 01.12.2026 07:00. {n, name, day, img, endsInMs} */
  function esmaToday(now) {
    var p = berlinParts(now);
    var day = Date.UTC(p.year, p.month - 1, p.day) - (p.hour < HOUR ? 86400000 : 0);
    var k = Math.round((day - START) / 86400000);
    // 2026-11-30 (owner): ONE-TIME preview – today 30.11.2026 from now until 01.12. 07:00 already card 001 Allah
    // (k = -1 only on 30.11.2026 after 07:00). From 01.12. 07:00 on the normal order 001, 002 … stays the same.
    if (k === -1) k = 0;
    if (k < 0) return null;
    var n = (k % 100) + 1;
    var nn = ("00" + n).slice(-3);
    var minsLeft = (p.hour < HOUR ? HOUR - p.hour : 24 + HOUR - p.hour) * 60 - p.minute; // until the next 07:00
    return { n: n, nn: nn, name: NAMES[n - 1], day: new Date(day).toISOString().slice(0, 10), img: "assets/esma/esma-" + nn + ".webp", endsInMs: minsLeft * 60000 };
  }

  function esmaStory(now, site) {
    var e = esmaToday(now);
    if (!e) return null;
    return {
      id: "esma_" + e.day,
      author: "My Kiez Berlin",
      kiez: "Günün Esması", // 2026-11-30 (owner): label under the circle (web + app)
      kind: "info",
      headline: "Günün Esması " + e.n + "/100: " + e.name,
      subtext: "99 Esmaül Hüsna – Die 99 schönsten Namen Allahs",
      image: (site || "") + e.img,
      video: VIDEOS[e.n] ? (site || "") + "assets/esma/video/esma-" + e.nn + ".mp4" : "", // 2026-12-17
      link: "https://mykiezberlin.com/islam/#esma", // 2026-12-02 (owner "UYGULA" 2): button in the story opens the İslam page
      cats: ["islam"], // 2026-12-02 (owner "UYGULA"): own folder "🕌 İslam" (was "berlin")
      esma: e.n,
      endsInMs: e.endsInMs,
    };
  }

  var api = { NAMES: NAMES, esmaToday: esmaToday, esmaStory: esmaStory };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.mkEsma = api;
})(typeof window !== "undefined" ? window : globalThis);
