# 사진 만들기. 원본(Unsplash)을 받아 정사각 600 · 1200 webp 와 넓은 사진을 만든다.
# 사용법: python3 -I tools/photos.py <stock 폴더> <받은 원본을 둘 폴더> <작업 폴더>
import sys, os, json, subprocess
from PIL import Image
stock, cache, root = sys.argv[1:4]
# 이름: (사진, 가로 중심, 세로 중심, 짧은 변에서 쓰는 비율)
S = {
'chiffon-white-1': ('sheerw-13', .5, .5, 1), 'chiffon-white-2': ('xgrey-12', .5, .62, 1), 'chiffon-white-3': ('chiffon-14', .5, .5, 1),
'chiffon-milk-1': ('sheerw-02', .5, .72, 1), 'chiffon-milk-2': ('xblue2-04', .5, .5, 1),
'voile-ramie-1': ('tulle-10', .5, .5, 1), 'voile-ramie-2': ('xbeige-05', .5, .5, 1), 'voile-ramie-3': ('voile-05', .5, .4, 1),
'voile-pale-1': ('curt-11', .5, .4, 1), 'voile-pale-2': ('xblue-11', .5, .45, 1), 'voile-pale-3': ('voile-03', .5, .3, 1),
'bam-navy-1': ('navy-07', .5, .4, 1), 'bam-navy-2': ('xblue2-07', .5, .5, 1),
'bam-ink-1': ('xdark-07', .85, .5, 1), 'bam-ink-2': ('xgrey-02', .3, .3, 1),
'bam-rat-1': ('hero-03', .5, .5, 1),
'bam-oat-1': ('hero2-07', .5, .5, 1),
'bam-pine-1': ('wide2-12', .1, .3, 1), 'bam-pine-2': ('wide2-02', .95, .3, 1),
'linen-ramie-1': ('linivory-14', .5, .5, 1), 'linen-ramie-2': ('xbeige-01', .5, .5, 1), 'linen-ramie-3': ('linivory-12', .5, .5, 1),
'linen-oat-1': ('tulle-02', .5, .5, 1), 'linen-oat-2': ('linbeige-06', .5, .5, 1),
'linen-rat-1': ('hero-05', .45, .5, 1), 'linen-rat-2': ('lingrey-02', .5, .5, 1),
'linen-ochre-1': ('yellc-11', .5, .4, 1), 'linen-ochre-2': ('hero2-11', .4, .5, 1),
'velvet-teal-1': ('bluec-10', .5, .5, 1),
'velvet-bean-1': ('velred-01', .45, .5, 1), 'velvet-bean-2': ('velred-05', .5, .5, 1),
'velvet-pine-1': ('velgreen-06', .55, .5, 1),
'velvet-camel-1': ('velbrown-12', .5, .5, 1), 'velvet-camel-2': ('xbeige-06', .5, .5, 1),
'cotton-raw-1': ('xbeige-08', .5, .5, 1),
'cotton-sky-1': ('xblue-07', .5, .5, 1), 'cotton-sky-2': ('cottongrey-06', .5, .5, 1),
'cotton-brick-1': ('terra-01', .35, .2, .8), 'cotton-brick-2': ('xterra-07', .5, .5, 1),
'cotton-rat-1': ('gromm-04', .5, .5, 1), 'cotton-rat-2': ('canvas-11', .5, .5, 1),
'roll-rat-1': ('rollb-06', .5, .4, 1), 'roll-rat-2': ('xroll-04', .5, .4, 1),
'combi-white-1': ('rollb-11', .7, .5, 1),
'wood-walnut-1': ('wood-03', .5, .3, 1), 'wood-walnut-2': ('wood-02', .5, .5, 1), 'wood-walnut-3': ('xwood-08', .75, .4, 1),
'honey-white-1': ('honey-08', .5, .5, 1), 'honey-white-2': ('xhoney-11', .3, .5, 1),
'guide-measure': ('xtape-11', .6, .5, 1), 'guide-process': ('sew-02', .5, .5, 1), 'guide-care': ('sew-07', .5, .5, 1),
}
W = {'hero': ('wide2-08', 0, .35, .5, .86), 'all': ('wide4-12', .5, .3, .3, 1)}  # 세 번째 값은 세로 사진의 가로 중심, 네 번째는 넓은 사진에서 쓰는 비율
os.makedirs(cache, exist_ok=True); used = {}
out = f'{root}/assets/photo'
for f in os.listdir(out):
    if f.endswith('.webp'): os.remove(f'{out}/{f}')
def src(k):
    d = k.rsplit('-', 1)[0]; c = next(x for x in json.load(open(f'{stock}/{d}/credits.json')) if x['file'] == k + '.jpg')
    p = f'{cache}/{k}.jpg'
    if not os.path.exists(p):
        r = subprocess.run(['curl', '-sfL', '-m', '40', '-o', p, c['src'] + '?w=2600&q=85&fm=jpg&fit=max']); assert r.returncode == 0, k
    used[k] = {x: c[x] for x in ('source', 'page', 'src', 'author', 'license', 'alt')}
    return Image.open(p).convert('RGB')
for n, (k, x, y, z) in S.items():
    im = src(k); w, h = im.size; s = int(min(w, h) * z); l = min(max(0, int(w * x - s / 2)), w - s); t = min(max(0, int(h * y - s / 2)), h - s)
    q = im.crop((l, t, l + s, t + s))
    for px in (1200, 600): q.resize((px, px), Image.LANCZOS).save(f'{out}/{n}-{px}.webp', quality=80 if px == 600 else 76, method=5)
    used[k].setdefault('files', []).append(n)
for n, (k, x, y, tx, z) in W.items():
    im = src(k); w, h = im.size
    r = 1.6; cw, ch = (w, int(w / r)) if w / h < r else (int(h * r), h); cw, ch = int(cw * z), int(ch * z); l, t = int((w - cw) * x), int((h - ch) * y)
    im.crop((l, t, l + cw, t + ch)).resize((2200, 1375), Image.LANCZOS).save(f'{out}/{n}-wide.webp', quality=76, method=5)
    cw = int(h * .5); l = min(max(0, int(w * tx - cw / 2)), w - cw)
    im.crop((l, 0, l + cw, h)).resize((900, 1800), Image.LANCZOS).save(f'{out}/{n}-tall.webp', quality=76, method=5)
    used[k].setdefault('files', []).extend([n + '-wide', n + '-tall'])
for n, k in {'story-measure': 'xtape-11', 'story-care': 'sew-07'}.items():
    im = src(k); w, h = im.size; r = 4 / 3; cw, ch = (w, int(w / r)) if w / h < r else (int(h * r), h); l, t = (w - cw) // 2, (h - ch) // 2
    q = im.crop((l, t, l + cw, t + ch))
    for px in (1600, 800): q.resize((px, px * 3 // 4), Image.LANCZOS).save(f'{out}/{n}-{px}.webp', quality=76, method=5)
    used[k].setdefault('files', []).append(n)
json.dump([dict(stock=k, **v) for k, v in used.items()], open(f'{out}/credits.json', 'w'), ensure_ascii=False, indent=1)
print(len(S), 'done')
