// 2026-12-02 (owner "UYGULA" 1 + 7): İslam page – wide layout and every window can be opened/closed.
// Each <h2> of <main> and everything after it (up to the next <h2>) is put into one <section class="sec">; the h2 becomes
// a coloured "key" button. Element ids stay the same, so all other scripts and the story links (#esma, #gunun, #tarih …) keep working.
// Open/closed state is remembered on this device (localStorage mk_islam_open). A link to a closed window opens it.
(function () {
  "use strict";
  var main = document.querySelector("main"); if (!main) return;
  var KEY = "mk_islam_open";
  var COL = { "mubarek-h": "#f0d682", "namaz-h": "#22b07d", "kible-h": "#2b9be0", "camiler-h": "#19a7a7", "esma-h": "#a77ff0", "gunun-h": "#e3a33a",
    "tarih-h": "#d0743f", "takvim-h": "#e0628f", "vefat-h": "#a7b0ba", "radyo": "#e8504a", "yeni-h": "#f0d682", "uygulamalar-h": "#d4af37" }; // 2026-12-13: + Uygulamalar
  var WIDE = { "uygulamalar-h": 1, "namaz-h": 1, "gunun-h": 1, "camiler-h": 1, "radyo": 1 };
  var DEF_OPEN = { "uygulamalar-h": 1, "mubarek-h": 1, "namaz-h": 1, "gunun-h": 1, "yeni-h": 1 };
  var saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { saved = null; }
  function save() {
    var o = {}; main.querySelectorAll(".sec").forEach(function (s) { o[s.dataset.h] = s.classList.contains("open") ? 1 : 0; });
    try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {}
  }
  var hs = Array.prototype.slice.call(main.querySelectorAll(":scope > h2"));
  hs.forEach(function (h) {
    var sec = document.createElement("section"), body = document.createElement("div");
    sec.className = "sec" + (WIDE[h.id] ? " wide" : ""); sec.dataset.h = h.id; body.className = "sec-body";
    sec.style.setProperty("--acc", COL[h.id] || "#d4af37");
    main.insertBefore(sec, h);
    var n = h.nextSibling;
    while (n && !(n.nodeType === 1 && n.tagName === "H2")) { var nx = n.nextSibling; body.appendChild(n); n = nx; }
    h.classList.add("sec-head"); h.setAttribute("role", "button"); h.setAttribute("tabindex", "0");
    h.insertAdjacentHTML("beforeend", '<span class="chev" aria-hidden="true">▾</span>');
    sec.appendChild(h); sec.appendChild(body);
    var open = saved && h.id in saved ? !!saved[h.id] : !!DEF_OPEN[h.id];
    if (open) sec.classList.add("open");
    h.setAttribute("aria-expanded", open ? "true" : "false");
    function toggle() { var o = sec.classList.toggle("open"); h.setAttribute("aria-expanded", o ? "true" : "false"); save(); }
    h.addEventListener("click", toggle);
    h.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
  });
  // a link / story hash to something inside a closed window -> open it and scroll there
  function openFor(hash) {
    if (!hash || hash.length < 2) return;
    var t = null; try { t = document.querySelector(hash); } catch (e) { return; }
    if (!t) return;
    var sec = t.closest(".sec"); if (!sec) return;
    if (!sec.classList.contains("open")) { sec.classList.add("open"); var h = sec.querySelector(".sec-head"); if (h) h.setAttribute("aria-expanded", "true"); }
    setTimeout(function () { (t.classList.contains("sec-head") ? sec : t).scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
    var hsh = a.getAttribute("href"); var t = null; try { t = document.querySelector(hsh); } catch (x) {}
    if (t && t.closest(".sec")) { e.preventDefault(); history.replaceState(null, "", hsh); openFor(hsh); }
  });
  openFor(location.hash);
  window.addEventListener("hashchange", function () { openFor(location.hash); });
  // "all open / all closed" helper buttons
  var nav = document.querySelector("nav.chips");
  if (nav) {
    nav.insertAdjacentHTML("afterend", '<div class="allbtn"><button type="button" data-all="1">⊕ Hepsini aç</button><button type="button" data-all="0">⊖ Hepsini kapat</button></div>');
    nav.nextElementSibling.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-all]"); if (!b) return;
      var on = b.getAttribute("data-all") === "1";
      main.querySelectorAll(".sec").forEach(function (s) { s.classList.toggle("open", on); var h = s.querySelector(".sec-head"); if (h) h.setAttribute("aria-expanded", on ? "true" : "false"); });
      save();
    });
  }
})();
// 2026-12-03 (owner): death notices are NEVER asked in a pop-up. Only when the user scrolls to the "Vefat ilanları" window,
// a small pill in its title grows ("Vefat ilanı ver"); a tap opens the window and the form.
(function () {
  "use strict";
  var h = document.getElementById("vefat-h"); if (!h) return;
  var css = document.createElement("style");
  css.textContent = "#vefat-h .vf-pill{margin-left:8px;font-size:12px;font-weight:700;background:#f0d682;color:#2b2200;border-radius:999px;padding:3px 0;max-width:0;overflow:hidden;white-space:nowrap;opacity:0;transition:max-width .5s ease,padding .5s ease,opacity .4s ease}" +
    "#vefat-h.vf-grow .vf-pill{max-width:180px;padding:3px 10px;opacity:1}@media (prefers-reduced-motion: reduce){#vefat-h .vf-pill{transition:none}}";
  document.head.appendChild(css);
  var pill = document.createElement("span"); pill.className = "vf-pill"; pill.textContent = "🕊 Vefat ilanı ver ▸";
  var chev = h.querySelector(".chev"); h.insertBefore(pill, chev || null);
  pill.addEventListener("click", function (e) {
    e.stopPropagation();
    var sec = h.closest(".sec"); if (sec && !sec.classList.contains("open")) { sec.classList.add("open"); h.setAttribute("aria-expanded", "true"); }
    setTimeout(function () { var f = document.getElementById("vefat-form"); if (f) { f.hidden = false; f.scrollIntoView({ behavior: "smooth", block: "start" }); } }, 80);
  });
  if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { en.forEach(function (x) { h.classList.toggle("vf-grow", x.intersectionRatio > 0.9); }); }, { threshold: [0, 0.9, 1] }).observe(h);
  else h.classList.add("vf-grow");
})();
