// 2026-12-02 (owner "UYGULA" step 4): death notices on the İslam page – list (7 days) + form to send one (admin approves first).
// Under every notice the same condolence box opens automatically.
(function () {
  "use strict";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var box = document.getElementById("vefat");
  if (!box) return;
  function taziye(t) {
    return '<div class="taziye"><b>' + esc(t.tr) + '</b><p class="ar" lang="ar" dir="rtl" style="text-align:center;font-size:28px;margin:6px 0">' + esc(t.ar) + "</p>" +
      '<p class="de" style="text-align:center">' + esc(t.okunus) + '</p><p style="text-align:center">' + esc(t.dua) + "</p></div>";
  }
  function list(j) {
    var items = j.items || [];
    return (items.length ? items.map(function (v) {
      return '<div class="box vefat"><div class="cardrow">' + (v.card ? '<a href="' + esc(v.card) + '" target="_blank" rel="noopener"><img class="thumb" src="' + esc(v.card) + '" alt="' + esc(v.name) + '" loading="lazy"></a>' : "") +
        '<div><div class="kick" style="color:#cfcfcf">Vefat</div><h3 style="color:#fff">' + esc(v.name) + (v.age ? " <small>(" + esc(v.age) + (/^\d+$/.test(v.age) ? " yaşında" : "") + ")</small>" : "") + "</h3>" +
        (v.died_on ? "<p>" + esc(v.died_on) + " tarihinde vefat etmiştir.</p>" : "") +
        (v.cenaze ? "<p><b>Cenaze namazı:</b> " + esc(v.cenaze) + "</p>" : "") + (v.defin ? "<p><b>Defin:</b> " + esc(v.defin) + "</p>" : "") + (v.note ? "<p>" + esc(v.note) + "</p>" : "") +
        "</div></div>" + taziye(j.taziye) + "</div>";
    }).join("") : '<p class="st">Şu an yayında vefat ilanı yok.</p>') +
      '<button type="button" class="more" id="vefat-open">🕊 Vefat ilanı ver ▾</button><form id="vefat-form" class="box" hidden>' +
      '<p class="st">İlanı yakını olarak siz gönderirsiniz; yayından önce My Kiez Berlin ekibi kontrol eder. İlan İslam sayfasında 7 gün, story olarak 3 gün görünür. Telefon / e-posta sadece ekip içindir, yayınlanmaz.</p>' +
      '<label>Vefat edenin adı soyadı *<input name="name" required maxlength="80"></label>' +
      '<label>Yaşı<input name="age" maxlength="12"></label>' +
      '<label>Vefat tarihi<input name="died_on" maxlength="40" placeholder="ör. 2 Aralık 2026"></label>' +
      '<label>Cenaze namazı (cami, gün, saat)<input name="cenaze" maxlength="240"></label>' +
      '<label>Defin yeri<input name="defin" maxlength="160" placeholder="ör. Türkiye / Berlin"></label>' +
      '<label>Not (isteğe bağlı)<textarea name="note" maxlength="400" rows="2"></textarea></label>' +
      '<label>Fotoğraf (isteğe bağlı)<input name="photo" type="file" accept="image/jpeg,image/png,image/webp"></label>' +
      '<label>Adınız *<input name="sender" required maxlength="80"></label>' +
      '<label>Telefon veya e-posta (yayınlanmaz) *<input name="contact" required maxlength="120"></label>' +
      '<label class="chk"><input type="checkbox" name="consent" value="1" required> Vefat edenin yakınıyım; bu ilanın ve fotoğrafın yayınlanmasına ailesi adına izin veriyorum. *</label>' +
      '<button type="submit" class="send">Gönder</button><span id="vefat-st" class="st"></span></form>';
  }
  function bind() {
    var f = document.getElementById("vefat-form"), st = document.getElementById("vefat-st");
    document.getElementById("vefat-open").onclick = function () { f.hidden = !f.hidden; };
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var btn = f.querySelector(".send"); btn.disabled = true; st.textContent = " gönderiliyor…";
      fetch("/api/vefat", { method: "POST", body: new FormData(f) }).then(function (r) { return r.json().then(function (j) { return [r.status, j]; }); }).then(function (x) {
        if (x[0] === 201) { f.reset(); f.hidden = true; st.textContent = ""; document.getElementById("vefat-open").insertAdjacentHTML("afterend", '<p class="st" style="color:#f0d682">Teşekkürler. İlanınız kontrol edildikten sonra yayınlanacak. Başınız sağ olsun.</p>'); }
        else st.textContent = " Hata: " + ({ name: "ad soyad eksik", sender: "adınız ve iletişim bilgisi eksik", consent: "izin kutusunu işaretleyin", too_many: "çok fazla gönderim, biraz sonra deneyin", photo_type: "fotoğraf JPG/PNG/WEBP olmalı", photo_big: "fotoğraf 8 MB'tan büyük" }[x[1] && x[1].error] || "gönderilemedi");
        btn.disabled = false;
      }).catch(function () { st.textContent = " Bağlantı hatası, tekrar deneyin."; btn.disabled = false; });
    };
  }
  fetch("/api/vefat", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) { box.innerHTML = list(j); bind(); })
    .catch(function () { box.innerHTML = '<p class="st">Vefat ilanları şu an yüklenemedi.</p>'; });
})();
