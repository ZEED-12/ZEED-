"""Musical timeline helpers + easing."""
import numpy as np, os
D=np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'data/music.npz'))
HZ=int(D['hz']); KICK=D['kick']; SNARE=D['snare']; HAT=D['hat']; MEL=D['mel']; DUR=float(D['dur'])
BAR=3.5104; BEAT=BAR/4; T0=18.28
def bar(n,b=0): return T0+BAR*n+BEAT*b
def env(name,t): return float(np.interp(t,np.arange(len(D[name]))/HZ,D[name]))
def smooth(name,t,w=.25): return float(np.mean([env(name,t+d) for d in np.linspace(-w,w,9)]))
def ev(arr,t,dec=.22,att=.012,lo=0,hi=1e9):
    """sum-free pulse: value of the latest event, exponential decay"""
    a=arr if arr.ndim==2 else np.c_[arr,np.ones(len(arr))]
    a=a[(a[:,0]>=lo)&(a[:,0]<hi)]; d=t-a[:,0]; k=(d>=0)&(d<dec*7)
    return float((a[k,1]*np.exp(-d[k]/dec)*np.clip(d[k]/att,0,1)).max()) if k.any() else 0.
kick=lambda t,dec=.2,**k: ev(KICK,t,dec,**k)
snare=lambda t,dec=.12,**k: ev(SNARE,t,dec,**k)
hat=lambda t,dec=.06,**k: ev(HAT,t,dec,**k)
def spring(d,f=3.2,z=.32):
    """0->1 step response with overshoot; d = seconds since trigger"""
    d=np.maximum(0,d); w=2*np.pi*f; wd=w*np.sqrt(1-z*z)
    return 1-np.exp(-z*w*d)*(np.cos(wd*d)+z/np.sqrt(1-z*z)*np.sin(wd*d))
clamp=lambda x:np.clip(x,0,1)
def lin(t,a,b): return clamp((np.asarray(t,float)-a)/(b-a))
def ss(t,a,b): x=lin(t,a,b); return x*x*x*(x*(x*6-15)+10)
def eout(t,a,b,p=4): return 1-(1-lin(t,a,b))**p
def ein(t,a,b,p=4): return lin(t,a,b)**p
def eio(t,a,b,p=4): x=lin(t,a,b); return np.where(x<.5,.5*(2*x)**p,1-.5*(2*(1-x))**p)
def bez(t,a,b,x1,y1,x2,y2):
    x=np.atleast_1d(lin(t,a,b)); u=np.linspace(0,1,257)
    X=3*(1-u)**2*u*x1+3*(1-u)*u*u*x2+u**3; Y=3*(1-u)**2*u*y1+3*(1-u)*u*u*y2+u**3
    r=np.interp(x,X,Y); return r if np.ndim(t) else float(r[0])
def path(t,keys):
    """keys: [(time, value(s), ease)] ease shapes the move INTO that key: 's' smooth, 'o' out, 'i' in, 'x' slow-fast-slow, 'l' linear, 'c' cut"""
    if t<=keys[0][0]: return np.array(keys[0][1],float)
    for (a,va,_),(b,vb,e) in zip(keys,keys[1:]):
        if t<b:
            k={'s':lambda:ss(t,a,b),'o':lambda:eout(t,a,b),'i':lambda:ein(t,a,b,3),'x':lambda:eio(t,a,b,5),'l':lambda:lin(t,a,b),'c':lambda:0.}[e]()
            return np.array(va,float)*(1-k)+np.array(vb,float)*k
    return np.array(keys[-1][1],float)
def srgb(h):
    h=h.lstrip('#'); c=np.array([int(h[i:i+2],16) for i in(0,2,4)])/255.
    return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
IVORY=srgb('F0EEE6'); CLAY=srgb('DE7D5A'); INK=srgb('1C1B1A'); SAND=srgb('D9C5A0'); SKY=srgb('5F92C9'); OLIVE=srgb('74894F'); FIG=srgb('C1587C'); BONE=srgb('FAF9F5'); GOLD=srgb('E3A84B')
def rotz(a): a=np.asarray(a,float); c,s,o,i=np.cos(a),np.sin(a),np.zeros_like(a),np.ones_like(a); return np.stack([np.stack([c,-s,o],-1),np.stack([s,c,o],-1),np.stack([o,o,i],-1)],-2)
def rotx(a): a=np.asarray(a,float); c,s,o,i=np.cos(a),np.sin(a),np.zeros_like(a),np.ones_like(a); return np.stack([np.stack([i,o,o],-1),np.stack([o,c,-s],-1),np.stack([o,s,c],-1)],-2)
def roty(a): a=np.asarray(a,float); c,s,o,i=np.cos(a),np.sin(a),np.zeros_like(a),np.ones_like(a); return np.stack([np.stack([c,o,s],-1),np.stack([o,i,o],-1),np.stack([-s,o,c],-1)],-2)
def axisrot(ax,a):
    ax=ax/np.linalg.norm(ax,axis=-1,keepdims=True); a=np.asarray(a,float)[...,None,None]; x,y,z=ax[...,0],ax[...,1],ax[...,2]; o=np.zeros_like(x)
    K=np.stack([np.stack([o,-z,y],-1),np.stack([z,o,-x],-1),np.stack([-y,x,o],-1)],-2); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*(K@K)
def lookrot(d):
    """rotation whose local X points along d"""
    d=d/np.linalg.norm(d,axis=-1,keepdims=True); up=np.where(np.abs(d[...,2:3])>.99,np.array([1.,0,0]),np.array([0,0,1.])); y=np.cross(up,d); y/=np.linalg.norm(y,axis=-1,keepdims=True); return np.stack([d,y,np.cross(d,y)],-1)
