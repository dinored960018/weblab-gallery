# 책 속 사진과 머리 사진을 잘라 assets/img/ 에 둔다. 사용: python3 tools/art/photos.py <받은 사진 폴더>
import sys, json, os
from PIL import Image, ImageOps, ImageEnhance
SRC = sys.argv[1]; IMG = os.path.join(os.path.dirname(__file__), '../../assets/img')
# 새 이름: (원본, 폭, 높이, 가로 중심, 세로 중심, 흑백)
T = {
  'in-kitchen': ('hands-05', 1067, 1330, .5, .75, 0), 'in-pot': ('stew-07', 1067, 1330, .52, .5, 0), 'in-kimchi': ('banchan-01', 1100, 1200, .55, .5, 0),
  'in-roofs': ('roof-02', 1100, 1370, .5, .5, 0), 'in-line': ('laundry-04', 1100, 1200, .45, .5, 0), 'in-cat': ('cat-06', 1060, 1067, .36, .5, 0), 'in-night': ('roof-05', 1060, 1067, .75, .5, 0),
  'in-path': ('stream-05', 1067, 1330, .5, .6, 0), 'in-stream': ('stream-07', 1060, 1067, .4, .5, 0), 'in-tent': ('street-08', 1067, 1330, .5, .8, 0),
  'in-river': ('stream-01', 1400, 934, .5, .5, 1), 'in-window': ('window-01', 1067, 1330, .5, .5, 1),
  'in-beach': ('family-03', 1067, 1330, .5, .45, 0), 'in-jeju': ('jeju-02', 1060, 1067, .5, .5, 0), 'in-cake': ('birthday-03', 1067, 1330, .5, .5, 0), 'in-dusk': ('family-06', 1067, 1330, .5, .6, 0),
}
credits = {c['file'][:-4]: c for c in json.load(open(f'{SRC}/credits.json'))}
out = []
def note(new, src, how):
    c = credits[src]; out.append({'file': new, 'source': 'Unsplash', 'license': 'Unsplash License', 'page': c['page'], 'author': c.get('author', ''), 'made': how})
for name, (src, w, h, cx, cy, bw) in T.items():
    m = ImageOps.exif_transpose(Image.open(f'{SRC}/{src}.jpg')).convert('RGB')
    m = ImageOps.fit(m, (w, h), Image.LANCZOS, centering=(cx, cy))
    if bw: m = ImageEnhance.Contrast(ImageOps.grayscale(m)).enhance(1.05).convert('RGB')
    m.save(f'{IMG}/{name}.webp', quality=74, method=6); note(name + '.webp', src, '잘라 씀' + (' · 흑백' if bw else ''))
for new, src in (('cover-recipe.webp', 'banchan-07'), ('cover-roof.webp', 'cat-03'), ('cover-decade.webp', 'family-05')): note(new, src, '표지 그림에 씀')
m = Image.open(f'{SRC}/bind-08.jpg').convert('RGB'); ImageOps.fit(m, (600, 324), centering=(.5, .55)).save(f'{IMG}/link-files.webp', quality=78); note('link-files.webp', 'bind-08', '잘라 씀')
p = Image.open(f'{SRC}/paper-edge.jpg').convert('RGB'); ImageOps.fit(p, (600, 324), centering=(.5, .6)).save(f'{IMG}/link-price.webp', quality=78)
ImageOps.fit(Image.open(f'{SRC}/paper-edge.jpg').convert('L'), (1067, 1067), centering=(.8, .5)).save(f'{IMG}/in-stack.webp', quality=74)
p = Image.open(f'{IMG}/press.jpg').convert('RGB'); ImageOps.fit(p, (1920, 550), centering=(.5, .52)).save(f'{IMG}/head.webp', quality=76)
F = os.path.join(IMG, '../../credits.json'); new = {'assets/img/' + c['file'] for c in out}
keep = [c for c in json.load(open(F)) if c['file'] not in new]
json.dump([{**c, 'file': 'assets/img/' + c['file']} for c in out] + keep, open(F, 'w'), ensure_ascii=False, indent=1)
