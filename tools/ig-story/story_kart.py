import os, sys, json
sys.stdout.reconfigure(encoding='utf-8')
from PIL import Image, ImageDraw, ImageFont
SP = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(SP, 'trend2'); os.makedirs(OUT, exist_ok=True)
G = 'C:/Windows/Fonts/'
def F(n, s): return ImageFont.truetype(G + n, s)
B, R = 'segoeuib.ttf', 'segoeui.ttf'
TXT, SOFT = (250, 247, 238), (200, 214, 226)
logo = Image.open(r'C:\Users\mckin\mykiezberlin.com\public\assets\images\mykiez_logo.png').convert('RGBA'); logo.thumbnail((150, 150))

# kind: berlin (red accent) / trend (blue accent)
THEME = {'berlin': ((40, 10, 14), (200, 30, 45), 'BERLİN · HEUTE / BUGÜN'),
         'trend': ((8, 20, 48), (66, 133, 244), 'GOOGLE TRENDS 2026 · DEUTSCHLAND')}

CARDS = [
 ('b1', 'berlin', 'Charlottenburg', 'Sabah silahlı saldırı: 1 ölü, 1 ağır yaralı', 'Schüsse am Morgen: ein Toter, ein Schwerverletzter',
  ['Olayın arka planı belirsiz. Polis tanık arıyor.', 'Hintergrund unklar. Die Polizei sucht Zeugen.'], 'Quelle / Kaynak: Tagesspiegel'),
 ('b2', 'berlin', 'Oberschöneweide', 'Apartman yangını: 12 kişi kurtarıldı', 'Brand im Mehrfamilienhaus: 12 Menschen gerettet',
  ['Birkaç yaralı var. Sakinler şimdilik evlerine dönemiyor.', 'Mehrere Verletzte. Bewohner können vorerst nicht zurück.'], 'Quelle / Kaynak: Tagesspiegel'),
 ('b3', 'berlin', 'Friedrichshain · Rigaer Straße', 'Salı günü tahliye: yasak bölge', 'Räumung am Dienstag: Sperrgebiet',
  ['Polis bölgede gösteri yasağı ilan ediyor.', 'Die Polizei richtet ein Versammlungsverbot ein.'], 'Quelle / Kaynak: Tagesspiegel'),
 ('b4', 'berlin', 'Westend', '92 yaşında yaya hayatını kaybetti', '92-jähriger Fußgänger tödlich verletzt',
  ['Sürücü olay yerinden kaçtı.', 'Der Autofahrer flüchtete.'], 'Quelle / Kaynak: Tagesspiegel'),
 ('b5', 'berlin', 'Berlin & Brandenburg', 'Kardan sonra buzlanma – dikkat!', 'Nach dem Schnee: Glätte – Vorsicht!',
  ['Hastanelerde çok sayıda kaygan zemin kazası.', 'Viele Glätteunfälle in den Kliniken.', 'Salı\'dan itibaren daha ılık. · Ab Dienstag milder.'], 'Quelle / Kaynak: Tagesspiegel'),
 ('t1', 'trend', 'En çok aranan · Meistgesucht', '1. Futbol Dünya Kupası', '1. Fußball-WM',
  ['2. Baltık\'taki balina „Timmy“ · Wal in der Ostsee', '3. İran savaşı · Irankrieg'], 'Quelle / Kaynak: Google Jahresrückblick 2026'),
 ('t2', 'trend', 'Top 10\'da · In den Top 10', 'GTA 6 (5.) ve Claude (9.)', 'GTA 6 (Platz 5) und Claude (Platz 9)',
  ['Ayrıca: Hentbol EM, Hantavirüs, „67“', 'Außerdem: Handball-EM, Hantavirus, „67“'], 'Quelle / Kaynak: Google Jahresrückblick 2026'),
 ('t3', 'trend', 'En çok sorulan · Meistgefragt', 'Dizel neden benzinden pahalı?', 'Warum ist Diesel teurer als Benzin?',
  ['2026\'da Almanya\'da en çok sorulan soru', 'Die häufigste Frage 2026 in Deutschland'], 'Quelle / Kaynak: Google Jahresrückblick 2026'),
 ('t4', 'trend', 'Kişiler · Diziler · Seyahat', 'Ulmen · Klopp · Vonn', 'Personen: Ulmen, Klopp, Vonn',
  ['Diziler / Serien: GZSZ · Babylon Berlin', 'Seyahat / Reisen: Kreuzfahrt · Lufthansa'], 'Quelle / Kaynak: Google Jahresrückblick 2026'),
]

def fit(d, s, f, maxw):
    while d.textlength(s, font=f) > maxw and f.size > 28: f = f.font_variant(size=f.size - 2)
    return f
def ctext(d, y, s, f, c, maxw=960):
    f = fit(d, s, f, maxw); d.text(((1080 - d.textlength(s, font=f)) / 2, y), s, font=f, fill=c); return f.size
def wrap(d, s, f, maxw):
    out, line = [], ''
    for w in s.split():
        t = (line + ' ' + w).strip()
        if d.textlength(t, font=f) <= maxw: line = t
        else: out.append(line); line = w
    if line: out.append(line)
    return out

meta = []
for cid, kind, place, tr, de, extra, src in CARDS:
    bg, acc, top = THEME[kind]
    im = Image.new('RGB', (1080, 1920), bg); d = ImageDraw.Draw(im)
    for y in range(1920):  # soft vertical gradient
        k = y / 1920; d.line([(0, y), (1080, y)], fill=tuple(int(bg[i] * (1 - k * 0.5) + 4 * k) for i in range(3)))
    d.rectangle((30, 30, 1050, 1890), outline=acc, width=5)
    d.rounded_rectangle((90, 170, 990, 250), radius=40, fill=acc)
    ctext(d, 183, top, F(B, 40), (255, 255, 255), 860)
    ctext(d, 300, place, F(B, 50), SOFT)
    # 2026-12-14 (owner UYGULA B): text only in the upper part (<=1250), free band 1290-1420 for the link sticker
    def block(sc, draw):
        y = 440
        for s in wrap(d, tr, F(B, int(92*sc)), 940):
            if draw: ctext(d, y, s, F(B, int(92*sc)), TXT)
            y += int(112*sc)
        y += int(40*sc)
        if draw: d.line((340, y, 740, y), fill=acc, width=4)
        y += int(50*sc)
        for s in wrap(d, de, F(B, int(70*sc)), 940):
            if draw: ctext(d, y, s, F(B, int(70*sc)), (255, 214, 102))
            y += int(90*sc)
        y += int(50*sc)
        for e in extra:
            for s in wrap(d, e, F(R, int(50*sc)), 920):
                if draw: ctext(d, y, s, F(R, int(50*sc)), SOFT)
                y += int(68*sc)
            y += int(18*sc)
        return y
    sc = 1.0
    while block(sc, False) > 1250 and sc > 0.6: sc -= 0.04
    block(sc, True)
    d.rounded_rectangle((200, 1290, 880, 1420), radius=30, outline=(90, 105, 125), width=2)
    by = 1460
    d.rounded_rectangle((90, by, 990, by + 130), radius=65, fill=(255, 214, 102))
    ctext(d, by + 14, 'Devamı · Mehr lesen', F(B, 44), (20, 20, 20))
    ctext(d, by + 70, 'mykiezberlin.com', F(B, 40), (20, 20, 20))
    ctext(d, by + 150, src, F(R, 32), (160, 175, 190))
    cx, cy = 540, 1770; d.ellipse((cx - 92, cy - 92, cx + 92, cy + 92), fill=(250, 246, 232), outline=acc, width=4)
    im.paste(logo, (cx - logo.width // 2, cy - logo.height // 2), logo)
    im.save(os.path.join(OUT, f'trend-{cid}.jpg'), quality=86, optimize=True)
    meta.append({'id': cid, 'kind': kind, 'place': place, 'tr': tr, 'de': de, 'extra': extra, 'src': src})
json.dump(meta, open(os.path.join(SP, 'trend2_meta.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(meta), 'kart')
