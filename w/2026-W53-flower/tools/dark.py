#!/usr/bin/env python3
# 어두운 방에서 찍은 흰 국화를 다른 꽃다발과 같은 밝기의 원본으로 바꾼다. 결과를 photos.py 가 이어서 벽 색에 맞춘다.
#   python3 tools/dark.py <md-05 원본.jpg>  → refs/bouquets/md-05.jpg · md-05-mask.png   (rembg 필요: isnet-general-use, u2net)
import sys,os,numpy as np
from PIL import Image
from scipy import ndimage as nd
from rembg import remove,new_session
a=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float)/255; b=nd.gaussian_filter(nd.median_filter(a,(5,5,1)),(1,1,0)); e=np.clip((np.abs(b-nd.gaussian_filter(a,(4,4,0))).max(2,keepdims=True)-.015)/.05,0,1); a=b*(1-e)+nd.gaussian_filter(a,(.7,.7,0))*e;   # 어두운 사진의 잡티
h,w,_=a.shape
yy,xx=np.mgrid[0:h,0:w]; X=(xx/w-.5)*2; Y=(yy/h-.5)*2; B=lambda x,y:np.stack([np.ones_like(x),x,y,x*x,x*y,y*y],-1); k=5
x5,y5=xx[::k,::k].ravel(),yy[::k,::k].ravel(); use=(y5<h*.6)|((x5<w*.1)&(y5>h*.8))
c,_,_,_=np.linalg.lstsq(B(X,Y)[::k,::k].reshape(-1,6)[use],np.log(np.clip(a,.02,1))[::k,::k].reshape(-1,3)[use],rcond=None)
q=(a/np.exp(B(X,Y)@c))[h-w:]                                        # 벽 = 1
see=Image.fromarray((np.clip(q*.62,0,1)**.8*255).astype(np.uint8))
m=[np.asarray(remove(see,session=new_session(n),only_mask=True)).astype(float)/255 for n in ('isnet-general-use','u2net')]
al=np.maximum(m[0],np.clip((m[1]-.55)/.4,0,1)); wall=np.array([.898,.898,.914])
pet=np.clip((q.mean(2,keepdims=True)-.45)/.35,0,1)                  # 꽃잎만 밝힌다. 잎과 줄기는 덜
f=np.clip(q*wall*(1.05+.12*pet),0,None); f=f**(1-.10*pet); f=np.where(f>.9,.9+.1*(1-np.exp(-(f-.9)/.1)),f)
A=al[...,None]; o=f*A+np.clip(nd.gaussian_filter(q,(6,6,0)),.93,1.02)*wall*(1-A)
out=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'refs/bouquets/md-05'); S=1400
Image.fromarray((np.clip(o,0,1)*255+.5).astype(np.uint8)).resize((S,S),Image.LANCZOS).save(out+'.jpg',quality=93); Image.fromarray((al*255).astype(np.uint8)).resize((S,S),Image.LANCZOS).save(out+'-mask.png')
