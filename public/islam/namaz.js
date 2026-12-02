// 2026-12-02 (owner "UYGULA" step 5): prayer times Berlin (Diyanet) + countdown + reminder while the page is open,
// Qibla compass, Berlin mosques (OpenStreetMap) with "near me" and route. Data: /assets/islam/namaz/berlin-YYYY.json,
// /api/namaz?y=YYYY (years without a static file), /assets/islam/camiler-berlin.json.
(function () {
  "use strict";
  var NAMES = ["İmsak", "Güneş", "Öğle", "İkindi", "Akşam", "Yatsı"];
  var KAABA = [21.4225, 39.8262], BERLIN = [52.52, 13.405];
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(id) { return document.getElementById(id); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  // Berlin date/time parts (the times are Berlin local time)
  function berlin(ms) {
    var p = {};
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date(ms)).forEach(function (x) { p[x.type] = x.value; });
    return { iso: p.year + "-" + p.month + "-" + p.day, sec: Number(p.hour) * 3600 + Number(p.minute) * 60 + Number(p.second) };
  }
  function isoAdd(iso, n) { return new Date(Date.parse(iso + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10); }
  var years = {};
  function year(y) {
    if (years[y]) return years[y];
    years[y] = fetch("/assets/islam/namaz/berlin-" + y + ".json").then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .catch(function () { return fetch("/api/namaz?y=" + y).then(function (r) { if (!r.ok) throw 0; return r.json(); }); })
      .catch(function () { return { gunler: {} }; });
    return years[y];
  }
  function day(iso) { return year(iso.slice(0, 4)).then(function (j) { return j.gunler[iso] || null; }); }
  var sec = function (hm) { var a = hm.split(":"); return Number(a[0]) * 3600 + Number(a[1]) * 60; };
  var fmt = function (s) { var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return (h ? h + " sa " : "") + m + " dk"; };

  // ---------- prayer times ----------
  var today = null, tomorrow = null, lastNext = "";
  function tick() {
    var b = berlin(Date.now()), t = today;
    if (!t) return;
    if (b.iso !== t.iso) return load(); // new day
    var next = -1;
    for (var i = 0; i < 6; i++) if (sec(t.v[i]) > b.sec) { next = i; break; }
    var left, label;
    if (next >= 0) { left = sec(t.v[next]) - b.sec; label = NAMES[next]; }
    else if (tomorrow) { left = 86400 - b.sec + sec(tomorrow.v[0]); label = "Yarın İmsak"; }
    Array.prototype.forEach.call(document.querySelectorAll("#namaz .vk"), function (el, i) { el.classList.toggle("next", i === next); });
    $("namaz-left").textContent = label ? label + " vaktine " + fmt(left) + " kaldı" : "";
    // reminder (page open): when a time comes in
    var cur = next === -1 ? 5 : next - 1;
    var key = t.iso + "-" + cur;
    if (cur >= 0 && lastNext && lastNext !== key && store("mk_ezan") === "1" && cur !== 1) notify(NAMES[cur] + " vakti girdi", "Berlin · " + t.v[cur]);
    lastNext = key;
  }
  function notify(title, body) {
    try { if (window.Notification && Notification.permission === "granted") new Notification(title, { body: body, icon: "/assets/images/mykiez_logo.png" }); } catch (e) {}
    try { var a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = 660; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(0.15, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 1.2); o.start(); o.stop(a.currentTime + 1.2); } catch (e) {}
  }
  function load() {
    var iso = berlin(Date.now()).iso;
    var list = []; for (var i = 0; i < 7; i++) list.push(isoAdd(iso, i));
    Promise.all(list.map(day)).then(function (ds) {
      if (!ds[0]) { $("namaz").innerHTML = '<p class="st">Bugünün vakitleri şu an yüklenemedi.</p>'; return; }
      today = { iso: iso, v: ds[0] }; tomorrow = ds[1] ? { v: ds[1] } : null;
      var on = store("mk_ezan") === "1";
      $("namaz").innerHTML = '<div class="box"><div class="kick">Berlin · ' + esc(ds[0][6]) + '</div><div class="vakit">' +
        NAMES.map(function (n, i) { return '<div class="vk"><small>' + n + "</small><b>" + esc(ds[0][i]) + "</b></div>"; }).join("") +
        '</div><p id="namaz-left" class="left"></p>' +
        '<button type="button" class="more" id="ezan-btn">' + (on ? "🔔 Vakit hatırlatıcı açık" : "🔕 Vakit girince haber ver") + "</button> " +
        '<button type="button" class="more" id="hafta-btn">7 günlük vakitler ▾</button>' +
        '<table class="cal" id="hafta" hidden>' + ds.map(function (d, k) {
          return d ? "<tr><td><b>" + esc(new Date(list[k] + "T12:00:00Z").toLocaleDateString("tr-TR", { day: "numeric", month: "short", weekday: "short", timeZone: "UTC" })) + "</b></td><td>" + d.slice(0, 6).map(esc).join(" · ") + "</td></tr>" : "";
        }).join("") + '</table><p class="st">Hatırlatıcı sadece bu sayfa açıkken çalışır. Cuma namazı öğle vaktinde kılınır; cemaat saatini camiye sorun.</p>' +
        '<div class="src">Kaynak: <a href="https://namazvakitleri.diyanet.gov.tr/tr-TR/11002/berlin-icin-namaz-vakti" target="_blank" rel="noopener">Diyanet İşleri Başkanlığı – Berlin namaz vakitleri</a></div></div>';
      $("hafta-btn").onclick = function () { $("hafta").hidden = !$("hafta").hidden; };
      $("ezan-btn").onclick = function () {
        var nowOn = store("mk_ezan") !== "1";
        store("mk_ezan", nowOn ? "1" : "0");
        this.textContent = nowOn ? "🔔 Vakit hatırlatıcı açık" : "🔕 Vakit girince haber ver";
        if (nowOn && window.Notification && Notification.permission === "default") Notification.requestPermission();
      };
      tick();
    });
  }
  load();
  setInterval(tick, 20000);

  // ---------- Qibla ----------
  function bearing(a, b) {
    var r = Math.PI / 180, f1 = a[0] * r, f2 = b[0] * r, dl = (b[1] - a[1]) * r;
    return (Math.atan2(Math.sin(dl) * Math.cos(f2), Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl)) / r + 360) % 360;
  }
  var DIRS = ["Kuzey", "Kuzeydoğu", "Doğu", "Güneydoğu", "Güney", "Güneybatı", "Batı", "Kuzeybatı"];
  var qibla = bearing(BERLIN, KAABA), heading = null;
  function paintQ() {
    var rot = heading == null ? qibla : qibla - heading;
    $("kible").innerHTML = '<div class="box" style="text-align:center"><svg viewBox="0 0 200 200" width="200" height="200" aria-label="Kıble pusulası">' +
      '<circle cx="100" cy="100" r="92" fill="#03140e" stroke="#d4af37" stroke-width="3"/>' +
      (heading == null ? '<text x="100" y="24" fill="#f0d682" font-size="16" text-anchor="middle">K</text>' : "") +
      '<g transform="rotate(' + rot.toFixed(1) + ' 100 100)"><path d="M100 22 L112 100 L100 92 L88 100 Z" fill="#d4af37"/><path d="M100 178 L112 100 L100 108 L88 100 Z" fill="#41584c"/><text x="100" y="48" font-size="18" text-anchor="middle">🕋</text></g></svg>' +
      '<p class="big"><b>Kıble yönü: ' + Math.round(qibla) + "°</b> (" + DIRS[Math.round(qibla / 45) % 8] + ")</p>" +
      '<p class="st">' + (heading == null ? "Kuzey yukarıdayken altın ok Kâbe'yi gösterir. Telefonda pusula için düğmeye basın." : "Telefonu düz tutun; altın ok Kâbe'yi gösterir. (Telefon pusulası yanılabilir, metal ve mıknatıstan uzak tutun.)") + "</p>" +
      '<button type="button" class="more" id="kible-btn">🧭 Pusulayı aç</button> <button type="button" class="more" id="kible-gps">📍 Konumuma göre</button></div>';
    $("kible-btn").onclick = startCompass;
    $("kible-gps").onclick = function () { if (navigator.geolocation) navigator.geolocation.getCurrentPosition(function (p) { qibla = bearing([p.coords.latitude, p.coords.longitude], KAABA); paintQ(); }); };
  }
  function onOri(e) {
    var h = e.webkitCompassHeading != null ? e.webkitCompassHeading : e.absolute && e.alpha != null ? 360 - e.alpha : null;
    if (h == null) return;
    heading = h;
    var g = document.querySelector("#kible svg g"); if (g) g.setAttribute("transform", "rotate(" + (qibla - heading).toFixed(1) + " 100 100)"); else paintQ();
  }
  function startCompass() {
    var go = function () { window.addEventListener("deviceorientationabsolute", onOri); window.addEventListener("deviceorientation", onOri); paintQ(); };
    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === "function") DeviceOrientationEvent.requestPermission().then(function (s) { if (s === "granted") go(); }).catch(function () {});
    else go();
  }
  paintQ();

  // ---------- mosques ----------
  var cam = [], pos = null;
  function dist(a, b) { var r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r, x = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) * Math.sin(dLo / 2); return 12742 * Math.asin(Math.sqrt(x)); }
  function paintC() {
    var q = ($("cami-q") && $("cami-q").value || "").toLocaleLowerCase("tr");
    var l = cam.filter(function (c) { return !q || (c.ad + " " + c.adres + " " + c.dernek).toLocaleLowerCase("tr").indexOf(q) >= 0; });
    if (pos) l = l.map(function (c) { return Object.assign({ km: dist(pos, [c.lat, c.lon]) }, c); }).sort(function (a, b) { return a.km - b.km; });
    $("cami-list").innerHTML = l.slice(0, pos ? 15 : 80).map(function (c) {
      return '<div class="r"><b>' + esc(c.ad) + (c.km != null ? ' <span class="st">· ' + c.km.toFixed(1) + " km</span>" : "") +
        '<span class="st" style="display:block">' + esc(c.adres || "adres OSM'de yok") + (c.dernek ? " · " + esc(c.dernek) : "") + "</span>" +
        (c.web ? '<a href="' + esc(c.web) + '" target="_blank" rel="noopener">' + esc(c.web.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")) + "</a>" : "") + "</b>" +
        '<a class="go" href="https://www.google.com/maps/dir/?api=1&destination=' + c.lat + "," + c.lon + '" target="_blank" rel="noopener">Yol tarifi</a></div>';
    }).join("") || '<p class="st">Bulunamadı.</p>';
  }
  fetch("/assets/islam/camiler-berlin.json").then(function (r) { return r.json(); }).then(function (j) {
    cam = j.camiler || [];
    $("camiler").innerHTML = '<div class="box"><input id="cami-q" placeholder="Cami adı veya semt ara (ör. Neukölln, Şehitlik)" class="q"> <button type="button" class="more" id="cami-near">📍 Yakınımdaki camiler</button>' +
      '<p class="st">' + cam.length + " cami · Kaynak: " + esc(j.kaynak) + ". Eksik veya yanlış bilgi için bize yazın.</p></div><div id=\"cami-list\"></div>";
    $("cami-q").oninput = paintC;
    $("cami-near").onclick = function () {
      if (!navigator.geolocation) return;
      this.textContent = "📍 konum alınıyor…";
      var btn = this;
      navigator.geolocation.getCurrentPosition(function (p) { pos = [p.coords.latitude, p.coords.longitude]; btn.textContent = "📍 Yakınımdakiler (en yakın 15)"; paintC(); },
        function () { btn.textContent = "📍 Konum izni verilmedi"; }, { timeout: 15000 });
    };
    paintC();
  }).catch(function () { $("camiler").innerHTML = '<p class="st">Cami listesi yüklenemedi.</p>'; });
})();
