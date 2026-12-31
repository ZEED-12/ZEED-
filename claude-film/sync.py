import cv2,numpy as np,sys,m
fs=24; d=sys.argv[1]; P=None; E=[]
for i in range(2433):
    im=cv2.imread(f'../render/{d}/{i:05d}.png')
    if im is None: E.append(0); P=None; continue
    g=cv2.resize(im,(120,68),interpolation=cv2.INTER_AREA).astype(np.float32); E.append(0 if P is None else np.abs(g-P).mean()); P=g
E=np.array(E); t=np.arange(len(E))/fs; K=m.KICK[(m.KICK[:,0]>18)&(m.KICK[:,0]<88.4),0]; b=np.convolve(E,np.ones(25)/25,'same')
on=np.array([E[(t>k-.03)&(t<k+.13)].max()/max(.3,b[int(k*fs)]) for k in K]); r=np.random.default_rng(0).uniform(18.3,88,4000); off=np.array([E[(t>k-.03)&(t<k+.13)].max()/max(.3,b[int(k*fs)]) for k in r if np.abs(K-k).min()>.25])
print('motion peak on kicks %.2fx vs between kicks %.2fx  (n=%d)'%(on.mean(),off.mean(),len(K))); print('weak kicks',[round(float(k),2) for k,v in zip(K,on) if v<.8]); z=np.nonzero(E[5:]<.02)[0]+5; print('frozen frames',len(z), z[:20]); 
