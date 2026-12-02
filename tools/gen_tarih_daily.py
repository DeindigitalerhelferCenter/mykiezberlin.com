#!/usr/bin/env python3
"""2026-12-02 (owner): writes public/tarih-daily.js from public/assets/tarih/index.json
(the cards come from Projects/islam-datenbank/tools/render_tarih_kartlari.py). Run again after new cards."""
import json, sys
sys.stdout.reconfigure(encoding='utf-8')
idx = json.load(open('public/assets/tarih/index.json', encoding='utf-8'))
days = {k: [v['n'], v['first'][:110]] for k, v in sorted(idx.items())}
tpl = open('tools/tarih-daily.tpl.js', encoding='utf-8').read()
open('public/tarih-daily.js', 'w', encoding='utf-8', newline='\n').write(tpl.replace('/*DAYS*/{}', json.dumps(days, ensure_ascii=False, separators=(',', ':'))))
print('tarih-daily.js', len(days), 'gün')
