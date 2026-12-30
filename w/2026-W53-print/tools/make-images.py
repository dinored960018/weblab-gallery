# 한권공장 — 사진 다듬기. 배경을 딴 PNG(작업 폴더 밖 임시 자리)와 받은 원본에서 assets/img 를 만든다.
#   python3 tools/make-images.py <배경 딴 PNG 폴더> <받은 사진 폴더>
import sys, json, os
from PIL import Image, ImageDraw, ImageChops
CUT, STOCK = sys.argv[1], sys.argv[2]
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'img')
os.makedirs(OUT, exist_ok=True)
used = []

def keep_main(im, seed):
    a = im.getchannel('A').point(lambda v: 255 if v > 24 else 0)
    m = a.copy(); ImageDraw.floodfill(m, seed, 128)
    keep = m.point(lambda v: 255 if v == 128 else 0)
    im.putalpha(ImageChops.multiply(im.getchannel('A'), keep))
    return im.crop(keep.getbbox())

def cool(im):  # 중성 회색 종이를 다른 책과 같은 찬 흰색으로 살짝 맞춘다
    r, g, b, a = im.split()
    return Image.merge('RGBA', (r.point(lambda v: int(v * .95)), g.point(lambda v: int(v * .975)), b, a))

CUTS = [  # 이름, 원본, 받은 폴더/파일, 손질
    ('book', 'hero-src', None, None), ('open', 'mock-09', 'mock/mock-09.jpg', None), ('booklet', 'mock-02', 'mock/mock-02.jpg', 'cool'),
    ('wide', 'mag-03', 'mag/mag-03.jpg', 'cool'), ('ring', 'mock-10', 'mock/mock-10.jpg', None), ('hard', 'mag-05', 'mag/mag-05.jpg', 'main'),
    ('stand', 'wbook-07', 'wbook/wbook-07.jpg', None), ('box', 'mock-01', 'mock/mock-01.jpg', 'cool'), ('pair', 'mock-06', 'mock/mock-06.jpg', None), ('two', 'wbook-02', 'wbook/wbook-02.jpg', None),
]
for name, src, stock, fix in CUTS:
    im = Image.open(f'{CUT}/{src}.png').convert('RGBA')
    if fix == 'main': im = keep_main(im, (im.width // 3, im.height // 2))
    if fix == 'cool': im = cool(im)
    im.save(f'{OUT}/{name}.webp', quality=88, method=6)
    used.append((name + '.webp', stock, im.size, '배경을 땀'))
FULL = [  # 이름, 받은 파일, 자르기(left, top, right, bottom 비율) 또는 None, 긴 변
    ('paper-edge', 'paper/paper-01.jpg', None), ('block', 'spine/spine-10.jpg', None), ('corner', 'spine/spine-02.jpg', None),
    ('dark-stack', 'paper/paper-04.jpg', None), ('sewn', 'spine/spine-09.jpg', None), ('ribbon', 'open/open-05.jpg', (0, 0, .74, 1)), ('press', 'press/press-03.jpg', None),
    ('sw-white', 'tex/tex-09.jpg', 'sq'), ('sw-cream', 'tex/tex-10.jpg', 'sq'), ('sw-recycled', 'tex/tex-01.jpg', 'sq'), ('sw-kraft', 'tex/tex-02.jpg', 'sq'), ('sw-linen', 'tex/tex-07.jpg', 'sq'),
]
for name, stock, crop in FULL:
    im = Image.open(f'{STOCK}/{stock}').convert('RGB')
    if crop == 'sq':
        s = min(im.size); l = (im.width - s) // 2; t = (im.height - s) // 2; im = im.crop((l, t, l + s, t + s)).resize((900, 900), Image.LANCZOS)
    elif crop: im = im.crop((int(crop[0] * im.width), int(crop[1] * im.height), int(crop[2] * im.width), int(crop[3] * im.height)))
    im.save(f'{OUT}/{name}.jpg', quality=80, optimize=True, progressive=True)
    used.append((name + '.jpg', stock, im.size, '잘라 씀' if crop else '그대로'))
# 출처 적기
cred = []
for file, stock, size, how in used:
    if stock is None:
        c = json.load(open(os.path.join(os.path.dirname(OUT), '..', 'refs', 'comp', 'credits.json')))
        e = next(x for x in c if x['file'] == 'mock-05.jpg')
    else:
        d, f = stock.split('/')
        e = next(x for x in json.load(open(f'{STOCK}/{d}/credits.json')) if x['file'] == f)
    cred.append({'file': 'assets/img/' + file, 'source': e['source'], 'page': e['page'], 'src': e.get('src', ''), 'license': e['license'], 'query': e['query'], 'alt': e.get('alt', ''), 'w': size[0], 'h': size[1], 'edit': how})
json.dump(cred, open(os.path.join(os.path.dirname(OUT), '..', 'credits.json'), 'w'), ensure_ascii=False, indent=1)
print(len(cred), '장'); [print(c['file'], c['w'], c['h']) for c in cred]
