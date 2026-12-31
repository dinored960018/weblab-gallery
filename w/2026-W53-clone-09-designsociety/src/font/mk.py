import math,sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
U=100; SB=22; R=.40; RC=.40
G={}
cur=None
for ln in open('glyphs.txt').read().split('\n'):
    if not ln.strip(): continue
    if ln[0] in '.#' and set(ln)<=set('.#'): G[cur][2].append(ln); continue
    p=ln.split(); cur=p[0]; G[cur]=[int(p[1]), int(p[2]) if len(p)>2 else 0, []]
def cells(n):
    d,lift,rows=G[n]; h=len(rows); s=set()
    for i,r in enumerate(rows):
        for x,c in enumerate(r):
            if c=='#': s.add((x,h-1-i-d+lift))
    return s,max(len(r) for r in rows)
ACC={'acute':['..#','.#.'],'grave':['#..','.#.'],'circ':['.#.','#.#'],'diaer':['#.#']}
def acc(base,a,top):
    s,w=cells(base); rows=ACC[a]; mx=[x for x,y in s if y==top-1 or y==top-2]; c=(min(x for x,y in s)+max(x for x,y in s))/2
    off=round(c-1); h=len(rows)
    for i,r in enumerate(rows):
        for x,ch in enumerate(r):
            if ch=='#': s.add((x+off,top+1+h-1-i))
    return s,w
M={}
def put(name,cp,sw): M[name]=(cp,sw)
names={**{c:ord(c) for c in 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'},'dotlessi':0x131,**dict(zip('zero one two three four five six seven eight nine'.split(),range(48,58))),'period':46,'comma':44,'colon':58,'semicolon':59,'exclam':33,'question':63,'quotesingle':39,'quoteright':0x2019,'hyphen':45,'endash':0x2013,'parenleft':40,'parenright':41,'slash':47,'ampersand':38,'degree':176,'plus':43,'numbersign':35,'bracketleft':91,'bracketright':93,'ellipsis':0x2026}
for n,c in names.items(): put(n,c,cells(n))
for b,a,ch in [('e','acute','é'),('e','grave','è'),('e','circ','ê'),('e','diaer','ë'),('a','grave','à'),('a','circ','â'),('o','circ','ô'),('u','circ','û'),('u','grave','ù'),('dotlessi','circ','î'),('dotlessi','diaer','ï')]: put('u%04X'%ord(ch),ord(ch),acc(b,a,7))
for b,a,ch in [('E','acute','É'),('E','grave','È'),('E','circ','Ê'),('A','grave','À'),('O','circ','Ô')]: put('u%04X'%ord(ch),ord(ch),acc(b,a,10))
def ced(b):
    s,w=cells(b); c=w//2; return s|{(c,-1),(c,-2),(c-1,-3)} if False else (s|{(c,-1),(c-1,-2)}),w
for b,ch in [('c','ç'),('C','Ç')]: put('u%04X'%ord(ch),ord(ch),ced(b))
s,w=cells('o'); s2,w2=cells('e'); put('oe',0x153,({(x,y) for x,y in s}|{(x+5,y) for x,y in s2},11))
def contours(s):
    E={}
    def add(a,b): E.setdefault(a,[]).append(b)
    for x,y in s:
        if (x,y+1) not in s: add((x,y+1),(x+1,y+1))
        if (x+1,y) not in s: add((x+1,y+1),(x+1,y))
        if (x,y-1) not in s: add((x+1,y),(x,y))
        if (x-1,y) not in s: add((x,y),(x,y+1))
    out=[]
    while E:
        st=next(iter(E)); a=st; b=E[a].pop(); 
        if not E[a]: del E[a]
        path=[(a,False)]; s0=(a,b)
        while True:
            d=(b[0]-a[0],b[1]-a[1]); amb=len(E.get(b,[]))>1 or ((b!=st) and False)
            # 대각선으로 맞닿은 두 화소는 잇는다(왼쪽으로 꺾는다)
            nx=E.get(b,[]); left=(b[0]-d[1],b[1]+d[0])
            deg=((b[0]-1,b[1]-1) in s)==((b[0],b[1]) in s) and ((b[0]-1,b[1]) in s)==((b[0],b[1]-1) in s) and ((b[0]-1,b[1]-1) in s)!=((b[0]-1,b[1]) in s)
            if b==st and (not nx or (deg and left==s0[1]) or not deg): path[0]=(b,deg); break
            c=left if (deg and left in nx) else nx[0]
            nx.remove(c)
            if not nx: del E[b]
            path.append((b,deg)); a,b=b,c
        out.append(path)
    return out
def draw(s,pen):
    for p in contours(s):
        n=len(p); q=[]
        for i in range(n):
            a,v,b=p[i-1][0],p[i][0],p[(i+1)%n][0]
            d1=(v[0]-a[0],v[1]-a[1]); d2=(b[0]-v[0],b[1]-v[1])
            if d1==d2: continue
            deg=p[i][1]; r=.5 if deg else R
            s1=(v[0]-d1[0]*r,v[1]-d1[1]*r); e=(v[0]+d2[0]*r,v[1]+d2[1]*r); c=v
            if deg: m=((s1[0]+e[0])/2,(s1[1]+e[1])/2); c=(v[0]*.45+m[0]*.55,v[1]*.45+m[1]*.55)
            q.append((s1,c,e))
        f=lambda t:(round(t[0]*U)+SB//2,round(t[1]*U))
        pen.moveTo(f(q[0][0]))
        for i,(s1,c,e) in enumerate(q):
            if i: pen.lineTo(f(s1))
            pen.qCurveTo(f(c),f(e))
        pen.closePath()
order=['.notdef','space','uni00A0']+list(M)
fb=FontBuilder(1310,isTTF=True); fb.setupGlyphOrder(order)
cm={32:'space',160:'uni00A0',0x202F:'uni00A0'}; gl={}; mt={'.notdef':(600,0),'space':(340,0),'uni00A0':(340,0)}
for n in ('.notdef','space','uni00A0'): gl[n]=TTGlyphPen(None).glyph()
for n,(cp,(s,w)) in M.items():
    cm[cp]=n; pen=TTGlyphPen(None); draw(s,pen); g=pen.glyph(); gl[n]=g; mt[n]=(w*U+SB,0)
fb.setupCharacterMap(cm); fb.setupGlyf(gl)
for n in mt:
    g=gl[n]; g.recalcBounds(fb.font['glyf']) if g.numberOfContours else None; mt[n]=(mt[n][0], getattr(g,'xMin',0) or 0)
fb.setupHorizontalMetrics(mt)
A,D=int(sys.argv[1]),int(sys.argv[2])
fb.setupHorizontalHeader(ascent=A,descent=-D)
fb.setupNameTable({'familyName':'Rumeur Raster','styleName':'Regular','uniqueFontIdentifier':'RumeurRaster-1','fullName':'Rumeur Raster','psName':'RumeurRaster-Regular','version':'Version 1.0'})
fb.setupOS2(sTypoAscender=A,sTypoDescender=-D,sTypoLineGap=0,usWinAscent=A,usWinDescent=D,sxHeight=700,sCapHeight=1000); fb.setupPost()
fb.font.flavor='woff2'; fb.save('RumeurRaster.woff2'); fb.font.flavor=None; fb.save('RumeurRaster.ttf')
print(len(M),'glyphs')
