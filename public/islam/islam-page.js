// 2026-12-02 (owner "UYGULA" step 2): daily parts of the İslam page – data from /api/islam-today (new day 07:00 Berlin):
// religious-day card, Günün Esması (+ all 100 names), Günün Ayeti · Hadisi · Duası (with Arabic), Tarihte Bugün, religious calendar.
// The story buttons link here with #esma, #gunun, #mubarek, #tarih.
(function () {
  "use strict";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(id) { return document.getElementById(id); }
  function para(t) { return esc(t).replace(/\n+/g, "<br>"); }
  function show(id, html) { var el = $(id); if (!el) return; el.innerHTML = html; el.hidden = !html; var h = $(id + "-h"); if (h) h.hidden = !html; }

  function paint(j) {
    $("today").textContent = j.label + " · " + j.weekday + (j.hijri ? " · " + j.hijri : "");
    // religious-day card(s)
    show("mubarek", (j.mubarek || []).map(function (m) {
      return '<div class="box gold"><div class="cardrow"><a href="' + esc(m.card) + '" target="_blank" rel="noopener"><img class="thumb" src="' + esc(m.card) + '" alt="' + esc(m.ad) + '" loading="lazy"></a><div>' +
        '<div class="kick">' + (m.gece ? "Bu gece" : "Bugün") + '</div><h3>' + esc(m.ad) + "</h3>" +
        '<p><b>Ne oldu?</b> ' + para(m.nedir) + "</p><p><b>Maneviyatı:</b> " + para(m.manevi) + "</p>" +
        '<p class="greet">' + esc(m.tebrik) + '</p><a class="src" href="' + esc(m.url) + '" target="_blank" rel="noopener">Kaynak</a></div></div></div>';
    }).join(""));
    // Esma
    if (j.esma) {
      show("esma", '<div class="box"><div class="cardrow"><a href="' + esc(j.esma.img) + '" target="_blank" rel="noopener"><img class="thumb" src="' + esc(j.esma.img) + '" alt="' + esc(j.esma.name) + '"></a><div>' +
        '<div class="kick">Günün Esması ' + j.esma.n + '/100</div><h3>' + esc(j.esma.name) + "</h3>" +
        '<p>Her sabah 07:00\'de yeni bir isim: Allah ve 99 güzel ismi (Esmâ-ül Hüsnâ). Hepsi aşağıda.</p>' +
        '<button type="button" class="more" id="esma-all-btn">Tüm 99 isim (Esmâ-ül Hüsnâ) ▾</button></div></div><div id="esma-all" hidden></div></div>');
      $("esma-all-btn").onclick = function () {
        var box = $("esma-all");
        if (!box.innerHTML) {
          var names = (window.mkEsma && window.mkEsma.NAMES) || [];
          box.innerHTML = '<div class="grid">' + names.map(function (n, i) {
            var nn = ("00" + (i + 1)).slice(-3);
            return '<a href="/assets/esma/esma-' + nn + '.webp" target="_blank" rel="noopener" class="' + (i + 1 === j.esma.n ? "now" : "") + '"><img src="/assets/esma/esma-' + nn + '.webp" alt="" loading="lazy"><span>' + (i + 1) + ". " + esc(n) + "</span></a>";
          }).join("") + "</div>";
        }
        box.hidden = !box.hidden;
      };
    }
    // Ayet · Hadis · Dua
    var g = j.gun;
    if (g) {
      var a = g.ayet, h = g.hadis, d = g.dua;
      show("gunun",
        '<div class="box"><div class="kick">Günün Ayeti</div><h3>' + esc(a.sure) + " sûresi, " + esc(a.ref.split(":")[1].replace("-", "–")) + (a.ref.indexOf("-") > 0 ? ". âyetler" : ". âyet") + "</h3>" /* 2026-12-08: whole passage */ +
          (a.ar ? '<p class="ar" lang="ar" dir="rtl">' + esc(a.ar) + "</p>" : "") + '<p class="big">“' + para(a.tr) + "”</p>" +
          (a.de ? '<p class="de" lang="de">' + esc(a.de) + "</p>" : "") +
          '<div class="src">Kur\'ân-ı Kerîm ' + esc(a.ref) + " · " + esc(a.kaynak) + ' · <a href="' + esc(a.url) + '" target="_blank" rel="noopener">quran.com</a></div>' +
          // 2026-12-08 (owner): button to Diyanet's own tefsir (the text is not copied)
          (a.tefsir ? '<a class="tefsir-btn" href="' + esc(a.tefsir) + '" target="_blank" rel="noopener" style="display:inline-block;margin-top:12px;background:#1f6f4a;color:#fff;text-decoration:none;padding:10px 16px;border-radius:12px;font-weight:700">📖 Tefsir\'i Diyanet\'te oku</a>' : "") + "</div>" +
        '<div class="box"><div class="kick">Günün Hadisi</div><h3>' + esc(h.baslik) + "</h3><p>" + para(h.tr) + "</p>" +
          (h.sunnet ? '<p class="sun"><b>Sünnet:</b> ' + esc(h.sunnet) + "</p>" : "") +
          '<div class="src">' + esc(h.kaynak) + (h.bolum ? ", " + esc(h.bolum) : "") + (h.no ? " " + esc(h.no) : "") + " · " + esc(h.derece) + "</div></div>" +
        '<div class="box"><div class="kick">Günün Duası</div>' + (d.ar ? '<p class="ar" lang="ar" dir="rtl">' + esc(d.ar) + "</p>" : "") + "<p>" + para(d.tr) + "</p>" +
          (d.de ? '<p class="de" lang="de">' + esc(d.de) + "</p>" : "") +
          '<div class="src">' + esc(d.kaynak) + (d.no ? " " + esc(d.no) : "") + (d.derece ? " · " + esc(d.derece) : "") + (d.url ? ' · <a href="' + esc(d.url) + '" target="_blank" rel="noopener">kaynak</a>' : "") + "</div></div>" +
        '<div class="cards">' + ["ayet", "hadis", "dua"].map(function (k) { return '<a href="' + esc(g.cards[k]) + '" target="_blank" rel="noopener"><img src="' + esc(g.cards[k]) + '" alt="' + k + '" loading="lazy"></a>'; }).join("") + "</div>" +
        '<p class="st">Bu üç kart her sabah 07:00\'de story olarak da paylaşılır (İslam klasörü).</p>');
    }
    // Tarihte Bugün
    if (j.tarih) {
      show("tarih", '<div class="box"><div class="cardrow"><a href="' + esc(j.tarih.card) + '" target="_blank" rel="noopener"><img class="thumb" src="' + esc(j.tarih.card) + '" alt="Tarihte Bugün" loading="lazy"></a><div><ul class="tb">' +
        j.tarih.items.map(function (x) { return "<li><b>" + esc(x.year) + "</b> " + esc(x.text) + (x.url ? ' <a href="' + esc(x.url) + '" target="_blank" rel="noopener">kaynak</a>' : "") + "</li>"; }).join("") + "</ul></div></div></div>");
    }
    // religious calendar
    // 2026-12-02 (owner "UYGULA" 2): past days faded, the next (or today's) day blinks gold, future stays normal
    show("takvim", '<div class="box"><table class="cal">' + (j.takvimGecmis || []).concat(j.takvim || []).map(function (r) {
      var isNext = !r.past && j.takvim && j.takvim[0] && r.iso === j.takvim[0].iso;
      return '<tr class="' + (r.iso === j.iso ? "now " : "") + (r.past ? "past" : isNext ? "nextday" : "") + '"><td><b>' + esc(r.label) + "</b><br><small>" + esc(r.weekday) + (r.hijri ? " · " + esc(r.hijri) : "") + "</small></td><td>" + r.names.map(esc).join("<br>") + "</td></tr>";
    }).join("") + '</table><div class="src">Tarihler: <a href="https://vakithesaplama.diyanet.gov.tr/dinigunler.php" target="_blank" rel="noopener">Diyanet – Dini Günler Listesi</a>. Kandil gecesi, yazılı tarihin akşamıdır.</div></div>');
    if (location.hash) { var t = document.querySelector(location.hash); if (t) setTimeout(function () { t.scrollIntoView(); }, 50); }
  }
  fetch("/api/islam-today", { cache: "no-store" }).then(function (r) { return r.json(); }).then(paint).catch(function () {
    $("today").textContent = "Günlük bilgiler şu an yüklenemedi – biraz sonra tekrar dene.";
  });
})();
