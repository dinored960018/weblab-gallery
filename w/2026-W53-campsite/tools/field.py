import sys,numpy as np
MOB=len(sys.argv)>1; SUF='-m' if MOB else ''
from PIL import Image, ImageFilter, ImageDraw
W,H=2000,1333
base=Image.open('raw/dusk-03.jpg').convert('RGB')
# take the plastic bottle off the grass: patch from the turf to its right
p=base.crop((1235,790,1335,836)); m=Image.new('L',(100,46),0); ImageDraw.Draw(m).ellipse((6,4,94,42),fill=255); m=m.filter(ImageFilter.GaussianBlur(5))
base.paste(p,(1128,790),m)
A=np.asarray(base).astype(float)/255
yy,xx=np.mgrid[0:H,0:W]
hz=640+ (xx/W)*52          # far horizon line
sky=np.clip((hz-yy)/10,0,1)[...,None]
# keep the two heads out of the sky mask
heads=Image.new('L',(W,H),0); d=ImageDraw.Draw(heads); d.rectangle((900,640,1110,760),fill=255)
lum=A.mean(2); hd=((lum<.33)&(np.asarray(heads)>0)).astype(float); hd=np.asarray(Image.fromarray((hd*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2)))/255.
sky=sky*(1-hd[...,None])
# tent, on the right, on the grass
t=Image.open('cut-day-02.png').convert('RGBA'); tw=330 if MOB else 560; t=t.resize((tw,int(t.height*tw/t.width)),Image.LANCZOS); TX,TY=(1165,872-t.height+20) if MOB else (1330,905-t.height+38)
T=Image.new('RGBA',(W,H),(0,0,0,0)); T.paste(t,(TX,TY)); Ta=np.asarray(T).astype(float)/255; ta=Ta[...,3:]; tc=Ta[...,:3]
sh=Image.new('L',(W,H),0); ImageDraw.Draw(sh).ellipse((TX-20,TY+t.height-38,TX+tw+30,TY+t.height+26),fill=200); sh=np.asarray(sh.filter(ImageFilter.GaussianBlur(14)))[...,None]/255.
def mix(a,b,k): return a*(1-k)+b*k
def out(x,n):
    im=Image.fromarray((np.clip(x,0,1)*255).astype('uint8'))
    if MOB: im=im.crop((880,0,1500,1333))
    im.save(n)
def grade(x,mul,gam=1.0,sat=1.0):
    g=x.mean(2,keepdims=True); x=np.clip(g+(x-g)*sat,0,1)**gam; return x*np.array(mul)
g=np.clip((yy-0)/hz,0,1)[...,None]
# 18:00
day=grade(A,(1.16,1.06,.92),.82,1.05)
skyd=grade(A,(1.1,1.08,1.04),.62,.85); skyd=mix(skyd,np.array([.80,.88,.95])*(1-.0*g)+0,.35)
day=mix(day,skyd,sky)
day=day*(1-.55*sh)
day=mix(day,grade(tc,(1.04,1.0,.93),.9,.9),ta); out(day,'img/field-1800'+SUF+'.png')
# sunset
dk=grade(A,(.62,.60,.70),1.12,1.0); sk=grade(A,(.92,.74,.80),1.05,1.35); dk=mix(dk,sk,sky)*(1-.5*sh); dk=mix(dk,grade(tc,(.46,.46,.56),1.1,.8),ta); out(dk,'img/field-2130'+SUF+'.png')
# night
n=grade(A,(.085,.098,.125),1.25,.55)
st=Image.open('raw/sky-04.jpg').convert('RGB').crop((0,0,2000,880)).resize((W,760),Image.LANCZOS); S=np.zeros((H,W,3)); S[:760]=np.asarray(st).astype(float)/255; S=np.clip(S*1.02-.03,0,1)*np.array([.86,.95,1.05])
S=S*(1-.45*g**4)
softsky=np.clip((hz+8-yy)/46,0,1)[...,None]*(1-hd[...,None]); n=n+A*np.array([.05,.06,.075])*(yy[...,None]>640)*.5; n=mix(n,S,softsky)
cx,cy=TX+tw/2,TY+t.height
glow=np.exp(-(((xx-cx)/(tw*.77))**2+((yy-cy-10)/95.)**2))[...,None]*(1-sky)
n=n+ A*np.array([1.0,.62,.22])*glow*.95
gt=tc.mean(2,keepdims=True); gy=np.clip((yy-TY)/t.height,0,1)[...,None]; gx=np.abs(xx-cx)[...,None]/(tw/2)
lit=(gt**1.5)*np.array([1.32,.86,.36])*(1.32-.55*gx**2-.28*gy)
n=mix(n,lit,ta)
hal=np.exp(-(((xx-cx)/(tw*.64))**2+((yy-cy+120)/230.)**2))[...,None]
n=n+hal*np.array([.13,.075,.022])
# rim on the two people from the tent
out(n,'img/field-2327'+SUF+'.png')
