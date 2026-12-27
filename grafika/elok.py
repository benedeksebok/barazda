# Növények, állatok, gépek és kerítés képei a web/gfx mappába. Ugyanúgy futtatható, mint a render.py, amelynek a fényeit és eszközeit használja.
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'render.py'),encoding='utf8').read())
TMP=f'{OUT}/_tmp_{os.getpid()}.png'
# ---------- képek összerakása: tárgy + letisztított árnyék ----------
def raw(ox,oy,w,h,dens,spp):
    st=sc.render.image_settings; st.file_format='PNG'; st.color_mode='RGBA'; c.samples=spp
    W,H=round(w*dens),round(h*dens); sc.render.resolution_x,sc.render.resolution_y,sc.render.resolution_percentage=W,H,100; cam.ortho_scale=max(w,h)*MU; co.location=DIR*300+Rv*(w/2-ox)*MU-Uv*(h/2-oy)*MU; sc.render.filepath=TMP; bpy.ops.render.render(write_still=True)
    im=bpy.data.images.load(TMP); p=np.empty(W*H*4,np.float32); im.pixels.foreach_get(p); bpy.data.images.remove(im); os.remove(TMP); return p.reshape(H,W,4)[::-1].copy()
def combo(ox,oy,w,h,catch,dens=DENS,cut=.16,top=.5):
    o=raw(ox,oy,w,h,dens,SPP); hid=[q for q in CUR[0].objects if q.visible_camera]
    for q in hid: q.visible_camera=False
    ins=[q for cc in KIDS for q in cc.objects]
    for q in ins: q.visible_camera=False
    p=catch(); p.is_shadow_catcher=True; s=raw(ox,oy,w,h,dens,max(12,SPP//2)); bpy.data.objects.remove(p,do_unlink=True)
    for q in hid+ins: q.visible_camera=True
    a=np.clip((s[...,3]-cut)/(.76-cut),0,1)*top; oa=o[...,3]; r=oa+(1-oa)*a; q=np.zeros_like(o); q[...,3]=r; q[...,:3]=(o[...,:3]*oa[...,None]+np.array([.03,.045,.05])*(a*(1-oa))[...,None])/np.maximum(r,1e-4)[...,None]; return q
def save(name,a,q=88):
    H,W=a.shape[:2]; im=bpy.data.images.new(name,W,H,alpha=True); im.pixels.foreach_set(a[::-1].astype(np.float32).ravel()); im.file_format='WEBP'; im.filepath_raw=f'{OUT}/{name}.webp'; im.save(filepath=f'{OUT}/{name}.webp',quality=q); bpy.data.images.remove(im); print('KESZ',name,flush=True)
def plane_big(): bpy.ops.mesh.primitive_plane_add(size=500); return bpy.context.object
def plane_tile(): return quad([(-.02,-4.02,0),(4.02,-4.02,0),(4.02,.02,0),(-.02,.02,0)],flat((.5,.5,.5)))
KIDS=[]
# ---------- hálóépítő ----------
class MB:
    def __init__(s,*mats): s.v=[]; s.f=[]; s.m=[]; s.mats=mats
    def face(s,pts,m=0): k=len(s.v); s.v+=[tuple(map(float,p)) for p in pts]; s.f.append(tuple(range(k,k+len(pts)))); s.m.append(m)
    def blade(s,p,az,L,w,e0,e1,m=0,n=5,broad=False): # ívelt levél: az irányba indul, az emelkedés e0-ról e1-re változik
        p=np.array(p,float); d=np.array([math.cos(az),math.sin(az),0]); sd=np.array([-math.sin(az),math.cos(az),0]); k=len(s.v)
        for i in range(n+1):
            t=i/n; ww=w*.5*((math.sin(min(1,t*1.15+.06)*math.pi)**.8 if t<.86 else .3*(1-t)*4) if broad else (1-t)**.6*min(1,.5+3*t))+.001; s.v+=[tuple(p-sd*ww),tuple(p+sd*ww)]; e=e0+(e1-e0)*t; p=p+(d*math.cos(e)+np.array([0,0,1])*math.sin(e))*L/n
        for i in range(n): s.f.append((k+2*i,k+2*i+1,k+2*i+3,k+2*i+2)); s.m.append(m)
    def stem(s,p,q,r,m=0,r2=None,k=6):
        p,q=np.array(p,float),np.array(q,float); d=(q-p)/max(1e-6,np.linalg.norm(q-p)); a=np.cross(d,[0,0,1] if abs(d[2])<.9 else [1,0,0]); a/=np.linalg.norm(a); b=np.cross(d,a); n=len(s.v); r2=r if r2 is None else r2
        for P,R in((p,r),(q,r2)): s.v+=[tuple(P+(a*math.cos(i/k*6.2832)+b*math.sin(i/k*6.2832))*R) for i in range(k)]
        for i in range(k): s.f.append((n+i,n+(i+1)%k,n+k+(i+1)%k,n+k+i)); s.m.append(m)
        s.f+=[tuple(range(n+k-1,n-1,-1)),tuple(range(n+k,n+2*k))]; s.m+=[m,m]
    def ball(s,p,r,m=0,nu=10,nv=7,stripe=None):
        r=(r,)*3 if not hasattr(r,'__len__') else r; n=len(s.v)
        for j in range(nv+1):
            t=math.pi*j/nv
            for i in range(nu): a=i/nu*6.2832; s.v.append((p[0]+r[0]*math.sin(t)*math.cos(a),p[1]+r[1]*math.sin(t)*math.sin(a),p[2]+r[2]*math.cos(t)))
        for j in range(nv):
            for i in range(nu): q=(n+j*nu+i,n+(j+1)*nu+i,n+(j+1)*nu+(i+1)%nu,n+j*nu+(i+1)%nu); s.f.append(q); s.m.append(stripe if stripe is not None and i%4==0 else m)
    def obox(s,c0,ax,ay,az,m=0):
        c0,ax,ay,az=[np.array(q,float) for q in(c0,ax,ay,az)]; P=lambda i,j,k:c0+ax*i+ay*j+az*k
        for f in([(-1,-1,-1),(-1,1,-1),(1,1,-1),(1,-1,-1)],[(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)],[(-1,-1,-1),(1,-1,-1),(1,-1,1),(-1,-1,1)],[(1,1,-1),(-1,1,-1),(-1,1,1),(1,1,1)],[(1,-1,-1),(1,1,-1),(1,1,1),(1,-1,1)],[(-1,1,-1),(-1,-1,-1),(-1,-1,1),(-1,1,1)]): s.face([P(*q) for q in f],m)
    def cap(s,p,q,r,r2,m=0): s.stem(p,q,r,m,r2,10); s.ball(p,r,m); s.ball(q,r2,m)
    def mesh(s,smooth=True):
        me=bpy.data.meshes.new('mb'); me.from_pydata(s.v,[],s.f)
        for m in s.mats: me.materials.append(m)
        me.polygons.foreach_set('material_index',s.m); me.validate()
        if smooth: me.shade_smooth()
        return me
    def src(s): o=bpy.data.objects.new('src',s.mesh()); SRC.objects.link(o); return o
    def put(s,smooth=True): return link(bpy.data.objects.new('mb',s.mesh(smooth)))
# ---------- növények: egy mező, körülötte a kamerának láthatatlan szomszédokkal ----------
RS=[None]
def field(objs,P,tilt=.08,smin=.85,smax=1.12,rot=None):
    rs=RS[0]; P=np.asarray(P,float); n=len(P); pk=rs.integers(0,len(objs),n); R=np.stack([rs.normal(0,tilt,n),rs.normal(0,tilt,n),rs.random(n)*6.283 if rot is None else rot+rs.normal(0,.25,n)],-1); s_=rs.uniform(smin,smax,n)
    off=np.array([(i*4,j*4,0) for i in(-1,0,1) for j in(-1,0,1) if i or j],float)
    for i,o in enumerate(objs):
        q=pk==i
        if not q.any(): continue
        scatter(o,P[q],R[q],s_[q]); k=q.sum(); e=scatter(o,(P[q][None]+off[:,None]).reshape(-1,3),np.tile(R[q],(8,1)),np.tile(s_[q],8)); e.visible_camera=False
def rows(nr,nc,jx=.35,jy=.05,z=0):
    rs=RS[0]; r,i=np.meshgrid(np.arange(nr),np.arange(nc)); r,i=r.ravel(),i.ravel(); n=len(r); return np.stack([(i+.5+rs.uniform(-jx,jx,n))*4/nc,-(r+.5)*4/nr+rs.normal(0,jy,n),np.full(n,z)],-1)
L=leafmat; FR=((.06,.16,.02),(.13,.26,.04)); DK=((.04,.115,.018),(.09,.19,.035)); DRY=((.34,.24,.1),(.5,.37,.17)); YL=((.6,.37,.004),(.75,.5,.008))
def bush(rs,R,H,n,l,mats=(0,),w=.75): # gömbölyű, leveles bokor
    m=MB(*bush.mats)
    for i in range(max(2,n//9)): a=rs.random()*6.28; m.stem((0,0,0),(math.cos(a)*R*.6,math.sin(a)*R*.6,H*rs.uniform(.5,.85)),.008,0,.004,4)
    for i in range(n):
        a=rs.random()*6.283; u=rs.random()**.5; h=rs.uniform(.15,1); r=R*u*math.sqrt(max(.05,1-(h-.35)**2*1.6)); m.blade((math.cos(a)*r*.8,math.sin(a)*r*.8,H*h*(1-.25*u*u)),a+rs.normal(0,.7),l*rs.uniform(.7,1.2),l*w,rs.uniform(-.1,.7),rs.uniform(-.9,0),0,3,True)
    return m
def sp(rs,a=.1): return rs.uniform(-a,a)
def c_buza(s,rs):
    H=[.09,.2,.38,.68,.88,.86][s]; ns=[4,7,9,9,9,9][s]; g=L(*[FR,FR,FR,((.05,.14,.028),(.1,.21,.045)),((.24,.27,.045),(.38,.36,.085)),((.36,.225,.04),(.52,.35,.075))][s]); ear=L(*[(FR),(FR),(FR),(FR),((.3,.31,.08),(.42,.38,.12)),((.42,.265,.05),(.6,.41,.1))][s],.2); o=[]
    for _ in range(4):
        m=MB(g,ear)
        for i in range(ns):
            p=(rs.normal(0,.05),rs.normal(0,.05),0); a=rs.random()*6.28; h=H*rs.uniform(.82,1.1)
            if s<2: m.blade(p,a,h,.022,1.4,.5,0,4); continue
            m.blade(p,a,h,.016,1.52,1.3,0,4)
            for j in range(2 if s<5 else 1): m.blade((p[0],p[1],h*rs.uniform(.25,.65)),rs.random()*6.28,h*.42,.026,1.1,-.5,0,4)
            if s>3:
                q=(p[0]+math.cos(a)*h*.14,p[1]+math.sin(a)*h*.14,h*.97); m.ball((q[0],q[1],q[2]+.05),(.02,.02,.075),1,6,5)
                for j in range(3): m.blade((q[0],q[1],q[2]+.07),rs.random()*6.28,.12,.007,1.45,1.2,1,2)
        o.append(m.src())
    field(o,rows(10,[13,15,17,17,17,17][s],jy=.03))
def c_repce(s,rs):
    H=[.07,.16,.4,.95,1.1,1.0][s]; g=L(*(DRY if s==5 else ((.05,.14,.035),(.1,.22,.06)))); f=L(*(((.38,.24,.09),(.52,.36,.15)) if s==5 else YL),.3); o=[]
    for _ in range(4):
        m=MB(g,f)
        for i in range([4,7,9,8,8,3][s]): m.blade((0,0,H*.4*i/9 if s>1 else .01),rs.random()*6.28,[.09,.17,.26,.26,.24,.18][s],[.05,.09,.12,.11,.1,.05][s],.8,-.5,0,4,True)
        if s>1:
            for i in range([0,0,3,7,8,8][s]):
                a=rs.random()*6.28; r=rs.uniform(.04,.2); q=(math.cos(a)*r,math.sin(a)*r,H*rs.uniform(.78,1.04)); m.stem((0,0,H*.2),q,.011,0,.005,4)
                if s in(3,4):
                    for j in range(9): m.ball((q[0]+rs.normal(0,.035),q[1]+rs.normal(0,.035),q[2]-j*.018+rs.normal(0,.012)),(.023,.023,.014),1,5,3)
                if s==5:
                    for j in range(9): m.blade((q[0],q[1],q[2]-j*.035),rs.random()*6.28,.08,.012,.9,.5,1,2)
        o.append(m.src())
    field(o,rows(9,[11,12,13,14,14,14][s]))
def c_kukorica(s,rs):
    H=[.12,.4,.95,1.65,2.1,2.05][s]; g=L(*[FR,FR,((.045,.14,.02),(.1,.23,.04)),DK,DK,((.31,.225,.07),(.45,.34,.12))][s]); t=L((.5,.36,.14),(.62,.47,.2)); cob=L(*(((.72,.4,.03),(.85,.52,.06)) if s==5 else ((.2,.32,.07),(.28,.4,.1))),.1); o=[]
    for _ in range(4):
        m=MB(g,t,cob); n=[4,6,8,11,12,11][s]
        if s>0: m.stem((0,0,0),(sp(rs,.03),sp(rs,.03),H*.93),.022,0,.01,5)
        for i in range(n): u=(i+.6)/n; l=[.13,.3,.55,.75,.8,.7][s]*math.sin(.5+u*2.1); m.blade((0,0,H*.88*u),i*3.14+rs.normal(0,.5),l,.085*min(1,.3+s*.25),1.15,-1.0 if s==5 else -.6,0,6)
        if s>3:
            for i in range(7): m.blade((0,0,H*.9),rs.random()*6.28,.28,.014,1.4,.9,1,3)
            a=rs.random()*6.28; q=np.array([math.cos(a)*.07,math.sin(a)*.07,H*.47]); m.ball(q+[0,0,.02],(.045,.045,.14),2,8,6); [m.blade(q-[0,0,.12],a+j*1.6,.24,.07,1.4,1.0,0,3,True) for j in(-1,1)]
        o.append(m.src())
    field(o,rows(5,[12,12,12,12,12,12][s],jx=.2,jy=.03),tilt=.04)
def headflower(m,p,n,r,rs,pet,disc,k=17,dry=False):
    n=np.array(n,float); n/=np.linalg.norm(n); a=np.cross(n,[0,0,1]); a/=np.linalg.norm(a); b=np.cross(a,n); p=np.array(p,float)
    for lay in range(2):
        for i in range(k):
            t=(i+lay*.5)/k*6.283; d=a*math.cos(t)+b*math.sin(t); e=np.cross(n,d); l=r*rs.uniform(.75,1.0)*(.5 if dry else 1); q=p+d*r*.85; m.face([q-e*r*.09,q+d*l*.5-e*r*.17+n*.02,q+d*l+n*rs.uniform(-.03,.04),q+d*l*.5+e*r*.17+n*.02,q+e*r*.09],pet)
    for i in range(3): R=r*(1-.28*i); m.face([p+n*(.012+.014*i)+(a*math.cos(t)+b*math.sin(t))*R for t in np.linspace(0,6.283,18)[:-1]],disc+(i==1))
    m.face([p-n*.02+(a*math.cos(-t)+b*math.sin(-t))*r*1.02 for t in np.linspace(0,6.283,14)[:-1]],0)
def c_napraforgo(s,rs):
    H=[.09,.32,.85,1.4,1.65,1.5][s]; g=L(*[FR,FR,DK,DK,DK,((.2,.14,.05),(.33,.25,.1))][s]); pet=L(*(((.42,.25,.05),(.55,.35,.09)) if s==5 else ((.33,.165,.0),(.42,.23,.0))),.35); o=[]
    for _ in range(5):
        m=MB(g,pet,flat((.075,.035,.012),.9),flat((.16,.085,.02),.9)); n=[4,6,9,12,13,9][s]
        if s: m.stem((0,0,0),(0,0,H*.97),.022,0,.015,5)
        for i in range(n): u=(i+.5)/n; m.blade((0,0,H*.86*u+.01),i*2.4+rs.normal(0,.3),[.08,.18,.34,.42,.44,.32][s]*(1.15-.6*u),[.05,.12,.23,.29,.3,.16][s]*(1.15-.6*u),.75,-1.3 if s==5 else -.6,0,4,True)
        if s>2: r=[0,0,0,.11,.17,.17][s]; headflower(m,(0,-.05,H*.99),(sp(rs,.35),-1,-.75 if s==5 else rs.uniform(.35,.75)),r,rs,1,2,dry=s==5)
        o.append(m.src())
    field(o,rows(5,[10,10,9,9,9,9][s],jx=.22,jy=.04),tilt=.04,rot=0)
def c_szoja(s,rs):
    bush.mats=(L(*[FR,FR,DK,DK,((.13,.2,.03),(.24,.29,.05)),((.36,.25,.08),(.5,.36,.13))][s]),L((.45,.32,.15),(.55,.42,.2))); o=[]
    for _ in range(4):
        H=[.07,.16,.3,.46,.54,.5][s]; m=bush(rs,[.07,.11,.17,.23,.25,.22][s],H,[5,16,32,48,52,28][s],[.06,.08,.1,.12,.12,.1][s])
        if s>3: [m.ball((rs.normal(0,.1),rs.normal(0,.1),H*rs.uniform(.3,.9)),(.014,.014,.04),1,5,4) for _ in range(18)]
        o.append(m.src())
    field(o,rows(7,[13,13,12,12,12,12][s]))
def c_lucerna(s,rs):
    bush.mats=(L(*[FR,FR,((.05,.15,.025),(.11,.25,.05)),((.045,.135,.025),(.1,.23,.05)),DK,DK][s]),L((.2,.09,.42),(.34,.2,.6),.2)); o=[]
    for _ in range(4):
        H=[.06,.14,.24,.36,.46,.5][s]; m=bush(rs,[.07,.11,.15,.18,.2,.2][s],H,[6,18,34,46,50,50][s],[.045,.055,.06,.065,.065,.065][s],w=.5)
        if s>3: [m.ball((rs.normal(0,.09),rs.normal(0,.09),H*rs.uniform(.92,1.12)),(.022,.022,.035),1,6,4) for _ in range(5+4*(s==5))]
        o.append(m.src())
    field(o,rows(11,15,jx=.5,jy=.1))
def c_burgonya(s,rs):
    bush.mats=(L(*[FR,FR,DK,DK,DK,((.26,.22,.055),(.4,.32,.1))][s]),L((.7,.66,.72),(.8,.76,.82),.2)); o=[]
    for _ in range(4):
        H=[.07,.17,.32,.46,.5,.3][s]; m=bush(rs,[.08,.14,.23,.3,.32,.3][s],H,[6,18,38,58,62,34][s],[.07,.09,.12,.13,.13,.11][s])
        if s in(3,4): [m.ball((rs.normal(0,.13),rs.normal(0,.13),H*rs.uniform(.95,1.1)),(.03,.03,.018),1,6,4) for _ in range(7)]
        o.append(m.src())
    field(o,rows(5,[9,9,9,9,9,9][s],jx=.2,jy=.03,z=.03))
def fruitbush(s,rs,R,H,n,l,nf,r,cols,nr,nc,stake=0):
    bush.mats=(L(*(FR if s<2 else DK)),flat(cols[max(0,s-3)],.28),flat((.35,.25,.14),.9)); o=[]
    for _ in range(4):
        m=bush(rs,R[s],H[s],n[s],l[s])
        if s>2:
            for i in range(nf[s-3]): a=rs.random()*6.28; h=rs.uniform(.12,.78); q=R[s]*rs.uniform(.75,1.02); m.ball((math.cos(a)*q,math.sin(a)*q,H[s]*h),r,1,9,7)
        if stake: m.stem((.03,.03,0),(.03,.03,stake),.017,2,None,5)
        o.append(m.src())
    field(o,rows(nr,nc,jx=.18,jy=.03),tilt=.03)
def c_paprika(s,rs): fruitbush(s,rs,[.06,.12,.19,.24,.26,.26],[.08,.2,.36,.5,.56,.56],[6,18,36,52,54,46],[.07,.09,.11,.12,.12,.12],[5,11,13],(.036,.036,.078),[(.16,.3,.03),(.75,.45,.03),(.6,.02,.012)],5,9)
def c_paradicsom(s,rs): fruitbush(s,rs,[.06,.12,.18,.21,.23,.23],[.1,.32,.7,1.1,1.25,1.22],[6,22,48,78,88,74],[.07,.1,.13,.14,.14,.14],[6,15,20],(.052,.052,.047),[(.2,.34,.05),(.78,.26,.03),(.65,.025,.012)],4,8,1.35)
def c_dinnye(s,rs):
    g=L(*(FR if s<2 else DK)); o=[]; fr=[]
    for _ in range(4):
        m=MB(g); R=[.1,.25,.5,.75,.82,.82][s]
        for i in range(4): a=i*1.57+rs.normal(0,.3); m.stem((0,0,.03),(math.cos(a)*R,math.sin(a)*R,.03),.011,0,.006,4)
        for i in range([5,16,44,80,92,78][s]): a=rs.random()*6.28; r=R*rs.random()**.6; m.blade((math.cos(a)*r,math.sin(a)*r,rs.uniform(.07,.17)),rs.random()*6.28,[.08,.12,.17,.2,.2,.2][s],[.07,.1,.15,.18,.18,.18][s],.35,-.45,0,3,True)
        o.append(m.src())
    P=rows(2,4,jx=.12,jy=.08); field(o,P,tilt=.02)
    if s>2:
        r=[0,0,0,.11,.17,.23][s]; m=MB(flat((.028,.1,.022),.3),flat((.16,.32,.07),.3)); m.ball((0,0,0),(r*1.22,r,r),0,24,14,stripe=1); Q=np.concatenate([P+np.stack([rs.uniform(-.42,.42,8),rs.uniform(-.62,.62,8),np.full(8,r*.85+.03)],-1) for _ in range(2)]); field([m.src()],Q,tilt=.25)
def c_szolo(s,rs):
    w=flat((.2,.12,.065),.9); wi=flat((.4,.4,.4),.4,.8); g=L(*[FR,((.1,.22,.03),(.19,.33,.06)),DK,DK,DK,((.11,.17,.025),(.27,.27,.045))][s]); m=MB(w,wi,flat((.12,.07,.04),.95))
    for y in(-1.08,-3.0):
        for x in(.15,2.15): m.stem((x,y,0),(x,y,1.75),.05,0,.045,8)
        for z in(.75,1.15,1.6): m.stem((-.02,y,z),(4.02,y,z),.011,1,None,4)
        for i in range(4):
            x=.55+i; m.stem((x,y,0),(x+sp(rs,.05),y,.4),.035,2,.03); m.stem((x,y,.38),(x+sp(rs,.08),y,.78),.03,2,.022)
            for d in(-1,1): m.stem((x,y,.76),(x+d*.48,y+sp(rs,.02),.8),.018,2,.01,5)
            for j in range(4): q=x-.4+j*.27; m.stem((q,y,.78),(q+sp(rs,.08),y+sp(rs,.06),rs.uniform(1.1,1.6)),.009,2,.005,4)
    m.put()
    n=[0,90,230,310,320,270][s]
    if n:
        o=[]
        for _ in range(4):
            q=MB(g); [q.blade((sp(rs,.07),sp(rs,.07),sp(rs,.07)),rs.random()*6.28,.17,.16,.4,-.7,0,3,True) for _ in range(5)]; o.append(q.src())
        hi=[0,1.25,1.6,1.8,1.85,1.8][s]; P=np.concatenate([np.stack([rs.uniform(0,4,n),y+rs.normal(0,.13,n),rs.uniform(.72,hi,n)],-1) for y in(-1.08,-3.0)]); field(o,P,tilt=.5)
    if s>2:
        q=MB(flat([(.18,.3,.05),(.3,.42,.09),(.045,.014,.075)][s-3],.3)); [q.ball((sp(rs,.055*(1-i/26)),sp(rs,.055*(1-i/26)),-i*.0095),.024+.003*(s==5),0,7,5) for i in range(24)]
        k=[14,20,24][s-3]; field([q.src()],np.concatenate([np.stack([rs.uniform(0,4,k),np.full(k,y-.2)+rs.normal(0,.04,k),rs.uniform(.72,1.12,k)],-1) for y in(-1.08,-3.0)]),tilt=.1,smin=.95,smax=1.3)
def c_alma(s,rs):
    bk=M('bark'); c0=np.array([2,-2,0.]); tr=limb(c0,c0+[sp(rs,.08),sp(rs,.08),1.15],.12,.08,bk,rs); lumps=[]
    for i in range(12):
        a=i*2.4+rs.normal(0,.25); u=rs.uniform(-.6,1); r=math.sqrt(max(.1,1-u*u*.85))*rs.uniform(.6,.85); q=c0+np.array([math.cos(a)*r*1.05,math.sin(a)*r*1.05,2.05+u*.72]); lumps.append((q,rs.uniform(.42,.58))); pt=limb(tr[-1] if i%2 else tr[-2],q,.045,.012,bk,rs)
        for _ in range(3): limb(pt[3],q+rs.normal(0,.28,3),.014,.005,bk,rs)
    if s==0: return
    if not LS: LS.extend(load('tree_small_02',['tree_small_02_leaves_a_LOD1','tree_small_02_leaves_b_LOD1','tree_small_02_leaves_c_LOD1']))
    k=[0,60,130,150,150,140][s]; m=L(*(((.1,.22,.03),(.19,.33,.06)) if s==1 else DK)); d=lambda n,lo,hi:(lambda e:e/np.linalg.norm(e,axis=1)[:,None]*(rs.uniform(lo,hi,n)**.6)[:,None])(rs.normal(0,1,(n,3)))
    for o in LS: o.data.materials.clear(); o.data.materials.append(m)
    field(LS,np.concatenate([q+d(k,.4,1.05)*r for q,r in lumps]),tilt=.7,smin=.75,smax=1.15)
    if s==1: f=MB(L((.8,.62,.62),(.85,.8,.78),.3)); [f.ball((sp(rs,.05),sp(rs,.05),sp(rs,.05)),(.035,.035,.025),0,6,4) for _ in range(6)]; field([f.src()],np.concatenate([q+d(26,.85,1.15)*r for q,r in lumps]),tilt=.5)
    if s>2: f=MB(flat([(.2,.34,.05),(.42,.42,.06),(.55,.025,.015)][s-3],.3)); f.ball((0,0,0),(.068+.008*(s-3),)*2+(.066,),0,10,8); field([f.src()],np.concatenate([q+d(9 if s>3 else 5,1.0,1.22)*r for q,r in lumps]),tilt=.3)
CROPS=['buza','repce','kukorica','napraforgo','szoja','lucerna','burgonya','paprika','paradicsom','dinnye','szolo','alma']; CF=(40,50,80,88)
def clean():
    for o in list(SRC.objects):
        if o.type=='MESH' and o not in LS and o not in FI.values(): bpy.data.objects.remove(o,do_unlink=True)
    bpy.data.meshes.remove
    for me in [q for q in bpy.data.meshes if not q.users]: bpy.data.meshes.remove(me)
    FL.clear(); MC.clear()
    for m in [q for q in bpy.data.materials if not q.users]: bpy.data.materials.remove(m)
    for g in [q for q in bpy.data.node_groups if not q.users]: bpy.data.node_groups.remove(g)
for ci,n in enumerate(CROPS):
    if not want('n_'+n): continue
    sheet_=np.zeros((2*CF[3]*3,6*CF[2]*3,4),np.float32)
    for s in range(6):
        for v in range(2):
            k=fresh(); RS[0]=np.random.default_rng(ci*100+s*7+v); globals()['c_'+n](s,RS[0]); a=combo(*CF,plane_tile,cut=.1,top=.6); sheet_[v*CF[3]*3:(v+1)*CF[3]*3,s*CF[2]*3:(s+1)*CF[2]*3]=a; clear(k); clean()
    save('n_'+n,sheet_,86)
# ---------- terményképek a panelekre ----------
def icon(n):
    rs=RS[0]=np.random.default_rng(3); c0=lambda f:f
    if n=='buza':
        m=MB(L((.55,.34,.08),(.7,.46,.14)),L((.6,.38,.09),(.78,.52,.17),.15))
        for i in range(7):
            a=i*.9; q=np.array([math.cos(a)*.13,math.sin(a)*.13,.62+.1*math.cos(i*2)]); m.stem((0,0,0),q,.009,0,.006,5)
            for j in range(9): z=q+q*[.25,.25,.0]*j/9+[0,0,j*.024]; [m.ball(z+np.array([math.cos(b+j),math.sin(b+j),0])*.017,(.014,.014,.02),1,6,5) for b in(0,2.1,4.2)]; m.blade(z,rs.random()*6.28,.16,.005,1.4,1.3,1,2)
        m.put(); return .95,.48
    if n=='repce':
        m=MB(L((.06,.17,.03),(.1,.22,.05)),L(*YL,.3)); m.stem((0,0,0),(0,0,.6),.014,0)
        for i in range(5): m.blade((0,0,.08+i*.05),i*2.2,.26,.1,.7,-.4,0,5,True)
        for i in range(8):
            a=i*2.4; q=np.array([math.cos(a)*.15*(i>0),math.sin(a)*.15*(i>0),.62+.09*(i%3)-.05*(i>4)]); m.stem((0,0,.35),q,.008,0,.005,5)
            for j in range(16): m.ball(q+rs.normal(0,.032,3),(.024,.024,.015),1,6,4)
        m.put(); return .95,.42
    if n=='kukorica':
        m=MB(L((.13,.28,.05),(.2,.36,.08)),flat((.72,.33,.006),.4))
        ax=np.array([.45,.35,.83])*1.0; a1=np.cross(ax,[0,0,1]); a1/=np.linalg.norm(a1); a2=np.cross(ax,a1); a2/=np.linalg.norm(a2)
        for j in range(24):
            r=.085*math.sin(min(1.57,(24-j)/24*2.4))
            for i in range(13): t=(i+j%2*.5)/13*6.283; m.ball(np.array([-.12,-.12,.08])+ax*j*.021+(a1*math.cos(t)+a2*math.sin(t))*r,.0145,1,6,5)
        o=m.put()
        q=MB(L((.13,.28,.05),(.2,.36,.08)))
        for i in range(6): q.blade((-.13+sp(rs,.03),-.13+sp(rs,.03),.03),.65+(i-2.5)*.55,.52,.17,1.0,.35 if i%2 else .05,0,7,True)
        q.put(); return .72,.3
    if n=='napraforgo':
        m=MB(L(*DK),L((.33,.165,.0),(.42,.23,.0),.3),flat((.075,.035,.012),.9),flat((.17,.09,.02),.9)); m.stem((0,.08,-.1),(0,.03,.42),.025,0); m.blade((0,.06,.1),.7,.36,.24,.6,-.3,0,5,True); m.blade((0,.06,.12),-2.6,.36,.24,.6,-.3,0,5,True); headflower(m,(0,0,.45),(1,-1,.85),.17,rs,1,2,20); m.put(); return .82,.34
    if n in('szoja','lucerna'):
        d=n=='szoja'; bush.mats=(L(*(((.06,.16,.025),(.12,.24,.04)) if d else DK)),L((.3,.36,.1),(.42,.45,.15),.1) if d else L((.24,.1,.5),(.38,.22,.66),.2)); m=bush(rs,.2,.5,46 if d else 80,.12 if d else .07,w=.75 if d else .5)
        for i in range(16 if d else 12):
            a=rs.random()*6.28; h=rs.uniform(.1,.42) if d else rs.uniform(.46,.58); r=.19 if d else rs.uniform(0,.16)
            if d: p=np.array([math.cos(a)*r,math.sin(a)*r,h]); [m.ball(p+[0,0,-j*.026],(.017,.017,.018),1,7,5) for j in range(4)]
            else: [m.ball((math.cos(a)*r+sp(rs,.02),math.sin(a)*r+sp(rs,.02),h+sp(rs,.03)),.014,1,6,4) for _ in range(12)]
        m.put(); return .82,.3
    if n=='burgonya':
        m=MB(pbr('kr',P_,2,(.27,.145,.055),.88,.6,mode='MIX'))
        for p,r in(((-.12,-.06,.1),(.15,.11,.1)),((.14,-.02,.1),(.13,.12,.1)),((.0,.17,.09),(.14,.11,.095)),((.03,.03,.25),(.14,.105,.09))): m.ball(p,r,0,20,14)
        m.put(); return .62,.16
    if n=='paprika':
        m=MB(flat((.6,.02,.012),.2),flat((.08,.2,.03),.6))
        for x,y,t in((-.09,-.05,.25),(.11,.0,-.3)):
            for i in range(4): a=i*1.57+.4; m.cap((x+math.cos(a)*.045,y+math.sin(a)*.045,.3),(x+t*.1+math.cos(a)*.022,y+math.sin(a)*.022,.09),.062,.042,0)
            m.ball((x,y,.355),(.045,.045,.015),1); m.stem((x,y,.35),(x-t*.1,y+.02,.46),.016,1,.012)
        m.put(); return .66,.24
    if n in('paradicsom','alma'):
        t=n=='paradicsom'; m=MB(flat((.65,.022,.01) if t else (.55,.02,.02),.18),flat((.07,.2,.03),.6),flat((.14,.08,.04),.8)); R=.135
        for x,y in((-.13,-.08),(.14,-.05),(.0,.2)):
            for i in range(5): a=i*1.257; m.ball((x+math.cos(a)*.022,y+math.sin(a)*.022,R),(R*.92,R*.92,R*(.84 if t else .95)),0,20,14)
            if t: [m.blade((x,y,R*1.83),i*1.257,.09,.03,.3,-.6,1,4,True) for i in range(5)]
            m.stem((x,y,R*1.7),(x+.015,y+.01,R*2.25),.01,1 if t else 2,.008)
            if not t: m.blade((x,y,R*2.1),.6,.13,.07,.5,-.3,1,4,True)
        m.put(); return .7,.17
    if n=='dinnye': m=MB(flat((.028,.11,.022),.22),flat((.2,.38,.09),.22)); m.ball((0,0,.2),(.27,.21,.21),0,40,22,stripe=1); m.put(); return .62,.2
    if n=='szolo':
        m=MB(flat((.05,.014,.085),.25),L((.08,.2,.03),(.13,.26,.045)),flat((.14,.08,.04),.8))
        for i in range(46): z=i/46; r=.13*(1-z*.75); a=i*2.4; m.ball((math.cos(a)*r,math.sin(a)*r,.42-z*.36),.037,0,12,9)
        m.stem((0,0,.42),(0,0,.56),.012,2); [m.blade((0,0,.5),a,.24,.22,.3,-.5,1,5,True) for a in(.5,2.6,-1.4)]; m.put(); return .7,.3
for n in CROPS:
    if not want('icon_'+n): continue
    k=fresh(); w_,zc=icon(n); w=w_/MU; save('icon_'+n,raw(w/2,w/2+zc*9.8,w,w,192/w,SPP)); clear(k); clean()
# ---------- irányonkénti képlapok ----------
Gv=Vector((-1,1,0))/math.sqrt(2)
def sheet(name,nd_,parts,cell,cols,shot=None): # parts: képkockánként gyűjtemények listája
    ox,oy,w,h=cell; k=fresh(); nf=len(parts); rn=math.ceil(nd_*nf/cols); KIDS[:]=list({c for p in parts for c in p})
    def inst(x,y,a,cs):
        for cc in cs: e=bpy.data.objects.new('e',None); e.instance_type='COLLECTION'; e.instance_collection=cc; e.location=Rv*(x*MU)+Gv*(-y*MU*2); e.rotation_euler=(0,0,-a); link(e)
    if want(name):
        for d in range(nd_):
            for f in range(nf): i=d*nf+f; inst(i%cols*w+ox,i//cols*h+oy,d/nd_*2*math.pi,parts[f])
        save(name,combo(0,0,cols*w,rn*h,plane_big))
        for o in list(k.objects): bpy.data.objects.remove(o,do_unlink=True)
    if shot and want('shot_'+name[2:]): W,zc=shot; inst(0,0,math.radians(20),parts[0]); save('shot_'+name[2:],combo(W/2,W*.375+zc,W,W*.75,plane_big,192/W))
    clear(k); KIDS.clear()
def group(f):
    old=CUR[0]; g=bpy.data.collections.new('g'); CUR[0]=g; f(); CUR[0]=old; return g
# ---------- állatok ----------
def blob(mb,vox=.025,sm=6,disp=0):
    o=mb.put(); r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=vox; r.use_smooth_shade=True
    if sm: s=o.modifiers.new('s','SMOOTH'); s.iterations=sm; s.factor=.5
    if disp: t=bpy.data.textures.new('t','CLOUDS'); t.noise_scale=.07; t.noise_depth=2; d=o.modifiers.new('d','DISPLACE'); d.texture=t; d.strength=disp; d.mid_level=.4
    return o
def patches(c1,c2,sc_,thr):
    m,nt,b=mat('p'); t=nd(nt,'ShaderNodeTexCoord'); n=nd(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sc_; n.inputs['Detail'].default_value=1.5; nt.links.new(t.outputs['Object'],n.inputs['Vector']); nt.links.new(ramp(nt,n.outputs[0],(thr,c1),(thr+.025,c2)),b.inputs['Base Color']); b.inputs['Roughness'].default_value=.75; return m
def legs(m,f,hips,zt,zb,r1,r2,sw,g=0): # négy láb, átlós lépéssel; f: 0–3 lépés, 4 áll
    for i,(x,y) in enumerate(hips):
        ph=6.283*(f/4+(0,.5,.5,0)[i%4]); dx,dz=(0,0) if f==4 else (sw*math.sin(ph),max(0,math.cos(ph))*sw*.4); kn=(x+dx*.45+.02,y,zt*.5+dz*.5); m.cap((x,y,zt),kn,r1,(r1+r2)/2,g); m.cap(kn,(x+dx,y,zb+dz),(r1+r2)/2,r2,g)
def tehen(f):
    hide=patches((.17,.055,.02),(.78,.7,.58),1.35,.52); cr=flat((.78,.7,.58),.7); pk=flat((.6,.3,.24),.5); dk=flat((.02,.015,.012),.4); hn=flat((.62,.54,.4),.5)
    m=MB(hide); m.ball((.42,0,1.0),(.52,.37,.47)); m.ball((-.12,0,.96),(.68,.42,.47)); m.ball((-.66,0,1.04),(.4,.37,.41)); m.ball((-.72,0,1.25),(.25,.2,.16)); m.ball((.55,0,1.25),(.3,.17,.18)); H=(1.3,0,.42) if f==4 else (1.24,0,1.3); m.cap((.72,0,1.12),(H[0]-.15,0,H[2]+(.1 if f==4 else -.05)),.29,.18); legs(m,f,[(.55,.19),(.55,-.19),(-.72,.2),(-.72,-.2)],.75,.32,.14,.07,.2); blob(m)
    m=MB(cr); [m.cap((x,y,.3),(x,y,.06),.055,.06) for x,y in()]; legs(m,f,[(.55,.19),(.55,-.19),(-.72,.2),(-.72,-.2)],.42,.07,.06,.05,.2)
    d=(.24,0,-.25) if f<4 else (.12,0,-.28); m.cap(H,(H[0]+d[0],0,H[2]+d[2]),.155,.1); blob(m)
    m=MB(pk,dk,hn); q=np.array(H)+d; m.ball(q+[.06,0,-.03],(.085,.09,.08),0); m.ball((-.42,0,.62),(.2,.15,.14),0); [m.ball((H[0]+.09,s*.125,H[2]+.02),.028,1) for s in(-1,1)]; [m.ball((H[0]-.1,s*.24,H[2]+.06),(.05,.12,.045),0) for s in(-1,1)]; [m.stem((H[0]-.08,s*.1,H[2]+.13),(H[0]-.02,s*.23,H[2]+.27),.032,2,.008,7) for s in(-1,1)]; m.stem((-1.0,0,1.2),(-1.08,.03,.55),.022,2,.018,6); m.ball((-1.08,.03,.48),(.04,.04,.12),1); m.put()
def juh(f):
    rs=np.random.default_rng(4); wool=flat((.74,.69,.58),.95); dk=flat((.045,.033,.028),.8); m=MB(wool)
    for x,z,r in((.25,.7,.31),(-.05,.7,.34),(-.35,.7,.31)): m.ball((x,0,z),(r,r*.92,r*.95))
    for i in range(60): a,b=rs.random()*6.28,rs.uniform(-.75,1); q=math.sqrt(1-b*b); m.ball((-.05+.52*q*math.cos(a),.28*q*math.sin(a),.71+.27*b),.075,0,7,5)
    H=(.72,0,.28) if f==4 else (.68,0,.98); m.cap((.4,0,.8),(H[0]-.1,0,H[2]+.04),.2,.13); m.ball((H[0]-.06,0,H[2]+.1),.09); blob(m,.022,2,.045)
    m=MB(dk); legs(m,f,[(.26,.14),(.26,-.14),(-.36,.14),(-.36,-.14)],.5,.05,.055,.035,.15); m.cap(H,(H[0]+.17,0,H[2]-.12),.1,.06); [m.ball((H[0]-.03,s*.15,H[2]+.03),(.035,.085,.03)) for s in(-1,1)]; blob(m,.018,3)
def malac(f):
    pk=flat((.72,.36,.29),.55); d2=flat((.55,.22,.18),.5); dk=flat((.02,.015,.015),.3); m=MB(pk); m.ball((.3,0,.52),(.38,.3,.31)); m.ball((-.05,0,.5),(.48,.32,.33)); m.ball((-.4,0,.53),(.32,.3,.3)); H=(.72,0,.3) if f==4 else (.74,0,.56); m.cap((.45,0,.54),H,.23,.15); m.cap(H,(H[0]+.2,0,H[2]-.06),.13,.075); legs(m,f,[(.36,.14),(.36,-.14),(-.45,.14),(-.45,-.14)],.36,.05,.085,.05,.12); blob(m,.022,4)
    m=MB(d2,dk); m.stem((H[0]+.24,0,H[2]-.07),(H[0]+.285,0,H[2]-.08),.078,0,.075,14); [m.ball((H[0]+.29,s*.03,H[2]-.08),.014,1) for s in(-1,1)]; [m.ball((H[0]+.1,s*.105,H[2]+.07),.018,1) for s in(-1,1)]
    for s in(-1,1): m.face([(H[0]-.05,s*.04,H[2]+.12),(H[0]-.05,s*.17,H[2]+.09),(H[0]+.12,s*.15,H[2]+.13)],0)
    for i in range(9): a=i*.8; m.ball((-.7-.012*i,.045*math.cos(a),.62+.045*math.sin(a)),.018,0,6,5)
    m.put()
def tyuk(f):
    k=1.9; w=flat((.82,.78,.7),.8); t2=flat((.62,.56,.47),.85); rd=flat((.6,.02,.015),.45); y=flat((.75,.4,.04),.5); dk=flat((.01,.01,.01),.2); P=lambda *q:np.array(q)*k; m=MB(w); m.ball(P(0,0,.25),P(.155,.1,.105)); m.ball(P(.08,0,.265),P(.1,.09,.1)); H=(.2,0,.1) if f==4 else (.16+.015*(f%2),0,.43); m.cap(P(.1,0,.3),P(*H),.06*k,.035*k); m.ball(P(*H),P(.045,.036,.04)); m.cap(P(-.1,0,.28),P(-.22,0,.4),.06*k,.03*k); blob(m,.02,3)
    m=MB(w,t2,rd,y,dk)
    for i in range(7): m.blade(P(-.13,(i-3)*.012,.28),3.14+(i-3)*.16,.2*k,.06*k,.95,.75,1 if i%2 else 0,4,True)
    for s in(-1,1): m.ball(P(-.02,s*.092,.26),P(.115,.022,.07),1); m.ball(P(H[0]+.02,s*.032,H[2]+.01),.009*k,4)
    for i in range(4): m.ball(P(H[0]-.03+i*.02,0,H[2]+.045+.01*(i%2)),P(.014,.008,.022),2)
    m.ball(P(H[0]+.035,0,H[2]-.035),P(.012,.012,.022),2); m.stem(P(H[0]+.035,0,H[2]),P(H[0]+.085,0,H[2]-.008),.014*k,3,.002)
    for i,s in enumerate((-1,1)):
        ph=6.283*(f/4+i*.5); dx=0 if f==4 else .05*math.sin(ph); dz=0 if f==4 else max(0,math.cos(ph))*.03; m.stem(P(0,s*.045,.17),P(dx,s*.045,.01+dz),.009*k,3,None,6); [m.stem(P(dx,s*.045,.008+dz),P(dx+.05*math.cos(a),s*.045+.05*math.sin(a),.006+dz),.006*k,3,.003,5) for a in(-.5,0,.5,3.14)]
    m.put()
for n,fn,cell,sh in(('tehen',tehen,(22,28,60,42),(46,8)),('juh',juh,(16,20,46,30),(32,6)),('malac',malac,(17,18,44,28),(33,5)),('tyuk',tyuk,(12,15,34,24),(25,5))):
    if want('a_'+n) or want('shot_'+n): sheet('a_'+n,8,[[group(lambda:fn(f))] for f in range(5)],cell,10,sh); clean()
# ---------- gépek: u előre (+X), v oldalra, z fel, méterben ----------
def paint(cc): m,nt,b=mat('paint'); b.inputs['Base Color'].default_value=(*cc,1); b.inputs['Roughness'].default_value=.35; b.inputs['Coat Weight'].default_value=.3; b.inputs['Coat Roughness'].default_value=.12; return m
def glass(): m,nt,b=mat('glass'); b.inputs['Base Color'].default_value=(.05,.09,.11,1); b.inputs['Roughness'].default_value=.04; b.inputs['Alpha'].default_value=.42; return m
def ext(pts,v0,v1,m,bev=.04,seg=3): # (u,z) oldalprofil kihúzva
    n=len(pts); v=[(u,y,z) for y in(v0,v1) for u,z in pts]; f=[tuple(range(n))[::1],tuple(range(2*n-1,n-1,-1))]+[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)]; me=bpy.data.meshes.new('e'); me.from_pydata(v,[],f); me.materials.append(m); import bmesh; b=bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(me); b.free(); me.shade_smooth(); o=link(bpy.data.objects.new('e',me))
    if bev: q=o.modifiers.new('b','BEVEL'); q.width=bev; q.segments=seg; q.limit_method='ANGLE'; q.angle_limit=.5; q.harden_normals=True
    else: me.shade_flat()
    return o
def bx(u0,u1,v0,v1,z0,z1,m,bev=.03): return ext([(u0,z0),(u1,z0),(u1,z1),(u0,z1)],v0,v1,m,bev)
RUB=lambda:flat((.018,.018,.02),.85); STL=lambda:flat((.42,.44,.47),.35,.85); BLK=lambda:flat((.025,.026,.03),.55); CRM=(.78,.72,.55)
def wheel(u,v,r,w,rim,ph=0,lug=True): # gumi, bordák, dobfelni; ph: elfordulás a bordaköz törtrészében
    s=1 if v>0 else -1; n=20 if r>.7 else 16
    ext([(u+math.cos(i/40*6.2832)*r*.955,r+math.sin(i/40*6.2832)*r*.955) for i in range(40)],v-w/2,v+w/2,RUB(),r*.09,4); m=MB(RUB(),rim,BLK(),STL())
    if lug:
        for i in range(n):
            for h in(-1,1):
                a=(i+ph+(h>0)*.5)/n*6.2832; e=np.array([math.cos(a),0,math.sin(a)]); t=np.array([-math.sin(a),0,math.cos(a)]); d=np.array([0,h,0])*.9+t*.45; d/=np.linalg.norm(d); x=np.cross(e,d); m.obox(np.array([u,v+h*w*.25,r])+e*r*.965,e*r*.036,d*w*.27,x*r*.042,0)
    f=v+s*w/2; Y=lambda q:f+s*q; O=(u,r)
    m.stem((u,Y(-.05),r),(u,Y(.012),r),r*.64,1,r*.6,28); m.stem((u,Y(-.02),r),(u,Y(.016),r),r*.5,2,r*.5,28); m.stem((u,Y(-.02),r),(u,Y(.028),r),r*.44,1,r*.3,28); m.stem((u,Y(0),r),(u,Y(.07),r),r*.13,3,r*.1,14)
    for i in range(6): a=(i+ph*6/n)/6*6.2832; m.stem((u+math.cos(a)*r*.22,Y(.02),r+math.sin(a)*r*.22),(u+math.cos(a)*r*.22,Y(.05),r+math.sin(a)*r*.22),r*.03,3,None,6)
    o=m.put(); o.data.shade_smooth(); e=o.modifiers.new('e','EDGE_SPLIT'); e.split_angle=.6
def driver(u,z,shirt,capc): m=MB(flat(shirt,.8),flat((.55,.3,.2),.6),flat(capc,.7),BLK()); m.cap((u,0,z),(u+.02,0,z+.38),.17,.15,0); [m.cap((u+.02,s*.18,z+.36),(u+.38,s*.14,z+.22),.055,.045,0) for s in(-1,1)]; m.ball((u+.03,0,z+.68),(.105,.095,.125),1); m.ball((u+.03,0,z+.76),(.12,.11,.075),2); m.ball((u+.13,0,z+.74),(.09,.08,.018),2); m.stem((u+.55,0,z-.1),(u+.42,0,z+.2),.02,3); m.put(); bx(u-.28,u-.18,-.22,.22,z-.1,z+.55,BLK(),.04); bx(u-.25,u+.2,-.24,.24,z-.16,z-.02,BLK(),.04)
def cabin(pts,hw,z1,m,roof): # üvegfülke keretekkel
    ext(pts,-hw,hw,CGL[0],.05); n=len(pts); b=MB(BLK())
    for s in(-1,1):
        for i in range(n): p,q=pts[i],pts[(i+1)%n]; b.stem((p[0],s*(hw-.02),p[1]),(q[0],s*(hw-.02),q[1]),.034,0,None,8)
    for p in pts: b.stem((p[0],-hw,p[1]),(p[0],hw,p[1]),.03,0,None,8)
    b.put(); u0,u1=roof; ext([(u0,z1),(u0+.06,z1+.2),(u1-.12,z1+.22),(u1,z1+.02)],-hw-.1,hw+.1,m,.06); q=MB(flat((.9,.35,.02),.2),BLK()); q.stem((u0+.35,.0,z1+.2),(u0+.35,0,z1+.36),.055,0,.045,12); q.put()
    for s in(-1,1): e=MB(BLK()); p=pts[2] if n>2 else pts[0]; e.stem((u1-.05,s*(hw+.02),z1-.25),(u1+.1,s*(hw+.3),z1-.3),.014); e.obox((u1+.1,s*(hw+.32),z1-.42),(.02,0,0),(0,.08,0),(0,0,.15)); e.put(False)
CGL=[None]
def lights(ps): m=MB(flat((.95,.9,.7),.1),BLK()); [(m.ball(p,(.03,.075,.06),0,12,8)) for p in ps]; m.put()
def traktor_body(big,cc):
    CGL[0]=glass(); p,b=paint(cc),BLK(); g=flat((.09,.095,.105),.6,.3); wd=.5 if big else .43
    bx(-1.55,2.0,-.26,.26,.62,1.02,g,.05); bx(1.3,1.7,-.62,.62,.5,.66,g,.03); bx(-1.15,-.78,-.8,.8,.82,1.12,g,.05)
    ext([(.1,.95),(.1,1.9),(1.45,1.82),(1.98,1.62),(2.2,1.35),(2.16,.86)],-wd,wd,p,.1,4) # motorháztető
    for s in(-1,1):
        y=s*(wd+.004)
        for i in range(5): bx(.72+i*.17,.80+i*.17,min(y,y-s*.02),max(y,y+s*.012),1.12,1.52,b,0)
        bx(.2,1.9,min(y,y+s*.012),max(y,y+s*.012),1.6,1.66,flat(CRM if not big else (.85,.85,.85),.4),0); bx(-.5,.25,min(s*.55,s*.95),max(s*.55,s*.95),.55,.6,g,.01); bx(-.45,.2,min(s*.6,s*.9),max(s*.6,s*.9),.85,.89,g,.01)
        ext([(-.96+math.cos(t)*1.17,1.0+math.sin(t)*1.17) for t in np.linspace(.35,2.9,16)]+[(-.96+math.cos(t)*1.11,1.0+math.sin(t)*1.11) for t in np.linspace(2.9,.35,16)],min(s*.72,s*1.42),max(s*.72,s*1.42),p,.015,2) # sárvédő
        if big: ext([(1.48+math.cos(t)*.7,.62+math.sin(t)*.7) for t in np.linspace(.5,2.7,12)]+[(1.48+math.cos(t)*.66,.62+math.sin(t)*.66) for t in np.linspace(2.7,.5,12)],min(s*.62,s*1.05),max(s*.62,s*1.05),b,.01,2)
        m=MB(flat((.7,.03,.02),.2)); m.obox((-2.02,s*1.2,1.55),(.03,0,0),(0,.1,0),(0,0,.05)); m.put(False)
    bx(2.12,2.24,-wd+.08,wd-.08,.92,1.42,b,.03); lights([(2.2,s*(wd-.13),1.5) for s in(-1,1)])
    if big: bx(2.24,2.62,-.38,.38,.62,1.05,g,.06)
    m=MB(STL(),b); m.stem((1.05,wd-.12,1.8),(1.05,wd-.12,2.5),.055,1,.055,14); m.stem((1.05,wd-.12,2.5),(1.05,wd-.12,2.85),.036,0,.036,12); m.stem((1.05,wd-.12,2.84),(.97,wd-.12,2.97),.036,0,.036,12); m.stem((-1.5,0,.7),(-2.0,0,.72),.05,1); [m.stem((-1.5,s*.35,.6),(-2.05,s*.4,.62),.035,0) for s in(-1,1)]; m.put()
    bx(-1.65,.1,-.62,.62,1.02,1.58,p,.06); driver(-.95,1.72,(.05,.12,.3),(.65,.4,.05)); cabin([(-1.62,1.56),(.14,1.56),(-.04,3.02),(-1.48,3.02)],.66,3.02,p,(-1.72,.12))
def traktor_wheels(big,cc,ph):
    rim=paint((.85,.82,.72) if big else (.8,.5,.05))
    for s in(-1,1): wheel(1.48,s*.82,.62 if big else .55,.4,rim,ph); wheel(-.96,s*1.08,1.0,.58,rim,ph)
CSUK=[False] # útra összecsukott vágóasztal: a két szárny a középső részre hajtva, hogy a gép elférjen egy mezőn
def kombajn_body(big,cc):
    B=1.2 if CSUK[0] else 2.45
    CGL[0]=glass(); p,b=paint(cc),BLK(); g=flat((.09,.095,.105),.6,.3); cr=flat(CRM,.45)
    ext([(-2.9,1.0),(-3.15,1.6),(-2.85,2.25),(.45,2.42),(.75,2.1),(.75,.85),(-2.2,.85)],-.95,.95,p,.1,4); bx(-2.4,.8,-.6,.6,.55,.95,g,.05)
    for s in(-1,1):
        y=s*.955; bx(-2.7,.5,min(y,y+s*.012),max(y,y+s*.012),1.36,1.45,cr,0); [bx(-2.55+i*.16,-2.47+i*.16,min(y,y+s*.014),max(y,y+s*.014),1.62,2.02,b,0) for i in range(6)]; bx(-1.3,.3,min(y,y+s*.02),max(y,y+s*.02),1.55,2.1,p,.02)
    for u0,u1,v0,v1 in((-1.95,.25,-.95,-.9),(-1.95,.25,.9,.95),(-1.95,-1.9,-.95,.95),(.2,.25,-.95,.95)): bx(u0,u1,v0,v1,2.3,2.85,p,.02)
    m=MB(L((.62,.4,.1),(.75,.52,.17),.05)); m.ball((-.85,0,2.42),(1.0,.86,.52),0,26,16); o=m.put(); t=bpy.data.textures.new('t','CLOUDS'); t.noise_scale=.05; d=o.modifiers.new('s','SUBSURF'); d.levels=d.render_levels=3; d=o.modifiers.new('d','DISPLACE'); d.texture=t; d.strength=.05
    m=MB(cr,b,STL()); m.stem((-.1,1.05,2.7),(-3.1,1.2,2.8),.15,0,.14,16); m.stem((-3.1,1.2,2.8),(-3.4,1.22,2.6),.14,1,.12,14); m.stem((-.1,1.05,1.9),(-.1,1.05,2.75),.15,0,.15,16); m.stem((-2.2,-.6,2.2),(-2.2,-.6,2.95),.06,1,.06,12); [m.stem((.75+i*.0,-.95-.18,.5+i*.28),(1.25,-1.13,.5+i*.28),.022,2) for i in range(5)]; [m.stem((u,-1.13,.45),(u,-1.13,2.3),.022,2) for u in(.75,1.25)]; m.put()
    bx(.55,1.75,-.75,.75,.95,1.6,p,.08); driver(1.0,1.75,(.1,.25,.1),(.6,.08,.04)); cabin([(.62,1.58),(1.95,1.58),(1.72,3.05),(.66,3.05)],.72,3.05,p,(.5,1.98)); lights([(1.85,s*.5,3.14) for s in(-1,1)]+[(1.78,s*.55,1.35) for s in(-1,1)])
    ext([(1.3,.65),(1.3,1.3),(2.15,.9),(2.15,.35)],-.45,.45,g,.05); r=paint((.6,.06,.03)); ext([(2.05,.12),(2.0,.98),(2.1,1.0),(2.3,.25),(3.35,.12),(3.35,.07)],-B,B,r,.015,2)
    for s in(-1,1): ext([(2.0,.1),(2.0,.98),(2.5,.7),(3.75,.16),(3.75,.08)],min(s*(B-.03),s*(B+.05)),max(s*(B-.03),s*(B+.05)),r,.02,2); q=MB(STL()); q.stem((2.05,s*(B-.15),1.0),(3.0,s*(B-.15),.93),.035); q.put()
    m=MB(STL(),b); m.stem((2.45,-B+.05,.42),(2.45,B-.05,.42),.15,0,.15,14); [m.obox((3.4,-B+.1+i*.157,.1),(.1,0,0),(0,.018,0),(0,0,.015),1) for i in range(int((2*B-.15)/.157)+1)]; m.put(False)
    if CSUK[0]:
        for s in(-1,1): # felhajtott szárnyak fejjel lefelé, köztük a forgáspont résével
            a,z=min(s*.05,s*B),max(s*.05,s*B); ext([(2.05,2.16),(2.0,1.42),(2.1,1.4),(2.3,2.03),(3.35,2.16),(3.35,2.21)],a,z,r,.015,2); ext([(2.0,2.18),(2.0,1.42),(2.5,1.62),(3.6,2.12),(3.6,2.2)],min(s*(B-.03),s*(B+.05)),max(s*(B-.03),s*(B+.05)),r,.02,2)
            q=MB(STL()); q.stem((2.12,s*(B+.03),.9),(2.12,s*(B+.03),1.5),.05); q.stem((2.45,s*.3,1.0),(2.45,s*.3,1.6),.04); q.put()
def kombajn_wheels(big,cc,ph):
    rim=paint((.8,.76,.62)); [ (wheel(.65,s*1.12,.9,.62,rim,ph),wheel(-2.05,s*.8,.55,.36,rim,ph)) for s in(-1,1)]; y=flat((.75,.45,.04),.4); m=MB(y,STL()); u0,z0,R=3.02,.93,.46; W=1.1 if CSUK[0] else 2.32
    for i in range(6):
        a=-(i+ph)*1.0472; u,z=u0+math.cos(a)*R,z0+math.sin(a)*R; m.stem((u,-W,z),(u,W,z),.024,0)
        for j in range(int((2*W-.14)/.195)+1): m.stem((u,-W+.07+j*.195,z),(u+.03,-W+.07+j*.195,z-.17),.007,1,None,4)
        for v in(-W+.02,-W*.32,W*.32,W-.02): m.stem((u0,v,z0),(u,v,z),.02,0,None,5)
    m.stem((u0,-W-.04,z0),(u0,W+.04,z0),.045,1); m.put()
RED,BLU,YEL,GRN=(.62,.045,.025),(.025,.115,.42),(.8,.4,.02),(.035,.26,.08)
def vehicle(n,body,wheels,big,cc,cell,cols=12):
    if not want('g_'+n): return
    def sc_(g):
        if not big: return g
        def f(): e=bpy.data.objects.new('i',None); e.instance_type='COLLECTION'; e.instance_collection=g; e.scale=(1.22,)*3; link(e)
        INNER.append(g); return group(f)
    INNER.clear(); b=group(lambda:body(big,cc)); w=[group(lambda:wheels(big,cc,i/3)) for i in range(3)]; B=sc_(b); parts=[[B,sc_(q)] for q in w]; sheet('g_'+n,16,parts,cell,cols); clean()
INNER=[]
_combo=combo
def combo(*a_,**k_): KIDS.extend(q for q in INNER if q not in KIDS); return _combo(*a_,**k_)
vehicle('traktor1',traktor_body,traktor_wheels,False,RED,(33,44,96,62)); vehicle('traktor2',traktor_body,traktor_wheels,True,BLU,(40,53,114,76))
vehicle('kombajn1',kombajn_body,kombajn_wheels,False,YEL,(56,54,140,86)); vehicle('kombajn2',kombajn_body,kombajn_wheels,True,GRN,(68,65,168,106))
CSUK[0]=True; vehicle('kombajn1_ut',kombajn_body,kombajn_wheels,False,YEL,(56,54,140,86)); vehicle('kombajn2_ut',kombajn_body,kombajn_wheels,True,GRN,(68,65,168,106)); CSUK[0]=False
# ---------- munkagépek: a saját közepük az origó (a traktorhoz képesti távolság a photo.js-ben) ----------
def hitch(x0): m=MB(BLK()); m.stem((x0,0,.75),(-.05,0,.72),.05); [m.stem((x0,s*.38,.62),(0,s*.3,.72),.035) for s in(-1,1)]; m.put()
def i_till():
    hitch(1.15); b=paint(BLU); s_=flat((.5,.52,.55),.2,.95); o=bx(-1.1,1.0,-.06,.06,.82,.96,b,.02); o.rotation_euler=(0,0,.0); bx(-.2,-.05,-1.5,1.5,.82,.96,b,.02); m=MB(b,s_)
    for i in range(5):
        v=-1.4+i*.7; u=.35-i*.16; m.stem((u,v,.88),(-.12,v,.88),.05,0); m.stem((u,v,.9),(u-.05,v,.35),.055,0)
        pts=[[(u+.32-.1*a-.42*a*a,v-.2+.42*a,.02+.42*z) if z else (u+.36-.42*a,v-.2+.36*a,.02) for a in(0,.33,.66,1)] for z in(0,.5,1)]
        for z in range(2):
            for a in range(3): m.face([pts[z][a],pts[z][a+1],pts[z+1][a+1],pts[z+1][a]],1)
    m.put(False)
def i_weed():
    hitch(1.1); y=paint(YEL); bx(.1,.22,-2.3,2.3,.82,.94,y,.02); bx(-.45,-.33,-2.3,2.3,.82,.94,y,.02); m=MB(y,flat((.4,.42,.45),.3,.9),BLK()); [m.stem((-.4,v,.88),(.16,v,.88),.04,0) for v in(-2.2,-.75,.75,2.2)]
    for i in range(15): v=-2.2+i*.314; u=.16 if i%2 else -.4; m.stem((u,v,.85),(u-.28,v,.5),.02,1); m.stem((u-.28,v,.5),(u-.02,v,.06),.02,1); m.obox((u+.04,v,.05),(.09,0,0),(0,.07,0),(0,0,.012),1)
    m.put(False); [wheel(-.05,s*1.6,.26,.16,paint(YEL),0,False) for s in(-1,1)]
def i_sow():
    hitch(1.1); g=paint(GRN); ext([(-.35,.95),(-.75,1.75),(.65,1.75),(.25,.95)],-1.5,1.5,g,.04); bx(-.78,.68,-1.53,1.53,1.74,1.83,flat((.02,.12,.04),.4),.03); bx(-.4,.3,-1.5,1.5,.72,.95,BLK(),.03); m=MB(BLK(),flat((.5,.52,.55),.25,.95))
    for i in range(14): v=-1.43+i*.22; m.stem((-.1,v,.85),(-.5,v,.3),.022,0); m.stem((-.5,v-.012,.17),(-.5,v+.012,.17),.17,1,None,16)
    m.stem((-.95,-1.5,.62),(-.95,1.5,.62),.02,0); m.stem((-.7,-1.2,1.0),(-1.05,-1.2,.62),.02,0); m.stem((-.7,1.2,1.0),(-1.05,1.2,.62),.02,0); m.put(); [wheel(.0,s*1.72,.48,.26,paint(CRM)) for s in(-1,1)]
def i_spray():
    hitch(1.75); w=flat((.8,.82,.82),.3); m=MB(w,paint(BLU),BLK(),paint(RED)); m.stem((-.75,0,1.45),(.85,0,1.45),.6,0,.6,30); m.ball((-.75,0,1.45),(.18,.6,.6),0,24,14); m.ball((.85,0,1.45),(.18,.6,.6),0,24,14); m.stem((.1,0,2.02),(.1,0,2.14),.2,1,.2,18); [m.stem((u-.03,0,1.45),(u+.03,0,1.45),.612,2,.612,30) for u in(-.45,.55)]; m.put(); bx(-1.0,1.3,-.35,.35,.75,.92,BLK(),.03)
    m=MB(paint(RED),BLK(),STL()); [m.stem((-1.25,-3.4,z),(-1.25,3.4,z),.03,0) for z in(1.05,1.35)]
    for i in range(18): v=-3.4+i*.4; m.stem((-1.25,v,1.05 if i%2 else 1.35),(-1.25,min(3.4,v+.4),1.35 if i%2 else 1.05),.018,0,None,5); m.stem((-1.25,v,1.05),(-1.25,v,.88),.018,1)
    m.stem((-1.25,0,1.0),(-1.25,0,2.0),.05,1); [m.stem((-1.25,0,1.98),(-1.25,s*2.3,1.36),.013,2) for s in(-1,1)]; m.stem((-.9,-.3,.9),(-1.25,-.3,1.1),.04,1); m.stem((-.9,.3,.9),(-1.25,.3,1.1),.04,1); m.put(); [wheel(0,s*.95,.68,.34,paint(YEL)) for s in(-1,1)]
def i_trailer(cc,load_):
    def f():
        hitch(2.0); p=paint(cc); bx(-1.25,1.6,-.3,.3,.72,.86,BLK(),.03); q=[(-1.35,1.0),(1.35,1.0)]
        bx(-1.35,1.35,-.95,.95,.9,1.0,p,.02)
        for s in(-1,1): ext([(-1.45,1.0),(-1.5,1.85),(1.5,1.85),(1.45,1.0)],min(s*.95,s*1.01),max(s*.95,s*1.01),p,.015,2); [bx(u-.035,u+.035,min(s*1.0,s*1.06),max(s*1.0,s*1.06),.95,1.86,p,.012) for u in(-1.4,-.7,0,.7,1.4)]
        for u in(-1.48,1.42): bx(u,u+.06,-1.0,1.0,1.0,1.85,p,.015)
        [wheel(u,s*1.02,.42,.28,paint(CRM)) for u in(-.55,.5) for s in(-1,1)]; load_()
        if cc==FERT: m=MB(STL(),BLK()); [m.stem((-1.7,s*.4,.75),(-1.7,s*.4,.79),.36,0,.36,20) for s in(-1,1)]; [m.obox((-1.7+math.cos(a)*.18,s*.4+math.sin(a)*.18,.82),(math.cos(a)*.17,math.sin(a)*.17,0),(-math.sin(a)*.015,math.cos(a)*.015,0),(0,0,.04),1) for s in(-1,1) for a in(0,1.57,3.14,4.71)]; m.stem((-1.45,0,.8),(-1.75,0,.8),.05,1); m.put()
    return f
FERT=(.42,.13,.035)
def heap(col,r,n,shape=(1,1,1),rough=.4): # halom sok apró terményből
    def f():
        rs=np.random.default_rng(6); hz_=lambda x,y:1.62+.42*(1-(x/1.4)**2)*(1-(y/.95)**2); b=MB(flat(tuple(q*.55 for q in col),.9)); k=14; g=[[(-1.4+2.8*i/k,-.94+1.88*j/k,hz_(-1.4+2.8*i/k,-.94+1.88*j/k)-r*.6) for i in range(k+1)] for j in range(k+1)]
        for j in range(k):
            for i in range(k): b.face([g[j][i],g[j][i+1],g[j+1][i+1],g[j+1][i]])
        b.put()
        if not n: return
        ms=[flat(tuple(min(1,q*w_) for q in col),rough) for w_ in(.75,1,1.25)]; x,y=rs.uniform(-1.44+r*1.2,1.4-r*1.2,n),rs.uniform(-.94+r*1.1,.94-r*1.1,n); P=np.stack([x,y,hz_(x,y)+rs.uniform(-.2,.3,n)*r],-1)
        for i in range(3):
            m=MB(ms[i],flat((.1,.21,.045),.6)); m.ball((0,0,0),(r*shape[0],r*shape[1],r*shape[2]),0,16 if r>.12 else 8,10 if r>.12 else 6,stripe=1 if r>.12 else None); o=m.src(); q=np.arange(n)%3==i; scatter(o,P[q],rs.random((q.sum(),3))*6.28,rs.uniform(.8,1.15,q.sum()))
    return f
def hay():
    rs=np.random.default_rng(2); heap((.1,.18,.04),.1,0)(); m=MB(L((.09,.17,.03),(.2,.27,.07))); [m.blade((sp(rs,.1),sp(rs,.1),0),rs.random()*6.28,.3,.022,.7,-.6,0,4) for _ in range(16)]; n=520; x,y=rs.uniform(-1.3,1.28,n),rs.uniform(-.82,.82,n); scatter(m.src(),np.stack([x,y,1.56+.5*(1-(x/1.4)**2)*(1-(y/.95)**2)],-1),np.stack([rs.normal(0,.4,n),rs.normal(0,.4,n),rs.random(n)*6.28],-1),rs.uniform(.7,1.2,n))
TR=(28,36,82,56); BL2=(.05,.16,.38)
IMP={'till':(i_till,(24,24,64,38)),'weed':(i_weed,(32,26,76,46)),'sow':(i_sow,(28,32,76,50)),'spray':(i_spray,(46,40,116,66)),'fert':(i_trailer(FERT,heap((.12,.075,.035),.05,1500,rough=.95)),TR),
 'burgonya':(i_trailer(BL2,heap((.27,.145,.055),.065,1300,(1.25,1,.9),.8)),TR),'paprika':(i_trailer(BL2,heap((.38,.01,.005),.06,1300,(1,1,1.6),.25)),TR),'paradicsom':(i_trailer(BL2,heap((.42,.014,.005),.058,1500,rough=.25)),TR),'dinnye':(i_trailer(BL2,heap((.02,.075,.016),.17,120,(1.15,1,1),.65)),TR),'szolo':(i_trailer(BL2,heap((.05,.014,.085),.045,2600,rough=.3)),TR),'alma':(i_trailer(BL2,heap((.36,.014,.01),.058,1500,rough=.25)),TR),'lucerna':(i_trailer(BL2,hay),TR)}
for n,(f,cell) in IMP.items():
    if want('m_'+n): sheet('m_'+n,16,[[group(f)]],cell,8); clean()
# ---------- kerítés ----------
def fence(ax):
    def f():
        rs=np.random.default_rng(1); w=[pbr('kf%d'%i,W_,.6,(.8+i*.15,.62+i*.1,.42+i*.08),.7,1.0) for i in range(2)]; P=(lambda u,v:(u,v)) if ax=='x' else (lambda u,v:(v,-u))
        if ax=='p': box(-.07,-.07,0,.07,.07,1.12,w[0]); return
        for i,z in enumerate((.36,.78)): d=rs.normal(0,.02); a,b=P(0,-.05),P(4,.0); x0,x1=sorted((P(-.02,0)[0]-(.03 if ax=='y' else 0),P(4.02,0)[0]+(.03 if ax=='y' else 0))); y0,y1=sorted((P(-.02,0)[1]-(.03 if ax=='x' else 0),P(4.02,0)[1]+(.03 if ax=='x' else 0))); box(x0,y0,z+d,x1,y1,z+d+.14,w[i])
    return f
for ax,n,fr in(('p','karo',(6,14,16,18)),('x','kerites_x',(6,14,44,34)),('y','kerites_y',(38,14,44,34))):
    if want(n): k=fresh(); fence(ax)(); save(n,combo(*fr,plane_big)); clear(k)
print('VEGE2')
