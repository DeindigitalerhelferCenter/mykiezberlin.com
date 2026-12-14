/* 2026-12-14 (owner "hepsi UYGULA" 5): every story gets a "WhatsApp Status" button in the viewer.
   The visitor shares the PICTURE/VIDEO + a text with the clickable link (the story's own link, e.g.
   https://mykiezberlin.com/islam/peygamberler/) to their own WhatsApp – the phone's share menu opens, "Status" can be chosen.
   In WhatsApp the link under the picture is clickable, so whoever sees the status lands on the page.
   No file sharing on this device (PC, old browser) -> the text with the link is copied and WhatsApp opens with it.
   Loaded after app.js / story-caption.js; wraps renderStorySlide like the other viewer add-ons. */
(function () {
  "use strict";
  if (typeof renderStorySlide !== "function") return;
  var SITE = "https://mykiezberlin.com";

  var css = document.createElement("style");
  css.textContent =
    "#story-modal-overlay .mk-wa-st{position:absolute;right:12px;top:72px;z-index:9;display:flex;align-items:center;gap:6px;" +
    "background:#25D366;color:#06301a;border:0;border-radius:999px;padding:8px 13px;font-weight:800;font-size:13px;" +
    "box-shadow:0 4px 16px rgba(0,0,0,.35);cursor:pointer}" +
    "#story-modal-overlay .mk-wa-st[disabled]{opacity:.7}" +
    "#story-modal-overlay .mk-wa-msg{position:absolute;right:12px;top:118px;z-index:9;max-width:70%;background:rgba(0,0,0,.78);color:#fff;" +
    "font-size:12px;border-radius:10px;padding:6px 10px}";
  document.head.appendChild(css);

  function tr() { return typeof currentLanguage === "string" && currentLanguage.indexOf("tr") === 0; }
  function plain(html) { var t = document.createElement("textarea"); t.innerHTML = String(html || ""); return t.value.trim(); }
  function current() {
    try { return getStories().filter(function (s) { return s.status === "approved"; })[activeStoryIndex] || null; } catch (e) { return null; }
  }
  function linkOf(s) {
    var l = String((s && s.link) || "");
    if (!/^https:\/\//.test(l) || /instagram\.com\//.test(l)) l = SITE + "/";
    return l;
  }
  function textOfLong(s) { // old text (kept, not used)
    var head = plain(s.headline);
    return (head ? head + "\n\n" : "") + "👉 " + linkOf(s) + "\n📲 My Kiez Berlin";
  }
  // 2026-12-14 (owner "UYGULA" 6): WhatsApp writes the status text over the lower part of the picture –
  // only 2 short lines (one language of the headline, max 70 chars + the link), so the card stays readable.
  function textOf(s) {
    var head = plain(s.headline), parts = head.split(" · ");
    if (parts.length === 2) head = tr() ? parts[0] : parts[1];
    if (head.length > 70) head = head.slice(0, 68).replace(/\s+\S*$/, "") + "…";
    return (head ? head + "\n" : "") + "👉 " + linkOf(s);
  }
  function mediaOf(s) {
    // what is on screen now: story-multi.js may show the n-th picture/video of an admin story
    var box = document.querySelector("#story-modal-overlay .story-content-view");
    var v = box && box.querySelector("video[src]"), i = box && box.querySelector("img[src]");
    var src = (v && v.getAttribute("src")) || (i && i.getAttribute("src")) || (s.isVideo ? s.videoUri : s.image) || "";
    return /^(\/|assets\/|https:\/\/mykiezberlin\.com\/)/.test(src) ? src : ""; // only own files (other sites block reading)
  }
  function say(msg) {
    var box = document.querySelector("#story-modal-overlay .story-viewer-box"); if (!box) return;
    var m = box.querySelector(".mk-wa-msg");
    if (!m) { box.insertAdjacentHTML("beforeend", '<div class="mk-wa-msg"></div>'); m = box.querySelector(".mk-wa-msg"); }
    m.textContent = msg; clearTimeout(say.t); say.t = setTimeout(function () { if (m) m.remove(); }, 6000);
  }
  function copy(t) {
    try { if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t); } catch (e) {}
    try { var a = document.createElement("textarea"); a.value = t; a.style.position = "fixed"; a.style.left = "-9999px"; document.body.appendChild(a); a.select(); document.execCommand("copy"); a.remove(); } catch (e) {}
    return Promise.resolve();
  }
  function fallback(text) {
    copy(text);
    say(tr() ? "Linkli yazı kopyalandı ✓ – WhatsApp açılıyor" : "Text mit Link kopiert ✓ – WhatsApp öffnet sich");
    window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener");
  }

  async function share(btn) {
    var s = current(); if (!s) return;
    try { isStoryPaused = true; } catch (e) {}
    var text = textOf(s), src = mediaOf(s);
    // in the My Kiez Berlin app the app's own share opens (picture + text) – see MainActivity / StoryViewer
    if (window.MkShare && typeof window.MkShare.story === "function") {
      try { window.MkShare.story(src ? new URL(src, location.href).href : "", text); return; } catch (e) {}
    }
    if (!src || !navigator.share || !navigator.canShare) { fallback(text); return; }
    btn.disabled = true; var old = btn.textContent; btn.textContent = "…";
    try {
      var res = await fetch(src); var blob = await res.blob();
      var type = blob.type || (/\.mp4/i.test(src) ? "video/mp4" : "image/jpeg");
      var ext = type.indexOf("video") === 0 ? "mp4" : type.indexOf("png") > 0 ? "png" : type.indexOf("webp") > 0 ? "webp" : "jpg";
      var file = new File([blob], "mykiezberlin-story." + ext, { type: type });
      copy(text); // WhatsApp sometimes drops the text with a video – then it can be pasted
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text: text });
        say(tr() ? "WhatsApp'ta „Durum“ seçin. Yazı da kopyalandı ✓" : "In WhatsApp „Status“ wählen. Text ist auch kopiert ✓");
      } else fallback(text);
    } catch (e) {
      if (!(e && e.name === "AbortError")) fallback(text);
    } finally { btn.disabled = false; btn.textContent = old; }
  }

  function setup() {
    var box = document.querySelector("#story-modal-overlay .story-viewer-box");
    if (!box || box.querySelector(".mk-wa-st")) return;
    var b = document.createElement("button");
    b.type = "button"; b.className = "mk-wa-st";
    b.textContent = tr() ? "🟢 WhatsApp Durum'da paylaş" : "🟢 In WhatsApp-Status teilen";
    b.addEventListener("click", function (ev) { ev.stopPropagation(); share(b); });
    box.appendChild(b);
  }

  var base = renderStorySlide;
  renderStorySlide = function () {
    var r = base.apply(this, arguments);
    try { setup(); } catch (e) {}
    return r;
  };
})();
