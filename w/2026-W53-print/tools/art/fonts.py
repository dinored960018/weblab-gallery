# 이 사이트가 쓰는 글자만 담은 글꼴을 만든다. 사용: python3 tools/art/fonts.py <kfont 폴더> (node build.mjs 뒤에)
import sys, re, glob, os, tempfile, html as H
from io import BytesIO
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.merge import Merger
K = sys.argv[1]; TMP = tempfile.mkdtemp(); ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); OUT = ROOT + '/assets/fonts'
page = open(ROOT + '/index.html').read(); rest = ''.join(open(f).read() for f in glob.glob(ROOT + '/*/index.html') + [ROOT + '/404.html']); js = ''.join(open(f'{ROOT}/assets/{n}.js').read() for n in ('shelf', 'mine', 'pdf', 'ax', 'price')); data = open(ROOT + '/data.mjs').read()
strip = lambda s: H.unescape(re.sub(r'<[^>]+>', ' ', s))
body = re.sub(r'<script.*?</script>', '', page + rest, flags=re.S)
attrs = ' '.join(re.findall(r'(?:placeholder|alt)="([^"]*)"', body))
base = ''.join(chr(c) for c in range(32, 127)) + '−~「」…·×'
def opts():
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'liga', 'tnum', 'calt', 'ccmp']; o.hinting = False; o.notdef_outline = True; return o
def save(font, chars, out):
    s = subset.Subsetter(opts()); s.populate(text=''.join(chars)); s.subset(font); font.flavor = 'woff2'; font.save(f'{OUT}/{out}.woff2')
    print(out, len(font.getBestCmap()), os.path.getsize(f'{OUT}/{out}.woff2') // 1024, 'KB')
site = {c for c in strip(body) + attrs + js + data + base if c >= ' '}
for w in ('Regular', 'Bold'):
    f = TTFont(f'{K}/k-maruburi/package/src/MaruBuri-{w}.ttf'); have = set(map(chr, f.getBestCmap())); miss = sorted(c for c in site - have if c != '\xa0')
    if miss: print('마루부리에 없는 글자:', ''.join(miss))
    save(f, site & have | {' '}, f'MaruBuri-{w}')
open(OUT + '/maruburi-charset.txt', 'w').write(''.join(sorted(site & have)))
ks = {bytes([a, b]).decode('euc-kr') for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF)}
save(TTFont(f'{K}/k-maruburi/package/src/MaruBuri-Bold.ttf'), ks | set(base), 'MaruBuri-Bold-wide')
# 책 속 제목 글꼴. 나뉜 조각에서 필요한 글자만 모아 하나로 합친다
FONTS = dict(recipe=('nanum-pen-script', 400), kids=('gaegu', 700), walk=('jua', 400), poem=('song-myung', 400), roof=('gasoek-one', 400), thesis=('nanum-myeongjo', 800), decade=('diphylleia', 400), draft=('bagel-fat-one', 400))
for bid, (pkg, w) in FONTS.items():
    part = page.split(f'id="book-{bid}"')[1].split('<nav aria')[0]
    need = {c for c in strip(' '.join(re.findall(r'<h3[^>]*>(.*?)</h3>', part, flags=re.S))) if c > ' '} | set('0123456789')
    left, bits = set(need), []
    for f in sorted(glob.glob(f'{K}/{pkg}/package/files/{pkg}-*-{w}-normal*.woff2')):
        t = TTFont(f); got = left & set(map(chr, t.getBestCmap()))
        if not got: continue
        o = opts(); o.layout_features = []; o.drop_tables += ['GSUB', 'GPOS', 'GDEF', 'vhea', 'vmtx', 'VORG', 'BASE']; s = subset.Subsetter(o); s.populate(text=''.join(got | {' '})); s.subset(t); t.flavor = None
        p = f'{TMP}/m{len(bits)}.ttf'; t.save(p); bits.append(p); left -= got
    if left: print(bid, '없는 글자', ''.join(sorted(left)))
    m = Merger().merge(bits) if len(bits) > 1 else TTFont(bits[0]); m.flavor = 'woff2'; m.save(f'{OUT}/in-{bid}.woff2'); print(bid, len(m.getBestCmap()), os.path.getsize(f'{OUT}/in-{bid}.woff2') // 1024, 'KB')
