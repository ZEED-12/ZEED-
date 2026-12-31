"""2D vector engine on Skia: flat shapes, trim paths, type outlines, true sub-frame motion blur"""
import skia, numpy as np, os, functools
from m import *
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
W,H=1920,1080; HERE=os.path.dirname(os.path.abspath(__file__))
hx=lambda h:skia.Color(int(h[0:2],16),int(h[2:4],16),int(h[4:6],16))
IV,CL,IK,SD,SK,OL,FG,GD,BN=map(hx,('F0EEE6','DB7454','1C1B1A','D9C5A0','6A9BCC','788C5D','C46686','E3A84B','FBFAF6')); DK=hx('2B2927'); CL2=hx('B9573A'); NAVY=hx('23415F'); PEACH=hx('F2B79B'); FOREST=hx('46583A')
PAL=[CL,IK,SK,GD,OL,FG,SD]
def mixc(a,b,k): 
    f=lambda c:np.array([skia.ColorGetR(c),skia.ColorGetG(c),skia.ColorGetB(c)],float); v=f(a)*(1-k)+f(b)*k; return skia.Color(*[int(round(x)) for x in v])
def fill(c,a=1.,**k): return skia.Paint(Color=skia.ColorSetA(c,int(255*max(0,min(1,a)))),AntiAlias=True,**k)
def stroke(c,w,a=1.,cap='round',trim=None,dash=None,join='round'):
    p=fill(c,a); p.setStyle(skia.Paint.kStroke_Style); p.setStrokeWidth(max(.01,float(w))); p.setStrokeCap({'round':skia.Paint.kRound_Cap,'butt':skia.Paint.kButt_Cap,'sq':skia.Paint.kSquare_Cap}[cap]); p.setStrokeJoin(skia.Paint.kRound_Join if join=='round' else skia.Paint.kMiter_Join); e=None
    if dash: e=skia.DashPathEffect.Make([float(x) for x in dash[0]],float(dash[1]))
    if trim is not None:
        a0,b0=float(max(0,trim[0])),float(min(1,trim[1])); tr=skia.TrimPathEffect.Make(a0,max(a0+1e-5,b0)) if (a0>0 or b0<1) else None; e=skia.PathEffect.MakeCompose(e,tr) if e and tr else (tr or e)
    if e: p.setPathEffect(e)
    return p
R=lambda x,y,w,h:skia.Rect.MakeXYWH(float(x),float(y),float(w),float(h))
def rr(c,x,y,w,h,r,p): c.drawRoundRect(R(x,y,w,h),float(r),float(r),p)
def crr(c,x,y,w,h,r,p): rr(c,x-w/2,y-h/2,w,h,min(r,w/2,h/2),p)
def circ(c,x,y,r,p): 
    if r>0: c.drawCircle(float(x),float(y),float(r),p)
def poly(pts,close=True):
    p=skia.Path(); p.addPoly([skia.Point(float(a),float(b)) for a,b in pts],close); return p
def smooth_path(pts,close=False):
    """Catmull-Rom through points"""
    P=np.asarray(pts,float); n=len(P); p=skia.Path(); p.moveTo(*P[0]); g=lambda i:P[i%n] if close else P[max(0,min(n-1,i))]
    for i in range(n if close else n-1):
        a,b,c,d=g(i-1),g(i),g(i+1),g(i+2); p.cubicTo(*(b+(c-a)/6),*(c-(d-b)/6),*c)
    if close: p.close()
    return p
_ft={}
def _font(font):
    if font not in _ft:
        pa=os.path.join(HERE,'fonts',font); f=TTFont(pa); _ft[font]=(f,hb.Font(hb.Face(hb.Blob.from_file_path(pa))),f.getGlyphSet(),f.getGlyphOrder())
    return _ft[font]
B='IBMPlexSansArabic-Bold.ttf'; MONO='IBMPlexMono-Medium.ttf'
@functools.lru_cache(4000)
def glyphs(text,font=B,size=100.,track=0.):
    """kerned outlines -> ([(path,x0,advance)],width); baseline at y=0, y down"""
    f,hf,gs,od=_font(font); b=hb.Buffer(); b.add_str(text); b.guess_segment_properties(); hb.shape(hf,b,{}); k=size/f['head'].unitsPerEm; x=0; o=[]
    for i,q in zip(b.glyph_infos,b.glyph_positions):
        pen=DecomposingRecordingPen(gs); gs[od[i.codepoint]].draw(pen); p=skia.Path(); T=lambda a:((x+q.x_offset+a[0])*k,-(a[1]+q.y_offset)*k)
        for op,a in pen.value:
            if op=='moveTo': p.moveTo(*T(a[0])); last=a[0]
            elif op=='lineTo': p.lineTo(*T(a[0])); last=a[0]
            elif op=='curveTo': p.cubicTo(*T(a[0]),*T(a[1]),*T(a[2]))
            elif op=='qCurveTo':
                for j in range(len(a)-1):
                    e=a[j+1] if j==len(a)-2 else ((a[j][0]+a[j+1][0])/2,(a[j][1]+a[j+1][1])/2); p.quadTo(*T(a[j]),*T(e))
            else: p.close()
        o.append((p,x*k,q.x_advance*k)); x+=q.x_advance+track/k
    return o,(x*k-track)
def text(c,s,x,y,size,p,font=B,al='l',track=0.,prog=None):
    g,w=glyphs(s,font,float(size),float(track)); x-={'l':0,'c':w/2,'r':w}[al]; c.save(); c.translate(float(x),float(y))
    for i,(q,_,_) in enumerate(g):
        if prog is None or i<prog: c.drawPath(q,p)
    c.restore(); return w
class at:
    """with at(canvas,x,y,rot,scale): local transform"""
    def __init__(s,c,x=0,y=0,r=0,k=1,ky=None): s.c=c; s.a=(float(x),float(y),float(r),float(k),float(k if ky is None else ky))
    def __enter__(s): s.c.save(); s.c.translate(*s.a[:2]); s.c.rotate(s.a[2]); s.c.scale(max(1e-4,s.a[3]) if s.a[3]>=0 else s.a[3],max(1e-4,s.a[4]))
    def __exit__(s,*a): s.c.restore()
_L=(np.arange(256)/255.)**2.2
def raster(draw,t,w,h,fps,sub=8,shutter=.5):
    """linear-light accumulation of `sub` moments across the shutter"""
    acc=None; k=w/W
    for i in range(sub):
        s=skia.Surface(np.zeros((h,w,4),np.uint8)) if False else skia.Surface(w,h); c=s.getCanvas(); c.scale(k,k); r=draw(c,t+((i+.5)/sub-.5)*shutter/fps); a=r if isinstance(r,np.ndarray) else s.toarray(colorType=skia.kBGRA_8888_ColorType)[...,:3]
        a=_L[a]; acc=a if acc is None else acc+a
    return (acc/sub)**(1/2.2)
def over(img,draw,t,fps,sub=8,shutter=.5):
    """2D layer composited on a finished 3D frame, with its own sub-frame blur"""
    h,w=img.shape[:2]; base=np.dstack([img,np.full((h,w),255,np.uint8)]); acc=0.
    for i in range(sub):
        b=np.ascontiguousarray(base.copy()); q=skia.Surface(b,colorType=skia.kBGRA_8888_ColorType); c=q.getCanvas(); c.scale(w/W,w/W)
        if draw(c,t+((i+.5)/sub-.5)*shutter/fps) is False: return img
        q.flushAndSubmit() if hasattr(q,'flushAndSubmit') else None; acc=acc+_L[b[...,:3]]
    return ((acc/sub)**(1/2.2)*255+.5).astype(np.uint8)
def finish(a,f,grain=.012,vig=.06):
    h,w=a.shape[:2]; rng=np.random.default_rng(f*7919+1); n=rng.standard_normal((h,w,1),dtype=np.float32); y,x=np.ogrid[0:h,0:w]; v=1-vig*(((x/w-.5)**2+(y/h-.5)**2)*2)[...,None]; return ((a*v+n*grain*(1-.5*a.mean(-1,keepdims=True)))*255+rng.random((h,w,1),dtype=np.float32)).clip(0,255).astype(np.uint8)
def spark(c,x,y,r,p,rot=0.,n=12,inner=.0,w=.13,lens=None,cap=True):
    """twelve-ray spark made from carets"""
    for i in range(n):
        L=r*(1 if lens is None else lens[i%len(lens)])
        with at(c,x,y,rot+i*360/n): rr(c,r*inner,-r*w/2,max(1e-3,L-r*inner),r*w,r*w*.32,p)
# ---------- the character: a caret with legs ----------
def buddy(c,x,y,h,ph,air=0.,look=1,body=CL,dark=IK,squash=0.,line=None,arm=True,blink=0.,white=BN):
    """y = ground line, h = body height, ph = run phase in cycles, air 0..1 jump pose"""
    w=h*.62; sw=h*.095; hip=h*.40; F=(lambda q:c.drawPath(q,fill(body))) 
    bob=abs(np.sin(ph*2*np.pi))*h*.07*(1-air); sq=1+squash
    with at(c,x,y-hip-bob,(5+3*np.sin(ph*4*np.pi))*look*(1-air)-9*air*look):
        for q in(0,1):
            a=ph*2*np.pi+q*np.pi; fx=np.sin(a)*h*.30*(1-air)+(.24 if q else -.30)*h*air; fy=hip+bob-max(0,np.cos(a))*h*.24*(1-air)-air*h*(.16 if q else .05); hx_=(-.1 if q else .13)*w*1.6; kn=np.array([(hx_+fx)/2+look*h*.09,fy*.45]); p=skia.Path(); p.moveTo(hx_,-h*.04); p.quadTo(*kn,hx_+fx,fy-sw*.3); c.drawPath(p,stroke(dark if line is None else line,sw)); c.drawPath(poly([(hx_+fx-sw*.3,fy),(hx_+fx+look*sw*1.5,fy)],False),stroke(dark if line is None else line,sw*.95))
        if arm:
            for q in(0,):
                a=-ph*2*np.pi; p=skia.Path(); p.moveTo(-look*w*.44,-h*.42); p.quadTo(-look*w*.8,-h*.32+np.sin(a)*h*.05,-look*w*.86-np.sin(a)*h*.06,-h*.42-air*h*.34-np.cos(a)*h*.07); c.drawPath(p,stroke(dark if line is None else line,sw*.85))
        c.save(); c.scale(1/sq**.5,sq); 
        bp=fill(body) if line is None else stroke(line,sw*.6); rr(c,-w/2,-h,w,h,h*.13,bp)
        ex=look*w*.13
        for s_ in(-1,1):
            eh=h*.17*(1-.9*blink); rr(c,ex+s_*w*.17-h*.034,-h*.70-eh/2,h*.068,eh,h*.034,fill(dark if line is None else line))
        c.restore()
        if arm:
            a=ph*2*np.pi; p=skia.Path(); p.moveTo(look*w*.36,-h*.40); p.quadTo(look*w*.62,-h*.22,look*w*.74+np.sin(a)*h*.08,-h*.36-air*h*.36+np.cos(a)*h*.05); c.drawPath(p,stroke(dark if line is None else line,sw*.85))
