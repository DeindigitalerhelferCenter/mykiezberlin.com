// 2026-12-03 (owner "UYGULA"): Fırsatlar page – list, category filter (#bedava …), copy code, "Kod çalışmadı", submit form.
(function () {
  "use strict";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var all = [], cats = {}, cur = (location.hash || "").slice(1);
  function chips() {
    var keys = Object.keys(cats);
    document.getElementById("chips").innerHTML = '<button data-c=""' + (!cur ? ' class="on"' : "") + ">Hepsi · Alle (" + all.length + ")</button>" +
      keys.map(function (k) { var n = all.filter(function (d) { return d.cat === k; }).length; return '<button data-c="' + k + '"' + (cur === k ? ' class="on"' : "") + ">" + cats[k].emoji + " " + esc(cats[k].tr) + " · " + esc(cats[k].de) + " (" + n + ")</button>"; }).join("");
  }
  function date(ms) { return ms ? new Date(ms).toLocaleDateString("tr-TR", { day: "numeric", month: "short" }) : ""; }
  function list() {
    var l = all.filter(function (d) { return !cur || d.cat === cur; });
    document.getElementById("list").innerHTML = l.length ? l.map(function (d) {
      var c = cats[d.cat] || { emoji: "🎁", tr: d.cat };
      return '<article class="d" data-id="' + esc(d.id) + '"><div class="top"><span class="tag t-' + esc(d.cat) + '">' + c.emoji + " " + esc(c.tr) + "</span>" +
        (d.anzeige ? '<span class="anz">Anzeige</span>' : "") + (d.kiez ? "<span>📍 " + esc(d.kiez) + "</span>" : "") + "</div>" +
        "<h3>" + esc(d.title_tr || d.title_de) + "</h3>" + (d.title_de && d.title_de !== d.title_tr ? '<p class="de">' + esc(d.title_de) + "</p>" : "") +
        (d.text_tr ? '<p class="x">' + esc(d.text_tr) + "</p>" : d.text_de ? '<p class="x">' + esc(d.text_de) + "</p>" : "") +
        (d.code ? '<div class="code">Kod: <b>' + esc(d.code) + '</b><button type="button" data-copy="' + esc(d.code) + '">📋 Kopyala</button></div>' : "") +
        '<a class="go" href="' + esc(d.go) + '" target="_blank" rel="sponsored nofollow noopener">Fırsata git · Zum Angebot →</a>' +
        '<div class="meta"><span>' + (d.ends_at ? "⏳ " + date(d.ends_at) + "'e kadar · bis " + date(d.ends_at) : "") + (d.source ? " · " + esc(d.source) : "") +
        '</span><button type="button" class="rep" data-rep="' + esc(d.id) + '">⚠ Çalışmadı</button></div></article>';
    }).join("") : '<p class="empty">Bu türde şu an fırsat yok. · Gerade keine Angebote in dieser Kategorie.</p>';
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.hasAttribute("data-c")) { cur = b.getAttribute("data-c"); history.replaceState(null, "", cur ? "#" + cur : location.pathname); chips(); list(); }
    else if (b.hasAttribute("data-copy")) { try { navigator.clipboard.writeText(b.getAttribute("data-copy")); b.textContent = "✓ Kopyalandı"; } catch (x) {} }
    else if (b.hasAttribute("data-rep")) {
      fetch("/api/deals", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "report", id: b.getAttribute("data-rep") }) });
      b.textContent = "✓ Teşekkürler · Danke"; b.disabled = true;
    }
  });
  fetch("/api/deals").then(function (r) { return r.json(); }).then(function (j) { all = j.items || []; cats = j.cats || {}; chips(); list(); })
    .catch(function () { document.getElementById("list").innerHTML = '<p class="empty">Şu an yüklenemedi. · Gerade nicht erreichbar.</p>'; });
  var f = document.getElementById("f"), fs = document.getElementById("fs");
  f.onsubmit = function (ev) {
    ev.preventDefault();
    var o = {}; new FormData(f).forEach(function (v, k) { o[k] = v; }); o.action = "submit";
    fs.textContent = "gönderiliyor…";
    fetch("/api/deals", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(o) }).then(function (r) { return r.json().then(function (j) { return [r.status, j]; }); }).then(function (x) {
      if (x[0] === 201) { f.reset(); fs.textContent = "✓ Teşekkürler! Kontrol edildikten sonra yayınlanır. · Danke! Wird nach Prüfung veröffentlicht."; }
      else fs.textContent = "Hata: " + ({ title: "başlık eksik", url: "link geçersiz (https://…)", contact: "iletişim eksik", too_many: "çok fazla gönderim" }[x[1] && x[1].error] || "gönderilemedi");
    }).catch(function () { fs.textContent = "Bağlantı hatası"; });
  };
})();
