// 2026-12-02 (owner "UYGULA" 8 + 5 "ikisi de"): "piano keys" while scrolling – on /islam/, /radyo/ and the home page.
// - windows coming into view from below rise one after the other (like piano keys)
// - the window in the middle of the screen gets a gold glow; a click/tap keeps (pins) the glow, a second click removes it
// - off when the device asks for less motion (prefers-reduced-motion): then only the gold glow, no movement
// Use: <script src="/piano.js?v=1" data-sel=".box,.r"></script>   (data-sel = which windows; only the innermost ones count)
(function () {
  "use strict";
  var me = document.currentScript;
  var SEL = (me && me.getAttribute("data-sel")) || ".box,.r";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  // data-lift="0": no lift of the focused window (home page: a transform would move fixed pop-ups inside a card)
  var lift = !(me && me.getAttribute("data-lift") === "0");
  var css = document.createElement("style");
  css.textContent =
    ".pk{transition:transform .5s cubic-bezier(.2,.9,.25,1.15),opacity .45s ease,box-shadow .3s ease,outline-color .3s ease}" +
    (reduce ? "" : ".pk.pk-out{opacity:0;transform:translateY(34px) scale(.985)}") +
    ".pk.pk-focus{box-shadow:0 0 0 2px #f0d682,0 0 26px rgba(240,214,130,.55)!important;" + (reduce || !lift ? "" : "transform:translateY(-4px);") + "}" +
    ".pk.pk-pin{box-shadow:0 0 0 3px #ffd84d,0 0 32px rgba(255,216,77,.75)!important;background-image:linear-gradient(rgba(255,216,77,.13),rgba(255,216,77,.13))!important}";
  document.head.appendChild(css);
  var els = [], seen = new WeakSet(), io = null, batch = 0, batchT = null;
  function leaf(el) { return !el.querySelector(SEL); }
  if ("IntersectionObserver" in window && !reduce) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var el = en.target;
        if (en.isIntersecting) {
          if (!el.classList.contains("pk-out")) return;
          var d = Math.min(batch++, 8) * 70; // one after another
          el.style.transitionDelay = d + "ms";
          el.classList.remove("pk-out");
          setTimeout(function () { el.style.transitionDelay = ""; }, d + 600);
          clearTimeout(batchT); batchT = setTimeout(function () { batch = 0; }, 160);
        } else if (en.boundingClientRect.top > (window.innerHeight || 800)) {
          el.classList.add("pk-out"); // went out below -> rises again next time
        }
      });
    }, { threshold: 0.08 });
  }
  function scan() {
    document.querySelectorAll(SEL).forEach(function (el) {
      if (seen.has(el) || !leaf(el) || el.closest("[data-nopiano]")) return;
      seen.add(el); els.push(el); el.classList.add("pk");
      if (io) { var r = el.getBoundingClientRect(); if (r.top > (window.innerHeight || 800)) el.classList.add("pk-out"); io.observe(el); }
    });
  }
  var cur = null, ticking = false;
  function focus() {
    ticking = false;
    var line = (window.innerHeight || 800) * 0.42, best = null, bestD = 1e9;
    for (var i = 0; i < els.length; i++) {
      var el = els[i]; if (!el.isConnected || el.offsetParent === null) continue;
      var r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > window.innerHeight) continue;
      var d = r.top <= line && r.bottom >= line ? 0 : Math.min(Math.abs(r.top - line), Math.abs(r.bottom - line));
      if (d === 0) d = -1 / Math.max(1, r.height); // line inside: the smallest window wins
      if (d < bestD) { bestD = d; best = el; }
    }
    if (best !== cur) { if (cur) cur.classList.remove("pk-focus"); if (best) best.classList.add("pk-focus"); cur = best; }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(focus); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  var pinned = null;
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest && ev.target.closest(".pk"); if (!el) return;
    if (pinned && pinned !== el) pinned.classList.remove("pk-pin");
    el.classList.toggle("pk-pin"); pinned = el.classList.contains("pk-pin") ? el : null;
  });
  function start() {
    scan(); focus();
    if ("MutationObserver" in window) new MutationObserver(function () { scan(); onScroll(); }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
