#!/usr/bin/env python3
"""2026-12-02 (owner "UYGULA" step 5): Berlin mosques for the İslam page -> public/assets/islam/camiler-berlin.json
Source: OpenStreetMap (Overpass API, amenity=place_of_worship + religion=muslim inside Berlin), © OpenStreetMap contributors, ODbL.
Raw answer saved in tools/osm-camiler-berlin.json. Refresh:
  curl --data-urlencode 'data=[out:json][timeout:90];area["name"="Berlin"]["admin_level"="4"]->.b;(nwr["amenity"="place_of_worship"]["religion"="muslim"](area.b););out center tags;' https://overpass-api.de/api/interpreter -o tools/osm-camiler-berlin.json
  python tools/gen_camiler.py"""
import json, sys
sys.stdout.reconfigure(encoding='utf-8')
d = json.load(open('tools/osm-camiler-berlin.json', encoding='utf-8'))
out = []
for e in d['elements']:
    t = e.get('tags', {})
    if not t.get('name'): continue
    lat = e.get('lat') or (e.get('center') or {}).get('lat'); lon = e.get('lon') or (e.get('center') or {}).get('lon')
    if lat is None: continue
    adr = ' '.join(x for x in [t.get('addr:street', ''), t.get('addr:housenumber', '')] if x)
    if t.get('addr:postcode') or t.get('addr:city'): adr += (', ' if adr else '') + ' '.join(x for x in [t.get('addr:postcode', ''), t.get('addr:city', 'Berlin')] if x)
    out.append({'ad': t['name'], 'adres': adr, 'lat': round(lat, 6), 'lon': round(lon, 6), 'web': t.get('website') or t.get('contact:website') or '',
                'mezhep': t.get('denomination', ''), 'dernek': t.get('operator', '')})
out.sort(key=lambda x: x['ad'].lower())
json.dump({'kaynak': '© OpenStreetMap katkıda bulunanlar (ODbL)', 'camiler': out}, open('public/assets/islam/camiler-berlin.json', 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'cami;', sum(1 for x in out if x['adres']), 'adresli')
