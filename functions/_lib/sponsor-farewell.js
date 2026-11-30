// 2026-11-30 (owner "UYGULA"): farewell for a sponsor that stops (first: Aesthetic Laser Lyas).
// Thanks, panel link cancelled at once, data never shared with third parties, everything removed within 48 hours.
// Accounting lines (ledger) are NOT mentioned as deleted – they must be kept by law.
import { SUPPORT_MAIL, SUPPORT_WA } from "./sponsor-welcome.js";

export function farewellText(ad) {
  const firm = (ad && ad.name) || "";
  const text =
`🇩🇪 Sehr geehrtes Team von ${firm},

vielen Dank, dass Sie My Kiez Berlin ausprobiert und uns Ihr Vertrauen geschenkt haben. Wir respektieren Ihre Entscheidung, die Zusammenarbeit nicht fortzusetzen.

Hiermit bestätigen wir Ihnen:
• Ihr Sponsor-Zugang (Sponsor-Link) wurde sofort deaktiviert.
• Ihre Bilder, Videos, Adresse und Telefonnummern werden in keiner Weise an Dritte oder andere Institutionen weitergegeben.
• Innerhalb von 48 Stunden werden alle Ihre Inhalte von unserer Website, aus unserer App und von unseren Social-Media-Kanälen entfernt.

Wir wünschen Ihnen und Ihrem Team für die Zukunft alles Gute und viel Erfolg. Sollten Sie später wieder Interesse haben, sind Sie jederzeit herzlich willkommen.

Wir würden uns freuen, wenn Sie uns weiterhin auf Instagram, Facebook und TikTok folgen und unsere Beiträge mit einem „Gefällt mir“ unterstützen. Und wenn Sie mit uns zufrieden waren, empfehlen Sie My Kiez Berlin gerne in Ihrem Umfeld weiter – das bedeutet uns sehr viel.

Mit freundlichen Grüßen
Ihr My Kiez Berlin Team

————————————

🇹🇷 Değerli ${firm} ekibi,

My Kiez Berlin'i denediğiniz ve bize güvendiğiniz için çok teşekkür ederiz. İş birliğini sürdürmeme kararınıza saygı duyuyoruz.

Size şunları teyit ederiz:
• Sponsor erişiminiz (sponsor linki) hemen iptal edilmiştir.
• Resimleriniz, videolarınız, adresiniz ve telefon numaralarınız hiçbir şekilde üçüncü şahıs veya kurumlarla paylaşılmayacaktır.
• 48 saat içinde tüm içerikleriniz web sitemizden, uygulamamızdan ve sosyal medya kanallarımızdan silinecektir.

Size ve ekibinize gelecekte bol başarılar dileriz. İleride yeniden ilgi duyarsanız her zaman memnuniyetle bekleriz.

Bizi Instagram, Facebook ve TikTok'ta takip etmeye ve paylaşımlarımızı beğenmeye devam ederseniz çok seviniriz. Bizden memnun kaldıysanız My Kiez Berlin'i çevrenize tavsiye etmeniz bizim için çok değerli olur.

Saygılarımızla,
My Kiez Berlin Ekibi

📲 mykiezberlin.com
${SUPPORT_MAIL} · WhatsApp ${SUPPORT_WA}`;
  return { subject: `Vielen Dank & Bestätigung · Teşekkürler ve teyit – ${firm}`, text };
}
