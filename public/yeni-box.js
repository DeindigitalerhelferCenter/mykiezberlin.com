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
    // 2026-12-17 (owner "UYGULA 1"): share button under every tile – everybody (users + admin) can recommend the feature.
    css.textContent += "#mk-yeni .it{flex:none;width:104px;scroll-snap-align:start;display:flex;flex-direction:column}" +
      "#mk-yeni .it a{width:104px}" +
      "#mk-yeni .sh{margin-top:5px;border:0;border-radius:999px;background:#25D366;color:#06301a;font-weight:800;font-size:11.5px;padding:6px 0;cursor:pointer}" +
      "#mk-yeni-sheet{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center}" +
      "#mk-yeni-sheet .p{background:var(--card-bg,#fff);color:inherit;width:100%;max-width:480px;border-radius:18px 18px 0 0;padding:16px 16px 22px;box-shadow:0 -6px 24px rgba(0,0,0,.3)}" +
      "#mk-yeni-sheet h4{margin:0 0 4px;font-size:15px}#mk-yeni-sheet p{margin:0 0 12px;font-size:12px;opacity:.75;word-break:break-all}" +
      "#mk-yeni-sheet .g{display:grid;grid-template-columns:1fr 1fr;gap:8px}" +
      "#mk-yeni-sheet .g a,#mk-yeni-sheet .g button{display:block;text-align:center;border:0;border-radius:12px;padding:11px 6px;font-weight:800;font-size:13px;text-decoration:none;color:#fff;cursor:pointer}" +
      "#mk-yeni-sheet .x{margin-top:10px;width:100%;background:none;border:0;color:inherit;opacity:.7;font-size:13px;padding:8px;cursor:pointer}";
    q.insertAdjacentHTML("afterend", '<section id="mk-yeni" aria-label="Yeni eklenenler"><h3>✨ Yeni eklenenler <small style="font-weight:500;opacity:.7">– kaydırın</small></h3><div class="row">' +
      items.map(function (it) {
        return '<div class="it"><a class="yeni-tile" href="' + esc(it.link) + '"><img src="' + esc(Y.img(it)) + '" alt="' + esc(it.title) + '" loading="lazy">' +
          (Y.isNew(it, today) ? '<b class="n">YENİ</b>' : "") + '<span class="t">' + esc(it.emoji + " " + it.title) + "</span></a>" +
          '<button type="button" class="sh" data-k="' + esc(it.key) + '" aria-label="' + esc(it.title) + ' paylaş">📤 Paylaş</button></div>';
      }).join("") + "</div></section>");
    document.getElementById("mk-yeni").addEventListener("click", function (ev) {
      var b = ev.target.closest && ev.target.closest(".sh"); if (!b) return;
      ev.preventDefault();
      var it = Y.ITEMS.filter(function (x) { return x.key === b.getAttribute("data-k"); })[0];
      if (it) share(it, b);
    });
  }

  var SITE = "https://mykiezberlin.com";
  function urlOf(it) { return SITE + it.link; }
  var WA_ISLAM = "https://whatsapp.com/channel/0029VbE7uKXFHWqA8OEsS70W"; // 2026-12-17: channel "My Kiez Berlin – İslam"
  function textOf(it) {
    return it.emoji + " " + it.title + "\n" + it.sub + "\n👉 " + urlOf(it) +
      ((it.cats || []).indexOf("islam") >= 0 ? "\n🌙 WhatsApp İslam kanalı: " + WA_ISLAM : "");
  }
  function copy(t) {
    try { if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t); } catch (e) {}
    try { var a = document.createElement("textarea"); a.value = t; a.style.position = "fixed"; a.style.left = "-9999px"; document.body.appendChild(a); a.select(); document.execCommand("copy"); a.remove(); } catch (e) {}
    return Promise.resolve();
  }
  // no share menu (PC, app WebView) -> own small window: WhatsApp / Facebook / Telegram / copy link
  function sheet(it) {
    var old = document.getElementById("mk-yeni-sheet"); if (old) old.remove();
    var u = urlOf(it), t = textOf(it), e = encodeURIComponent;
    document.body.insertAdjacentHTML("beforeend", '<div id="mk-yeni-sheet" role="dialog" aria-modal="true" aria-label="Paylaş"><div class="p">' +
      "<h4>📤 " + esc(it.emoji + " " + it.title) + "</h4><p>" + esc(u) + '</p><div class="g">' +
      '<a style="background:#25D366" target="_blank" rel="noopener" href="https://wa.me/?text=' + e(t) + '">WhatsApp</a>' +
      '<a style="background:#1877F2" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=' + e(u) + '">Facebook</a>' +
      '<a style="background:#229ED9" target="_blank" rel="noopener" href="https://t.me/share/url?url=' + e(u) + "&text=" + e(it.emoji + " " + it.title) + '">Telegram</a>' +
      '<button type="button" class="cp" style="background:#555">🔗 Linki kopyala</button></div>' +
      '<button type="button" class="x">Kapat</button></div></div>');
    var s = document.getElementById("mk-yeni-sheet");
    s.addEventListener("click", function (ev) {
      if (ev.target === s || ev.target.classList.contains("x")) { s.remove(); return; }
      if (ev.target.classList.contains("cp")) { copy(t); ev.target.textContent = "✓ Kopyalandı"; }
    });
    document.addEventListener("keydown", function esc1(ev) { if (ev.key === "Escape") { s.remove(); document.removeEventListener("keydown", esc1); } });
  }
  // phone browser: share menu with the poster picture + text with the link (WhatsApp Status possible)
  async function share(it, btn) {
    if (!navigator.share) { sheet(it); return; }
    var t = textOf(it);
    btn.disabled = true;
    try {
      var data = { title: it.title, text: t };
      if (navigator.canShare) {
        try {
          var blob = await (await fetch(Y.img(it))).blob();
          var f = new File([blob], "mykiezberlin-" + it.key + ".webp", { type: blob.type || "image/webp" });
          if (navigator.canShare({ files: [f] })) data = { files: [f], text: t };
        } catch (e) {}
      }
      copy(t); // WhatsApp sometimes drops the text next to a picture – then it can be pasted
      await navigator.share(data);
    } catch (e) {
      if (!(e && e.name === "AbortError")) sheet(it);
    } finally { btn.disabled = false; }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
