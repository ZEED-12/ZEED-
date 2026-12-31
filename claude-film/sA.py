"""Scenes A: page, thinking, machine, type"""
from engine import *; from m import *
FONT='IBMPlexSansArabic-Bold.ttf'
class Page:
    """0.00-18.28  a caret on a blank page -> 'show me' -> the page turns to ink -> thinking grows out of the caret (one shot)"""
    a,b=0.,18.28
    def __init__(s):
        s.look=dict(exp=1.,bloom=.05,vig=.18); r=np.random.default_rng(3)
        s.cam=Cam(); s.w=World(); s.key=Light((4,4)); s.top=Light((14,14)); s.rim=Light((2,8)); s.cl=mat('paper','matte',.62,grain=.05); s.ink=mat('ink','matte',.34,grain=.08,coat=.25); s.cm=mat('clay','matte',.42,coat=.2,grain=.06)
        nx,ny=86,60; s.pt=.42; gx,gy=np.meshgrid(np.arange(nx)-nx/2+.5,np.arange(ny)-ny/2+.5); s.G=np.c_[gx.ravel()*s.pt,gy.ravel()*s.pt]; s.ng=len(s.G); s.jit=r.random(s.ng)
        s.tiles=Parts('tiles',s.cl,s.ng,ch=.012)
        geo,info,w=text_geo('show me',FONT,2.6,1.,.03); s.letters=Parts('type',s.ink,geo=geo); s.lp=np.array([i['c'] for i in info]); s.x1=np.array([i['x1'] for i in info]); s.x0=info[0]['x0']; s.LT=np.array([4.27,4.88,5.60,6.05,6.92,7.28]); s.lp[:,1]-=.62
        s.caret=Parts('caret',s.cm,1,ch=.03)
        # --- thinking: a search tree on a lattice
        s.tm=mat('thought','matte',.4,grain=.0,coat=.2); s.NT=np.array([11.69,12.14,12.60,13.05,13.56,14.01,14.40,14.80,15.24,15.59,16.16,16.45,16.78]); X0=s.x1[-1]+.32; s.X0=X0
        fr=[(np.array([X0,0,1.2]),np.array([0,0,1.]),-1,True)]; seg=[]; dirs=np.array([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]],float); occ=set()
        for lv in range(len(s.NT)):
            nf=[]
            for p,d,par,best in fr:
                ch=[np.array([0,0,1.])]+[dirs[i]+np.array([0,0,r.choice([0,.0,.6])]) for i in r.permutation(4)[:(3 if best or lv<3 else r.choice([0,1,2],p=[.42,.38,.2]))]]
                if not best and r.random()<.35: ch=ch[1:]
                keep=r.integers(len(ch)) if best else -1
                if best and lv%2==0: keep=1+r.integers(len(ch)-1)
                if best and lv%2==1: keep=0
                for i,c in enumerate(ch):
                    L=(1.15 if c[2]==1 and abs(c[0])+abs(c[1])==0 else r.uniform(.7,1.7))*(1. if i==keep else r.uniform(.75,1.1)); q=p+c*L; k=tuple(np.round(q/.45).astype(int))
                    if i!=keep and k in occ: continue
                    occ.add(k); seg.append((p,q,lv,i==keep,s.NT[lv]+r.uniform(0,.16)*(i!=keep))); nf.append((q,c,len(seg)-1,i==keep))
            bst=[f for f in nf if f[3]]; oth=[f for f in nf if not f[3]]; r.shuffle(oth) if False else None; idx=r.permutation(len(oth))[:95]; fr=bst+[oth[i] for i in idx]
        s.A=np.array([x[0] for x in seg]); s.B=np.array([x[1] for x in seg]); s.lv=np.array([x[2] for x in seg]); s.best=np.array([x[3] for x in seg]); s.st=np.array([x[4] for x in seg]); s.ns=len(seg); s.Rs=lookrot(s.B-s.A); s.Ln=np.linalg.norm(s.B-s.A,axis=1)
        s.tree=Parts('tree',s.tm,2*s.ns,ch=.012); bp=s.B[s.best]; s.bp=np.r_[[s.A[0]],bp]; s.end=bp[-1]; s.bt=np.r_[11.3,s.NT]; print('tree',s.ns,'end',s.end)
    def caret_x(s,t):
        x=s.x0-.32+0.
        for k,T in enumerate(s.LT): x=x+(s.x1[k]+.32-x)*eout(t,T-.02,T+.14,3)
        return x
    def caret_h(s,t):
        if t<4.27: 
            T=MEL[MEL<4.2]; T=np.r_[T,4.27]; i=np.searchsorted(T,t,'right')-1
            if i<0: return -.1
            on=eout(t,T[i],T[i]+.09); d=T[i+1]-T[i]; off=ss(t,T[i]+d*.62,T[i]+d*.62+.1) if i<len(T)-2 else 0
            return -.1+.3*float(on*(1-off))
        h=.2+.9*ss(t,4.2,6.5)
        for T in (8.54,9.10,9.64,10.01,10.65): h-=.85*ev(np.array([T]),t,.16,.03)
        return h+1.0*spring(t-11.28,1.6,.5)*(t>11.28)
    def f_caret(s,t):
        h=float(s.caret_h(t)); return dict(P=np.array([[s.caret_x(t),0,h/2-.3]]),S=np.array([[.26,1.62,h+.6]]),C=CLAY,E=.05+.9*float(ss(t,11.3,12.2)))
    def f_tiles(s,t):
        X=s.G; c=np.array([s.caret_x(t),0.]); r=np.hypot(*(X-c).T); z=np.zeros(s.ng); live=float(ss(t,3.9,6.5)); 
        for T in np.r_[s.LT,7.77,8.54,9.10,9.64,10.01,10.65]:
            d=t-T
            if 0<d<4: u=r-4.2*d; z+=.16*np.exp(-(u/.75)**2)*np.exp(-d*.75)*np.sin(u*3.2+1.5)*min(1,d*8)
        z+=live*.05*np.sin(X[:,0]*.7+t*.8)*np.sin(X[:,1]*.9-t*.6)+live*.03*(s.jit-.5)
        d=t-11.28; fl=float(1) ; k=ss(d,r*.075+s.jit*.12,r*.075+s.jit*.12+.42) if d>0 else np.zeros(s.ng); z+=np.sin(np.pi*k)*.55
        ax=np.c_[-(X-c)[:,1],(X-c)[:,0],np.zeros(s.ng)]+1e-6; R=axisrot(ax,k*np.pi) if d>0 and k.min()<1 else None
        C=IVORY*(1-(k>.5)[:,None])+INK*1.1*(k>.5)[:,None]; g=.4*float(ss(t,3.6,6)); gap=s.pt-.002-.022*float(ss(t,3.8,5.5))
        o=dict(P=np.c_[X,z-.1],S=np.array([gap,gap,.2]),C=C,ch=.001+.014*float(ss(t,3.8,5.5)))
        if R is not None: o['R']=R
        return o
    def f_letters(s,t):
        k=np.array([spring(t-T,2.3,.55) if t>T else 0. for T in s.LT]); dn=1-np.array([ein(t,11.05+.03*i,11.32+.03*i,2) for i in range(len(k))]); z=(-.62+1.05*k)*dn-1.3*(1-dn); return dict(P=s.lp+np.c_[np.zeros((len(k),2)),z],S=np.ones((len(k),3)),C=INK*1.3,vis=t>4.2 and t<12.4)
    def f_tree(s,t):
        if t<11.6: return None
        g=eout(t,s.st,s.st+.34,3); g=np.maximum(g,1e-4); th=np.where(s.best,.085,.034)*(1-.035*s.lv*(~s.best)); P=s.A+(s.B-s.A)*g[:,None]/2; S=np.c_[s.Ln*g+th,th,th]*(t>s.st)[:,None]+1e-5
        fade=np.where(s.best,1,1-.55*ss(t,s.st+.5,s.st+1.6)); note=ev(MEL,t,.35); run=np.exp(-((s.lv-((t-11.7)*5.5)%15)/1.1)**2); E=np.where(s.best,1.1+2.2*run+1.2*note,.0+.7*np.exp(-(t-s.st).clip(0)/.18)*(t>s.st)); C=np.where(s.best[:,None],CLAY,(IVORY*.62)*fade[:,None])
        nn=spring(t-s.st-.22,3.4,.4); ns=np.where(s.best,.27,.105)*nn.clip(1e-4)*(t>s.st+.2)+1e-5; P2=s.A+(s.B-s.A)*g[:,None]; C2=np.where(s.best[:,None],CLAY,np.where((np.arange(s.ns)%5==0)[:,None],SKY,IVORY*.8)*fade[:,None]); R=s.Rs
        if t>13.2:   # keep the sight line to the chosen path open
            c=s.f_cam(t); o=c['p']; v=c['a']-o; L=np.linalg.norm(v); v=v/L; w=(P-o)@v; dd=np.linalg.norm(P-o-w[:,None]*v,axis=1); lim=(.55+.5*w/L)*(1.5 if t>17.3 else 1.); hid=np.clip((dd/lim-.75)*4,0,1); hid=np.where((w>L*.93)|s.best,1,np.where(w<-1.5,1,hid)); hid=np.where((w<1.3)&~s.best&(dd<2.),0,hid); S=S*hid[:,None]+1e-6; ns=ns*hid+1e-6
        return merge(dict(P=P,S=S,C=C,R=R,E=E),dict(P=P2,S=ns[:,None]*np.ones(3),C=C2,R=np.broadcast_to(np.eye(3),(s.ns,3,3)),E=np.where(s.best,E*.9,E*.5)))
    def f_cam(s,t):
        k=float(bez(t,3.4,8.2,.62,.02,.2,1)); az=path(t,[(3.4,0,0),(8.6,-24,'s'),(11.4,-34,'l'),(17.3,34,'s')]); el=90-62*k; dist=float(path(t,[(0,9.6,0),(4.1,8.7,'l'),(7.5,17.0,'s'),(8.6,16.6,'l'),(11.3,7.6,'s')])); el=el-7*float(ss(t,8,11.3)); tg=np.array([float(path(t,[(4.2,s.x0-.32,0),(7.5,-.35,'s'),(8.6,-.1,'s'),(11.3,s.X0-.9,'s')])),-.05,.25*k])
        lens=50.; fd=None; f=2.2 if t>4.6 else None
        if t>11.0:
            u=float(ss(t,11.0,12.6)); q=np.array([np.interp(t-.35,s.bt,s.bp[:,i]) for i in range(3)]); q=np.mean([[np.interp(t-.35+d,s.bt,s.bp[:,i]) for i in range(3)] for d in np.linspace(-.7,.7,15)],0)
            tg=tg*(1-u)+(q+[0,0,.1])*u; dist=dist*(1-u)+u*float(path(t,[(12,7.2,0),(16.4,9.6,'s'),(17.36,8.6,'s')])); el=el*(1-u)+u*float(path(t,[(12,14,0),(16.8,-9,'s')])); f=2.2-.6*u; lens=50-10*u
        for i,T in enumerate((17.39,17.60,17.82,18.04)):
            j=float(eout(t,T-.03,T+.13,4)); D=(5.2,3.2,1.75,.42)[i]; dist=dist*(1-j)+D*j; az=az+j*(26,-40,34,-22)[i]; el=el*(1-j)+j*(8,-14,10,0)[i]; tg=tg*(1-j)+s.end*j
        c=sph(tg,dist,az,el); c.update(lens=lens,f=f); 
        if t>17: c['fp']=s.end; c['f']=2.8
        return c
    def frame(s,t):
        dk=float(ss(t,11.3,12.4)); lo=float(ss(t,3.7,7.6)); tg=np.array(s.f_cam(t)['a']); cp=np.array(s.f_cam(t)['p'])
        s.w.flat(np.array([1,.97,.92])*(1-dk)+np.array([.055,.05,.052])*dk,.95*(1-lo*.72)*(1-dk)+1.*dk)
        s.top.set((0,0,14),(0,0,0),1500*(1-lo)*(1-dk)); a=np.radians(-160+36*lo); s.key.set((9*np.cos(a)*(.5+lo*.6)+2,-9*np.sin(a)*(.5+lo*.3)*-.8+3,12-8.2*lo+tg[2]*dk),(0,0,tg[2]*dk),(300+1750*lo)*(1-dk)+900*dk,(1,.9-.06*dk,.79-.08*dk))
        s.rim.set(tg+[4,6,2.5],tg,620*dk,(.62,.78,1.)); return [(s.tiles,s.f_tiles),(s.letters,s.f_letters),(s.caret,s.f_caret),(s.tree,s.f_tree)],s.f_cam
class Machine:
    """18.28-25.29  drop 1: a precision instrument that moves only when the kick moves it"""
    a,b=21.79,25.29; K=np.array([18.28,19.59,21.79,23.10,23.98])
    def __init__(s):
        s.look=dict(exp=1.05,bloom=.04,vig=.3,con=.2); s.cam=Cam(); s.w=World(); s.L=[Light((1.2,9)),Light((1.2,9)),Light((7,2.4)),Light((3,3))]; s.cm=mat('clay','matte',.36,coat=.35,grain=.05); s.st=mat('steel','metal',.2); s.fl=mat('floor','matte',.09,grain=0,spec=.6)
        s.core=Parts('core',s.cm,1,ch=.05); s.rays=Parts('rays',s.cm,12*7,ch=.018); s.rn=[(2.25,.26,.42,84),(2.9,.2,.3,108),(3.62,.16,.5,132)]; s.ring=[Parts('ring%d'%i,s.st,n,ch=.014) for i,(_,_,_,n) in enumerate(s.rn)]
        s.tick=Parts('tick',s.cm,240,ch=.006); s.floor=Parts('floor',s.fl,1,ch=.01); s.sat=Parts('sat',s.cm,36,ch=.02); r=np.random.default_rng(5); s.sr=r.uniform(1.5,3.4,36); s.sa=r.uniform(0,6.28,36); s.sx=r.normal(size=(36,3)); s.sx[:,1]+=1.4
        # target ray lengths for every kick: deliberate patterns, not noise
        i=np.arange(12); s.rl=np.array([1.0+0*i,1.55+.0*i,np.where(i%2==0,1.72,.62),np.where(i%3==0,1.9,.8),1.25+.55*np.cos(i*np.pi/6*2),1.9+0*i])
    def step(s,t,ret=None):
        """eased step count: wind-up, violent move, soft settle"""
        return sum(float(spring(t-T,2.6,.5)) for T in s.K if t>T)-1*0
    def overlay(s,c,t):
        if t>22.3: return False
        import sB,skia
        if not hasattr(s,'fm'): q=skia.PictureRecorder(); sB.FlatMachine().draw(q.beginRecording(sB.R(0,0,1920,1080)),21.76); s.fm=q.finishRecordingAsPicture()
        k=float(ein(t,21.79,22.24,2)); d=np.array([.90,-.436]); n=np.array([.436,.90])
        for sg in(1,-1):
            o=d*sg*1500*k+n*sg*(18*min(1,(t-21.79)/.06)+240*k); c.save(); c.translate(*[float(v) for v in o]); pts=[np.array([960,540])+d*a+n*b for a,b in((-1600,0),(1600,0),(1600,sg*1600),(-1600,sg*1600))]; p=sB.poly(pts); sh=sB.fill(skia.ColorBLACK,.5); sh.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,26)); c.drawPath(p,sh); c.clipPath(p,skia.ClipOp.kIntersect,True); c.drawPicture(s.fm); c.restore()
        return True
    def f_core(s,t):
        n=s.step(t); p=kick(t,.18); return dict(P=np.zeros((1,3)),S=np.full((1,3),.92+.22*p),C=CLAY,R=(roty(np.array([n*np.pi/2]))@rotx(np.array([n*np.pi/4])))@rotz(np.array([.1*(t-18)])),E=.12+.9*p)
    def f_rays(s,t):
        i=np.repeat(np.arange(12),7); j=np.tile(np.arange(7),12); L=s.rl[0].copy()*0+.25
        for q,T in enumerate(s.K):
            d=t-T-.018*((np.arange(12)*5)%12); L=L+(s.rl[q]-L)*spring(d,2.8,.42)
        L=L*(1+.10*env('bass',t)); out=float(ein(t,24.72,25.29,3)); L=L*(1+3.2*out); a=i*np.pi/6+s.step(t)*np.pi/12+.05*(t-18); sl=np.where(s.K[None]<=t,1,0).sum(); u=(j+.5)/7; rad=.62+L[i]*u*1.18; ln=L[i]*1.18/7*.86; wd=.24*(1-u*.45)
        sn=snare(t,.16); off=(j%2*2-1)*sn*.16      # the slice: alternate segments shear on the snare
        d=np.c_[np.cos(a),0*a,np.sin(a)]; P=d*rad[:,None]+np.c_[0*a,off,0*a]; R=roty(-a); C=np.where((j%7==6)[:,None],BONE,np.where((j%2==0)[:,None],CLAY,CLAY*.72)); return dict(P=P,S=np.c_[ln,wd*1.25,wd],R=R,C=C,E=.02+.35*kick(t,.15)*(1-u))
    def f_ring(s,q):
        rad,wd,dp,n=s.rn[q]; a=np.arange(n)*2*np.pi/n; ax=[np.array([1.,0,.2]),np.array([.3,0,1.]),np.array([1.,0,-.7])][q]; am=[np.pi/2,-np.pi/3,np.pi/4][q]; b=[.5,1.1,-.35][q]
        def fn(t):
            n_=sum(float(spring(t-T-.03*q,1.9,.62)) for T in s.K if t>T); th=a+.12*(t-18)*(1 if q%2 else -1)+n_*np.pi/6; d=np.c_[np.cos(th),0*th,np.sin(th)]; R=roty(-th); G=axisrot(ax[None],np.array([b+am*n_+.07*(t-18)]))[0]; br=1+.02*np.sin(th*6)*0
            gap=((np.arange(n)%(n//6))<2); S=np.c_[np.full(n,2*np.pi*rad/n*.0+wd),np.full(n,dp),2*np.pi*rad/n*np.where(gap,.35,1.02)]; S[gap,0]*=1.9
            return dict(P=(d*rad)@G.T,S=S,R=G@R,C=np.where(gap[:,None],GOLD*.9,np.array([.62,.6,.57])))
        return fn
    def f_tick(s,t):
        n=240; i=np.arange(n); a=i*2*np.pi/n; h=int(np.searchsorted(HAT[:,0],t)); act=(np.minimum((i-h*4)%n,(h*4-i)%n)); big=i%20==0; e=np.exp(-act/3.)*hat(t,.14)*5; r=4.35+.0*a; d=np.c_[np.cos(a),0*a,np.sin(a)]; ln=np.where(big,.34,.14)+.22*np.exp(-act/3.); return dict(P=d*(r+ln/2)[:,None],S=np.c_[ln,np.full(n,.03),np.full(n,.028)],R=roty(-a),C=np.where(big[:,None],CLAY,BONE),E=.12+e)
    def f_sat(s,t):
        a=s.sa+(.12*(t-18)+.5*s.step(t))*(2.4/s.sr); ax=s.sx/np.linalg.norm(s.sx,axis=1,keepdims=True); b=np.cross(ax,[0,0,1.]); b/=np.linalg.norm(b,axis=1,keepdims=True); c=np.cross(ax,b); P=(b*np.cos(a)[:,None]+c*np.sin(a)[:,None])*(s.sr*1.0)[:,None]; return dict(P=P,S=(.05+.09*(s.sa%1))[:,None]*np.ones(3),R=axisrot(ax,a*2),C=np.array([BONE,CLAY,SKY,GOLD])[np.arange(36)%4])
    def f_cam(s,t):
        n=float(kick(t,.22,lo=18.2)); 
        if t<21.77: c=sph((0,0,0),path(t,[(18.28,3.2,0),(18.62,11.4,'o'),(19.56,10.9,'l'),(19.8,9.3,'o'),(21.7,8.6,'l')]),path(t,[(18.28,-6,0),(19.56,8,'s'),(19.85,30,'o'),(21.77,38,'l')]),path(t,[(18.28,0,0),(19.58,6,'l'),(19.9,16,'o'),(21.77,18,'l')])); c.update(lens=42,f=2.4,fd=None,roll=.05)
        elif t<23.96: c=sph((-1.7,0,1.7),path(t,[(21.77,5.6,0),(23.08,5.2,'l'),(23.4,4.4,'o'),(23.98,4.2,'l')]),path(t,[(21.77,-52,0),(23.06,-44,'l'),(23.4,-20,'o'),(23.98,-16,'l')]),path(t,[(21.77,-14,0),(23.98,-4,'s')])); c.update(lens=50,f=1.6,fp=(-1.2,-1.2,1.2),roll=-.18)
        else: c=sph((0,0,0),path(t,[(23.98,12.6,0),(24.6,12.1,'l'),(25.29,1.15,'i')]),path(t,[(23.98,-14,0),(24.6,-10,'l'),(25.29,0,'s')]),path(t,[(23.98,-7,0),(25.2,0,'s')])); c.update(lens=30,f=2.8,roll=float(path(t,[(23.98,.1,0),(24.6,.06,'l'),(25.29,-.6,'i')])))
        c['p']=c['p']*(1-.022*n); return c
    def frame(s,t):
        k=kick(t,.3); s.w.set(INK*.35,INK*1.2,np.array([.03,.026,.028]),np.array([.012,.012,.016]),1); s.L[0].set((-6,-4,3),(0,0,0),620+500*k,(1,.93,.85)); s.L[1].set((6.5,-1,2),(0,0,0),700,(.72,.84,1)); s.L[2].set((0,-3,7),(0,0,0),800,(1,.9,.8)); s.L[3].set((0,6,1),(0,0,0),380+700*k,CLAY)
        P=[(s.core,s.f_core),(s.rays,s.f_rays),(s.tick,s.f_tick),(s.sat,s.f_sat),(s.floor,lambda t:dict(P=np.array([[0,0,-5.25]]),S=np.array([[70,70,.2]]),C=INK*.55))]+[(r,s.f_ring(i)) for i,r in enumerate(s.ring)]; return P,s.f_cam
class Type:
    """25.29-32.30  the same ~2k cubes spell every word; rows are sliced on the snare; full stop in the silence"""
    a,b=25.29,32.31; N=2600
    W=[('THINK',25.29,CLAY,IVORY,INK),('DESIGN',27.48,IVORY,INK,CLAY),('CODE',28.80,INK,CLAY,BONE),('BUILD',30.12,SKY,BONE,INK)]
    def __init__(s):
        s.look=dict(exp=1.,bloom=.03,vig=.12,con=.14); s.cam=Cam(); s.w=World(); s.k=Light((3.2,3.2)); s.f=Light((12,8)); s.m=mat('cube','matte',.42,coat=.2,grain=.04); s.wm=mat('wall','matte',.8,grain=.02); s.cu=Parts('cubes',s.m,s.N,ch=.012); s.wall=Parts('wall',s.wm,1); r=np.random.default_rng(8); s.r=r.random((s.N,6)); s.T=[]
        for w,*_ in s.W:
            g=text_mask(w,'IBMPlexSansArabic-Bold.ttf',21,pad=0); y,x=np.nonzero(g); H,Wd=g.shape; px=min(.2,8.6/Wd); o=np.lexsort((y,x)); y=y[o];x=x[o]; n=len(x); L=int(np.ceil(s.N/n)); idx=np.arange(s.N); q=np.floor(idx/s.N*n).astype(int); first=np.r_[True,q[1:]!=q[:-1]]; lay=idx-np.maximum.accumulate(np.where(first,idx,0)); P=np.c_[(x[q]-Wd/2+.5)*px,-lay*px,(y[q]-H/2+.5)*px]; s.T.append((P,np.full(s.N,px*.94),y[q],x[q]/Wd)); print(w,n,L)
        s.disc=Parts('disc',s.wm,geo=disc_geo([(0,1),(.62,1),(.86,1),(.94,1),(0,1),(0,1)],depth=.05)); s.bars=Parts('bars',s.wm,40,ch=.004)
    def st(s,t):
        i=max(0,sum(t>=w[1] for w in s.W)-1); return i
    def f_cu(s,t):
        i=s.st(t); P,S,row,u=s.T[i]; T=s.W[i][1]; C=np.broadcast_to(s.W[i][3],(s.N,3)); R=np.zeros(s.N); dl=.16*u+.06*s.r[:,0]
        if i==0: Q=np.zeros((s.N,3)); Q=(s.r[:,:3]-.5)*[.9,.9,.9]; Sq=np.full(s.N,.06)
        else: Q,Sq,_,_=s.T[i-1]
        k=eio(t,T-.12+dl*.7,T+.24+dl,4)[:,None]; arc=np.sin(np.pi*k)*(s.r[:,1:4]-[.5,.95,.5])*[2.4,2.6,3.0]; p=Q*(1-k)+P*k+arc; sz=Sq*(1-k[:,0])+S*k[:,0]; R=k[:,0]*np.pi*np.where(s.r[:,4]>.5,1,-1)
        # slices: rows shear sideways and snap home on the snare
        for j,Tn in enumerate((26.16,29.65)):
            d=t-Tn
            if 0<=d<.62: e=float(eout(d,0,.07,3)*(1-eio(d,.2,.55,4))); b=row//3; p[:,0]+=e*(((b*7+j*3)%5)-2)*.42; p[:,1]+=-e*((b%2))*.25
        n=t-30.985
        if n>0:   # shatter toward the lens, freeze in the silence, implode to a caret on the downbeat
            sl=.16*(1-np.exp(-n*7))+.055*n; D=(P*[1,1,1]+[0,-.3,0]); D=D/np.linalg.norm(D,axis=1,keepdims=True)*(1.5+13*s.r[:,1:2]**2)+(s.r[:,2:5]-.5)*[7,16,5]+[0,-3.0,0]; z=float(ein(t,31.90,32.30,4)); p=(P+D*sl*2.6)*(1-z)+z*(s.r[:,1:4]-.5)*[.24,.24,1.5]*1.6; R=R+(s.r[:,4]-.5)*22*sl*(1-z); ax=s.r[:,:3]-.5; return dict(P=p,S=(S*(1-z)+.12*z)[:,None]*np.ones(3),R=axisrot(ax,R),C=C*(1-z)+CLAY*z)
        return dict(P=p,S=sz[:,None]*np.ones(3),R=roty(R),C=C)
    def f_wall(s,t):
        i=s.st(t); c=s.W[i][2]; z=float(ss(t,31.0,31.9)); return dict(P=np.array([[0,1.65,0]]),S=np.array([[80,.1,60]]),C=c*(1-z)+INK*z)
    def f_disc(s,t):
        i=s.st(t); T=s.W[i][1]; col=s.W[i][4]; e=lambda d,f=2.2:float(spring(t-T-d,f,.6)) if t>T+d else 1e-3; P=np.zeros((6,3)); S=np.full((6,3),1e-3); P[:,1]=1.55; C=np.tile(col,(6,1)).astype(float); fx=1-float(eout(t,30.99,31.3))
        if i==0: P[1:4]=[[2.9,1.55,.9]]*3; S[1]=1.25*e(0); S[2]=2.1*e(.06); S[3]=3.0*e(.12); C[2]=IVORY; P[0]=[2.9,1.52,.9]; S[0]=.42*e(.2); C[0]=INK
        if i==1: P[0]=[-3.4,1.55,-1.2]; S[0]=2.3*e(0); C[0]=CLAY; P[4]=[3.6,1.52,1.9]; S[4]=.75*e(.1); C[4]=SKY; P[3]=[3.6,1.5,1.9]; S[3]=1.3*e(.16); C[3]=INK
        if i==2: P[1]=[0,1.55,0]; S[1]=3.3*e(0); C[1]=np.array([.05,.047,.046]); P[2]=[0,1.52,0]; S[2]=4.3*e(.08); C[2]=np.array([.075,.07,.068])
        if i==3: P[0]=[3.2,1.55,1.6]; S[0]=1.55*e(0)*fx+1e-3; C[0]=GOLD
        return dict(P=P,S=np.c_[S[:,:2],np.ones(6)],R=rotx(np.full(6,np.pi/2)),C=C)
    def f_bars(s,t):
        i=s.st(t); T=s.W[i][1]; n=40; j=np.arange(n); P=np.full((n,3),[0,1.5,40.]); S=np.full((n,3),.01); C=np.tile(s.W[i][4],(n,1)).astype(float); fx=1-float(eout(t,30.99,31.3)); g=eout(t,T+j*.012,T+.3+j*.012,4)
        if i==0: m=j<14; P[m]=np.c_[np.full(14,-5.4)+g[m]*1.1,np.full(14,1.52),-2.9+j[m]*.2]; S[m]=np.c_[g[m]*2.2*(1-.05*j[m]),np.full(14,.04),np.full(14,.07)]
        if i==1: m=j<30; P[m]=np.c_[(j[m]-14.5)*.36,np.full(30,1.52),np.full(30,-2.75)]; S[m]=np.c_[np.full(30,.05),np.full(30,.04),g[m]*np.where(j[m]%5==0,.6,.28)]
        if i==2: L=[3,5,4,6,2,5,3,4,6,3]; m=j<30; q=j[m]%3; r=j[m]//3; ln=np.array([L[a]*.22*(1+.4*b) for a,b in zip(r,q)]); P[m]=np.c_[np.where(q==0,-5.2,np.where(q==1,-3.4,3.6))+g[m]*ln/2,np.full(30,1.46),2.7-r*.58]; S[m]=np.c_[ln*g[m],np.full(30,.04),np.full(30,.16)]; C[m]=np.array([SKY,GOLD,OLIVE])[(q+r)%3]*.55
        if i==3: P[:]=np.c_[-5.6+(j%8)*.5,np.full(n,1.5),-2.7+(j//8)*.5]; S[:]=np.c_[.46*g,np.full(n,.05),.46*g]*fx+1e-3; C=np.array([INK,CLAY,IVORY])[(j*5+j//8)%3]
        return dict(P=P,S=S,C=C)
    def f_cam(s,t):
        i=s.st(t); n=kick(t,.18,lo=25.2); T=s.W[i][1]; d=t-T; o=lambda a,b,q=.5:a+(b-a)*float(eout(d,0,q,4))
        if i==0: c=sph((0,0,0),o(4,12.6)-.35*d,o(-30,-16,.6)+3*d,o(12,9)); 
        elif i==1: c=sph((0,0,0),o(9,11.6)-.2*d,o(8,17)-3*d,o(-20,-11))
        elif i==2: c=sph((0,0,0),o(13,10.2)-.3*d,o(-2,-24)+4*d,o(30,17))
        else: c=sph((0,0,0),o(8.5,11.2)-.25*min(d,1)+1.2*float(ss(t,31,32)),o(22,12)-9*float(ss(d,.8,2.1)),o(-4,7)-7*float(ss(d,.9,2)))
        z=float(ein(t,31.9,32.3,3)); c=dict(c); c['p']=c['p']*(1-.03*n)*(1-z*.55)+z*np.array([0,-4,0])*.4; c.update(lens=40,f=3.2,fp=(0,-.3,0),roll=(.0,.06,-.08,.03)[i]*(1-z)); return c
    def frame(s,t):
        i=s.st(t); z=float(ss(t,31.0,31.9)); s.w.flat(np.array([1,.98,.95]),.42*(1-.8*z)); a=t*.12; s.k.set((-5.5+i*3.2,-7,6.5),(0,.6,0),1150*(1-.35*z+1.2*float(ss(t,31.9,32.2))),(1,.93,.84)); s.f.set((3,-11,2),(0,0,0),420*(1-.7*z)); return [(s.cu,s.f_cu),(s.wall,s.f_wall),(s.disc,s.f_disc),(s.bars,s.f_bars)],s.f_cam
