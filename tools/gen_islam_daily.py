#!/usr/bin/env python3
"""2026-12-02 (owner "UYGULA" step 2): "Günün Ayeti / Hadisi / Duası" – one small file per day of the year:
   public/assets/islam/gun/001.json … 365.json  = {"gun", "ayet": {...}, "hadis": {...}, "dua": {...}}
Read by the İslam page (/islam/, only today's file) and by the server for the daily story card (via ASSETS).
Source (checked there, same data as the app "İslam Takvimi 26"): Projects/islam-datenbank/data/daily/
  ayetler.json    – Arabic (Uthmani) + Turkish meal (Diyanet, alquran.cloud) + German (Bubenheim)
  sunnetler.json  – hadith (Sahih / Hasan only) + source + number + grade
  dualar_v2.json  – prayers only from the Qur'an and Sahih/Hasan hadith + source link
Run again after the data changes:  python tools/gen_islam_daily.py"""
import json, os, sys
sys.stdout.reconfigure(encoding='utf-8')
SRC = 'C:/Users/mckin/Projects/islam-datenbank/data/daily/'
OUT = 'public/assets/islam/gun/'
ay = json.load(open(SRC + 'ayetler.json', encoding='utf-8'))['ayetler']
ha = json.load(open(SRC + 'sunnetler.json', encoding='utf-8'))
du = json.load(open(SRC + 'dualar_v2.json', encoding='utf-8'))['dualar']
for name, l in (('ayet', ay), ('hadis', ha), ('dua', du)):
    assert len(l) == 365 and [x['gun'] for x in l] == list(range(1, 366)), name
import re
def clean(t):
    """remove leftovers of the source at the end ("Tekrar: 3228 …", "Hadisin geçtiği diğer yer:", lone ":")"""
    t = re.sub(r'\s*(Tekrar[ıi]?\s*:|Hadisin geçtiği diğer yer\s*:).*$', '', t.strip(), flags=re.S)
    return re.sub(r'\s+:$', '', t).strip()
MISSING = []  # text ends with ":" -> the prayer itself is missing in the source (only in the Arabic narration)
os.makedirs(OUT, exist_ok=True)
total = 0
for i in range(365):
    a, h, d = ay[i], ha[i], du[i]
    o = {
        'gun': i + 1,
        # 2026-12-08 (owner: "ayetler yarım yazılamaz"): the COMPLETE passage (bolum_*, see islam-datenbank
        # tools/build_ayet_bolumleri.py) – 'tek' = the single verse of the day
        'ayet': {'sure': a['sure_adi_turkce'], 'ref': a.get('bolum_referans') or a['referans'], 'ar': a.get('bolum_arapca') or a['arapca'],
                 'tr': a.get('bolum_turkce') or a['turkce_meal'], 'de': a.get('bolum_almanca') or a.get('almanca_meal', ''),
                 'tek': a['referans'],
                 # 2026-12-08 (owner "uygula"): link to Diyanet's own tefsir (Kur'an Yolu) – the text is not copied (encrypted + copyright)
                 'tefsir': 'https://kuran.diyanet.gov.tr/tefsir/sure/%d/ayet/%s?kaynak=1' % (a['sure_no'], (a.get('bolum_referans') or a['referans']).split(':')[1].split('-')[0]),
                 'url': 'https://quran.com/' + (a.get('bolum_referans') or a['referans']).replace(':', '/'),
                 'kaynak': (a.get('bolum_meal') or 'Diyanet') + ' (alquran.cloud)' if a.get('bolum_meal') else 'Diyanet meali (alquran.cloud)'},
        'hadis': {'baslik': h['baslik'], 'tr': clean(h['hadis_metni']), 'sunnet': h['sunnet_uygulamasi'], 'kaynak': h['kaynak_adi'], 'bolum': h.get('bolum', ''),
                  'no': str(h.get('hadis_numarasi', '')), 'derece': h['derece']},
        # Arabic only for Qur'an prayers (for hadith prayers it is the whole narration with isnad)
        'dua': {'tur': d['tur'], 'ar': d['arapca'] if d['tur'] == 'kuran' or clean(d['turkce']).endswith(':') else '', 'tr': clean(d['turkce']), 'eksik': clean(d['turkce']).endswith(':'), 'de': d.get('almanca', ''), 'kaynak': d['kaynak_adi'],
                'no': str(d.get('numara', '')), 'derece': d['derece'], 'url': d.get('kaynak_url', '')},
    }
    if o['dua']['eksik']: MISSING.append(i + 1)
    s = json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    total += len(s.encode('utf-8'))
    open(OUT + '%03d.json' % (i + 1), 'w', encoding='utf-8', newline='\n').write(s)
print('dua text cut in the source (ends with ":"), days:', MISSING)
print('365 files', total // 1024, 'KB total, avg', total // 365 // 1024, 'KB')
