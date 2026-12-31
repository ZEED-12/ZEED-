"""Scenes D: particles, liquid, the character's world, twelve styles"""
from g2 import *; import cv2, numba as nb
class Flat2: kind='2d'; sub=12; grain=.012
# ---------------- particles
@nb.njit(parallel=False,fastmath=True,cache=True)
def splat(img,X,Y,Rr,C,h,w):
    for i in range(X.shape[0]):
        r=Rr[i]
        if r<=0: continue
        x=X[i];y=Y[i]
        if x<-r or y<-r or x>w+r or y>h+r: continue
        ri=max(r,.75); g=min(1.,(r/ri)**2)/(1+.55*(ri-.75)**2 if ri>.75 else 1.); x0=max(0,int(x-ri-1));x1=min(w-1,int(x+ri+1));y0=max(0,int(y-ri-1));y1=min(h-1,int(y+ri+1))
        for yy in range(y0,y1+1):
            for xx in range(x0,x1+1):
                d=np.sqrt((xx+.5-x)**2+(yy+.5-y)**2); a=ri+.5-d
                if a>0:
                    a=(1. if a>1 else a)*g; img[yy,xx,0]+=C[i,0]*a; img[yy,xx,1]+=C[i,1]*a; img[yy,xx,2]+=C[i,2]*a
class Particles(Flat2):
    """46.35-53.37  160k grains: burst -> galaxy -> knot -> butterfly -> one drop"""
    a,b=46.35,53.37; sub=4; grain=.01; N=160000
    def __init__(s):
        N=s.N; r=np.random.default_rng(21); s.r=r.random((N,4)).astype(np.float32); s.g=r.normal(size=(N,3)).astype(np.float32); u=s.r[:,0]; 
        # galaxy: log-spiral arms
        q=np.sqrt(u)*4.6+.12; arm=(r.integers(0,3,N))*2*np.pi/3; th=arm+np.log(q+.3)*2.6; s.q=q; s.th=th+s.g[:,0]*.30/(.5+q*.4); s.gz=s.g[:,1]*.10*np.exp(-q*.25)+(q<.7)*s.g[:,2]*.25
        # torus knot tube
        a=u*2*np.pi; p,k=2,5; f=lambda a:np.stack([(2.3+.85*np.cos(k*a))*np.cos(p*a),(2.3+.85*np.cos(k*a))*np.sin(p*a),1.05*np.sin(k*a)],-1); c=f(a); tn=f(a+.001)-c; tn/=np.linalg.norm(tn,axis=1,keepdims=True); n1=np.cross(tn,[0,0,1.]); n1/=np.linalg.norm(n1,axis=1,keepdims=True); n2=np.cross(tn,n1); ph=s.r[:,1]*2*np.pi; rad=.25*np.sqrt(.45+.55*s.r[:,2]); s.knot=c+(n1*np.cos(ph)[:,None]+n2*np.sin(ph)[:,None])*rad[:,None]; s.ku=u
        # butterfly: Fay's curve, filled + veins
        t=s.r[:,1]*12*np.pi; m=np.exp(np.cos(t))-2*np.cos(4*t)-np.sin(t/12)**5; k=np.where(s.r[:,2]<.45,1,np.sqrt(s.r[:,3])); s.bf=np.stack([np.sin(t)*m*k,np.cos(t)*m*k],-1)*1.02; s.bm=m; s.bk=k
        P=np.array([[1.15,.24,.07],[1.0,.72,.42],[.10,.30,.95],[1.1,.48,.07]],np.float32); w=np.where(q<1.0,np.where(s.r[:,2]<.35,1,3),np.where(s.r[:,2]<.72,0,np.where(s.r[:,2]<.96,3,2))); s.C=P[w]; s.C2=P[np.where(np.sin(u*2*np.pi*20)>.3,1,np.where(s.r[:,3]<.7,0,3))]; e=np.abs(s.bf[:,0]); s.C3=P[np.where(k==1,1,np.where(np.hypot(*s.bf.T)>2.4,2,np.where(s.r[:,2]<.8,0,3)))]
    def pos(s,t):
        T=t-46.35; q=s.q; sp=T*1.15/(q*.55+.45); n1=eout(t,46.33,47.5,3); hit=sum(.35*np.exp(-(t-a)/.22) for a in(47.67,48.54,49.2) if t>a); a=s.th+sp+.9*(1-n1); rr_=q*(n1*(1+.0*T))*(1+hit*(.35+.6*s.r[:,3])); G=np.stack([rr_*np.cos(a),rr_*np.sin(a),s.gz*(1+4*hit)+.12*np.sin(q*2-T*2.4)],-1)
        k1=eio(t,49.80+.35*s.r[:,3],50.35+.35*s.r[:,3],4)[:,None]; an=T*.55; c,z=np.cos(an),np.sin(an); K=s.knot*(1+.10*kick(t,.2)); K=K@np.array([[1,0,0],[0,np.cos(.5),-np.sin(.5)],[0,np.sin(.5),np.cos(.5)]]); 
        flow=(s.ku*0); K=K+s.g*.03
        k2=eio(t,51.30+.3*s.r[:,2],51.86+.3*s.r[:,2],4)[:,None]; fl=.95*np.sin((t-51.9)*2*np.pi/BEAT)*float(ss(t,51.8,52.2))-.15; x=s.bf[:,0]; F=np.stack([x*np.cos(fl),s.bf[:,1]-.3+.18*np.sin((t-51.9)*2*np.pi/BEAT+2.2),np.abs(x)*np.sin(fl)],-1)+s.g*.035
        X=G*(1-k1)+K*k1; X=X*(1-k2)+F*k2; mid=(4*k1*(1-k1)+4*k2*(1-k2)); X=X+mid*(np.sin(X[:,[1,2,0]]*1.7+t)*.55+s.g*.25)
        k3=ein(t,52.95+.12*s.r[:,1],53.25+.10*s.r[:,1],3)[:,None]; X=X*(1-k3)+k3*(s.g*.05); return X,k1,k2,k3
    def draw(s,c,t):
        h,w=int(round(H*c.getTotalMatrix().getScaleX())),int(round(W*c.getTotalMatrix().getScaleX())); X,k1,k2,k3=s.pos(t); g=float(eio(t,49.9,50.7,3)); b=float(eio(t,51.3,52.0,3)); el=(1.12-.62*float(ss(t,47.2,49.8)))*(1-g)+.92*g*(1-b)+.10*b; az=(t-46.35)*.16*(1-g)+(g*(t-50.2)*.5)*(1-b)+b*.22*np.sin((t-52)*1.4); ca,sa=np.cos(az),np.sin(az); x=X[:,0]*ca-X[:,1]*sa*(1-b)+b*(X[:,2]*sa); y=(X[:,0]*sa+X[:,1]*ca)*(1-b)+b*(X[:,2]*ca-X[:,0]*sa); z=X[:,2]*(1-b)+b*X[:,1]
        up=y*np.sin(el)+z*np.cos(el); dp=y*np.cos(el)-z*np.sin(el); D=float(path(t,[(46.35,3.2,0),(47.4,11.5,'o'),(49.7,9.8,'s'),(50.6,8.6,'s'),(52,8.6,'s'),(53.0,8.3,'l')])); D-=.45*kick(t,.18); d=np.maximum(.3,D+dp); f=1.55*h; px=w/2+x*f/d; py=h/2-up*f/d; coc=np.abs(1/d-1/D)*f*.055; rr_=(.0062*f/d*(.7+.9*s.r[:,2])+coc).astype(np.float32); C=s.C*(1-k1)+s.C2*k1; C=C*(1-k2)+s.C3*k2
        E=.105*(D/d)**2.2*(1+1.3*kick(t,.15)*(s.r[:,3]))*(1+hat(t,.05)*1.6*(s.r[:,1]>.86)); C=(C*E[:,None]*(1-k3)+k3*np.array([.92,.30,.13])*.5).astype(np.float32); im=np.zeros((h,w,3),np.float32); splat(im,px.astype(np.float32),py.astype(np.float32),rr_,C,h,w)
        gl=cv2.GaussianBlur(cv2.resize(im,(w//4,h//4),interpolation=cv2.INTER_AREA),(0,0),h/90); im=im+cv2.resize(gl,(w,h))*.35; bgk=float(ss(t,53.05,53.35)); base=np.array([.0125,.011,.0105],np.float32); im=1-np.exp(-(im*1.25))+base; r=float(ein(t,53.0,53.36,2)); 
        if r>0: yy,xx=np.ogrid[0:h,0:w]; m=np.clip(.09*h*r-np.hypot(xx-w/2,yy-h/2)+.5,0,1)[...,None]; im=im*(1-m)+m*np.array([.70,.175,.09])
        return (np.clip(im,0,1)[...,::-1]**(1/2.2)*255).astype(np.uint8)
# ---------------- liquid
@nb.njit(parallel=False,fastmath=True,cache=True)
def field(B,h,w,s,ox,oy,k):
    F=np.empty((h,w),np.float32)
    for j in range(h):
        y=(j+.5)*s-oy
        for i in range(w):
            x=(i+.5)*s-ox; a=0.
            for n in range(B.shape[0]):
                r=B[n,2]
                if r>0: d=np.sqrt((x-B[n,0])**2+(y-B[n,1])**2)-r; a+=np.exp(-d/k) if d<k*9 else 0.
            F[j,i]=-k*np.log(a+1e-12)
    return F
class Liquid(Flat2):
    """53.37-56.88  flat liquid: drop, splash, merge, spark; contour bands ride the distance field"""
    a,b=53.37,56.88; sub=8
    def blobs(s,t):
        T=t-53.37; r=np.random.default_rng(4); B=[]; o=float(spring(t-53.37,1.3,.32)); mg=float(eio(t,54.62,55.05,4)); st=float(spring(t-55.55,1.8,.38)) if t>55.55 else 0; fn=float(ein(t,56.45,56.88,3)); k=kick(t,.2)
        B.append((0,0,97+90*o*(1-.35*st)+30*k+1500*fn))
        for i in range(12):
            a=i*np.pi/6+.35*T; d=(330+120*np.sin(i*2.4))*(1-np.exp(-T*4.2))*(1-mg)+(60+20*np.sin(T*5+i))*mg; d=d*(1-st)+st*(335+18*np.sin(T*6+i)); rr_=(34+30*((i*7)%5)/4)*(1-st)+26*st; B.append((d*np.cos(a),d*np.sin(a)*(1-.25*(1-st)),rr_*min(1,T*6+.2)))
            if st>0: B.append((d*.62*np.cos(a),d*.62*np.sin(a),34*st)); B.append((d*.80*np.cos(a),d*.80*np.sin(a),29*st))
        for i in range(16):
            a=r.random()*6.28; v=520+700*r.random(); u=T-.02; x=v*np.cos(a)*(1-np.exp(-u*2.6))/1.25; y=v*np.sin(a)*(1-np.exp(-u*2.6))/1.6; B.append((x*(1-mg),y*(1-mg),(10+16*r.random())*max(0,1-mg*1.1)))
        return np.array(B,np.float32)
    def draw(s,c,t):
        sc=c.getTotalMatrix().getScaleX(); h,w=int(round(H*sc)),int(round(W*sc)); q=2; F=field(s.blobs(t),h//q,w//q,q/sc,960.,540.,np.float32(26.)); F=cv2.resize(F,(w,h),interpolation=cv2.INTER_CUBIC); px=1/sc; col=lambda x:np.array([skia.ColorGetB(x),skia.ColorGetG(x),skia.ColorGetR(x)],np.float32)
        im=np.empty((h,w,3),np.float32); im[:]=col(IV); A=lambda d:np.clip(.5-d/px,0,1)[...,None]; ph=(t-53.37)*70+60*kick(t,.25)
        for i in range(7,0,-1):     # ripples on the page
            e=i*58+(ph%58)-29; al=.16*np.exp(-e/190.); m=A(np.abs(F-e)-2.2); im=im*(1-m*al*3)+m*al*3*col(CL)
        sh=A(cv2.GaussianBlur(np.roll(F,(int(26*sc),int(18*sc)),(0,1)),(0,0),6*sc)*.12); im=im*(1-.16*sh)
        im=im*(1-A(F))+A(F)*col(CL)
        for d,cc in((26,GD),(52,PEACH),(78,FG),(104,IK),(130,SK),(156,IV)): m=A(F+d+7*np.sin(t*5+d)); im=im*(1-m)+m*col(cc)
        G=np.roll(F,(int(16*sc),int(12*sc)),(0,1)); m=A(F+9)*(1-A(G+15)); im=im+(255-im)*m*.45
        return im.clip(0,255).astype(np.uint8)
# ---------------- character world
def tree(c,x,y,h,k,col,tr=IK): 
    c.drawLine(x,y,x,y-h*.5,stroke(tr,h*.055)); 
    if k==0: c.drawOval(R(x-h*.27,y-h,h*.54,h*.68),fill(col)); c.drawLine(x,y-h*.45,x+h*.1,y-h*.62,stroke(tr,h*.03))
    elif k==1: [c.drawPath(poly([(x-h*(.30-.06*i),y-h*(.24+.22*i)),(x+h*(.30-.06*i),y-h*(.24+.22*i)),(x,y-h*(.62+.19*i))]),fill(col)) for i in range(3)]
    else: circ(c,x,y-h*.68,h*.26,fill(col)); circ(c,x+h*.17,y-h*.55,h*.17,fill(col)); circ(c,x-h*.18,y-h*.54,h*.18,fill(col))
JK=np.array([60.38,61.70,62.57,63.89,65.20,66.08,66.74,67.40]); 
def jump(t,ks=JK,d=.52,h=1.):
    a=0.; sq=0.
    for T in ks:
        u=(t-T)/d
        if 0<=u<=1: a=4*u*(1-u)*h
        if 0<=u-1<.25: sq=-.16*(1-(u-1)/.25)
        if -.14<u<0: sq=-.14*(1+u/.14)
    return a,sq
class Hero(Flat2):
    """60.38-67.41  the caret grows legs and runs through a drawn world; it jumps on kicks, the lead melody steers the kite"""
    a,b=60.38,67.41; sub=10
    def __init__(s): s.k=[]; 
    def scene(s,c,t,sub=False):
        T=t-60.38; X=T*620+140*sum(float(eout(t,k,k+.5,2)) for k in JK[:-1]); nt=float(ss(t,63.6,64.5)); du=float(ss(t,65.9,66.9)); sky=mixc(mixc(hx('BFD9EA'),hx('F4C79A'),nt),hx('2E3E63'),du); sky2=mixc(mixc(hx('F3EBDA'),hx('EE9A6B'),nt),hx('B7607A'),du); p=skia.Paint(Shader=skia.GradientShader.MakeLinear([skia.Point(0,0),skia.Point(0,760)],[sky,sky2])); c.drawRect(R(0,0,W,H),p)
        r=np.random.default_rng(2)
        for i in range(60): circ(c,r.random()*W,r.random()*520,1.5+2.5*r.random()*(1+hat(t,.08)),fill(BN,du*.9))
        sy=300+260*float(lin(t,60.38,67.4)); sx=1380-160*float(lin(t,60.38,67.4)); u=kick(t,.25); 
        for j,(R_,a_) in enumerate(((300,.14),(230,.20),(165,1))): circ(c,sx,sy,R_*(1+.05*u*(3-j)),fill(mixc(BN if j<2 else GD,CL,nt*.7),a_))
        for i in range(7):
            x=((i*430+80-X*.05-(i%3)*T*8)%2900)-300; y=120+(i*97)%260; w=150+(i*53)%110
            for dx,dy,q in((0,0,.32),(.33,-.13,.26),(.62,0,.24),(.3,.06,.3)): circ(c,x+dx*w*1.6,y+dy*w,q*w*.62,fill(mixc(mixc(BN,hx('F2B59A'),nt*.7),hx('5B4E7C'),.8*du)))
            rr(c,x-w*.2,y+w*.02,w*1.45,w*.17,w*.08,fill(mixc(mixc(BN,hx('F2B59A'),nt*.7),hx('5B4E7C'),.8*du)))
        def hills(par,base,amp,f,col,seed):
            xs=np.arange(-40,W+81,40.); y=base-amp*(np.sin((xs+X*par)*f+seed)*.6+np.sin((xs+X*par)*f*2.3+seed*2)*.28+np.sin((xs+X*par)*f*.47)*.4); p=smooth_path(np.c_[xs,y]); p.lineTo(W+80,H+40); p.lineTo(-40,H+40); p.close(); c.drawPath(p,fill(col)); return lambda x:np.interp(x,xs,y)
        C=lambda a,b,d:mixc(mixc(hx(a),hx(b),nt),hx(d),du)
        # mountains
        p=skia.Path(); p.moveTo(-100,900)
        for i in range(-1,14): x=i*260-(X*.09)%260; k=int(i+(X*.09)//260); q=np.random.default_rng(k+1099); hh=250+170*q.random(); c.drawPath(poly([(x-190,760),(x,760-hh),(x+230,760)]),fill(C('9DB9C9','C98A78','4B4A72'))); c.drawPath(poly([(x-44,760-hh*.77),(x,760-hh),(x+53,760-hh*.77),(x+22,760-hh*.71),(x-6,760-hh*.79)]),fill(C('FAF6EC','FBD9BE','8F86A8')))
        hills(.16,730,60,.0040,C('A9BE9A','D78E68','5A4F78'),1.); g=hills(.30,790,55,.0052,C('8DA877','B96F55','47406A'),2.2)
        for i in range(-1,16): 
            k=int(i+(X*.30)//150); x=i*150-(X*.30)%150; q=np.random.default_rng(k+1007); 
            if q.random()<.72: tree(c,x,g(x)+8,105+70*q.random(),int(q.integers(3)),C('6F8C57','93503F','332E54'),C('4A4038','5B2F28','221E3A'))
        # village
        for i in range(-1,5):
            x=i*620-(X*.30)%620+200; y=g(x)+6; k=int(i+(X*.30)//620); hh=70+30*(k%3); c.drawRect(R(x-45,y-hh,90,hh),fill(C('F0E2C8','F6C08F','6A4E78'))); c.drawPath(poly([(x-58,y-hh),(x+58,y-hh),(x,y-hh-52)]),fill(C('C1587C','8E3F3A','2B2547'))); [rr(c,x-28+36*j,y-hh+22,20,26,4,fill(mixc(hx('7FA3BF'),GD,min(1,nt+du)))) for j in(0,1)]
        g2=hills(.62,890,34,.0061,C('5F7F48','7E4438','2B274A'),.4)
        for i in range(-1,12):
            k=int(i+(X*.62)//260); x=i*260-(X*.62)%260; q=np.random.default_rng(k+1070); tree(c,x+60*q.random(),g2(x)+16,190+130*q.random(),int(q.integers(3)),C('4C6A3C','5F302B','1E1B38'),C('33291F','3B1D1A','120F24'))
        gy=930; c.drawRect(R(0,gy,W,200),fill(C('D9C5A0','D98C5F','3A3258'))); c.drawRect(R(0,gy,W,12),fill(C('F0E2C8','F2B27F','54497A')))
        for i in range(-1,26): x=i*90-(X%90); k=int(i+X//90); q=np.random.default_rng(k+1000); rr(c,x,gy+38+90*q.random(),24+50*q.random(),7,4,fill(C('B79F74','A8603F','292344')))
        # obstacles: stacked tokens, cleared on every kick
        for k in JK[:-1]:
            Xk=(k-60.38)*620+140*sum(float(eout(k,q,q+.5,2)) for q in JK[:-1])+330; x=760+Xk-X
            if -200<x<W+200:
                for j in range(2): 
                    for m_ in range(2-j): rr(c,x-52+52*m_+26*j,gy-50-50*j,48,48,8,fill([SK,GD,FG][int(k*10+j+m_)%3]))
        a,sq=jump(t); hy=gy-a*235; ph=X/560.; 
        c.drawOval(R(760-95*(1-.5*a),gy+4,190*(1-.5*a),20),fill(skia.ColorBLACK,.20)); 
        # kite: height follows the lead line's pitch
        pit=float(np.mean([np.interp(t+d,np.arange(len(D['pitch']))/HZ,D['pitch']) for d in np.linspace(-.12,.12,9)])); ky=430-(pit-22)*13; kx=440+26*np.sin(T*2.2); hxp,hyp=690-10,hy-185-a*40
        q=skia.Path(); q.moveTo(hxp,hyp); q.quadTo(520,hyp-40,kx,ky); c.drawPath(q,stroke(IK if du<.5 else BN,3)); 
        for j in range(14): v=j/14; x1=kx-24-v*330; y1=ky+30+np.sin(T*9-j*.62)*(10+34*v)+v*46; x2=kx-24-(v+1/14)*330; y2=ky+30+np.sin(T*9-(j+1)*.62)*(10+34*(v+1/14))+(v+1/14)*46; c.drawLine(x1,y1,x2,y2,stroke([FG,GD][j%2],13*(1-v*.6)))
        with at(c,kx,ky,-24+10*np.sin(T*3)): c.drawPath(poly([(0,-64),(46,0),(0,72),(-46,0)]),fill(FG)); c.drawPath(poly([(0,-64),(46,0),(0,0)]),fill(GD)); c.drawPath(poly([(0,72),(-46,0),(0,0)]),fill(SK))
        buddy(c,760,hy,230,ph,air=float(min(1,a*1.6)),squash=sq,blink=1. if (t*.9)%1>.94 else 0.)
        for k in JK[:-1]:
            u=t-(k+.52)
            if 0<u<.4: [circ(c,760+(j-2.5)*46*(1+u*3)-u*620,gy-14-60*u*(1+(j%2)),13*(1-u/.4),fill(C('F0E2C8','F2B27F','54497A'),.9)) for j in range(6)]
        for i in range(5): x=((i*520-X*1.7)%2700)-300; q=skia.Path(); [q.addPath(poly([(x+j*17,1110),(x+j*17+13+18*np.sin(T*6+j),940+(j*37)%70),(x+j*17+15,1110)])) for j in range(9)]; c.drawPath(q,fill(C('3C5330','43201F','141128')))
    def draw(s,c,t):
        iris=float(ein(t,66.98,67.40,3)); op=float(eout(t,60.38,60.74,4)); s.scene(c,t); 
        if op<1: p=skia.Path(); p.addRect(R(0,0,W,H)); p.addCircle(960,540,1150*op); p.setFillType(skia.PathFillType.kEvenOdd); c.drawPath(p,fill(IV))
        if iris>0: p=skia.Path(); p.addRect(R(0,0,W,H)); p.addCircle(760+200*iris,700-160*iris,1250*(1-iris)); p.setFillType(skia.PathFillType.kEvenOdd); c.drawPath(p,fill(hx('2A3350')))
# ---------------- twelve styles
SK_=[74.43,75.73,76.61,77.27,77.93,79.25,80.12,80.77,81.44,82.75,83.63,84.28,84.95]
def _boil(t,fps=12): return int(t*fps)
class Styles(Flat2):
    """74.43-84.95  same runner, same beat, twelve languages; every kick changes the medium"""
    a,b=74.43,84.95; sub=6
    def subn(s,t): return [1,1,12,1,8,1,1,1,14,1,4,2][max(0,int(np.searchsorted(SK_,t+1e-4,'right'))-1)]
    def ph(s,t): return (t-74.43)/BEAT
    def pose(s,t):
        i=max(0,int(np.searchsorted(SK_,t+1e-4,'right'))-1); u=(t-SK_[i])/.46; a=4*u*(1-u) if 0<u<1 else 0; return a,s.ph(t),i
    def flat(s,t,w,h,bgcol=IV,body=CL,dark=IK,ground=SD,sun=GD,white=BN,extra=True,scale=1.):
        """clean plate used as the source for raster looks"""
        q=skia.Surface(w,h); c=q.getCanvas(); c.scale(w/W,h/H); a,ph,_=s.pose(t); c.drawColor(bgcol); X=(t-74.43)*700
        circ(c,1430,330,190,fill(sun)); 
        if extra:
            for i in range(-1,9): x=i*300-(X*.3)%300; k=int(i+(X*.3)//300); hh=240+110*((k*7)%4); c.drawPath(poly([(x-210,860),(x,860-hh),(x+230,860)]),fill(mixc(ground,dark,.38+.12*(k%2))))
            for i in range(-1,8): x=i*330-(X*.7)%330; k=int(i+(X*.7)//330); tree(c,x,870,210+30*(k%3),k%3,mixc(ground,dark,.72),dark)
        c.drawRect(R(0,860,W,300),fill(ground)); 
        for i in range(-1,14): x=i*180-X%180; rr(c,x,920+(i*61)%90,90,12,6,fill(mixc(ground,dark,.3)))
        buddy(c,960,862-a*200,430*scale,ph,air=min(1,a*1.5),body=body,dark=dark,white=white); return q.toarray(colorType=skia.kBGRA_8888_ColorType)[...,:3]
    def draw(s,c,t):
        sc=c.getTotalMatrix().getScaleX(); w,h=int(round(W*sc)),int(round(H*sc)); a,ph,i=s.pose(t); T=t-SK_[i]; f=getattr(s,'s%02d'%i); return f(c,t,T,w,h,sc,a,ph)
    def s00(s,c,t,T,w,h,sc,a,ph):      # pixel art
        t=np.floor(t*12)/12; im=s.flat(t,160,90,hx('7EC4E8'),CL,IK,hx('7DB35A'),hx('FFE08A')); L=np.array([[skia.ColorGetB(x),skia.ColorGetG(x),skia.ColorGetR(x)] for x in(hx('7EC4E8'),CL,IK,hx('7DB35A'),hx('FFE08A'),BN,hx('4F7F45'),hx('37563B'),CL2)],np.int32); d=((im[:,:,None].astype(np.int32)-L)**2).sum(-1).argmin(-1); im=L[d].astype(np.uint8); 
        n=int((t-74.43)*4)+3
        for k in range(3): cv2.rectangle(im,(6+k*9,6),(12+k*9,11),(84,116,219)[::1],-1)
        for k in range(min(n,12)): im[7:10,150-k*5:153-k*5]=(75,168,227)
        im=cv2.resize(im,(w,h),interpolation=cv2.INTER_NEAREST); g=max(1,w//160); im[::g]=(im[::g]*.93).astype(np.uint8); im[:,::g]=(im[:,::g]*.93).astype(np.uint8); return im
    def s01(s,c,t,T,w,h,sc,a,ph):      # paper cut-out, on twos
        tq=np.floor(t*12)/12; a,ph,_=s.pose(tq); r=np.random.default_rng(_boil(t)); c.drawColor(hx('E9DFC8')); X=(tq-74.43)*500
        def sheet(draw,dy=10,bl=9,al=.32):
            sh=skia.Paint(ImageFilter=skia.ImageFilters.DropShadow(5,dy,bl,bl,skia.ColorSetA(skia.ColorBLACK,int(255*al)))); c.saveLayer(None,sh); draw(); c.restore()
        def rag(pts,j=7,seed=0): q=np.random.default_rng(seed); P=np.asarray(pts,float); N=np.concatenate([np.linspace(P[k],P[(k+1)%len(P)],9)[:-1] for k in range(len(P))]); return poly(N+q.normal(size=N.shape)*j*.6)
        sheet(lambda:circ(c,1430,330,230,fill(GD))); sheet(lambda:circ(c,1430,330,150,fill(hx('F3C877'))))
        for L,(col,yy,am,pr) in enumerate(((hx('9FB7C4'),700,170,.2),(hx('7E97A6'),790,120,.4),(OL,880,70,.8),(FOREST,960,40,1.2))):
            if L==3: 
                sheet(lambda:buddy(c,960,900-a*190,430,ph,air=min(1,a*1.5)),14,10,.4)
            xs=np.arange(-80,W+160,70.); q=np.random.default_rng(L); y=yy-am*np.sin((xs+X*pr)*.0047+L*1.7)*.6-am*.25*np.sin((xs+X*pr)*.013); P=np.r_[np.c_[xs,y],[[W+160,H+60],[-80,H+60]]]; pp=poly(P); sheet(lambda:c.drawPath(pp,fill(col)))
        for k in range(5): x=((k*430-X*.35)%2300)-200; sheet(lambda:(rr(c,x,140+60*(k%3),210,56,28,fill(BN)),circ(c,x+80,140+60*(k%3),52,fill(BN)),circ(c,x+140,152+60*(k%3),38,fill(BN))))
        n=np.random.default_rng(1).normal(size=(270,480)); 
    def s02(s,c,t,T,w,h,sc,a,ph):      # blueprint
        c.drawColor(hx('1F4E8C')); wt=hx('EAF2FB'); X=(t-74.43)*300
        for k in range(49): c.drawLine(k*40,0,k*40,H,stroke(wt,1 if k%5 else 2,.16 if k%5 else .3)) 
        for k in range(28): c.drawLine(0,k*40,W,k*40,stroke(wt,1 if k%5 else 2,.16 if k%5 else .3))
        c.drawLine(0,862,W,862,stroke(wt,4)); [c.drawLine(k*36,864,k*36-26,894,stroke(wt,2,.7)) for k in range(56)]; y=862-a*200; buddy(c,960,y,430,ph,air=min(1,a*1.5),line=wt); g=float(eout(t,77.27-.66,77.27-.35)); x0=700; c.drawLine(x0,y-430-172*0,x0,y,stroke(wt,3)); [c.drawLine(x0-18,q,x0+18,q,stroke(wt,3)) for q in(y-600+170,y)]; text(c,'430',x0-28,y-200,40,fill(wt),MONO,'r'); c.drawLine(826,y-690,1094,y-690,stroke(wt,3)); text(c,'267',960,y-710,40,fill(wt),MONO,'c')
        for q in(150,250,350): c.drawCircle(960,y-330,q+80*g,stroke(wt,2,.55,dash=((14,10),t*60)))
        c.drawLine(960,60,960,1000,stroke(wt,2,.5,dash=((30,8,6,8),0))); c.drawRect(R(1420,770,440,250),stroke(wt,3)); text(c,'CARET, RUNNING',1450,835,36,fill(wt),MONO); text(c,'SCALE 1:1',1450,890,30,fill(wt,.8),MONO); text(c,'t = %.2f s'%t,1450,945,30,fill(wt,.8),MONO); 
    def _lum(s,im): return im.astype(np.float32)@np.array([.114,.587,.299],np.float32)/255
    def s03(s,c,t,T,w,h,sc,a,ph):      # two-colour halftone print, misregistered
        im=s.flat(np.floor(t*12)/12,w,h); g=s._lum(im); sat=(im.max(-1).astype(float)-im.min(-1))/255; yy,xx=np.mgrid[0:h,0:w].astype(np.float32); out=np.empty((h,w,3),np.float32); out[:]=(222,238,243)
        def dots(v,an,p,col,ox,oy):
            nonlocal out
            A=np.radians(an); u=((xx+ox)*np.cos(A)+(yy+oy)*np.sin(A))/(p*sc); q=(-(xx+ox)*np.sin(A)+(yy+oy)*np.cos(A))/(p*sc); d=np.hypot(u-np.round(u),q-np.round(q)); m=np.clip((np.sqrt(np.clip(v,0,1))*.74-d)*p*sc+.5,0,1)[...,None]; out*=1-m*(1-np.array(col,np.float32)/255)
        red=(im[...,2]-im[...,0]).clip(0,255)/255.; dots(cv2.GaussianBlur((red*1.5).astype(np.float32),(0,0),2*sc+.1),75,15,(70,80,235),6*sc,-4*sc); dots(1-g*1.06-red*.62,20,13,(120,60,20),-5*sc,3*sc); return out.clip(0,255).astype(np.uint8)
    def s04(s,c,t,T,w,h,sc,a,ph):      # isometric
        c.drawColor(hx('F2B79B')); u=t-77.93; I=lambda x,y,z:(960+(x-y)*86.6,560+(x+y)*50-z*100); sh=(u*1.9)
        def cube(x,y,z,s_,hz,col): 
            a_,b_,c_,d_=I(x,y,z+hz),I(x+s_,y,z+hz),I(x+s_,y+s_,z+hz),I(x,y+s_,z+hz); e_,f_,g_=I(x+s_,y,z),I(x+s_,y+s_,z),I(x,y+s_,z); c.drawPath(poly([a_,b_,c_,d_]),fill(col)); c.drawPath(poly([d_,c_,f_,g_]),fill(mixc(col,IK,.22))); c.drawPath(poly([b_,c_,f_,e_]),fill(mixc(col,IK,.42)))
        off=int(np.floor(sh)); fr=sh-off
        for d in range(-16,17):
            for x in range(-10,11):
                y=d-x
                if abs(y)>10: continue
                k=(x+off)*31+y*17; q=np.random.default_rng((k%997)+5); r=q.random(); X=x-fr; z=.10*np.sin(k+t*3); on=float(spring(u-.03*(abs(x)+abs(y)),2,.6)) if u>.03*(abs(x)+abs(y)) else 0; road=abs(y)<=0; col=hx('EADCC0') if road else (OL if r<.5 else hx('8FA464') if r<.8 else SK); cube(X,y,-1.2-3*(1-on),.98,1.0+(0 if road else .12*r),col)
                if not road and r<.16: hz=.8+3.4*r*4+.5*kick(t,.2); cube(X+.16,y+.16,-.1-3*(1-on),.66,hz*on,[BN,CL,GD][k%3])
                elif not road and r<.26: cube(X+.4,y+.4,-.1,.14,.5*on,hx('5B4636')); cube(X+.2,y+.2,.3,.55,.7*on,FOREST)
            if d==0: x_,y_=I(.4,.5,-.1); buddy(c,x_,y_-a*150,210,ph,air=min(1,a*1.5))
    def s05(s,c,t,T,w,h,sc,a,ph):      # pencil line boil
        tq=np.floor(t*12)/12; b=_boil(t); r=np.random.default_rng(b); a,ph,_=s.pose(tq); c.drawColor(hx('F4F0E6')); 
        jit=lambda q,am=5.: q.setPathEffect(skia.PathEffect.MakeCompose(skia.CornerPathEffect.Make(14),skia.DiscretePathEffect.Make(26,am,b))) or q
        X=(tq-74.43)*420; g=hx('3A3733')
        for k in range(2):
            p=smooth_path([(x,862+9*np.sin(x*.01+k)+k*5) for x in range(-40,W+80,120)]); c.drawPath(p,jit(stroke(g,4,.8)))
        for k in range(8): x=((k*330-X)%2500)-250; [c.drawPath(smooth_path([(x-110+q*6,860),(x-40,640+q*3),(x+8*q,600-60*(k%3)),(x+60,680),(x+130,860)]),jit(stroke(g,3,.55))) for q in range(2)]
        for k in range(26): x=1300+k*11; c.drawLine(x,200+30*np.sin(k),x-90,430-20*np.cos(k*2),jit(stroke(CL,4,.55),3)) if 1300+k*11<1570 else None
        c.drawCircle(1430,320,150,jit(stroke(g,4))); y=862-a*200; H_=430; 
        with at(c,960,y): 
            for k in range(-26,30): x=k*11.; c.drawLine(x,-440 if abs(x)<140 else -300,x-60,-175,stroke(CL,6,.8 if -75<x<135 else 0)) if -72<x<132 else None
        for k in range(2):
            c.save(); c.translate(r.normal()*2.5,r.normal()*2.5); lay=skia.Paint(); buddy(c,960,y,430,ph,air=min(1,a*1.5),line=g); c.restore()
        for k in range(7): q=1-T; c.drawLine(560-k*34+r.normal()*8,560+k*46,700-k*30,560+k*46+r.normal()*6,jit(stroke(g,4,.6),3))
    def s06(s,c,t,T,w,h,sc,a,ph):      # terminal glyphs
        cw,ch=16,27; C,Rw=W//cw,H//ch; im=s.flat(t,C*4,Rw*4,hx('0E0D0C'),CL,hx('0A0A0A'),hx('4A5A34'),hx('E3A84B')); im=cv2.resize(im,(C,Rw),interpolation=cv2.INTER_AREA).astype(np.float32); g=s._lum(im); 
        if not hasattr(s,'atl') or s.atl[0]!=sc:
            q=skia.Surface(int(16*cw*sc)+1,int(ch*sc)+1); k=q.getCanvas(); k.scale(sc,sc); ramp=' .,:;=+*<>#%&$@@'; [text(k,x,j*cw+cw/2,20,24,fill(skia.ColorWHITE),MONO,'c') for j,x in enumerate(ramp) if x!=' ']; s.atl=(sc,q.toarray()[...,0].astype(np.float32)/255)
        at_=s.atl[1]; yy,xx=np.mgrid[0:h,0:w]; gx=np.minimum((xx/(cw*sc)).astype(int),C-1); gy=np.minimum((yy/(ch*sc)).astype(int),Rw-1); L=(np.clip(g*2.1,0,.999)*16).astype(int); L=np.where((L>1)&(L<15),(L+((np.arange(C)[None]*7+np.arange(Rw)[:,None]*13+_boil(t))%3)-1).clip(1,15),L); ax=(L[gy,gx]*cw*sc+(xx-gx*cw*sc)).astype(int).clip(0,at_.shape[1]-1); ay=(yy-gy*ch*sc).astype(int).clip(0,at_.shape[0]-1); v=at_[ay,ax][...,None]; col=im/np.maximum(im.max(-1,keepdims=True),1)*255; return (np.array([12,13,14])+v*col[gy,gx]*.95).clip(0,255).astype(np.uint8)
    def s07(s,c,t,T,w,h,sc,a,ph):      # stained glass / mosaic
        if not hasattr(s,'vor'):
            r=np.random.default_rng(6); P=np.stack(np.meshgrid(np.arange(56),np.arange(33)),-1).reshape(-1,2)+r.uniform(-.42,.42,(56*33,2)); P=P*[W/54.,H/31.]-20; from scipy.spatial import cKDTree; yy,xx=np.mgrid[0:h,0:w]; d,ix=cKDTree(P*sc).query(np.c_[xx.ravel(),yy.ravel()],k=2); s.vor=(P,ix[:,0].reshape(h,w),(d[:,1]-d[:,0]).reshape(h,w)); s.vr=r.random(len(P))
        P,ix,ed=s.vor; im=s.flat(np.floor(t*24)/24,480,270,hx('3F6FA8'),CL,hx('171513'),hx('3F7A5A'),hx('F2B84B')); x=(P[:,0]/4).astype(int).clip(0,479); y=(P[:,1]/4).astype(int).clip(0,269); C=im[y,x].astype(np.float32)*(.78+.42*s.vr[:,None])*(1+.25*np.sin(t*6+s.vr*40))[:,None]; out=C[ix]; yy,xx=np.mgrid[0:h,0:w]; out*=(1.12-.5*np.hypot(xx/w-.6,yy/h-.35))[...,None]; m=np.clip((ed-3.4*sc)/(1.6*sc),0,1)[...,None]; return (out*m+np.array([20,19,18])*(1-m)).clip(0,255).astype(np.uint8)
    def s08(s,c,t,T,w,h,sc,a,ph):      # Swiss kinetic poster
        c.drawColor(hx('D8432B')); u=t-81.44
        with at(c,960,540,-18):
            for k in range(-4,5):
                x=((u*620*(1 if k%2 else -1)+k*300)%1500)-750; y=k*214+70
                for q in(-1,0,1): text(c,'MOTION',x+q*1500*0.93,y,250,fill(BN if k%2 else IK),B,'c')
        circ(c,960,560,(380)*float(spring(u,2,.5)),fill(BN)); buddy(c,960,862-a*200,430,ph,air=min(1,a*1.5)); 
    def s09(s,c,t,T,w,h,sc,a,ph):      # woodcut hatching
        im=s.flat(np.floor(t*12)/12,w,h,hx('F5EFE0'),hx('B0A894'),IK,hx('D9D0BA'),hx('FBF7EC')); g=cv2.GaussianBlur(s._lum(im),(0,0),1.5*sc+.1); yy,xx=np.mgrid[0:h,0:w].astype(np.float32); xx/=sc;yy/=sc; out=np.empty((h,w,3),np.float32); out[:]=(214,234,242); d=np.hypot(xx-1430,yy-330); wv=np.sin((yy+14*np.sin(xx*.012+_boil(t)*.4)+6*np.sin(xx*.05))*2*np.pi/15); ray=np.sin(np.arctan2(yy-330,xx-1430)*90); L=np.where(yy<700,ray*np.clip((d-190)/200,0,1)+(1-np.clip((d-190)/200,0,1)),wv); v=np.clip(((1-g)*1.55-.50-L*.5)*4+.5,0,1)[...,None]; ink=np.array([33,30,40]); out=out*(1-v)+ink*v; m=(im[...,2].astype(int)==0xB0)&(im[...,1]==0xA8); m=cv2.GaussianBlur(m.astype(np.float32),(0,0),sc)[...,None]; return (out*(1-m)+m*(np.array([58,70,196])*(1-.75*np.clip((wv-.35)*5,0,1)[...,None]))).clip(0,255).astype(np.uint8)
    def s10(s,c,t,T,w,h,sc,a,ph):      # low poly
        if not hasattr(s,'tri'):
            from scipy.spatial import Delaunay; r=np.random.default_rng(3); P=np.stack(np.meshgrid(np.linspace(-60,W+60,44),np.linspace(-60,H+60,26)),-1).reshape(-1,2)+r.normal(size=(44*26,2))*13; s.tri=(P,Delaunay(P).simplices,r.random(4000))
        P,F,r=s.tri; Q=P+np.c_[np.sin(t*2+P[:,1]*.01),np.cos(t*1.7+P[:,0]*.01)]*6; im=s.flat(t,480,270,hx('F0C9A4'),CL,hx('2B2622'),hx('8AA08A'),hx('F6E3A8')); C=Q[F].mean(1); x=(C[:,0]/4).astype(int).clip(0,479); y=(C[:,1]/4).astype(int).clip(0,269); col=im[y,x].astype(np.float32); n=np.sin(C[:,0]*.013+t*2)*.12+(r[:len(F)]-.5)*.30; col=(col*(1+n[:,None])).clip(0,255); 
        for q,k in zip(Q[F],col): c.drawPath(poly(q),skia.Paint(Color=skia.Color(int(k[2]),int(k[1]),int(k[0])),AntiAlias=True,Style=skia.Paint.kStrokeAndFill_Style,StrokeWidth=1.2))
        y=862-a*200; buddy(c,960,y,430,ph,air=min(1,a*1.5),body=CL); X=[(827,-0),(1093,0)]; c.save(); 
        with at(c,960,y): pass
        c.restore()
    def s11(s,c,t,T,w,h,sc,a,ph):      # LED wall, then everything collapses to the caret
        n=15; im=s.flat(t,W//n,H//n,hx('0B0A0A'),CL,hx('080808'),hx('39495F'),hx('E3A84B'),extra=False).astype(np.float32); z=float(eio(t,84.55,84.93,4)); m=np.zeros(im.shape[:2]); hh,ww=m.shape; m[int(hh*.36):int(hh*.64),int(ww*.485):int(ww*.515)+1]=1; im=im*(1-z)+m[...,None]*np.array([84,116,219])*1.15*z+8; big=cv2.resize(im,(w,h),interpolation=cv2.INTER_NEAREST); yy,xx=np.mgrid[0:h,0:w].astype(np.float32); d=np.hypot((xx+.5)/(n*sc)%1-.5,(yy+.5)/(n*sc)%1-.5); mm=np.clip((.40-d)*n*sc+.5,0,1)[...,None]; gl=cv2.GaussianBlur(big,(0,0),9*sc); return (big*mm*1.25+gl*.30).clip(0,255).astype(np.uint8)
