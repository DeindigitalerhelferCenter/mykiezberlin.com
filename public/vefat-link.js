// 2026-12-03 (owner): a small, quiet link to the death notices on the home page (under the Radyo / İslam tiles). No pop-up.
(function () {
  "use strict";
  function start() {
    var q = document.querySelector(".mk-quick-links"); if (!q || document.getElementById("mk-vefat-link")) return;
    q.insertAdjacentHTML("afterend", '<a id="mk-vefat-link" href="/islam/#vefat" style="display:block;padding:0 20px 4px;font-size:12px;opacity:.6;color:inherit;text-decoration:none">🕊 Vefat ilanları</a>');
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
