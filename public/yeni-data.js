// 2026-12-02 (owner "UYGULA" 7): "Yeni eklenenler" – one poster per new feature, each in its own colours and drawing.
// Used by: the home page box (public/yeni-box.js), the daily story (functions/api/stories.js imports this file like esma-daily.js).
// Posters: public/assets/yeni/<key>.webp (1080x1920), drawn on the PC with tools/yeni-poster.html (no server CPU).
// Daily story: from 03.12.2026 one poster per day (07:00 Berlin, 24 h). Order: newest features first, then again from the start.
// A NEW feature: add an entry at the TOP (added = date), draw its poster with the tool, commit the .webp.
(function (g) {
  "use strict";
  var ITEMS = [
    { key: "peygamberler", added: "2026-12-13", emoji: "📚", title: "Kur'an'da Geçen Peygamberler", sub: "25 peygamber • 9 şahıs • 350'den fazla resim", points: ["Her peygamberin detaylı hayatı", "Tanıtım videosu 4 dilde", "Her gün 07:00 Günün Peygamberi"], link: "/islam/peygamberler/", cta: "mykiezberlin.com/islam/peygamberler", cats: ["islam"] }, // 2026-12-13 (owner "UYGULA")
    { key: "radyo", v: 2, added: "2026-12-02", emoji: "📻", title: "Radyolarımızı dinlediniz mi?", sub: "34 canlı radyo – tek tıkla, ücretsiz", points: ["Türkçe: TRT, Kral, Power Türk, Metropol FM…", "Berlin: 104.6 RTL, KISS FM, radioeins…", "Dini radyolar: Diyanet, Kur'an Radyo…"], link: "/radyo/", cta: "mykiezberlin.com/radyo", cats: [] },
    { key: "namaz", v: 3, added: "2026-12-02", emoji: "🕰", title: "Berlin namaz vakitleri", sub: "Diyanet'in resmî vakitleri – DİTİB ile aynı", points: ["Sıradaki vakte geri sayım", "Vakit girince hatırlatma", "7 günlük vakit tablosu"], link: "/islam/#namaz-h", cta: "mykiezberlin.com/islam", cats: ["islam"] },
    { key: "kible", v: 3, added: "2026-12-02", emoji: "🧭", title: "Kıble nerede?", sub: "Telefonunuz pusula olsun", points: ["Berlin'den kıble: 137° Güneydoğu", "Android ve iPhone'da çalışır", "Konumunuza göre hesaplar"], link: "/islam/#kible-h", cta: "mykiezberlin.com/islam", cats: ["islam"] },
    { key: "camiler", v: 2, added: "2026-12-02", emoji: "🕌", title: "Berlin'in camileri", sub: "64 cami – adres, yol tarifi, sokak görünümü", points: ["İsim veya semtle arayın", "Yakınımdaki camiler", "Tek dokunuşla yol tarifi"], link: "/islam/#camiler-h", cta: "mykiezberlin.com/islam", cats: ["islam"] },
    { key: "vefat", v: 2, added: "2026-12-02", emoji: "🕊", title: "Vefat ilanları", sub: "Cemaate duyurun – kolay ve ücretsiz", points: ["WhatsApp mesajını yapıştırın, gerisi otomatik", "3 veya 7 gün yayında", "Otomatik başsağlığı metni"], link: "/islam/#vefat", cta: "mykiezberlin.com/islam", cats: ["islam"] },
    { key: "takvim", v: 2, added: "2026-12-02", emoji: "🗓", title: "Dini günler takvimi", sub: "Kandiller ve bayramlar – Diyanet ile birebir", points: ["Sıradaki mübarek gün", "Hicri tarih her gün", "2035'e kadar"], link: "/islam/#takvim-h", cta: "mykiezberlin.com/islam", cats: ["islam"] },
    { key: "gunun", v: 3, added: "2026-12-02", emoji: "📖", title: "Her sabah: Ayet · Hadis · Dua", sub: "Arapçası ve Türkçesiyle", points: ["Her gün 07:00'de yeni", "Story olarak da paylaşılır", "Kaynaklarıyla"], link: "/islam/#gunun-h", cta: "mykiezberlin.com/islam", cats: ["islam"] },
    { key: "esma", v: 3, added: "2026-12-01", emoji: "✨", title: "Günün Esması", sub: "Allah'ın 99 güzel ismi – her gün bir isim", points: ["Anlamı ve açıklaması", "Tüm 99 isim tek sayfada", "Her sabah 07:00"], link: "/islam/#esma-h", cta: "mykiezberlin.com/islam", cats: ["islam"] },
    { key: "tarih", v: 3, added: "2026-12-02", emoji: "📜", title: "Tarihte Bugün", sub: "Bugün neler oldu? – Hicri takvimle", points: ["Her gün yeni olaylar", "Kandil ve bayram günleri", "Kaynaklarıyla"], link: "/islam/#tarih-h", cta: "mykiezberlin.com/islam", cats: ["islam"] }
  ];
  var START = Date.UTC(2026, 11, 3); // 03.12.2026 = poster 1
  /** iso "YYYY-MM-DD" (story day, new day at 07:00 Berlin) -> poster of that day, or null before the start */
  function posterOf(iso) {
    var d = Date.parse(iso + "T00:00:00Z"); if (!(d >= START)) return null;
    var n = Math.round((d - START) / 86400000);
    return ITEMS[n % ITEMS.length];
  }
  // 2026-12-09 (owner "UYGULA A"): v 3 = the owner's own ChatGPT templates (namaz, kible, esma, gunun, tarih)
  // 2026-12-03 (owner): v = new picture of the owner (file <key>-<v>.webp – a new name, so phones do not show the old cached one)
  function file(it) { return it.key + (it.v ? "-" + it.v : "") + ".webp"; }
  function isNew(it, iso) { return (Date.parse(iso + "T00:00:00Z") - Date.parse(it.added + "T00:00:00Z")) / 86400000 <= 14; }
  g.mkYeni = { ITEMS: ITEMS, posterOf: posterOf, isNew: isNew, img: function (it) { return "/assets/yeni/" + file(it); }, file: file };
})(typeof globalThis !== "undefined" ? globalThis : window);
