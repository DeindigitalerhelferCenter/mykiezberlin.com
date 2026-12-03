// 2026-12-03 (owner: "radyolar donuyor, 10-15 sn sonra duruyor – kullanıcı kapatana kadar çalsın"):
// keeps the chosen radio playing until the user presses ■ – on /radyo/ and /islam/.
// - watchdog every 3 s: the radio row is "on" (user wants it) but the sound does not move for 8 s, or the stream ended / failed
//   -> reconnect (same as ■ then ▶: new connection, new HLS player). Waits 2, 4, 8 … max. 15 s between tries, never gives up.
// - Media Session: station name + logo on the lock screen / notification, play / pause / stop buttons there.
// Server test 03.12.2026: all German streams sent sound 40 s without a break – the stops came from the connection on the phone.
(function () {
  "use strict";
  var audio = document.getElementById("player"), list = document.getElementById("list");
  if (!audio || !list) return;
  var lastT = -1, still = 0, tries = 0, waitUntil = 0, startedAt = 0, curName = "";
  function row() { return list.querySelector(".r.on"); }
  function btn(r) { return r && r.querySelector("button[data-i]"); }
  function status(r, txt) { var b = btn(r); if (!b) return; var s = document.getElementById("s" + b.getAttribute("data-i")); if (s) s.textContent = txt; }
  function reconnect(r, why) {
    var b = btn(r); if (!b) return;
    tries++; var wait = Math.min(15000, 2000 * Math.pow(2, Math.min(tries - 1, 3)));
    waitUntil = Date.now() + wait; still = 0; lastT = -1;
    b.click(); // ■ stop
    setTimeout(function () { if (!row()) { b.click(); status(row(), " · yeniden bağlanıyor…"); } }, 400); // ▶ again (only if the user did not choose another one)
    try { console.log("[radyo] reconnect", why, tries); } catch (e) {}
  }
  setInterval(function () {
    var r = row();
    if (!r) { tries = 0; lastT = -1; still = 0; return; } // user stopped it
    var name = (r.querySelector("b") || {}).firstChild; name = name && name.nodeValue ? name.nodeValue.trim() : "";
    if (name !== curName) { curName = name; startedAt = Date.now(); tries = 0; lastT = -1; still = 0; session(r, name); }
    if (Date.now() < waitUntil || Date.now() - startedAt < 12000) return; // connecting
    var t = audio.currentTime;
    if (!audio.paused && t > lastT + 0.5) { lastT = t; still = 0; if (tries) { tries = 0; status(r, " · canlı ●"); } return; }
    still += 3;
    if (audio.paused || audio.ended || audio.error || still >= 8) reconnect(r, audio.error ? "error" : audio.ended ? "ended" : audio.paused ? "paused" : "stall");
  }, 3000);
  // a pause that the USER did not make (system / network) is also repaired by the watchdog; the lock-screen buttons:
  function session(r, name) {
    if (!("mediaSession" in navigator)) return;
    var img = r.querySelector(".rb img");
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: name, artist: "My Kiez Berlin · Radyo", artwork: [{ src: img ? img.src : "/assets/images/mykiez_logo.png", sizes: "256x256" }] });
      navigator.mediaSession.setActionHandler("play", function () { var x = row(); if (x) audio.play().catch(function () { reconnect(x, "play"); }); });
      navigator.mediaSession.setActionHandler("pause", function () { var b = btn(row()); if (b) b.click(); });
      navigator.mediaSession.setActionHandler("stop", function () { var b = btn(row()); if (b) b.click(); });
    } catch (e) {}
  }
})();
