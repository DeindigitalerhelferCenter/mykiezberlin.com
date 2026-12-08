#!/usr/bin/env python3
"""2026-12-08 (owner "UYGULA B"): "Tarihte Bugün" in 3 calendars (Türkiye / Almanya / Dünya) – one small file per day:
   public/assets/takvim3/MM-DD.json = {"TR": [{y, t, u}], "DE": [...], "WORLD": [...]}
Source: Projects/islam-datenbank/data/tarihte_bugun/takvim3.json (tools/build_takvim3.py there: only events whose exact date
is written in the linked Wikipedia article). Read by functions/_lib/takvim3.js (story cards) and the İslam page.
Run again after the data changes:  python tools/gen_takvim3.py"""
import json, os, sys
sys.stdout.reconfigure(encoding='utf-8')
SRC = 'C:/Users/mckin/Projects/islam-datenbank/data/tarihte_bugun/takvim3.json'
OUT = 'public/assets/takvim3/'
doc = json.load(open(SRC, encoding='utf-8'))['gunler']
os.makedirs(OUT, exist_ok=True)
clean = lambda t: ' '.join(str(t).replace('\u00ad', '').split())  # soft hyphens of de.wikipedia ("Fossil­fundstelle")
n = {'TR': 0, 'DE': 0, 'WORLD': 0}
for md, v in doc.items():
    o = {c: [{'y': e['year'], 't': clean(e['text']), 'u': e['url']} for e in v.get(c, [])] for c in ('TR', 'DE', 'WORLD')}
    for c in n:
        n[c] += len(o[c])
    open(OUT + md + '.json', 'w', encoding='utf-8', newline='\n').write(json.dumps(o, ensure_ascii=False, separators=(',', ':')))
print(len(doc), 'files', n, 'empty TR/DE/WORLD:', [sum(1 for v in doc.values() if not v.get(c)) for c in ('TR', 'DE', 'WORLD')])
