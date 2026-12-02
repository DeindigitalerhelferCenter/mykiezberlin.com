// 2026-12-02 (owner "UYGULA" 7 → 4 "ikisi de"): home page box "✨ Yeni eklenenler" under the Radyo / İslam quick links.
// One tile per poster of public/yeni-data.js (newest first; "YENİ" badge for 14 days). Tap = opens the feature.
(function () {
  "use strict";
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function iso() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function start() {
    var Y = window.mkYeni, q = document.querySelector(".mk-quick-links");
    if (!Y || !q || document.getElementById("mk-yeni")) return;
    var today = iso(), items = Y.ITEMS.slice().sort(function (a, b) { return a.added < b.added ? 1 : a.added > b.added ? -1 : 0; });
    var css = document.createElement("style");
    css.textContent = "#mk-yeni{padding:8px 16px 4px}#mk-yeni h3{margin:0 0 6px;font-size:15px;display:flex;align-items:center;gap:6px}" +
      "#mk-yeni .row{display:flex;gap:10px;overflow-x:auto;padding:2px 2px 8px;scroll-snap-type:x mandatory}" +
      "#mk-yeni a{flex:none;width:104px;scroll-snap-align:start;text-decoration:none;color:inherit;position:relative;border-radius:14px}" +
      "#mk-yeni img{width:104px;height:185px;object-fit:cover;border-radius:14px;display:block;box-shadow:0 4px 14px rgba(0,0,0,.25)}" +
      "#mk-yeni span.t{display:block;font-size:11.5px;font-weight:700;line-height:1.2;margin-top:4px}" +
      "#mk-yeni b.n{position:absolute;top:6px;left:6px;background:#ffd84d;color:#3a2a00;font-size:10px;font-weight:900;border-radius:999px;padding:2px 7px;letter-spacing:.05em}";
    document.head.appendChild(css);
    q.insertAdjacentHTML("afterend", '<section id="mk-yeni" aria-label="Yeni eklenenler"><h3>✨ Yeni eklenenler <small style="font-weight:500;opacity:.7">– kaydırın</small></h3><div class="row">' +
      items.map(function (it) {
        return '<a class="yeni-tile" href="' + esc(it.link) + '"><img src="' + esc(Y.img(it)) + '" alt="' + esc(it.title) + '" loading="lazy">' +
          (Y.isNew(it, today) ? '<b class="n">YENİ</b>' : "") + '<span class="t">' + esc(it.emoji + " " + it.title) + "</span></a>";
      }).join("") + "</div></section>");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
