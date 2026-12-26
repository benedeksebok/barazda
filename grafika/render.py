# A táj és az épületek képkészletét rendereli a web/gfx mappába (Blender 4.5, Cycles).
# Használat: Blender -b --factory-startup --disable-autoexec -P render.py -- <modellmappa> <kimenet> <minta> [név, név...]
# A modellmappában a Poly Haven (CC0) anyagai vannak: fir_sapling_medium, tree_small_02 (.blend, 1k), és a lent használt textúrák (2k jpg).
import bpy,sys,math,random,os,fnmatch
import numpy as np
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:]; A,OUT,SPP=a[0],a[1],int(a[2]); ONLY=a[3:] or ['*']
U=4.0; MU=U/math.sqrt(2)/32; DENS=3           # 1 mező = 4 m; MU: méter/játékegység; DENS: képpont/egység
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; ROOT=sc.collection
SRC=bpy.data.collections.new('src'); ROOT.children.link(SRC); SRC.hide_render=True
CUR=[ROOT]
def want(n): return any(fnmatch.fnmatch(n,p) for p in ONLY)
def link(o): CUR[0].objects.link(o); return o
# ---------- anyagok ----------
def mat(name):
    m=bpy.data.materials.new(name); m.use_nodes=True; return m,m.node_tree,m.node_tree.nodes['Principled BSDF']
def nd(nt,t,**k):
    n=nt.nodes.new(t)
    for q,v in k.items(): setattr(n,q,v)
    return n
def tex(nt,p,vec,data=False):
    im=bpy.data.images.load(f'{A}/{p}.jpg',check_existing=True)
    if data: im.colorspace_settings.name='Non-Color'
    n=nd(nt,'ShaderNodeTexImage',image=im); nt.links.new(vec,n.inputs[0]); return n.outputs[0]
def mix(nt,f,a_,b_,mode='MIX'):
    n=nd(nt,'ShaderNodeMix',data_type='RGBA',blend_type=mode)
    for s,v in((n.inputs[0],f),(n.inputs[6],a_),(n.inputs[7],b_)):
        if isinstance(v,bpy.types.NodeSocket): nt.links.new(v,s)
        else: s.default_value=v if not isinstance(v,tuple) or len(v)==4 else (*v,1)
    return n.outputs[2]
def scale(nt,vec,s,rot=0):
    n=nd(nt,'ShaderNodeMapping'); n.inputs['Scale'].default_value=(s,s,s); n.inputs['Rotation'].default_value=(0,0,rot); nt.links.new(vec,n.inputs[0]); return n.outputs[0]
def ramp(nt,f,*st):
    r=nd(nt,'ShaderNodeValToRGB'); nt.links.new(f,r.inputs[0]); e=r.color_ramp.elements
    while len(e)<len(st): e.new(.5)
    for q,(p,c) in zip(e,st): q.position=p; q.color=(*c,1)
    return r.outputs[0]
def pbr(name,asset,s=1.0,tint=None,tf=1.0,bump=1.0,rough=None,mode='MULTIPLY',rot=0):
    m,nt,b=mat(name); v=scale(nt,nd(nt,'ShaderNodeUVMap').outputs[0],s,rot); c=tex(nt,asset+'/Diffuse',v)
    if tint: c=mix(nt,tf,c,tint,mode)
    nt.links.new(c,b.inputs['Base Color'])
    if rough is None: nt.links.new(tex(nt,asset+'/Rough',v,True),b.inputs['Roughness'])
    else: b.inputs['Roughness'].default_value=rough
    n=nd(nt,'ShaderNodeNormalMap'); n.inputs[0].default_value=bump; nt.links.new(tex(nt,asset+'/nor_gl',v,True),n.inputs[1]); nt.links.new(n.outputs[0],b.inputs['Normal']); return m
FL={}
def flat(c,rough=.6,metal=0):
    k=(c,rough,metal)
    if k not in FL: m,nt,b=mat('flat'); b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; FL[k]=m
    return FL[k]
# ---------- építőelemek (világkoordináta: X=x, Y=-y, méter) ----------
def quad(pts,m):
    me=bpy.data.meshes.new('q'); me.from_pydata([tuple(p) for p in pts],[],[tuple(range(len(pts)))]); l=me.uv_layers.new(name='UVMap'); p0,p1,p3=[np.array(p,float) for p in(pts[0],pts[1],pts[-1])]
    e=(p1-p0)/np.linalg.norm(p1-p0); n=np.cross(e,p3-p0); n/=np.linalg.norm(n); f=np.cross(n,e)
    for i,p in enumerate(pts): l.data[i].uv=(float(np.dot(np.array(p)-p0,e)),float(np.dot(np.array(p)-p0,f)))
    me.materials.append(m); return link(bpy.data.objects.new('q',me))
def box(x0,y0,z0,x1,y1,z1,m):
    v=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
    for f in((0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)): quad([v[i] for i in f],m)
SNOW=[False]
def snowmat(m=None): # hó a felfelé néző felületeken; m nélkül tömör hó
    if m is None: q,nt,b=mat('ho'); b.inputs['Base Color'].default_value=(.8,.84,.9,1); b.inputs['Roughness'].default_value=.75; n=nd(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.6; nt.links.new(nd(nt,'ShaderNodeNewGeometry').outputs['Position'],n.inputs['Vector']); bp=nd(nt,'ShaderNodeBump'); bp.inputs['Distance'].default_value=.25; bp.inputs['Strength'].default_value=.5; nt.links.new(n.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal']); return q
    q=m.copy(); nt=q.node_tree; o=nt.nodes['Material Output']; s=o.inputs[0].links[0].from_socket; g=nd(nt,'ShaderNodeNewGeometry'); x=nd(nt,'ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Normal'],x.inputs[0]); n=nd(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.2; nt.links.new(g.outputs['Position'],n.inputs['Vector']); a=nd(nt,'ShaderNodeMath',operation='MULTIPLY_ADD'); nt.links.new(n.outputs[0],a.inputs[0]); a.inputs[1].default_value=.35; nt.links.new(x.outputs[2],a.inputs[2]); d=nd(nt,'ShaderNodeBsdfDiffuse'); d.inputs[0].default_value=(.8,.84,.9,1); mx=nd(nt,'ShaderNodeMixShader'); nt.links.new(ramp(nt,a.outputs[0],(.6,(0,0,0)),(.72,(1,1,1))),mx.inputs[0]); nt.links.new(s,mx.inputs[1]); nt.links.new(d.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],o.inputs[0]); return q
def snowy(build):
    def f():
        SNOW[0]=True; build(); SNOW[0]=False; done={}
        for o in CUR[0].objects:
            if o.type!='MESH': continue
            for i,m in enumerate(o.data.materials):
                if m and not m.name.startswith('ho'): o.data.materials[i]=done.setdefault(m.name,None) or done.__setitem__(m.name,snowmat(m)) or done[m.name]
    return f
def slab(pts,m,t,edge):
    if SNOW[0]: # vastag hóréteg a tetősíkon, a széleknél kicsit visszahúzva
        c_=sum((Vector(p) for p in pts),Vector())/len(pts); s=quad([tuple(Vector(p)+(c_-Vector(p))*.025+Vector((0,0,.17))) for p in pts],snowmat()); q=s.modifiers.new('s','SOLIDIFY'); q.thickness=t; q.offset=-1; q=s.modifiers.new('b','BEVEL'); q.width=.05; q.segments=3
    o=quad(pts,m); o.data.materials.append(edge); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=t; s.offset=-1; s.material_offset_rim=1
def gable(x0,x1,y0,y1,wh,rh,wall,roof,edge,oh=.45,z0=0):
    ym=(y0+y1)/2; w=z0+wh; t=w+rh
    quad([(x0,y0,z0),(x1,y0,z0),(x1,y0,w),(x0,y0,w)],wall); quad([(x1,y1,z0),(x0,y1,z0),(x0,y1,w),(x1,y1,w)],wall)
    quad([(x1,y0,z0),(x1,y1,z0),(x1,y1,w),(x1,ym,t),(x1,y0,w)],wall); quad([(x0,y1,z0),(x0,y0,z0),(x0,y0,w),(x0,ym,t),(x0,y1,w)],wall)
    dz=oh*rh/(ym-y0); slab([(x0-oh,y0-oh,w-dz),(x1+oh,y0-oh,w-dz),(x1+oh,ym,t),(x0-oh,ym,t)],roof,-.14,edge); slab([(x1+oh,y1+oh,w-dz),(x0-oh,y1+oh,w-dz),(x0-oh,ym,t),(x1+oh,ym,t)],roof,-.14,edge)
def rod(p,q,r,m,v=12):
    p,q=Vector(p),Vector(q); d=q-p; bpy.ops.mesh.primitive_cylinder_add(vertices=v,radius=r,depth=d.length,location=(p+q)/2,rotation=d.to_track_quat('Z','Y').to_euler()); return own(m)
def own(m):
    o=bpy.context.object; o.data.materials.append(m)
    for c in list(o.users_collection): c.objects.unlink(o)
    CUR[0].objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=.6); return o
def cyl(x,y,z,r,h,m,r2=None):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=r,depth=h,location=(x,y,z+h/2))
    else: bpy.ops.mesh.primitive_cone_add(vertices=64,radius1=r,radius2=r2,depth=h,location=(x,y,z+h/2))
    return own(m)
MC={}
def M(n):
    if n not in MC: MC[n]=MATS[n]()
    return MC[n]
def steel():
    m,nt,b=mat('steel'); b.inputs['Metallic'].default_value=.7; b.inputs['Roughness'].default_value=.42; co=nd(nt,'ShaderNodeTexCoord').outputs['Object']; w=nd(nt,'ShaderNodeTexWave',bands_direction='Z'); w.inputs['Scale'].default_value=2.4; nt.links.new(co,w.inputs['Vector'])
    bp=nd(nt,'ShaderNodeBump'); bp.inputs['Strength'].default_value=.55; bp.inputs['Distance'].default_value=.08; nt.links.new(w.outputs[1],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal']); n=nd(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.2; n.inputs['Detail'].default_value=8; nt.links.new(co,n.inputs['Vector']); nt.links.new(ramp(nt,n.outputs[0],(.3,(.4,.41,.42)),(.7,(.7,.72,.74))),b.inputs['Base Color']); return m
P_='white_plaster_02'; T_='clay_roof_tiles_02'; W_='brown_planks_03'; I_='corrugated_iron_02'
MATS=dict(plaster=lambda:pbr('p',P_,.35,(.95,.92,.84),.75,.6,mode='MIX'),tiles=lambda:pbr('t',T_,.27,(.85,.52,.43),.65,1.2),plank=lambda:pbr('pl',W_,.45,(1,.76,.48),.7,1.0),iron=lambda:pbr('i',I_,.2,(.012,.03,.1),.9,1.2,.55,'MIX'),
 brick=lambda:pbr('b',T_,.8,(.75,.4,.32),.7,.5),conc=lambda:pbr('c',P_,.4,(.42,.4,.37),1,.6),steel=steel,red=lambda:pbr('r',W_,.45,(.36,.04,.03),.82,1.0,.65,'MIX'),brown=lambda:pbr('br',T_,.3,(.1,.06,.045),.75,1.1,mode='MIX'),
 panel=lambda:pbr('pn',I_,.12,(.82,.85,.87),.92,.5,.45,'MIX'),tank=lambda:flat((.05,.2,.46),.35,.2),bark=lambda:bark((.13,.085,.055),(.25,.18,.12)),birch=lambda:bark((.72,.7,.65),(.8,.78,.74),1))
BLUE=(.045,.09,.3); WHITE=(.8,.78,.72); GLASS=(.03,.045,.06); WOOD=(.16,.075,.035); DARK=(.014,.013,.012); GREY=(.3,.31,.33)
def bark(c1,c2,b_=0):
    m,nt,b=mat('bark'); co=nd(nt,'ShaderNodeTexCoord').outputs['Object']; mp=nd(nt,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(2,2,9) if b_ else (9,9,1.6); nt.links.new(co,mp.inputs[0]); n=nd(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.4; n.inputs['Detail'].default_value=6; nt.links.new(mp.outputs[0],n.inputs['Vector'])
    st=[(.36,(.06,.05,.045)),(.43,c1),(.7,c2)] if b_ else [(.3,c1),(.7,c2)]; nt.links.new(ramp(nt,n.outputs[0],*st),b.inputs['Base Color']); b.inputs['Roughness'].default_value=.85; bp=nd(nt,'ShaderNodeBump'); bp.inputs['Distance'].default_value=.05; nt.links.new(n.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal']); return m
def window(x,y,z=1.15,w=.8,h=1.15,sh=BLUE):
    W=flat(WHITE,.5); box(x-w/2-.08,y-.05,z-.08,x+w/2+.08,y,z+h+.08,W); box(x-w/2,y-.07,z,x+w/2,y-.05,z+h,flat(GLASS,.08)); box(x-.03,y-.09,z,x+.03,y-.07,z+h,W); box(x-w/2,y-.09,z+h*.62,x+w/2,y-.07,z+h*.62+.05,W); box(x-w/2-.16,y-.12,z-.14,x+w/2+.16,y,z-.08,W)
    if sh:
        for s in(-1,1): q=sorted((x+s*(w/2+.1),x+s*(w/2+.48))); box(q[0],y-.07,z-.04,q[1],y,z+h+.04,flat(sh,.55))
def window2(x,y,z=1.2,w=1.0,h=1.1,sh=BLUE):
    W=flat(WHITE,.5); box(x,y-w/2-.1,z-.1,x+.05,y+w/2+.1,z+h+.1,W); box(x+.05,y-w/2,z,x+.07,y+w/2,z+h,flat(GLASS,.08)); box(x+.07,y-.03,z,x+.09,y+.03,z+h,W)
    if sh:
        for s in(-1,1): box(x,y+s*(w/2+.35)-.22,z-.1,x+.07,y+s*(w/2+.35)+.22,z+h+.1,flat(sh,.55))
def door(x,y,w=.9,h=2.2,z=.0): box(x-w/2-.1,y-.06,z,x+w/2+.1,y,z+h+.1,flat(WHITE,.5)); box(x-w/2,y-.1,z,x+w/2,y-.06,z+h,flat(WOOD))
def chimney(x,y,z0,z1): box(x-.35,y-.32,z0,x+.35,y+.32,z1,M('brick')); box(x-.43,y-.4,z1,x+.43,y+.4,z1+.15,M('conc'))
# ---------- épületek: az origó a bal felső (x,y) mezősarok ----------
def haz():
    x0,x1,y0,y1=.24,7.8,-6.48,-1.28; gable(x0,x1,y0,y1,2.9,2.35,M('plaster'),M('tiles'),flat(WOOD)); box(x0-.045,y0-.045,0,x1+.045,y1+.045,.5,flat(BLUE,.55)); box(x0-.1,y0-1.0,0,x1+.1,y0,.14,M('conc'))
    for t in(.17,.625,.87): window(x0+(x1-x0)*t,y0)
    door(x0+(x1-x0)*.42,y0,z=.14); ym=(y0+y1)/2; window2(x1,ym); box(x1,ym-.25,3.5,x1+.05,ym+.25,4.0,flat(WOOD)); chimney(x0+(x1-x0)*.62,ym+.68,4.2,6.1)
def geppark():
    x0,x1,y0,y1=.32,11.68,-7.0,-.8; gable(x0,x1,y0,y1,3.0,2.0,M('plank'),M('iron'),flat((.05,.08,.2),.5),.45); w=flat(WOOD)
    for i in range(3):
        c=x0+(x1-x0)*(i+.5)/3; h=(x1-x0)/6-.42; box(c-h,y0-.03,0,c+h,y0,2.5,flat(DARK,.9)); box(c-h-.14,y0-.1,0,c-h,y0,2.65,w); box(c+h,y0-.1,0,c+h+.14,y0,2.65,w); box(c-h-.14,y0-.12,2.5,c+h+.14,y0,2.7,w)
    box(x0-.1,y0-.9,-.05,x1+.1,y0,.04,M('conc'))
def silo():
    x,y,r=2.0,-2.15,1.4; cyl(x,y,.15,r,5.1,M('steel')); cyl(x,y,5.25,r+.1,.95,M('steel'),.26); cyl(x,y,6.2,.28,.25,M('steel')); cyl(x,y,-.05,r+.25,.25,M('conc'))
    for z in(1.2,2.3,3.4,4.5): bpy.ops.mesh.primitive_torus_add(major_radius=r+.01,minor_radius=.045,major_segments=64,location=(x,y,z)); own(M('steel'))
    g=flat(GREY,.5,.8)
    for s in(-.2,.2): box(x+r+.1,y-.4+s-.025,.2,x+r+.15,y-.4+s+.025,5.4,g)
    for z in np.arange(.5,5.3,.35): box(x+r+.1,y-.6,z,x+r+.13,y-.2,z+.035,g)
def huto():
    x0,x1,y0,y1=.4,7.6,-7.0,-.5; p=M('panel'); box(x0,y0,0,x1,y1,3.0,p); b=flat((.03,.12,.36),.45); box(x0-.08,y0-.08,2.75,x1+.08,y1+.08,3.2,b); box(x0+.12,y0+.12,3.2,x1-.12,y1-.12,3.22,M('conc'))
    for c in(2.2,5.4): box(c-1.0,y0-.06,.1,c+1.0,y0,2.35,flat((.36,.4,.44),.5)); [box(c-1.0,y0-.08,z,c+1.0,y0-.06,z+.04,flat(GREY,.5)) for z in(.6,1.05,1.5,1.95)]; box(c-1.15,y0-.12,.05,c-1.0,y0,2.5,flat((.6,.45,.03),.5)); box(c+1.0,y0-.12,.05,c+1.15,y0,2.5,flat((.6,.45,.03),.5))
    box(x0,y0-.6,-.05,x1,y0,.1,M('conc'))
    for c in(2.0,5.2): box(c-.7,-3.1,3.2,c+.7,-1.9,4.0,flat((.55,.58,.6),.4,.4)); cyl(c,-2.5,4.0,.45,.06,flat(DARK,.6))
    window2(x1,-2.6,1.4,.9,.8,None)
def viztorony():
    g=flat((.42,.44,.47),.45,.6); L=[(1.0,-1.0),(3.0,-1.0),(3.0,-3.0),(1.0,-3.0)]; t=lambda p,k:(2+(p[0]-2)*k,-2+(p[1]+2)*k)
    for i,p in enumerate(L):
        rod((*p,0),(*t(p,.62),4.3),.085,g); q=L[(i+1)%4]; box(p[0]-.2,p[1]-.2,-.05,p[0]+.2,p[1]+.2,.12,M('conc'))
        for a_,b_,k0,k1 in((0,2.1,1,.815),(2.1,4.2,.815,.63)): rod((*t(p,k0),a_),(*t(q,k1),b_),.03,g,6); rod((*t(q,k0),a_),(*t(p,k1),b_),.03,g,6)
        rod((*t(p,.815),2.1),(*t(q,.815),2.1),.04,g,6)
    cyl(2,-2,4.25,1.55,.1,g); cyl(2,-2,4.35,1.3,1.75,M('tank')); cyl(2,-2,5.0,1.315,.28,flat(WHITE,.4)); cyl(2,-2,6.1,1.4,.75,M('tank'),.1); rod((2,-2,0),(2,-2,4.3),.1,g)
    for i in range(18): n=i/18*6.283; rod((2+1.5*math.cos(n),-2+1.5*math.sin(n),4.35),(2+1.5*math.cos(n),-2+1.5*math.sin(n),4.85),.018,g,5)
    bpy.ops.mesh.primitive_torus_add(major_radius=1.5,minor_radius=.025,location=(2,-2,4.85)); own(g)
def istallo():
    x0,x1,y0,y1=.35,7.65,-7.0,-.9; W=flat(WHITE,.55); gable(x0,x1,y0,y1,2.7,2.3,M('red'),M('brown'),W,.4); ym=(y0+y1)/2
    for x in(x0,x1-.14): box(x,y0-.05,0,x+.14,y0,2.6,W)
    c=4.0; box(c-1.25,y0-.05,0,c+1.25,y0,2.3,W); box(c-1.1,y0-.08,.08,c+1.1,y0-.05,2.15,M('red')); box(c-.05,y0-.1,.08,c+.05,y0-.08,2.15,W)
    for s in(-1,1):
        for u,v in((.1,2.1),(2.1,.1)): rod((c+s*.08,y0-.1,u),(c+s*1.05,y0-.1,v),.05,W,4)
    for x in(1.6,6.4): window(x,y0,1.2,.8,.7,None)
    window2(x1,ym,.9,1.5,1.5,None); box(x1,ym-.5,3.1,x1+.06,ym+.5,4.0,W); box(x1+.06,ym-.4,3.2,x1+.08,ym+.4,3.9,flat(DARK,.8))
def mehes():
    for i,(x,y,c) in enumerate([(.75,-.85,(.72,.48,.06)),(2.5,-.8,(.1,.2,.5)),(.75,-2.6,(.6,.1,.05)),(2.5,-2.55,(.75,.72,.62))]):
        m=flat(c,.6)
        for u in(.06,.88):
            for v in(.06,.88): box(x+u,y-v-.06,0,x+u+.07,y-v,.25,flat(WOOD))
        box(x,y-1.0,.25,x+1.0,y,.75,m); box(x+.03,y-.97,.77,x+.97,y-.03,1.2,m); box(x-.08,y-1.08,1.2,x+1.08,y+.08,1.3,flat((.5,.52,.54),.4,.5)); box(x+.15,y-1.02,.3,x+.85,y-1.0,.37,flat(DARK,.8)); box(x+.05,y-1.2,.25,x+.95,y-1.0,.29,m)
def allomas():
    W=flat((.82,.82,.8),.5); x0,x1,y0,y1=1.35,2.65,-2.65,-1.35
    for x in(x0+.05,x1-.13):
        for y in(y0+.05,y1-.13): box(x,y,0,x+.08,y+.08,.8,W)
    box(x0+.08,y0+.08,.8,x1-.08,y1-.08,1.75,flat((.5,.5,.5)))
    for z in np.arange(.8,1.72,.12): box(x0,y0,z,x1,y1,z+.07,W)
    box(x0-.15,y0-.15,1.78,x1+.15,y1+.15,1.88,W); g=flat(GREY,.4,.7); rod((3.0,-1.2,0),(3.0,-1.2,4.4),.05,g); rod((2.55,-1.2,4.2),(3.45,-1.2,4.2),.025,g)
    for k in range(3): n=k*2.094; p=(2.55+.28*math.cos(n),-1.2+.28*math.sin(n),4.4); rod((2.55,-1.2,4.4),p,.015,g,6); bpy.ops.mesh.primitive_uv_sphere_add(radius=.09,location=p); own(flat((.6,.06,.04),.4))
    rod((2.55,-1.2,4.2),(2.55,-1.2,4.42),.02,g); box(3.15,-1.22,4.3,3.75,-1.18,4.45,flat((.6,.06,.04),.4)); rod((3.45,-1.2,4.2),(3.45,-1.2,4.4),.02,g); box(3.04,-1.5,2.4,3.1,-.9,2.85,flat((.02,.03,.09),.15))
def church():
    p,t=M('plaster'),M('tiles'); gable(1.1,3.75,-2.95,-1.25,1.75,1.25,p,t,flat(WOOD),.12); box(.15,-2.75,0,1.45,-1.45,3.9,p); box(.08,-2.82,3.85,1.52,-1.38,4.0,flat(WHITE)); g=flat((.12,.3,.25),.45,.3)
    b=[(.05,-2.85),(1.55,-2.85),(1.55,-1.35),(.05,-1.35)]
    for i in range(4): quad([(*b[i],4.0),(*b[(i+1)%4],4.0),(.8,-2.1,6.3)],g)
    au=flat((.8,.5,.1),.3,.9); rod((.8,-2.1,6.2),(.8,-2.1,6.95),.03,au); rod((.62,-2.1,6.7),(.98,-2.1,6.7),.03,au); d=flat(DARK,.5)
    box(.62,-2.8,2.7,.98,-2.75,3.35,d); box(1.45,-2.28,2.7,1.5,-1.92,3.35,d); box(.55,-2.8,0,1.05,-2.75,1.0,flat(WOOD))
    for x in(1.95,2.6,3.25): box(x-.12,-3.0,.6,x+.12,-2.95,1.3,d)
ROOFC=[None,(.3,.07,.05),(.075,.08,.1),(.55,.24,.1),(.17,.08,.055),(.1,.07,.055)]; WALLC=[(.86,.78,.6),(.74,.5,.18),(.5,.58,.66),(.72,.38,.24),(.4,.52,.28),(.85,.82,.76)]
def house(v): # valós méretben épül, a jelenet kicsinyíti
    w=6.4 if v%2 else 5.6; x0,y0,y1=.5,-6.5,-1.1; h=2.5+(v%3)*.45; wall=pbr('hw',P_,.35,WALLC[v],.85,.6,mode='MIX'); roof=pbr('hr',T_,.27,ROOFC[v] or (.85,.52,.43),.72 if v else .65,1.1,mode='MIX' if v else 'MULTIPLY'); gable(x0,x0+w,y0,y1,h,2.2,wall,roof,flat(WOOD),.35); sh=[BLUE,(.05,.16,.08),None,(.25,.08,.05),WOOD,(.07,.12,.2)][v]
    for t in(.2,.8): window(x0+w*t,y0,1.0,.9,1.2,sh)
    door(x0+w*.5,y0,.95,2.1); window2(x0+w,(y0+y1)/2,1.0,1.0,1.2,sh); chimney(x0+w*(.3 if v%2 else .7),(y0+y1)/2+.7,h+1.0,h+3.0); box(x0-.05,y0-.05,0,x0+w+.05,y1+.05,.35,M('conc'))
def bridge(axis):
    r=random.Random(3); n=12
    def b(u0,v0,z0,u1,v1,z1,m): # u: az út iránya, v: keresztben
        if axis=='x': box(u0*U,-v1*U,z0,u1*U,-v0*U,z1,m)
        else: box(v0*U,-u1*U,z0,v1*U,-u0*U,z1,m)
    ms=[pbr('dk%d'%i,W_,.5,(.75+i*.12,.62+i*.1,.46+i*.07),.8,1.0) for i in range(3)]; pk=[r.randrange(3) for _ in range(n)]
    for i in range(-5,n+5): b(i/n+.006,.16,.0,(i+1)/n-.006,.84,.09,ms[pk[i%n]])
    for v in(.17,.81): b(-.4,v,.09,1.4,v+.03,.2,ms[0])
    for v in(.17,.82): b(-.4,v,-.5,1.4,v+.02,0,flat((.07,.045,.03)))
# ---------- fák ----------
def load(asset,names):
    old=set(bpy.data.images)
    with bpy.data.libraries.load(f'{A}/{asset}/{asset}.blend',link=False) as (s,t): t.objects=[n for n in s.objects if n in names]
    for im in set(bpy.data.images)-old:
        if im.source=='FILE': im.filepath=f'{A}/{asset}/textures/'+os.path.basename(im.filepath.replace('\\','/'))
    r=[o for o in t.objects if o]
    for o in r: SRC.objects.link(o); o.location=(0,0,0)
    return r
def scatter(obj,pts,rot,scl):
    if not len(pts): return
    me=bpy.data.meshes.new('s'); me.vertices.add(len(pts)); me.vertices.foreach_set('co',np.asarray(pts,np.float32).ravel()); me.attributes.new('rot','FLOAT_VECTOR','POINT').data.foreach_set('vector',np.asarray(rot,np.float32).ravel()); me.attributes.new('scl','FLOAT','POINT').data.foreach_set('value',np.asarray(scl,np.float32))
    o=link(bpy.data.objects.new('s',me)); g=bpy.data.node_groups.new('s','GeometryNodeTree')
    for io in('INPUT','OUTPUT'): g.interface.new_socket('Geometry',in_out=io,socket_type='NodeSocketGeometry')
    N_=g.nodes.new; gi,go,ip,oi,ar,as_=[N_(t) for t in('NodeGroupInput','NodeGroupOutput','GeometryNodeInstanceOnPoints','GeometryNodeObjectInfo','GeometryNodeInputNamedAttribute','GeometryNodeInputNamedAttribute')]
    oi.inputs['Object'].default_value=obj; oi.inputs['As Instance'].default_value=True; ar.data_type='FLOAT_VECTOR'; ar.inputs[0].default_value='rot'; as_.data_type='FLOAT'; as_.inputs[0].default_value='scl'; l=g.links
    l.new(gi.outputs[0],ip.inputs['Points']); l.new(oi.outputs['Geometry'],ip.inputs['Instance']); l.new(ar.outputs[0],ip.inputs['Rotation']); l.new(as_.outputs[0],ip.inputs['Scale']); l.new(ip.outputs[0],go.inputs[0]); o.modifiers.new('g','NODES').node_group=g; return o
def leafmat(c1,c2,tr=.4):
    m,nt,b=mat('leaf'); c=ramp(nt,nd(nt,'ShaderNodeObjectInfo').outputs['Random'],(0,c1),(1,c2)); nt.links.new(c,b.inputs['Base Color']); b.inputs['Roughness'].default_value=.55; t=nd(nt,'ShaderNodeBsdfTranslucent'); nt.links.new(c,t.inputs[0]); x=nd(nt,'ShaderNodeMixShader'); x.inputs[0].default_value=tr; nt.links.new(b.outputs[0],x.inputs[1]); nt.links.new(t.outputs[0],x.inputs[2]); nt.links.new(x.outputs[0],nt.nodes['Material Output'].inputs[0]); return m
LEAF={'oak':{'tavasz':((.12,.25,.03),(.24,.38,.06)),'nyar':((.055,.15,.022),(.12,.245,.042)),'osz':((.42,.13,.02),(.55,.29,.04))},'birch':{'tavasz':((.17,.3,.05),(.3,.42,.09)),'nyar':((.1,.2,.035),(.19,.31,.065)),'osz':((.55,.36,.04),(.68,.5,.09))}}
LS=[]
def limb(p,q,r0,r1,m,rs):
    p,q=np.array(p,float),np.array(q,float); L=np.linalg.norm(q-p); n=5; pts=[p+(q-p)*t+(rs.normal(0,.035*L,3) if 0<t<1 else 0)+np.array([0,0,.1*L*math.sin(t*3.14)]) for t in np.linspace(0,1,n)]
    for i in range(n-1): 
        a_=r0+(r1-r0)*i/(n-1); b_=r0+(r1-r0)*(i+1)/(n-1); d=Vector(pts[i+1]-pts[i]); bpy.ops.mesh.primitive_cone_add(vertices=10,radius1=a_,radius2=b_,depth=d.length*1.06,location=Vector((pts[i]+pts[i+1])/2),rotation=d.to_track_quat('Z','Y').to_euler()); own(m)
    return pts
def broad(kind,seed,season):
    rs=np.random.default_rng(seed); birch=kind=='birch'; H=6.9 if birch else 6.5; R=1.4 if birch else 2.25; cz=H*.6 if birch else H*.57; rz=H*.4 if birch else H*.4; bk=M('birch' if birch else 'bark'); c0=np.array([0,0,cz])
    tr=limb((0,0,-.1),(rs.normal(0,.12),rs.normal(0,.12),H*(.86 if birch else .6)),.12 if birch else .24,.03 if birch else .13,bk,rs); lumps=[]
    for i in range(26 if birch else 24):
        an=i*2.4+rs.normal(0,.3); u=rs.uniform(-.75,.95); r=math.sqrt(1-u*u*.9)*rs.uniform(.6,.85); c=c0+np.array([math.cos(an)*r*R,math.sin(an)*r*R,u*rz*.85]); lumps.append((c,rs.uniform(.55,.85)*(.75 if birch else 1.12)))
        s=max((q for q in tr if q[2]<c[2]-.25),key=lambda q:q[2],default=tr[1]); pt=limb(s,c,.028 if birch else .07,.01,M('bark') if birch else bk,rs)
        for _ in range(3): limb(pt[3],c+rs.normal(0,.45,3),.016,.005,M('bark'),rs)
    if season=='tel': return
    if not LS: LS.extend(load('tree_small_02',['tree_small_02_leaves_a_LOD1','tree_small_02_leaves_b_LOD1','tree_small_02_leaves_c_LOD1']))
    m=leafmat(*LEAF[kind][season])
    k=150 if birch else 230; P=[]
    for c,r in lumps: d=rs.normal(0,1,(k,3)); d/=np.linalg.norm(d,axis=1)[:,None]; P.append(c+d*(r*rs.uniform(.45,1.05,k)**.6)[:,None]*np.array([1,1,.8]))
    P=np.concatenate(P); rot=np.stack([rs.normal(0,.7,len(P)),rs.normal(0,.7,len(P)),rs.random(len(P))*6.283],-1); pk=rs.integers(0,3,len(P)); sz=rs.uniform(1.15,1.8,len(P))*(.85 if birch else 1)
    for i,o in enumerate(LS):
        o.data.materials.clear(); o.data.materials.append(m); scatter(o,P[pk==i],rot[pk==i],sz[pk==i])
FI={}
def fir(v,snow):
    nm='fir_sapling_medium_%s_LOD0'%'ab'[v]
    if nm not in FI:
        FI[nm]=load('fir_sapling_medium',[nm])[0]
        for m in FI[nm].data.materials:
            if 'twigs' in m.name and 'fixed' not in m:
                m['fixed']=1; nt=m.node_tree
                for l in list(nt.links):
                    if l.to_socket.name in('Base Color','Color') and l.to_node.type in('BSDF_PRINCIPLED','BSDF_TRANSLUCENT'):
                        h=nd(nt,'ShaderNodeHueSaturation'); h.inputs['Value'].default_value=1.5; h.inputs['Saturation'].default_value=1.1; h.inputs['Hue'].default_value=.525; s,d=l.from_socket,l.to_socket; nt.links.new(s,h.inputs['Color']); x=mix(nt,0.0,h.outputs[0],(.85,.89,.95)); mx=x.node; g=nd(nt,'ShaderNodeNewGeometry'); sp=nd(nt,'ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['True Normal'],sp.inputs[0]); ab=nd(nt,'ShaderNodeMath',operation='ABSOLUTE'); nt.links.new(sp.outputs[2],ab.inputs[0]); mu=nd(nt,'ShaderNodeMath',operation='MULTIPLY'); mu.name='snow'; nt.links.new(ab.outputs[0],mu.inputs[0]); mu.inputs[1].default_value=0; nt.links.new(mu.outputs[0],mx.inputs[0]); nt.links.new(x,d)
    for m in FI[nm].data.materials:
        for n in m.node_tree.nodes:
            if n.name.startswith('snow'): n.inputs[1].default_value=.8 if snow else 0
    for i,(r,s) in enumerate([(0,1),(2.1,.94),(4.2,.88)]): scatter(FI[nm],[(0,0,-.05)],[(0,0,r+v)],[s*(.86 if v==0 else .84)])
# ---------- fű, talaj: 8×8 mezőnként ismétlődik ----------
PER=8*U; rng=np.random.default_rng(5)
def fftnoise(n,beta,seed):
    r=np.random.default_rng(seed); f=np.fft.fftfreq(n)*n; k=np.hypot(*np.meshgrid(f,f)); k[0,0]=1; z=np.fft.ifft2(np.fft.fft2(r.normal(size=(n,n)))*k**(-beta/2)*(k>0)).real; z-=z.min(); return (z/z.max()).astype(np.float32)
NOI={}
def noi(beta,seed):
    if (beta,seed) not in NOI:
        z=fftnoise(1024,beta,seed); im=bpy.data.images.new('n',1024,1024,float_buffer=True,is_data=True); px=np.ones((1024,1024,4),np.float32); px[...,:3]=z[...,None]; im.pixels.foreach_set(px.ravel()); im.pack(); NOI[(beta,seed)]=(z,im)
    return NOI[(beta,seed)]
def nz(nt,beta,seed,rep=1):
    g=nd(nt,'ShaderNodeNewGeometry').outputs['Position']; t=nd(nt,'ShaderNodeTexImage',image=noi(beta,seed)[1]); nt.links.new(scale(nt,g,rep/PER),t.inputs[0]); return t.outputs[0]
def gpos(nt,rep): return scale(nt,nd(nt,'ShaderNodeNewGeometry').outputs['Position'],rep/PER)
def hz(X,Y,beta,seed): z=noi(beta,seed)[0]; return z[(np.floor(Y/PER*1024).astype(int))%1024,(np.floor(X/PER*1024).astype(int))%1024]
X0,X1,Y0,Y1=-4,68,-36,36 # a kép ezt a világrészt látja (Y a világ szerint)
def plane(m,hf=None,step=.12):
    x=np.arange(X0,X1+step,step); y=np.arange(Y0,Y1+step,step); X,Y=np.meshgrid(x,y); Z=hf(X,Y) if hf else np.zeros_like(X); h,w=X.shape; idx=np.arange(h*w).reshape(h,w); me=bpy.data.meshes.new('pl')
    f=np.stack([idx[:-1,:-1],idx[:-1,1:],idx[1:,1:],idx[1:,:-1]],-1).reshape(-1,4); me.vertices.add(h*w); me.vertices.foreach_set('co',np.stack([X,Y,Z],-1).astype(np.float32).ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index',f.ravel().astype(np.int32)); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.arange(0,f.size,4,dtype=np.int32)); me.update(); me.shade_smooth(); me.materials.append(m); link(bpy.data.objects.new('pl',me))
def groundmat(col,bumpasset='farm_soil',bs=.8,rough=.95):
    m,nt,b=mat('g'); nt.links.new(col(nt),b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough; b.inputs['Specular IOR Level'].default_value=.15; bp=nd(nt,'ShaderNodeBump'); bp.inputs['Strength'].default_value=bs; bp.inputs['Distance'].default_value=.12; nt.links.new(tex(nt,bumpasset+'/Displacement',gpos(nt,9),True),bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal']); return m
def tuft(n,h,sp,w,c1,c2,seed=1,flower=None):
    r=random.Random(seed); v,f,mi=[],[],[]
    for q in range(n):
        an=r.random()*6.283; le=r.uniform(.15,.6)*h*.6; bx,by=r.gauss(0,sp),r.gauss(0,sp); hh=h*r.uniform(.7,1.1); ca,sa=math.cos(an),math.sin(an); k=len(v)
        for t in(0,.4,.75,1): ww=w*(1-t)**.6*.5+.0008; x,y,z=bx+ca*le*t*t,by+sa*le*t*t,hh*(t-.18*t*t); v+=[(x-sa*ww,y+ca*ww,z),(x+sa*ww,y-ca*ww,z)]
        for j in range(3): f.append((k+2*j,k+2*j+1,k+2*j+3,k+2*j+2)); mi.append(0)
        if flower and q<4: k=len(v); s=.055; v+=[(x-s,y-s,z),(x+s,y-s,z+.01),(x+s,y+s,z),(x-s,y+s,z+.01)]; f.append((k,k+1,k+2,k+3)); mi.append(1)
    me=bpy.data.meshes.new('tuft'); me.from_pydata(v,[],f); me.materials.append(leafmat(c1,c2,.35))
    if flower: me.materials.append(flat(flower,.7)); me.polygons.foreach_set('material_index',mi)
    o=bpy.data.objects.new('tuft',me); SRC.objects.link(o); return o
def per(n,o,smin,smax,keep=None,tilt=.1,zf=None,rows=None):
    x,y=rng.uniform(0,PER,n),rng.uniform(0,PER,n)
    if rows: y=(np.floor(y/rows)+.5)*rows+rng.normal(0,.05,n)
    if keep is not None: k=keep(x,y); x,y=x[k],y[k]
    n=len(x); r=np.stack([rng.normal(0,tilt,n),rng.normal(0,tilt,n),rng.random(n)*6.283],-1); s=rng.uniform(smin,smax,n); P,Rr,Ss=[],[],[]
    for i in range(-1,3):
        for j in range(-2,2):
            X,Y=x+i*PER,y+j*PER; q=(X-Y*-1>-3)&(X+Y<67)&(X-Y>-3)&(X-Y<67)&(X>X0)&(X<X1); P.append(np.stack([X,Y,(zf(X,Y) if zf else 0*X)-.015],-1)[q]); Rr.append(r[q]); Ss.append(s[q])
    scatter(o,np.concatenate(P),np.concatenate(Rr),np.concatenate(Ss))
GR={'tavasz':(((.06,.125,.016),(.1,.175,.026),(.15,.2,.04)),((.065,.15,.018),(.12,.225,.035)),((.17,.24,.06),(.28,.31,.11))),
 'nyar':(((.055,.11,.016),(.085,.15,.024),(.14,.17,.038)),((.055,.125,.016),(.105,.19,.03)),((.16,.19,.05),(.3,.29,.11))),
 'osz':(((.13,.12,.03),(.19,.165,.045),(.25,.2,.07)),((.13,.14,.03),(.24,.21,.06)),((.3,.24,.09),(.42,.34,.15))),
 'tel':(((.14,.125,.06),(.19,.17,.085),(.24,.21,.12)),((.15,.145,.07),(.26,.23,.12)),((.3,.26,.15),(.42,.37,.23)))}
def grass(s):
    b,t1,t2=GR[s]; hf=lambda X,Y:hz(X,Y,2.6,3)*.5
    plane(groundmat(lambda nt:mix(nt,.5,mix(nt,.75,tex(nt,'leafy_grass/Diffuse',gpos(nt,9)),ramp(nt,nz(nt,2.4,1),(.32,b[0]),(.5,b[1]),(.68,b[2]))),ramp(nt,nz(nt,1.6,2),(.3,(.4,.4,.4)),(.7,(1,1,1))),'MULTIPLY')),hf,.25)
    for i in range(2): per(24000,tuft(14,.13,.09,.022,*t1,seed=i),.6,1.3,zf=hf)
    per(12000,tuft(12,.2,.07,.022,*t1,seed=4),.6,1.3,lambda x,y:rng.random(len(x))<np.clip((hz(x,y,2.0,6)-.4)*5,.05,1),zf=hf); per(3600,tuft(9,.3,.05,.022,*t2,seed=5),.6,1.2,lambda x,y:rng.random(len(x))<np.clip((hz(x,y,2.0,7)-.45)*6,.03,1),zf=hf)
def soil(k):
    F=5; w=2*math.pi/(U/F); r=np.random.default_rng(2)
    c={'raw':((.09,.062,.032),(.15,.11,.06)),'till':((.05,.028,.015),(.09,.054,.03)),'crop':((.075,.045,.024),(.12,.077,.043)),'stub':((.24,.17,.08),(.36,.27,.13))}[k]; am={'raw':.02,'till':.13,'crop':.055,'stub':.05}[k]
    hf=lambda X,Y:np.sin(Y*w-1.57)*am+(hz(X,Y,1.4,8)-.5)*(.5 if k=='till' else .22)
    plane(groundmat(lambda nt:mix(nt,.75,tex(nt,'farm_soil/Diffuse',gpos(nt,10)),ramp(nt,nz(nt,2.0,9),(.35,c[0]),(.65,c[1]))),bs=1.0),hf,.08)
    if k=='raw': per(2600,tuft(10,.2,.06,.03,(.1,.17,.03),(.2,.24,.06)),.5,1.4,lambda x,y:rng.random(len(x))<np.clip((hz(x,y,2.0,10)-.42)*4,.04,1),zf=hf)
    if k=='stub': per(26000,tuft(7,.17,.035,.018,(.42,.3,.11),(.62,.48,.21)),.7,1.2,zf=hf,tilt=.15,rows=U/F/2)
def road(): plane(groundmat(lambda nt:mix(nt,.72,tex(nt,'gravelly_sand/Diffuse',gpos(nt,8)),ramp(nt,nz(nt,2.0,12),(.35,(.17,.125,.07)),(.65,(.27,.21,.125)))),'gravelly_sand',.7),lambda X,Y:hz(X,Y,2.0,13)*.12)
def snow(): plane(groundmat(lambda nt:mix(nt,.8,ramp(nt,nz(nt,2.0,14),(.3,(.72,.77,.85)),(.7,(.88,.9,.93))),(.9,.92,.95)),bs=.12,rough=.7),lambda X,Y:hz(X,Y,2.4,15)*.7); per(700,tuft(8,.3,.05,.02,(.3,.26,.15),(.42,.37,.23)),.6,1.1)
def water():
    m,nt,b=mat('w'); nt.links.new(ramp(nt,nz(nt,2.4,16),(.3,(.012,.035,.03)),(.7,(.03,.06,.045))),b.inputs['Base Color']); b.inputs['Roughness'].default_value=.12; b.inputs['IOR'].default_value=1.33
    plane(m,lambda X,Y:(hz(X,Y,2.9,17)-.5)*.27,.06)
def ice(): m,nt,b=mat('ice'); nt.links.new(ramp(nt,nz(nt,1.8,18),(.35,(.42,.55,.64)),(.65,(.68,.77,.83))),b.inputs['Base Color']); b.inputs['Roughness'].default_value=.3; plane(m)
def stamp(k):
    if k=='nad': 
        for i,(c1,c2) in enumerate([((.1,.16,.03),(.2,.24,.07)),((.24,.21,.08),(.34,.29,.12))]): n=34; scatter(tuft(6,1.25,.06,.04,c1,c2,seed=i),np.stack([rng.normal(0,.42,n),rng.normal(0,.3,n),np.zeros(n)],-1),np.stack([rng.normal(0,.1,n),rng.normal(0,.1,n),rng.random(n)*6.28],-1),rng.uniform(.55,1.05,n))
    else:
        fl={'virag0':(.75,.05,.03),'virag1':(.8,.77,.7),'virag2':(.75,.5,.03),'bokor':None}[k]; n=60 if fl else 90; scatter(tuft(12,.3,.07,.025,(.07,.15,.02),(.13,.23,.04),seed=9,flower=fl),np.stack([rng.normal(0,.7,n),rng.normal(0,.7,n),np.zeros(n)],-1),np.stack([rng.normal(0,.1,n),rng.normal(0,.1,n),rng.random(n)*6.28],-1),rng.uniform(.5,1.1,n)*(1 if fl else 1.5))
# ---------- fény, kamera, renderelés ----------
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; sky=w.node_tree.nodes.new('ShaderNodeTexSky'); sky.sky_type='NISHITA'; sky.sun_disc=False; sky.sun_elevation=math.radians(40); w.node_tree.links.new(sky.outputs[0],w.node_tree.nodes['Background'].inputs[0]); w.node_tree.nodes['Background'].inputs[1].default_value=.3
sun=bpy.data.lights.new('sun','SUN'); sun.energy=4.8; sun.angle=.012; sun.color=(1,.94,.84); so=bpy.data.objects.new('sun',sun); ROOT.objects.link(so); so.rotation_euler=Vector((-.38,-1.0,.92)).to_track_quat('Z','Y').to_euler()
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.clip_end=1000; co=bpy.data.objects.new('c',cam); ROOT.objects.link(co); sc.camera=co; DIR=Vector((1,-1,math.sqrt(2)*math.tan(math.radians(30)))).normalized(); co.rotation_euler=DIR.to_track_quat('Z','Y').to_euler(); Rv=Vector((1,1,0)).normalized(); Uv=DIR.cross(Rv).normalized()
sc.render.engine='CYCLES'; pr=bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type='METAL'; pr.get_devices()
for q in pr.devices: q.use=q.type=='METAL'
c=sc.cycles; c.device='GPU'; c.samples=SPP; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=5; c.transparent_max_bounces=20; c.caustics_reflective=c.caustics_refractive=False; sc.render.use_persistent_data=False
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.62; sc.render.image_settings.file_format='WEBP'; sc.render.image_settings.color_mode='RGBA'; sc.render.film_transparent=True; sc.render.image_settings.quality=88
def shoot(name,ox,oy,w,h,dens=DENS): # ox, oy: az origó helye a képen, játékegységben
    sc.render.resolution_x,sc.render.resolution_y,sc.render.resolution_percentage=round(w*dens),round(h*dens),100; cam.ortho_scale=max(w,h)*MU; co.location=DIR*300+Rv*(w/2-ox)*MU-Uv*(h/2-oy)*MU; sc.render.filepath=f'{OUT}/{name}.webp'; bpy.ops.render.render(write_still=True); print('KESZ',name,flush=True)
def fresh():
    c=bpy.data.collections.new('job'); ROOT.children.link(c); CUR[0]=c; return c
def clear(c):
    for o in list(c.objects): bpy.data.objects.remove(o,do_unlink=True)
    bpy.data.collections.remove(c); CUR[0]=ROOT; bpy.ops.outliner.orphans_purge(do_recursive=False) if False else None
def defog(p):
    im=bpy.data.images.load(p); n=len(im.pixels); a=np.empty(n,np.float32); im.pixels.foreach_get(a); a=a.reshape(-1,4); a[:,:3]=(.03,.045,.05); a[:,3]=np.clip((a[:,3]-.16)/.6,0,1); im.pixels.foreach_set(a.ravel()); im.file_format='WEBP'; im.save(filepath=p,quality=85); bpy.data.images.remove(im)
def shadow(name,ox,oy,w,h): # csak az árnyék, külön képen
    job=CUR[0]
    for o in job.objects: o.visible_camera=False
    bpy.ops.mesh.primitive_plane_add(size=120); p=bpy.context.object; p.is_shadow_catcher=True; shoot(name,ox,oy,w,h,1.5); defog(f'{OUT}/{name}.webp'); bpy.data.objects.remove(p,do_unlink=True)
    for o in job.objects: o.visible_camera=True
def shrink(k,ax=0,ay=0):
    e=bpy.data.objects.new('e',None); link(e); e.scale=(k,k,k); e.location=(ax,ay,0)
    for o in CUR[0].objects:
        if o!=e: o.parent=e
    bpy.context.view_layer.update()
# név: (építő, keret ox,oy,w,h, árnyékkeret, bélyegkép)
BLD={'haz':(haz,(78,66,160,136),2,2),'geppark':(geppark,(78,58,192,146),3,2),'silo':(silo,(36,72,72,108),1,1),'huto':(huto,(78,54,160,124),2,2),'viztorony':(viztorony,(40,78,80,114),1,1),'istallo':(istallo,(78,62,160,132),2,2),'mehes':(mehes,(38,22,76,58),1,1),'allomas':(allomas,(38,56,80,92),1,1),'church':(church,(38,76,80,112),1,1)}
def job(n,build,fr,sh=None,thumb=None,k=None):
    if not (want(n) or (sh and want(n+'_a')) ): return
    c=fresh(); build()
    if k: shrink(*k)
    if want(n): shoot(n,*fr)
    if thumb and want(n):
        w_,d_=thumb; s=max(fr[2],fr[3]*4/3)*1.04; shoot('shot_'+n,fr[0]+(s-fr[2])/2,fr[1]+(s*.75-fr[3])/2,s,s*.75,192/s)
    if sh and want(n+'_a'): shadow(n+'_a',*sh)
    clear(c)
for n,(f,fr,w_,d_) in BLD.items(): job(n,f,fr,(fr[0],fr[1]+40,fr[2]+110,fr[3]+40),None if n=='church' else (w_,d_))
for n,(f,fr,w_,d_) in BLD.items(): job(n+'_ho',snowy(f),fr)
for v in range(6): job('h%d_ho'%v,snowy(lambda v=v:house(v)),(36,44,72,80),None,None,(.535,.0,.0))
for v in range(6): job('h%d'%v,lambda v=v:house(v),(36,44,72,80),(36,70,130,106),None,(.535,.0,.0))
for ax in 'xy': job('hid_'+ax,lambda ax=ax:bridge(ax),(54,24,108,68))
SE=['tavasz','nyar','osz','tel']; TF=(48,92,96,100); TS=(30,86,150,100)
for v in range(2):
    job('fenyo%d'%v,lambda v=v:fir(v,False),TF,TS); job('fenyo%d_ho'%v,lambda v=v:fir(v,True),TF)
for kind,nm,cnt in(('oak','lomb',3),('birch','nyir',2)):
    for v in range(cnt):
        for s in SE: job(f'{nm}{v}_{s}',lambda:broad(kind,10+v+(40 if kind=='birch' else 0),s),TF,TS if s in('nyar','tel') else None)
CELL=(0,0,512,256)
for s in SE: job('fu_'+s,lambda s=s:grass(s),CELL)
for k in('raw','till','crop','stub'): job('fold_'+k,lambda k=k:soil(k),CELL)
job('ut',road,CELL); job('viz',water,CELL); job('jeg',ice,CELL); job('ho',snow,CELL)
job('nad',lambda:stamp('nad'),(20,18,40,26))
for k in('virag0','virag1','virag2','bokor'): job(k,lambda k=k:stamp(k),(30,16,60,32))
print('VEGE')
