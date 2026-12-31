#!/usr/bin/env python3
# 잘보이는집 — 글꼴 줄이기. refs/comp/fonts 의 Pretendard 세 굵기에서 쓰는 글자만 남겨 assets/fonts 에 둔다.
#   python3 tools/fonts.py        (글자 목록은 assets/fonts/charset.txt, 빌드가 빠진 글자를 알려 준다)
import os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'refs/comp/fonts'); OUT = os.path.join(ROOT, 'assets/fonts')
cs_path = os.path.join(OUT, 'charset.txt')
base = open(cs_path, encoding='utf8').read() if os.path.exists(cs_path) else ''
extra = '−→←↑↓□×·「」『』“”‘’…–—~≤≥±°✓' + ''.join(sys.argv[1:])
chars = ''.join(sorted(set(base + extra)))
open(cs_path, 'w', encoding='utf8').write(chars)
for w, name in ((500, 'Medium'), (700, 'Bold'), (900, 'Black')):
    out = os.path.join(OUT, f'Pretendard-{w}.woff2')
    subprocess.check_call(['pyftsubset', os.path.join(SRC, f'Pretendard-{name}.woff2'), '--text-file=' + cs_path, '--flavor=woff2', '--layout-features=*', '--output-file=' + out])
    print(w, os.path.getsize(out))
