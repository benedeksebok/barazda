# A feldolgozó épületek (malom, olajütő, pince, sajtműhely) és a termékek képei a web/gfx mappába.
# Ugyanúgy futtatható, mint a render.py; az elok.py-n keresztül annak fényeit, anyagait és eszközeit használja.
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'elok.py'),encoding='utf8').read())
def barrel(x,y,z,r,h,axis=None): # álló vagy fekvő (axis='x') hordó
    wd=flat((.3,.15,.06),.6); hp=flat((.09,.09,.1),.45,.7); P=lambda t,q=0:(x+t,y,z+r) if axis else (x,y,z+t)
    n=8
    for i in range(n):
        f=lambda t:r*(.82+.18*math.sin(math.pi*t)); a,b=i/n,(i+1)/n; m=MB(wd); m.stem(P(a*h),P(b*h),f(a),0,f(b),24); m.put()
    for t in(.12,.32,.68,.88): m=MB(hp); q=r*(.82+.18*math.sin(math.pi*t))*1.025; m.stem(P(t*h-.03),P(t*h+.03),q,0,q,24); m.put()
def malom(): # hollandi típusú szélmalom
    x,y=4.0,-4.0; W=flat(WHITE,.5); w=flat(WOOD); cyl(x,y,0,2.45,.5,M('conc'),2.4); cyl(x,y,.4,2.3,5.6,M('plaster'),1.65); cyl(x,y,5.95,1.95,.18,w); cyl(x,y,6.1,1.9,1.9,M('brown'),.12)
    for z,r in((1.7,2.17),(3.7,1.93)):
        c=y-r*.985; window(x,c+.05,z,.55,.75,None); window2(x+r*.985-.05,y,z,.55,.75,None)
    door(x-.0,y-2.28,.95,1.35); h=(x,y-2.35,6.75); rod((x,y,6.75),h,.13,w); rod(h,(x,h[1]-.14,6.75),.22,w)
    s=flat((.86,.8,.66),.8)
    for k in range(4):
        a=math.radians(28+90*k); u=np.array([math.cos(a),0,math.sin(a)]); v=np.array([-math.sin(a),0,math.cos(a)]); o=np.array(h)+[0,-.08,0]; rod(o,o+u*3.55,.055,w)
        for t in np.arange(.8,3.6,.3): rod(o+u*t,o+u*t+v*.72,.022,w,6)
        for q in(.36,.72): rod(o+u*.8+v*q,o+u*3.5+v*q,.022,w,6)
        p=[o+u*.85+v*.02+[0,.03,0],o+u*3.45+v*.02+[0,.03,0],o+u*3.45+v*.7+[0,.03,0],o+u*.85+v*.7+[0,.03,0]]; quad(p,s)
    sk=flat((.72,.62,.44),.9)
    for dx,dy in((1.75,-2.35),(2.25,-1.95),(2.3,-2.55)): m=MB(sk); m.ball((x+dx,y+dy,.34),(.27,.2,.36),0,16,10); m.ball((x+dx,y+dy,.72),(.1,.08,.09),0,10,6); m.put()
def olajuto():
    x0,x1,y0,y1=.4,5.5,-6.6,-1.2; W=flat(WOOD); gable(x0,x1,y0,y1,2.8,2.0,M('brick'),M('brown'),W,.35); ym=(y0+y1)/2; box(x0-.05,y0-.05,0,x1+.05,y1+.05,.45,M('conc'))
    window(x0+.95,y0,1.2,.8,1.05,None); door(x0+2.55,y0,1.3,2.15); window(x0+4.15,y0,1.2,.8,1.05,None); window2(x1,ym-1.4,1.2,.9,1.0,None); chimney(x0+1.5,ym+.8,3.6,5.6)
    st=M('steel'); 
    for y in(-5.5,-3.2): cyl(6.75,y,.35,.85,2.9,st); cyl(6.75,y,3.25,.88,.45,st,.12); cyl(6.75,y,0,.95,.35,M('conc'))
    g=flat((.62,.42,.04),.4,.3); rod((5.5,-3.2,2.6),(6.1,-3.2,2.6),.07,g); rod((6.75,-5.5,3.7),(6.75,-3.2,3.7),.06,g); barrel(1.0,-7.2,0,.33,.85); barrel(1.75,-7.3,0,.33,.85)
def pince(): # domboldalba épített borospince
    hill=pbr('hill',P_,.35,(.075,.14,.028),.96,1.0,.95,'MIX'); m=MB(hill); m.ball((2.6,-2.0,-.35),(2.3,1.85,2.45),0,48,40); m.v=[(X,Y,max(Z,-.01)) for X,Y,Z in m.v]; m.put(); o=tuft(12,.24,.08,.03,(.07,.15,.02),(.14,.24,.04),seed=3); rs=np.random.default_rng(4); P=[]
    while len(P)<1500:
        a,t=rs.random()*6.283,rs.random()**.5; e=(math.cos(a)*t,math.sin(a)*t); P.append((2.6+2.3*e[0],-2.0+1.85*e[1],-.36+2.45*math.sqrt(max(0,1-t*t))))
    if SNOW[0]: m=MB(snowmat()); m.ball((2.6,-2.0,-.35),(2.5,2.05,2.62),0,48,40); m.v=[(X,Y,max(Z,-.01)) for X,Y,Z in m.v]; m.put(); P=[(x,y,z+.12) for x,y,z in P[:130]] # hótakaró, amelyből csak néhány fűszál látszik ki
    P=[p for p in P if p[2]>0]; n=len(P); scatter(o,P,np.stack([rs.normal(0,.15,n),rs.normal(0,.15,n),rs.random(n)*6.28],-1),rs.uniform(.6,1.2,n))
    x0,x1,y0,y1=3.9,7.4,-3.5,-.6; gable(x0,x1,y0,y1,2.15,1.6,M('plaster'),M('tiles'),flat(WOOD),.3); box(x0-.04,y0-.04,0,x1+.04,y1+.04,.42,flat(BLUE,.55)); c=x0+1.75; box(c-.75,y0-.08,0,c+.75,y0,1.75,flat(WHITE,.5)); box(c-.6,y0-.12,0,c+.6,y0-.08,1.6,flat(WOOD)); box(c-.02,y0-.14,0,c+.02,y0-.12,1.6,flat(DARK)); window2(x1,(y0+y1)/2,.95,.7,.75,BLUE)
    barrel(4.0,-3.98,.0,.36,.9,'x'); barrel(6.75,-3.85,0,.32,.8)
def sajtmuhely():
    x0,x1,y0,y1=.4,6.2,-6.4,-1.2; ym=(y0+y1)/2; gable(x0,x1,y0,y1,2.8,2.2,M('plaster'),M('tiles'),flat(WOOD),.4); G=(.05,.2,.1); box(x0-.05,y0-.05,0,x1+.05,y1+.05,.55,M('conc'))
    window(x0+1.0,y0,1.15,.85,1.1,G); window(x0+4.8,y0,1.15,.85,1.1,G); door(x0+2.9,y0,1.2,2.2); window2(x1,ym,1.15,1.0,1.1,G); chimney(x0+4.2,ym+.7,4.0,5.8)
    m=MB(flat((.8,.5,.06),.45)); m.stem((x0+2.9,y0-.3,2.95),(x0+2.9,y0-.12,2.95),.42,0,.42,32); m.put()
    st=flat((.62,.65,.68),.28,.85); cyl(7.0,-3.3,.3,.72,2.2,st); cyl(7.0,-3.3,2.5,.72,.3,st,.15); cyl(7.0,-3.3,0,.8,.3,M('conc')); rod((6.2,-3.3,2.1),(6.4,-3.3,2.1),.06,st)
    for x,y in((.95,-7.0),(1.55,-7.1),(1.25,-7.5)): cyl(x,y,0,.24,.55,st); cyl(x,y,.55,.24,.15,st,.15); cyl(x,y,.7,.17,.12,st)
UJ={'malom':(malom,(78,92,160,164),2,2),'olajuto':(olajuto,(78,66,160,136),2,2),'pince':(pince,(46,44,128,100),2,1),'sajtmuhely':(sajtmuhely,(78,66,160,136),2,2)}
for n,(f,fr,w_,d_) in UJ.items(): job(n,f,fr,(fr[0],fr[1]+40,fr[2]+110,fr[3]+40),(w_,d_))
for n,(f,fr,w_,d_) in UJ.items(): job(n+'_ho',snowy(f),fr)
# ---------- termékképek a panelekre ----------
def lathe(pts,m,x=0,y=0,k=32): # (r,z) profil megforgatva
    q=MB(m)
    for (r0,z0),(r1,z1) in zip(pts,pts[1:]):
        n=len(q.v); q.v+=[(x+r*math.cos(i/k*6.2832),y+r*math.sin(i/k*6.2832),z) for r,z in((r0,z0),(r1,z1)) for i in range(k)]
        for i in range(k): q.f.append((n+i,n+(i+1)%k,n+k+(i+1)%k,n+k+i)); q.m.append(0)
    o=q.put(); e=o.modifiers.new('w','WELD'); e.merge_threshold=.0005; return o
def bottle(x,y,h,r,body,cap,label):
    lathe([(0,0),(r*.96,0),(r,.02),(r,h*.58),(r*.9,h*.66),(r*.34,h*.8),(r*.32,h*.95),(0,h*.95)],body,x,y); lathe([(0,h*.86),(r*.4,h*.86),(r*.4,h),(0,h)],cap,x,y); lathe([(r*1.015,h*.16),(r*1.015,h*.46)],label,x,y)
def termek(n):
    if n=='liszt':
        sk=flat((.72,.56,.34),.9); q=lambda t,e:math.copysign(abs(t)**e,t); m=MB(sk); K,V=40,24
        prof=[(0,0),(.17,.0),(.205,.03),(.215,.12),(.21,.3),(.195,.4),(.14,.455),(.085,.48),(.075,.5),(.11,.55),(.12,.585),(.0,.575)]
        for r_,z in prof: m.v+=[(r_*1.05*q(math.cos(i/K*6.2832),.62),.05+r_*.8*q(math.sin(i/K*6.2832),.62),z) for i in range(K)]
        for a_ in range(len(prof)-1):
            for i in range(K): m.f.append((a_*K+i,a_*K+(i+1)%K,(a_+1)*K+(i+1)%K,(a_+1)*K+i)); m.m.append(0)
        o=m.put(); u=o.modifiers.new('u','SUBSURF'); u.levels=u.render_levels=1
        w_=MB(flat((.3,.16,.05),.8)); w_.ball((0,.05,.49),(.088,.07,.014),0,24,8); w_.put()
        e=MB(flat((.62,.36,.05),.7)); [e.ball((-.0+s_*(.022+.0*k),-.126,.16+k*.034),(.014,.012,.022),0,10,6) for k in range(4) for s_ in(-1,1)]; e.stem((0,-.126,.08),(0,-.126,.31),.006,0); e.put()
        f=MB(flat((.9,.87,.8),.95)); f.ball((.2,-.16,0),(.15,.12,.1),0,30,16); f.v=[(X,Y,max(0,Z)) for X,Y,Z in f.v]; f.put(); return .88,.21
    if n=='olaj': bottle(-.1,.04,.66,.115,flat((.85,.5,.02),.08),flat((.7,.55,.05),.4),flat((.85,.82,.7),.7)); bottle(.14,-.06,.5,.1,flat((.8,.55,.03),.08),flat((.12,.35,.1),.4),flat((.85,.82,.7),.7)); return .8,.3
    if n=='bor': bottle(-.09,.05,.72,.1,flat((.05,.004,.012),.07),flat((.45,.02,.04),.35),flat((.86,.82,.7),.7)); lathe([(0,0),(.1,.0),(.1,.012),(.014,.03),(.014,.2),(.07,.24),(.1,.32),(.085,.4),(0,.4)],flat((.3,.01,.03),.06),.17,-.08); return .85,.33
    if n=='sajt':
        r,h=.27,.17; y=flat((.82,.52,.09),.45); yy=flat((.9,.68,.22),.5); m=MB(y,yy); k=36; a0,a1=-1.75,.2+3.9
        A=[a0+1.0+(6.2832-1.0)*i/k for i in range(k+1)]; p=lambda a,z:(r*math.cos(a),r*math.sin(a),z)
        for a,b in zip(A,A[1:]): m.face([p(a,0),p(b,0),p(b,h),p(a,h)]); m.face([(0,0,h),p(a,h),p(b,h)])
        for a in(A[0],A[-1]): m.face([(0,0,0),p(a,0),p(a,h),(0,0,h)],1)
        o=m.put(False); 
        for a,t,z in((A[0],.4,.06),(A[0],.65,.12),(A[0],.8,.05),(A[-1],.5,.11),(A[-1],.75,.06)): q=MB(flat((.62,.4,.09),.7)); q.ball((r*t*math.cos(a),r*t*math.sin(a),z),.021,0,12,8); q.put()
        return .7,.1
    if n=='tej': st=flat((.7,.72,.74),.25,.8); lathe([(0,0),(.17,0),(.18,.02),(.18,.34),(.1,.45),(.1,.52),(.135,.54),(.135,.58),(0,.6)],st,-.04,.05); lathe([(0,0),(.075,0),(.085,.2),(0,.2)],flat((.93,.93,.9),.25),.2,-.14); return .85,.28
    if n=='gyapju':
        m=MB(flat((.86,.82,.72),.95)); rs=np.random.default_rng(2)
        for x,y,z in((-.13,-.03,.13),(.14,.02,.13),(.01,.0,.31)):
            for i in range(90): a,u=rs.random()*6.283,rs.uniform(-1,1); q=math.sqrt(1-u*u)*.115; m.ball((x+q*math.cos(a),y+q*math.sin(a),z+u*.105),rs.uniform(.026,.042),0,8,6)
        m.put(); return .72,.2
    if n=='tojas':
        m=MB(flat((.62,.33,.17),.45),flat((.86,.8,.7),.45)); 
        for i,(x,y) in enumerate(((-.14,-.06),(.03,-.13),(.15,.04),(-.03,.08))): m.ball((x,y,.17),(.075,.075,.1),i%2,20,14)
        m.put(); q=MB(L((.5,.36,.12),(.7,.52,.2),.2)); rs=np.random.default_rng(5)
        for i in range(260): a=rs.random()*6.283; r=rs.uniform(.12,.27); q.blade((r*math.cos(a),r*math.sin(a),rs.uniform(.01,.09)),a+1.57+rs.normal(0,.5),rs.uniform(.12,.24),.012,.25,-.3,0,3)
        q.put(); return .68,.12
    if n=='hus':
        m=MB(flat((.5,.1,.07),.35),flat((.86,.72,.62),.45),flat((.85,.8,.7),.5)); m.ball((-.03,0,.16),(.24,.17,.15),0,30,18); m.ball((-.03,.045,.185),(.245,.165,.145),1,30,18); m.stem((.17,-.02,.15),(.36,-.05,.19),.035,2,.03,14); m.ball((.37,-.075,.2),.04,2,14,9); m.ball((.37,-.025,.2),.04,2,14,9); m.put(); return .8,.16
    if n=='tragya':
        rs=np.random.default_rng(6); m=MB(flat((.075,.045,.022),.95),flat((.12,.075,.035),.95)); m.ball((0,0,0),(.27,.23,.24),0,26,14)
        for i in range(220): a=rs.random()*6.283; t=rs.random()**.6; m.ball((.28*t*math.cos(a),.24*t*math.sin(a),.245*math.sqrt(1-t*t*.95)),rs.uniform(.018,.045),i%2,8,6)
        m.v=[(X,Y,max(0,Z)) for X,Y,Z in m.v]; m.put(); q=MB(L((.5,.36,.12),(.66,.5,.2),.2))
        for i in range(70): a=rs.random()*6.283; t=rs.random()**.6; q.blade((.28*t*math.cos(a),.24*t*math.sin(a),.25*math.sqrt(1-t*t*.95)),rs.random()*6.28,rs.uniform(.08,.18),.012,.3,-.5,0,3)
        q.put(); return .72,.13
for n in('liszt','olaj','bor','sajt','tej','gyapju','tojas','hus','tragya'):
    if not want('icon_'+n): continue
    k=fresh(); w_,zc=termek(n); w=w_/MU; save('icon_'+n,raw(w/2,w/2+zc*9.8,w,w,192/w,SPP)); clear(k); clean()
