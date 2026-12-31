"""render.py OUT W H FPS SPP  [-t t1,t2..] [-r t0 t1] [-w i n] [-d OPTIX|CUDA|HIP|METAL]"""
import sys,os,time,argparse; ap=argparse.ArgumentParser(); [ap.add_argument(x,type=y) for x,y in(('out',str),('W',int),('H',int),('fps',float),('spp',int))]; ap.add_argument('-t'); ap.add_argument('-r',nargs=2,type=float); ap.add_argument('-w',nargs=2,type=int,default=[0,1]); ap.add_argument('-d',default='CPU'); ap.add_argument('-j',type=int,default=0); ap.add_argument('--png',action='store_true'); ap.add_argument('--nob',action='store_true'); A=ap.parse_args()
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import engine,importlib,numpy as np,bpy,cv2,post
S=[]
for n in('sA','sB','sC','sD'):
    try: M=importlib.import_module(n); S+=[c for c in vars(M).values() if isinstance(c,type) and c.__module__==n and hasattr(c,'a')]
    except ModuleNotFoundError as e:
        if n not in str(e): raise
S=[c for c in S if c.a is not None]; S.sort(key=lambda c:c.a); fr=[round(float(x)*A.fps) for x in A.t.split(',')] if A.t else list(range(int(np.ceil(A.r[0]*A.fps-1e-6)),int(np.ceil(A.r[1]*A.fps-1e-6)))); 
fr=fr[A.w[0]::A.w[1]] if A.t else [f for i,f in enumerate(fr) if (i//6)%A.w[1]==A.w[0]]
engine.FPS=A.fps; cur=None; os.makedirs(A.out,exist_ok=True)
for f in fr:
    fp=f'{A.out}/{f:05d}.png'
    if os.path.exists(fp): continue
    t=f/A.fps; cl=[c for c in S if c.a<=t+1e-6 and t<c.b-1e-6][-1]; a=time.time()
    if getattr(cl,'kind','')=='2d':
        import g2
        if cur is not cl: inst=cl(); cur=cl
        img=g2.finish(g2.raster(inst.draw,t,A.W,A.H,A.fps,inst.subn(t) if hasattr(inst,'subn') else inst.sub),f,inst.grain); cv2.imwrite(fp+'.tmp.png',img,[cv2.IMWRITE_PNG_COMPRESSION,2]); os.replace(fp+'.tmp.png',fp); print(f'{cl.__name__} t={t:.2f} 2d {time.time()-a:.2f}',flush=True); continue
    if cur is not cl: sc=engine.reset((A.W,A.H),A.spp,A.j,A.d); sc.render.fps=int(A.fps); inst=cl(); cur=cl; b0=time.time()-a
    parts,cam=inst.frame(t); [p.update(fn,t,not A.nob) for p,fn in parts]; inst.cam.update(cam,t,f); sc.cycles.seed=f; sc.cycles.samples=(2 if (t<3.4 or t>97.6) else A.spp); sc.frame_set(f); b=time.time(); x=f'/dev/shm/_{os.getpid()}.exr'; sc.render.filepath=x; bpy.ops.render.render(write_still=True); c=time.time()
    lk=inst.look; img=post.grade(post.load(x),f,lk(t) if callable(lk) else lk)
    if hasattr(inst,'overlay'):
        import g2; img=g2.over(img,inst.overlay,t,A.fps)
    cv2.imwrite(fp+'.tmp.png',img,[cv2.IMWRITE_PNG_COMPRESSION,2]); os.replace(fp+'.tmp.png',fp); print(f'{cl.__name__} t={t:.2f} upd {b-a:.2f} ren {c-b:.2f} post {time.time()-c:.2f}',flush=True)
