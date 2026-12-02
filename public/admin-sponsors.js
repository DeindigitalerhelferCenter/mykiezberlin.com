/* My Kiez Berlin – admin: statistics + sponsor panel (2026-11-13).
   1. 📊 Statistik: visitors and views (web / app), how often each sponsor was shown and clicked (30 days)
   2. 🤝 Sponsor-Panel: create a login link for a sponsor (copy / WhatsApp / e-mail),
      emergency edit of texts, address and links
   3. 📸 Sponsor-Medien: every picture/video sponsors uploaded – hide, show again or delete */
(function () {
  "use strict";
  function token() { try { return sessionStorage.getItem("mykiez_admin_token_v1") || localStorage.getItem("mykiez_admin_session_v1") || ""; } catch (e) { return ""; } }
  function e(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function panel(action, data) {
    return fetch("/api/sponsor-panel", { method: "POST", headers: { "content-type": "application/json", "x-admin-token": token() }, body: JSON.stringify(Object.assign({ action: action }, data || {})) })
      .then(function (r) { return r.json().catch(function () { return {}; }); }).catch(function () { return { error: "offline" }; });
  }
  var PLAN = { s: "Basic", m: "Plus", l: "Premium", gp: "Gründungspartner", banner: "Banner" };
  var CARD = "background:#161b22;border:1px solid #30363d;border-radius:14px;padding:16px;margin-bottom:16px;color:#e6edf3";
  var BTN = "background:#21262d;border:1px solid #30363d;color:#e6edf3;border-radius:10px;padding:7px 12px;font-weight:700;font-size:12.5px;cursor:pointer";
  var INPUT = "width:100%;background:#0d1117;border:1px solid #30363d;color:#fff;border-radius:8px;padding:8px 10px;margin:4px 0 8px;font:inherit";

  function section(id, title) {
    var view = document.getElementById("admin-main-view");
    if (!view) return null;
    var box = document.getElementById(id);
    if (!box) { box = document.createElement("div"); box.id = id; box.style.cssText = CARD; view.appendChild(box); }
    box.innerHTML = '<h3 style="margin:0 0 10px;font-size:16px;font-weight:800">' + title + '</h3><div class="body" style="font-size:13px;color:#8b949e">…</div>';
    return box.querySelector(".body");
  }

  // 2026-11-13 (owner): package totals + fixed monthly goal per sponsor (Basic 1.000, Plus 3.000, Premium 8.000 views)
  function monthHtml(d) {
    var month = (d.month || []).filter(function (m) { return m.active !== 0; });
    if (!month.length) return "";
    var groups = { l: [0, 0, 0], m: [0, 0, 0], s: [0, 0, 0] };
    month.forEach(function (m) { var g = groups[m.plan === "l" ? "l" : m.plan === "s" ? "s" : "m"]; g[0] += m.views || 0; g[1] += m.clicks || 0; g[2] += 1; });
    var day = new Date().getDate(), days = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
    var bar = function (v, goal) {
      var pct = Math.min(100, Math.round((v / goal) * 100)), due = Math.round((goal * day) / days);
      var color = v >= due ? "#2ea043" : v >= due * 0.7 ? "#d29922" : "#f85149";
      return '<div style="background:#30363d;border-radius:6px;height:8px;min-width:80px"><div style="width:' + pct + "%;height:8px;border-radius:6px;background:" + color + '"></div></div>' +
        '<small style="color:#8b949e">' + v + " / " + goal + " (" + pct + " %) · heute fällig · bugüne kadar: " + due + "</small>";
    };
    var label = { l: "🔴 Premium", m: "🟢 Plus", s: "🔵 Basic" };
    var since = d.honestSince ? d.honestSince.split("-").reverse().join(".") : "13.11.2026";
    return '<p style="font-size:11.5px;color:#8b949e;margin:14px 0 6px">Ab ' + since + ' zählt ein Sponsor nur, wenn seine Karte wirklich auf dem Bildschirm war (mind. halb, 1 Sekunde). Admin, Tests und Bots zählen nicht. Ältere Zahlen sind höher, weil früher jede geladene Karte zählte. · ' +
      since + " itibarıyla sponsor sadece kartı gerçekten ekranda görüldüğünde sayılır (en az yarısı, 1 saniye). Admin, testler ve botlar sayılmaz. Eski sayılar daha yüksek, çünkü önceden yüklenen her kart sayılıyordu.</p>" +
      "<b>Pakete · Paketler (dieser Monat · bu ay)</b>" +
      '<table style="width:100%;border-collapse:collapse;font-size:12.5px;margin-top:6px"><thead><tr style="color:#8b949e"><th style="text-align:left">Paket</th><th>Sponsoren</th><th>Gesehen · görüldü</th><th>Klicks · tık</th></tr></thead><tbody>' +
      ["l", "m", "s"].map(function (k) { return '<tr><td style="text-align:left">' + label[k] + "</td><td>" + groups[k][2] + "</td><td>" + groups[k][0] + "</td><td>" + groups[k][1] + "</td></tr>"; }).join("") + "</tbody></table>" +
      '<b style="display:block;margin-top:14px">Monatsziel pro Sponsor · Sponsor başına aylık hedef</b>' +
      '<table style="width:100%;border-collapse:collapse;font-size:12.5px;margin-top:6px"><thead><tr style="color:#8b949e"><th style="text-align:left">Name</th><th style="text-align:left">Ziel · hedef</th></tr></thead><tbody>' +
      month.map(function (m) { return '<tr><td style="text-align:left">' + e(m.name || m.ad_id) + " <small>" + (label[m.plan === "l" ? "l" : m.plan === "s" ? "s" : "m"]) + '</small></td><td style="text-align:left">' + bar(m.views || 0, m.goal || 1000) + "</td></tr>"; }).join("") + "</tbody></table>";
  }

  // ---------- 1. statistics ----------
  function stats() {
    var body = section("admin-stats", "📊 Statistik · İstatistik (30 Tage · gün)");
    if (!body) return;
    fetch("/api/visit", { headers: { "x-admin-token": token() } }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.days) { body.textContent = "Keine Daten · Veri yok (" + e(d.error || "") + ")"; return; }
      var sum = function (filter, key) { return d.days.filter(filter).reduce(function (n, x) { return n + (x[key] || 0); }, 0); };
      var today = function (x) { return x.day === d.today; };
      var week = function (x) { return x.day >= new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10); };
      var all = function () { return true; };
      var src = function (s, f) { return function (x) { return x.src === s && f(x); }; };
      var tile = function (label, f) {
        return '<div style="flex:1;min-width:150px;background:#0d1117;border-radius:12px;padding:12px"><div style="color:#8b949e;font-size:12px">' + label + '</div>' +
          '<div style="font-size:24px;font-weight:800;color:#fff">' + sum(f, "visitors") + ' <small style="font-size:12px;color:#8b949e">Besucher · ziyaretçi</small></div>' +
          '<div style="font-size:12px">' + sum(f, "views") + " Aufrufe · görüntüleme</div>" +
          '<div style="font-size:11.5px;margin-top:4px">🌐 Web ' + sum(src("web", f), "visitors") + " · 📱 App " + sum(src("app", f), "visitors") + " · App-Web " + sum(src("app-web", f), "visitors") + "</div></div>";
      };
      var rows = (d.sponsors || []).map(function (s) {
        var ctr = s.views ? ((s.clicks || 0) / s.views * 100).toFixed(1) + " %" : "–";
        return "<tr><td style=\"text-align:left\">" + e(s.name || s.ad_id) + "</td><td>" + e(PLAN[s.plan] || s.plan || "") + "</td><td>" + (s.views || 0) + "</td><td>" + (s.clicks || 0) + "</td><td>" + ctr + "</td></tr>";
      }).join("");
      body.style.color = "#e6edf3";
      body.innerHTML = '<div style="display:flex;gap:10px;flex-wrap:wrap">' + tile("Heute · Bugün", today) + tile("7 Tage · gün", week) + tile("30 Tage · gün", all) + "</div>" +
        '<p style="font-size:11.5px;color:#8b949e;margin:8px 0 14px">Besucher = Geräte pro Tag (anonym, ohne Cookies) · Ziyaretçi = günlük cihaz sayısı (anonim, çerezsiz). Zählung ab 13.11.2026.</p>' +
        '<b>Sponsoren · Sponsorlar</b><table style="width:100%;border-collapse:collapse;font-size:12.5px;margin-top:6px"><thead><tr style="color:#8b949e"><th style="text-align:left">Name</th><th>Paket</th><th>Gesehen · görüldü</th><th>Klicks · tık</th><th>Rate</th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="5">–</td></tr>') + "</tbody></table>" + monthHtml(d);
      body.querySelectorAll("td,th").forEach(function (c) { c.style.padding = "6px 4px"; c.style.borderBottom = "1px solid #30363d"; if (!c.style.textAlign) c.style.textAlign = "right"; });
    }).catch(function () { body.textContent = "Keine Verbindung · Bağlantı yok"; });
  }

  // 2026-12-03 (owner): one click -> a NEW panel link for every active sponsor, as a list "name – link" (copy / WhatsApp)
  function bindAllLinks() {
    var btn = document.getElementById("mk-all-links"), out = document.getElementById("mk-all-links-out");
    if (!btn) return;
    btn.onclick = function () {
      btn.disabled = true; btn.textContent = "… linkler oluşturuluyor";
      panel("adminAllLinks").then(function (j) {
        btn.disabled = false; btn.textContent = "📋 Tüm sponsorların panel linkleri · Alle Panel-Links";
        if (!j || !j.ok) { out.textContent = "Hata: " + ((j && j.error) || "?"); return; }
        var P = { l: "Premium", m: "Plus", s: "Basic" };
        var NL = String.fromCharCode(10);
        var txt = "My Kiez Berlin – Sponsor panelleri (" + j.days + " gün geçerli) · Sponsor-Panels (" + j.days + " Tage gültig)" + NL + NL +
          j.items.map(function (x, i) { return (i + 1) + ". " + x.name + " (" + (P[x.plan] || x.plan) + ")" + NL + x.link; }).join(NL + NL);
        out.innerHTML = '<textarea readonly rows="12" style="' + INPUT + ';margin-top:8px;font-size:12px"></textarea>' +
          '<button type="button" data-c style="' + BTN + '">📋 Kopyala · Kopieren</button> <a target="_blank" rel="noopener" data-w style="' + BTN + ';text-decoration:none;display:inline-block">💬 WhatsApp</a> <small style="color:#8b949e">' + j.items.length + " sponsor</small>";
        var ta = out.querySelector("textarea"); ta.value = txt;
        out.querySelector("[data-w]").href = "https://wa.me/?text=" + encodeURIComponent(txt);
        out.querySelector("[data-c]").onclick = function () { ta.select(); try { navigator.clipboard.writeText(txt); } catch (x) { document.execCommand("copy"); } };
      }).catch(function () { btn.disabled = false; out.textContent = "Bağlantı hatası"; });
    };
  }

  // ---------- 2. sponsor panel links + emergency edit ----------
  function sponsors() {
    var body = section("admin-sponsor-panel", "🤝 Sponsor-Panel · Sponsor paneli");
    if (!body) return;
    // 2026-11-13: all sponsors incl. paused ones (admin API), public list only as fallback
    panel("adminAds").then(function (j) { return j && j.ads ? j : fetch("/api/ads?place=page").then(function (r) { return r.json(); }); }).then(function (d) {
      var ads = d.ads || [];
      // 2026-11-17 (owner): ended / paused sponsors are shown in their own window below (admin-sponsors-plus.js)
      if (typeof window.mkAdminActiveOnly === "function") ads = window.mkAdminActiveOnly(ads);
      body.style.color = "#e6edf3";
      body.innerHTML = '<div style="margin:0 0 10px"><button type="button" id="mk-all-links" style="' + BTN + ';background:#238636;border-color:#238636;color:#fff">📋 Tüm sponsorların panel linkleri · Alle Panel-Links</button><div id="mk-all-links-out"></div></div>' + // 2026-12-03 (owner)
        '<p style="color:#8b949e;margin:0 0 10px">Link erstellen → per WhatsApp/E-Mail an den Sponsor schicken (30 Tage gültig). Sponsor ändert Texte, Adresse, Bilder & Videos selbst. · Link oluştur → sponsora WhatsApp/e-posta ile gönder (30 gün geçerli).</p>' +
        ads.map(function (a) {
          return '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid #30363d" data-id="' + e(a.id) + '">' +
            '<b style="flex:1;min-width:160px">' + e(a.name) + (a.active === 0 ? ' <small style="background:#6e7681;color:#fff;border-radius:6px;padding:1px 6px">pasif · pausiert</small>' : "") + "</b>" +
            '<select data-plan style="' + BTN + '">' + ["s", "m", "l"].map(function (p) { return '<option value="' + p + '"' + (a.plan === p ? " selected" : "") + ">" + { s: "🔵 Basic", m: "🟢 Plus", l: "🔴 Premium" }[p] + "</option>"; }).join("") +
            (["s", "m", "l"].indexOf(a.plan) < 0 ? '<option value="" selected>' + e(PLAN[a.plan] || a.plan || "–") + "</option>" : "") + "</select>" +
            '<button type="button" data-act="link" style="' + BTN + '">🔗 Panel-Link</button>' +
            // 2026-11-25 (owner): welcome in 2 messages – green while not sent yet
            '<button type="button" data-act="welcome" style="' + BTN + (a.welcome_log && a.welcome_log.length ? "" : ";background:#238636;border-color:#238636;color:#fff") + '">👋 ' + (a.welcome_log && a.welcome_log.length ? "✓ Willkommen · Hoş geldin" : "Willkommen senden · Hoş geldin gönder") + "</button>" +
            '<button type="button" data-act="edit" style="' + BTN + '">✏️ Bearbeiten · Düzenle</button>' +
            '<div class="out" style="flex-basis:100%"></div></div>';
        }).join("");
      welcomeOverview(ads, body); // 2026-11-27
      bindAllLinks(); // 2026-12-03
      body.querySelectorAll("select[data-plan]").forEach(function (s) {
        s.onchange = function () {
          var row = s.closest("[data-id]");
          if (!s.value) return;
          panel("adminPlan", { adId: row.getAttribute("data-id"), plan: s.value }).then(function (j) {
            row.querySelector(".out").innerHTML = j.ok ? '<span style="color:#3fb950">✓ Paket gespeichert · paket kaydedildi</span>' : "Fehler · Hata: " + e(j.error || "?");
          });
        };
      });
      body.querySelectorAll("button[data-act]").forEach(function (b) {
        var row = b.closest("[data-id]"), id = row.getAttribute("data-id"), out = row.querySelector(".out");
        var ad = ads.find(function (x) { return x.id === id; });
        b.onclick = function () {
          if (b.dataset.act === "welcome") { welcomeBox3(ad, out); return; } // 2026-11-27: 3 messages, texts at once (old: welcomeBox)
          if (b.dataset.act === "link") {
            out.innerHTML = '<input type="email" placeholder="E-Mail (optional – dann wird der Link gemailt · e-posta yazılırsa link gönderilir)" style="' + INPUT + '" value="' + e(ad.email || "") + '"><button type="button" style="' + BTN + '">Erstellen · Oluştur</button>';
            out.querySelector("button").onclick = function () {
              panel("adminLink", { adId: id, email: out.querySelector("input").value }).then(function (j) {
                if (!j.link) { out.textContent = "Fehler · Hata: " + (j.error || "?"); return; }
                var wa = "https://wa.me/" + String(ad.link_wa || "").replace(/[^\d]/g, "") + "?text=" + encodeURIComponent("Hallo! Dein Sponsor-Panel von My Kiez Berlin / Sponsor panelin: " + j.link);
                out.innerHTML = '<input readonly style="' + INPUT + '" value="' + e(j.link) + '">' +
                  '<button type="button" data-c style="' + BTN + '">📋 Kopieren</button> ' +
                  (ad.link_wa ? '<a href="' + e(wa) + '" target="_blank" rel="noopener" style="' + BTN + ';text-decoration:none;display:inline-block">💬 WhatsApp</a> ' : "") +
                  '<span style="color:#3fb950">' + (j.mailed ? "✓ E-Mail gesendet" : "") + "</span>";
                out.querySelector("[data-c]").onclick = function () { var i = out.querySelector("input"); i.select(); try { navigator.clipboard.writeText(i.value); } catch (x) { document.execCommand("copy"); } };
              });
            };
          } else {
            var f = [["name", "İsim · Name (başlık – sadece admin)"], ["headline_de", "Kurztext DE"], ["headline_tr", "Kurztext TR"], ["headline_en", "Kurztext EN"], ["description", "Beschreibung · Açıklama"], ["address", "Adresse · Adres"], ["hours", "Öffnungszeiten · Saatler"], ["link_tel", "Telefon"], ["link_wa", "WhatsApp"], ["link_web", "Webseite"], ["link_ig", "Instagram"]];
            out.innerHTML = f.map(function (x) {
              var v = ad[x[0]] || "";
              return '<label style="font-size:12px;color:#8b949e">' + x[1] + "</label>" + (x[0] === "description" ? '<textarea data-k="' + x[0] + '" rows="4" style="' + INPUT + '">' + e(v) + "</textarea>" : '<input data-k="' + x[0] + '" style="' + INPUT + '" value="' + e(v) + '">');
            }).join("") + '<button type="button" style="' + BTN + ';background:#E30613;border-color:#E30613">Speichern · Kaydet</button> <span class="r"></span>';
            out.querySelector("button").onclick = function () {
              var fields = {}; out.querySelectorAll("[data-k]").forEach(function (i) { fields[i.dataset.k] = i.value; });
              panel("adminUpdate", { adId: id, fields: fields }).then(function (j) {
                out.querySelector(".r").textContent = j.ok ? "✓ gespeichert · kaydedildi" : "Fehler · Hata: " + (j.error || "?");
                if (j.ok && fields.name) { ad.name = fields.name; var b = row.querySelector("b"); if (b && b.firstChild) b.firstChild.nodeValue = fields.name; } // 2026-12-03: new name shown at once
              });
            };
          }
        };
      });
    });
  }

  // 2026-11-25 (owner): welcome box – message 1 (welcome) + message 2 (guide with a new panel link).
  // E-mail: both are sent by the server. WhatsApp: opens ready-written, owner presses send, then "✓ gesendet".
  function welcomeBox(ad, out) {
    var when = (ad.welcome_log || []).map(function (l) { return new Date(l.at).toLocaleDateString("de-DE") + " " + (l.via === "wa" ? "WhatsApp" : "E-Mail"); }).join(", ");
    out.innerHTML = (when ? '<p style="color:#3fb950;margin:4px 0">✓ Schon gesendet · Gönderildi: ' + e(when) + "</p>" : "") +
      '<input data-w="email" type="email" placeholder="E-Mail" style="' + INPUT + '" value="' + e(ad.panel_email || ad.email || "") + '">' +
      '<input data-w="contact" placeholder="Ansprechpartner (optional) · Yetkili adı (isteğe bağlı)" style="' + INPUT + '">' +
      '<button type="button" data-w="make" style="' + BTN + '">📝 Texte erstellen · Metinleri oluştur</button> <span data-w="r"></span><div data-w="box"></div>';
    var r = out.querySelector('[data-w="r"]'), box = out.querySelector('[data-w="box"]');
    function val(k) { return out.querySelector('[data-w="' + k + '"]').value; }
    function call(send) {
      r.textContent = "⏳";
      return panel("adminWelcome", { adId: ad.id, email: val("email"), contact: val("contact"), send: !!send }).then(function (j) {
        if (!j.ok) { r.textContent = "Fehler · Hata: " + (j.error || "?"); return j; }
        ad.welcome_log = j.welcome_log || ad.welcome_log; ad.panel_email = j.email || ad.panel_email;
        r.innerHTML = send ? (j.mailed ? '<span style="color:#3fb950">✓ 2 E-Mails gesendet · 2 e-posta gönderildi</span>' : '<span style="color:#f85149">E-Mail nicht gesendet · gönderilemedi</span>') : "";
        return j;
      });
    }
    out.querySelector('[data-w="make"]').onclick = function () {
      call(false).then(function (j) {
        if (!j.ok) return;
        var num = String(ad.link_wa || "").replace(/[^\d]/g, "");
        function wa(t) { return "https://wa.me/" + num + "?text=" + encodeURIComponent(t); }
        box.innerHTML = [["1 · Willkommen · Hoş geldin", j.text1], ["2 · Anleitung + Panel · Kılavuz + panel", j.text2]].map(function (m, i) {
          return '<p style="margin:10px 0 4px;color:#8b949e">Nachricht · Mesaj ' + e(m[0]) + '</p><textarea readonly rows="8" style="' + INPUT + ';font-size:12px">' + e(m[1]) + "</textarea>" +
            '<button type="button" data-copy="' + i + '" style="' + BTN + '">📋 Kopieren</button> ' +
            (num ? '<a href="' + e(wa(m[1])) + '" target="_blank" rel="noopener" style="' + BTN + ';text-decoration:none;display:inline-block;background:#25D366;border-color:#25D366;color:#000">💬 WhatsApp ' + (i + 1) + "</a>" : '<small style="color:#8b949e">kein WhatsApp eingetragen · WhatsApp numarası yok</small>');
        }).join("") +
          '<div style="margin-top:10px">' + (num ? '<button type="button" data-w="wadone" style="' + BTN + '">✓ Per WhatsApp gesendet · WhatsApp ile gönderildi</button> ' : "") +
          '<button type="button" data-w="mail" style="' + BTN + ';background:#E30613;border-color:#E30613;color:#fff">📧 Beide per E-Mail senden · İkisini e-postayla gönder</button></div>';
        box.querySelectorAll("[data-copy]").forEach(function (c) {
          c.onclick = function () { var t = box.querySelectorAll("textarea")[Number(c.dataset.copy)]; t.select(); try { navigator.clipboard.writeText(t.value); } catch (x) { document.execCommand("copy"); } c.textContent = "✓ kopiert"; };
        });
        var md = box.querySelector('[data-w="mail"]');
        md.onclick = function () {
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val("email"))) { r.textContent = "E-Mail fehlt · e-posta eksik"; return; }
          if (!confirm("2 E-Mails an " + val("email") + " senden? · 2 e-posta gönderilsin mi?")) return;
          md.disabled = true; call(true).then(function () { md.disabled = false; });
        };
        var wd = box.querySelector('[data-w="wadone"]');
        if (wd) wd.onclick = function () { panel("adminWelcome", { adId: ad.id, mark: "wa" }).then(function (k) { if (k.ok) { ad.welcome_log = k.welcome_log; wd.textContent = "✓ notiert · kaydedildi"; } }); };
      });
    };
  }

  // 2026-11-27 (owner "UYGULA 1-7"): the whole package at once – texts appear right away (no hidden "create" step),
  // 3 messages: 1 welcome, 2 panel link + guide + video, 3 share kit (WhatsApp & social media).
  // E-mail: "📧 Alle 3 senden" (server). WhatsApp: 3 ready buttons, owner presses send in WhatsApp, then "✓ gesendet".
  function welcomeBox3(ad, out) {
    // 2026-11-27 (owner "UYGULA c–f"): the log shows to which address it went
    var when = (ad.welcome_log || []).map(function (l) { return new Date(l.at).toLocaleDateString("de-DE") + " " + (l.via === "wa" ? "WhatsApp" : "E-Mail" + (l.to && l.to.length ? " → " + l.to.join(", ") : "")); }).join(" · ");
    var num = String(ad.link_wa || "").replace(/[^\d]/g, "");
    var mt = ad.mail_to || {};
    function sel(kind, label) {
      var v = mt[kind] || "both";
      return '<label style="display:inline-flex;gap:4px;align-items:center;font-size:12px;margin:2px 8px 2px 0">' + label + ' <select data-to="' + kind + '" style="' + BTN + ';padding:4px 6px">' +
        [["1", "E-Mail 1"], ["2", "E-Mail 2"], ["both", "beide · ikisi"]].map(function (o) { return '<option value="' + o[0] + '"' + (v === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></label>";
    }
    // 2026-11-30 (owner: "nereye basacağımı bulamıyorum"): TEST box at the very top – e-mail test + WhatsApp test to the owner
    out.innerHTML = '<div style="border:2px solid #d29922;border-radius:10px;padding:10px;margin:6px 0 10px;background:#2d2408">' +
      '<b style="color:#f0c000">🧪 TEST – erst an mich · önce bana gönder</b>' +
      '<div style="margin:6px 0"><input data-w="testto" type="email" value="mykiezberlin@gmail.com" style="' + INPUT + ';max-width:260px;display:inline-block"> ' +
      '<button type="button" data-w="test" style="' + BTN + ';background:#1f6feb;border-color:#1f6feb;color:#fff;font-size:15px;padding:10px 14px">🧪 E-Mail-Test: alle 3 an mich · 3 e-postayı bana gönder</button> <span data-w="tr"></span></div>' +
      '<div style="margin:6px 0">📱 <input data-w="watestnum" value="4917640556109" style="' + INPUT + ';max-width:180px;display:inline-block"> ' +
      '<span data-w="watest" style="color:#8b949e">⏳</span></div>' +
      '<small style="color:#8b949e">WhatsApp öffnet die Nachricht fertig an deine Nummer – "Senden" drückst du selbst · WhatsApp mesajı numarana hazır açar – gönder\'e sen basarsın</small></div>' +
      (when ? '<p style="color:#3fb950;margin:4px 0">✓ Schon gesendet · Gönderildi: ' + e(when) + "</p>" : "") +
      '<input data-w="email" type="email" placeholder="E-Mail 1" style="' + INPUT + '" value="' + e(ad.panel_email || ad.email || "") + '">' +
      '<input data-w="email2" type="email" placeholder="E-Mail 2 (optional · isteğe bağlı)" style="' + INPUT + '" value="' + e(ad.email2 || "") + '">' +
      '<div style="margin:2px 0 6px">' + sel("welcome", "1 Willkommen") + sel("panel", "2 Panel") + sel("share", "3 Teilen") + sel("report", "📊 Bericht") +
      '<button type="button" data-w="savepref" style="' + BTN + '">💾 E-Mails speichern · kaydet</button> <span data-w="pr"></span></div>' +
      '<input data-w="contact" placeholder="Ansprechpartner (optional) · Yetkili adı (isteğe bağlı)" style="' + INPUT + '">' +
      '<button type="button" data-w="mail" style="' + BTN + ';background:#E30613;border-color:#E30613;color:#fff">📧 Alle 3 per E-Mail senden · 3 mesajı e-postayla gönder</button> ' +
      '<button type="button" data-w="again" style="' + BTN + '">🔄 Texte neu · Metinleri yenile</button> <span data-w="r"></span>' +
      (num ? "" : '<p style="color:#d29922;margin:6px 0">Kein WhatsApp eingetragen – nur E-Mail · WhatsApp numarası yok – sadece e-posta</p>') +
      '<div data-w="box"><p style="color:#8b949e">⏳ Texte werden erstellt · metinler hazırlanıyor …</p></div>';
    var r = out.querySelector('[data-w="r"]'), box = out.querySelector('[data-w="box"]');
    function val(k) { return out.querySelector('[data-w="' + k + '"]').value; }
    function prefs() {
      var to = {};
      out.querySelectorAll("[data-to]").forEach(function (s) { to[s.getAttribute("data-to")] = s.value; });
      return to;
    }
    function call(send, force) {
      return panel("adminWelcome3", { adId: ad.id, email: val("email"), email2: val("email2"), to: prefs(), contact: val("contact"), send: !!send, force: !!force });
    }
    out.querySelector('[data-w="savepref"]').onclick = function () {
      var pr = out.querySelector('[data-w="pr"]');
      panel("adminMailPrefs", { adId: ad.id, email: val("email"), email2: val("email2"), to: prefs() }).then(function (j) {
        if (j.ok) { ad.email2 = j.email2; ad.mail_to = j.mail_to; if (j.email) ad.panel_email = j.email; pr.innerHTML = '<span style="color:#3fb950">✓</span>'; } else pr.textContent = "Fehler · Hata: " + (j.error || "?");
      });
    };
    function wa(t) { return "https://wa.me/" + num + "?text=" + encodeURIComponent(t); }
    function show(j) {
      if (!j.ok) { box.innerHTML = '<p style="color:#f85149">Fehler · Hata: ' + e(j.error || "?") + "</p>"; return; }
      // 2026-11-30: WhatsApp test links (owner's own number) for the 3 messages
      var wt = out.querySelector('[data-w="watest"]');
      if (wt) {
        var tn = function () { return String(out.querySelector('[data-w="watestnum"]').value || "").replace(/[^\d]/g, ""); };
        wt.innerHTML = [j.text1, j.text2, j.text3].map(function (t, i) {
          return '<button type="button" data-wat="' + i + '" style="' + BTN + ';background:#25D366;border-color:#25D366;color:#000;font-weight:700">💬 WhatsApp-Test ' + (i + 1) + "</button>";
        }).join(" ");
        var texts = [j.text1, j.text2, j.text3];
        wt.querySelectorAll("[data-wat]").forEach(function (bt) {
          bt.onclick = function () { window.open("https://wa.me/" + tn() + "?text=" + encodeURIComponent("[TEST]\n" + texts[Number(bt.dataset.wat)]), "_blank", "noopener"); };
        });
      }
      box.innerHTML = [["1 · Willkommen · Hoş geldin", j.text1], ["2 · Panel + Anleitung + Video · Panel + kılavuz + video", j.text2], ["3 · Teilen (WhatsApp & Social Media) · Paylaşım paketi", j.text3]].map(function (m, i) {
        return '<p style="margin:10px 0 4px;color:#8b949e">Nachricht · Mesaj ' + e(m[0]) + '</p><textarea readonly rows="7" style="' + INPUT + ';font-size:12px">' + e(m[1]) + "</textarea>" +
          '<button type="button" data-copy="' + i + '" style="' + BTN + '">📋 Kopieren</button> ' +
          (num ? '<a href="' + e(wa(m[1])) + '" target="_blank" rel="noopener" style="' + BTN + ';text-decoration:none;display:inline-block;background:#25D366;border-color:#25D366;color:#000">💬 WhatsApp ' + (i + 1) + "</a>" : "");
      }).join("") +
        (num ? '<div style="margin-top:10px"><button type="button" data-w="wadone" style="' + BTN + '">✓ Per WhatsApp gesendet · WhatsApp ile gönderildi</button></div>' : "");
      box.querySelectorAll("[data-copy]").forEach(function (c) {
        c.onclick = function () { var t = box.querySelectorAll("textarea")[Number(c.dataset.copy)]; t.select(); try { navigator.clipboard.writeText(t.value); } catch (x) { document.execCommand("copy"); } c.textContent = "✓ kopiert"; };
      });
      var wd = box.querySelector('[data-w="wadone"]');
      if (wd) wd.onclick = function () { panel("adminWelcome", { adId: ad.id, mark: "wa" }).then(function (k) { if (k.ok) { ad.welcome_log = k.welcome_log; wd.textContent = "✓ notiert · kaydedildi"; } }); };
    }
    call(false).then(show);
    out.querySelector('[data-w="again"]').onclick = function () { box.innerHTML = "⏳"; call(false).then(show); };
    var tb = out.querySelector('[data-w="test"]');
    tb.onclick = function () {
      var tr = out.querySelector('[data-w="tr"]'), to = val("testto");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) { tr.textContent = "E-Mail fehlt · e-posta eksik"; return; }
      tb.disabled = true; tr.textContent = "⏳";
      panel("adminWelcomeTest", { adId: ad.id, to: to, contact: val("contact") }).then(function (j) {
        tb.disabled = false;
        tr.innerHTML = j.ok ? '<span style="color:#3fb950">✓ 3 Test-E-Mails → ' + e(j.to) + "</span>" : '<span style="color:#f85149">' + (j.count || 0) + "/3 · " + e(j.error || "Fehler") + "</span>";
      });
    };
    var md = out.querySelector('[data-w="mail"]');
    md.onclick = function () {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val("email"))) { r.textContent = "E-Mail fehlt · e-posta eksik"; return; }
      var targets = [val("email"), val("email2")].filter(function (x) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x); }).join(" + ");
      if (!confirm("Willkommenspaket senden an · gönderilecek: " + targets + " (wie oben gewählt · yukarıdaki seçime göre)?")) return;
      md.disabled = true; r.textContent = "⏳";
      function send(force) {
        call(true, force).then(function (j) {
          md.disabled = false;
          // 2026-11-27 (owner "UYGULA c–f"): same address already got it -> ask first
          if (!j.ok && j.error === "already_sent") {
            if (confirm("Schon gesendet an · zaten gönderildi: " + (j.already || []).join(", ") + "\nTrotzdem noch einmal senden? · Yine de gönderilsin mi?")) { md.disabled = true; r.textContent = "⏳"; send(true); }
            else r.textContent = "Nicht gesendet · gönderilmedi";
            return;
          }
          if (!j.ok) { r.textContent = "Fehler · Hata: " + (j.error || "?"); return; }
          ad.welcome_log = j.welcome_log || ad.welcome_log;
          r.innerHTML = j.mailed ? '<span style="color:#3fb950">✓ ' + j.count + " E-Mails gesendet · e-posta gönderildi → " + e(j.email) + "</span>" : '<span style="color:#f85149">' + (j.count || 0) + " gesendet · gönderildi</span>";
          show(j);
        });
      }
      send(false);
    };
  }

  // 2026-11-27 (owner "UYGULA 1-7, a"): status of all sponsors + "send to everyone who has not got it yet" + auto switch
  function welcomeOverview(ads, body) {
    var box = document.createElement("div");
    box.style.cssText = "background:#0d1117;border:1px solid #30363d;border-radius:12px;padding:12px;margin:0 0 12px";
    body.insertBefore(box, body.firstChild);
    function has(a) { return a.welcome_log && a.welcome_log.length; }
    function mail(a) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.panel_email || a.email || "") || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.email2 || ""); }
    function draw() {
      var list = ads.filter(function (a) { return a.active !== 0 && !a.own; });
      var done = list.filter(has), open = list.filter(function (a) { return !has(a); });
      var canMail = open.filter(mail), waOnly = open.filter(function (a) { return !mail(a) && a.link_wa; }), none = open.filter(function (a) { return !mail(a) && !a.link_wa; });
      box.innerHTML = "<b>👋 Willkommenspaket · Hoş geldin paketi</b> – ✓ " + done.length + " gesendet · gönderildi, ⏳ " + open.length + " offen · bekliyor" +
        '<div style="font-size:12.5px;color:#8b949e;margin:6px 0">' +
        (canMail.length ? "📧 E-Mail möglich: " + e(canMail.map(function (a) { return a.name; }).join(", ")) + "<br>" : "") +
        (waOnly.length ? "💬 Nur WhatsApp (per Hand, 👋 drücken): " + e(waOnly.map(function (a) { return a.name; }).join(", ")) + "<br>" : "") +
        (none.length ? '<span style="color:#d29922">⚠️ Kein Kontakt · iletişim yok: ' + e(none.map(function (a) { return a.name; }).join(", ")) + "</span>" : "") + "</div>" +
        (canMail.length ? '<button type="button" data-bulk style="' + BTN + ';background:#E30613;border-color:#E30613;color:#fff">📧 Allen ' + canMail.length + " offenen per E-Mail senden · " + canMail.length + " sponsora e-postayla gönder</button> " : "") +
        '<label style="margin-left:6px;cursor:pointer"><input type="checkbox" data-auto> Neue Sponsoren automatisch · Yeni sponsorlara otomatik</label> <span data-r></span>';
      var auto = box.querySelector("[data-auto]");
      panel("adminWelcomeAuto", {}).then(function (j) { auto.checked = !!(j && j.on); });
      auto.onchange = function () { panel("adminWelcomeAuto", { on: auto.checked }).then(function (j) { auto.checked = !!(j && j.on); }); };
      var bulk = box.querySelector("[data-bulk]"), r = box.querySelector("[data-r]");
      if (bulk) bulk.onclick = function () {
        if (!confirm(canMail.length + " Sponsoren bekommen je 3 E-Mails. Senden? · " + canMail.length + " sponsora üçer e-posta gidecek. Gönderilsin mi?")) return;
        bulk.disabled = true;
        var i = 0, ok = 0, bad = [];
        (function next() {
          if (i >= canMail.length) { draw(); box.querySelector("[data-r]").innerHTML = '<span style="color:#3fb950">✓ ' + ok + " gesendet · gönderildi</span>" + (bad.length ? ' <span style="color:#f85149">Fehler · hata: ' + e(bad.join(", ")) + "</span>" : ""); return; }
          var a = canMail[i++];
          r.textContent = "⏳ " + i + "/" + canMail.length + " " + a.name;
          panel("adminWelcome3", { adId: a.id, send: true }).then(function (j) {
            if (j && j.ok && j.count) { ok++; a.welcome_log = j.welcome_log; } else bad.push(a.name);
            next();
          });
        })();
      };
    }
    draw();
  }

  // ---------- 3. sponsor media ----------
  function media() {
    // 2026-11-17 (owner): closed by default, grouped per sponsor, paged – see admin-sponsors-plus.js
    if (typeof window.mkSponsorMediaV2 === "function") { section("admin-sponsor-media", "📸 Sponsor-Medien · Sponsor medyası"); window.mkSponsorMediaV2(); return; }
    var body = section("admin-sponsor-media", "📸 Sponsor-Medien · Sponsor medyası");
    if (!body) return;
    panel("adminList").then(function (j) {
      body.style.color = "#e6edf3";
      if (!j.media) { body.textContent = "Fehler · Hata: " + (j.error || "?"); return; }
      if (!j.media.length) { body.innerHTML = '<span style="color:#8b949e">Noch nichts hochgeladen · Henüz yükleme yok</span>'; return; }
      body.innerHTML = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px">' + j.media.map(function (m) {
        var src = m.media_key.charAt(0) === "/" || m.media_key.indexOf("https://") === 0 ? m.media_key : "/media/" + m.media_key; // 2026-11-13: seeded pictures live in /assets, 2026-11-14: instagram links
        return '<figure data-id="' + e(m.id) + '" style="margin:0;background:#0d1117;border-radius:12px;overflow:hidden;' + (m.status === "hidden" ? "opacity:.45" : "") + '">' +
          (m.media_type === "instagram" ? '<a href="' + e(src) + '" target="_blank" rel="noopener" style="display:flex;align-items:center;justify-content:center;width:100%;aspect-ratio:1;background:linear-gradient(135deg,#feda75,#d62976,#4f5bd5);color:#fff;font-weight:800;text-decoration:none">📷 Instagram</a>' : m.media_type === "video" ? '<video src="' + e(src) + '" controls preload="metadata" style="width:100%;aspect-ratio:1;object-fit:cover;background:#000"></video>' : '<img src="' + e(src) + '" loading="lazy" style="width:100%;aspect-ratio:1;object-fit:cover">') +
          '<figcaption style="padding:6px 8px;font-size:11.5px"><b>' + e(m.name || m.ad_id) + "</b><br>" + e(m.caption || "") + '<br><span style="color:#8b949e">' + new Date(m.created_at).toLocaleString("de-DE") + (m.status === "hidden" ? " · ausgeblendet" : "") + "</span>" +
          '<div style="display:flex;gap:4px;margin-top:6px"><button type="button" data-s="' + (m.status === "hidden" ? "live" : "hidden") + '" style="' + BTN + ';flex:1;padding:5px">' + (m.status === "hidden" ? "👁 Zeigen" : "🙈 Ausblenden") + '</button><button type="button" data-s="delete" style="' + BTN + ';color:#f85149;padding:5px">🗑</button></div></figcaption></figure>';
      }).join("") + "</div>";
      body.querySelectorAll("button[data-s]").forEach(function (b) {
        b.onclick = function () {
          if (b.dataset.s === "delete" && !confirm("Endgültig löschen? · Kalıcı olarak silinsin mi?")) return;
          panel("adminMedia", { id: b.closest("figure").dataset.id, status: b.dataset.s }).then(media);
        };
      });
    });
  }

  function quicknav() {
    var nav = document.querySelector("#admin-main-view .mk-admin-quicknav");
    if (!nav || nav.querySelector("[href='#admin-stats']")) return;
    nav.insertAdjacentHTML("beforeend",
      '<a href="#admin-werbung" class="chip-btn" style="text-decoration:none">📢 Sponsor-Anzeigen</a>' +
      '<button type="button" class="chip-btn active" onclick="window.openAdForm&&openAdForm()">➕ Neue Anzeige · Yeni sponsor</button>' +
      '<a href="#admin-stats" class="chip-btn" style="text-decoration:none">📊 Statistik</a>' +
      '<a href="#admin-sponsor-panel" class="chip-btn" style="text-decoration:none">🤝 Sponsoren</a>' +
      '<a href="#admin-sponsor-media" class="chip-btn" style="text-decoration:none">📸 Sponsor-Medien</a>');
  }

  var base = window.renderAdminDashboard;
  if (typeof base === "function") {
    window.renderAdminDashboard = function () {
      var r = base.apply(this, arguments);
      try { quicknav(); stats(); sponsors(); media(); } catch (x) {}
      return r;
    };
  }
})();
