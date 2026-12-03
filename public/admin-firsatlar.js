/* admin-firsatlar.js – 2026-12-03 (owner "UYGULA"): web admin card "🎁 Fırsatlar" – automatic suggestions (approve / edit / KI text / hide / delete),
   add a deal by link, affiliate settings (Amazon PartnerNet tag; other networks: paste the finished affiliate link per deal).
   Server: /api/admin-deals. Public: /firsatlar/, home box, daily story. */
(function () {
  "use strict";
  var CARD = "background:#161b22;border:1px solid #30363d;border-radius:12px;padding:14px;margin-bottom:16px;color:#c9d1d9;font-size:13px";
  var BTN = "border:0;color:#fff;border-radius:8px;padding:6px 10px;cursor:pointer;font:inherit;font-size:12px;font-weight:700;margin:2px";
  var INP = "background:#0d1117;border:1px solid #30363d;color:#c9d1d9;border-radius:8px;padding:6px 8px;font:inherit;font-size:13px;width:100%;margin:2px 0";
  function token() { try { return sessionStorage.getItem("mykiez_admin_token_v1") || localStorage.getItem("mykiez_admin_session_v1") || ""; } catch (e) { return ""; } }
  function e(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var data = { items: [], aff: {}, cats: {} }, filter = "pending";
  function load() { return fetch("/api/admin-deals", { headers: { "x-admin-token": token() }, cache: "no-store" }).then(function (r) { return r.json(); }); }
  function post(body) {
    return fetch("/api/admin-deals", { method: "POST", headers: { "content-type": "application/json", "x-admin-token": token() }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); }).then(function (j) { if (!j || !j.ok) alert("Hata: " + (j && j.error)); return render(j); });
  }
  function d10(ms) { return ms ? new Date(ms).toISOString().slice(0, 10) : ""; }
  function paint() {
    var b = document.getElementById("admin-firsatlar");
    var counts = { pending: 0, live: 0, hidden: 0 };
    data.items.forEach(function (d) { counts[d.status] = (counts[d.status] || 0) + 1; });
    var catOpts = function (sel) { return Object.keys(data.cats).map(function (k) { return '<option value="' + k + '"' + (sel === k ? " selected" : "") + ">" + data.cats[k].emoji + " " + e(data.cats[k].tr) + "</option>"; }).join(""); };
    var l = data.items.filter(function (d) { return d.status === filter; });
    b.innerHTML = '<b style="font-size:15px;color:#fff">🎁 Fırsatlar & Bedava</b> <small style="color:#8b949e">(öneriler otomatik gelir – sen onaylarsın · <a href="/firsatlar/" target="_blank" style="color:#58a6ff">sayfayı aç</a>)</small>' +
      '<div style="margin:8px 0;padding:8px;border:1px dashed #30363d;border-radius:8px">💰 <b>Satış ortaklığı (affiliate)</b> – Amazon PartnerNet etiketi: <input id="dl-amz" value="' + e(data.aff.amazonTag || "") + '" placeholder="ör. mykiezberlin-21" style="' + INP + ';width:200px;display:inline-block"> ' +
      '<button data-a="settings" style="' + BTN + ';background:#8957e5">Kaydet</button><br><small style="color:#8b949e">Amazon linkleri bu etiketle kendiliğinden para kazandırır. Awin / Booking / GetYourGuide vb.: o ağın panelinde linki oluştur, aşağıda "Affiliate link" alanına yapıştır. Affiliate fırsatlar sayfada "Anzeige" diye işaretlenir ve en üstte gösterilir.</small></div>' +
      '<details style="margin:6px 0"><summary style="cursor:pointer;color:#fff">➕ Link ile fırsat ekle</summary><div style="padding:6px 0">' +
      '<input id="dl-url" placeholder="https://… (fırsatın linki)" style="' + INP + '"><input id="dl-title" placeholder="Başlık (boş bırakırsan KI yazar)" style="' + INP + '">' +
      '<input id="dl-text" placeholder="Kısa açıklama (isteğe bağlı)" style="' + INP + '"><select id="dl-cat" style="' + INP + '">' + catOpts("online") + "</select>" +
      '<input id="dl-code" placeholder="Kupon kodu (varsa)" style="' + INP + ';width:48%"> <input id="dl-ends" type="date" style="' + INP + ';width:48%">' +
      '<input id="dl-aff" placeholder="Affiliate link (isteğe bağlı – ağın panelinden)" style="' + INP + '">' +
      '<button data-a="add" style="' + BTN + ';background:#238636">➕ Ekle (önce öneri olarak)</button></div></details>' +
      '<div style="margin:6px 0">' + ["pending", "live", "hidden"].map(function (s) { return '<button data-f="' + s + '" style="' + BTN + ";background:" + (filter === s ? "#1f6feb" : "#30363d") + '">' + { pending: "🕓 Öneriler", live: "✅ Yayında", hidden: "🙈 Gizli" }[s] + " (" + (counts[s] || 0) + ")</button>"; }).join("") +
      ' <button data-a="refresh" style="' + BTN + ';background:#6e7681">🔄 Kaynakları şimdi oku</button></div>' +
      (l.length ? "" : '<div style="color:#8b949e">Burada fırsat yok.</div>') +
      l.map(function (d) {
        return '<div data-id="' + e(d.id) + '" style="border-top:1px solid #30363d;margin-top:8px;padding-top:8px">' +
          '<small style="color:#8b949e">' + e(d.source) + " · " + e(d.origin) + " · " + d10(d.created_at) + " · 👆 " + (d.clicks || 0) + " tık" + (d.reports ? " · ⚠ " + d.reports + " şikâyet" : "") + (d.contact ? " · iletişim: " + e(d.contact) : "") +
          ' · <a href="' + e(d.url) + '" target="_blank" rel="noopener" style="color:#58a6ff">kaynağı aç</a></small>' +
          '<select data-k="cat" style="' + INP + '">' + catOpts(d.cat) + "</select>" +
          '<input data-k="title_tr" value="' + e(d.title_tr) + '" placeholder="Başlık TR" style="' + INP + '"><input data-k="title_de" value="' + e(d.title_de) + '" placeholder="Titel DE" style="' + INP + '">' +
          '<input data-k="text_tr" value="' + e(d.text_tr) + '" placeholder="Metin TR (kendi kelimelerimiz)" style="' + INP + '"><input data-k="text_de" value="' + e(d.text_de) + '" placeholder="Text DE" style="' + INP + '">' +
          '<input data-k="url" value="' + e(d.url) + '" placeholder="Link" style="' + INP + '"><input data-k="aff_url" value="' + e(d.aff_url) + '" placeholder="Affiliate link (isteğe bağlı)" style="' + INP + '">' +
          '<input data-k="code" value="' + e(d.code) + '" placeholder="Kod" style="' + INP + ';width:30%"> <input data-k="kiez" value="' + e(d.kiez) + '" placeholder="Semt" style="' + INP + ';width:30%"> <input data-k="ends" type="date" value="' + d10(d.ends_at) + '" style="' + INP + ';width:34%">' +
          '<label style="color:#8b949e"><input type="checkbox" data-k="affiliate"' + (d.affiliate ? " checked" : "") + "> Anzeige (affiliate / ücretli)</label> " +
          '<label style="color:#8b949e">Öncelik <input data-k="prio" type="number" min="0" max="9" value="' + (d.prio || 0) + '" style="' + INP + ';width:60px;display:inline-block"></label><br>' +
          '<button data-a="ai" style="' + BTN + ';background:#8957e5">✨ KI metin</button>' +
          '<button data-a="approve" style="' + BTN + ';background:#238636">✅ ' + (d.status === "live" ? "Kaydet" : "Yayınla") + "</button>" +
          (d.status !== "hidden" ? '<button data-a="hide" style="' + BTN + ';background:#d29922">🙈 Gizle</button>' : "") +
          '<button data-a="delete" style="' + BTN + ';background:#da3633">🗑 Sil</button></div>';
      }).join("");
    b.onclick = function (ev) {
      var t = ev.target.closest("button"); if (!t) return;
      if (t.hasAttribute("data-f")) { filter = t.getAttribute("data-f"); paint(); return; }
      var a = t.getAttribute("data-a"); if (!a) return;
      if (a === "settings") return post({ action: "settings", amazonTag: document.getElementById("dl-amz").value });
      if (a === "refresh") { t.textContent = "…"; return post({ action: "refresh" }); }
      if (a === "add") {
        t.textContent = "…";
        return post({ action: "add", url: document.getElementById("dl-url").value.trim(), title: document.getElementById("dl-title").value.trim(), text: document.getElementById("dl-text").value.trim(),
          cat: document.getElementById("dl-cat").value, code: document.getElementById("dl-code").value.trim(), ends: document.getElementById("dl-ends").value, aff_url: document.getElementById("dl-aff").value.trim(), affiliate: !!document.getElementById("dl-aff").value.trim() });
      }
      var row = t.closest("[data-id]"), id = row && row.getAttribute("data-id"); if (!id) return;
      var f = {};
      row.querySelectorAll("[data-k]").forEach(function (i) { var k = i.getAttribute("data-k"); f[k] = i.type === "checkbox" ? i.checked : i.value.trim(); });
      t.disabled = true; t.textContent = "…";
      if (a === "approve") return post({ action: "approve", id: id, fields: f });
      if (a === "ai") return post({ action: "edit", id: id, fields: f }).then(function () { return post({ action: "ai", id: id }); });
      if (a === "delete") { if (confirm("Silinsin mi?")) return post({ action: "delete", id: id }); return render(); }
      return post({ action: a, id: id });
    };
  }
  function render() {
    if (!token()) return Promise.resolve();
    var view = document.getElementById("admin-main-view");
    if (!view) return Promise.resolve();
    return load().then(function (j) {
      if (!j || j.error) return;
      data = j;
      var b = document.getElementById("admin-firsatlar");
      if (!b) { b = document.createElement("div"); b.id = "admin-firsatlar"; b.style.cssText = CARD; view.appendChild(b); }
      paint();
    }).catch(function () {});
  }
  var base = window.renderAdminDashboard;
  if (typeof base === "function") window.renderAdminDashboard = function () { var r = base.apply(this, arguments); setTimeout(render, 0); return r; };
  setTimeout(render, 1000);
})();
