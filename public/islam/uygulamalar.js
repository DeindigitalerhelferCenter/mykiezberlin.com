// 2026-12-13 (owner "UYGULA" 3): İslam › 📚 Uygulamalar – one card per app/website (planned: 15–20).
// Add a new app = one more line in APPS (img in /assets/uygulamalar/). Cards are small; pictures load only when visible.
(function () {
  var APPS = [
    { key: "peygamberler", t: "Kur'an'da Geçen Peygamberler ve Şahıslar", s: "25 peygamber • 9 şahıs • 350+ resim", tag: "🎬 Video · TR DE FR EN",
      img: "/assets/uygulamalar/peygamberler-tr.webp", href: "/islam/peygamberler/", isNew: "2026-12-13" },
    { key: "kuran26", t: "Kur'an-ı Kerim 26", s: "114 sure • meal • ezan • kıble • tesbih", tag: "📖 Web + Android · Ücretsiz",
      img: "/assets/uygulamalar/kuran-kerim-26-tr.webp?v=2", href: "https://kuran-kerim.bakiciersen.workers.dev/", isNew: "2026-12-18" }
  ];
  var box = document.getElementById("uygulamalar"); if (!box) return;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var now = Date.now();
  box.innerHTML = '<style>' +
    '#uygulamalar .ug{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}' +
    '#uygulamalar .uc{position:relative;display:flex;flex-direction:column;background:#0b3d2e;border:1px solid rgba(212,175,55,.35);border-radius:14px;overflow:hidden;color:#faf7ee;text-decoration:none}' +
    '#uygulamalar .uc img{width:100%;aspect-ratio:1/1;object-fit:cover;display:block;background:#03140e}' +
    '#uygulamalar .uc b{font-size:14px;line-height:1.25;padding:8px 10px 2px}' +
    '#uygulamalar .uc span{font-size:12px;color:#b9cdc2;padding:0 10px}' +
    '#uygulamalar .uc i{font-style:normal;font-size:11px;color:#f0d682;padding:4px 10px 10px}' +
    '#uygulamalar .uc em{position:absolute;top:8px;left:8px;font-style:normal;background:#d4af37;color:#1b2a1f;font-weight:800;font-size:11px;border-radius:999px;padding:2px 8px}' +
    '#uygulamalar .uc .pl{position:absolute;top:calc(50% - 60px);left:calc(50% - 26px);width:52px;height:52px;border-radius:50%;background:rgba(0,0,0,.55);border:2px solid #f0d682;display:flex;align-items:center;justify-content:center;font-size:22px;padding:0;color:#fff}' +
    '</style><div class="ug">' +
    APPS.map(function (a) {
      var nw = a.isNew && now - Date.parse(a.isNew) < 21 * 864e5;
      return '<a class="uc" href="' + esc(a.href) + '"><img src="' + esc(a.img) + '" alt="" loading="lazy" decoding="async">' +
        (a.tag.indexOf("🎬") === 0 ? '<span class="pl" aria-hidden="true">▶</span>' : "") + (nw ? "<em>YENİ</em>" : "") +
        "<b>" + esc(a.t) + "</b><span>" + esc(a.s) + "</span><i>" + esc(a.tag) + "</i></a>";
    }).join("") + "</div>";
})();
