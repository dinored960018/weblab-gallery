#!/usr/bin/env python3
# 잘보이는집 — 사진 손질. 원본 폴더를 받아 assets/img 에 webp 와 credits.json 을 만든다.
#   python3 tools/images.py <원본 폴더>     (원본은 저장소에 두지 않는다)
import json, os, sys, glob
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance, ImageOps
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(ROOT, 'assets/img'); SRC = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
# 이름: (원본, 자르기(왼, 위, 오른, 아래 비율), 긴 변, 흑백, 쓰는 자리)
P = {
 'street': ('street/street-13', (0, 0, 1, 1), 1920, False, '홈 · 비 오는 네거리(렌즈 안쪽만 또렷하게)'),
 'ask':    ('hold/hold-02', (0, .16, 1, .92), 1400, False, '홈 · 검안 1단계, 지금 쓰는 안경'),
 'auto':   ('fit/fit-02', (0, .12, 1, 1), 1600, False, '홈 · 검안 2단계, 자동 굴절 검사기'),
 'trial':  ('phor/phor-01', (0, .0, .94, 1), 1500, False, '홈 · 검안 3단계, 포롭터'),
 'walk':   ('trial/trial-06', (0, .06, 1, 1), 1600, False, '홈 · 검안 4단계, 시험테'),
 'rx':     ('table/table-06', (0, .1, 1, .82), 1400, False, '홈 · 검안 5단계, 흰 종이 위 안경'),
 'edge':   ('lens/lens-01', (0, 0, 1, 1), 1600, False, '렌즈 값 쪽 · 옆에서 본 두꺼운 렌즈'),
 'wall':   ('shop/shop-05', (0, 0, 1, 1), 1600, False, '홈 · 테 벽'),
 'mirror': ('fit/fit-14', (0, 0, 1, 1), 1920, False, '안경테 쪽 · 거울 앞'),
 'pad':    ('nose/nose-07', (0, 0, 1, 1), 1600, False, '홈 · 수리, 코받침'),
 'driver': ('repair/repair-08', (0, 0, 1, 1), 1600, False, '수리 쪽 · 시계 드라이버'),
 'read':   ('kid/kid-06', (0, 0, 1, 1), 1600, False, '홈 · 책을 코앞에 대고 읽는 아이'),
 'kid':    ('kid2/kid2-03', (0, 0, 1, 1), 1600, False, '아이 안경 쪽 · 안경 쓴 아이'),
 'through':('hold/hold-06', (0, 0, 1, 1), 1600, False, '가게 소개 쪽 · 렌즈 너머만 또렷한 숲'),
 'shop':   ('shop/shop-03', (0, 0, 1, 1), 1600, False, '오시는 길 쪽 · 진열대'),
 'set':    ('trial/trial-01', (0, 0, 1, 1), 1600, False, '검안 쪽 · 시험 렌즈 상자'),
}
cred = []
for name, (src, c, w, bw, use) in P.items():
    f = os.path.join(SRC, src + '.jpg'); im = ImageOps.exif_transpose(Image.open(f)).convert('RGB'); W, H = im.size
    im = im.crop((int(c[0]*W), int(c[1]*H), int(c[2]*W), int(c[3]*H)))
    im.thumbnail((w, w), Image.LANCZOS)
    im.save(os.path.join(OUT, name + '.webp'), quality=80, method=6)
    s = im.copy(); s.thumbnail((820, 820), Image.LANCZOS); s.save(os.path.join(OUT, name + '-s.webp'), quality=76, method=6)
    base = os.path.basename(src); m = None
    for x in json.load(open(os.path.join(SRC, os.path.dirname(src), 'credits.json'))):
        if os.path.splitext(os.path.basename(x.get('file', '')))[0] == base: m = x
    m = dict(m or {}); m.update(file=name + '.webp', used=use); cred.append(m)
    print(name, im.size, os.path.getsize(os.path.join(OUT, name + '.webp')) // 1024, 'KB', m.get('page', '출처 없음')[-24:])
# 첫 화면 안경: 시안의 안경 그림에서 파란 물 · 바닥 그림자를 걷고 투명 바탕으로. 렌즈 뒤로 지나가는 다리는 옅게 해서 글자를 덜 가린다
g = Image.open(os.path.join(ROOT, 'refs/comp/glasses.png')).convert('RGB').resize((2280, 1020), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.1))
a = np.asarray(g, float); lum = a @ np.array([.3, .59, .11]); yy, xx = np.mgrid[0:1020, 0:2280] / 2.0
def ell(cx, cy, rx, ry): return ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2
L, R = ell(279, 261, 1, 1) ** .5, ell(877.5, 249.5, 1, 1) ** .5
le = ell(279, 261, 224, 221) ** .5; re = ell(877.5, 249.5, 210, 217) ** .5
lum[((le > 1.013) & (xx < 560) & (yy > 380)) | ((re > 1.013) & (xx > 640) & (yy > 380))] = 255
alpha = np.clip((236 - lum) / 150, 0, 1)
inner = ((le < .955) | (re < .945))
soft = np.asarray(Image.fromarray((inner * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(3)), float) / 255
lum = lum + (120 - lum) * soft * .55 * (lum < 140)
alpha = alpha * (1 - soft * .5)
rgba = np.zeros(lum.shape + (4,), 'uint8'); t = np.clip(lum, 0, 150) * .8
for i, k in enumerate((17, 18, 20)): rgba[..., i] = np.clip(k + t * .9, 0, 255)
rgba[..., 3] = (alpha * 255).astype('uint8')
Image.fromarray(rgba).save(os.path.join(OUT, 'glasses.webp'), quality=90, method=6)
cred.append({'file': 'glasses.webp', 'source': 'unsplash', 'page': 'https://unsplash.com/photos/a-pair-of-glasses-sitting-on-top-of-a-table-2wBcRIWGVM8', 'src': 'https://images.unsplash.com/photo-1634046873488-4c088fd62ed3', 'author': '', 'alt': 'a pair of glasses sitting on top of a table', 'license': 'Unsplash License', 'used': '홈 첫 화면 · 끝 화면의 동그란 안경'})
print('glasses', os.path.getsize(os.path.join(OUT, 'glasses.webp')) // 1024, 'KB')
json.dump(cred, open(os.path.join(OUT, 'credits.json'), 'w'), ensure_ascii=False, indent=1)
Image.open(os.path.join(OUT, 'street.webp')).convert('RGB').resize((640, 360)).filter(ImageFilter.GaussianBlur(9)).save(os.path.join(OUT, 'street-b.webp'), quality=82)
