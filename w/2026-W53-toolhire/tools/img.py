#!/usr/bin/env python3
# Back by Monday — photo pipeline. Reads the originals kept in refs/stock/used (and the cut-outs in refs/cut),
# writes webp into assets/img and the matching assets/img/credits.json.   python3 tools/img.py
# The pegboard is not a photograph: it is drawn here, and credits.json says so.
import json, os
from PIL import Image, ImageDraw, ImageFilter
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
USED = os.path.join(ROOT, 'refs/stock/used'); CUT = os.path.join(ROOT, 'refs/cut'); OUT = os.path.join(ROOT, 'assets/img')
# out name: [source photo, cut-out png or null, longest side, what it shows, crop as fractions x0 y0 x1 y1, boxes to blur (a maker's label too small to crop out)]
PLAN = json.load(open(os.path.join(ROOT, 'tools/img-plan.json')))
credits = {c['file']: c for c in json.load(open(os.path.join(USED, 'credits.json')))}
os.makedirs(OUT, exist_ok=True)
out = []
for name, row in PLAN.items():
    src, cut, side, alt = row[:4]
    im = Image.open(os.path.join(CUT, cut) if cut else os.path.join(USED, src))
    im = im.convert('RGBA' if cut else 'RGB')
    W, H = im.size
    for (a, b, c, d) in (row[5] if len(row) > 5 else []):
        box = (round(a * W), round(b * H), round(c * W), round(d * H)); im.paste(im.crop(box).filter(ImageFilter.GaussianBlur(7)), box)
    if len(row) > 4 and row[4]:
        a, b, c, d = row[4]; im = im.crop((round(a * W), round(b * H), round(c * W), round(d * H)))
    w, h = im.size; k = min(1, side / max(w, h))
    if k < 1: im = im.resize((round(w * k), round(h * k)), Image.LANCZOS)
    f = name + '.webp'; im.save(os.path.join(OUT, f), 'WEBP', quality=86 if cut else 76, method=6)
    c = credits[src]
    out.append({'file': f, 'shows': alt, 'cutout': bool(cut), 'w': im.size[0], 'h': im.size[1], 'source': 'Unsplash', 'page': c['page'], 'license': c['license'], 'query': c.get('query', '')})

# the pegboard: one tile, 64 px, a hole every 32 px, drawn at four times the size and shrunk so the holes are round
S = 64 * 4; tile = Image.new('RGB', (S, S), (227, 224, 218)); d = ImageDraw.Draw(tile)
for cx in (S // 4, 3 * S // 4):
    for cy in (S // 4, 3 * S // 4):
        r = 15; d.ellipse((cx - r, cy - r + 3, cx + r, cy + r + 3), fill=(244, 243, 240)); d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(58, 52, 46)); d.ellipse((cx - r + 4, cy - r + 7, cx + r - 2, cy + r), fill=(34, 30, 26))
tile = tile.resize((128, 128), Image.LANCZOS); tile.save(os.path.join(OUT, 'pegboard.webp'), 'WEBP', quality=90, method=6)
out.append({'file': 'pegboard.webp', 'shows': 'Pegboard pattern', 'cutout': False, 'w': 128, 'h': 128, 'source': 'Drawn by tools/img.py', 'page': '', 'license': 'Made for this site', 'query': ''})
json.dump(out, open(os.path.join(OUT, 'credits.json'), 'w'), indent=1, ensure_ascii=False)
print(len(out), 'images', round(sum(os.path.getsize(os.path.join(OUT, o['file'])) for o in out) / 1e6, 2), 'MB')
