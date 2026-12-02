// 2026-12-02 (owner "UYGULA"): ONE WhatsApp group on the home page instead of 6 Kiez groups + channel + invite cards.
// The old boxes are only HIDDEN (CSS) – remove MK_SOCIAL.oneGroup in social.js to show them again.
// "Gruba katıl" opens WhatsApp's join screen; "Linki paylaş" sends the invite link (phone share sheet, else WhatsApp / copy).
(function () {
  "use strict";
  var S = window.MK_SOCIAL || {}, G = S.oneGroup;
  if (!G) return;
  function tr() { return typeof currentLanguage === "string" ? currentLanguage.indexOf("tr") === 0 : (navigator.language || "").indexOf("tr") === 0; }
  var css = document.createElement("style");
  css.textContent = ".mk-wa-groups,.mk-wa-card,.mk-inv,.mk-s-wac,.mk-sr-b.wac{display:none!important}" +
    "#mk-onegroup{margin:8px 16px 4px;padding:14px;border-radius:18px;background:linear-gradient(135deg,#075E54,#25D366);color:#fff;box-shadow:0 4px 16px rgba(18,140,126,.35)}" +
    "#mk-onegroup b.h{display:block;font-size:16px;font-weight:900}#mk-onegroup p{margin:4px 0 10px;font-size:13px;line-height:1.4;opacity:.95}" +
    "#mk-onegroup .bt{display:flex;gap:8px;flex-wrap:wrap}#mk-onegroup .bt a,#mk-onegroup .bt button{flex:1;min-width:140px;border:0;border-radius:999px;padding:11px 14px;font:inherit;font-weight:900;font-size:14px;cursor:pointer;text-align:center;text-decoration:none}" +
    "#mk-onegroup .bt a{background:#fff;color:#075E54!important}#mk-onegroup .bt button{background:#064E45;color:#fff}#mk-onegroup small{display:block;margin-top:6px;opacity:.85}";
  document.head.appendChild(css);
  function text() { return "My Kiez Berlin WhatsApp grubuna katıl · Tritt der My Kiez Berlin WhatsApp-Gruppe bei:\n" + G; }
  function box() {
    return '<section id="mk-onegroup" aria-label="WhatsApp"><b class="h">💬 WhatsApp grubumuz · Unsere WhatsApp-Gruppe</b>' +
      "<p>Berlin haberleri, fırsatlar ve duyurular tek grupta · Berlin-News, Angebote und Infos in einer Gruppe.</p>" +
      '<div class="bt"><a href="' + G + '" target="_blank" rel="noopener">✅ Gruba katıl · Beitreten</a><button type="button" id="mk-og-share">🔗 Linki paylaş · Link teilen</button></div><small id="mk-og-st"></small></section>';
  }
  function share() {
    var st = document.getElementById("mk-og-st");
    if (navigator.share) { navigator.share({ title: "My Kiez Berlin – WhatsApp", text: text() }).catch(function () {}); return; }
    var copied = false;
    try { if (navigator.clipboard) { navigator.clipboard.writeText(text()); copied = true; } } catch (e) {}
    window.open("https://wa.me/?text=" + encodeURIComponent(text()), "_blank", "noopener");
    if (st) st.textContent = copied ? "Link kopyalandı · Link kopiert" : "";
  }
  function start() {
    if (document.getElementById("mk-onegroup")) return;
    var after = document.getElementById("mk-yeni") || document.querySelector(".mk-quick-links");
    if (!after) return;
    after.insertAdjacentHTML("afterend", box());
    document.getElementById("mk-og-share").onclick = share;
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
