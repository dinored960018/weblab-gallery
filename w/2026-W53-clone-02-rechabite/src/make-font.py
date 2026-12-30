# 특이 글자(제목 속에 섞이는 "베어 문" 글자)와 기술체 A 를 직접 그려 woff2 로 굽는다.
# 글자 하나 = 덩어리 하나에서 타원을 베어 내거나(뺄셈) 뒤집어 겹친(XOR) 모양.
# python3 make-font.py  (fonttools · skia-pathops · brotli)
import sys, os
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.t2CharStringPen import T2CharStringPen
import pathops
from pathops import Path, op, PathOp
H=686; K=.5523
def P(): return Path()
def rect(x0,y0,x1,y1):
    p=P(); q=p.getPen(); q.moveTo((x0,y0)); q.lineTo((x1,y0)); q.lineTo((x1,y1)); q.lineTo((x0,y1)); q.closePath(); return p
def poly(*pts):
    p=P(); q=p.getPen(); q.moveTo(pts[0]); [q.lineTo(t) for t in pts[1:]]; q.closePath(); return p
def ell(cx,cy,rx,ry,n=1.0):
    k=K*n; p=P(); q=p.getPen(); q.moveTo((cx+rx,cy))
    q.curveTo((cx+rx,cy+ry*k),(cx+rx*k,cy+ry),(cx,cy+ry)); q.curveTo((cx-rx*k,cy+ry),(cx-rx,cy+ry*k),(cx-rx,cy))
    q.curveTo((cx-rx,cy-ry*k),(cx-rx*k,cy-ry),(cx,cy-ry)); q.curveTo((cx+rx*k,cy-ry),(cx+rx,cy-ry*k),(cx+rx,cy)); q.closePath(); return p
U=lambda a,*b: a if not b else U(op(a,b[0],PathOp.UNION),*b[1:])
D=lambda a,*b: a if not b else D(op(a,b[0],PathOp.DIFFERENCE),*b[1:])
X=lambda a,b: op(a,b,PathOp.XOR)
I=lambda a,b: op(a,b,PathOp.INTERSECTION)
m=H/2
def O(w=560): return X(ell(w/2,m,w/2-14,m-46,1.32), ell(w/2,m,w/2-128,m+10,1.12))
def bowl(cy,ry,w): return X(ell(w*.42,cy,w*.56,ry,1.25), ell(w*.36,cy,w*.30,ry-46,1.15))
G={}
G['O']=(O(),560); G['Q']=(U(O(),poly((330,170),(420,210),(560,-20),(440,-20))),560)
c=D(O(),rect(300,238,600,448)); G['C']=(c,520)
G['G']=(U(D(O(),rect(300,330,600,470)),rect(300,300,546,384)),560)
G['E']=(D(rect(26,0,440,H),ell(470,506,300,138),ell(470,180,300,138)),452)
G['F']=(D(rect(26,0,440,H),ell(470,506,300,138),ell(480,130,300,216)),440)
G['T']=(D(rect(8,0,472,H),ell(0,290,176,350),ell(480,290,176,350)),480)
G['I']=(D(rect(20,0,240,H),ell(-30,m,96,290),ell(290,m,96,290)),260)
G['H']=(D(rect(24,0,496,H),ell(260,H+20,128,340),ell(260,-20,128,300)),520)
G['U']=(D(U(rect(24,250,496,H),ell(260,260,236,270,1.25)),ell(260,H+30,116,560)),520)
G['L']=(D(rect(26,0,430,H),ell(470,H,290,600)),436)
G['N']=(D(rect(24,0,516,H),poly((190,-10),(190,300),(350,-10)),ell(350,H+10,120,430)),540)
G['M']=(D(rect(20,0,700,H),ell(360,H+10,130,380),ell(250,-10,64,400),ell(470,-10,64,400)),720)
G['W']=(D(rect(20,0,720,H),ell(250,H+10,64,450),ell(490,H+10,64,450),ell(370,-10,56,330),ell(0,-20,120,300),ell(740,-20,120,300)),740)
G['A']=(D(rect(14,0,506,H),ell(-10,H+10,180,700),ell(530,H+10,180,700),ell(260,-10,84,210),ell(260,390,44,90)),520)
G['V']=(D(rect(14,0,506,H),ell(-10,-10,190,690),ell(530,-10,190,690),ell(260,H+10,80,430)),520)
G['Y']=(D(rect(14,0,486,H),ell(-20,-10,190,520),ell(520,-10,190,520),ell(250,H+10,100,330)),500)
G['S']=(D(U(ell(240,496,222,190,1.3),ell(240,190,222,190,1.3)),ell(480,470,250,92),ell(0,216,250,92)),480)
G['B']=(D(U(rect(26,0,250,H),ell(260,508,206,178,1.2),ell(270,182,226,182,1.2)),ell(250,508,92,104),ell(256,182,104,108)),510)
G['D']=(X(U(rect(26,0,230,H),I(ell(230,m,282,m,1.25),rect(228,0,560,H))),ell(256,m,118,m-44,1.1)),530)
G['P']=(D(U(rect(26,0,220,H),ell(260,470,214,216,1.2)),ell(256,476,96,128),),480)
G['R']=(D(U(rect(26,0,220,H),ell(260,486,214,200,1.2),poly((200,330),(400,340),(500,0),(290,0))),ell(256,490,92,112),),510)
G['K']=(D(rect(26,0,500,H),ell(330,H+20,110,330),ell(330,-20,110,310),ell(560,m,190,110)),510)
G['J']=(D(U(rect(200,200,396,H),ell(206,200,190,206,1.2)),ell(110,470,100,360)),420)
G['X']=(D(rect(14,0,506,H),ell(260,H+20,110,290),ell(260,-20,110,290),ell(-20,m,150,190),ell(540,m,150,190)),520)
G['Z']=(D(rect(20,0,460,H),ell(0,400,250,170),ell(480,280,250,170)),480)
G['!']=(U(D(rect(30,230,250,H),ell(0,200,90,400),ell(280,200,90,400)),ell(140,90,84,84)),280)
def build(name,glyphs,out,cap=H):
    fb=FontBuilder(1000,isTTF=False); order=['.notdef','space']+[f'u{ord(c):04X}' for c in glyphs]
    fb.setupGlyphOrder(order); cm={32:'space'}
    for c in glyphs:
        cm[ord(c)]=f'u{ord(c):04X}'
        if c.isalpha(): cm[ord(c.lower())]=f'u{ord(c):04X}'
    fb.setupCharacterMap(cm); cs={}; mt={}
    for n in ('.notdef','space'):
        cs[n]=T2CharStringPen(220,None).getCharString(); mt[n]=(220,0)
    for c,(p,w) in glyphs.items():
        n=f'u{ord(c):04X}'; pen=T2CharStringPen(int(w),None); p.draw(pen); cs[n]=pen.getCharString(); mt[n]=(int(w),0)
    fb.setupCFF(name,{'FullName':name},cs,{}); fb.setupHorizontalMetrics(mt); fb.setupHorizontalHeader(ascent=878,descent=-210)
    fb.setupNameTable({'familyName':name,'styleName':'Regular'}); fb.setupOS2(sTypoAscender=878,sTypoDescender=-210,sTypoLineGap=0,usWinAscent=878,usWinDescent=210,sCapHeight=cap,usWeightClass=400); fb.setupPost()
    fb.font.flavor='woff2'; fb.save(out)
here=os.path.dirname(os.path.abspath(__file__))
build('Bitten',G,os.path.join(here,'fonts/bitten.woff2'))
# 기술체의 A: 가로막대가 바닥으로 내려간 삼각형
T=720; t=112
A=D(poly((20,0),(330,T),(470,T),(780,0)), poly((20+t*1.62,t),(400,T-t*1.05),(780-t*1.62,t)))
build('DeltaA',{'A':(A,800)},os.path.join(here,'fonts/delta.woff2'),T)
