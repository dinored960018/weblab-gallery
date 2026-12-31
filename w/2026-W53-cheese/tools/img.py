#!/usr/bin/env python3
# Board Meeting — photo pipeline. Reads the originals kept in refs/stock/used (and the cut-outs in refs/cut),
# writes webp into assets/img and the matching assets/img/credits.json.   python3 tools/img.py
import json, os, sys
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
USED = os.path.join(ROOT, 'refs/stock/used'); CUT = os.path.join(ROOT, 'refs/cut'); OUT = os.path.join(ROOT, 'assets/img')
# out name: (source photo, cut-out png or None, longest side, what it shows[, crop as fractions x0 y0 x1 y1 — used to keep a brand name out of frame])
PLAN = json.load(open(os.path.join(ROOT, 'tools/img-plan.json')))
credits = {c['file']: c for c in json.load(open(os.path.join(USED, 'credits.json')))}
out = []
for name, row in PLAN.items():
    src, cut, side, alt = row[:4]
    im = Image.open(os.path.join(CUT, cut) if cut else os.path.join(USED, src))
    im = im.convert('RGBA' if cut else 'RGB')
    if len(row) > 4:
        W, H = im.size; a, b, c, d = row[4]; im = im.crop((round(a * W), round(b * H), round(c * W), round(d * H)))
    w, h = im.size; k = min(1, side / max(w, h))
    if k < 1: im = im.resize((round(w * k), round(h * k)), Image.LANCZOS)
    f = name + '.webp'; im.save(os.path.join(OUT, f), 'WEBP', quality=84 if cut else 78, method=6)
    c = credits[src]
    out.append({'file': f, 'shows': alt, 'cutout': bool(cut), 'w': im.size[0], 'h': im.size[1], 'source': 'Unsplash', 'page': c['page'], 'license': c['license'], 'query': c.get('query', '')})
json.dump(out, open(os.path.join(OUT, 'credits.json'), 'w'), indent=1, ensure_ascii=False)
print(len(out), 'images', round(sum(os.path.getsize(os.path.join(OUT, o['file'])) for o in out) / 1e6, 2), 'MB')
