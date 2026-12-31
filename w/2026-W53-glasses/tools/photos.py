#!/usr/bin/env python3
# 사진 다듬기: python3 tools/photos.py <받은 사진 폴더>
# 테 사진은 정면에서 같은 높이로 찍힌 것만 쓰고, 바탕을 밝기로 나눠 모두 흰 바탕으로 맞춘다(테 모양은 손대지 않는다).
import os, sys
import numpy as np
from PIL import Image, ImageFilter
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets/img')
def flat(a, deg=3, floor=.93):
    """바탕을 채널마다 낮은 차수의 면으로 맞춰 나눈다. 어두운 점(테)은 계산에서 뺀다"""
    h, w, _ = a.shape; s = np.asarray(Image.fromarray(a).resize((160, int(160 * h / w)), Image.BOX), float); H, W, _ = s.shape
    def terms(H, W): y, x = np.mgrid[-1:1:H * 1j, -1:1:W * 1j]; return np.stack([x**i * y**j for i in range(deg + 1) for j in range(deg + 1 - i)], -1)
    T = terms(H, W).reshape(-1, (deg + 1) * (deg + 2) // 2); F = terms(h, w); out = np.empty(a.shape)
    keep = np.ones(H * W, bool); L = s.mean(-1).ravel()
    for _ in range(9): c = np.linalg.lstsq(T[keep], L[keep], rcond=None)[0]; r = L - T @ c; keep = np.abs(r) < max(5, 1.6 * r[keep].std())
    for k in range(3): c = np.linalg.lstsq(T[keep], s[..., k].ravel()[keep], rcond=None)[0]; out[..., k] = a[..., k] / np.clip(F @ c, 20, None)
    return np.clip(out / floor, 0, 1)
# 파일, 자르는 네모(가로 세로 비율로), 기울기, 저장 이름
JOBS = [
  ('front-08.jpg', (.04, .36, .92, 1.0), 0, 'fr-round'),
  ('prod-04.jpg', (.10, .22, .92, .84), 0, 'fr-boston'),
  ('prod-05.jpg', (.07, .20, .95, .90), 0, 'fr-square'),
  ('prod-08.jpg', (.12, .23, .88, .79), 0, 'fr-cat'),
]
for f, (x0, y0, x1, y1), rot, name in JOBS:
    m = Image.open(os.path.join(SRC, f)).convert('RGB')
    if rot: m = m.rotate(-rot, Image.BICUBIC, center=(m.width * .36, m.height * .75))
    m = m.crop((int(x0 * m.width), int(y0 * m.height), int(x1 * m.width), int(y1 * m.height)))
    a = np.asarray(m)
    if name == 'fr-square':  # 진열용 렌즈에 붙은 상표 두 곳을 둘레 색으로 메운다
        a = a.copy(); h, w, _ = a.shape
        for bx0, by0, bx1, by1 in ((.176, .604, .262, .674), (.714, .590, .824, .686)):
            X0, Y0, X1, Y1 = int(bx0 * w), int(by0 * h), int(bx1 * w), int(by1 * h); t = np.linspace(0, 1, X1 - X0)[None, :, None]
            l, r = a[Y0:Y1, X0 - 6:X0].mean(1, keepdims=True), a[Y0:Y1, X1:X1 + 6].mean(1, keepdims=True)
            p = l * (1 - t) + r * t; p += np.random.default_rng(1).normal(0, 1.5, p.shape); a[Y0:Y1, X0:X1] = np.clip(p, 0, 255)
    g = flat(a, floor=.93)
    y = g.mean(-1, keepdims=True); keep = .25 if name in ('fr-boston', 'fr-square', 'fr-round') else .8
    warm = (g[..., :1] - g[..., 2:]) > .12  # 금색 장식의 빛깔은 남긴다
    g = np.where(warm, g, y + (g - y) * keep); m = Image.fromarray((np.clip(g, 0, 1) * 255).astype('uint8'))
    # 테의 앞면이 모두 같은 폭, 같은 자리에 오게 놓는다
    L = np.asarray(m.convert('L').filter(ImageFilter.GaussianBlur(2))); d = L < 150
    cols = np.where(d.sum(0) > 2)[0]; rows = np.where(d.sum(1) > 2)[0]
    bx = (cols[0], rows[0], cols[-1], rows[-1]); k = 660 / (bx[2] - bx[0]); m = m.resize((int(m.width * k), int(m.height * k)), Image.LANCZOS)
    o = Image.new('RGB', (840, 560), 'white'); o.paste(m, (int(420 - (bx[0] + bx[2]) / 2 * k), int(280 - (bx[1] + bx[3]) / 2 * k)))
    # 테 둘레 밖은 흰 바탕으로 스르르 넘긴다
    H = (bx[3] - bx[1]) * k / 2; yy, xx = np.mgrid[0:560, 0:840]; far = np.maximum((np.abs(xx - 420) - 336) / 40, (np.abs(yy - 280) - H - 6) / 26)
    f = np.clip(1 - far, 0, 1)[..., None]; o = Image.fromarray((np.asarray(o) * f + 255 * (1 - f)).astype('uint8'))
    o.save(os.path.join(OUT, name + '.webp'), quality=86); print(name, bx, m.size)
# 첫 화면: 거울 앞에서 안경을 쓰는 사람. 좌우를 뒤집어 질문이 어두운 머리 쪽에, 거울 속 얼굴이 오른쪽에 오게 한다
m = Image.open(os.path.join(SRC, 'mirror.webp')).convert('RGB').transpose(Image.FLIP_LEFT_RIGHT)
m.save(os.path.join(OUT, 'look.webp'), quality=84); # 휴대폰은 뒤집지 않는다. 왼쪽에 안경테 벽, 오른쪽에 거울 속 얼굴이 남는다
m = m.transpose(Image.FLIP_LEFT_RIGHT); m.crop((int(.069 * m.width), 0, int(.529 * m.width), m.height)).save(os.path.join(OUT, 'look-m.webp'), quality=84)

# 하위 페이지와 검안 구획: 자르고 줄이기만 한다
for f, box, w, name in (('exam-03.jpg', (0, 0, 1, 1), 1600, 'phoropter'), ('test-05.jpg', (0, .06, 1, .904), 1600, 'chart'), ('kid-06.jpg', (.115, 0, .648, 1), 1066, 'kid')):
    m = Image.open(os.path.join(SRC, f)).convert('RGB'); m = m.crop(tuple(int(v * (m.width if i % 2 == 0 else m.height)) for i, v in enumerate(box))); m = m.resize((w, round(m.height * w / m.width)), Image.LANCZOS); m.save(os.path.join(OUT, name + '.webp'), quality=82); print(name, m.size)
