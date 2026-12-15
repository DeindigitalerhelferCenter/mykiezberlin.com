/* 2026-12-15 (owner "C (a)"): music / nature sounds / effects for stories.
   - Story form (users, sponsors) and admin planner: "🎵 Müzik / Efekt" select with ▶️ preview and volume.
   - Story viewer: the chosen sound plays while the story is open (🔊/🔇 button, choice remembered on this device).
   Only CC0 / public domain sounds from /api/music-list (files in /assets/music/). The sound is NOT inside the
   picture/video file – downloads and social media exports stay without music.
   Loaded after app.js / app-extended.js / story-folders.js (index.html) and after admin-planner.js (admin.html). */
(function () {
  "use strict";
  var list = null, loading = null, audio = null, playingId = "", preview = null;

  function tr() { return typeof currentLanguage !== "string" || currentLanguage.indexOf("tr") === 0; }
  function T(de, trk) { return tr() ? trk : de; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function muted() { try { return localStorage.getItem("mk_story_music_off") === "1"; } catch (e) { return false; } }
  function setMuted(v) { try { localStorage.setItem("mk_story_music_off", v ? "1" : "0"); } catch (e) {} }

  function load() {
    if (list) return Promise.resolve(list);
    if (!loading) loading = fetch("/api/music-list").then(function (r) { return r.ok ? r.json() : { items: [] }; })
      .then(function (d) { list = (d && d.items) || []; return list; }).catch(function () { list = []; return list; });
    return loading;
  }
  window.mkMusicList = load;

  var css = document.createElement("style");
  css.textContent =
    ".mk-music{display:flex;gap:6px;align-items:center;flex-wrap:wrap}" +
    ".mk-music select{flex:1;min-width:150px}" +
    ".mk-music .mk-music-play{border:0;border-radius:8px;padding:6px 10px;background:#1e293b;color:#fff;font-weight:700;cursor:pointer}" +
    ".mk-music .mk-music-vol{width:90px;flex:0 0 auto}" +
    ".mk-music-note{font-size:11px;opacity:.7;margin-top:3px}" +
    "#story-modal-overlay .mk-music-btn{position:absolute;left:12px;top:72px;z-index:9;border:0;border-radius:999px;padding:7px 12px;" +
    "background:rgba(0,0,0,.6);color:#fff;font-weight:800;font-size:13px;cursor:pointer;max-width:60%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}";
  document.head.appendChild(css);

  function optionsHtml(cur) {
    var groups = {}, order = [];
    (list || []).forEach(function (m) { if (!groups[m.catLabel]) { groups[m.catLabel] = []; order.push(m.catLabel); } groups[m.catLabel].push(m); });
    return '<option value="">' + esc(T("Keine Musik", "Müzik yok")) + "</option>" + order.map(function (g) {
      var label = g + (/^Doğa/.test(g) ? " – " + T("auch für religiöse Beiträge", "dini paylaşımlar için de") : "");
      return '<optgroup label="' + esc(label) + '">' + groups[g].map(function (m) {
        return '<option value="' + esc(m.id) + '"' + (cur === m.id ? " selected" : "") + ">" + esc(m.title) + " · " + esc(m.artist) + " (" + m.sec + " sn)</option>";
      }).join("") + "</optgroup>";
    }).join("");
  }
  function volHtml(cur) {
    var v = String(cur || "0.6");
    return [["0.3", "🔈 30%"], ["0.6", "🔉 60%"], ["1", "🔊 100%"]].map(function (o) { return '<option value="' + o[0] + '"' + (v === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("");
  }
  function stopPreview() { if (preview) { try { preview.pause(); } catch (e) {} preview = null; } }
  // ▶️ button next to a select: plays the chosen sound (max 15 s) at the chosen volume
  window.mkMusicPreview = function (selId, volId, btn) {
    var sel = document.getElementById(selId), vol = document.getElementById(volId);
    if (preview) { stopPreview(); if (btn) btn.textContent = "▶️"; return; }
    var m = (list || []).find(function (x) { return sel && x.id === sel.value; });
    if (!m) return;
    preview = new Audio(m.url); preview.volume = Number(vol && vol.value) || 0.6;
    preview.play().catch(function () {});
    if (btn) btn.textContent = "⏹️";
    var p = preview; setTimeout(function () { if (preview === p) { stopPreview(); if (btn) btn.textContent = "▶️"; } }, 15000);
    p.onended = function () { if (preview === p) { preview = null; if (btn) btn.textContent = "▶️"; } };
  };
  function pickerHtml(selId, volId, cur, vol, onSel, onVol) {
    return '<div class="mk-music"><select id="' + selId + '" class="form-control"' + (onSel ? ' onchange="' + onSel + '"' : "") + ">" + optionsHtml(cur) + "</select>" +
      '<button type="button" class="mk-music-play" onclick="mkMusicPreview(\'' + selId + "','" + volId + "',this)\">▶️</button>" +
      '<select id="' + volId + '" class="form-control mk-music-vol"' + (onVol ? ' onchange="' + onVol + '"' : "") + ">" + volHtml(vol) + "</select></div>";
  }

  // ---- user / sponsor story form (app-extended.js sends #new-story-music + #new-story-music-vol) ----
  function hookForm() {
    if (typeof openCreateStoryModal !== "function" || openCreateStoryModal.__mkMusic) return;
    var base = openCreateStoryModal;
    openCreateStoryModal = function () {
      var r = base.apply(this, arguments);
      load().then(function () {
        if (!list.length || document.getElementById("new-story-music")) return;
        var anchor = document.getElementById("new-story-category") || document.getElementById("new-story-kind");
        var group = anchor && anchor.closest(".form-group");
        if (!group) return;
        group.insertAdjacentHTML("afterend", '<div class="form-group"><label class="form-label">🎵 ' + esc(T("Musik / Effekt", "Müzik / Efekt")) + "</label>" +
          pickerHtml("new-story-music", "new-story-music-vol", "", "0.6") +
          '<div class="mk-music-note">' + esc(T("Freie Musik (CC0). Läuft beim Ansehen der Story mit.", "Ücretsiz müzik (CC0). Hikâye izlenirken çalar.")) + "</div></div>");
      });
      return r;
    };
    openCreateStoryModal.__mkMusic = true;
  }
  hookForm();

  // ---- admin planner rows (admin-planner.js calls mkMusicRowPicker(row) and sends row.music / row.music_vol) ----
  window.mkMusicRowPicker = function (row) {
    if (!list) { load().then(function () { if (typeof renderPlannerRows === "function") renderPlannerRows(); }); return ""; }
    if (!list.length) return "";
    return '<label style="display:grid;gap:2px;">🎵 Müzik / Efekt' +
      pickerHtml("planner-music-" + row.key, "planner-music-vol-" + row.key, row.music || "", row.music_vol || "0.6",
        "plannerSet(" + row.key + ", 'music', this.value)", "plannerSet(" + row.key + ", 'music_vol', this.value)") + "</label>";
  };

  // ---- story viewer ----
  function current() {
    try { return getStories().filter(function (s) { return s.status === "approved"; })[activeStoryIndex] || null; } catch (e) { return null; }
  }
  function stop() { if (audio) { try { audio.pause(); } catch (e) {} } audio = null; playingId = ""; }
  function button(s) {
    var box = document.querySelector("#story-modal-overlay .story-viewer-box");
    if (!box || box.querySelector(".mk-music-btn")) return;
    var b = document.createElement("button");
    b.className = "mk-music-btn"; b.type = "button";
    function label() { b.textContent = (muted() ? "🔇 " : "🔊 ") + s.music.title; }
    label();
    b.addEventListener("click", function (ev) {
      ev.stopPropagation(); setMuted(!muted()); label();
      if (muted()) stop(); else play(s);
    });
    box.appendChild(b);
  }
  function play(s) {
    if (muted()) return;
    if (audio && playingId === s.music.id + "|" + s.id) return;
    stop();
    audio = new Audio(s.music.url); audio.loop = true; audio.volume = Math.min(1, Math.max(0.1, Number(s.music.v) || 0.6));
    playingId = s.music.id + "|" + s.id;
    audio.play().catch(function () {});
  }
  function setup() {
    var s = current();
    if (!s || !s.music || !s.music.url) { stop(); return; }
    button(s); play(s);
  }
  if (typeof renderStorySlide === "function") {
    var baseRender = renderStorySlide;
    renderStorySlide = function () {
      var r = baseRender.apply(this, arguments);
      try { setup(); } catch (e) {}
      return r;
    };
  }
  if (typeof closeStoryViewer === "function") {
    var baseClose = closeStoryViewer;
    closeStoryViewer = function () { stop(); stopPreview(); return baseClose.apply(this, arguments); };
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden) { stop(); stopPreview(); } });
  // admin page: planner rows drawn before this file loaded get the music field now
  if (typeof renderPlannerRows === "function") load().then(function () { try { renderPlannerRows(); } catch (e) {} });
})();
