# Pitch Black — cuts the photographs to size and writes assets/img/*.webp and credits.json.
#   python3 tools/img.py <folder with raw/ raw2/ raw3/ img/ cut-*.png>
# The raw photographs are not kept in this folder; ids and links are in credits.json.
import sys, json, os
from PIL import Image, ImageFilter
import numpy as np
S = sys.argv[1]; HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = HERE + '/assets/img/'; NIGHT = (7, 9, 13)
cred = {}
for d in ['raw', 'raw2', 'raw3', 'night']:
    p = f'{S}/{d}/credits.json'
    if os.path.exists(p):
        for c in json.load(open(p)): cred[(d, c.get('file') or c.get('name'))] = c
used = {}
def note(src, name): used.setdefault(src, []).append(name + '.webp')
# brand names on two tents and a hand-lettered banner, rubbed out (centre x, y, half width, half height, and how far right to borrow grass from; shares of the picture)
RUB = {'raw/dawn-08.jpg': [(.366, .7735, .020, .024), (.4775, .7405, .013, .021), (.1685, .666, .026, .030, .053)]}
def op(src):
    im = Image.open(f'{S}/{src}').convert('RGB')
    for x, y, a, b, *dx in RUB.get(src, []):
        W, H = im.size; box = (int((x - a) * W), int((y - b) * H), int((x + a) * W), int((y + b) * H)); p = im.crop(box); w, h = p.size
        yy, xx = np.mgrid[0:h, 0:w]; m = np.clip((1 - np.maximum(abs(xx / w - .5), abs(yy / h - .5)) * 2) / .22, 0, 1)
        q = im.crop((box[0] + int(dx[0] * W), box[1], box[2] + int(dx[0] * W), box[3])) if dx else p.filter(ImageFilter.MedianFilter(2 * (w // 6) + 1)).filter(ImageFilter.GaussianBlur(w / 22))
        im.paste(q, box[:2], Image.fromarray((m * 255).astype('uint8')))
    return im
def save(im, name, q=74): im.save(OUT + name + '.webp', quality=q, method=6)
# wide crop (top, bottom as fractions) and an upright crop centred on x (fraction)
def wide(src, name, mx, w=2000, top=0, bot=1, mw=0.42, mtop=0, mbot=1, q=74):
    im = op(src); W, H = im.size
    a = im.crop((0, int(H * top), W, int(H * bot))); a = a.resize((w, round(a.height * w / a.width)), Image.LANCZOS); save(a, name, q); note(src, name)
    if mx is not None:
        cw = int(W * mw); x = max(0, min(W - cw, int(W * mx - cw / 2))); m = im.crop((x, int(H * mtop), x + cw, int(H * mbot))); m.thumbnail((900, 1400), Image.LANCZOS); save(m, name + '-m', q); note(src, name + '-m')
def cut(src, png, name, w, top=0):
    im = Image.open(f'{S}/{png}').convert('RGBA'); a = np.array(im); a[..., 3] = np.where(a[..., 3] < 26, 0, a[..., 3]); im = Image.fromarray(a); im = im.crop(im.getbbox()); im = im.crop((0, int(im.height * top), im.width, im.height)); im.thumbnail((w, w), Image.LANCZOS); im.save(OUT + name + '.webp', quality=80, method=6); note(src, name); print(name, im.size)

# the first screen: a wide sky with a low horizon, and pitch 14 lit very small in the field
def opening(box, name, tx, ty, tw, out, q=78):
    im = op('raw3/mw-05.jpg'); W, H = im.size; im = im.crop((int(W * box[0]), int(H * box[1]), int(W * box[2]), int(H * box[3]))); a = np.array(im).astype(float) * np.array([.62, .64, .70])
    y = np.linspace(0, 1, a.shape[0])[:, None, None]; a *= 1 - .45 * np.clip((y - .74) / .12, 0, 1); t = op('night/night-05.jpg').crop((610, 1470, 1130, 1770)); t = t.resize((tw, round(tw * t.height / t.width)), Image.LANCZOS); t = np.clip(np.array(t).astype(float) - 46, 0, 255) * 1.2; yy, xx = np.mgrid[0:t.shape[0], 0:t.shape[1]]; r = np.hypot((xx / t.shape[1] - .52) / .5, (yy / t.shape[0] - .55) / .5); t *= np.clip((1 - r) / .3, 0, 1)[:, :, None]
    x0, y0 = int(a.shape[1] * tx - t.shape[1] / 2), int(a.shape[0] * ty - t.shape[0] / 2); a[y0:y0 + t.shape[0], x0:x0 + t.shape[1]] = np.maximum(a[y0:y0 + t.shape[0], x0:x0 + t.shape[1]], t)
    save(Image.fromarray(np.clip(a, 0, 255).astype('uint8')).resize(out, Image.LANCZOS), name, q)
    for s in ['raw3/mw-05.jpg', 'night/night-05.jpg']: note(s, name)
opening((0, 0, 1, 1), 'open', .665, .915, 150, (2000, 1333)); opening((.37, 0, .678, 1), 'open-m', .62, .915, 96, (900, 1948), 80)
# the same field three times (tools/field.py), four photographs in one picture
for t in ['1800', '2130', '2327']:
    a = Image.open(f'{S}/img/field-{t}.png').convert('RGB'); save(a, 'field-' + t, 76); b = Image.open(f'{S}/img/field-{t}-m.png').convert('RGB'); save(b, f'field-{t}-m', 76)
    for s in ['raw/dusk-03.jpg', 'raw/day-02.jpg'] + (['raw/sky-04.jpg'] if t == '2327' else []): note(s, 'field-' + t); note(s, f'field-{t}-m')
# looking up: the sky that sits on top of the night field. Trees cut off, colour brought to the field's own blue at the join
def look(x0, x1, field, name, w):
    im = op('raw3/mw-03.jpg'); W, H = im.size; a = np.array(im.crop((int(W * x0), 0, int(W * x1), int(H * .775)))).astype(float); f = np.array(Image.open(f'{S}/img/{field}.png').convert('RGB')).astype(float)
    top = f[:int(f.shape[0] * .1)].mean((0, 1)); low = a[int(a.shape[0] * .8):].mean((0, 1)); y = np.linspace(0, 1, a.shape[0])[:, None, None]; gain = top / low; a *= 1 + (gain - 1) * (.35 + .65 * y ** 1.2)
    out = Image.fromarray(np.clip(a, 0, 255).astype('uint8')); save(out.resize((w, round(out.height * w / out.width)), Image.LANCZOS), name, 72); note('raw3/mw-03.jpg', name)
look(0, 1, 'field-2327', 'look', 2000); look(.27, .69, 'field-2327-m', 'look-m', 840)
m = op('raw3/mw-03.jpg'); W, H = m.size; m = m.crop((int(W * .25), 0, int(W * .67), H)); m.thumbnail((900, 1400), Image.LANCZOS); save(m, 'up-m'); note('raw3/mw-03.jpg', 'up-m')
wide('raw/fire-05.jpg', 'fire', None)
# heads of the other pages
wide('raw/dawn-08.jpg', 'h-field', .22, 1800, .12, .98)
wide('raw/day-01.jpg', 'h-pitches', .56, 1800, .05, 1)
wide('raw/sky-04.jpg', 'h-sky', .3, 1800)
wide('raw3/red-02.jpg', 'h-bring', .64, 1400)
wide('raw3/beam-03.jpg', 'h-rules', .4, 1800)
wide('raw3/road-05.jpg', 'h-find', .24, 1800)
wide('raw3/sheep-05.jpg', 'h-faq', .5, 1800)
wide('raw/dusk-05.jpg', 'h-about', .28, 1800, .1, .92)
wide('raw3/sheep-01.jpg', 'h-terms', .7, 1600)
wide('raw3/road-02.jpg', 'h-slip', .5, 1600)
wide('raw3/beam-01.jpg', 'h-lost', .5, 1800)
wide('raw/van-01.jpg', 'van', None, 1600, .2, 1)
wide('raw/moon-05.jpg', 'moon', None, 1600)
wide('raw/day-06.jpg', 'morning', None, 1600)
wide('raw3/road-03.jpg', 'lane-dark', None, 1500)
wide('raw3/bino-02.jpg', 'binos', None, 1200)
cut('raw2/boot-03.jpg', 'cut-boot-03.png', 'k-boots', 1000, .2)
cut('raw2/hat-01.jpg', 'cut-hat-01.png', 'k-hat', 760)
cut('raw2/blanket-03.jpg', 'cut-blanket-03.png', 'k-blanket', 1000)
cut('raw3/mug-01.jpg', 'cut-mug-01.png', 'k-mug', 600)
out = []
for src, files in used.items():
    d, f = src.split('/'); c = cred.get((d, f)) or {}; out.append({**c, 'files': files})
json.dump(out, open(OUT + 'credits.json', 'w'), ensure_ascii=False, indent=1)
print(sum(os.path.getsize(OUT + f) for f in os.listdir(OUT)) // 1024, 'KB', len(out), 'photographs')
