# Ink metrics of every fitted word in Instrument Serif 400, tracked -0.012em: python3 src/metrics.py > src/metrics.json
import json,sys
from fontTools.ttLib import TTFont
from fontTools.pens.boundsPen import BoundsPen
import os
d=os.path.dirname(os.path.abspath(__file__)); f=TTFont(d+'/../assets/fonts/instrument-serif.woff2'); gs=f.getGlyphSet(); cm=f.getBestCmap(); u=f['head'].unitsPerEm
def kern(a,b):
    if 'GPOS' not in f: return 0
    k=0
    for lk in f['GPOS'].table.LookupList.Lookup:
        for st in lk.SubTable:
            if st.LookupType==9: st=st.ExtSubTable
            if st.LookupType!=2 or a not in st.Coverage.glyphs: continue
            if st.Format==1:
                for r in st.PairSet[st.Coverage.glyphs.index(a)].PairValueRecord:
                    if r.SecondGlyph==b and r.Value1: return r.Value1.XAdvance if hasattr(r.Value1,'XAdvance') else 0
            else:
                v=st.Class1Record[st.ClassDef1.classDefs.get(a,0)].Class2Record[st.ClassDef2.classDefs.get(b,0)].Value1
                if v and getattr(v,'XAdvance',0): return v.XAdvance
    return k
def m(t):
    x=0;top=0;bot=0;l=None;r=0;p=None;S=.0075
    for c in t:
        g=cm[ord(c)]
        if p: x+=kern(p,g)-.012*u
        b=BoundsPen(gs); gs[g].draw(b)
        if b.bounds:
            x0,y0,x1,y1=b.bounds; l=x+x0 if l is None else min(l,x+x0); r=max(r,x+x1); top=max(top,y1); bot=min(bot,y0)
        x+=gs[g].width; p=g
    x-=.012*u
    return dict(w=round(x/u,3),a=round(top/u+S,3),d=round(-bot/u+S,3),l=round(l/u-S,3),r=round(r/u+S,3))
W=['Mill will not cut','what it can roll','Mill will','not cut what','it can roll','Thread','Chalk','Weft','Rip','and','mend','Puzzles','Selvedge','Coat arrives with its orders written on','Almanac comes back with air in it']
print(json.dumps({w:m(w) for w in W},indent=0,ensure_ascii=False))
