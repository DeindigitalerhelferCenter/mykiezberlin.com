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
  // 2026-12-02 (owner "UYGULA"): the place of the prayer times – Berlin (Diyanet table) or the user's location / a typed city
  // (computed, see calc()). Saved on this device: localStorage mk_namaz_yer = {name, lat, lon, tz}.
  var PLACE = null;
  try { PLACE = JSON.parse(store("mk_namaz_yer") || "null"); } catch (e) { PLACE = null; }
  function distKm(a, b) { var r = Math.PI / 180, x = Math.sin((b[0] - a[0]) * r / 2), y = Math.sin((b[1] - a[1]) * r / 2); return 12742 * Math.asin(Math.sqrt(x * x + Math.cos(a[0] * r) * Math.cos(b[0] * r) * y * y)); }
  function isBerlin() { return !PLACE || distKm([PLACE.lat, PLACE.lon], [52.52, 13.405]) < 30; }
  function TZ() { return PLACE && PLACE.tz ? PLACE.tz : "Europe/Berlin"; }
  function placeName() { return PLACE && !isBerlin() ? PLACE.name : "Berlin"; }
  // local date/time parts at the place (still named "berlin" – it follows the chosen place)
  function berlin(ms) {
    var p = {};
    new Intl.DateTimeFormat("en-GB", { timeZone: TZ(), year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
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
  function dayBerlin(iso) { return year(iso.slice(0, 4)).then(function (j) { return j.gunler[iso] || null; }); }
  function day(iso) {
    if (isBerlin()) return dayBerlin(iso);
    // outside Berlin: computed times + the Hijri date of the Berlin table (same date in Europe)
    return dayBerlin(iso).then(function (b) { var t = calc(iso, PLACE.lat, PLACE.lon, TZ()); t.push(b ? b[6] : ""); return t; },
      function () { var t = calc(iso, PLACE.lat, PLACE.lon, TZ()); t.push(""); return t; });
  }
  // 2026-12-02: Diyanet-like calculation. Checked against the Diyanet Berlin table 2026 (365 days):
  // Güneş/Öğle/İkindi/Akşam ±2 min, İmsak ±6, Yatsı ±5 (high-latitude summer nights: twilight limited to a part of the night).
  function calc(iso, lat, lng, tz) {
    var d2r = Math.PI / 180, r2d = 180 / Math.PI, y = +iso.slice(0, 4), m = +iso.slice(5, 7), d = +iso.slice(8, 10);
    var off = (function () {
      var p = {}; new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hourCycle: "h23", day: "2-digit" }).formatToParts(new Date(Date.UTC(y, m - 1, d, 12))).forEach(function (x) { p[x.type] = x.value; });
      var h = Number(p.hour) - 12, dd = Number(p.day) - d; return h + (dd > 0 ? 24 : dd < 0 ? -24 : 0);
    })();
    var jd = Date.UTC(y, m - 1, d) / 86400000 + 2440587.5 - lng / 360 + 0.5, D = jd - 2451545.0;
    var g = (357.529 + 0.98560028 * D) % 360, q = (280.459 + 0.98564736 * D) % 360, L = (q + 1.915 * Math.sin(g * d2r) + 0.020 * Math.sin(2 * g * d2r)) % 360, e = 23.439 - 0.00000036 * D;
    var RA = Math.atan2(Math.cos(e * d2r) * Math.sin(L * d2r), Math.cos(L * d2r)) * r2d / 15, decl = Math.asin(Math.sin(e * d2r) * Math.sin(L * d2r)) * r2d;
    var EqT = q / 15 - ((RA + 24) % 24); EqT = ((EqT + 12) % 24 + 24) % 24 - 12;
    var noon = 12 - EqT - lng / 15 + off;
    function ha(a) { var v = (-Math.sin(a * d2r) - Math.sin(decl * d2r) * Math.sin(lat * d2r)) / (Math.cos(decl * d2r) * Math.cos(lat * d2r)); return v > 1 || v < -1 ? NaN : Math.acos(v) * r2d / 15; }
    var sr = noon - ha(0.833), ss = noon + ha(0.833), night = 24 - (ss - sr);
    // Diyanet: Türkiye 18° / 17° (checked: İstanbul), Europe 18° / 16° (checked: Berlin table)
    var inTR = lat > 35.8 && lat < 42.2 && lng > 25.6 && lng < 44.9;
    var fajr = noon - ha(18), isha = noon + ha(inTR ? 17 : 16);
    var high = Math.abs(lat) > 45; // the night-part limit only for high latitudes (Türkiye: pure angles)
    if (isNaN(fajr) || (high && fajr < sr - 0.2225 * night)) fajr = sr - 0.2225 * night;
    if (isNaN(isha) || (high && isha > ss + 0.2025 * night)) isha = ss + 0.2025 * night;
    var asr = noon + ha(-Math.atan(1 / (1 + Math.tan(Math.abs(lat - decl) * d2r))) * r2d);
    return [fajr, sr - 7 / 60, noon + 5 / 60, asr + 4 / 60, ss + 7 / 60, isha].map(function (h) {
      var mm = Math.round((((h % 24) + 24) % 24) * 60); return String(Math.floor(mm / 60) % 24).padStart(2, "0") + ":" + String(mm % 60).padStart(2, "0");
    });
  }
  window.mkNamazCalc = calc; // for checking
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
    if (cur >= 0 && lastNext && lastNext !== key && store("mk_ezan") === "1" && cur !== 1) notify(NAMES[cur] + " vakti girdi", placeName() + " · " + t.v[cur]);
    lastNext = key;
  }
  function notify(title, body) {
    try { if (window.Notification && Notification.permission === "granted") new Notification(title, { body: body, icon: "/assets/images/mykiez_logo.png" }); } catch (e) {}
    if (window.mkEzanPlay) { try { if (window.mkEzanPlay(title)) return; } catch (e) {} } // 2026-12-14: real ezan (ezan.js)
    try { var a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = 660; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(0.15, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 1.2); o.start(); o.stop(a.currentTime + 1.2); } catch (e) {}
  }
  function load() {
    var iso = berlin(Date.now()).iso;
    var list = []; for (var i = 0; i < 7; i++) list.push(isoAdd(iso, i));
    Promise.all(list.map(day)).then(function (ds) {
      if (!ds[0]) { $("namaz").innerHTML = '<p class="st">Bugünün vakitleri şu an yüklenemedi.</p>'; return; }
      today = { iso: iso, v: ds[0] }; tomorrow = ds[1] ? { v: ds[1] } : null;
      var on = store("mk_ezan") === "1";
      var calcd = !isBerlin();
      $("namaz").innerHTML = '<div class="box"><div class="kick">' + esc(placeName()) + (ds[0][6] ? " · " + esc(ds[0][6]) : "") + "</div>" +
        '<div class="yer"><button type="button" class="more" id="yer-gps">📍 Konumuma göre</button> <button type="button" class="more" id="yer-yaz">✏️ Şehir yaz</button>' +
        (PLACE ? ' <button type="button" class="more" id="yer-berlin">↺ Berlin (Diyanet)</button>' : "") +
        '<div id="yer-form" hidden><input id="yer-q" class="q" placeholder="Şehir adı (ör. Hamburg, Köln, Konya)" maxlength="60"><div id="yer-list"></div></div><span id="yer-st" class="st"></span></div>' +
        '<div class="vakit">' +
        NAMES.map(function (n, i) { return '<div class="vk"><small>' + n + "</small><b>" + esc(ds[0][i]) + "</b></div>"; }).join("") +
        '</div><p id="namaz-left" class="left"></p>' +
        '<button type="button" class="more" id="ezan-btn">' + (on ? "🔔 Vakit hatırlatıcı açık" : "🔕 Vakit girince haber ver") + "</button> " +
        '<button type="button" class="more" id="hafta-btn">7 günlük vakitler ▾</button>' +
        '<table class="cal" id="hafta" hidden>' + ds.map(function (d, k) {
          return d ? "<tr><td><b>" + esc(new Date(list[k] + "T12:00:00Z").toLocaleDateString("tr-TR", { day: "numeric", month: "short", weekday: "short", timeZone: "UTC" })) + "</b></td><td>" + d.slice(0, 6).map(esc).join(" · ") + "</td></tr>" : "";
        }).join("") + '</table><p class="st">Hatırlatıcı sadece bu sayfa açıkken çalışır. Cuma namazı öğle vaktinde kılınır; cemaat saatini camiye sorun.</p>' +
        (calcd ? '<div class="src">Vakitler hesaplandı (Diyanet yöntemine yakın, yaklaşık ±5 dk). Kesin vakit için bölgenizdeki camiye veya <a href="https://namazvakitleri.diyanet.gov.tr/" target="_blank" rel="noopener">Diyanet</a> sayfasına bakın.</div></div>'
          : '<div class="src">Kaynak: <a href="https://namazvakitleri.diyanet.gov.tr/tr-TR/11002/berlin-icin-namaz-vakti" target="_blank" rel="noopener">Diyanet İşleri Başkanlığı – Berlin namaz vakitleri</a></div></div>');
      bindPlace();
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
  // place buttons: location (device time zone) / typed city (Open-Meteo geocoding: only the typed name is sent) / back to Berlin
  function setPlace(p) {
    PLACE = p;
    try { if (p) localStorage.setItem("mk_namaz_yer", JSON.stringify(p)); else localStorage.removeItem("mk_namaz_yer"); } catch (e) {}
    lastNext = ""; load();
    if (typeof window.mkQiblaFor === "function") window.mkQiblaFor(p ? [p.lat, p.lon] : BERLIN);
  }
  function bindPlace() {
    var st = $("yer-st");
    $("yer-gps").onclick = function () {
      if (!navigator.geolocation) { st.textContent = " Konum desteklenmiyor."; return; }
      st.textContent = " Konum alınıyor…";
      navigator.geolocation.getCurrentPosition(function (pos) {
        var la = pos.coords.latitude, lo = pos.coords.longitude, tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Berlin";
        setPlace({ name: "Konumum (" + la.toFixed(2) + ", " + lo.toFixed(2) + ")", lat: la, lon: lo, tz: tz });
      }, function () { st.textContent = " Konum izni verilmedi – şehri elle yazabilirsiniz."; }, { timeout: 15000, maximumAge: 600000 });
    };
    $("yer-yaz").onclick = function () { $("yer-form").hidden = !$("yer-form").hidden; if (!$("yer-form").hidden) $("yer-q").focus(); };
    if ($("yer-berlin")) $("yer-berlin").onclick = function () { setPlace(null); };
    var tmr = null;
    $("yer-q").oninput = function () {
      var q = this.value.trim(); clearTimeout(tmr);
      if (q.length < 2) { $("yer-list").innerHTML = ""; return; }
      tmr = setTimeout(function () {
        fetch("https://geocoding-api.open-meteo.com/v1/search?count=6&language=tr&format=json&name=" + encodeURIComponent(q)).then(function (r) { return r.json(); }).then(function (j) {
          var res = (j && j.results) || [];
          $("yer-list").innerHTML = res.length ? res.map(function (x, i) { return '<button type="button" class="more" data-i="' + i + '">' + esc(x.name + (x.admin1 ? ", " + x.admin1 : "") + (x.country ? " · " + x.country : "")) + "</button>"; }).join(" ") : '<span class="st">Bulunamadı.</span>';
          Array.prototype.forEach.call($("yer-list").querySelectorAll("button[data-i]"), function (b) {
            b.onclick = function () { var x = res[Number(b.getAttribute("data-i"))]; setPlace({ name: x.name + (x.country_code ? " (" + x.country_code + ")" : ""), lat: x.latitude, lon: x.longitude, tz: x.timezone || "Europe/Berlin" }); };
          });
        }).catch(function () { $("yer-list").innerHTML = '<span class="st">Şehir araması şu an çalışmıyor.</span>'; });
      }, 350);
    };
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
  // 2026-12-02 (owner "UYGULA" 3): compass made safe for Android + iPhone:
  // - iPhone: webkitCompassHeading (+ webkitCompassAccuracy for the calibration hint); Android: only ABSOLUTE alpha
  //   (deviceorientationabsolute, or deviceorientation with absolute=true) – a relative alpha is never used (it would show a wrong way)
  // - phone sensors give MAGNETIC north -> + declination Berlin (+5.0° east, NOAA WMM 2025 for 2026) = true north, which the Kaaba bearing uses
  // - screen turned (landscape) -> + screen angle; values smoothed (circular mean); phone not flat (|beta| > 60°) -> "hold flat", arrow frozen
  // - no sensor values after 3 s (laptop, desktop, blocked) -> clear message, the fixed degree stays
  var DECL = 5.0, absSeen = false, gotAny = false, sx = null, sy = null, acc = null, tilt = false, aligned = false;
  function scrAngle() { return (screen.orientation && typeof screen.orientation.angle === "number") ? screen.orientation.angle : (typeof window.orientation === "number" ? window.orientation : 0); }
  function setMsg(t, warn) { var m = $("kible-msg"); if (m) { m.textContent = t; m.style.color = warn ? "#ffb4a2" : ""; } }
  function onOri(e) {
    var h = null;
    if (e.webkitCompassHeading != null && e.webkitCompassHeading >= 0) { h = e.webkitCompassHeading; acc = e.webkitCompassAccuracy; }
    else if (e.alpha != null && (e.type === "deviceorientationabsolute" || e.absolute === true)) {
      if (e.type === "deviceorientationabsolute") absSeen = true; else if (absSeen) return;
      h = 360 - e.alpha;
    }
    if (h == null) return;
    gotAny = true;
    tilt = e.beta != null && Math.abs(e.beta) > 60;
    if (tilt) { setMsg("Telefonu yere paralel, düz tutun – ok o zaman doğru gösterir.", true); return; }
    h = (h + DECL + scrAngle() + 720) % 360;
    var r = h * Math.PI / 180, k = sx == null ? 1 : 0.2; // smoothing
    sx = sx == null ? Math.cos(r) : sx + k * (Math.cos(r) - sx); sy = sy == null ? Math.sin(r) : sy + k * (Math.sin(r) - sy);
    heading = (Math.atan2(sy, sx) * 180 / Math.PI + 360) % 360;
    var g = document.querySelector("#kible svg g.arrow"), rose = document.querySelector("#kible svg g.rose");
    if (!g) { paintQ(); return; }
    var rot = ((qibla - heading) % 360 + 540) % 360 - 180;
    g.setAttribute("transform", "rotate(" + rot.toFixed(1) + " 100 100)");
    if (rose) rose.setAttribute("transform", "rotate(" + (-heading).toFixed(1) + " 100 100)");
    var now = Math.abs(rot) <= 4;
    if (now !== aligned) { aligned = now; var c = $("kible-ok"); if (c) c.hidden = !now; if (now && navigator.vibrate) navigator.vibrate(60); }
    if (acc != null && (acc < 0 || acc > 20)) setMsg("Pusula kalibre değil: telefonu havada birkaç kez 8 çizerek çevirin.", true);
    else setMsg("Telefonu düz tutun ve kendinizi altın ok yukarıyı gösterene kadar çevirin. Metal ve mıknatıslı kılıftan uzak tutun.", false);
  }
  function startCompass() {
    var go = function () {
      window.addEventListener("deviceorientationabsolute", onOri); window.addEventListener("deviceorientation", onOri);
      paintQ(); setMsg("Pusula başlatılıyor…", false);
      setTimeout(function () { if (!gotAny) setMsg("Bu cihaz pusula bilgisi vermiyor (bilgisayar / tablet sensörsüz ya da tarayıcı izin vermedi). Yukarıdaki derece ile yön bulun: Kuzey'den saat yönünde " + Math.round(qibla) + "°.", true); }, 3000);
    };
    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === "function")
      DeviceOrientationEvent.requestPermission().then(function (s) { if (s === "granted") go(); else setMsg("iPhone pusula iznini vermedi. Ayarlar › Safari › Hareket ve Yönelim erişimini açın.", true); })
        .catch(function () { setMsg("iPhone pusula iznini soramadı. Sayfayı yenileyip tekrar 'Pusulayı aç'a basın.", true); });
    else if (!window.DeviceOrientationEvent) setMsg("Bu tarayıcı pusula desteklemiyor.", true);
    else go();
  }
  // new drawing (only additions to the old one): rotating rose with N/E/S/W, arrow group, message line, "aligned" badge
  var paintOld = paintQ;
  paintQ = function () {
    paintOld();
    var box = document.querySelector("#kible .box"); if (!box) return;
    var on = heading != null;
    var rot = on ? ((qibla - heading) % 360 + 540) % 360 - 180 : qibla;
    box.querySelector("svg").outerHTML = '<svg viewBox="0 0 200 200" width="230" height="230" aria-label="Kıble pusulası" style="max-width:100%">' +
      '<defs><radialGradient id="kg" cx="50%" cy="45%"><stop offset="0" stop-color="#0f5a40"/><stop offset="1" stop-color="#03140e"/></radialGradient></defs>' +
      '<circle cx="100" cy="100" r="94" fill="url(#kg)" stroke="#d4af37" stroke-width="3"/>' +
      '<g class="rose" transform="rotate(' + (on ? -heading : 0).toFixed(1) + ' 100 100)">' +
      [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) { return '<line x1="100" y1="10" x2="100" y2="' + (a % 90 ? 16 : 20) + '" stroke="#d4af37" stroke-width="2" transform="rotate(' + a + ' 100 100)"/>'; }).join("") +
      '<text x="100" y="34" fill="#ff6b6b" font-size="15" font-weight="700" text-anchor="middle">K</text><text x="172" y="105" fill="#f0d682" font-size="13" text-anchor="middle">D</text>' +
      '<text x="100" y="178" fill="#f0d682" font-size="13" text-anchor="middle">G</text><text x="28" y="105" fill="#f0d682" font-size="13" text-anchor="middle">B</text></g>' +
      '<g class="arrow" transform="rotate(' + rot.toFixed(1) + ' 100 100)"><path d="M100 26 L113 100 L100 91 L87 100 Z" fill="#d4af37"/><path d="M100 174 L113 100 L100 109 L87 100 Z" fill="#41584c"/><text x="100" y="54" font-size="20" text-anchor="middle">🕋</text></g>' +
      '<circle cx="100" cy="100" r="5" fill="#f0d682"/>' + (on ? '<path d="M100 2 L106 12 L94 12 Z" fill="#ffffff"/>' : "") + "</svg>" +
      '<div id="kible-ok" class="greet" style="font-size:18px" hidden>✅ Kıble yönündesiniz</div><p id="kible-msg" class="st"></p>';
    if (on && aligned) $("kible-ok").hidden = false;
    var gps = $("kible-gps");
    if (gps) gps.onclick = function () {
      if (!navigator.geolocation) return setMsg("Konum desteklenmiyor.", true);
      setMsg("Konum alınıyor…", false);
      navigator.geolocation.getCurrentPosition(function (p) { qibla = bearing([p.coords.latitude, p.coords.longitude], KAABA); paintQ(); setMsg("Konumunuza göre hesaplandı: " + Math.round(qibla) + "°.", false); },
        function () { setMsg("Konum izni verilmedi – Berlin için " + Math.round(bearing(BERLIN, KAABA)) + "° kullanılıyor.", true); }, { enableHighAccuracy: true, timeout: 10000 });
    };
  };
  // 2026-12-02: qibla for the chosen prayer-time place (location / typed city)
  window.mkQiblaFor = function (pt) { qibla = bearing(pt, KAABA); paintQ(); };
  if (PLACE && !isBerlin()) qibla = bearing([PLACE.lat, PLACE.lon], KAABA);
  if (window.screen && screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener("change", function () { sx = sy = null; });
  window.addEventListener("orientationchange", function () { sx = sy = null; });
  // 2026-12-13 (owner "UYGULA" 1: "pusula yanlış yönü gösteriyor – sağa mı sola mı dönmeli, ok ile göster, kalibre etmeyi göster"):
  // - big turn hint under the compass: "➡ Sağa dönün 35°" / "⬅ Sola dönün 20°" / "✅ Kıble yönündesiniz"
  // - before the compass runs, the arrow does NOT follow the phone -> clear warning (this looked like a "wrong direction")
  // - "🔄 Kalibre et" shows the figure-8 movement; it opens by itself when the phone reports a bad compass
  // - in the My Kiez app (Android) the phone's own compass sensor is used (window.MkCompass bridge, app ≥ 1.77)
  window.mkNativeHeading = function (h, a, pitch) { onOri({ type: "native", webkitCompassHeading: h, webkitCompassAccuracy: a, beta: pitch }); };
  var startOld = startCompass;
  startCompass = function () {
    if (window.MkCompass && typeof window.MkCompass.start === "function") {
      try {
        window.MkCompass.start(); paintQ(); setMsg("Pusula başlatılıyor…", false);
        setTimeout(function () { if (!gotAny) { try { window.MkCompass.stop(); } catch (e) {} startOld(); } }, 2500);
        return;
      } catch (e) {}
    }
    startOld();
  };
  var kalOpen = false;
  function kalHtml() {
    return '<div id="kible-kal" class="box" style="margin-top:10px;text-align:center;background:#03140e">' +
      '<b style="color:#f0d682">🔄 Pusulayı kalibre etme</b>' +
      '<svg viewBox="0 0 160 90" width="220" height="124" aria-hidden="true" style="display:block;margin:6px auto;max-width:100%">' +
      '<path id="kal8" d="M80 45 C110 5 150 5 150 45 C150 85 110 85 80 45 C50 5 10 5 10 45 C10 85 50 85 80 45 Z" fill="none" stroke="#d4af37" stroke-width="2" stroke-dasharray="5 5"/>' +
      '<g><rect x="-9" y="-15" width="18" height="30" rx="4" fill="#faf7ee" stroke="#0b3d2e" stroke-width="2"/><circle cx="0" cy="10" r="2" fill="#0b3d2e"/>' +
      '<animateMotion dur="3s" repeatCount="indefinite" rotate="auto"><mpath href="#kal8"/></animateMotion></g></svg>' +
      '<p class="st" style="margin:0">Telefonu elinizde tutun ve havada <b>3–4 kez yatay bir 8</b> çizin (bileğinizi de çevirin). ' +
      'Metal eşyalardan, mıknatıslı kılıftan ve hoparlörden uzak durun. Sonra telefonu düz tutup tekrar bakın.</p></div>';
  }
  var paintTurnOld = paintQ;
  paintQ = function () {
    paintTurnOld();
    var box = document.querySelector("#kible .box"); if (!box || $("kible-don")) return;
    var svg = box.querySelector("svg");
    if (svg) svg.insertAdjacentHTML("afterend", '<div id="kible-don" style="font-size:20px;font-weight:800;margin:6px 0;min-height:30px"></div>');
    var btn = $("kible-gps");
    if (btn) btn.insertAdjacentHTML("afterend", ' <button type="button" class="more" id="kible-kal-btn">🔄 Kalibre et</button>');
    if ($("kible-kal-btn")) $("kible-kal-btn").onclick = function () { kalOpen = !kalOpen; var k = $("kible-kal"); if (k) k.remove(); if (kalOpen) box.insertAdjacentHTML("beforeend", kalHtml()); };
    if (kalOpen) box.insertAdjacentHTML("beforeend", kalHtml());
    if ($("kible-btn")) $("kible-btn").onclick = startCompass;
    turn();
  };
  var autoKal = false;
  function turn() {
    var d = $("kible-don"); if (!d) return;
    if (heading == null) {
      d.style.color = "#ffb4a2"; d.style.fontSize = "15px";
      d.textContent = "⚠ Ok şu an telefonunuzu takip etmiyor. Önce \"🧭 Pusulayı aç\"a basın.";
      return;
    }
    if (!tilt && qual() === 0) return; // 2026-12-14: bad compass -> warning text from the check below
    d.style.fontSize = "20px";
    if (tilt) { d.style.color = "#ffb4a2"; d.textContent = "📱 Telefonu düz tutun"; return; }
    var rot = ((qibla - heading) % 360 + 540) % 360 - 180, n = Math.round(Math.abs(rot));
    if (n <= 4) { d.style.color = "#7dffb0"; d.textContent = "✅ Kıble yönündesiniz"; }
    else if (rot > 0) { d.style.color = "#f0d682"; d.textContent = "Sağa dönün ➡ " + n + "°"; }
    else { d.style.color = "#f0d682"; d.textContent = "⬅ Sola dönün " + n + "°"; }
    if (!autoKal && acc != null && (acc < 0 || acc > 20) && !kalOpen) { autoKal = true; var b = $("kible-kal-btn"); if (b) b.click(); }
  }
  setInterval(turn, 200);
  // 2026-12-14 (owner "UYGULA": "hâlâ yanlış yön; kalibrasyon bitince haber vermeli"):
  // - app ≥ 1.78 also sends the magnetic field (µT) and its inclination; Berlin should be ~49.5 µT / about -68° (Android sign) (WMM 2025).
  //   S22 test showed ~36 µT with almost no vertical part = magnet/metal near the phone or not calibrated -> arrow greyed + warning
  // - calibration status in the box (❌ / 🟡 / ✅); good for 2 s after being bad -> "✅ Kalibrasyon tamamlandı", vibration, box closes
  // - compass switches itself off after 3 minutes or when the page is hidden (battery)
  // - "🗺 Haritada kontrol" = Google Qibla Finder (map line, needs no magnet sensor)
  var EXP_F = 49.5, EXP_I = -68, /* Android getInclination: field pointing down = negative (phone face up: Bz ≈ -45 µT) */ magF = null, magI = null, goodSince = 0, wasBad = false, kalDone = false, stopT = null;
  var nativeOld = window.mkNativeHeading;
  window.mkNativeHeading = function (h, a, pitch, field, incl) {
    if (field != null && field > 0) {
      magF = field; magI = incl;
      var df = Math.abs(field - EXP_F), di = incl == null ? 0 : Math.abs(incl - EXP_I); // sign matters: field must point DOWN in Berlin (+68°); upside-down field = magnet / no calibration
      a = (df < 8 && di < 12) ? 10 : (df < 16 && di < 22) ? 16 : -1;
    }
    nativeOld(h, a, pitch);
  };
  function qual() { if (acc == null) return null; return (acc < 0 || acc > 20) ? 0 : acc > 12 ? 1 : 2; }
  function stopCompass(why) {
    clearTimeout(stopT); stopT = null;
    try { if (window.MkCompass && window.MkCompass.stop) window.MkCompass.stop(); } catch (e) {}
    window.removeEventListener("deviceorientationabsolute", onOri); window.removeEventListener("deviceorientation", onOri);
    if (heading == null) return;
    heading = null; sx = sy = null; gotAny = false; absSeen = false; paintQ();
    setMsg(why || "Pusula pil tasarrufu için durdu. Tekrar bakmak için \"🧭 Pusulayı aç\"a basın.", false);
  }
  var startOld2 = startCompass;
  startCompass = function () { goodSince = 0; wasBad = false; kalDone = false; startOld2(); clearTimeout(stopT); stopT = setTimeout(function () { stopCompass(); }, 180000); };
  document.addEventListener("visibilitychange", function () { if (document.hidden) stopCompass("Sayfadan çıkıldığı için pusula durdu."); });
  var paintMapOld = paintQ;
  paintQ = function () {
    paintMapOld();
    var k = $("kible-kal-btn");
    if (k && !$("kible-map")) k.insertAdjacentHTML("afterend", ' <a class="more" id="kible-map" href="https://qiblafinder.withgoogle.com/intl/tr/" target="_blank" rel="noopener" style="display:inline-block;text-decoration:none">🗺 Haritada kontrol</a>');
  };
  function kalLine() {
    var box = $("kible-kal"); if (!box) return;
    var l = $("kal-durum");
    if (!l) { box.insertAdjacentHTML("afterbegin", '<div id="kal-durum" style="font-weight:800;font-size:16px;margin-bottom:6px"></div>'); l = $("kal-durum"); }
    var q = qual(), f = magF != null ? " · alan " + Math.round(magF) + " µT / eğim " + Math.round(magI || 0) + "° (olması gereken ≈ " + EXP_F.toFixed(0) + " µT / " + EXP_I + "°)" : "";
    if (heading == null) { l.style.color = "#b9cdc2"; l.textContent = "Önce \"🧭 Pusulayı aç\"a basın, sonra 8 çizin."; }
    else if (q == null) { l.style.color = "#b9cdc2"; l.textContent = "Bu tarayıcı kalibrasyon durumunu bildirmiyor – en doğru sonuç için My Kiez uygulaması veya 🗺 Haritada kontrol."; }
    else if (q === 0) { l.style.color = "#ffb4a2"; l.textContent = "Durum: ❌ kalibre değil" + f; }
    else if (q === 1) { l.style.color = "#f0d682"; l.textContent = "Durum: 🟡 neredeyse – devam edin" + f; }
    else { l.style.color = "#7dffb0"; l.textContent = "Durum: ✅ iyi" + f; }
  }
  setInterval(function () {
    if (heading == null) { kalLine(); return; }
    var q = qual(), now = Date.now();
    if (q === 0) { wasBad = true; kalDone = false; goodSince = 0; if (!kalOpen && !autoKal) { autoKal = true; var kb = $("kible-kal-btn"); if (kb) kb.click(); } }
    if (q === 2) { if (!goodSince) goodSince = now; } else if (q !== null) goodSince = 0;
    if (q === 2 && goodSince && now - goodSince > 2000 && (wasBad || kalOpen) && !kalDone) {
      kalDone = true; wasBad = false;
      if (navigator.vibrate) navigator.vibrate([80, 60, 80]);
      var d = $("kible-don"); if (d) d.insertAdjacentHTML("afterend", '<div id="kal-tamam" class="greet" style="font-size:18px">✅ Kalibrasyon tamamlandı</div>');
      setTimeout(function () { var t = $("kal-tamam"); if (t) t.remove(); }, 5000);
      setTimeout(function () { if (kalOpen) { var b = $("kible-kal-btn"); if (b) b.click(); } }, 2500);
    }
    kalLine();
    var g = document.querySelector("#kible svg g.arrow"); if (g) g.style.opacity = q === 0 ? "0.3" : "1";
    var dd = $("kible-don");
    if (dd && q === 0 && !tilt) {
      dd.style.color = "#ffb4a2"; dd.style.fontSize = "15px";
      dd.textContent = magF != null && (Math.abs(magF - EXP_F) > 16 || (magI != null && Math.abs(magI - EXP_I) > 22)) ? "⚠ Pusula yanlış ölçüyor (" + Math.round(magF) + " µT): mıknatıslı kılıf, kartlık, tutucu veya metal yakında. Çıkarın ve 8 çizin."
        : "⚠ Pusula güvenilmez – önce 8 çizerek kalibre edin.";
    }
  }, 300);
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
        // 2026-12-02 (owner "UYGULA" 4 → 1a): "Sokak görünümü" opens Google Street View in front of the mosque (free official Maps URL, no picture copied)
        '<span class="gos"><a class="go sv" href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=' + c.lat + "," + c.lon + '" target="_blank" rel="noopener">📷 Sokak görünümü</a>' +
        '<a class="go" href="https://www.google.com/maps/dir/?api=1&destination=' + c.lat + "," + c.lon + '" target="_blank" rel="noopener">Yol tarifi</a></span></div>';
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
