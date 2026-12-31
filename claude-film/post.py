"""Compositing: EXR -> halation/bloom, neutral filmic tone map, grade, vignette, grain -> 8-bit frame"""
import os; os.environ['OPENCV_IO_ENABLE_OPENEXR']='1'
import cv2, numpy as np
def tonemap(c):            # Khronos PBR Neutral: keeps the clay hue true in highlights
    x=c.min(-1,keepdims=True); off=np.where(x<.08,x-6.25*x*x,.04); c=c-off; pk=c.max(-1,keepdims=True); s=.76; d=1-s; npk=1-d*d/(pk+d-s); hi=c*(npk/np.maximum(pk,1e-6)); g=1-1/(.15*(pk-npk)+1); return np.where(pk<s,c,hi*(1-g)+npk*g)
_g={}
def grade(img,f,look):
    """img linear BGR float32"""
    h,w=img.shape[:2]; k=h/1080
    img=np.nan_to_num(img,nan=0,posinf=50).clip(0,60)*look.get('exp',1.)
    b=look.get('bloom',.06)
    if b>0:
        s=cv2.resize(img,(w//4,h//4),interpolation=cv2.INTER_AREA); s=np.maximum(0,s-look.get('thr',.9)); s=np.minimum(s,8); g1=cv2.GaussianBlur(s,(0,0),5*k); s2=cv2.resize(s,(w//16,h//16),interpolation=cv2.INTER_AREA); g2=cv2.GaussianBlur(s2,(0,0),6*k); g=cv2.resize(g1,(w,h))*.6+cv2.resize(g2,(w,h),interpolation=cv2.INTER_CUBIC).clip(0)*.5
        img=img+g*b*np.array([.75,.95,1.15],np.float32)*4
    c=tonemap(img); c=np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-8)**(1/2.4)-.055).clip(0,1)
    con=look.get('con',.12); c=c+(c-c*c)*(c-.5)*con*4                          # soft S-curve
    l=c.mean(-1,keepdims=True); c=c+(1-l)*(1-l)*np.array([.012,.004,-.002])*look.get('split',1.)+l*l*np.array([-.010,0,.006])*look.get('split',1.)
    c=l+(c-l)*look.get('sat',1.04)
    if (h,w) not in _g:
        y,x=np.mgrid[0:h,0:w].astype(np.float32); r=((x/w-.5)**2*1.1+(y/h-.5)**2*.9); _g[h,w]=np.clip(r/.5,0,1)[...,None]**1.4
    c=c*(1-look.get('vig',.22)*_g[h,w])
    rng=np.random.default_rng(f*7919); n=rng.standard_normal((h,w),dtype=np.float32); n=cv2.GaussianBlur(n,(0,0),.7*k+.01)*1.6 if k>.6 else n; c=c+n[...,None]*look.get('grain',.011)*(1-.55*l)
    return (c.clip(0,1)*255+rng.random((h,w,1),dtype=np.float32)).clip(0,255).astype(np.uint8)
def load(p):
    import OpenEXR
    with OpenEXR.File(p) as f:
        ch=f.channels(); a=ch['RGB'].pixels if 'RGB' in ch else np.stack([next(v for k,v in ch.items() if k.split('.')[-1]==q).pixels for q in 'RGB'],-1)
    return np.ascontiguousarray(a[...,::-1]).astype(np.float32)
if __name__=='__main__':
    import sys; cv2.imwrite(sys.argv[2],grade(load(sys.argv[1]),1,{}))
