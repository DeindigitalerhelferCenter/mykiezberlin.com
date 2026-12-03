// 2026-12-03 (owner "UYGULA"): home page box "🎁 Fırsatlar & Bedava" – the newest live deals (affiliate / priority first), link to /firsatlar/.
(function () {
  "use strict";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function start() {
    var after = document.getElementById("mk-yeni") || document.querySelector(".mk-quick-links");
    if (!after || document.getElementById("mk-firsat")) return;
    fetch("/api/deals").then(function (r) { return r.json(); }).then(function (j) {
      var items = (j.items || []).slice(0, 8), cats = j.cats || {};
      if (!items.length || document.getElementById("mk-firsat")) return;
      var css = document.createElement("style");
      css.textContent = "#mk-firsat{padding:8px 16px 4px}#mk-firsat h3{margin:0 0 6px;font-size:15px;display:flex;align-items:center;gap:6px}#mk-firsat h3 a{margin-left:auto;font-size:12px;font-weight:700;color:#E30613;text-decoration:none}" +
        "#mk-firsat .row{display:flex;gap:10px;overflow-x:auto;padding:2px 2px 8px;scroll-snap-type:x mandatory}" +
        "#mk-firsat .fi{flex:none;width:210px;scroll-snap-align:start;border-radius:14px;padding:10px 12px;color:#fff;text-decoration:none;display:flex;flex-direction:column;gap:4px;box-shadow:0 3px 12px rgba(0,0,0,.18)}" +
        "#mk-firsat .fi b{font-size:13.5px;line-height:1.25}#mk-firsat .fi small{font-size:11px;opacity:.9}#mk-firsat .fi .a{align-self:flex-start;background:#fde68a;color:#78350f;border-radius:5px;padding:0 5px;font-size:10px;font-weight:800}" +
        ".fc-bedava{background:linear-gradient(135deg,#16a34a,#065f46)}.fc-acilis{background:linear-gradient(135deg,#9333ea,#4c1d95)}.fc-kupon{background:linear-gradient(135deg,#f97316,#9a3412)}.fc-market{background:linear-gradient(135deg,#0ea5e9,#075985)}.fc-online{background:linear-gradient(135deg,#475569,#1e293b)}.fc-tarif{background:linear-gradient(135deg,#0f766e,#134e4a)}";
      document.head.appendChild(css);
      after.insertAdjacentHTML("afterend", '<section id="mk-firsat" aria-label="Fırsatlar"><h3>🎁 Fırsatlar & Bedava <a href="/firsatlar/">Hepsi · Alle →</a></h3><div class="row">' +
        items.map(function (d) {
          var c = cats[d.cat] || { emoji: "🎁", tr: "" };
          return '<a class="fi fc-' + esc(d.cat) + '" href="' + esc(d.go) + '" target="_blank" rel="sponsored nofollow noopener">' + (d.anzeige ? '<span class="a">Anzeige</span>' : "") +
            "<small>" + c.emoji + " " + esc(c.tr) + (d.kiez ? " · " + esc(d.kiez) : "") + "</small><b>" + esc(d.title_tr || d.title_de) + "</b>" + (d.code ? "<small>Kod: " + esc(d.code) + "</small>" : "") + "</a>";
        }).join("") + "</div></section>");
    }).catch(function () {});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
