"""Musical map -> film/data/music.npz  (run once). All times in seconds on the original file."""
import librosa, numpy as np, scipy.signal as ss, json, sys, os
HZ=240
def build(wav,out):
    y,sr=librosa.load(wav,sr=44100,mono=True); dur=len(y)/sr; n=int(dur*HZ)+1; t=np.arange(n)/HZ
    def env(lo,hi,w=.012):
        x=ss.sosfiltfilt(ss.butter(4,[lo,hi],'bp',fs=sr,output='sos'),y); k=int(w*sr)
        e=np.sqrt(np.convolve(x*x,np.ones(k)/k,'same')); e=np.interp(t,np.arange(len(e))/sr,e); return e/np.percentile(e,99.7)
    def on(lo,hi,th,dist):
        e=env(lo,hi); d=np.maximum(0,e-np.roll(e,int(.03*HZ))); d[:9]=0
        p,q=ss.find_peaks(d,height=th,distance=int(dist*HZ)); return np.c_[t[p]-.012,np.clip(q['peak_heights'],0,1)]
    kick=on(35,110,.28,.2); snare=on(1500,5000,.22,.18); hat=on(7000,14000,.12,.09)
    # melody onsets for the drum-less intro and outro
    C=np.abs(librosa.cqt(y,sr=sr,hop_length=512,fmin=librosa.note_to_hz('C3'),n_bins=48)); L=librosa.amplitude_to_db(C,ref=np.max)
    fl=np.maximum(0,L[:,4:]-L[:,:-4]); fl=np.pad((fl*(L[:,4:]>-45)).sum(0),(4,0)); tt=np.arange(len(fl))*512/sr
    p,_=ss.find_peaks(fl,height=np.percentile(fl,80),distance=int(.35*sr/512)); mel=np.array([a for a in tt[p] if a<17.3 or a>88.6])
    pitch=np.interp(t,tt,ss.medfilt(C.argmax(0).astype(float),9))
    np.savez(out,hz=HZ,kick=kick,snare=snare,hat=hat,mel=mel,pitch=pitch,bass=env(35,110,.05),low=env(110,400,.05),mid=env(400,2000,.05),air=env(6000,14000,.02),dur=dur)
    print('kick',np.round(kick[:,0],2).tolist());print('snare',np.round(snare[:,0],2).tolist());print('hat',len(hat));print('mel',mel.round(2).tolist())
if __name__=='__main__': build(sys.argv[1],sys.argv[2])
