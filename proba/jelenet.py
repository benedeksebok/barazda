import bpy,sys,json,math,random,os
import numpy as np
a=sys.argv[sys.argv.index('--')+1:]; S,OUT,PCT,SPP=a[0],a[1],int(a[2]),int(a[3])
random.seed(4); rng=np.random.default_rng(4); U=4.0; N=48
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; COL=sc.collection
SRC=bpy.data.collections.new('src'); COL.children.link(SRC); SRC.hide_render=True
d=json.load(open(S+'/scene.json')); terr=np.array(d['terr']).reshape(N,N); road=np.array(d['road']).reshape(N,N)>0
def P(x,y,z=0): return (x*U,-y*U,z)
# ---------- maszkok (sor=y, oszlop=x, R képpont/mező) ----------
R=16
def up(m): return np.kron(m.astype(np.float32),np.ones((R,R),np.float32))
def blur(m,r):
    k=np.exp(-np.arange(-3*r,3*r+1)**2/(2*r*r)); k/=k.sum()
    p=np.pad(m,3*r,mode='edge'); p=np.apply_along_axis(lambda v:np.convolve(v,k,'valid'),0,p); return np.apply_along_axis(lambda v:np.convolve(v,k,'valid'),1,p).astype(np.float32)
def noise(cell,seed):
    g=np.random.default_rng(seed).random((N*R//cell+3,)*2); return blur(np.kron(g,np.ones((cell,cell)))[:N*R,:N*R].astype(np.float32),max(2,cell//2))-.5
water=np.clip((blur(up(terr==1),9)+noise(12,1)*.18-.42)/.22,0,1)
rd=np.clip((blur(up(road),3)+noise(6,2)*.35-.35)/.3,0,1)
F={f['name']:f for f in d['fields']}; fm={}
for n,f in F.items():
    m=np.zeros((N,N)); m[f['y']:f['y']+f['h'],f['x']:f['x']+f['w']]=1; fm[n]=np.clip((blur(up(m),2)+noise(6,3)*.3-.35)/.3,0,1)
yard=np.zeros((N,N)); yard[22:24,12:21]=1; yard[23,:]*=1; yard=np.clip(blur(up(yard),7)*1.1+noise(10,5)*.9-.25,0,1)*.75
def img(name,r,g,b):
    im=bpy.data.images.new(name,N*R,N*R,float_buffer=True,is_data=True); px=np.ones((N*R,N*R,4),np.float32); px[...,0]=r;px[...,1]=g;px[...,2]=b; im.pixels.foreach_set(px[::-1].ravel()); im.pack(); return im
M1=img('m1',water,rd,yard); M2=img('m2',fm['Field 1'],fm['Field 2'],0*rd)
def at(m,x,y): return m[np.clip((y*R).astype(int),0,N*R-1),np.clip((x*R).astype(int),0,N*R-1)]
# ---------- anyagok ----------
def mat(name):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; return m,nt,nt.nodes['Principled BSDF']
def nd(nt,t,**k):
    n=nt.nodes.new(t)
    for q,v in k.items(): setattr(n,q,v)
    return n
def tex(nt,p,vec,data=False):
    im=bpy.data.images.load(f'{S}/ph2/a/{p}.jpg',check_existing=True)
    if data: im.colorspace_settings.name='Non-Color'
    n=nd(nt,'ShaderNodeTexImage',image=im); nt.links.new(vec,n.inputs[0]); return n.outputs[0]
def mix(nt,f,a_,b_,mode='MIX'):
    n=nd(nt,'ShaderNodeMix',data_type='RGBA',blend_type=mode)
    for s,v in((n.inputs[0],f),(n.inputs[6],a_),(n.inputs[7],b_)):
        if isinstance(v,bpy.types.NodeSocket): nt.links.new(v,s)
        else: s.default_value=v
    return n.outputs[2]
def scale(nt,vec,s,rot=0):
    n=nd(nt,'ShaderNodeMapping'); n.inputs['Scale'].default_value=(s,s,s); n.inputs['Rotation'].default_value=(0,0,rot); nt.links.new(vec,n.inputs[0]); return n.outputs[0]
def pbr(name,asset,s=1.0,tint=None,tf=1.0,bump=1.0,metal=0,rot=0,rough=None,mode='MULTIPLY'):
    m,nt,b=mat(name); uv=nd(nt,'ShaderNodeUVMap').outputs[0]; v=scale(nt,uv,s,rot); c=tex(nt,asset+'/Diffuse',v)
    if tint: c=mix(nt,tf,c,(*tint,1),mode)
    nt.links.new(c,b.inputs['Base Color'])
    if rough is None: nt.links.new(tex(nt,asset+'/Rough',v,True),b.inputs['Roughness'])
    else: b.inputs['Roughness'].default_value=rough
    n=nd(nt,'ShaderNodeNormalMap'); n.inputs[0].default_value=bump; nt.links.new(tex(nt,asset+'/nor_gl',v,True),n.inputs[1]); nt.links.new(n.outputs[0],b.inputs['Normal']); b.inputs['Metallic'].default_value=metal; return m
def flat(name,c,rough=.6,metal=0):
    m,nt,b=mat(name); b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; return m
# talaj
G,nt,b=mat('ground'); L=nt.links; pos=nd(nt,'ShaderNodeNewGeometry').outputs['Position']; uv=nd(nt,'ShaderNodeUVMap').outputs[0]
def sep(im):
    t=nd(nt,'ShaderNodeTexImage',image=im,extension='EXTEND'); L.new(uv,t.inputs[0]); s=nd(nt,'ShaderNodeSeparateColor'); L.new(t.outputs[0],s.inputs[0]); return s.outputs
def nz(sc_,det=6):
    n=nd(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sc_; n.inputs['Detail'].default_value=det; L.new(pos,n.inputs['Vector']); return n.outputs[0]
def ramp(f,*st):
    r=nd(nt,'ShaderNodeValToRGB'); L.new(f,r.inputs[0]); e=r.color_ramp.elements
    while len(e)<len(st): e.new(.5)
    for q,(p,c) in zip(e,st): q.position=p; q.color=(*c,1)
    return r.outputs[0]
w_,r_,y_=sep(M1)[:3]; f1,f2,_=sep(M2)[:3]
gt=tex(nt,'leafy_grass/Diffuse',scale(nt,pos,.28)); big=ramp(nz(.05),(.35,(.05,.105,.016)),(.5,(.075,.145,.022)),(.66,(.12,.17,.035)))
grass=mix(nt,.72,gt,big); grass=mix(nt,.5,grass,ramp(nz(1.6),(.3,(.35,.35,.35)),(.7,(1,1,1))),'MULTIPLY')
soil=mix(nt,.55,tex(nt,'farm_soil/Diffuse',scale(nt,pos,.3)),(.12,.075,.042,1)); fall=mix(nt,.5,tex(nt,'farm_soil/Diffuse',scale(nt,pos,.22,.4)),ramp(nz(.35),(.35,(.13,.088,.05)),(.65,(.21,.15,.09))))
dirt=mix(nt,.7,tex(nt,'gravelly_sand/Diffuse',scale(nt,pos,.25)),(.33,.27,.15,1)); bed=(.12,.11,.06,1)
c=mix(nt,y_,grass,mix(nt,.6,dirt,(.2,.16,.08,1))); c=mix(nt,r_,c,dirt); c=mix(nt,f1,c,soil); c=mix(nt,f2,c,fall)
wr=ramp(w_,(.02,(0,0,0)),(.3,(1,1,1))); c=mix(nt,wr,c,mix(nt,.5,dirt,(.3,.24,.14,1))); c=mix(nt,ramp(w_,(.45,(0,0,0)),(.8,(1,1,1))),c,bed)
L.new(c,b.inputs['Base Color']); b.inputs['Roughness'].default_value=.95; b.inputs['Specular IOR Level'].default_value=.15
hb=mix(nt,.5,tex(nt,'farm_soil/Displacement',scale(nt,pos,.3),True),nz(3)); bp=nd(nt,'ShaderNodeBump'); bp.inputs['Strength'].default_value=.8; bp.inputs['Distance'].default_value=.12; L.new(hb,bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
# terep háló: 0..48, barázdák a táblákon
Q=N*20; g=np.linspace(0,N,Q+1); X,Y=np.meshgrid(g,g); hx=lambda m:at(m,X,Y)
Z=hx(blur(noise(48,9),8))*.9*(1-np.clip(hx(blur(up(road),10))*2,0,1)) ; flatm=np.zeros((N,N)); flatm[21:25,12:22]=1; Z*=1-np.clip(hx(blur(up(flatm),14))*1.6,0,1)
fz=hx(fm['Field 1'])*np.sin(Y*U*2*math.pi/.8)*.05+hx(fm['Field 2'])*(np.sin(Y*U*2*math.pi/1.0)*.07+rng.normal(0,.03,X.shape)); Z=Z*(1-hx(fm['Field 1'])*.6)+fz-hx(rd)*.06-hx(blur(water,3))*1.5
me=bpy.data.meshes.new('ground'); idx=np.arange((Q+1)**2).reshape(Q+1,Q+1); fa=np.stack([idx[1:,:-1],idx[1:,1:],idx[:-1,1:],idx[:-1,:-1]],-1).reshape(-1,4)
me.from_pydata(np.stack([X*U,-Y*U,Z],-1).reshape(-1,3).tolist(),[],fa.tolist()); ul=me.uv_layers.new(name='UVMap'); vi=np.zeros(len(me.loops),int); me.loops.foreach_get('vertex_index',vi)
ul.data.foreach_set('uv',np.stack([X.ravel()[vi]/N,1-Y.ravel()[vi]/N],-1).astype(np.float32).ravel()); me.materials.append(G); me.shade_smooth(); go=bpy.data.objects.new('ground',me); COL.objects.link(go)
def zat(x,y): return Z[np.clip((y*20).astype(int),0,Q),np.clip((x*20).astype(int),0,Q)]
# víz
W,nt,b=mat('water'); L=nt.links; pos=nd(nt,'ShaderNodeNewGeometry').outputs['Position']; b.inputs['Base Color'].default_value=(.022,.05,.045,1); b.inputs['Roughness'].default_value=.05; b.inputs['IOR'].default_value=1.33; b.inputs['Alpha'].default_value=.86
n1=nd(nt,'ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=1.3; n1.inputs['Detail'].default_value=5; L.new(pos,n1.inputs['Vector']); bp=nd(nt,'ShaderNodeBump'); bp.inputs['Strength'].default_value=.35; bp.inputs['Distance'].default_value=.12; L.new(n1.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
bpy.ops.mesh.primitive_plane_add(size=1,location=(N*U/2,-N*U/2,-.5)); o=bpy.context.object; o.scale=(N*U,N*U,1); o.data.materials.append(W)
# ---------- építőelemek ----------
def quad(name,pts,m,uv=None):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in pts],[],[tuple(range(len(pts)))]); l=me.uv_layers.new(name='UVMap'); p0,p1,p3=[np.array(p,float) for p in(pts[0],pts[1],pts[-1])]
    e=(p1-p0)/np.linalg.norm(p1-p0); nn=np.cross(e,p3-p0); nn/=np.linalg.norm(nn); f=np.cross(nn,e)
    for i,p in enumerate(pts): l.data[i].uv=(float(np.dot(np.array(p)-p0,e)),float(np.dot(np.array(p)-p0,f)))
    me.materials.append(m); o=bpy.data.objects.new(name,me); COL.objects.link(o); return o
def box(x0,y0,z0,x1,y1,z1,m,bev=.0): # világkoordináta, méter
    v=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
    for f in((0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)): quad('b',[v[i] for i in f],m)
def slab(pts,m,t,edge): # vastag tetősík
    o=quad('roof',pts,m); o.data.materials.append(edge); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=t; s.offset=-1; s.material_offset_rim=1; return o
def gable(x0,x1,y0,y1,wh,rh,wall,roof,edge,oh=.45):
    ym=(y0+y1)/2; quad('w',[(x0,y0,0),(x1,y0,0),(x1,y0,wh),(x0,y0,wh)],wall); quad('w',[(x1,y1,0),(x0,y1,0),(x0,y1,wh),(x1,y1,wh)],wall)
    quad('g',[(x1,y0,0),(x1,y1,0),(x1,y1,wh),(x1,ym,wh+rh),(x1,y0,wh)],wall); quad('g',[(x0,y1,0),(x0,y0,0),(x0,y0,wh),(x0,ym,wh+rh),(x0,y1,wh)],wall)
    k=rh/(ym-y0); dz=oh*k; slab([(x0-oh,y0-oh,wh-dz),(x1+oh,y0-oh,wh-dz),(x1+oh,ym,wh+rh),(x0-oh,ym,wh+rh)],roof,-.14,edge); slab([(x1+oh,y1+oh,wh-dz),(x0-oh,y1+oh,wh-dz),(x0-oh,ym,wh+rh),(x1+oh,ym,wh+rh)],roof,-.14,edge)
plaster=pbr('plaster','white_plaster_02',.35,(.95,.92,.84),.75,.6,mode='MIX'); tiles=pbr('tiles','clay_roof_tiles_02',.27,(.8,.5,.42),.7,1.2); plank=pbr('plank','brown_planks_03',.45,(1,.74,.46),.85,1.0); iron=pbr('iron','corrugated_iron_02',.2,(.016,.036,.13),.88,1.2,.35,mode='MIX',rough=.55)
blue=flat('blue',(.045,.09,.3),.55); white=flat('white',(.8,.78,.72),.5); glass=flat('glass',(.03,.045,.06),.08); wood=flat('wood',(.16,.075,.035),.6); dark=flat('dark',(.012,.011,.01),.9); brick=pbr('brick','clay_roof_tiles_02',.8,(.75,.4,.32),.7,.5); concrete=pbr('conc','white_plaster_02',.4,(.42,.4,.37),1,.6)
# ház: x 13..15, y 22..24
hx0,hx1,hy0,hy1=13.06*U,14.95*U,-23.62*U,-22.32*U; gable(hx0,hx1,hy0,hy1,2.9,2.35,plaster,tiles,wood)
box(hx0-.06,hy0-.06,0,hx1+.06,hy1+.06,.5,blue); box(hx0-.1,hy0-1.0,0,hx1+.1,hy0,.16,concrete)
def window(x,z=1.15,w=.8,h=1.15,y=None):
    y=hy0 if y is None else y; box(x-w/2-.08,y-.05,z-.08,x+w/2+.08,y,z+h+.08,white); box(x-w/2,y-.07,z,x+w/2,y-.05,z+h,glass); box(x-.03,y-.09,z,x+.03,y-.07,z+h,white); box(x-w/2,y-.09,z+h*.62,x+w/2,y-.07,z+h*.62+.05,white); box(x-w/2-.16,y-.12,z-.14,x+w/2+.16,y,z-.08,white)
    for s in(-1,1): box(min(x+s*(w/2+.1),x+s*(w/2+.48)),y-.07,z-.04,max(x+s*(w/2+.1),x+s*(w/2+.48)),y,z+h+.04,blue)
for x in(.17,.66,.88): window(hx0+(hx1-hx0)*x)
dx=hx0+(hx1-hx0)*.42; box(dx-.55,hy0-.06,.16,dx+.55,hy0,2.4,white); box(dx-.45,hy0-.1,.16,dx+.45,hy0-.06,2.3,wood)
gy=(hy0+hy1)/2 # ablak az oromfalon
box(hx1,gy-.6,1.1,hx1+.05,gy+.6,2.4,white); box(hx1+.05,gy-.5,1.2,hx1+.07,gy+.5,2.3,glass); box(hx1+.07,gy-.03,1.2,hx1+.09,gy+.03,2.3,white)
for s in(-1,1): box(hx1,gy+s*.85-.22,1.1,hx1+.07,gy+s*.85+.22,2.4,blue)
box(hx1,gy-.25,3.5,hx1+.05,gy+.25,4.0,wood)
cx=hx0+(hx1-hx0)*.62; box(cx-.35,gy+.35,4.2,cx+.35,gy+1.0,6.1,brick); box(cx-.43,gy+.27,6.1,cx+.43,gy+1.08,6.25,concrete)
# gépszín: x 16..19, y 22..24
sx0,sx1,sy0,sy1=16.08*U,18.92*U,-23.75*U,-22.2*U; gable(sx0,sx1,sy0,sy1,3.3,2.2,plank,iron,flat('trim',(.05,.08,.2),.5),.5)
for i in range(3):
    c0=sx0+(sx1-sx0)*(i+.5)/3; hw=(sx1-sx0)/6-.42; box(c0-hw,sy0-.03,0,c0+hw,sy0,2.75,dark); box(c0-hw-.14,sy0-.1,0,c0-hw,sy0,2.9,wood); box(c0+hw,sy0-.1,0,c0+hw+.14,sy0,2.9,wood); box(c0-hw-.14,sy0-.12,2.75,c0+hw+.14,sy0,2.95,wood)
box(sx0-.1,sy0-1.6,-.05,sx1+.1,sy0,.05,concrete)
# siló: x 20, y 23
steel,nt,b=mat('steel'); b.inputs['Base Color'].default_value=(.5,.52,.54,1); b.inputs['Metallic'].default_value=.75; b.inputs['Roughness'].default_value=.4
co=nd(nt,'ShaderNodeTexCoord').outputs['Object']; wv=nd(nt,'ShaderNodeTexWave',bands_direction='Z'); wv.inputs['Scale'].default_value=2.4; nt.links.new(co,wv.inputs['Vector']); bp=nd(nt,'ShaderNodeBump'); bp.inputs['Strength'].default_value=.55; bp.inputs['Distance'].default_value=.08; nt.links.new(wv.outputs[1],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
ns=nd(nt,'ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=1.2; ns.inputs['Detail'].default_value=8; nt.links.new(co,ns.inputs['Vector']); rr=nd(nt,'ShaderNodeValToRGB'); rr.color_ramp.elements[0].color=(.36,.36,.36,1); rr.color_ramp.elements[1].color=(.66,.68,.7,1); nt.links.new(ns.outputs[0],rr.inputs[0]); nt.links.new(rr.outputs[0],b.inputs['Base Color'])
qx,qy=20.5*U,-23.45*U; r0=1.45
def smooth(): bpy.ops.object.shade_smooth_by_angle(angle=.6)
bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=r0,depth=6.4,location=(qx,qy,3.4)); bpy.context.object.data.materials.append(steel); smooth()
bpy.ops.mesh.primitive_cone_add(vertices=64,radius1=r0+.1,radius2=.28,depth=1.0,location=(qx,qy,7.08)); bpy.context.object.data.materials.append(steel); smooth()
bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=.3,depth=.3,location=(qx,qy,7.7)); bpy.context.object.data.materials.append(steel); smooth()
bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=r0+.25,depth=.3,location=(qx,qy,.1)); bpy.context.object.data.materials.append(concrete)
for z in(1.4,2.7,4.0,5.3):
    bpy.ops.mesh.primitive_torus_add(major_radius=r0+.01,minor_radius=.045,major_segments=64,location=(qx,qy,z)); bpy.context.object.data.materials.append(steel); smooth()
for s in(-.2,.2): box(qx+r0+.1,qy-.4+s-.025,.2,qx+r0+.15,qy-.4+s+.025,6.7,flat('lad',(.3,.3,.3),.5,.8))
for z in np.arange(.5,6.6,.35): box(qx+r0+.1,qy-.6,z,qx+r0+.13,qy-.2,z+.035,bpy.data.materials['lad'])
# ---------- modellek szórása ----------
def load(asset,names):
    old=set(bpy.data.images); p=f'{S}/ph2/a/{asset}/{asset}.blend'
    with bpy.data.libraries.load(p,link=False) as (s,t): t.objects=[n for n in s.objects if n in names] if names else [n for n in s.objects]
    for im in set(bpy.data.images)-old:
        if im.source=='FILE':
            q=f'{S}/ph2/a/{asset}/textures/'+os.path.basename(im.filepath.replace('\\','/'))
            if os.path.exists(q): im.filepath=q
            else: print('HIÁNYZÓ KÉP',im.filepath)
    r=[o for o in t.objects if o]
    for m in {m for o in r if o.type=='MESH' for m in o.data.materials if m and ('leaves' in m.name or 'twigs' in m.name)}:
        n_=m.node_tree
        for l in list(n_.links):
            if l.to_socket.name in('Base Color','Color') and l.to_node.type in('BSDF_PRINCIPLED','BSDF_TRANSLUCENT'):
                h=n_.nodes.new('ShaderNodeHueSaturation'); h.inputs['Value'].default_value=1.15 if 'fir' in m.name else 1.75; h.inputs['Saturation'].default_value=1.12; h.inputs['Hue'].default_value=.525 if 'fir' in m.name else .515; s=l.from_socket; d_=l.to_socket; n_.links.new(s,h.inputs['Color']); n_.links.new(h.outputs[0],d_)
    for o in r: SRC.objects.link(o); o.location=(0,0,0)
    return r
def scatter(name,obj,pts,rot,scl):
    if not len(pts): return
    me=bpy.data.meshes.new(name); me.vertices.add(len(pts)); me.vertices.foreach_set('co',np.asarray(pts,np.float32).ravel())
    me.attributes.new('rot','FLOAT_VECTOR','POINT').data.foreach_set('vector',np.asarray(rot,np.float32).ravel()); me.attributes.new('scl','FLOAT','POINT').data.foreach_set('value',np.asarray(scl,np.float32))
    o=bpy.data.objects.new(name,me); COL.objects.link(o); g=bpy.data.node_groups.new(name,'GeometryNodeTree'); g.interface.new_socket('Geometry',in_out='INPUT',socket_type='NodeSocketGeometry'); g.interface.new_socket('Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    gi,go_=g.nodes.new('NodeGroupInput'),g.nodes.new('NodeGroupOutput'); ip=g.nodes.new('GeometryNodeInstanceOnPoints'); oi=g.nodes.new('GeometryNodeObjectInfo'); oi.inputs['Object'].default_value=obj; oi.inputs['As Instance'].default_value=True
    ar=g.nodes.new('GeometryNodeInputNamedAttribute'); ar.data_type='FLOAT_VECTOR'; ar.inputs[0].default_value='rot'; as_=g.nodes.new('GeometryNodeInputNamedAttribute'); as_.data_type='FLOAT'; as_.inputs[0].default_value='scl'
    l=g.links; l.new(gi.outputs[0],ip.inputs['Points']); l.new(oi.outputs['Geometry'],ip.inputs['Instance']); l.new(ar.outputs[0],ip.inputs['Rotation']); l.new(as_.outputs[0],ip.inputs['Scale']); l.new(ip.outputs[0],go_.inputs[0]); o.modifiers.new('g','NODES').node_group=g
def rots(n,tilt=.0): return np.stack([rng.normal(0,tilt,n),rng.normal(0,tilt,n),rng.random(n)*6.283],-1)
# fák
kinds=[]
kinds+=[(o,1.12,.17) for o in load('fir_sapling_medium',['fir_sapling_medium_a_LOD0','fir_sapling_medium_b_LOD0'])]
kinds+=[(load('tree_small_02',['tree_small_02_LOD1'])[0],1.65,.24),(load('jacaranda_tree',['jacaranda_tree_LOD1'])[0],.37,.24),(load('island_tree_01',['island_tree_01_LOD1'])[0],1.4,.18)]
ty,tx=np.where(terr==2); pk=rng.choice(len(kinds),len(tx),p=np.array([.19,.19,.26,.22,.14])/1.0)
for i,(o,s,_) in enumerate(kinds):
    q=pk==i; n=q.sum(); x=tx[q]+.5+rng.uniform(-.22,.22,n); y=ty[q]+.5+rng.uniform(-.22,.22,n); scatter('tree%d'%i,o,np.stack([x*U,-y*U,zat(x,y)-.08],-1),rots(n,.03),s*rng.uniform(.82,1.18,n))
# fű
def free(x,y): return (at(water,x,y)<.03)&(at(rd,x,y)<.25)&(at(fm['Field 1'],x,y)<.3)&(at(fm['Field 2'],x,y)<.3)&~((x>12.9)&(x<19.1)&(y>22)&(y<24.05))&~((np.abs(x-20.5)<.45)&(np.abs(y-23.4)<.45))
def view(n):
    s=rng.uniform(-23.5,13.8,n); t=rng.uniform(20.5,54,n); x=(s+t)/2; y=(t-s)/2; return x,y
# búza és gyomok saját szálakból
def tuft(name,n,h,sp,w,c1,c2):
    v,f=[],[]
    for _ in range(n):
        an=random.random()*6.283; le=random.uniform(.15,.6)*h*.6; bx,by=random.gauss(0,sp),random.gauss(0,sp); hh=h*random.uniform(.7,1.1); ca,sa=math.cos(an),math.sin(an); k=len(v)
        for t in(0,.4,.75,1): 
            ww=w*(1-t)**.6*.5+.0008; cx_,cy_,cz=bx+ca*le*t*t,by+sa*le*t*t,hh*(t-.18*t*t); v+=[(cx_-sa*ww,cy_+ca*ww,cz),(cx_+sa*ww,cy_-ca*ww,cz)]
        for j in range(3): f.append((k+2*j,k+2*j+1,k+2*j+3,k+2*j+2))
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); m,nt,b=mat(name); oi=nd(nt,'ShaderNodeObjectInfo'); r=nd(nt,'ShaderNodeValToRGB'); r.color_ramp.elements[0].color=(*c1,1); r.color_ramp.elements[1].color=(*c2,1); nt.links.new(oi.outputs['Random'],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.55
    tr=nd(nt,'ShaderNodeBsdfTranslucent'); nt.links.new(r.outputs[0],tr.inputs[0]); mx=nd(nt,'ShaderNodeMixShader'); mx.inputs[0].default_value=.35; nt.links.new(b.outputs[0],mx.inputs[1]); nt.links.new(tr.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],nt.nodes['Material Output'].inputs[0]); me.materials.append(m); o=bpy.data.objects.new(name,me); SRC.objects.link(o); return o
spots=noise(20,31)+noise(8,32)*.6
gc=[((.05,.11,.014),(.09,.17,.028),.13,14,.09),((.065,.125,.018),(.12,.19,.04),.2,12,.07),((.09,.13,.03),(.2,.21,.075),.32,9,.05)]
for i,(c1,c2,h,n_,sp) in enumerate(gc):
    n=(330000,150000,42000)[i]; x,y=view(n); k=free(x,y)&(x>0)&(y>0)&(x<N)&(y<N)&(rng.random(n)>at(yard,x,y)*1.15)
    if i: k&=rng.random(n)<np.clip(.35+at(spots,x,y)*(3 if i==1 else 5),.03,1)
    x,y=x[k],y[k]
    for j in range(2): q=np.arange(len(x))%2==j; scatter(f'grass{i}{j}',tuft(f'gr{i}{j}',n_,h,sp,.022,c1,c2),np.stack([x[q]*U,-y[q]*U,zat(x[q],y[q])-.015],-1),rots(q.sum(),.1),rng.uniform(.6,1.3,q.sum()))
# nád és magasabb fű a parton
x,y=view(200000); k=(x>0)&(y>0)&(x<N)&(y<N); x,y=x[k],y[k]; wa=at(water,x,y); k=(wa>.12)&(wa<.62)&(at(rd,x,y)<.05)&(rng.random(len(x))<np.clip(.3+at(spots,x,y)*4,0,1)); x,y=x[k],y[k]
scatter('reed',tuft('reed_',9,1.15,.07,.035,(.09,.14,.03),(.22,.21,.08)),np.stack([x*U,-y*U,np.maximum(zat(x,y),-.75)],-1),rots(len(x),.07),rng.uniform(.5,1.1,len(x)))
# búza
f=F['Field 1']; ry=np.arange(f['y']+.06,f['y']+f['h']-.04,.8/U); rx=np.arange(f['x']+.05,f['x']+f['w']-.04,  .1/U); x,y=[q.ravel() for q in np.meshgrid(rx,ry)]; x=x+rng.normal(0,.008,len(x)); y=y+rng.normal(0,.009,len(y)); k=rng.random(len(x))>.05; x,y=x[k],y[k]; pick=rng.integers(0,3,len(x))
for i in range(3): q=pick==i; scatter('wheat%d'%i,tuft('wheat_%d'%i,18,.55,.06,.024,(.1,.27,.03),(.17,.38,.06)),np.stack([x[q]*U,-y[q]*U,zat(x[q],y[q])-.02],-1),rots(q.sum(),.08),rng.uniform(.75,1.2,q.sum()))
f=F['Field 2']; n=2600; x=rng.uniform(f['x']+.1,f['x']+f['w']-.1,n); y=rng.uniform(f['y']+.1,f['y']+f['h']-.1,n); k=rng.random(n)<np.clip(.35+at(noise(14,21),x,y)*2.6,0,1); x,y=x[k],y[k]; scatter('weed',tuft('weed',10,.22,.06,.03,(.1,.17,.03),(.2,.24,.06)),np.stack([x*U,-y*U,zat(x,y)-.01],-1),rots(len(x),.1),rng.uniform(.6,1.6,len(x)))
# ---------- fény, kamera ----------
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; sky=w.node_tree.nodes.new('ShaderNodeTexSky'); sky.sky_type='NISHITA'; sky.sun_disc=False; sky.sun_elevation=math.radians(40); w.node_tree.links.new(sky.outputs[0],w.node_tree.nodes['Background'].inputs[0]); w.node_tree.nodes['Background'].inputs[1].default_value=.27
from mathutils import Vector
sun=bpy.data.lights.new('sun','SUN'); sun.energy=4.6; sun.angle=.012; sun.color=(1,.93,.82); so=bpy.data.objects.new('sun',sun); COL.objects.link(so); so.rotation_euler=Vector((-.38,-1.0,.92)).to_track_quat('Z','Y').to_euler()
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=2534/72*U/math.sqrt(2); cam.clip_end=1000; co_=bpy.data.objects.new('c',cam); COL.objects.link(co_); sc.camera=co_
t=Vector(P(16.15,20.97,0)); dirv=Vector((1,-1,math.sqrt(2)*math.tan(math.radians(30)))).normalized(); co_.location=t+dirv*200; co_.rotation_euler=dirv.to_track_quat('Z','Y').to_euler()
sc.render.engine='CYCLES'; pr=bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type='METAL'; pr.get_devices()
for q in pr.devices: q.use=q.type=='METAL'
c=sc.cycles; c.device='GPU'; c.samples=SPP; c.use_adaptive_sampling=True; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=6; c.transparent_max_bounces=24; c.caustics_reflective=c.caustics_refractive=False
sc.render.resolution_x,sc.render.resolution_y,sc.render.resolution_percentage=2534,1012,PCT; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.6; sc.render.filepath=OUT; sc.render.image_settings.file_format='PNG'
bpy.ops.render.render(write_still=True); print('KESZ')
