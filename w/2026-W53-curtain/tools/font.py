# 글꼴 부분집합. 새 쪽(tools/font-chars.txt 에 모인 글자)에 나오는 글자만 남긴다.
# 사용법: python3 tools/font.py <kfont 폴더> . 글꼴은 SIL OFL 1.1 (assets/fonts/OFL-*.txt)
import sys, glob, os, tempfile
from fontTools import subset, merge
from fontTools.ttLib import TTFont
src, root = sys.argv[1], sys.argv[2]
chars = set(open(f'{root}/tools/font-chars.txt', encoding='utf8').read()) | set(map(chr, range(0x20, 0x7f))) | set('·×~…「」\u00a0')
for name, w, out in (('song-myung', 400, 'SongMyung-400'), ('gowun-batang', 400, 'GowunBatang-400'), ('gowun-batang', 700, 'GowunBatang-700')):
    left, parts, tmp = {ord(c) for c in chars}, [], tempfile.mkdtemp()
    files = sorted(glob.glob(f'{src}/{name}/package/files/{name}-*-{w}-normal*.woff2'), key=lambda f: ('-latin-' not in f, f))
    for i, f in enumerate(files):
        t = TTFont(f); hit = left & set(t.getBestCmap())
        if not hit: continue
        o = subset.Options(); o.layout_features = []; o.hinting = False; o.notdef_outline = True
        s = subset.Subsetter(o); s.populate(unicodes=hit); s.subset(t); t.flavor = None
        for tag in ('GSUB', 'GPOS', 'GDEF', 'vhea', 'vmtx', 'VORG'):
            if tag in t: del t[tag]
        p = f'{tmp}/{i}.ttf'; t.save(p); parts.append(p); left -= hit
    m = merge.Merger().merge(parts) if len(parts) > 1 else TTFont(parts[0])
    m.flavor = 'woff2'; dst = f'{root}/assets/fonts/{out}.woff2'; m.save(dst)
    print(out, os.path.getsize(dst), '없는 글자:', ''.join(map(chr, sorted(left))))
