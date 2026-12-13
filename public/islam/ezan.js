// 2026-12-14 (owner "UYGULA": "Kur'an-ı Kerim 26'daki sabah ezanı ve Alafasy ezan + duası – web sayfasına, çalışacak şekilde"):
// three ezan recordings (same files as the owner's Kur'an-ı Kerim 26 app) – listen any time, and the prayer-time reminder plays them.
// İmsak = Sabah ezanı (can be changed), other times = chosen ezan. Works while the page / app page is open.
(function () {
  var SES = {
    alafasy: { t: "Alafasy ezanı + ezan duası", f: "/assets/islam/ezan/ezan-alafasy-dua.mp3", d: "4:17" },
    genel: { t: "Genel ezan", f: "/assets/islam/ezan/ezan-genel.mp3", d: "3:06" },
    sabah: { t: "Sabah ezanı", f: "/assets/islam/ezan/ezan-sabah.mp3", d: "5:50" }
  };
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function $(id) { return document.getElementById(id); }
  var au = new Audio(); au.preload = "none"; var playing = null, unlocked = false;
  // browsers only allow sound after a first touch on the page -> unlock once with a silent start
  function unlock() {
    if (unlocked) return; unlocked = true;
    try { au.src = SES.genel.f; au.muted = true; var p = au.play(); if (p && p.then) p.then(function () { au.pause(); au.muted = false; au.currentTime = 0; }, function () { au.muted = false; unlocked = false; }); } catch (e) { unlocked = false; }
  }
  document.addEventListener("click", unlock, true); document.addEventListener("touchstart", unlock, true);
  function bar() {
    var b = $("ezan-bar");
    if (!playing) { if (b) b.remove(); paintRows(); return; }
    if (!b) {
      document.body.insertAdjacentHTML("beforeend", '<div id="ezan-bar" style="position:fixed;left:12px;right:12px;bottom:14px;z-index:9999;max-width:560px;margin:0 auto;display:flex;align-items:center;gap:10px;background:#0b3d2e;border:2px solid #d4af37;border-radius:16px;padding:10px 12px;box-shadow:0 8px 30px rgba(0,0,0,.5);color:#faf7ee">' +
        '<span style="font-size:22px">🕌</span><b id="ezan-bar-t" style="flex:1;font-size:14px"></b><button type="button" id="ezan-bar-x" style="background:#d4af37;color:#1b2a1f;border:0;border-radius:999px;padding:8px 14px;font-weight:800;cursor:pointer">■ Durdur</button></div>');
      $("ezan-bar-x").onclick = stop;
    }
    $("ezan-bar-t").textContent = playing.label;
    paintRows();
  }
  function play(key, label) {
    var s = SES[key]; if (!s) return false;
    var radio = $("player"); try { if (radio && !radio.paused) radio.pause(); } catch (e) {}
    au.muted = false; au.volume = vol() / 100; au.src = s.f; au.currentTime = 0;
    playing = { key: key, label: label || s.t }; bar();
    var p = au.play();
    if (p && p.catch) p.catch(function () { playing = null; bar(); beep(); var m = $("ezan-st"); if (m) m.textContent = "Tarayıcı sesi engelledi – sayfaya bir kez dokunun, sonra tekrar deneyin."; });
    return true;
  }
  function stop() { try { au.pause(); au.currentTime = 0; } catch (e) {} playing = null; bar(); }
  au.addEventListener("ended", function () { playing = null; bar(); });
  function beep() {
    try { var a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = 660; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(0.15, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 1.2); o.start(); o.stop(a.currentTime + 1.2); } catch (e) {}
  }
  // called by namaz.js when a prayer time comes in (title = "İmsak vakti girdi" …); true = handled (no beep)
  window.mkEzanPlay = function (title) {
    var imsak = /^İmsak/.test(title || "");
    var ch = imsak ? (store("mk_ezan_sabah") || "sabah") : (store("mk_ezan_ses") || "alafasy");
    if (ch === "sessiz") return true;
    if (ch === "bip") return false;
    return play(ch, (title || "Ezan") + " · " + SES[ch].t);
  };
  function opt(sel, list) { return list.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === sel ? " selected" : "") + ">" + o[1] + "</option>"; }).join(""); }
  // 2026-12-14 (owner): window closed by default; the two settings big, the three recordings small; own volume (default 50 %)
  function vol() { var v = Number(store("mk_ezan_vol")); return isFinite(v) && v > 0 && v <= 100 ? v : 50; }
  au.volume = vol() / 100;
  function paintRows() {
    var r = $("ezan-rows"); if (!r) return;
    r.innerHTML = ["alafasy", "sabah", "genel"].map(function (k) {
      var on = playing && playing.key === k;
      return '<button type="button" class="ez-mini' + (on ? " on" : "") + '" data-ez="' + k + '">' + (on ? "■ " : "▶ ") + SES[k].t.replace(" + ezan duası", " + dua") + ' <small>' + SES[k].d + "</small></button>";
    }).join("");
    Array.prototype.forEach.call(r.querySelectorAll("button[data-ez]"), function (b) {
      b.onclick = function () { var k = b.getAttribute("data-ez"); if (playing && playing.key === k) stop(); else play(k); };
    });
  }
  function paint() {
    var nb = $("namaz"); if (!nb || $("ezan-box") || !nb.querySelector(".box")) return;
    var ses = store("mk_ezan_ses") || "alafasy", sab = store("mk_ezan_sabah") || "sabah", v = vol();
    var L1 = [["alafasy", "Alafasy ezanı + dua"], ["genel", "Genel ezan"], ["sabah", "Sabah ezanı"], ["bip", "Sadece kısa ses"], ["sessiz", "Sessiz (sadece bildirim)"]];
    var L2 = [["sabah", "Sabah ezanı"], ["alafasy", "Alafasy ezanı + dua"], ["genel", "Genel ezan"], ["bip", "Sadece kısa ses"], ["sessiz", "Sessiz (sadece bildirim)"]];
    nb.insertAdjacentHTML("beforeend",
      '<style>#ezan-box summary{cursor:pointer;font-weight:800;color:#f0d682;font-size:16px;list-style:none;display:flex;align-items:center;gap:8px}' +
      '#ezan-box summary::-webkit-details-marker{display:none}#ezan-box summary:after{content:"▾";margin-left:auto}#ezan-box[open] summary:after{content:"▴"}' +
      '#ezan-box .ez-set{display:block;margin-top:14px;font-weight:700;font-size:15px;color:#faf7ee}' +
      '#ezan-box .ez-set select{display:block;width:100%;margin-top:6px;min-height:52px;font-size:17px;font-weight:700;border-radius:14px;padding:8px 12px;background:#03140e;color:#faf7ee;border:2px solid #d4af37}' +
      '#ezan-box .ez-vol{display:flex;align-items:center;gap:10px;margin-top:6px}#ezan-box .ez-vol input{flex:1;height:36px;accent-color:#d4af37}#ezan-box .ez-vol b{min-width:52px;text-align:right;color:#f0d682;font-size:17px}' +
      '#ezan-box .ez-mini{background:transparent;color:#f0d682;border:1px solid rgba(212,175,55,.6);border-radius:999px;padding:5px 10px;font-size:12px;margin:4px 4px 0 0;cursor:pointer}' +
      '#ezan-box .ez-mini.on{background:#d4af37;color:#1b2a1f}#ezan-box .ez-mini small{opacity:.75}</style>' +
      '<details class="box" id="ezan-box"><summary>🔊 Ezan sesleri ve ayarları</summary>' +
      '<label class="ez-set">🕰 Vakit girince (Öğle, İkindi, Akşam, Yatsı)<select id="ezan-ses">' + opt(ses, L1) + "</select></label>" +
      '<label class="ez-set">🌅 İmsak (sabah) vaktinde<select id="ezan-sabah">' + opt(sab, L2) + "</select></label>" +
      '<div class="ez-set">🔉 Ezan ses seviyesi<div class="ez-vol"><span>🔈</span><input type="range" id="ezan-vol" min="5" max="100" step="5" value="' + v + '" aria-label="Ezan ses seviyesi"><span>🔊</span><b id="ezan-vol-v">%' + v + "</b></div></div>" +
      '<div class="ez-set" style="font-weight:600;font-size:13px;color:#b9cdc2">Dinle:<div id="ezan-rows"></div></div>' +
      '<p class="st" id="ezan-st" style="margin:10px 0 0">Ezanın vaktinde okunması için yukarıdaki <b>🔔 hatırlatıcı açık</b> olmalı ve bu sayfa açık kalmalı. Telefonun medya sesi de açık olsun.</p></details>');
    $("ezan-ses").onchange = function () { store("mk_ezan_ses", this.value); };
    $("ezan-sabah").onchange = function () { store("mk_ezan_sabah", this.value); };
    $("ezan-vol").oninput = function () { var x = Number(this.value); store("mk_ezan_vol", String(x)); au.volume = x / 100; $("ezan-vol-v").textContent = "%" + x; };
    paintRows();
  }
  var nb = document.getElementById("namaz");
  if (nb && window.MutationObserver) new MutationObserver(paint).observe(nb, { childList: true });
  paint();
})();
