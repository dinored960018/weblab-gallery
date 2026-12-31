#!/usr/bin/env python3
# 빈방 — 첫 화면의 사진과 글꼴. python3 tools/make-map-assets.py refs/stock <글꼴 폴더: @fontsource do-hyeon · gowun-dodum 을 푼 곳>
# 사진: 원본에서 방마다 한 자리를 잘라 640×480 webp. 글꼴: 화면에 쓰는 글자만 남겨 한 파일로 합친다.
import glob, io, json, os, re, shutil, sys, tempfile
from PIL import Image
from fontTools import subset
from fontTools.merge import Merger
from fontTools.ttLib import TTFont
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STOCK, KFONT = sys.argv[1], sys.argv[2]
CROP = {  # 이름: (원본, x, y, 폭, 쓰는 곳) 높이는 폭의 3/4
    'r03': ('inner-06', 425, 440, 760, '지하 1층 0.3평 방'), 'r05': ('unit-06', 190, 505, 750, '2층 0.5평 방'), 'r10': ('room-09', 90, 0, 1420, '3층 1평 방'),
    'r20': ('room-08', 90, 0, 1420, '4층 2평 방'), 'hall': ('hall-02', 0, 470, 1200, '방 설명의 복도')}
credits = []; src_credits = {c['file']: c for c in json.load(open(f'{STOCK}/credits.json'))}
for k, (src, x, y, w, use) in CROP.items():
    im = Image.open(f'{STOCK}/{src}.jpg').convert('RGB'); h = round(w * .75); assert x + w <= im.width and y + h <= im.height, (k, im.size)
    im.crop((x, y, x + w, y + h)).resize((640, 480), Image.LANCZOS).save(f'{HERE}/assets/img/room-{k}.webp', quality=80)
    c = src_credits[src + '.jpg']
    credits.append({'file': f'room-{k}.webp', 'source': c['source'], 'page': c['page'], 'author': c.get('author') or '', 'license': 'Unsplash License', 'edit': '잘라서 줄임', 'use': use})
json.dump(credits, open(f'{HERE}/assets/img/credits.json', 'w'), ensure_ascii=False, indent=2)

text = set(''.join(open(f'{HERE}/{f}', encoding='utf8').read() for f in ['index.html', 'guide/index.html', 'price/index.html', 'visit/index.html', 'about/index.html', '404.html', 'rooms/index.html', 'assets/map.js', 'assets/tour.js', 'assets/calc.js', 'data.mjs'])) | set(map(chr, range(32, 127)))
for name in ['do-hyeon', 'gowun-dodum']:
    parts, seen, tmp = [], set(), tempfile.mkdtemp()
    for f in sorted(glob.glob(f'{KFONT}/{name}/package/files/*-400-normal*.woff2')):
        font = TTFont(f); want = {c for c in map(ord, text) if c in font.getBestCmap()} - seen
        if not want: continue
        seen |= want; o = subset.Options(); o.layout_features = []; o.hinting = False; o.notdef_outline = True
        s = subset.Subsetter(o); s.populate(unicodes=want); s.subset(font); font.flavor = None
        for t in ('GSUB', 'GPOS', 'GDEF', 'vhea', 'vmtx', 'DSIG', 'STAT', 'BASE'):
            if t in font: del font[t]
        p = f'{tmp}/{len(parts)}.ttf'; font.save(p); parts.append(p)
    font = Merger().merge(parts); font.flavor = 'woff2'; out = f'{HERE}/assets/fonts/{name}.woff2'; font.save(out)
    shutil.copy(f'{KFONT}/{name}/package/LICENSE', f'{HERE}/assets/fonts/OFL-{name}.txt')
    miss = sorted(c for c in text if ord(c) not in seen and not c.isspace()); print(name, len(seen), '자', os.path.getsize(out), 'B', '없는 글자', ''.join(miss)[:80])
