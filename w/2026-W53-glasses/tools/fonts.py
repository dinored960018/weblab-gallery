#!/usr/bin/env python3
# 글꼴 줄이기: python3 tools/fonts.py <kfont 폴더>. 먼저 node build.mjs 를 돌린다
# Sunflower 700(제목 · 질문 · 답)과 나눔명조 700(설명)에서 쓰는 글자만 남긴다. 둘 다 OFL-1.1.
# 한글과 라틴이 따로 든 꾸러미라서 두 조각을 한 파일로 합친다.
import glob, os, sys, tempfile
from fontTools.merge import Merger
from fontTools.ttLib import TTFont
from fontTools import subset
K = sys.argv[1]; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(ROOT, 'assets/fonts')
rd = lambda p: open(os.path.join(ROOT, p), encoding='utf8').read()
# 손님이 직접 적는 칸이 있어서 자주 쓰는 한글 2,350자(KS X 1001)를 모두 넣는다
ks = ''.join(bytes([a, b]).decode('euc-kr') for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF))
site = ''.join(open(f, encoding='utf8').read() for f in glob.glob(ROOT + '/*.html') + glob.glob(ROOT + '/*/index.html') + glob.glob(ROOT + '/assets/*.js'))
chars = sorted(set(site + ks + ''.join(map(chr, range(32, 127))) + '−·~×°'))
for name, pk in (('Sunflower-700', 'sunflower'), ('NanumMyeongjo-700', 'nanum-myeongjo')):
    d = os.path.join(K, pk, 'package/files'); left = set(map(ord, chars)); parts = []
    # Sunflower 는 숫자와 영문이 번호 붙은 조각에만 있다
    for sub in ('latin', 'korean', 'extra', 'latin-ext', *(f'korean-{n}' for n in range(1, 131))):
        tail = sub.split('-')[-1]; f = os.path.join(d, f'{pk}-korean-700-normal-{tail}.woff2' if tail.isdigit() else f'{pk}-{sub}-700-normal.woff2')
        if not os.path.exists(f): continue
        t = TTFont(f); take = left & set(t.getBestCmap()); left -= take
        if not take: continue
        o = subset.Options(); o.layout_features = []; o.hinting = False; o.notdef_outline = True; s = subset.Subsetter(o); s.populate(unicodes=take); s.subset(t)
        t.flavor = None; p = tempfile.mktemp('.ttf'); t.save(p); parts.append(p)
    m = Merger().merge(parts) if len(parts) > 1 else TTFont(parts[0]); m.flavor = 'woff2'; out = os.path.join(OUT, name + '.woff2'); m.save(out)
    print(name, os.path.getsize(out), '없는 글자:', ''.join(c for c in map(chr, sorted(left)) if ord(c) > 32))
    open(os.path.join(OUT, f'OFL-{name.split("-")[0]}.txt'), 'w', encoding='utf8').write(open(os.path.join(K, pk, 'package/LICENSE'), encoding='utf8').read())
open(os.path.join(ROOT, 'tools/charset.txt'), 'w', encoding='utf8').write(''.join(c for c in chars if ord(c) > 32))
