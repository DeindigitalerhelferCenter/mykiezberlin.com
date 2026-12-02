/* 2026-12-02 (owner "UYGULA" step 4): web admin card "🕊 Vefat ilanları" – approve / reject / edit / delete.
   On approval the black-framed card (1080x1920) is drawn HERE in the browser (canvas) and uploaded – no CPU on the server.
   Server: /api/admin-vefat. Public: İslam page (7 days) + story (3 days). */
(function () {
  "use strict";
  var CARD = "background:#161b22;border:1px solid #30363d;border-radius:12px;padding:14px;margin-bottom:16px;color:#c9d1d9;font-size:13px";
  var BTN = "border:0;color:#fff;border-radius:8px;padding:6px 10px;cursor:pointer;font:inherit;font-size:12px;font-weight:700;margin:2px";
  var INP = "background:#0d1117;border:1px solid #30363d;color:#c9d1d9;border-radius:8px;padding:6px 8px;font:inherit;font-size:13px;width:100%;margin:2px 0";
  var TZ = { tr: "Başımız sağ olsun.", ar: "إِنَّا لِلّٰهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ", ok: "İnnâ lillâhi ve innâ ileyhi râciûn", dua: "Allah rahmet eylesin, mekânı cennet olsun.", mk: "My Kiez Berlin olarak ailesine ve yakınlarına başsağlığı dileriz." };
  function token() { try { return sessionStorage.getItem("mykiez_admin_token_v1") || localStorage.getItem("mykiez_admin_session_v1") || ""; } catch (e) { return ""; } }
  function e(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var items = [];
  function load() { return fetch("/api/admin-vefat", { headers: { "x-admin-token": token() }, cache: "no-store" }).then(function (r) { return r.json(); }); }
  function post(body) {
    var isForm = body instanceof FormData;
    return fetch("/api/admin-vefat", { method: "POST", headers: isForm ? { "x-admin-token": token() } : { "content-type": "application/json", "x-admin-token": token() }, body: isForm ? body : JSON.stringify(body) })
      .then(function (r) { return r.json(); }).then(function (j) { if (!j || !j.ok) alert("Hata: " + (j && j.error)); return render(); });
  }
  function img(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); }
  var fontReady = null;
  function arabicFont() {
    if (!fontReady) fontReady = (typeof FontFace === "function" ? new FontFace("MKAmiri", "url(/assets/fonts/amiri-arabic.ttf)").load().then(function (f) { document.fonts.add(f); }) : Promise.resolve()).catch(function () {});
    return fontReady;
  }
  function wrap(ctx, text, maxW) {
    var words = String(text || "").split(/\s+/).filter(Boolean), lines = [], cur = "";
    words.forEach(function (w) { var n = cur ? cur + " " + w : w; if (cur && ctx.measureText(n).width > maxW) { lines.push(cur); cur = w; } else cur = n; });
    if (cur) lines.push(cur);
    return lines;
  }
  /** draw the black-framed card -> PNG Blob */
  function drawCard(v) {
    var W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H;
    var x = c.getContext("2d");
    return Promise.all([arabicFont(), v.photo ? img(v.photo).catch(function () { return null; }) : null, img("/assets/images/mykiez_logo.png").catch(function () { return null; })]).then(function (r) {
      var photo = r[1], logo = r[2], F = "'Segoe UI', Roboto, 'Noto Sans', Arial, sans-serif";
      x.fillStyle = "#0a0a0a"; x.fillRect(0, 0, W, H);
      x.strokeStyle = "#e8e8e8"; x.lineWidth = 6; x.strokeRect(40, 40, W - 80, H - 80);
      x.strokeStyle = "#6b6b6b"; x.lineWidth = 2; x.strokeRect(62, 62, W - 124, H - 124);
      // black mourning ribbon in the corner
      x.save(); x.translate(W - 62, 62); x.rotate(Math.PI / 4); x.fillStyle = "#000"; x.fillRect(-170, 40, 340, 46); x.strokeStyle = "#555"; x.lineWidth = 2; x.strokeRect(-170, 40, 340, 46); x.restore();
      x.textAlign = "center"; x.fillStyle = "#cfcfcf"; x.font = "600 40px " + F; x.fillText("VEFAT İLANI", W / 2, 150);
      x.fillStyle = "#fff"; x.font = "64px MKAmiri, serif"; x.fillText(TZ.ar, W / 2, 245);
      var y = 300;
      if (photo) {
        var pw = 460, ph = 560, px = (W - pw) / 2, py = y, s = Math.max(pw / photo.width, ph / photo.height);
        x.save(); x.beginPath(); x.rect(px, py, pw, ph); x.clip();
        x.filter = "grayscale(100%)"; x.drawImage(photo, px + (pw - photo.width * s) / 2, py + (ph - photo.height * s) / 2, photo.width * s, photo.height * s); x.filter = "none"; x.restore();
        x.strokeStyle = "#000"; x.lineWidth = 18; x.strokeRect(px - 9, py - 9, pw + 18, ph + 18);
        x.strokeStyle = "#bdbdbd"; x.lineWidth = 3; x.strokeRect(px - 20, py - 20, pw + 40, ph + 40);
        y = py + ph + 90;
      } else y = 640; // no photo: text in the middle
      x.fillStyle = "#ffffff"; x.font = "700 70px " + F;
      wrap(x, v.name, W - 200).forEach(function (l) { x.fillText(l, W / 2, y); y += 82; });
      x.fillStyle = "#cfcfcf"; x.font = "38px " + F;
      var age = /^\d+$/.test(String(v.age || "").trim()) ? v.age.trim() + " yaşında" : v.age || "";
      var sub = (age ? age + ", " : "") + (v.died_on ? v.died_on + " tarihinde vefat etmiştir." : "vefat etmiştir.");
      wrap(x, sub, W - 200).forEach(function (l) { x.fillText(l, W / 2, y); y += 50; });
      y += 20; x.strokeStyle = "#8a8a8a"; x.lineWidth = 2; x.beginPath(); x.moveTo(380, y); x.lineTo(700, y); x.stroke(); y += 60;
      x.fillStyle = "#e6e6e6"; x.font = "36px " + F;
      [v.cenaze ? "Cenaze namazı: " + v.cenaze : "", v.defin ? "Defin: " + v.defin : "", v.note || ""].filter(Boolean).forEach(function (t) {
        wrap(x, t, W - 220).forEach(function (l) { if (y < H - 420) { x.fillText(l, W / 2, y); y += 48; } }); y += 14;
      });
      // condolence (always the same, automatic)
      var by = Math.max(y + 30, H - 400);
      x.fillStyle = "#ffffff"; x.font = "700 50px " + F; x.fillText(TZ.tr, W / 2, by);
      x.fillStyle = "#d0d0d0"; x.font = "italic 32px " + F; x.fillText(TZ.ok, W / 2, by + 52);
      x.fillStyle = "#e0e0e0"; x.font = "32px " + F; x.fillText(TZ.dua, W / 2, by + 110);
      wrap(x, TZ.mk, W - 200).forEach(function (l, i) { x.fillText(l, W / 2, by + 158 + i * 42); });
      if (logo) { x.globalAlpha = 0.9; x.fillStyle = "#f2f2f2"; x.beginPath(); x.arc(W / 2 - 230, H - 118, 34, 0, 7); x.fill(); x.drawImage(logo, W / 2 - 262, H - 150, 64, 64); x.globalAlpha = 1; }
      x.fillStyle = "#bdbdbd"; x.font = "600 32px " + F; x.fillText("mykiezberlin.com · İslam", W / 2 + 20, H - 108);
      return new Promise(function (ok) { c.toBlob(ok, "image/png"); });
    });
  }
  window.mkVefatDraw = drawCard; // for checking the drawing (no data, no upload)
  function approve(v) {
    return drawCard(v).then(function (blob) { var f = new FormData(); f.append("id", v.id); f.append("action", "approve"); f.append("card", blob, "kart.png"); return post(f); });
  }
  function paint() {
    var b = document.getElementById("admin-vefat");
    var ST = { pending: ["#d29922", "ONAY BEKLİYOR"], approved: ["#238636", "YAYINDA"], rejected: ["#6e7681", "REDDEDİLDİ"] };
    b.innerHTML = '<b style="font-size:15px;color:#fff">🕊 Vefat ilanları</b> <small style="color:#8b949e">(gönderen 3 veya 7 gün seçer – İslam sayfası + story; kart onayda burada çizilir; yayındaki ilanda foto değişince kart kendiliğinden yenilenir)</small>' +
      (items.length ? "" : '<div style="color:#8b949e;margin-top:8px">Henüz ilan yok.</div>') +
      items.map(function (v) {
        var st = ST[v.status] || ["#6e7681", v.status];
        return '<div data-id="' + e(v.id) + '" style="border-top:1px solid #30363d;margin-top:10px;padding-top:10px;display:flex;gap:12px;flex-wrap:wrap">' +
          '<div>' + (v.card ? '<a href="' + e(v.card) + '" target="_blank" rel="noopener"><img src="' + e(v.card) + '" style="width:130px;border-radius:8px;border:1px solid #30363d" alt=""></a>' : v.photo ? '<img src="' + e(v.photo) + '" style="width:130px;border-radius:8px" alt="">' : '<div style="width:130px;height:90px;border:1px dashed #30363d;border-radius:8px;display:flex;align-items:center;justify-content:center;color:#8b949e">foto yok</div>') + "</div>" +
          '<div style="flex:1;min-width:260px"><span style="background:' + st[0] + ';color:#fff;border-radius:6px;padding:2px 6px;font-size:11px;font-weight:700">' + st[1] + "</span> " +
          '<small style="color:#8b949e">Gönderen: ' + e(v.sender) + " · " + e(v.contact) + " · " + new Date(v.created_at).toLocaleString("tr-TR") + "</small>" +
          '<input data-f="name" value="' + e(v.name) + '" placeholder="Ad Soyad" style="' + INP + '">' +
          '<input data-f="age" value="' + e(v.age) + '" placeholder="Yaş" style="' + INP + ';width:30%"> <input data-f="died_on" value="' + e(v.died_on) + '" placeholder="Vefat tarihi" style="' + INP + ';width:65%">' +
          '<input data-f="cenaze" value="' + e(v.cenaze) + '" placeholder="Cenaze namazı (yer, saat)" style="' + INP + '">' +
          '<input data-f="defin" value="' + e(v.defin) + '" placeholder="Defin yeri" style="' + INP + '">' +
          '<input data-f="note" value="' + e(v.note) + '" placeholder="Not" style="' + INP + '">' +
          // 2026-12-02 (owner "UYGULA" 5): days (3/7), new photo / remove photo
          '<label style="color:#8b949e">Süre: <select data-f="days" style="' + INP + ';width:auto"><option value="3"' + (v.days == 3 ? " selected" : "") + '>3 gün</option><option value="7"' + (v.days != 3 ? " selected" : "") + ">7 gün</option></select></label> " +
          '<label style="color:#8b949e">Yeni foto: <input type="file" data-photo accept="image/jpeg,image/png,image/webp" style="font-size:12px;max-width:210px"></label>' +
          '<button data-a="photo" style="' + BTN + ';background:#1f6feb">📷 Fotoğrafı değiştir</button>' + (v.photo ? '<button data-a="photo_remove" style="' + BTN + ';background:#6e7681">Fotoğrafı kaldır</button>' : "") + "<br>" +
          '<button data-a="approve" style="' + BTN + ';background:#238636">✅ ' + (v.status === "approved" ? "Kaydet + kartı yenile" : "Kaydet + Onayla (yayınla)") + "</button>" +
          (v.status !== "rejected" ? '<button data-a="reject" style="' + BTN + ';background:#d29922">⛔ Reddet</button>' : "") +
          '<button data-a="delete" style="' + BTN + ';background:#da3633">🗑 Sil</button></div></div>';
      }).join("");
    Array.prototype.forEach.call(b.querySelectorAll("[data-a]"), function (btn) {
      btn.onclick = function () {
        var row = btn.closest("[data-id]"), id = row.getAttribute("data-id"), a = btn.getAttribute("data-a");
        var v = items.filter(function (x) { return x.id === id; })[0]; if (!v) return;
        var edit = { id: id, action: "edit" };
        Array.prototype.forEach.call(row.querySelectorAll("[data-f]"), function (f) { edit[f.getAttribute("data-f")] = f.value.trim(); });
        btn.disabled = true; btn.textContent = "…";
        if (a === "photo") {
          var fi = row.querySelector("[data-photo]"), file = fi && fi.files && fi.files[0];
          if (!file) { alert("Önce yeni fotoğrafı seçin."); return render(); }
          var fd = new FormData(); fd.append("id", id); fd.append("action", "photo"); fd.append("photo", file);
          post(edit).then(function () { return post(fd); }).then(function () { var nv = items.filter(function (x) { return x.id === id; })[0]; if (nv && nv.status === "approved") return approve(nv); });
          return;
        }
        if (a === "photo_remove") { post(edit).then(function () { return post({ id: id, action: "photo_remove" }); }).then(function () { var nv = items.filter(function (x) { return x.id === id; })[0]; if (nv && nv.status === "approved") return approve(nv); }); return; }
        if (a === "approve") post(edit).then(function () { var nv = items.filter(function (x) { return x.id === id; })[0] || v; return approve(nv); });
        else if (a === "delete") { if (confirm("İlan, fotoğraf ve kart kalıcı silinsin mi?")) post({ id: id, action: "delete" }); else render(); }
        else post({ id: id, action: a });
      };
    });
  }
  function render() {
    if (!token()) return Promise.resolve();
    var view = document.getElementById("admin-main-view");
    if (!view) return Promise.resolve();
    return load().then(function (j) {
      if (!j || j.error) return;
      items = j.items || [];
      var b = document.getElementById("admin-vefat");
      if (!b) { b = document.createElement("div"); b.id = "admin-vefat"; b.style.cssText = CARD; view.appendChild(b); }
      paint();
    }).catch(function () {});
  }
  var base = window.renderAdminDashboard;
  if (typeof base === "function") window.renderAdminDashboard = function () { var r = base.apply(this, arguments); setTimeout(render, 0); return r; };
  setTimeout(render, 900);
})();
