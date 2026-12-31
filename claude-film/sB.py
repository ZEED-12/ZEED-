"""Scenes B: everything flat"""
from g2 import *; import cv2, code_tokens as ct
class Flat: kind="2d"; sub=16; grain=.012
def bgc(c,col): c.drawColor(col)
class FlatMachine(Flat):
    """18.28-21.79  drop 1, flat: a caret fans into a spark; every kick re-cuts the geometry"""
    a,b=18.28,21.79
    def draw(s,c,t):
        cx,cy=960,540; k1=18.28;k2=19.59; k3=20.90; k4=21.33; n=kick(t,.16)
        bgc(c,CL)
        def core(c,t,fg,bg,ac):
            f=spring(t-18.36,2.1,.5) if t>18.36 else 0.; tw=float(eio(t,18.36,18.95,4)); r=330*(1+.07*kick(t,.14))
            lens=None
            for T,L in((19.14,[1,.58]),(19.59,[1,.72,.72]),(20.47,[1])):
                e=spring(t-T,2.6,.45) if t>T else 0; lens=(np.array((lens if lens is not None else [1.])*12)[:12]*(1-e)+np.array((L*12)[:12])*e).tolist()
            rot=90*float(eio(t,19.55,19.95,4))+30*float(eio(t,20.42,20.75,4))-90+8*(t-18.3)
            for i in range(12):
                with at(c,cx,cy,rot+i*30*tw): L=r*(.36*(1-f)+f*lens[i]); rr(c,-r*.0-(r*.36)*(1-tw),-r*.062,L+(r*.36)*(1-tw),r*.124,r*.04,fill(fg))
            circ(c,cx,cy,r*.23*f,fill(bg)); circ(c,cx,cy,r*.13*f*(1+.5*n),fill(ac))
            for j,(R_,w_,sg,sp) in enumerate(((410,14,3,30),(462,4,1,-14),(520,30,6,16),(640,3,1,0),(760,60,4,-9))):
                g=float(eout(t,18.42+.07*j,18.95+.07*j)); a0=sp*(t-18)+sum(60*float(eio(t,T-.02,T+.34,4)) for T in(19.59,20.47))*(1 if j%2 else -1)
                for q in range(sg):
                    ar=360/sg*(.62 if sg>1 else 1)*g; pa=skia.Path(); pa.addArc(R(cx-R_,cy-R_,2*R_,2*R_),a0+q*360/sg,max(.01,min(359.9,ar))); c.drawPath(pa,stroke([fg,fg,ac,fg,fg][j],w_*(1+.4*n*(j==2)),[1,.6,1,.35,.16][j],cap='butt'))
            h=int(np.searchsorted(HAT[:,0],t))
            for i in range(120):
                ac_=((i-h*3)%120)<3; g=float(eout(t,18.5+i*.002,18.8+i*.002)); 
                with at(c,cx,cy,i*3): rr(c,580,-1.5,(26 if i%10 else 44)*g+(26 if ac_ else 0),3,1,fill(ac if ac_ else fg,.95 if ac_ else .6))
            for i in range(6):
                a=np.radians(i*60+40*(t-18)+120*float(eio(t,19.57,19.98,4))); d=700+26*np.sin(i*2.1); x,y=cx+d*np.cos(a),cy+d*np.sin(a)*.62; g=spring(t-18.7-.05*i,2.4,.5) if t>18.7+.05*i else 0
                with at(c,x,y,np.degrees(a)*2,g): [lambda:c.drawRect(R(-30,-30,60,60),fill(ac)),lambda:circ(c,0,0,32,fill(fg)),lambda:c.drawPath(poly([(-36,28),(36,28),(0,-34)]),fill(ac))][i%3]()
        z=float(eio(t,20.84,21.10,4))-float(eio(t,21.28,21.5,4))
        def full(c):
            core(c,t,IV,CL,IK); w=float(eio(t,19.56,19.92,3))
            if w>0:
                c.save(); p=skia.Path(); p.addCircle(cx,cy,1150*w); c.clipPath(p,skia.ClipOp.kIntersect,True); bgc(c,IV); core(c,t,CL,IV,IK); c.restore()
        if z<=.001: full(c)
        else:       # the whole composition becomes one module of a pattern
            K=1-.8*z; rec=skia.PictureRecorder(); q=rec.beginRecording(R(0,0,W,H)); full(q); pic=rec.finishRecordingAsPicture(); bgc(c,IV)
            for i in range(-4,5):
                for j in range(-4,5):
                    x=960+i*1080*K; y=540+j*1080*K
                    if -600*K<x<W+600*K and -600*K<y<H+600*K:
                        c.save(); c.translate(x,y); c.rotate(90*float(eio(t,21.02+.012*(i+j),21.26+.012*(i+j),3))*(1 if (i+j)%2 else -1)); c.scale(K,K); c.clipRect(R(-540,-540,1081,1081),True); c.translate(-960,-540)
                        if (i+j)%2: c.saveLayer(None,skia.Paint(ColorFilter=skia.ColorFilters.Matrix([0,0,0,0,.86-.0, 0,0,0,0,.455, 0,0,0,0,.33, 0,0,0,0,1]) )) if False else None
                        c.drawPicture(pic); c.restore()
class Design(Flat):
    """27.48-28.80  the word as a drawing: outline, anchors, fill, slices"""
    a,b=27.48,28.80
    def draw(s,c,t):
        bgc(c,IV); g,w=glyphs('DESIGN',B,430.); x0=960-w/2; y0=695; d=float(eout(t,27.46,27.86,3)); fl=float(eio(t,27.86,28.06,4)); sp=float(eio(t,28.27,28.47,4))
        for i in range(0,49): c.drawLine(i*40,0,i*40,H,stroke(IK,1,.07*(1-fl))) 
        for i in range(0,28): c.drawLine(0,i*40,W,i*40,stroke(IK,1,.07*(1-fl)))
        circ(c,1500,330,340*(spring(t-27.88,1.9,.6) if t>27.88 else 0),fill(CL)); c.drawRect(R(0,820,W*float(eio(t,27.88,28.16,4)),260),fill(SK)); c.drawPath(poly([(180,820),(180+520*fl,820),(180+260*fl,820-450*fl)]),fill(GD))
        for q in(-2,-1,1,2):
            if sp>0:
                with at(c,x0+q*(1 if q%2 else -1)*120*sp+(t-28.3)*160*(1 if q%2 else -1),y0+q*330*sp): 
                    for p,_,_ in g: c.drawPath(p,stroke(IK,5))
        with at(c,x0,y0):
            for i,(p,x,a) in enumerate(g):
                e=float(eout(t,27.48+.03*i,27.84+.03*i,2)); c.drawPath(p,stroke(IK,5,trim=(0,e)))
                if fl>0: c.save(); c.clipRect(R(-50,60-460*fl,w+100,470*fl)); c.drawPath(p,fill(IK)); c.restore()
                if fl<1:
                    for v in range(p.countPoints()):
                        if v%2: continue
                        q=p.getPoint(v); s_=8*float(eout(t,27.52+.004*v+.03*i,27.66+.004*v+.03*i))*(1-fl); c.drawRect(R(q.fX-s_,q.fY-s_,2*s_,2*s_),fill(BN)); c.drawRect(R(q.fX-s_,q.fY-s_,2*s_,2*s_),stroke(CL,3.5,join='m'))
        if fl<1:
            for (px,py,an) in((760,430,-30),(1120,690,24),(420,620,70)):
                L=150*d*(1-fl); dx,dy=L*np.cos(np.radians(an)),L*np.sin(np.radians(an)); c.drawLine(px-dx,py-dy,px+dx,py+dy,stroke(CL,3)); circ(c,px-dx,py-dy,9*(1-fl),fill(CL)); circ(c,px+dx,py+dy,9*(1-fl),fill(CL))
        cx=path(t,[(27.48,(300,300),0),(27.84,(1190,560),'x'),(28.2,(1560,420),'x'),(28.8,(1640,520),'s')]); cp=poly([(0,0),(0,54),(14,42),(24,64),(35,59),(25,38),(43,37)])
        with at(c,cx[0],cx[1],0,1.15*(1-.25*ev(np.array([27.86]),t,.08))): c.drawPath(cp,fill(IK)); c.drawPath(cp,stroke(BN,4))
class UI(Flat):
    """32.31-35.82  drop 2: caret -> prompt box -> app -> page of code (its last frame IS the first frame of the city)"""
    a,b=32.31,35.82; COL=[CL,OL,GD,SK,hx('E9E4D6'),hx('6B6862'),hx('A39E93')]
    def __init__(s): s.T=ct.tokens(); s.msg='build me a city'
    def codepage(s,c,t,view,rev,glyph=1.):
        """view=(cx,cy,px per world unit)"""
        cx,cy,k=view; c.save(); c.translate(960,540); c.scale(k,k); c.translate(-cx,-cy)
        for x,y,n,kd,w in s.T:
            if abs((y*ct.LH-cy)*k)>620: continue
            r=float(np.clip(rev-(y*1.0+x*.012),0,1)); 
            if r<=0: continue
            r=1-(1-r)**3; X,Y,Wd=x*ct.CW,y*ct.LH,n*ct.CW-.09; rr(c,X,Y-.31,Wd*r,.62,.1,fill(s.COL[kd]))
            if glyph>0 and k>32 and r>.9: text(c,w,X+Wd/2,Y+.15,.5,fill(IK if kd!=5 else BN,glyph*.85*min(1,(k-32)/8 if k>32 else 0) if glyph<1.5 else glyph),MONO,'c')
        c.restore()
    def draw(s,c,t):
        bgc(c,IK); D=[a for a in HAT[:,0] if 32.4<a<34]; o=float(eout(t,32.31,32.62)); ty=float(lin(t,32.50,33.06))*len(s.msg); 
        up=float(eio(t,33.52,33.92,4)); z=float(eio(t,34.40,34.86,4)); 
        bgw=float(eio(t,33.5,33.86,3)); 
        for i in range(14):   # quiet dot field answering the kick
            for j in range(26): r=np.hypot(j-12.5,(i-6.5)*1.2); u=1-abs(r-(t-32.31)*17)/2.2; circ(c,960+(j-12.5)*78,540+(i-6.5)*78,2.2+7*max(0,u)*np.exp(-(t-32.31)*1.3),fill(IV,.10+.5*max(0,u)))
        # window
        if t>33.5:
            ww=1660*up+980*(1-up); wh=880*up+120*(1-up); wy=540+20*(1-up); K=1+z*3.2; c.save(); c.translate(960,540); c.scale(K,K); c.translate(-960-z*250,-540); sh=fill(skia.ColorBLACK,.45); sh.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,30)); crr(c,960,wy+24,ww,wh,28,sh); crr(c,960,wy,ww,wh,28,fill(IV)); x0=960-ww/2; y0=wy-wh/2
            for i,q in enumerate((CL,GD,OL)): circ(c,x0+40+i*34,y0+38,10*up,fill(q))
            c.save(); c.clipRect(R(x0,y0+74,ww,wh-74)); lx=x0+44; 
            a=float(eout(t,33.60,33.9)); rr(c,lx+150-40*(1-a),y0+110,380,74,22,fill(hx('E2DDCF'),a)); text(c,s.msg,lx+178-40*(1-a),y0+157,30,fill(IK,a),B)
            sp=spring(t-33.8,2.4,.5) if t>33.8 else 0; spark(c,lx+40,y0+256,34*sp,fill(CL),rot=(t-33)*150+90*float(eio(t,34.0,34.3)))
            for i,wd in enumerate((430,380,455,300,410,240,390,350,200)):
                e=float(eout(t,33.86+.055*i,34.1+.055*i)); rr(c,lx+100,y0+238+i*50+(22 if i>3 else 0),wd*e,20,10,fill(IK,.16 if i%4 else .8))
            px=x0+620; pw=ww-660; rr(c,px,y0+100,pw,wh-140,18,fill(IK)); c.clipRect(R(px,y0+100,pw,wh-140)); vk=24.; s.codepage(_off(c,px+pw/2-960+22,y0+100+(wh-140)/2-540),t,(17,13+2.2*float(ss(t,34.0,34.5)),vk),(t-33.85)*42,1); c.restore(); c.restore()
        if t<33.95:
            q=1-float(eio(t,33.55,33.9,4)); bw=60+920*o; bh=150-26*o; ps=1-.03*ev(np.array([33.17]),t,.1); yy=540-370*(1-q); a=q
            with at(c,960,yy,0,ps*(1-.45*(1-q))):
                crr(c,0,0,bw,bh,60-22*o if o>.1 else 12,fill(mixc(CL,IV,float(lin(o,.05,.5))),a))
                if o>.55:
                    c.save(); c.translate(-bw/2+48,17); wd=text(c,s.msg,0,0,50,fill(IK,a),B,prog=ty); g,_=glyphs(s.msg,B,50.); i=min(int(ty),len(g)-1); xx=g[i][1] if ty<len(g) else g[-1][1]+g[-1][2]; rr(c,xx+4,-44,9,58,3,fill(CL,a*(1 if ty<len(g) or (t*2.28)%1<.6 else 0))); c.restore()
                    e=spring(t-32.72,2.4,.5) if t>32.72 else 0; pr=ev(np.array([33.17]),t,.12); circ(c,bw/2-62,0,38*e*(1-.2*pr),fill(CL if ty>=len(g) else hx('CFC8B8'),a)); circ(c,bw/2-62,0,38+130*(1-np.exp(-max(0,t-33.17)*7))*(t>33.17),stroke(CL,6,a*max(0,1-(t-33.17)*3)*(t>33.17)))
                    with at(c,bw/2-62,0,0,e): c.drawPath(poly([(-13,2),(0,-13),(13,2)],False),stroke(BN,6,a)); c.drawLine(0,-10,0,15,stroke(BN,6,a))
        if z>.35:      # code floods the frame, scrolls in bursts on the kicks, lands on the city framing
            a=float(lin(z,.35,.8)); sc=path(t,[(34.6,15,0),(35.12,19,'s'),(35.5,31,'x'),(35.82,32,'o')]); kk=path(t,[(34.4,60,0),(34.9,46,'o'),(35.14,46,'l'),(35.66,s.VK,'x'),(35.82,s.VK,'l')]); cx=path(t,[(34.6,14,0),(35.14,13,'l'),(35.66,18.5,'x')]); c.saveLayerAlpha(None,int(255*a)); bgc(c,IK); s.codepage(c,t,(float(cx),float(sc),float(kk)),999,1-.0*a); c.restore()
    VK=1080/36.   # px per unit; 3D camera is matched to this
def _off(c,x,y): c.translate(x,y); return c
class Data(Flat):
    """42.84-46.35  skyline -> chart. The data is real: the measured loudness and hits of this very track"""
    a,b=42.84,46.35
    def __init__(s):
        e=[np.sqrt(np.mean(D['bass'][int(t*HZ):int((t+DUR/48)*HZ)]**2)) for t in np.arange(48)*DUR/48]; m=[np.sqrt(np.mean(D['mid'][int(t*HZ):int((t+DUR/48)*HZ)]**2)) for t in np.arange(48)*DUR/48]; s.v=np.array(e)/max(e); s.m=np.array(m)/max(m)
    def draw(s,c,t):
        n=48; bgc(c,IV); g=np.array([float(spring(t-42.80-.007*i,2.3,.6)) if t>42.80+.007*i else 0 for i in range(n)]); po=float(eio(t,44.08,44.55,4)); ln=float(eio(t,44.98,45.35,4)); cx,cy=960,560; pu=kick(t,.16)
        a=float(1-ein(t,44.0,44.2)); 
        for i in range(5): y=860-i*150; c.drawLine(180,y,180+1560*float(eout(t,42.84+.04*i,43.3+.04*i)),y,stroke(IK,2,.16*a)) 
        v=s.v*g*(1+.06*pu); hi=int(np.clip((t-43.0)/.95*n,0,n-1)); out=float(ein(t,46.0,46.35,3))
        for i in range(n):
            x=200+i*32.5; L=30+560*v[i]; th=(i/n)*360-90+20*(t-44); col=CL if 8<=i<42 else (SK if i<8 else GD); 
            if t<44.5 and i==hi and t>43: col=IK
            X=x*(1-po)+cx*po; Y=860*(1-po)+cy*po; an=(-90+0)*(1-po)+(th if th<270 else th-360)*po; ln2=L*(1-po)+(40+230*v[i])*po; in_=0*(1-po)+(205+30*pu)*po
            if ln<1:
                with at(c,X,Y,an): rr(c,in_+out*900,-11*(1-ln*.8),max(.1,ln2*(1-ln)),22*(1-ln*.8),7,fill(col))
        if po>.5:
            k=float(eout(t,44.3,44.8)); circ(c,cx,cy,185*k,stroke(IK,4,1-ln*.0)); 
            big=int(round(len(KICK)*float(eout(t,44.2,44.85,3)))) if t<45.0 else (int(round(len(SNARE)*float(eout(t,44.98,45.5,3)))) if t<45.66 else int(round(len(HAT)*float(eout(t,45.66,46.1,3))))); lab='KICKS' if t<45.0 else 'ACCENTS' if t<45.66 else 'HI-HATS'; P=(ev(np.array([44.15,45.02,45.67]),t,.1)); 
            with at(c,cx,cy,0,k*(1+.12*P)*(1+out*2)): text(c,str(big),0,38,150,fill(IK,1-out),B,'c'); text(c,lab,0,92,32,fill(CL,1-out),B,'c',track=4)
        if ln>0:
            pts=[]; 
            for i in range(n): th=np.radians((i/n)*360-90+20*(t-44)); r=235+215*s.m[i]*(ln)*(1+.12*pu*np.sin(i*1.7)); r=r*(1+out*3.2); pts.append((cx+r*np.cos(th),cy+r*np.sin(th)))
            p=smooth_path(pts,True); q=skia.Path(p); q.addCircle(cx,cy,235*(1+out*3.2)); q.setFillType(skia.PathFillType.kEvenOdd); c.drawPath(q,fill(CL,.9*ln)); c.drawPath(p,stroke(IK,7*ln,trim=(0,ln)))
            for i in range(0,n,4): circ(c,*pts[i],12*ln*(1-out),fill(IV)); circ(c,*pts[i],12*ln*(1-out),stroke(IK,5))
        tt=float(eout(t,42.95,43.3)); 
        with at(c,180,150+30*(1-tt)): text(c,'this track, measured',0,0,46,fill(IK,tt*(1-out)),B); text(c,'68.4 BPM   1:41',0,52,32,fill(IK,.6*tt*(1-out)),MONO)
        if t>42.95 and t<44.15:
            x=200+hi*32.5; y=860-(30+560*v[hi])-34; s_='%d:%02d'%divmod(int(hi*DUR/n),60); crr(c,x,y,104,50,12,fill(IK)); c.drawPath(poly([(x-12,y+22),(x+12,y+22),(x,y+38)]),fill(IK)); text(c,s_,x,y+11,30,fill(IV),MONO,'c')
