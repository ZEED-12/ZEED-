"""Scenes C: city, glass, island, wordmark, coda"""
from engine import *; from m import *; import code_tokens as ct
SYN=np.array([CLAY,OLIVE,GOLD,SKY,srgb('E9E4D6'),srgb('6B6862'),srgb('A39E93')])
class City:
    """35.82-42.84  the page of code stands up and becomes a city"""
    a,b=35.82,42.84
    def __init__(s):
        s.look=lambda t:dict(exp=1.+.15*float(ss(t,36.3,38)),bloom=.05*float(ss(t,36.5,38)),vig=.2,con=.08+.1*float(ss(t,36,38))); s.cam=Cam(); s.w=World(); s.sun=Light(.03,kind='SUN'); s.m=mat('bld','matte',.45,grain=.05,coat=.1); s.gm=mat('gnd','matte',.22,grain=0); s.em=mat('win','matte',.5,grain=0); r=np.random.default_rng(12)
        T=ct.tokens(); x=np.array([q[0]+q[2]/2 for q in T])*ct.CW-.045; y=-np.array([q[1] for q in T])*ct.LH; w=np.array([q[2] for q in T])*ct.CW-.09; k=np.array([q[3] for q in T]); X=[x];Y=[y];Wd=[w];K=[k];G=[np.zeros(len(x))]
        for dx,dy in((-42,0),(42,0),(0,64),(42,64),(-42,64),(84,0),(84,64),(-42,-64),(0,-64),(42,-64)): X.append(x+dx+(3 if dy else 0));Y.append(y+dy);Wd.append(w);K.append(r.permutation(k));G.append(np.ones(len(x)))
        s.X=np.concatenate(X);s.Y=np.concatenate(Y);s.W=np.concatenate(Wd);s.K=np.concatenate(K);s.G=np.concatenate(G); keep=np.hypot((s.X-18)*.8,s.Y+32)<88; s.X,s.Y,s.W,s.K,s.G=[a[keep] for a in(s.X,s.Y,s.W,s.K,s.G)]; n=s.n=len(s.X); s.r=r.random((n,3)); s.d=np.hypot(s.X-18.5,s.Y+32)
        s.h=(.35+1.5*s.r[:,0]**2+5.2*np.exp(-(s.d/15)**2)*s.r[:,1]**1.6*(s.W>.6)+1.6*(s.W>1.6)*s.r[:,2]); s.av=np.where((np.abs(s.Y+30.5)<.9)|((np.abs(s.Y+30.5)<3)&(s.X>37)&(s.X<44.5)),0.,1.); s.b=Parts('bld',s.m,n,ch=.02); s.g=Parts('gnd',s.gm,1,ch=.01)
        wi=[]; ST=-30.5; 
        for i in np.argsort(np.abs(s.Y-ST)+.12*np.abs(s.X-22)):
            if s.h[i]<.9 or s.W[i]<.45 or s.av[i]<1: continue
            for sd in(-1,1):
                nx=max(1,int(s.W[i]/.24)); 
                for a in range(nx):
                    for z in range(1,int(s.h[i]/.27)):
                        if r.random()<.5: wi.append((i,(a-(nx-1)/2)*.22,sd,z*.27+.05,r.random()))
            if len(wi)>9000: break
        s.wi=np.array(wi); s.wn=len(wi); s.win=Parts('win',s.em,s.wn,plain=True); s.car=Parts('car',s.em,260,plain=True); s.cr=r.random((260,4)); s.ST=ST; print('city',n,s.wn)
    def H(s,t):
        z=np.zeros(s.n)
        for T,a in((35.84,.22),(37.13,.40),(38.01,.38)): z+=a*spring(t-T-s.d*.012-.05*s.r[:,1],1.7,.52)
        z=z*s.av
        return .02+s.h*z*(1+.16*env('bass',t)*np.exp(-s.d/30)*np.clip(z,0,1))
    def f_b(s,t):
        h=s.H(t); g=np.where(s.G>0,ss(t,35.95+s.d*.004,36.5+s.d*.004),1); dk=float(ss(t,36.4,38.2)); return dict(P=np.c_[s.X,s.Y,h/2],S=np.c_[s.W*g+1e-4,.62*g+1e-4,h],C=SYN[s.K]*(1-.35*dk),E=0.)
    def f_w(s,t):
        if t<36.6: return None
        i=s.wi[:,0].astype(int); h=s.H(t)[i]; on=(s.wi[:,3]<h-.08)*np.clip((t-37.0-s.wi[:,4]*1.6)*8,0,1); fl=1+1.6*hat(t,.07)*(s.wi[:,4]>.72); return dict(P=np.c_[s.X[i]+s.wi[:,1],s.Y[i]+s.wi[:,2]*.312,s.wi[:,3]],S=np.array([.11,.02,.15])*on[:,None]+1e-5,C=np.where((s.wi[:,4]>.86)[:,None],srgb('BFD9FF'),srgb('FFC777')),E=2.6*on*fl)
    def f_c(s,t):
        if t<37: return None
        v=(5+9*s.cr[:,0])*np.where(s.cr[:,1]>.5,1,-1); X=(s.cr[:,2]*120+v*(t-36)+4*kick(t,.2)*0)%120-42; Y=-np.floor(s.cr[:,3]*64)-.5+np.where(v>0,-.09,.09); return dict(P=np.c_[X,Y,np.full(260,.07)],S=np.tile([.55,.045,.035],(260,1))*float(ss(t,37.2,38)),C=np.where((v>0)[:,None],srgb('FFE2B0'),srgb('FF6A3A')),E=9.)
    def f_cam(s,t):
        c0=np.array([18.5,-32,0]); 
        if t<39.33:
            k=float(bez(t,35.82,37.35,.72,0,.18,1)); el=90-60*k-8*float(ss(t,37.3,39.3)); D=1080/30*50/36*1920/1080; D=D*(1-k)+31*k-7*float(ss(t,37.2,39.33)); az=-38*k+22*float(ss(t,37,39.33)); c=sph(c0+[2*k,0,1.5*k],D*(1-.02*kick(t,.18,lo=36.5)),az,el); c.update(lens=50-15*k,f=(2.2 if t>36.4 else None)); return c
        st=s.ST+0.; x=float(path(t,[(39.33,-2,0),(40.0,12,'o'),(40.62,13.6,'l'),(41.0,22,'o'),(41.5,23.4,'l'),(41.9,30.5,'o'),(42.3,31.6,'l')])); z=float(path(t,[(39.33,3.2,0),(40.0,.85,'o'),(41.4,1.1,'l'),(42.0,1.6,'s'),(42.35,1.7,'l')])); p=np.array([x,st,z]); a=np.array([x+5,st,z-.05+.25*float(ss(t,41.4,42.2))]); c=dict(p=p,a=a,lens=24,f=4,fd=5.5,roll=float(path(t,[(39.33,-.35,0),(40.1,.04,'o'),(41.0,-.05,'s'),(42.3,.05,'s')])))
        if t>42.28: k=float(ein(t,42.28,42.86,3)); q=s.wall(); c['p']=p*(1-k)+(q+[-.02,0,0])*k; c['a']=a*(1-k)+(q+[3,0,0])*k; c['f']=None
        return c
    def wall(s): return np.array([44.0,s.ST,1.7])
    def frame(s,t):
        k=float(ss(t,36.1,38.0)); f=np.ones(3); s.w.set(f*(1-k)+INK*.5*k,f*(1-k)+srgb('E88A5A')*1.05*k,f*(1-k)+srgb('9A6258')*.42*k,f*(1-k)+srgb('1A2C44')*.5*k,1.); s.sun.set((-30,-14,12.),(0,0,0),3.6*k,(1,.66,.42))
        w=s.wall(); W=lambda t:dict(P=np.array([[18,-32,-.15],[w[0]+.3,w[1],1.6]]),S=np.array([[400,400,.3],[.4,3.2*float(ss(t,42.,42.2))+1e-3,3.6]]),C=np.array([INK*.9,IVORY*1.0]),E=np.array([0,.85])*float(ss(t,42.2,42.7)))
        if not hasattr(s,'g2'): s.g.o.hide_render=True; s.g2=Parts('gw',s.gm,2,ch=.004)
        return [(s.b,s.f_b),(s.win,s.f_w),(s.car,s.f_c),(s.g2,W)],s.f_cam
class Glass:
    """56.88-60.38  a glass sphere takes a slice: flat graphics behind, real refraction in front"""
    a,b=56.88,60.38
    def __init__(s):
        y=bpy.context.scene.cycles; y.max_bounces=22; y.transmission_bounces=22; y.glossy_bounces=3; s.look=dict(exp=1.,bloom=.02,vig=.14,con=.10); s.cam=Cam(); s.w=World(); s.L=Light((2,5)); s.L2=Light((5,1.5)); s.gl=mat('glass','glass',.0,color=(1,.99,.985),ior=1.30); s.em=mat('flat','matte',1.,grain=0,spec=0); s.sl=Parts('slab',s.gl,geo=slab_geo(6,1.62),smooth=True); s.bars=Parts('bars',s.em,64,plain=True); s.disc=Parts('disc',s.em,geo=disc_geo([(0,1)]*9,160,.01)); r=np.random.default_rng(2); s.r=r.random((26,4)); V,F=ico(3); n=26; s.dr=Parts('drop',s.gl,geo=(np.tile(V,(n,1)),[np.concatenate([F+i*len(V) for i in range(n)])],np.repeat(np.arange(n),len(V))),smooth=True)
    K=(56.88,58.19,59.06,59.72)
    def f_sl(s,t):
        i=np.arange(6); off=np.zeros((6,3)); rot=np.zeros(6); z=(i-2.5)*(3.24/6); g=float(spring(t-56.95,1.5,.45)); 
        sep=0.
        for T,am in((58.19,1.),(59.06,-1.),(59.72,1.2)): 
            e=float(eout(t,T,T+.13,3)*(1-eio(t,T+.36,T+.80,4))); off[:,0]+=e*am*np.array([-.8,.6,-.35,1.,-1.,.5])*.95; sep+=e*.20; rot+=e*.5*(i%2*2-1)
        off[:,2]=z*sep*1.0; tl=.42*np.sin((t-56.9)*1.1)+.3; Rr=rotx(np.array(tl))@roty(np.array(.5*(t-57)-.6)); P=off@Rr.T+[0,0,.05*np.sin(t*2)]; return dict(P=P*g,S=np.full((6,3),g*(1+.05*kick(t,.16))),R=np.einsum('ij,njk->nik',Rr,rotz(rot)),C=IVORY)
    def f_dr(s,t):
        a=s.r[:,0]*6.28+(t-57)*(.4+.5*s.r[:,1]); d=2.3+1.5*s.r[:,2]+.5*kick(t,.25); return dict(P=np.c_[d*np.cos(a),-1.2+1.8*s.r[:,3],d*np.sin(a)*.72],S=(.07+.17*s.r[:,1]**2)[:,None]*np.ones(3)*float(spring(t-57.1,1.6,.5)),C=IVORY)
    def f_bars(s,t):
        n=64; i=np.arange(n); P=np.tile([0,3.,99.],(n,1)); S=np.full((n,3),1e-3); C=np.tile(CLAY,(n,1)); 
        if t<58.19:
            m=i<34; g=eout(t,56.88+.008*i,57.25+.008*i); P[m]=np.c_[(i[m]-16.5)*.62+((t-56.9)*.35),np.full(34,3.),-8*(1-g[m])*(i[m]%2*2-1)]; S[m]=[.31,.02,16]; C=np.where((i%4==0)[:,None],INK,np.where((i%4==2)[:,None],SKY,CLAY))
        elif t>=59.06:
            q=8; x=i%16; y=i//16; g=eout(t,59.06+.012*((x*3+y*5)%16),59.32+.012*((x*3+y*5)%16)); c_=1.25; 
            x2=(i%11); y2=i//11; m=i<66; P=np.c_[(x2*2+(y2%2)-10.5)*c_,np.full(n,3.),(y2-2.6)*c_]; S=np.c_[c_*g,np.full(n,.02),c_*g]; C=np.array([INK,CLAY,GOLD])[(x2+2*y2)%3]; P[:,0]+=.4*(t-59.06)
        return dict(P=P,S=S,C=C,E=1.)
    def f_disc(s,t):
        i=np.arange(9); n=9; C=np.array([CLAY,IVORY,INK,GOLD])[i%4]; 
        if t<58.19 or t>=59.06: return dict(P=np.tile([0,3,99.],(9,1)),S=np.full((9,3),1e-3),C=C)
        g=np.array([float(spring(t-58.19-.03*(8-j),1.8,.6)) for j in i]); S=(6.4-.72*i)*g; return dict(P=np.c_[np.full(9,.9*(1-i/9.)),3.-.012*i,np.zeros(9)],S=np.c_[S,S,np.ones(9)]*1.+1e-4,R=rotx(np.full(9,np.pi/2)),C=C,E=1.)
    def f_cam(s,t):
        z=float(ein(t,59.95,60.38,3)); c=sph((0,0,0),float(path(t,[(56.88,5.2,0),(57.4,9.4,'o'),(58.17,9.,'l'),(58.5,8.2,'o'),(59.05,7.9,'l'),(59.4,9.2,'o'),(60,8.9,'l')]))*(1-.95*z),float(path(t,[(56.88,-10,0),(58.17,7,'s'),(58.5,-12,'o'),(59.05,-8,'l'),(59.5,9,'o'),(60.1,2,'s')])),float(path(t,[(56.88,6,0),(59,-7,'s'),(60.1,0,'s')]))); c['p']=c['p']*(1-.02*kick(t,.16,lo=57)); c.update(lens=38,f=4,fp=(0,-1.3,0)); return c
    def frame(s,t):
        z=float(ss(t,60.05,60.36)); s.w.flat(np.array([.94,.93,.90])*.98,1.); s.L.set((-4,-4,3),(0,0,0),420,(1,.95,.9)); s.L2.set((3,-3,5),(0,0,0),300); BG=lambda t:dict(P=np.array([[0,3.1,0]]),S=np.array([[60,.1,40]]),C=(IVORY if t<58.19 else srgb('9CC0E4') if t<59.06 else IVORY),E=.98)
        if not hasattr(s,'bg'): s.bg=Parts('bg',s.em,1,plain=True)
        return [(s.sl,s.f_sl),(s.dr,s.f_dr),(s.bars,s.f_bars),(s.disc,s.f_disc),(s.bg,BG)],s.f_cam
def fbm(x,y,seed=0):
    r=np.random.default_rng(seed); v=0
    for o in range(5): f=.09*2**o; a=r.uniform(0,6.28,6); v=v+(np.sin(x*f+a[0]+1.3*np.sin(y*f*.8+a[1]))*np.cos(y*f*1.1+a[2]+np.sin(x*f*.7+a[3])))/1.9**o
    return v
class Island:
    """67.41-74.43  the drawn world becomes a real one: night, a rising island, a slice through it, sunrise"""
    a,b=67.41,74.43
    def __init__(s):
        s.look=lambda t:dict(exp=1.1+.35*float(1-ss(t,70.8,72.2)),bloom=.045,vig=.2,con=.14); s.cam=Cam(); s.w=World(); s.sun=Light(.04,kind='SUN'); s.moon=Light(.06,kind='SUN'); s.m=mat('land','matte',.6,grain=.05); s.wm=mat('sea','matte',.12,grain=0,spec=.6); s.em=mat('lite','matte',.5,grain=0)
        n=66; q=np.arange(n)-n/2+.5; X,Y=[a.ravel() for a in np.meshgrid(q,q)]; d=np.hypot(X,Y); r=np.random.default_rng(9); hh=fbm(X,Y,4)*2.3+9.6*np.exp(-((X+4)**2+(Y-5)**2)/52)+5.4*np.exp(-((X-8)**2+(Y+5)**2)/40)+1.6-(d/14.5)**3*1.7; land=hh>.35; s.X,s.Y,s.d=X,Y,d; s.hh=np.round(np.where(land,hh,0)*3)/3; s.land=land; s.r=r.random((len(X),4)); keep=d<33; 
        L=land&keep; s.lx,s.ly,s.lh,s.ld,s.lr=X[L],Y[L],s.hh[L],d[L],s.r[L]; h=s.lh; C=np.empty((len(h),3)); C[:]=srgb('7F9A55'); C[h<.9]=srgb('E6CF9F'); C[(h>=.9)&(h<1.9)]=srgb('97AE62'); C[h>3.6]=srgb('6E7F4C'); C[h>6.2]=srgb('8C8178'); C[h>8.4]=BONE; s.lc=C*(.88+.24*s.lr[:,:1]); s.ln=len(h); s.lp=Parts('land',s.m,s.ln,ch=.03)
        S=keep; s.sx,s.sy,s.sd=X[S],Y[S],d[S]; s.sea=Parts('sea',s.wm,len(s.sx),ch=.015)
        t=(h>=.9)&(h<6.0)&(s.lr[:,1]<.55)&(fbm(s.lx,s.ly,11)>-.45); s.ti=np.nonzero(t)[0]; s.tn=len(s.ti); s.tr=Parts('tree',s.m,3*s.tn,ch=.02); ho=np.nonzero((h>=.9)&(h<3.4)&~t&(s.lr[:,2]<.17))[0]; s.hi=ho; s.hn=len(ho); s.hs=Parts('house',s.m,2*s.hn,ch=.02); s.hw=Parts('hwin',s.em,4*s.hn,plain=True)
        # strata on the cut face x~0
        cut=np.nonzero(np.abs(s.lx)<1.01)[0]; s.ci=np.repeat(cut,5); s.cj=np.tile(np.arange(5),len(cut)); s.cn=len(s.ci); s.st=Parts('strata',s.em,s.cn,ch=.02)
        s.cl=r.random((16,4)); s.cp=np.repeat(np.arange(16),6); s.cq=r.normal(size=(96,3)); s.cloud=Parts('cloud',s.m,96,ch=.08); s.star=Parts('star',s.em,420,plain=True); v=r.normal(size=(420,3)); v[:,2]=np.abs(v[:,2])*.7+.06; s.sv=v/np.linalg.norm(v,axis=1,keepdims=True); s.sr=r.random(420)
        s.bd=Parts('buddy',mat('bud','matte',.4,grain=.03,coat=.2),6,ch=.05); pk=np.argmax(h); s.pk=np.array([s.lx[pk],s.ly[pk],h[pk]]); print('land',s.ln,'trees',s.tn,'houses',s.hn,'peak',s.pk)
    def rise(s,t,d,r): return spring(t-67.45-d*.030-.10*r,1.35,.55)
    def cut(s,t): return float(spring(t-70.91,1.5,.7)-eio(t,72.95,73.55,4))*4.6 if t>70.91 else 0.
    def shift(s,x,t): return np.sign(x)*s.cut(t)
    def f_l(s,t):
        k=s.rise(t,s.ld,s.lr[:,0]); h=s.lh*k; p=.10*kick(t,.2)*np.exp(-s.ld/12); return dict(P=np.c_[s.lx+s.shift(s.lx,t),s.ly,(h+p-2.6)/2],S=np.c_[np.full(s.ln,.97),np.full(s.ln,.97),h+p+2.6],C=s.lc)
    def f_s(s,t):
        z=.10*np.sin(s.sx*.55+t*1.7)*np.cos(s.sy*.42-t*1.3)+.06*np.sin(s.sd*1.1-t*3); 
        for T in(67.41,70.91): u=s.sd-(t-T)*13; z+=.7*np.exp(-(u/1.6)**2)*np.exp(-(t-T)*1.1)*(t>T)
        g=np.clip(np.abs(s.sx)-s.cut(t),-1,0); z=z+g*3.2; dp=np.clip(s.sd/30,0,1)[:,None]; return dict(P=np.c_[s.sx,s.sy,z-.75],S=np.array([.985,.985,1.3]),C=srgb('3FA7B5')*(1-dp)+srgb('1F5C8C')*dp)
    def f_t(s,t):
        i=s.ti; x=s.lx[i]+s.shift(s.lx[i],t); y=s.ly[i]; z=s.lh[i]*s.rise(t,s.ld[i],s.lr[i,0]); T=np.array([68.71,69.59,70.25])[(s.lr[i,3]*3).astype(int)]; k=spring(t-T-s.ld[i]*.012,2.2,.42)*(t>T); sz=.75+.6*s.lr[i,2]; sw=.03*np.sin(t*2+x); A=dict(P=np.c_[x,y,z+.2*k],S=np.c_[.16*k,.16*k,.5*k]+1e-4,C=srgb('6B4A34')); G=np.array([srgb('55753B'),srgb('6F8F45'),srgb('3F6238'),srgb('C98A3E')])[(s.lr[i,2]*97).astype(int)%4]; B_=dict(P=np.c_[x+sw*.4,y,z+(.42+.28*sz)*k],S=np.c_[.74*k,.74*k,.62*sz*k]+1e-4,C=G); D_=dict(P=np.c_[x+sw,y,z+(.60+.72*sz)*k],S=np.c_[.44*k,.44*k,.46*sz*k]+1e-4,C=G*1.12); return merge(A,B_,D_)
    def f_h(s,t):
        i=s.hi; x=s.lx[i]+s.shift(s.lx[i],t); y=s.ly[i]; z=s.lh[i]; k=spring(t-69.59-s.lr[i,0]*.5,2.2,.45)*(t>69.59); return merge(dict(P=np.c_[x,y,z+.36*k],S=np.c_[.7*k,.7*k,.74*k]+1e-4,C=BONE),dict(P=np.c_[x,y,z+.82*k],S=np.c_[.84*k,.84*k,.22*k]+1e-4,C=np.where((s.lr[i,1]>.5)[:,None],CLAY,FIG)))
    def f_hw(s,t):
        i=np.repeat(s.hi,4); j=np.tile(np.arange(4),s.hn); k=(t>70.05+s.lr[i,0]*.5)*1.; a=j*np.pi/2; return dict(P=np.c_[s.lx[i]+s.shift(s.lx[i],t)+.355*np.cos(a),s.ly[i]+.355*np.sin(a),s.lh[i]+.38],S=np.c_[.02+.22*np.abs(np.sin(a)),.02+.22*np.abs(np.cos(a)),np.full(len(i),.26)]*k[:,None]+1e-5,C=srgb('FFC064'),E=5.*(1-.6*float(ss(t,71.4,73.4))))
    def f_st(s,t):
        c=s.cut(t); 
        if c<.02: return None
        i=s.ci; j=s.cj; h=s.lh[i]+2.5; z0=-2.55; e=np.array([0,.30,.52,.74,.92,1.0]); C=np.array([srgb('FF7A3C'),srgb('8A3B2C'),srgb('B98A5B'),srgb('6B5A4E'),srgb('54703B')])[j]; lo=z0+h*e[j]; hi=z0+h*e[j+1]; sg=np.sign(s.lx[i]); return dict(P=np.c_[s.lx[i]+sg*c-sg*.30,s.ly[i],(lo+hi)/2],S=np.c_[np.full(s.cn,.46),np.full(s.cn,.98),hi-lo-.02],C=C,E=np.where(j==0,2.4+2.5*kick(t,.2),.0)*min(1,c))
    def f_cl(s,t):
        i=s.cp; k=float(ss(t,67.9,69.2)); a=s.cl[i,0]*6.28+t*.05; d=21+9*s.cl[i,1]; return dict(P=np.c_[d*np.cos(a),d*np.sin(a),8.5+4*s.cl[i,2]]+s.cq*[1.1,1.1,.22],S=(np.array([1.5,1.1,.5])*(.45+.6*s.cl[i,3:4]))*k+1e-4,C=BONE)
    def f_star(s,t): return dict(P=s.sv*160,S=(.18+.42*s.sr**4)[:,None]*np.ones(3),C=BONE,E=6*(1-float(ss(t,70.9,72.2)))*(1+1.2*hat(t,.1)*(s.sr>.5)))
    def f_bd(s,t):
        T=np.r_[68.71,JP]; k=float(spring(t-68.71,2.,.5)) if t>68.71 else 0; h=0.
        for q in JP: u=(t-q)/.44; h+=4*u*(1-u)*1.1 if 0<u<1 else 0
        o=s.pk+[s.cut(t)*np.sign(s.pk[0]),0,h]; P=np.array([[0,0,1.25],[-.2,-.42,1.42],[.2,-.42,1.42],[-.24,0,.25],[.24,0,.25],[0,0,.0]])*[1,1,1]; S=np.array([[1.0,.8,1.5],[.12,.08,.3],[.12,.08,.3],[.18,.22,.55],[.18,.22,.55],[.01,.01,.01]]); C=np.array([CLAY,INK*.6,INK*.6,INK,INK,INK]); a=np.array(-.35+.25*np.sin(t*1.4)+np.radians(float(s.az(t)))); Rr=rotz(a); return dict(P=o+(P*k)@Rr.T,S=S*k+1e-4,C=C,R=np.broadcast_to(Rr,(6,3,3)))
    def az(s,t): return path(t,[(67.41,-58,0),(70.88,-20,'l'),(71.45,40,'x'),(73,52,'l'),(74.43,45,'s')])
    def f_cam(s,t):
        D=path(t,[(67.41,52,0),(68.6,41,'o'),(70.88,34,'l'),(71.45,34,'x'),(72.95,31,'l'),(74.43,58,'x')]); el=path(t,[(67.41,46,0),(68.6,24,'o'),(70.88,15,'l'),(71.45,24,'x'),(72.95,20,'l'),(74.43,33,'x')]); c=sph((0,0,float(path(t,[(67.41,0,0),(70.9,4.2,'s'),(71.5,3.0,'s'),(72.9,3.0,'l'),(74.4,1,'s')]))),float(D)*(1-.018*kick(t,.18)),float(s.az(t)),float(el)); c.update(lens=42,f=1.0,fp=(0,-3,2)); return c
    def frame(s,t):
        u=float(ss(t,70.7,72.6)); nz=srgb('16203C'); s.w.set(srgb('1B3550')*(1-u)*1.1+srgb('5C93B0')*u*.8,srgb('4A4F86')*(1-u)*1.3+srgb('FFD9A6')*1.25*u,srgb('2A3766')*(1-u)*1.2+srgb('F3B48E')*u,nz*(1-u)*.6+srgb('5E9CC8')*u*.95,1.); s.moon.set((10,-12,16),(0,0,0),3.6*(1-u),(.66,.78,1)); a=np.radians(-150+0); s.sun.set((-18,-9,3.5+7*u),(0,0,0),4.6*u,(1,.80,.56)); return [(s.lp,s.f_l),(s.sea,s.f_s),(s.tr,s.f_t),(s.hs,s.f_h),(s.hw,s.f_hw),(s.st,s.f_st),(s.cloud,s.f_cl),(s.star,s.f_star),(s.bd,s.f_bd)],s.f_cam
JP=np.array([69.59,70.25,70.90,72.22,73.10,73.75])
class Mark:
    """84.95-88.47  six letters on six hits"""
    a,b=84.95,88.47; HT=np.array([84.95,85.39,85.80,86.25,86.69,87.13])
    def __init__(s):
        s.look=dict(exp=1.03,bloom=.03,vig=.2,con=.14); s.cam=Cam(); s.w=World(); s.k=Light((3,3)); s.f=Light((10,5)); s.m=mat('letter','matte',.28,coat=.5,grain=.03); s.wm=mat('wall','matte',.75,grain=.03); geo,info,w=text_geo('Claude','Newsreader.ttf',3.3,.85,.016,var=dict(opsz=72,wght=700),steps=14); s.L=Parts('L',s.m,geo=geo,smooth=False); s.p=np.array([i['c'] for i in info]); s.p[:,1]-=.9; s.x1=info[-1]['x1']; s.car=Parts('car',s.m,1,ch=.05); s.wall=Parts('wall',s.wm,2); s.ring=Parts('ring',s.wm,geo=disc_geo([(.9,1)]*6+[(0,1)],128,.03)); r=np.random.default_rng(3); s.r=r.random((240,5)); s.ch=Parts('chip',s.m,240,ch=.012); print('mark',w)
    def dr(s,t,T): u=t-T; return (u,float(ein(u,-.16,0.,2)) if u<0 else 1.)
    def f_L(s,t):
        P=[];Rr=[];S=[]
        for i,T in enumerate(s.HT):
            u=t-T+.12; k=float(ein(u,0,.12,2)); b=.16*np.exp(-(max(0,u-.12))*9)*np.sin(max(0,u-.12)*26) if u>.12 else 0; q=s.p[i]; P.append([q[0],-6.5*(1-k)-.42+b*-.6,q[1]+2.2*(1-k)]); Rr.append(rotx(np.array(np.pi/2-1.1*(1-k)))@rotz(np.array((1-k)*(.8 if i%2 else -.8)))); S.append(1. if u>-.02 else 1e-4)
        P=np.array(P); 
        # slice: tops slide on the last two kicks -> whole word leans
        for T in(87.79,88.23): e=float(eout(t,T,T+.06)*(1-eio(t,T+.12,T+.40,4))); P[:,0]+=e*np.where(np.arange(6)%2,.28,-.28); P[:,2]+=e*np.where(np.arange(6)%2,.14,-.14)
        return dict(P=P,S=np.array(S)[:,None]*np.ones(3),R=np.array(Rr),C=BONE)
    def f_car(s,t):
        k=float(spring(t-87.55,2.6,.45)) if t>87.55 else 0; return dict(P=np.array([[s.x1+.42,-.42,.28*k-.9+.62]]),S=np.array([[.30*k,.8*k,2.5*k]])+1e-4,C=INK)
    def f_ring(s,t):
        P=np.zeros((7,3)); S=np.full((7,3),1e-3); C=np.array([IVORY,INK,GOLD,SKY,INK,IVORY,srgb('C75F3E')]); 
        for i,T in enumerate(s.HT):
            u=t-T
            if u>0: r_=.4+4.6*(1-np.exp(-u*3.4)); P[i]=[s.p[i,0],.02-.004*i,s.p[i,1]]; S[i]=[r_*1.,r_*1.,1]; 
        u=t-87.79; 
        if u>0: P[6]=[0,.05,.1]; g=9.5*(1-np.exp(-u*5)); S[6]=[g,g,1]
        return dict(P=P,S=S,R=rotx(np.full(7,np.pi/2)),C=C)
    def f_ch(s,t):
        i=np.arange(240)%6; T=s.HT[i]; u=np.maximum(0,t-T); a=s.r[:,0]*6.28; v=2.5+6*s.r[:,1]; X=s.p[i,0]+np.cos(a)*v*(1-np.exp(-u*3))/2.2; Z=s.p[i,1]+np.sin(a)*v*(1-np.exp(-u*3))/2.2-1.8*u*u; Y=-.4-s.r[:,2]*3*(1-np.exp(-u*3)); sz=(.05+.13*s.r[:,3]**2)*np.clip(1-u/1.3,0,1)*(u>0); return dict(P=np.c_[X,Y,Z],S=sz[:,None]*np.ones(3)+1e-4,R=axisrot(s.r[:,:3]-.5,u*9*s.r[:,4]),C=np.array([INK,IVORY,GOLD,SKY])[(s.r[:,4]*4).astype(int)])
    def f_cam(s,t):
        i=np.searchsorted(s.HT,t); sh=sum(np.exp(-(t-T)*13)*np.sin((t-T)*70)*.05 for T in np.r_[s.HT,87.79,88.23] if t>T); x=float(path(t,[(84.95,s.p[0,0],0),(87.2,.75,'s')])); c=sph((x+sh,0,.15+sh*.6),float(path(t,[(84.95,7.2,0),(87.3,17.6,'s'),(88.47,16.8,'l')]))*(1-.02*kick(t,.15)),float(path(t,[(84.95,-22,0),(87.3,10,'s'),(88.47,5,'l')])),float(path(t,[(84.95,-10,0),(87.3,7,'s'),(88.47,4,'l')]))); c.update(lens=42,f=3.2,fp=(x,-.6,0)); return c
    def frame(s,t):
        s.w.flat(np.array([1,.96,.92]),.45); s.k.set((-6,-8,6.5),(0,0,0),1250,(1,.94,.86)); s.f.set((6,-9,1),(0,0,0),360,(.9,.95,1)); W=lambda t:dict(P=np.array([[0,.2,0],[0,.2,-90]]),S=np.array([[80,.2,50],[1,1,1.]]),C=CLAY); return [(s.L,s.f_L),(s.car,s.f_car),(s.ring,s.f_ring),(s.ch,s.f_ch),(s.wall,W)],s.f_cam
class Coda:
    """88.47-101.36  the beat is gone. the name rests on the page, sinks, and the caret asks you"""
    a,b=88.47,102.
    def __init__(s):
        s.look=dict(exp=1.,bloom=.04,vig=.17); r=np.random.default_rng(3); s.cam=Cam(); s.w=World(); s.key=Light((4,4)); s.top=Light((14,14)); s.cl=mat('paper','matte',.62,grain=.05); s.ink=mat('ink','matte',.6,grain=.06,spec=.18); s.cm=mat('clay','matte',.5,spec=.2,grain=.05); nx,ny=120,84; s.pt=.42; gx,gy=np.meshgrid(np.arange(nx)-nx/2+.5,np.arange(ny)-ny/2+.5); s.G=np.c_[gx.ravel()*s.pt,gy.ravel()*s.pt]; s.ng=len(s.G); s.jit=r.random(s.ng); s.tiles=Parts('tiles',s.cl,s.ng,ch=.012)
        geo,info,w=text_geo('Claude','Newsreader.ttf',2.7,1.,.014,var=dict(opsz=72,wght=700),steps=14); s.n1=Parts('name',s.ink,geo=geo); s.p1=np.array([i['c'] for i in info]); s.p1[:,1]-=.72; s.e1=info[-1]['x1']
        geo,info,w=text_geo('your turn','IBMPlexSansArabic-Bold.ttf',2.2,1.,.03); s.n2=Parts('ask',s.ink,geo=geo); s.p2=np.array([i['c'] for i in info]); s.p2[:,1]-=.55; s.xx=np.array([i['x1'] for i in info]); s.x0=info[0]['x0']; s.TT=94.0+np.array([0,.17,.33,.50,.80,.96,1.13,1.30]); s.car=Parts('caret',s.cm,1,ch=.03)
    def cx(s,t):
        x=s.e1+.42; x=x+(s.x0-.3-x)*float(eio(t,92.75,93.45,4))
        for k,T in enumerate(s.TT): x=x+(s.xx[k]+.30-x)*float(eout(t,T-.02,T+.13,3))
        return x
    def ch(s,t):
        fl=float(ss(t,93.2,97.2)); h=1.05*(1-fl)+.2*fl; 
        for T in(89.23,89.76,90.59,91.30,91.99,92.66): h-=.8*ev(np.array([T]),t,.18,.03)*(1-fl)
        if t>95.7: u=(t-95.7)%(2*BEAT*.5*1.0*2); on=1-float(ss(u,.88,.98))+float(ss(u,1.64,1.74)); h=h*on-.12*(1-on)
        if t>100.05: h=h-.5*float(ss(t,100.05,100.2))
        return h
    def f_c(s,t): h=s.ch(t); return dict(P=np.array([[s.cx(t),0,h/2-.3]]),S=np.array([[.26,1.75,h+.6]]),C=CLAY,E=.05)
    def f_1(s,t): z=np.array([-.62*float(0)+.42-1.6*float(eio(t,91.9+.10*i,92.7+.10*i,3)) for i in range(6)]); return dict(P=s.p1+np.c_[np.zeros((6,2)),z],S=np.ones((6,3)),C=INK*1.3,vis=t<93.6)
    def f_2(s,t): k=np.array([float(spring(t-T,2.1,.6)) if t>T else 0. for T in s.TT]); fl=float(ss(t,93.2,97.2)); return dict(P=s.p2+np.c_[np.zeros((len(k),2)),-.62+k*(.95-.80*fl+.0)],S=np.ones((len(k),3)),C=INK*1.3,vis=t>93.8)
    def f_t(s,t):
        X=s.G; r=np.hypot(X[:,0]-s.cx(t),X[:,1]); z=np.zeros(s.ng); fl=float(ss(t,93.6,97.4)); u=r-(t-88.47)*9; z+=.9*np.exp(-(u/1.5)**2)*np.exp(-(t-88.47)*.9)
        for T in(89.23,89.76,90.59,91.30,91.99,92.66,94.0,94.8):
            d=t-T
            if 0<d<4: u=r-4.2*d; z+=.15*np.exp(-(u/.75)**2)*np.exp(-d*.75)*np.sin(u*3.2+1.5)*min(1,d*8)
        z+=.05*np.sin(X[:,0]*.7+t*.8)*np.sin(X[:,1]*.9-t*.6)+.03*(s.jit-.5); z*=1-fl; g=s.pt-.002-.022*(1-fl); return dict(P=np.c_[X,z-.1],S=np.array([g,g,.2]),C=IVORY,ch=.001+.014*(1-fl))
    def f_cam(s,t):
        k=float(bez(t,91.6,97.4,.5,.0,.2,1)); c=sph((float(path(t,[(88.47,.9,0),(91.5,.4,'s'),(93.5,-1.9,'s'),(97,.25,'s')])),-.05,.3*(1-k)),float(path(t,[(88.47,13.0,0),(92,14.6,'s'),(97.4,21,'s'),(101.3,19.6,'l')])),float(path(t,[(88.47,28,0),(93,10,'s'),(97.4,0,'s')])),30+60*k+6*float(ss(t,88.5,92))*(1-k)); c.update(lens=48,f=2.2 if k<.6 else None); return c
    def frame(s,t):
        lo=1-float(ss(t,93.4,97.4)); a=np.radians(-124); s.w.flat(np.array([1,.97,.92]),.95*(1-lo*.72)); s.top.set((0,0,14),(0,0,0),1500*(1-lo)); s.key.set((9*np.cos(a)*(.5+lo*.6)+2,-9*np.sin(a)*(.5+lo*.3)*-.8+3,12-8.2*lo),(0,0,0),300+1750*lo,(1,.9,.79)); return [(s.tiles,s.f_t),(s.n1,s.f_1),(s.n2,s.f_2),(s.car,s.f_c)],s.f_cam
