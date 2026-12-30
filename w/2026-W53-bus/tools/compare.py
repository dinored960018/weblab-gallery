# 세 안을 나란히 붙인다.  python3 tools/compare.py
from PIL import Image, ImageDraw, ImageFont
import os
R = os.path.join(os.path.dirname(__file__), '..', 'refs', 'hero')
def font(sz):
    for p in ['/usr/share/fonts/truetype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf']:
        if os.path.exists(p): return ImageFont.truetype(p, sz)
    return ImageFont.load_default()
for w, tw in [(1440, 960), (390, 390)]:
    ims = [Image.open(os.path.join(R, f'hero-{v}-{w}.jpg')).convert('RGB') for v in 'abc']
    ims = [im.resize((tw, round(im.height * tw / im.width)), Image.LANCZOS) for im in ims]
    pad, cap = 24, 44
    W = pad + sum(im.width + pad for im in ims); H = cap + ims[0].height + pad
    out = Image.new('RGB', (W, H), '#D9DCD6'); d = ImageDraw.Draw(out); x = pad
    for v, im in zip('ABC', ims):
        d.text((x, 8), f'{v}', fill='#141815', font=font(24)); out.paste(im, (x, cap)); x += im.width + pad
    out.save(os.path.join(R, f'compare-{w}.jpg'), quality=86); print(w, out.size)
