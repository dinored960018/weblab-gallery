#!/usr/bin/env python3
# 화면에 쓰는 글자만 담은 작은 글꼴과, 손님이 다른 글자를 칠 때만 받는 나머지를 만든다.   python3 tools/fonts.py <kfont 폴더> <RIDIBatang.otf>
import sys,os,re,shutil
from fontTools.ttLib import TTFont
from fontTools import subset
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); K=sys.argv[1]; O='assets/fonts/'
PG=['index.html','404.html','delivery/index.html','care/index.html','about/index.html']+['assets/'+j+'.js' for j in ('data','wall','shop','care','tour')]
txt=''.join(open(f,encoding='utf8').read() for f in PG); used={ord(c) for c in txt if ord(c)>32 and ord(c)!=0xFEFF}|{32}
def rng(s):
    s=sorted(s); o=[]; a=b=s[0]
    for c in s[1:]+[None]:
        if c is not None and c==b+1: b=c; continue
        o.append(f'U+{a:X}' if a==b else f'U+{a:X}-{b:X}'); a=b=c
    return ','.join(o)
css=[]
def cut(src,chars,out,fam,w):
    f=TTFont(src); s=subset.Subsetter(subset.Options(layout_features=['*'],notdef_outline=True,name_IDs=['*'])); s.populate(unicodes=chars); s.subset(f)
    if 1:   # 고친 글꼴에는 원래 이름을 쓰지 않는다(OFL 3항). 저작권 표시는 남긴다
        for r in f['name'].names:
            if r.nameID in (1,3,4,6,16): r.string=fam.replace(' ','') if r.nameID==6 else fam
        if 'CFF ' in f: f['CFF '].cff.fontNames=[fam.replace(' ','')]; t=f['CFF '].cff.topDictIndex[0]; t.FullName=t.FamilyName=fam
    f.flavor='woff2'; f.save(O+out+'.woff2'); css.append(f'@font-face{{font-family:"{fam}";font-weight:{w};font-display:swap;src:url({out}.woff2) format("woff2");unicode-range:{rng(chars)}}}'); print(out,len(chars),os.path.getsize(O+out+'.woff2')//1024,'KB')
def face(fam,name,ko,la,used=used):
    kc=set(TTFont(ko).getBestCmap()); lc=set(TTFont(la).getBestCmap()) if la else set(); ascii_=set(range(33,127))
    if la: cut(ko,used&kc-lc,name+'-page',fam,400); cut(la,used&lc|(ascii_&lc),name+'-latin',fam,400)
    else: cut(ko,(used|ascii_)&kc,name+'-page',fam,400)
    cut(ko,{c for c in kc-lc-used-ascii_ if 0xac00<=c<=0xd7a3 or 0x3131<=c<=0x318e},name+'-more',fam,400)
    print(fam,'없는 글자:',''.join(map(chr,sorted(used-kc-lc)))[:60])
N=f'{K}/nanum-pen-script/package/files/nanum-pen-script-%s-400-normal.woff2'
face('KK Batang','body',sys.argv[2],''); D=open('data.mjs',encoding='utf8').read(); J=open('assets/shop.js',encoding='utf8').read()
face('KK Pen','pen',N%'korean',N%'latin',{ord(c) for c in D[D.index('export const SAY'):D.index('// 꽃다발.')]+J[J.index('const END'):J.index('const past')]+'빈카드' if ord(c)>=32})   # 손글씨는 카드 글에만 쓴다
open(O+'fonts.css','w').write('\n'.join(css)+'\n')
ofl=open(f'{K}/nanum-pen-script/package/LICENSE',encoding='utf8').read(); open(O+'OFL-nanum-pen-script.txt','w').write('나눔손글씨 펜(Nanum Pen Script). 이 폴더의 pen-*.woff2 는 쓰는 글자만 남긴 고친 판이라 이름을 KK Pen 으로 바꿨다.\n\n'+ofl)
open(O+'OFL-ridibatang.txt','w').write('Copyright (c) 2019 RIDI & Sandoll. All rights reserved. Font designed by Sandoll Inc.\n리디바탕(RIDIBatang). 이 폴더의 body-*.woff2 는 쓰는 글자만 남긴 고친 판이라 이름을 KK Batang 으로 바꿨다.\n\n'+ofl[ofl.index('This Font Software is licensed'):])
