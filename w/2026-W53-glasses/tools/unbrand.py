#!/usr/bin/env python3
# 사진 속 실제 기계의 상표와 딱지를 둘레 색으로 메운다. tools/images.py 다음에 한 번 돌린다.
#   python3 tools/unbrand.py
import os
import numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets/img')
# 이름: (흑백으로 바꿀지, 메울 자리[왼, 위, 오른, 아래 px])
P = {'auto': (True, [(856, 330, 976, 402), (560, 598, 750, 670), (694, 896, 836, 939)]), 'trial': (False, [(792, 222, 986, 300)])}
rng = np.random.default_rng(7)
for name, (bw, boxes) in P.items():
    f = os.path.join(OUT, name + '.webp'); im = Image.open(f).convert('RGB')
    if bw: im = im.convert('L').convert('RGB')
    a = np.asarray(im, float).copy(); H, W = a.shape[:2]
    for x0, y0, x1, y1 in boxes:
        y1 = min(y1, H - 1); p = a[y0 - 1:y1 + 1, x0 - 1:x1 + 1].copy()
        free = y1 >= H - 1
        p[1:-1, 1:-1] = p[[0]].mean(axis=1, keepdims=True)
        for _ in range(6000):
            p[1:-1, 1:-1] = (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4
            if free: p[-1, 1:-1] = p[-2, 1:-1]
        n = rng.normal(0, 1.6, p.shape[:2])[..., None]; p[1:-1, 1:-1] += n[1:-1, 1:-1]
        a[y0 - 1:y1 + 1, x0 - 1:x1 + 1] = p
    im = Image.fromarray(np.clip(a, 0, 255).astype('uint8')); im.save(f, quality=84, method=6)
    s = im.copy(); s.thumbnail((820, 820), Image.LANCZOS); s.save(os.path.join(OUT, name + '-s.webp'), quality=78, method=6)
    print(name, im.size)
