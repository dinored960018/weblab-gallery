#!/usr/bin/env python3
# 꽃다발 사진을 같은 거리 · 같은 벽으로 맞춘다: 손에 든 꽃다발만 골라 배경(벽)의 밝기와 색을 한 색으로 펴고, 같은 크기로 자른다.
#   refs/bouquets/<이름>.jpg 원본, <이름>-mask.png 는 rembg(isnet-general-use)로 뜬 꽃 자리 → assets/img/<이름>.webp(1000) · <이름>-s.webp(500)
import sys,os,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
T=np.array([0xe5,0xe5,0xe9],float)/255
# id: (cx, top, side(of width))  + erase boxes
P={'he-10':(.5,.30,.84),'hb-05':(.5,.325,.86),'hh-12':(.53,.2,1.06),'hh-10':(.53,.2,1.06),'hh-07':(.47,.21,1.06),'ia-01':(.52,.30,.96),'hh-05':(.51,.18,.98),
'hh-01':(.5,.07,.6625),'hg-01':(.51,.26,1.0),'hg-11':(.5,.2,1.0),'hg-13':(.52,.17,.9),'hj-04':(.5,.25,1.0),'hd-10':(.47,.295,.94),'hd-07':(.45,.305,.88),'hc-03':(.5,.27,1.0),'hq-05':(.48,.21,.98),'wb-10':(.47,.25,1.06),
'hd-03':(.52,.2,1.0),'md-05':(.51,.0,1.0),'he-08':(.5,.32,1.0)}
ER={'hd-07':[(.62,.74,1,1)],'hd-03':[(.80,0,1,.8)],'hh-12':[(.84,0,1,1)],'hb-05':[(.84,0,1,1)]}
FIX={'hh-10':[(582,68,640,96,28)]}
OUT=1000
def run(n,cx,top,side):
    a=np.asarray(Image.open(f'refs/bouquets/{n}.jpg').convert('RGB')).astype(float)/255; h,w,_=a.shape
    m=np.asarray(Image.open(f'refs/bouquets/{n}-mask.png').convert('L')).astype(float)/255
    if m.shape!=(h,w): m=np.asarray(Image.open(f'refs/bouquets/{n}-mask.png').convert('L').resize((w,h))).astype(float)/255
    m=np.clip((m-.08)/.7,0,1)
    k=6; s=a[::k,::k].reshape(-1,3); yy,xx=np.mgrid[0:h:k,0:w:k]; x=(xx.ravel()/w-.5)*2; y=(yy.ravel()/h-.5)*2
    B=lambda x,y:np.stack([np.ones_like(x),x,y,x*x,x*y,y*y,x**3,x*x*y,x*y*y,y**3],1)
    far=nd.distance_transform_edt(m<.05)[::k,::k].ravel()>14
    L=np.log(np.clip(s,.02,1)); use=far.copy(); M=B(x,y)
    for it in range(6):
        c,_,_,_=np.linalg.lstsq(M[use],L[use],rcond=None); r=(L-M@c).mean(1); sd=r[use].std(); use=far&(r>-1.6*sd)&(r<2.6*sd)
    Y,X=np.mgrid[0:h,0:w]; F=np.exp((B((X.ravel()/w-.5)*2,(Y.ravel()/h-.5)*2)@c)).reshape(h,w,3)
    g=T/np.clip(F,.05,1.2); bg=a*g; lum=(bg/T).mean(2,keepdims=True); r_=bg/T; sat=r_.max(2,keepdims=True)-r_.min(2,keepdims=True); sat=np.where(r_[...,2:]>=r_[...,:2].max(2,keepdims=True),0,sat); kc=np.clip((nd.gaussian_filter(sat,(2,2,0))-.05)/.10,0,1); keep=.2+.8*kc; bg=T*(keep*r_+(1-keep)*lum)          # 벽에 남은 색은 거의 빼고 그늘만 남긴다
    gl=g.mean(2,keepdims=True); fgain=np.exp(.62*np.log(gl))*np.exp(.35*np.log(g/gl)); fg=a*fgain; fg=np.where(fg>.86,.86+(1-np.exp(-(fg-.86)/.14))*.14,fg)
    al=nd.gaussian_filter(m,1.2)[...,None]; o=fg*al+bg*(1-al)
    for (x0,y0,x1,y1) in ER.get(n,[]):
        e=np.zeros((h,w)); e[int(y0*h):int(y1*h),int(x0*w):int(x1*w)]=1; e=nd.gaussian_filter(e,10)[...,None]; o=o*(1-e)+T*e
    S=int(side*w); x0=int(cx*w-S/2); y0=int(top*h); c=np.ones((S,S,3))*T
    # 사진 밖은 벽 색. 가장자리 40px 는 부드럽게 잇는다(팔이 나가는 쪽 제외)
    ys,ye,xs,xe=max(y0,0),min(y0+S,h),max(x0,0),min(x0+S,w); p=o[ys:ye,xs:xe].copy()
    ed=np.ones(p.shape[:2]); q=60
    mm=m[ys:ye,xs:xe]
    if x0<0: ed[:,:q]*=np.linspace(0,1,q)[None,:]
    if x0+S>w: ed[:,-q:]*=np.linspace(1,0,q)[None,:]
    if y0+S>h: ed[-q:]*=np.linspace(1,0,q)[:,None]
    ed=np.maximum(ed,mm)[...,None]; c[ys-y0:ye-y0,xs-x0:xe-x0]=p*ed+T*(1-ed)
    # 큰 사진이 벌어진 칸의 바탕에 이어지게, 네 가장자리 벽을 벽 색으로 풀어 준다(꽃 · 손 자리는 그대로)
    M=np.zeros((S,S)); M[ys-y0:ye-y0,xs-x0:xe-x0]=mm; M=np.clip(nd.gaussian_filter(nd.grey_dilation(M,size=9),3),0,1)
    lr=(c/T).mean(2); M=np.maximum(M,np.clip((.66-nd.gaussian_filter(lr,2))/.12,0,1))   # 소매처럼 어두운 자리도 남긴다
    r=np.arange(S); e1=np.clip(np.minimum(r,S-1-r)/(.13*S),0,1); e1=e1*e1*(3-2*e1); E=np.maximum(np.minimum.outer(e1,e1),M)[...,None]
    q0=c[(M<.02)&(E[...,0]>.9)]; c=c*(M[...,None]+(1-M[...,None])*T/np.median(q0,axis=0)) if len(q0) else c
    c=c*E+T*(1-E)
    im=Image.fromarray((np.clip(c,0,1)*255+.5).astype(np.uint8)).resize((OUT,OUT),Image.LANCZOS)
    for x0,y0,x1,y1,dy in FIX.get(n,[]): im.paste(im.crop((x0,y0+dy,x1,y1+dy)),(x0,y0))   # 포장지에 찍힌 글자를 옆 종이로 덮는다
    if n=='ia-01':   # 손목에 남은 노란 기를 뺀다. 꽃과 줄기는 건드리지 않는다
        v=np.asarray(im).astype(float); yy,xx=np.mgrid[0:OUT,0:OUT]; R,G,Bl=v[...,0],v[...,1],v[...,2]
        z=((yy>430)&(xx>395)&(yy>495-.30*(xx-560))&(R>=G-6)&(R-Bl>16)).astype(float); z=nd.gaussian_filter(nd.binary_fill_holes(nd.binary_closing(nd.binary_opening(z>0,iterations=2),iterations=9)).astype(float)*(R>=G-6),3)
        t=np.stack([R*1.03,.35*G+.65*(R*.865),.35*Bl+.65*(R*.79)],-1); v=v*(1-z[...,None])+t*z[...,None]; im=Image.fromarray((np.clip(v,0,255)+.5).astype(np.uint8))
    if n=='ia-01': v=np.asarray(im).copy(); v[:,984:]=v[:,983:984]; im=Image.fromarray(v)   # 오른쪽 끝에 남은 노란 띠를 옆 줄로 덮는다
    im.save(f'assets/img/{n}.webp',quality=84,method=6); im.resize((500,500),Image.LANCZOS).save(f'assets/img/{n}-s.webp',quality=82,method=6)
if __name__=='__main__':
    for n in (sys.argv[1:] or P):
        run(n,*P[n]); print(n,end=' ',flush=True)
