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
      // 2026-12-02 (owner "UYGULA" 5 → 2c): paste the WhatsApp message -> the fields fill themselves (check before sending)
      '<div class="wa"><label>📋 WhatsApp mesajını buraya yapıştırın (isteğe bağlı)<textarea id="vefat-wa" rows="4" maxlength="3000" placeholder="WhatsApp’ta ilan mesajına uzun basın › Kopyala, sonra buraya yapıştırın"></textarea></label>' +
      '<button type="button" class="more" id="vefat-wa-btn">✨ Metinden doldur</button> <span class="st" id="vefat-wa-st"></span>' +
      '<p class="st">Fotoğraf için: WhatsApp’ta resmi açın › Kaydet (iPhone: Paylaş › Resmi Kaydet), sonra aşağıda “Fotoğraf”tan seçin. My Kiez Berlin uygulamasında (Android) WhatsApp’ta resme “Paylaş › My Kiez Berlin” demeniz yeter.</p></div>' +
      '<label>Vefat edenin adı soyadı *<input name="name" required maxlength="80"></label>' +
      '<label>Yaşı<input name="age" maxlength="12"></label>' +
      '<label>Vefat tarihi<input name="died_on" maxlength="40" placeholder="ör. 2 Aralık 2026"></label>' +
      '<label>Cenaze namazı (cami, gün, saat)<input name="cenaze" maxlength="240"></label>' +
      '<label>Defin yeri<input name="defin" maxlength="160" placeholder="ör. Türkiye / Berlin"></label>' +
      '<label>Not (isteğe bağlı)<textarea name="note" maxlength="400" rows="2"></textarea></label>' +
      '<label>Fotoğraf (isteğe bağlı)<input name="photo" type="file" accept="image/jpeg,image/png,image/webp"></label>' +
      '<label>Adınız *<input name="sender" required maxlength="80"></label>' +
      '<label>Telefon veya e-posta (yayınlanmaz) *<input name="contact" required maxlength="120"></label>' +
      '<fieldset class="days"><legend>İlan ne kadar kalsın? *</legend><label class="chk"><input type="radio" name="days" value="3"> 3 gün</label> <label class="chk"><input type="radio" name="days" value="7" checked> 7 gün</label>' +
      '<span class="st"> (İslam sayfasında ve story’de)</span></fieldset>' +
      '<label class="chk"><input type="checkbox" name="consent" value="1" required> Vefat edenin yakınıyım; bu ilanın ve fotoğrafın yayınlanmasına ailesi adına izin veriyorum. *</label>' +
      '<button type="submit" class="send">Gönder</button><span id="vefat-st" class="st"></span></form>';
  }
  // WhatsApp text -> fields (simple rules; every value can be corrected by hand before sending)
  var AYLAR = "Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık";
  var L = "[A-Za-zÇĞİÖŞÜÂÎÛçğıöşüâîû'’-]+", NM = "([A-ZÇĞİÖŞÜÂÎ]" + L + "(?:\\s+[A-ZÇĞİÖŞÜÂÎ]" + L + "){1,3})";
  function parseWa(t) {
    t = String(t || "").replace(/\r/g, "").replace(/[*_~]/g, "");
    t = t.replace(/[☀-➿️]|[\uD83C-\uDBFF][\uDC00-\uDFFF]/g, " ");
    var flat = t.replace(/\s*\n\s*/g, ". ").replace(/\.\s*\./g, ".").replace(/\s{2,}/g, " ").trim();
    var sent = flat.split(/[.!]\s+/), o = {}, m;
    m = /(\d{1,3})\s*yaş/i.exec(flat) || /\((\d{1,3})\)/.exec(flat); if (m) o.age = m[1];
    m = new RegExp("(?:[Mm]erhum(?:e)?|MERHUM(?:E)?|[Rr]ahmetli|[Vv]efat eden|[Hh]akkın rahmetine kavuşan)\\s*:?\\s*" + NM).exec(flat) ||
        new RegExp(NM + "\\s*(?:\\(\\d{1,3}\\)\\s*)?(?:,?\\s*\\d{1,3}\\s*yaşında\\s*)?(?:[Vv]efat|[Hh]akkın rahmetine|rahmet-i rahman|dar-ı beka|ebedi)").exec(flat);
    if (m) o.name = m[1].trim().replace(/^((Hemşehrimiz|Hemşerimiz|Kardeşimiz|Değerli|Kıymetli|Sevgili|Muhterem|Annemiz|Babamız|Dedemiz|Ninemiz|Amcamız|Halamız|Teyzemiz|Dayımız|Komşumuz|Cemaatimizden)\s+)+/, "");
    m = new RegExp("(\\d{1,2}[./]\\d{1,2}[./]\\d{2,4}|\\d{1,2}\\s+(?:" + AYLAR + ")(?:\\s+\\d{4})?)", "i").exec(flat); if (m) o.died_on = m[1].trim();
    var c = sent.filter(function (x) { return /namaz/i.test(x) || (/cenaze/i.test(x) && !/defn|defin|toprağa/i.test(x)); }); if (c.length) o.cenaze = c.join(". ").slice(0, 240);
    var d = sent.filter(function (x) { return /defn|defin|toprağa|memleket|kabrist|mezarl/i.test(x) && c.indexOf(x) < 0; }); if (d.length) o.defin = d.join(". ").slice(0, 160);
    return o;
  }
  window.mkVefatParse = parseWa; // for checking
  function bind() {
    var f = document.getElementById("vefat-form"), st = document.getElementById("vefat-st");
    var wb = document.getElementById("vefat-wa-btn");
    if (wb) wb.onclick = function () {
      var o = parseWa(document.getElementById("vefat-wa").value), n = 0;
      ["name", "age", "died_on", "cenaze", "defin"].forEach(function (k) { if (o[k] && f.elements[k]) { f.elements[k].value = o[k]; n++; } });
      document.getElementById("vefat-wa-st").textContent = n ? " " + n + " alan dolduruldu – lütfen kontrol edin." : " Metinden bilgi çıkarılamadı, lütfen elle yazın.";
    };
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
