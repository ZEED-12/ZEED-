import bpy, numpy as np, os, math
from mathutils import Matrix, Vector, Quaternion
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
HERE=os.path.dirname(os.path.abspath(__file__)); FPS=30
_c=np.array([[x,y,z] for x in(-1,1) for y in(-1,1) for z in(-1,1)],float)
SG=np.repeat(_c,3,0); MK=np.tile(1-np.eye(3),(8,1))
def _chamfer_faces():
    vid={(tuple(_c[i].astype(int)),a):i*3+a for i in range(8) for a in range(3)}; F4=[];F3=[]
    ctr=lambda ids:(SG*(1-.2*MK))[ids].mean(0)
    def order(ids):
        p=(SG*(1-.2*MK))[ids]; c=p.mean(0); n=c/np.linalg.norm(c); u=p[0]-c; u/=np.linalg.norm(u); v=np.cross(n,u); a=np.arctan2((p-c)@v,(p-c)@u); return [ids[i] for i in np.argsort(a)]
    for a in range(3):
        for s in(-1,1): F4.append(order([vid[k] for k in vid if k[1]==a and k[0][a]==s]))
    for a,b in((0,1),(0,2),(1,2)):
        for s in(-1,1):
            for q in(-1,1): F4.append(order([vid[k] for k in vid if k[1] in(a,b) and k[0][a]==s and k[0][b]==q]))
    for i in range(8): F3.append(order([i*3,i*3+1,i*3+2]))
    return np.array(F4),np.array(F3)
F4,F3=_chamfer_faces()
def reset(res=(1920,1080),spp=8,threads=0,device='CPU'):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; r=sc.render; r.engine='CYCLES'; r.resolution_x,r.resolution_y=res; r.resolution_percentage=100; r.fps=int(FPS)
    if threads: r.threads_mode='FIXED'; r.threads=threads
    c=sc.cycles; c.samples=spp; c.use_adaptive_sampling=False; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.denoising_input_passes='RGB_ALBEDO_NORMAL'
    if device=='CPU':
        try: c.denoising_quality='BALANCED'
        except Exception: pass
    c.max_bounces=5; c.diffuse_bounces=2; c.glossy_bounces=2; c.transmission_bounces=6; c.transparent_max_bounces=4; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=4; c.sample_clamp_direct=20; c.blur_glossy=.5
    c.device='CPU'
    if device!='CPU':
        p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type=device; p.get_devices()
        for d in p.devices: d.use=(d.type==device)
        c.device='GPU'; c.denoiser='OPTIX' if device=='OPTIX' else 'OPENIMAGEDENOISE'
    r.use_persistent_data=True; r.use_motion_blur=True; r.motion_blur_shutter=.5; r.film_transparent=False
    try: c.motion_blur_position='CENTER'
    except Exception: r.motion_blur_position='CENTER'
    im=r.image_settings; im.file_format='OPEN_EXR'; im.color_depth='16'; im.exr_codec='DWAA'; im.color_mode='RGB'; r.use_compositing=False; r.use_sequencer=False
    sc.view_settings.view_transform='Raw'
    return sc
def _nt(m):
    try: m.use_nodes=True
    except Exception: pass
    return m.node_tree
def mat(name,kind='matte',rough=.5,color=None,**k):
    m=bpy.data.materials.new(name); nt=_nt(m); n=nt.nodes; l=nt.links; b=n['Principled BSDF']; b.inputs['Roughness'].default_value=rough
    if color is None:
        a=n.new('ShaderNodeAttribute'); a.attribute_name='col'; src=a.outputs['Color']
        if kind=='matte' and k.get('grain',.1)>0:   # fired-clay speckle
            tc=n.new('ShaderNodeTexCoord'); no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=k.get('gscale',9); no.inputs['Detail'].default_value=3; l.new(tc.outputs['Object'],no.inputs['Vector'])
            mr=n.new('ShaderNodeMapRange'); mr.inputs[1].default_value=.3; mr.inputs[2].default_value=.7; mr.inputs[3].default_value=1-k.get('grain',.1); mr.inputs[4].default_value=1+k.get('grain',.1)*.5; l.new(no.outputs[0],mr.inputs[0])
            vm=n.new('ShaderNodeVectorMath'); vm.operation='SCALE'; l.new(src,vm.inputs[0]); l.new(mr.outputs[0],vm.inputs['Scale']); src=vm.outputs[0]
        l.new(src,b.inputs['Base Color'])
        e=n.new('ShaderNodeAttribute'); e.attribute_name='emi'; l.new(a.outputs['Color'],b.inputs['Emission Color']); l.new(e.outputs['Fac'],b.inputs['Emission Strength'])
    else: b.inputs['Base Color'].default_value=(*color,1)
    if kind=='metal': b.inputs['Metallic'].default_value=1
    if kind=='glass': b.inputs['Transmission Weight'].default_value=1; b.inputs['IOR'].default_value=k.get('ior',1.38)
    if kind=='matte': b.inputs['Specular IOR Level'].default_value=k.get('spec',.45)
    if k.get('coat'): b.inputs['Coat Weight'].default_value=k['coat']; b.inputs['Coat Roughness'].default_value=.08
    m.cycles.emission_sampling='NONE' if k.get('noled',True) else 'AUTO'
    return m
class Parts:
    """Many rigid parts baked in ONE mesh; positions, colours and true motion vectors rewritten every frame from state(t)."""
    def __init__(s,name,material,n=None,geo=None,ch=.02,smooth=False,plain=False):
        s.box=geo is None; s.ch=ch; s.plain=plain
        if s.box and plain:
            s.n=n; o=8*np.arange(n)[:,None,None]; loops=(np.array([[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])[None]+o).ravel(); tot=np.full(6*n,4); s.nv=8*n; s.pid=np.repeat(np.arange(n),8)
        elif s.box:
            s.n=n; o=24*np.arange(n)[:,None,None]; q=(F4[None]+o).reshape(-1,4); tr=(F3[None]+o).reshape(-1,3); loops=np.r_[q.ravel(),tr.ravel()]; tot=np.r_[np.full(len(q),4),np.full(len(tr),3)]; s.nv=24*n; s.pid=np.repeat(np.arange(n),24)
        else:
            s.V0,F,s.pid=geo; s.n=int(s.pid.max())+1; s.nv=len(s.V0)
            loops=np.concatenate([np.ravel(f) for f in F]); tot=np.concatenate([np.full(len(f),f.shape[1]) for f in F])
        me=s.me=bpy.data.meshes.new(name); me.vertices.add(s.nv); me.loops.add(len(loops)); me.polygons.add(len(tot)); me.loops.foreach_set('vertex_index',loops.astype(np.int32)); me.polygons.foreach_set('loop_start',np.r_[0,np.cumsum(tot)[:-1]].astype(np.int32))
        me.polygons.foreach_set('use_smooth',np.full(len(tot),bool(smooth))); me.update(calc_edges=True)
        me.attributes.new('col','FLOAT_COLOR','POINT'); me.attributes.new('emi','FLOAT','POINT'); me.attributes.new('velocity','FLOAT_VECTOR','POINT')
        me.materials.append(material); s.o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(s.o)
    def verts(s,st):
        P,S,R=st['P'],st['S'],st.get('R'); n=s.n
        P=np.broadcast_to(P,(n,3)); S=np.broadcast_to(np.asarray(S,float).reshape(-1,1) if np.ndim(S)==1 and len(np.atleast_1d(S))==n and n!=3 else S,(n,3))
        if s.box:
            if s.plain: v=_c[None]*(S[:,None]*.5)
            else: c=np.minimum(st.get('ch',s.ch),.22*S.min(1))[:,None,None]; v=SG[None]*(S[:,None]*.5-c*MK[None])
            if R is not None: v=np.einsum('nij,nkj->nki',R,v) if R.ndim==3 else v@R.T
            return (v+P[:,None]).reshape(-1,3)
        v=s.V0*S[s.pid]
        if R is not None: v=np.einsum('nij,nj->ni',R[s.pid],v) if R.ndim==3 else v@R.T
        return v+P[s.pid]
    def update(s,fn,t,blur=True):
        st=fn(t); vis=st is not None and st.get('vis',True); s.o.hide_render=not vis
        if not vis: return
        v=s.verts(st); h=1/240.
        if blur:
            s1=fn(t+h); s0=fn(t-h); vel=(s.verts(s1 or st)-s.verts(s0 or st))/((2*h) if s1 and s0 else h)
            sp=np.linalg.norm(vel,axis=1); lim=st.get('vmax',60.); k=np.minimum(1,lim/np.maximum(sp,1e-6))[:,None]; vel=vel*k
        else: vel=np.zeros_like(v)
        a=s.me.attributes
        s.me.vertices.foreach_set('co',v.astype(np.float32).ravel()); a['velocity'].data.foreach_set('vector',vel.astype(np.float32).ravel())
        C=np.ones((s.nv,4),np.float32); c=np.asarray(st['C']); C[:,:3]=c[s.pid] if c.ndim==2 else c; a['col'].data.foreach_set('color',C.ravel())
        e=st.get('E',0.); E=np.broadcast_to(e,(s.n,))[s.pid] if np.ndim(e) else np.full(s.nv,e); a['emi'].data.foreach_set('value',E.astype(np.float32)); s.me.update()
class Cam:
    def __init__(s):
        s.d=bpy.data.cameras.new('cam'); s.o=bpy.data.objects.new('cam',s.d); bpy.context.scene.collection.objects.link(s.o); bpy.context.scene.camera=s.o; s.o.rotation_mode='QUATERNION'; s.d.sensor_width=36; s.d.clip_end=5000; s.d.clip_start=.01
    def update(s,fn,t,f):
        s.o.animation_data_clear(); s.d.animation_data_clear(); lastq=None
        for k in(-.5,0,.5):
            c=fn(t+k/FPS); p=Vector([float(x) for x in c['p']]); a=Vector([float(x) for x in c['a']]); up=Vector(c.get('up',(0,0,1)))
            z=(p-a).normalized(); x=up.cross(z); x=x.normalized() if x.length>1e-5 else Vector((1,0,0)); y=z.cross(x)
            q=Matrix((x,y,z)).transposed().to_quaternion()@Quaternion((0,0,1),c.get('roll',0.))
            if lastq and q.dot(lastq)<0: q.negate()
            lastq=q; s.o.location=p; s.o.rotation_quaternion=q; s.d.lens=float(c.get('lens',35)); s.o.keyframe_insert('location',frame=f+k); s.o.keyframe_insert('rotation_quaternion',frame=f+k); s.d.keyframe_insert('lens',frame=f+k)
        c=fn(t); d=s.d.dof; d.use_dof=bool(c.get('f')); 
        if c.get('f'): d.aperture_fstop=float(c['f']); d.focus_distance=float(c.get('fd') or (Vector([float(x) for x in c['p']])-Vector([float(x) for x in c.get('fp',c['a'])])).length)
class Light:
    def __init__(s,size=(3,3),color=(1,1,1),kind='AREA',spread=None):
        d=s.d=bpy.data.lights.new('l',kind); d.color=color
        if kind=='AREA': d.shape='RECTANGLE'; d.size,d.size_y=size
        elif kind=='SUN': d.angle=size
        if spread: d.spread=spread
        s.o=bpy.data.objects.new('l',d); bpy.context.scene.collection.objects.link(s.o)
    def set(s,p,a,e,color=None):
        s.o.location=p; s.o.rotation_euler=(Vector(a)-Vector(p)).to_track_quat('-Z','Y').to_euler(); s.d.energy=max(0,float(e)); s.o.hide_render=e<=1e-4
        if color is not None: s.d.color=[float(x) for x in color]
class World:
    """vertical gradient sky, separate ground / horizon / zenith colours"""
    def __init__(s):
        w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; nt=_nt(w); n=nt.nodes; l=nt.links; s.bg=n['Background']
        tc=n.new('ShaderNodeTexCoord'); sx=n.new('ShaderNodeSeparateXYZ'); mr=n.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-1; r=n.new('ShaderNodeValToRGB'); s.r=r.color_ramp
        l.new(tc.outputs['Generated'],sx.inputs[0]); l.new(sx.outputs[2],mr.inputs[0]); l.new(mr.outputs[0],r.inputs[0]); l.new(r.outputs[0],s.bg.inputs[0])
        s.r.elements[0].position=.46; s.r.elements[1].position=.5; s.e=[s.r.elements[0],s.r.elements[1],s.r.elements.new(.56),s.r.elements.new(.85)]
        s.e=sorted(s.r.elements,key=lambda q:q.position)
        try: w.cycles.sampling_method='MANUAL'; w.cycles.sample_map_resolution=128
        except Exception: pass
    def set(s,g,h,m,z,k=1):
        for e,c in zip(s.e,(g,h,m,z)): e.color=(*[float(x) for x in c],1)
        s.bg.inputs[1].default_value=float(k)
    def flat(s,c,k=1): s.set(c,c,c,c,k)
# ---------- type ----------
def shape(text,font,size=1.,var=None):
    """HarfBuzz shaping -> list of glyph contours [(type,pts)], placed; proper Arabic joins, RTL"""
    path=os.path.join(HERE,'fonts',font); f=TTFont(path)
    if var: 
        from fontTools.varLib.instancer import instantiateVariableFont; f=instantiateVariableFont(f,var); path='/tmp/_inst_%s_%d.ttf'%(font,os.getpid()); f.save(path)
    face=hb.Face(hb.Blob.from_file_path(path)); hf=hb.Font(face); b=hb.Buffer(); b.add_str(text); b.guess_segment_properties(); hb.shape(hf,b,{}); gs=f.getGlyphSet(); order=f.getGlyphOrder(); k=size/f['head'].unitsPerEm; x=0; out=[]
    for i,p in zip(b.glyph_infos,b.glyph_positions):
        pen=DecomposingRecordingPen(gs); gs[order[i.codepoint]].draw(pen); out.append((i.cluster,(x+p.x_offset)*k,p.y_offset*k,k,pen.value)); x+=p.x_advance
    return out,x*k
def _contours(g,steps=8):
    cl,ox,oy,k,cmds=g; cs=[];cur=[]
    P=lambda p:np.array(p,float)
    for op,a in cmds:
        if op=='moveTo': cur=[P(a[0])]
        elif op=='lineTo': cur.append(P(a[0]))
        elif op=='curveTo':
            p0=cur[-1];p1,p2,p3=map(P,a)
            for u in np.linspace(0,1,steps+1)[1:]: cur.append((1-u)**3*p0+3*(1-u)**2*u*p1+3*(1-u)*u*u*p2+u**3*p3)
        elif op=='qCurveTo':
            pts=[P(q) for q in a if q is not None]; p0=cur[-1]
            for i in range(len(pts)-1):
                c=pts[i]; e=pts[i+1] if i==len(pts)-2 else (pts[i]+pts[i+1])/2
                for u in np.linspace(0,1,steps//2+1)[1:]: cur.append((1-u)**2*p0+2*(1-u)*u*c+u*u*e)
                p0=e
        elif op in('closePath','endPath'):
            if len(cur)>2:
                c=np.array(cur); 
                if np.allclose(c[0],c[-1]): c=c[:-1]
                cs.append(c*k+[ox,oy])
    return cs
def text_geo(text,font,size=1.,depth=.2,bevel=.015,var=None,center=True,per='glyph',steps=8):
    """extruded bevelled type -> (V,[tris],pid), glyph info. Text lies in XY, front at +Z depth/2"""
    gl,w=shape(text,font,size,var); V=[];T=[];I=[];info=[];o=0;pid=0
    for g in gl:
        cs=_contours(g,steps)
        if not cs: continue
        cu=bpy.data.curves.new('g','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=max(0,depth/2-bevel); cu.bevel_depth=bevel; cu.bevel_resolution=1; cu.offset=-bevel
        for c in cs:
            sp=cu.splines.new('POLY'); sp.points.add(len(c)-1); sp.points.foreach_set('co',np.c_[c,np.zeros(len(c)),np.ones(len(c))].ravel()); sp.use_cyclic_u=True
        ob=bpy.data.objects.new('g',cu); bpy.context.scene.collection.objects.link(ob); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); me.calc_loop_triangles()
        v=np.zeros(len(me.vertices)*3); me.vertices.foreach_get('co',v); v=v.reshape(-1,3); tr=np.zeros(len(me.loop_triangles)*3,int); me.loop_triangles.foreach_get('vertices',tr)
        bpy.data.objects.remove(ob); bpy.data.curves.remove(cu); bpy.data.meshes.remove(me)
        if center: v[:,0]-=w/2
        ctr=np.array([(v[:,0].min()+v[:,0].max())/2,(v[:,1].min()+v[:,1].max())/2,0]); V.append(v-ctr); T.append(tr.reshape(-1,3)+o); I.append(np.full(len(v),pid)); info.append(dict(c=ctr,cluster=g[0],x0=v[:,0].min(),x1=v[:,0].max())); o+=len(v); pid+=1
    return (np.concatenate(V),[np.concatenate(T)],np.concatenate(I)),info,w
def text_mask(text,font,h,var=None,pad=1):
    """boolean pixel grid of a word, h pixels per em-ish height (tight crop)"""
    import cv2
    gl,w=shape(text,font,64.,var); allc=[c for g in gl for c in _contours(g)]; P=np.concatenate(allc); lo=P.min(0); hi=P.max(0); k=h/(hi[1]-lo[1]); SS=8; W=int(np.ceil((hi[0]-lo[0])*k))+2*pad; H=h+2*pad; im=np.zeros((H*SS,W*SS),np.uint8)
    for g in gl:
        one=np.zeros_like(im); cs=[np.round((c-lo)*k*SS+pad*SS).astype(np.int32) for c in _contours(g)]
        if cs: cv2.fillPoly(one,cs,255); im=np.maximum(im,one)
    return (im.reshape(H,SS,W,SS).mean((1,3))>120)   # row 0 = bottom
def ico(sub=5):
    import bmesh
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1); v=np.array([x.co[:] for x in bm.verts]); f=np.array([[q.index for q in p.verts] for p in bm.faces]); bm.free(); return v,f

def sph(target,dist,az,el):
    """orbit camera; az 0 looks toward +Y; stays well-defined looking straight down"""
    a=np.radians(az); e=np.radians(el); f=np.array([np.sin(a)*-1,np.cos(a),0]); d=-f*np.cos(e)+np.array([0,0,1])*np.sin(e); up=f*np.sin(e)+np.array([0,0,1])*np.cos(e)
    return dict(p=np.asarray(target,float)+d*dist,a=np.asarray(target,float),up=up)
def merge(*sts):
    """concatenate block states into one"""
    n=[len(s['P']) for s in sts]; o={}
    o['P']=np.concatenate([s['P'] for s in sts]); o['S']=np.concatenate([np.broadcast_to(s['S'],(k,3)) for s,k in zip(sts,n)]); o['C']=np.concatenate([np.broadcast_to(s['C'],(k,3)) for s,k in zip(sts,n)]); o['E']=np.concatenate([np.broadcast_to(s.get('E',0.),(k,)) for s,k in zip(sts,n)])
    if any('R' in s for s in sts): o['R']=np.concatenate([np.broadcast_to(s.get('R',np.eye(3)),(k,3,3)) for s,k in zip(sts,n)])
    return o
def disc_geo(items,seg=96,depth=.04):
    """flat rings/discs: items=[(r_in,r_out)] unit geometry, one part each"""
    V=[];T=[];I=[];o=0
    for i,(a,b) in enumerate(items):
        th=np.linspace(0,2*np.pi,seg,endpoint=False); c=np.c_[np.cos(th),np.sin(th)]
        v=np.concatenate([np.c_[c*r,np.full(seg,z)] for r,z in((b,depth/2),(b,-depth/2),(max(a,1e-4),depth/2),(max(a,1e-4),-depth/2))]); j=np.arange(seg); k=(j+1)%seg; q=lambda A,B:np.r_[np.c_[A+j,A+k,B+k],np.c_[A+j,B+k,B+j]]
        T.append(np.r_[q(0,2*seg)[:,::-1],q(seg,0)[:,::-1],q(3*seg,seg)[:,::-1],q(2*seg,3*seg)[:,::-1]]+o); V.append(v); I.append(np.full(len(v),i)); o+=len(v)
    return np.concatenate(V),[np.concatenate(T)],np.concatenate(I)

def slab_geo(n=9,R=1.,seg=160,gap=.0,pr=5,rc=.03):
    """a sphere cut into n horizontal slabs; caps and rims are separate shells so shading stays crisp"""
    V=[];T=[];I=[];o=0; e=np.linspace(-R,R,n+1); th=np.linspace(0,2*np.pi,seg,endpoint=False); c=np.c_[np.cos(th),np.sin(th)]; j=np.arange(seg); k=(j+1)%seg
    for i in range(n):
        z=np.linspace(e[i]+gap,e[i+1]-gap,pr); rr=np.sqrt(np.maximum(1e-5,R*R-z*z)); v=np.concatenate([np.c_[c*a,np.full(seg,b)] for a,b in zip(rr,z)]); f=np.concatenate([np.r_[np.c_[q*seg+j,q*seg+k,(q+1)*seg+k],np.c_[q*seg+j,(q+1)*seg+k,(q+1)*seg+j]] for q in range(pr-1)]); V.append(v);T.append(f+o);I.append(np.full(len(v),i));o+=len(v)
        for s_,zz,ra in((1,z[-1],rr[-1]),(-1,z[0],rr[0])):
            v=np.r_[np.c_[c*ra,np.full(seg,zz)],[[0,0,zz]]]; f=np.c_[j,k,np.full(seg,seg)][:,::s_]; V.append(v);T.append(f+o);I.append(np.full(len(v),i));o+=len(v)
    return np.concatenate(V),[np.concatenate(T)],np.concatenate(I)
