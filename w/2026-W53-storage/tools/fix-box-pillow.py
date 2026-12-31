import numpy as np
from PIL import Image
S='refs/stock/fixed-'
im=np.array(Image.open('refs/stock/src/box-before.webp').convert('RGBA')).astype(float); H,W=im.shape[:2]
pts=[(0,1182),(180,1179),(870,1172),(1019,1166)]
ex=np.interp(np.arange(H),[p[0] for p in pts],[p[1] for p in pts])
im[...,3]*=np.clip((ex[:,None]-np.arange(W)[None,:])/2+.5,0,1)
rng=np.random.default_rng(1)
def fill(x0,x1,top,bot):
    for x in range(x0,x1):
        a=int(np.interp(x,[t[0] for t in top],[t[1] for t in top])); b=int(np.interp(x,[t[0] for t in bot],[t[1] for t in bot]))
        A=im[a-4:a,max(x-2,0):x+3,:3].mean((0,1)); B=im[b:b+4,max(x-2,0):x+3,:3].mean((0,1))
        t=np.linspace(0,1,b-a)[:,None]; t=np.clip((t-.35)/.3,0,1)
        im[a:b,x,:3]=A*(1-t)+B*t+rng.normal(0,1.2,(b-a,1)); im[a:b,x,3]=255
fill(676,1026,[(676,216),(700,208),(860,198),(1026,192)],[(676,246),(860,242),(1026,232)])
fill(676,880,[(676,776),(740,778),(880,788)],[(676,812),(740,812),(880,808)])
Image.fromarray(np.clip(im,0,255).astype('uint8')).save(S+'box2.png')
p=np.array(Image.open('refs/stock/src/pillow-before.webp').convert('RGBA'))[:,:735].astype(float)
R=p[:,::-1]; o=40; out=np.zeros((800,735*2-o,4)); out[:,:735]=p; out[:,735:]=R[:,o:]
t=np.linspace(0,1,o)[None,:,None]; out[:,735-o:735]=p[:,735-o:]*(1-t)+R[:,:o]*t
Image.fromarray(out.astype('uint8')).resize((1000,740),3).save(S+'pil2.png')
a=Image.open(S+'box2.png'); b=Image.open(S+'pil2.png')
w=Image.new('RGB',(1330+b.width,1020),(13,94,72)); w.paste(a,(0,0),a); w.paste(b,(1330,0),b); w.save(S+'bx.png'); print(b.size)
