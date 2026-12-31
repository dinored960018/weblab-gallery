#!/usr/bin/env python3
# 빈방 — 사진 만들기. refs/stock/src 의 원본에서 배경을 따고(rembg u2net) 자르고 줄여 assets/img/*.webp 와 credits.json 을 만든다.
#   python3 tools/make-images.py            (rembg · Pillow 가 있어야 한다. 한 장에 몇 초)
import colorsys, json, math, os, sys
from PIL import Image, ImageDraw, ImageFilter
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'refs/stock/src'); OUT = os.path.join(ROOT, 'assets/img')
os.makedirs(OUT, exist_ok=True)
meta = {c['file']: c for c in json.load(open(os.path.join(SRC, 'credits.json')))}

# name: (원본, 자를 곳(없으면 None), 긴 변, 쓰는 자리)
CUT = {
  'i-duvet':  ('blanket-06.jpg', None, 900, '개어 놓은 이불 더미'),
  'i-fan':    ('vfan-05.jpg', None, 900, '선풍기'),
  'i-pack':   ('camping-06.jpg', None, 900, '캠핑 배낭'),
  'i-bike':   ('bike-05.jpg', (380, 470, 1220, 1050), 1000, '자전거'),
  'i-cube':   ('boxclosed-06.jpg', None, 800, '닫은 상자'),
  'i-twobox': ('boxclosed-04.jpg', None, 800, '상자 두 개'),
  'i-flat':   ('boxclosed-01.jpg', None, 800, '납작한 상자'),
  'i-cases':  ('suitcase-06.jpg', None, 700, '여행 가방 두 개'),
  'i-chair':  ('chair-04.jpg', None, 800, '의자'),
  'i-books':  ('books-03.jpg', None, 800, '책 더미'),
  'i-pillow': ('pillow-05.jpg', None, 800, '베개 세 개'),
  'i-board':  ('ski-01.jpg', None, 900, '스노보드'),
}
# name: (원본, 자를 곳(비율 l,t,r,b), 폭, 품질, 쓰는 자리)
PHOTO = {
  'corridor':  ('corridor-02.jpg', (0, 0, .85, 1), 1600, 76, '문이 늘어선 복도'),
  'corridor2': ('units-02.jpg', (0, .08, 1, .92), 1200, 76, '복도 끝'),
  'boxroom':   ('fullroom-04.jpg', None, 1600, 76, '상자가 쌓인 방'),
  'emptyroom': ('emptyroom-05.jpg', None, 1600, 76, '비운 방'),
  'lock':      ('lock-05.jpg', None, 1600, 76, '자물쇠를 채운 문'),
  'key':       ('key-05.jpg', None, 1600, 76, '열쇠'),
  'alley':     ('alley-01.jpg', None, 1100, 76, '동네 골목'),
  'shelf':     ('shelf-05.jpg', None, 1067, 78, '선반 위 상자'),
  'coats':     ('rack-04.jpg', None, 1600, 76, '옷걸이에 걸린 겨울옷'),
  'sun':       ('moving-01.jpg', None, 1600, 76, '볕 드는 빈방'),
}
credits = [{'file': 'box.webp', 'source': '시안(refs/comp/box.png) — 스톡 사진 cardboard-01 에서 배경을 딴 것', 'page': meta['cardboard-01.jpg']['page'], 'author': meta['cardboard-01.jpg'].get('author', ''), 'license': 'Unsplash License', 'edit': '배경을 따고 줄임', 'use': '빈 상자(첫 화면 · 짐 드는 장면 · 끝 장면 · 없는 쪽)'}]

box = Image.open(os.path.join(ROOT, 'refs/comp/box.png')).convert('RGBA')
box.save(os.path.join(OUT, 'box.webp'), quality=88, method=6)

def fix_bike(r):
    """자전거 누끼 손질: 가방 상표를 덮고, 바퀴 안에 남은 길바닥을 지운 뒤 살을 다시 긋는다."""
    patch = r.crop((175, 170, 245, 235)).resize((78, 72))
    mask = Image.new('L', patch.size, 0); ImageDraw.Draw(mask).ellipse((3, 3, 75, 69), fill=255)
    r.paste(patch, (103, 226), mask.filter(ImageFilter.GaussianBlur(5)))
    ImageDraw.Draw(r).line((100, 254, 182, 264), fill=(204, 203, 214, 255), width=8)
    px = r.load(); W, H = r.size; S = 4
    lay = Image.new('RGBA', (W * S, H * S), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    clip = Image.new('L', (W, H), 0); cpx = clip.load()
    keep = Image.new('L', (W, H), 0); kd = ImageDraw.Draw(keep)      # 앞바퀴 안을 지나는 앞 갈래와 흙받기 살은 남긴다
    kd.polygon(((512, 196), (532, 196), (592, 326), (571, 333)), fill=255); kd.polygon(((466, 333), (466, 342), (578, 334), (578, 325)), fill=255); kpx = keep.load()
    #        굴대 x, y, 테 안쪽 반지름 가로 · 세로, 지우기 시작하는 y
    for (cx, cy, rx, ry, y0) in ((142, 326, 104, 108, 378), (581, 329, 105, 125, 0)):
        for y in range(max(y0, cy - ry), min(H, cy + ry + 1)):
            for x in range(max(0, cx - rx), min(W, cx + rx + 1)):
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1: continue
                cpx[x, y] = 255
                R, G, B, A = px[x, y]
                if not A: continue
                h, s, v = colorsys.rgb_to_hsv(R / 255, G / 255, B / 255)
                if kpx[x, y]: continue
                if y0 or y > cy + 8 or s < 0.34 or v < 0.17: px[x, y] = (R, G, B, 0)   # 잿빛 길바닥 · 살 · 그늘을 지운다. 굴대 아래는 통째로
        for i in range(32):
            a = math.radians(i * 11.25 + 4); t = a + math.radians(70 if i % 2 else -70)
            d.line(((cx + 5 * math.cos(t)) * S, (cy + 5 * math.sin(t)) * S, (cx + rx * math.cos(a)) * S, (cy + ry * math.sin(a)) * S), fill=(192, 194, 202, 240), width=S + 1)
        d.ellipse(((cx - 6) * S, (cy - 6) * S, (cx + 6) * S, (cy + 6) * S), fill=(150, 152, 160, 255))
    lay = lay.resize((W, H), Image.LANCZOS); lay.putalpha(Image.composite(lay.getchannel('A'), Image.new('L', (W, H), 0), clip))
    lay.alpha_composite(r)   # 남긴 틀 · 가방 · 테가 새로 그은 살 위에 온다
    return lay

def fit(im, long):
    w, h = im.size; s = long / max(w, h)
    return im.resize((round(w * s), round(h * s)), Image.LANCZOS) if s < 1 else im

if '--photos-only' not in sys.argv:
    from rembg import remove, new_session
    ses = new_session('u2net')
    for name, (src, crop, long, use) in CUT.items():
        im = Image.open(os.path.join(SRC, src)).convert('RGB')
        if crop: im = im.crop(crop)
        r = remove(im, session=ses)
        a = r.getchannel('A').point(lambda v: 0 if v < 28 else v)   # 흐린 가장자리 얼룩을 지운다
        r.putalpha(a)
        bb = a.point(lambda v: 255 if v > 40 else 0).getbbox(); r = r.crop(bb)
        edit = '배경을 따고 줄임' + (' · 자전거만 잘라 씀' if crop else '')
        if name == 'i-pack':  # 가방 앞의 상표를 옆 천으로 덮는다
            patch = r.crop((425, 140, 525, 255)).resize((110, 125))
            mask = Image.new('L', patch.size, 0); ImageDraw.Draw(mask).ellipse((4, 4, 106, 121), fill=255)
            r.paste(patch, (318, 135), mask.filter(ImageFilter.GaussianBlur(7)))
            edit += ' · 가방 앞 상표를 옆 천으로 덮음'
        if name == 'i-cases':  # 가방 앞 이름판의 상표 글자를 이름판 바탕색으로 덮는다
            k = r.size[0] / 519
            for box, frm in (((399, 132, 437, 142), (440, 132, 464, 142)), ((223, 230, 259, 238), (260, 230, 277, 238))):   # 뒤 가방 · 앞 가방
                box = tuple(round(v * k) for v in box); frm = tuple(round(v * k) for v in frm)
                r.paste(r.crop(frm).resize((box[2] - box[0], box[3] - box[1])), box[:2])
            edit += ' · 가방 이름판의 상표 글자를 덮음'
        if name == 'i-bike':
            r = fix_bike(r); edit += ' · 가방의 상표를 옆 천으로 덮음 · 바퀴 안에 남은 길바닥을 지우고 살을 다시 그음'
        r = fit(r, long); r.save(os.path.join(OUT, name + '.webp'), quality=86, method=6)
        credits.append({'file': name + '.webp', 'source': 'unsplash', 'page': meta[src]['page'], 'author': meta[src].get('author', ''), 'license': 'Unsplash License', 'edit': edit, 'use': use})
        print(name, r.size, flush=True)
else:
    old = {c['file']: c for c in json.load(open(os.path.join(OUT, 'credits.json')))}
    credits += [old[n + '.webp'] for n in CUT if n + '.webp' in old]

for name, (src, crop, w, q, use) in PHOTO.items():
    im = Image.open(os.path.join(SRC, src)).convert('RGB')
    edit = '줄임'
    if crop:
        W, H = im.size; im = im.crop((round(W * crop[0]), round(H * crop[1]), round(W * crop[2]), round(H * crop[3]))); edit = '가장자리를 자르고 줄임'
    if im.width > w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(os.path.join(OUT, name + '.webp'), quality=q, method=6)
    credits.append({'file': name + '.webp', 'source': 'unsplash', 'page': meta[src]['page'], 'author': meta[src].get('author', ''), 'license': 'Unsplash License', 'edit': edit, 'use': use})
    print(name, im.size, flush=True)
json.dump(credits, open(os.path.join(OUT, 'credits.json'), 'w'), ensure_ascii=False, indent=1)
print(len(credits), '장')
