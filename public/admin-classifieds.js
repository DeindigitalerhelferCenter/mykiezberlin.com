/* 2026-11-27 (owner "UYGULA ilan 1"): "📦 Kleinanzeigen · İlanlar" on top of the admin dashboard.
   Waiting ads first (with pictures, text, contact) – ✓ approve / ✕ reject (POST /api/admin type submission).
   Below: online ads (until when) and expired ones of the last 30 days. */
(function () {
  "use strict";
  function token() { try { return sessionStorage.getItem("mykiez_admin_token_v1") || localStorage.getItem("mykiez_admin_session_v1") || ""; } catch (e) { return ""; } }
  function e(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function day(ts) { return ts ? new Date(ts).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : ""; }
  var CARD = "background:#161b22;border:1px solid #30363d;border-radius:14px;padding:16px;margin-bottom:16px;color:#e6edf3";
  var BTN = "border:1px solid #30363d;border-radius:10px;padding:7px 12px;font-weight:800;font-size:13px;cursor:pointer;color:#fff";

  function section() {
    var view = document.getElementById("admin-main-view");
    if (!view) return null;
    var box = document.getElementById("admin-classifieds");
    if (!box) {
      box = document.createElement("div"); box.id = "admin-classifieds"; box.style.cssText = CARD;
      view.insertBefore(box, view.firstChild);
    }
    return box;
  }
  function item(a, pending) {
    var pics = (a.media || []).filter(function (m) { return m.type !== "video"; }).slice(0, 5).map(function (m) {
      return '<a href="' + e(m.url) + '" target="_blank" rel="noopener"><img src="' + e(m.url) + '" style="width:72px;height:72px;object-fit:cover;border-radius:8px"></a>';
    }).join("");
    var vids = (a.media || []).filter(function (m) { return m.type === "video"; }).length;
    return '<div data-id="' + e(a.id) + '" style="border-top:1px solid #30363d;padding:10px 0;display:flex;gap:10px;flex-wrap:wrap">' +
      '<div style="flex:1;min-width:220px"><b>' + e(a.title) + "</b>" + (a.price ? ' · <span style="color:#3fb950">' + e(a.price) + "</span>" : "") +
      '<div style="font-size:12px;color:#8b949e">' + e(a.category || "") + " · " + e(a.kiezName || "") + " · " + day(a.created_at) + (pending ? "" : " → bis · " + day(a.ends)) +
      (a.ai ? " · KI: " + e(a.ai) : "") + "</div>" +
      '<div style="font-size:13px;margin:4px 0;white-space:pre-wrap">' + e(a.description || "") + "</div>" +
      '<div style="font-size:12.5px;color:#c9d1d9">📞 ' + e(a.contact || "–") + "</div>" +
      '<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">' + pics + (vids ? '<span style="font-size:12px">🎬 ' + vids + " Video</span>" : "") + "</div></div>" +
      '<div style="display:flex;flex-direction:column;gap:6px">' +
      (pending ? '<button data-ok style="' + BTN + ';background:#238636">✓ Freigeben · Onayla</button><button data-no style="' + BTN + ';background:#b62324">✕ Ablehnen · Reddet</button>' : "") +
      // 2026-11-30 (owner "UYGULA 6"): edit / hide / delete for every ad
      '<button data-edit style="' + BTN + ';background:#1f6feb">✏️ Bearbeiten · Düzenle</button>' +
      (pending ? "" : a.status === "hidden" ? '<button data-show style="' + BTN + ';background:#238636">👁 Zeigen · Göster</button>' : '<button data-hide style="' + BTN + ';background:#6e7681">🙈 Verbergen · Gizle</button>') +
      '<button data-del style="' + BTN + ';background:#b62324">🗑 Löschen · Sil</button>' +
      '<span class="o" style="font-size:12px"></span></div>' +
      '<div class="ed" style="flex-basis:100%"></div>' +
      "</div>";
  }
  function load() {
    var box = section();
    if (!box) return;
    fetch("/api/admin-classifieds", { headers: { "x-admin-token": token() } }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || d.error) { box.innerHTML = "<b>📦 Kleinanzeigen · İlanlar</b> – " + e((d && d.error) || "Fehler"); return; }
      var p = d.pending || [], l = d.live || [], x = d.expired || [], hid = d.hidden || [];
      var byId = {}; p.concat(l, x, hid).forEach(function (a) { byId[a.id] = a; });
      box.style.borderColor = p.length ? "#d29922" : "#30363d";
      box.innerHTML = '<h3 style="margin:0 0 6px;font-size:16px">📦 Kleinanzeigen · İlanlar ' + (p.length ? '<span style="background:#d29922;color:#000;border-radius:999px;padding:2px 9px;font-size:13px">' + p.length + " warten · bekliyor</span>" : "") + "</h3>" +
        '<p style="margin:0 0 6px;font-size:12.5px;color:#8b949e">Saubere Anzeigen gehen nach der KI-Prüfung sofort online, die anderen warten hier. · Temiz ilanlar yapay zekâ kontrolünden sonra hemen yayına girer, diğerleri burada bekler. 7 Tage gratis.</p>' +
        (p.length ? p.map(function (a) { return item(a, true); }).join("") : '<p style="font-size:13px">✓ Nichts wartet · Bekleyen ilan yok</p>') +
        (l.length ? '<h4 style="margin:12px 0 0;font-size:14px">🟢 Online (' + l.length + ")</h4>" + l.map(function (a) { return item(a, false); }).join("") : "") +
        (x.length ? '<details style="margin-top:10px"><summary style="cursor:pointer;font-size:13px">⏱ Abgelaufen · Süresi dolan (' + x.length + ")</summary>" + x.map(function (a) { return item(a, false); }).join("") + "</details>" : "") +
        (hid.length ? '<details style="margin-top:10px"><summary style="cursor:pointer;font-size:13px">🙈 Verborgen · Gizlenen (' + hid.length + ")</summary>" + hid.map(function (a) { return item(a, false); }).join("") + "</details>" : "");
      box.querySelectorAll("[data-id]").forEach(function (row) {
        var id = row.getAttribute("data-id"), out = row.querySelector(".o");
        function act(action) {
          if (out) out.textContent = "…";
          fetch("/api/admin", { method: "POST", headers: { "content-type": "application/json", "x-admin-token": token() }, body: JSON.stringify({ type: "submission", id: id, action: action }) })
            .then(function (r) { if (!r.ok) throw new Error(r.status); load(); }).catch(function (er) { if (out) out.textContent = "Fehler " + er.message; });
        }
        var ok = row.querySelector("[data-ok]"), no = row.querySelector("[data-no]");
        if (ok) ok.onclick = function () { act("approve"); };
        if (no) no.onclick = function () { if (window.confirm("Ablehnen? · Reddedilsin mi?")) act("reject"); };
        // 2026-11-30 (owner "UYGULA 6"): hide / show / delete / edit
        function post(data, files) {
          if (out) out.textContent = "…";
          var opt = { method: "POST", headers: { "x-admin-token": token() } };
          if (files && files.length) { var fd = new FormData(); fd.append("data", JSON.stringify(data)); for (var i = 0; i < files.length; i++) fd.append("file", files[i]); opt.body = fd; }
          else { opt.headers["content-type"] = "application/json"; opt.body = JSON.stringify(data); }
          return fetch("/api/admin-classifieds", opt).then(function (r) { return r.json(); }).then(function (j) { if (!j || !j.ok) throw new Error((j && j.error) || "?"); load(); return j; })
            .catch(function (er) { if (out) out.textContent = "Fehler · Hata: " + er.message; });
        }
        var hb = row.querySelector("[data-hide]"), sb = row.querySelector("[data-show]"), db2 = row.querySelector("[data-del]"), eb = row.querySelector("[data-edit]");
        if (hb) hb.onclick = function () { post({ id: id, action: "hide" }); };
        if (sb) sb.onclick = function () { post({ id: id, action: "show" }); };
        if (db2) db2.onclick = function () { if (window.confirm("Anzeige mit allen Bildern/Videos ENDGÜLTIG löschen? · İlan tüm resim/videolarıyla KALICI olarak silinsin mi?")) post({ id: id, action: "delete" }); };
        if (eb) eb.onclick = function () {
          var a = byId[id] || {}, ed = row.querySelector(".ed");
          var F = [["title", "Titel · Başlık"], ["price", "Preis · Fiyat"], ["category", "Kategorie · Kategori"], ["kiezName", "Kiez"], ["contact", "Kontakt · İletişim"]];
          var IN = "width:100%;box-sizing:border-box;background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:8px;padding:7px;margin:3px 0";
          ed.innerHTML = '<div style="border:1px solid #1f6feb;border-radius:10px;padding:10px;margin-top:8px">' +
            F.map(function (f) { return '<label style="font-size:12px;color:#8b949e">' + f[1] + '</label><input data-f="' + f[0] + '" style="' + IN + '" value="' + e(a[f[0]] || "") + '">'; }).join("") +
            '<label style="font-size:12px;color:#8b949e">Text · Metin</label><textarea data-f="description" rows="5" style="' + IN + '">' + e(a.description || "") + "</textarea>" +
            '<div style="font-size:12px;color:#8b949e;margin-top:6px">Bilder & Video – ✕ = entfernen · resim/video – ✕ = kaldır</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin:4px 0">' +
            (a.media || []).map(function (m) {
              return '<label style="position:relative;display:inline-block">' + (m.type === "video" ? '<video src="' + e(m.url) + '" style="width:90px;height:90px;object-fit:cover;border-radius:8px" muted></video>' : '<img src="' + e(m.url) + '" style="width:90px;height:90px;object-fit:cover;border-radius:8px">') +
                '<span style="position:absolute;top:2px;right:2px;background:#000a;border-radius:6px;padding:1px 4px;font-size:12px"><input type="checkbox" data-rm="' + e(m.url) + '"> ✕</span></label>';
            }).join("") + "</div>" +
            '<label style="font-size:12px;color:#8b949e">Neue Bilder/Video hinzufügen (max. 5 Bilder + 1 Video) · Yeni resim/video ekle</label><input type="file" data-files multiple accept="image/*,video/mp4,video/webm" style="' + IN + '">' +
            '<button data-save style="' + BTN + ';background:#238636;margin-top:6px">💾 Speichern · Kaydet</button> <button data-cancel style="' + BTN + ';background:#30363d;margin-top:6px">Abbrechen · Vazgeç</button></div>';
          ed.querySelector("[data-cancel]").onclick = function () { ed.innerHTML = ""; };
          ed.querySelector("[data-save]").onclick = function () {
            var fields = {}; ed.querySelectorAll("[data-f]").forEach(function (x) { fields[x.getAttribute("data-f")] = x.value; });
            var remove = []; ed.querySelectorAll("[data-rm]").forEach(function (c) { if (c.checked) remove.push(c.getAttribute("data-rm")); });
            post({ id: id, action: "edit", fields: fields, remove: remove }, ed.querySelector("[data-files]").files);
          };
        };
      });
    }).catch(function () {});
  }
  window.mkAdminClassifieds = load;
  var base = window.renderAdminDashboard;
  if (typeof base === "function") {
    window.renderAdminDashboard = function () {
      try { return base.apply(this, arguments); } finally { try { load(); } catch (x) {} }
    };
  }
})();
