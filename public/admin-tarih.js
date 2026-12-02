/* 2026-12-02 (owner "UYGULA 2"): web admin card "📜 Tarihte Bugün" – choose a day, see the card, delete / bring back /
   change entries, add own entries, hide the story of that day, put an own picture instead of the card.
   Changes count for that calendar day every year (server: /api/admin-tarih, D1 tarih_edits). */
(function () {
  "use strict";
  var CARD = "background:#161b22;border:1px solid #30363d;border-radius:12px;padding:14px;margin-bottom:16px;color:#c9d1d9;font-size:13px";
  var BTN = "border:0;color:#fff;border-radius:8px;padding:6px 10px;cursor:pointer;font:inherit;font-size:12px;font-weight:700;margin:2px";
  var INP = "background:#0d1117;border:1px solid #30363d;color:#c9d1d9;border-radius:8px;padding:6px 8px;font:inherit;font-size:13px";
  var TYPES = { o: "Olay", d: "Doğum", v: "Vefat" };
  function token() { try { return sessionStorage.getItem("mykiez_admin_token_v1") || localStorage.getItem("mykiez_admin_session_v1") || ""; } catch (e) { return ""; } }
  function e(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var cur = null, day = "";
  function load(d) {
    return fetch("/api/admin-tarih" + (d ? "?d=" + d : ""), { headers: { "x-admin-token": token() }, cache: "no-store" }).then(function (r) { return r.json(); });
  }
  function post(body) {
    var isForm = body instanceof FormData;
    return fetch("/api/admin-tarih", { method: "POST", headers: isForm ? { "x-admin-token": token() } : { "content-type": "application/json", "x-admin-token": token() }, body: isForm ? body : JSON.stringify(body) })
      .then(function (r) { return r.json(); }).then(function (j) { if (j && j.day) { cur = j; paint(); } else alert("Fehler / Hata: " + (j && j.error)); });
  }
  function paint() {
    var b = document.getElementById("admin-tarih");
    if (!b || !cur || !cur.day) return;
    var d = cur.day;
    var rows = d.items.map(function (x) {
      var tag = x.hijri ? "HİCRÎ" : (TYPES[x.type] || "Olay");
      var st = x.deleted ? "opacity:.45;text-decoration:line-through" : "";
      return '<div style="border-top:1px solid #30363d;padding:6px 0;' + st + '" data-id="' + e(x.id) + '">' +
        "<b style=\"color:#f0d682\">" + e(x.year) + "</b> <small>[" + tag + (x.onCard ? " · kartta" : "") + (x.added ? " · eklendi" : "") + (x.edited ? " · düzeltildi" : "") + "]</small> " + e(x.text) +
        (x.url ? ' <a href="' + e(x.url) + '" target="_blank" rel="noopener" style="color:#58a6ff">kaynak</a>' : "") + "<br>" +
        (x.added ? '<button data-a="unadd" style="' + BTN + ';background:#da3633">🗑 Sil</button>'
          : x.deleted ? '<button data-a="undel" style="' + BTN + ';background:#238636">↩ Geri al</button>'
            : '<button data-a="del" style="' + BTN + ';background:#da3633">🗑 Sil</button>') +
        (!x.added && !x.deleted ? '<button data-a="edit" style="' + BTN + ';background:#1f6feb">✏️ Düzelt</button>' : "") +
        (x.edited ? '<button data-a="unedit" style="' + BTN + ';background:#6e7681">↩ Orijinal metin</button>' : "") + "</div>";
    }).join("");
    b.innerHTML = '<b style="font-size:15px;color:#fff">📜 Tarihte Bugün · İslam klasörü</b> <small style="color:#8b949e">(değişiklik her yıl bu takvim günü için geçerli)</small><br>' +
      '<input type="date" id="tb-d" value="' + e(d.iso) + '" style="' + INP + ';margin:8px 0"> <b>' + e(d.label) + "</b> · " + e(d.weekday) + (d.hijri ? " · " + e(d.hijri) : "") +
      (d.dini.length ? '<div style="color:#f0d682;margin:4px 0">' + d.dini.map(e).join("<br>") + "</div>" : "") +
      '<div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:8px"><div><a href="' + e(cur.card) + '" target="_blank" rel="noopener"><img src="' + e(cur.card) + '" style="width:180px;border-radius:10px;border:1px solid #30363d" alt="Kart"></a><br>' +
      (d.img ? '<button id="tb-noimg" style="' + BTN + ';background:#6e7681">Kendi resmimi kaldır</button>' : "") +
      '<label style="' + BTN + ';background:#8957e5;display:inline-block">🖼 Kendi resmim<input type="file" id="tb-file" accept="image/jpeg,image/png,image/webp" style="display:none"></label></div>' +
      '<div style="flex:1;min-width:260px">' + (d.hide ? '<div style="color:#f85149;font-weight:700">Bu günün story\'si GİZLİ.</div><button id="tb-unhide" style="' + BTN + ';background:#238636">👁 Tekrar göster</button>'
        : '<button id="tb-hide" style="' + BTN + ';background:#da3633">🙈 Bu günün story\'sini gizle</button>') +
      (cur.story ? '<div style="margin:6px 0"><small style="color:#8b949e">Story: </small>' + e(cur.story.headline) + "<br><small>" + e(cur.story.subtext) + "</small></div>" : '<div style="color:#8b949e;margin:6px 0">Bu gün story çıkmıyor.</div>') +
      rows +
      '<div style="border-top:1px solid #30363d;padding-top:8px;margin-top:6px"><b>➕ Kayıt ekle</b><br>' +
      '<input id="tb-y" placeholder="Yıl (ör. 1453)" style="' + INP + ';width:110px"> <select id="tb-t" style="' + INP + '"><option value="o">Olay</option><option value="v">Vefat</option><option value="d">Doğum</option></select><br>' +
      '<textarea id="tb-x" rows="2" placeholder="Metin" style="' + INP + ';width:100%;margin-top:4px"></textarea>' +
      '<input id="tb-u" placeholder="Kaynak linki (https://…)" style="' + INP + ';width:100%;margin-top:4px"><br><button id="tb-add" style="' + BTN + ';background:#238636;margin-top:4px">Ekle</button></div></div></div>' +
      mubarekHtml();
    document.getElementById("tb-d").onchange = function () { day = this.value; load(day).then(function (j) { cur = j; paint(); }); };
    var file = document.getElementById("tb-file");
    file.onchange = function () { if (!file.files[0]) return; var f = new FormData(); f.append("d", d.iso); f.append("file", file.files[0]); post(f); };
    var bind = function (id, body) { var el = document.getElementById(id); if (el) el.onclick = function () { post(body); }; };
    bind("tb-noimg", { d: d.iso, action: "noimg" }); bind("tb-hide", { d: d.iso, action: "hide" }); bind("tb-unhide", { d: d.iso, action: "unhide" });
    document.getElementById("tb-add").onclick = function () {
      var t = document.getElementById("tb-x").value.trim();
      if (!t) return;
      post({ d: d.iso, action: "add", year: document.getElementById("tb-y").value.trim(), type: document.getElementById("tb-t").value, text: t, url: document.getElementById("tb-u").value.trim() });
    };
    bindMubarek(b);
    Array.prototype.forEach.call(b.querySelectorAll("[data-a]"), function (btn) {
      btn.onclick = function () {
        var row = btn.closest("[data-id]"), id = row.getAttribute("data-id"), a = btn.getAttribute("data-a");
        if (a === "edit") {
          var old = (cur.day.items.filter(function (x) { return x.id === id; })[0] || {}).text || "";
          row.insertAdjacentHTML("beforeend", '<div><textarea rows="2" style="' + INP + ';width:100%">' + e(old) + '</textarea><button style="' + BTN + ';background:#238636">Kaydet</button></div>');
          var ta = row.querySelector("textarea"), ok = row.querySelector("div button");
          btn.disabled = true;
          ok.onclick = function () { post({ d: cur.day.iso, action: "edit", id: id, text: ta.value }); };
          return;
        }
        post({ d: cur.day.iso, action: a, id: id });
      };
    });
  }
  // 2026-12-02 (owner "UYGULA"): religious-day cards ("Mübarek gün") – own story card; texts changeable (every year)
  function mubarekHtml() {
    var up = (cur.upcoming || []).map(function (u) { return '<button data-go="' + e(u[0]) + '" style="' + BTN + ';background:#30363d">' + e(u[0].split("-").reverse().join(".")) + " · " + e(u[1]) + "</button>"; }).join("");
    var cards = (cur.mubarek || []).map(function (c) {
      return '<div data-mk="' + e(c.key) + '" style="display:flex;gap:14px;flex-wrap:wrap;border-top:1px solid #30363d;padding-top:10px;margin-top:10px">' +
        '<div><a href="' + e(c.card) + '" target="_blank" rel="noopener"><img src="' + e(c.card) + '" style="width:180px;border-radius:10px;border:1px solid #30363d;' + (c.hide ? "opacity:.35" : "") + '" alt="Kart"></a></div>' +
        '<div style="flex:1;min-width:260px"><b style="color:#f0d682">🌙 ' + e(c.ad) + "</b>" + (c.edited ? " <small>[düzeltildi]</small>" : "") + (c.hide ? ' <b style="color:#f85149">GİZLİ</b>' : "") +
        '<br><small style="color:#8b949e">Story: ' + e(c.story.headline) + " · " + e(c.story.subtext) + "</small>" +
        '<br><small>Tebrik</small><input data-f="tebrik" value="' + e(c.tebrik) + '" style="' + INP + ';width:100%">' +
        '<small>Ne oldu?</small><textarea data-f="nedir" rows="5" style="' + INP + ';width:100%">' + e(c.nedir) + "</textarea>" +
        '<small>Maneviyatı</small><textarea data-f="manevi" rows="4" style="' + INP + ';width:100%">' + e(c.manevi) + "</textarea>" +
        '<button data-m="m_edit" style="' + BTN + ';background:#238636">💾 Kaydet (her yıl)</button>' +
        (c.edited ? '<button data-m="m_unedit" style="' + BTN + ';background:#6e7681">↩ Orijinal metin</button>' : "") +
        (c.hide ? '<button data-m="m_unhide" style="' + BTN + ';background:#238636">👁 Tekrar göster</button>' : '<button data-m="m_hide" style="' + BTN + ';background:#da3633">🙈 Bu kartı gizle</button>') +
        ' <a href="' + e(c.url) + '" target="_blank" rel="noopener" style="color:#58a6ff">kaynak</a></div></div>';
    }).join("");
    return '<div style="border-top:2px solid #30363d;margin-top:14px;padding-top:10px"><b style="font-size:15px;color:#fff">🌙 Mübarek gün kartı</b> ' +
      '<small style="color:#8b949e">(Kandil, Bayram, Arefe … ayrı story; tarih Diyanet takviminden)</small><br>' +
      (cards || '<div style="color:#8b949e;margin:6px 0">Bu tarihte mübarek gün yok.</div>') +
      '<div style="margin-top:8px"><small style="color:#8b949e">Yaklaşan mübarek günler (tıkla → aç):</small><br>' + up + "</div></div>";
  }
  function bindMubarek(b) {
    Array.prototype.forEach.call(b.querySelectorAll("[data-go]"), function (x) {
      x.onclick = function () { day = x.getAttribute("data-go"); load(day).then(function (j) { cur = j; paint(); }); };
    });
    Array.prototype.forEach.call(b.querySelectorAll("[data-m]"), function (x) {
      x.onclick = function () {
        var box = x.closest("[data-mk]"), body = { d: cur.day.iso, action: x.getAttribute("data-m"), key: box.getAttribute("data-mk") };
        if (body.action === "m_edit") Array.prototype.forEach.call(box.querySelectorAll("[data-f]"), function (f) { body[f.getAttribute("data-f")] = f.value; });
        post(body);
      };
    });
  }
  function render() {
    if (!token()) return;
    var view = document.getElementById("admin-main-view");
    if (!view) return;
    load(day).then(function (j) {
      if (!j || j.error) return;
      cur = j;
      var b = document.getElementById("admin-tarih");
      if (!b) { b = document.createElement("div"); b.id = "admin-tarih"; b.style.cssText = CARD; view.appendChild(b); }
      paint();
    }).catch(function () {});
  }
  var base = window.renderAdminDashboard;
  if (typeof base === "function") {
    window.renderAdminDashboard = function () { var r = base.apply(this, arguments); setTimeout(render, 0); return r; };
  }
  setTimeout(render, 800);
})();
