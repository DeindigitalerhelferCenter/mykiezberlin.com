#!/usr/bin/env python3
"""2026-12-02 (owner "UYGULA" step 5): Berlin prayer times of Diyanet (official, same as DITIB mosques) -> one static file per year:
   public/assets/islam/namaz/berlin-YYYY.json = {"kaynak", "sehir", "gunler": {"YYYY-MM-DD": [imsak, gunes, ogle, ikindi, aksam, yatsi, hicri]}}
Source page (yearly table): https://namazvakitleri.diyanet.gov.tr/tr-TR/11002/berlin-icin-namaz-vakti
Usage: python tools/gen_namaz.py <saved html file>   (run again when Diyanet shows the next year, usually late December)"""
import html, json, re, sys
sys.stdout.reconfigure(encoding='utf-8')
MI = {'Ocak': 1, 'Şubat': 2, 'Mart': 3, 'Nisan': 4, 'Mayıs': 5, 'Haziran': 6, 'Temmuz': 7, 'Ağustos': 8, 'Eylül': 9, 'Ekim': 10, 'Kasım': 11, 'Aralık': 12}
t = open(sys.argv[1], encoding='utf-8', errors='ignore').read()
days = {}
for r in re.findall(r'<tr[^>]*>(.*?)</tr>', t, re.S):
    c = [html.unescape(re.sub(r'<[^>]+>', '', x)).strip() for x in re.findall(r'<td[^>]*>(.*?)</td>', r, re.S)]
    m = re.match(r'(\d{2}) (\S+) (\d{4})', c[0]) if len(c) == 8 else None
    if not m or m.group(2) not in MI or not all(re.match(r'^\d{2}:\d{2}$', x) for x in c[2:8]): continue
    iso = '%s-%02d-%s' % (m.group(3), MI[m.group(2)], m.group(1))
    days[iso] = c[2:8] + [c[1]]
years = sorted({k[:4] for k in days})
for y in years:
    d = {k: v for k, v in sorted(days.items()) if k.startswith(y)}
    json.dump({'kaynak': 'Diyanet İşleri Başkanlığı – namazvakitleri.diyanet.gov.tr (Berlin)', 'sehir': 'Berlin', 'gunler': d},
              open('public/assets/islam/namaz/berlin-%s.json' % y, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
    print(y, len(d), 'gün', min(d), max(d))
