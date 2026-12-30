# 긴 캡처를 화면 높이만큼 잘라 원래 크기(1:1)로 본다: python3 tools/tile.py <그림> <높이> [시작 번호]
import sys
from PIL import Image
src, h = sys.argv[1], int(sys.argv[2])
im = Image.open(src)
n = 0
for y in range(0, im.height, h):
    n += 1
    im.crop((0, y, im.width, min(im.height, y + h))).save(src.rsplit('.', 1)[0] + f'-t{n:02d}.jpg', quality=85)
print(n, 'tiles', im.size)
