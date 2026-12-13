// 2026-12-13 (owner "UYGULA" 3): Kur'an'daki Peygamberler – video per language from R2, share texts (same texts as the social media posts)
(function () {
  var R2 = "https://pub-2416186352064f76ad404097041588ba.r2.dev/islam/peygamberler/KURAN-PEYGAMBERLER-";
  var PAGE = "https://mykiezberlin.com/islam/peygamberler/";
  var SITE = "https://kurandaki-peygamberler.pages.dev";
  var T = {
    tr: { t: "Kur'an'da Geçen Peygamberler ve Şahıslar", s: "25 peygamber • 9 şahıs • 350'den fazla resim · Ücretsiz • Reklamsız • Üyeliksiz",
      go: "📖 Siteyi aç", wa: "WhatsApp'ta paylaş", sh: "🔗 Paylaş / Linki kopyala", dl: "⬇ Videoyu aç / indir", back: "← İslam", ok: "Link kopyalandı ✓",
      p: ["Âdem'den Muhammed (s.a.v.)'e her peygamberin ayrı, detaylı hayat hikâyesi", "Ayet kaynaklı anlatım; kesin bilgi ve rivayet ayrı gösterilir", "Harita, zaman çizelgesi ve quiz", "Sesli dinleme ve 4 dilde okuma"],
      share: "📖 Kur'an'da Geçen Peygamberler ve Şahıslar\n25 peygamber • 9 şahıs • 350'den fazla resim\nÜcretsiz • Reklamsız • Üyeliksiz\n\n🎬 Tanıtım videosu: " },
    de: { t: "Die Propheten und Personen im Koran", s: "25 Propheten • 9 Personen • über 350 Bilder · Kostenlos • Ohne Werbung • Ohne Anmeldung",
      go: "📖 Seite öffnen", wa: "Auf WhatsApp teilen", sh: "🔗 Teilen / Link kopieren", dl: "⬇ Video öffnen / laden", back: "← Islam", ok: "Link kopiert ✓",
      p: ["Von Adam bis Muhammad (Friede sei mit ihm): ein ausführliches Leben je Prophet", "Mit Koranversen als Quelle; Sicheres und Überliefertes getrennt", "Karte, Zeitleiste und Quiz", "Vorlesen und Lesen in 4 Sprachen"],
      share: "📖 Die Propheten und Personen im Koran\n25 Propheten • 9 Personen • über 350 Bilder\nKostenlos • Ohne Werbung • Ohne Anmeldung\n\n🎬 Video: " },
    fr: { t: "Les prophètes et les personnages du Coran", s: "25 prophètes • 9 personnages • plus de 350 illustrations · Gratuit • Sans publicité • Sans inscription",
      go: "📖 Ouvrir le site", wa: "Partager sur WhatsApp", sh: "🔗 Partager / Copier le lien", dl: "⬇ Ouvrir / télécharger la vidéo", back: "← Islam", ok: "Lien copié ✓",
      p: ["D'Adam à Muhammad (paix et bénédictions sur lui) : la vie détaillée de chaque prophète", "Basé sur les versets ; le certain et le rapporté sont distingués", "Carte, frise chronologique et quiz", "Lecture audio et 4 langues"],
      share: "📖 Les prophètes et les personnages du Coran\n25 prophètes • 9 personnages • plus de 350 illustrations\nGratuit • Sans publicité • Sans inscription\n\n🎬 Vidéo : " },
    en: { t: "The Prophets and People of the Quran", s: "25 prophets • 9 people • over 350 pictures · Free • No ads • No registration",
      go: "📖 Open the site", wa: "Share on WhatsApp", sh: "🔗 Share / Copy link", dl: "⬇ Open / download video", back: "← Islam", ok: "Link copied ✓",
      p: ["From Adam to Muhammad (peace be upon him): a detailed life story for each prophet", "Based on Quran verses; certain facts and reports kept apart", "Map, timeline and quiz", "Read aloud and in 4 languages"],
      share: "📖 The Prophets and People of the Quran\n25 prophets • 9 people • over 350 pictures\nFree • No ads • No registration\n\n🎬 Video: " }
  };
  function $(id) { return document.getElementById(id); }
  var q = new URLSearchParams(location.search).get("lang"), saved = null;
  try { saved = localStorage.getItem("mk_pey_lang"); } catch (e) {}
  var nav = (navigator.language || "tr").slice(0, 2);
  var L = T[q] ? q : T[saved] ? saved : T[nav] && nav !== "en" ? nav : "tr";
  function link() { return PAGE + (L === "tr" ? "" : "?lang=" + L); }
  function text() { return T[L].share + link() + "\n📱 " + SITE; }
  function set(l) {
    L = l; var x = T[l]; document.documentElement.lang = l;
    try { localStorage.setItem("mk_pey_lang", l); } catch (e) {}
    $("t").textContent = x.t; $("s").textContent = x.s; $("go").textContent = x.go; $("wa").textContent = "🟢 " + x.wa;
    $("sh").textContent = x.sh; $("dl").textContent = x.dl; $("back").textContent = x.back;
    $("p").innerHTML = x.p.map(function (s) { var li = document.createElement("li"); li.textContent = s; return li.outerHTML; }).join("");
    var v = $("v"), src = R2 + l.toUpperCase() + ".mp4";
    if (v.getAttribute("src") !== src) { v.pause(); v.setAttribute("poster", "/assets/uygulamalar/peygamberler-" + l + ".webp"); v.setAttribute("src", src); v.load(); }
    $("dl").href = src;
    $("wa").href = "https://wa.me/?text=" + encodeURIComponent(text());
    Array.prototype.forEach.call(document.querySelectorAll(".langs button"), function (b) { b.classList.toggle("on", b.getAttribute("data-l") === l); });
    $("msg").textContent = "";
  }
  Array.prototype.forEach.call(document.querySelectorAll(".langs button"), function (b) { b.onclick = function () { set(b.getAttribute("data-l")); }; });
  $("sh").onclick = function () {
    var t = text();
    if (navigator.share) { navigator.share({ title: T[L].t, text: t }).catch(function () {}); return; }
    var done = function () { $("msg").textContent = T[L].ok; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { location.href = $("wa").href; });
    else location.href = $("wa").href;
  };
  set(L);
})();
