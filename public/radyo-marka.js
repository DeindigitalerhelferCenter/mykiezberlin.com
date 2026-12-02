// 2026-12-02 (owner "UYGULA" 6): every radio gets its own logo or brand-coloured name badge, so it is known at a glance.
// Logos: the stations' own icons from their websites (and Metropol FM from Wikimedia Commons), copied 02.12.2026 to
// /assets/radyo/ – shown only to name the station whose live stream is played. If a station objects, remove its "logo" here.
// No logo found / wrong logo (TRT Dinle generic, Power App, cassette picture …) -> coloured text badge in the station colours.
// Used by /islam/ and /radyo/: after the list is drawn, it puts the badge in front of the name of each row (.r with button[data-i]).
(function () {
  "use strict";
  var L = "/assets/radyo/";
  var M = {
    "Metropol FM": { logo: L + "metropol-fm.svg", c: "#e6007e", bg: "#fff" },
    "TRT FM": { t: "TRT FM", c: "#e30613", fg: "#fff" },
    "TRT Radyo 1": { t: "TRT 1", c: "#003a70", fg: "#fff" },
    "TRT Türkü": { t: "TÜRKÜ", c: "#8b1d1d", fg: "#f5d36b", f: "Georgia,serif" },
    "TRT Nağme": { t: "NAĞME", c: "#5b2a86", fg: "#fff", f: "Georgia,serif" },
    "Power Türk": { t: "POWER TÜRK", c: "#111", fg: "#ff2d55" },
    "Kral FM": { logo: L + "kral-fm.png", c: "#1d5fbf", bg: "#fff" },
    "Süper FM": { logo: L + "super-fm.png", c: "#e4007c", bg: "#fff" },
    "Best FM": { t: "BEST FM", c: "#000", fg: "#ffcc00" },
    "Joy Türk": { t: "JOY TÜRK", c: "#e4007c", fg: "#fff", f: "Georgia,serif" },
    "Radyo Fenomen": { logo: L + "radyo-fenomen.png", c: "#e30613" },
    "104.6 RTL": { logo: L + "104-6-rtl.png", c: "#e30613", bg: "#fff" },
    "98.8 KISS FM": { logo: L + "98-8-kiss-fm.png", c: "#e30613", bg: "#fff" },
    "ENERGY Berlin": { logo: L + "energy-berlin.png", c: "#e2001a", bg: "#fff" },
    "rbb 88.8": { t: "88.8", c: "#00a6a6", fg: "#fff" },
    "radioeins": { logo: L + "radioeins.png", c: "#f39200" },
    "Fritz": { logo: L + "fritz.png", c: "#ffe500" },
    "rbb24 Inforadio": { logo: L + "rbb24-inforadio.png", c: "#0067b1" },
    "Antenne Brandenburg": { logo: L + "antenne-brandenburg.png", c: "#ffe500" },
    "Berliner Rundfunk 91.4": { logo: L + "berliner-rundfunk-91-4.png", c: "#163b5c", bg: "#fff" },
    "Star FM Berlin": { t: "STAR FM", c: "#000", fg: "#ff1e1e" },
    "94,3 rs2": { logo: L + "94-3-rs2.png", c: "#e5007d" },
    "JAM FM": { t: "JAM FM", c: "#000", fg: "#ffd400" },
    "Radio Teddy (Kinder)": { t: "TEDDY", c: "#ffcc00", fg: "#d6001c" },
    "WDR COSMO": { t: "COSMO", c: "#ff4f7b", fg: "#fff" },
    "Deutschlandfunk": { logo: L + "deutschlandfunk.png", c: "#00327d" },
    "Deutschlandfunk Kultur": { logo: L + "deutschlandfunk-kultur.png", c: "#ff6400" },
    "Diyanet Radyo": { logo: L + "diyanet-radyo.png", c: "#1c4f6e", wide: 1 },
    "Diyanet Kur'an Radyo": { logo: L + "diyanet-kur-an-radyo.png", c: "#1f8a8a", wide: 1 },
    "Akra FM": { logo: L + "akra-fm.png", c: "#c9a36a" },
    "Mekke FM": { t: "MEKKE FM", c: "#0b5d3b", fg: "#f0d682", f: "Georgia,serif" },
    "Radyo Nebi": { t: "NEBİ", c: "#1f5f99", fg: "#fff", f: "Georgia,serif" },
    "İhya FM": { logo: L + "ihya-fm.png", c: "#2e7d32", bg: "#fff" },
    "Gül FM": { logo: L + "gul-fm.png", c: "#d50000", bg: "#fff" },
    "Hedef Radyo": { logo: L + "hedef-radyo.png", c: "#a00000", bg: "#fff" },
    "Konya İsra FM": { logo: L + "konya-isra-fm.png", c: "#c9a36a", wide: 1 }
  };
  window.MK_RADIO_BRAND = M;
  var css = document.createElement("style");
  css.textContent = ".rb{flex:none;width:58px;height:58px;border-radius:12px;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.35)}" +
    ".rb.w{width:96px}.rb img{max-width:100%;max-height:100%;object-fit:contain;display:block}" +
    ".rb.t{font:900 13px/1.05 system-ui,'Segoe UI',Roboto,sans-serif;text-align:center;letter-spacing:.02em;padding:3px;word-break:keep-all}" +
    ".r.has-brand{border-left-width:5px!important;border-left-style:solid!important}";
  document.head.appendChild(css);
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function badge(name) {
    var b = M[name];
    if (!b) b = { t: name.replace(/\s*\(.*\)/, "").toUpperCase(), c: "#0b3d2e", fg: "#f0d682" };
    if (b.logo) return '<span class="rb' + (b.wide ? " w" : "") + '" style="background:' + (b.bg || b.c) + '"><img src="' + b.logo + '" alt="' + esc(name) + ' logo" loading="lazy"></span>';
    return text(name, b);
  }
  function text(name, b) {
    b = b || M[name] || { t: name.toUpperCase(), c: "#0b3d2e", fg: "#f0d682" };
    return '<span class="rb t" style="background:' + b.c + ";color:" + (b.fg || "#fff") + (b.f ? ";font-family:" + b.f : "") + ";font-size:" + (Math.max.apply(null, (b.t || name).split(" ").map(function (w) { return w.length; })) > 5 ? 10 : 13) + 'px" aria-hidden="true">' + esc(b.t || name) + "</span>";
  }
  window.mkRadioText = function (name) { var b = M[name] || {}; return text(name, { t: (b.t || name.replace(/\s*\(.*\)/, "")).toUpperCase(), c: b.c || "#0b3d2e", fg: b.fg || "#fff" }); };
  function apply() {
    var R = window.MK_RADIOS || [];
    document.querySelectorAll(".r").forEach(function (row) {
      if (row.classList.contains("has-brand")) return;
      var btn = row.querySelector("button[data-i]"); if (!btn) return;
      var r = R[Number(btn.getAttribute("data-i"))]; if (!r) return;
      row.classList.add("has-brand");
      row.style.borderLeftColor = (M[r.name] && M[r.name].c) || "#d4af37";
      btn.insertAdjacentHTML("afterend", badge(r.name));
      var img = row.querySelector(".rb img"); // logo missing -> text badge (no inline onerror: CSP)
      if (img) img.addEventListener("error", function () { img.parentNode.outerHTML = window.mkRadioText(r.name); });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", apply); else apply();
  window.mkRadioBrandApply = apply;
})();
