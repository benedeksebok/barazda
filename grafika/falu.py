# A falu szintjeihez tartozó épületek (harangláb, raktár, vásár, iskola, üzletek, vásárcsarnok, városháza, emeletes házak), az utcakő, a járókelők és a teherautó képei a web/gfx mappába.
# Ugyanúgy futtatható, mint a render.py; az elok.py-n keresztül annak fényeit, anyagait és eszközeit használja. Az utcakőhöz a cobblestone_floor_04 anyag kell.
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'elok.py'),encoding='utf8').read())
def wallm(c): return pbr('fw',P_,.35,c,.85,.6,mode='MIX')
def roofm(c=None): return pbr('fr',T_,.27,c or (.85,.52,.43),.72 if c else .65,1.1,mode='MIX' if c else 'MULTIPLY')
GREEN=(.03,.16,.07); RED=(.5,.035,.025); GOLD=(.8,.5,.08); COPPER=(.12,.3,.25); CREAM=(.86,.8,.66)
def hip(x0,x1,y0,y1,z,rh,m,oh=.4): # kontytető, a gerinc az x tengellyel párhuzamos
    a,b,c,d=(x0-oh,y0-oh,z),(x1+oh,y0-oh,z),(x1+oh,y1+oh,z),(x0-oh,y1+oh,z); ym=(y0+y1)/2; r=min((y1-y0)/2+oh,(x1-x0)/2+oh-.05); p,q=(x0-oh+r,ym,z+rh),(x1+oh-r,ym,z+rh); w=flat(WOOD)
    for f in([a,b,q,p],[b,c,q],[c,d,p,q],[d,a,p]): slab(f,m,-.14,w)
def awning(x0,x1,y,z,c1,c2,d=1.1,n=8): # csíkos napellenző az y0 homlokzaton
    for i in range(n):
        u,v=x0+(x1-x0)*i/n,x0+(x1-x0)*(i+1)/n; m=flat(c1 if i%2 else c2,.8); quad([(u,y-d,z-.55),(v,y-d,z-.55),(v,y,z),(u,y,z)],m); quad([(u,y-d,z-.8),(v,y-d,z-.8),(v,y-d,z-.55),(u,y-d,z-.55)],m)
def shopfront(x0,x1,y,h=2.3): # kirakat ajtóval
    W=flat(WHITE,.5); c=x1-1.1; box(x0,y-.06,0,x1,y,h,W); box(x0+.12,y-.09,.55,c-.12,y-.05,h-.15,flat(GLASS,.08)); box(c,y-.09,.05,x1-.12,y-.05,h-.15,flat(WOOD)); box((x0+c)/2-.03,y-.11,.55,(x0+c)/2+.03,y-.08,h-.15,W)
def crate(x,y,z,c,s=.55): # láda terménnyel
    box(x,y-s,z,x+s,y,z+.28,flat((.36,.22,.1),.8)); m=MB(flat(c,.5))
    for i in range(3):
        for j in range(3): m.ball((x+s*(.2+.3*i),y-s*(.2+.3*j),z+.3),.1,0,8,6)
    m.put()
def stall(x,y,c1,w=2.6): # piaci stand, az eleje -y felé néz
    p=flat(WOOD)
    for a in(0,w):
        for b in(0,1.7): rod((x+a,y-b,0),(x+a,y-b,2.0 if b else 2.6),.05,p,6)
    box(x,y-1.6,.0,x+w,y-.8,.85,M('plank')); n=6
    for i in range(n): u,v=x-.15+(w+.3)*i/n,x-.15+(w+.3)*(i+1)/n; m=flat(c1 if i%2 else (.82,.8,.74),.8); quad([(u,y-2.0,1.9),(v,y-2.0,1.9),(v,y+.1,2.65),(u,y+.1,2.65)],m); quad([(u,y-2.0,1.68),(v,y-2.0,1.68),(v,y-2.0,1.9),(u,y-2.0,1.9)],m)
    for i,c in enumerate(((.5,.03,.02),(.75,.42,.04),(.12,.3,.04),(.5,.03,.02))): crate(x+.08+i*.63,y-.9,.85,c)
def flag(x,y,z,h): # nemzeti színű zászló
    rod((x,y,z),(x,y,z+h),.045,flat(GREY,.4,.6),8)
    for i,c in enumerate(((.45,.03,.03),(.85,.85,.82),(.03,.2,.08))): box(x+.05,y-.02,z+h-.3-.27*i,x+1.35,y+.02,z+h-.03-.27*i,flat(c,.8))
# ---------- 1. szint: tanyasor ----------
def haranglab():
    x,y=2.0,-2.0; w=M('plank'); r=roofm((.17,.08,.055))
    for a in(-1,1):
        for b in(-1,1): rod((x+a*.95,y+b*.95,0),(x+a*.5,y+b*.5,3.9),.11,w)
    for z,k in((1.0,.84),(2.6,.65)):
        for a in(-1,1): rod((x-k,y+a*k,z),(x+k,y+a*k,z),.07,w); rod((x+a*k,y-k,z),(x+a*k,y+k,z),.07,w)
    q=[(x-1.35,y-1.35,1.25),(x+1.35,y-1.35,1.25),(x+1.35,y+1.35,1.25),(x-1.35,y+1.35,1.25)]; t=[(x-.62,y-.62,2.0),(x+.62,y-.62,2.0),(x+.62,y+.62,2.0),(x-.62,y+.62,2.0)]
    for i in range(4): slab([q[i],q[(i+1)%4],t[(i+1)%4],t[i]],r,-.1,w)
    b=[(x-.95,y-.95,3.8),(x+.95,y-.95,3.8),(x+.95,y+.95,3.8),(x-.95,y+.95,3.8)]
    for i in range(4): slab([b[i],b[(i+1)%4],(x,y,6.0)],r,-.1,w)
    m=MB(flat((.45,.27,.06),.3,.9)); m.stem((x,y,2.85),(x,y,3.4),.4,0,.2,24); m.put(); rod((x,y,3.4),(x,y,3.8),.04,flat(DARK)); au=flat(GOLD,.3,.9); rod((x,y,5.9),(x,y,6.7),.035,au); rod((x-.2,y,6.42),(x+.2,y,6.42),.035,au)
def raktar(): # kis raktár rakodórámpával, itt állnak meg a teherautók
    x0,x1,y0,y1=.7,9.9,-8.3,-2.9; w=flat(WOOD); W=flat(CREAM,.6); c=M('conc'); br=pbr('rb',T_,.8,(.55,.2,.12),.7,.5); gable(x0,x1,y0,y1,4.1,2.0,M('plank'),M('iron'),w,.4); box(x0-.06,y0-.06,0,x1+.06,y1+.06,1.0,br)
    box(x0,y0-1.5,0,x1,y0,.75,c); box(x0-.03,y0-1.53,.62,x1+.03,y0,.78,M('plank'))
    for u in(2.6,6.2): # tolókapuk
        box(u-1.1,y0-.06,.78,u+1.1,y0,3.15,flat(DARK,.9)); box(u-1.1,y0-.12,.78,u-.1,y0-.05,3.15,flat(GREEN,.6)); [box(u-1.1,y0-.15,z,u-.1,y0-.11,z+.1,W) for z in(.85,1.9,3.0)]; box(u-1.3,y0-.16,3.15,u+1.3,y0-.04,3.27,flat(GREY,.4,.7))
    slab([(x0-.1,y0-1.75,3.3),(x1+.1,y0-1.75,3.3),(x1+.1,y0,3.95),(x0-.1,y0,3.95)],M('iron'),-.08,w) # előtető
    for u in(x0+.1,(x0+x1)/2-.75,x1-.1): rod((u,y0-1.4,.75),(u,y0-1.4,3.42),.07,w,8)
    for i in range(4): box(x1,y0-1.4,0,x1+.3*(4-i),y0-.4,.19*(i+1),c) # lépcső
    window2(x1,-6.9,1.6,.9,1.0,None); window2(x1,-4.3,1.6,.9,1.0,None); box(x1,-5.95,4.1,x1+.05,-5.25,4.8,flat(DARK,.8)); sk=flat((.7,.6,.42),.9)
    crate(8.0,y0-.25,.78,(.5,.03,.02),.7); crate(8.75,y0-.25,.78,(.12,.3,.04),.7); crate(8.35,y0-.3,1.1,(.75,.42,.04),.7)
    for u,z in((4.0,.95),(4.65,.95),(4.32,1.22)): m=MB(sk); m.ball((u,y0-.55,z),(.36,.4,.17),0,16,10); m.put()
# ---------- 2. szint: falu, terményverseny ----------
def vasar():
    cx,cy,R=3.1,-3.0,2.35; n=16; W=(.86,.83,.76)
    for i in range(n):
        a,b=i/n*6.2832,(i+1)/n*6.2832; m=flat(RED if i%2 else W,.8); p=lambda t,r,z:(cx+r*math.cos(t),cy+r*math.sin(t),z)
        quad([p(a,R,0),p(b,R,0),p(b,R,1.9),p(a,R,1.9)],m); s=quad([p(a,R*1.1,1.8),p(b,R*1.1,1.8),p(b,.12,4.3),p(a,.12,4.3)],m); quad([p(a,R*1.1,1.55),p(b,R*1.1,1.55),p(b,R*1.1,1.82),p(a,R*1.1,1.82)],m)
    if SNOW[0]: m=MB(snowmat()); m.stem((cx,cy,1.92),(cx,cy,4.42),R*1.08,0,.1,32); m.put()
    a=-.785; box(cx+R*math.cos(a)-.02,cy+R*math.sin(a)-.02,0,cx+R*math.cos(a)+.02,cy+R*math.sin(a)+.02,.02,flat(DARK)); e=[(cx+(R+.03)*math.cos(t),cy+(R+.03)*math.sin(t)) for t in(-1.0,-.57)]; quad([(*e[0],0),(*e[1],0),(*e[1],1.5),(*e[0],1.5)],flat(DARK,.9)); flag(cx,cy,4.2,1.5)
    stall(4.9,-5.0,GREEN,2.5); stall(1.0,-5.9,(.05,.16,.42),2.5); w=flat(WOOD); P=[(.35,-7.7),(3.9,-7.7),(7.7,-7.6),(7.7,-3.9),(7.6,-.4)]
    for p in P: rod((*p,0),(*p,2.9),.05,w,6)
    c=[RED,(.75,.5,.03),(.05,.16,.42),(.05,.3,.1)]
    for p,q in zip(P,P[1:]): # zászlófüzér
        pts=[np.array([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,2.85-1.6*t*(1-t)]) for t in np.linspace(0,1,10)]
        for i,(u,v) in enumerate(zip(pts,pts[1:])): rod(u,v,.012,w,4); m=(u+v)/2; quad([tuple(u*.9+v*.1),tuple(m-[0,0,.42]),tuple(v*.9+u*.1)],flat(c[i%4],.8))
# ---------- 3. szint: nagyközség ----------
def iskola():
    x0,x1,y0,y1=.6,10.4,-8.6,-2.8; W=flat(WHITE,.5); gable(x0,x1,y0,y1,3.5,2.6,wallm((.8,.6,.24)),roofm(),flat(WOOD),.45); box(x0-.05,y0-.05,0,x1+.05,y1+.05,.55,M('conc')); c=(x0+x1)/2
    gable_front(c-1.5,c+1.5,y0-.9,y0+2.9,3.7,1.5,wallm((.84,.66,.3)),roofm())
    for x in(1.65,3.15,7.85,9.35): window(x,y0,1.25,.85,1.55,None)
    door(c,y0-.9,1.3,2.4); box(c-1.0,y0-1.7,0,c+1.0,y0-.9,.16,M('conc'))
    for y in(-7.3,-5.7,-4.1): window2(x1,y,1.3,.95,1.5,None)
    ym=(y0+y1)/2; box(c-.5,ym-.5,5.6,c+.5,ym+.5,7.0,W); box(c-.3,ym-.52,6.1,c+.3,ym-.5,6.8,flat(DARK)); box(c+.5,ym-.3,6.1,c+.52,ym+.3,6.8,flat(DARK)); g=flat(COPPER,.45,.3); b=[(c-.65,ym-.65,7.0),(c+.65,ym-.65,7.0),(c+.65,ym+.65,7.0),(c-.65,ym+.65,7.0)]
    for i in range(4): quad([b[i],b[(i+1)%4],(c,ym,8.2)],g)
    flag(1.3,-10.4,0,5.0)
def gable_front(x0,x1,y0,y1,wh,rh,wall,roof): # oromzat az y0 homlokzaton, a gerinc az y tengellyel párhuzamos
    xm=(x0+x1)/2; t=wh+rh; oh=.3; dz=oh*rh/(xm-x0); w=flat(WOOD); quad([(x0,y0,0),(x1,y0,0),(x1,y0,wh),(xm,y0,t),(x0,y0,wh)],wall); quad([(x1,y0,0),(x1,y1,0),(x1,y1,wh),(x1,y0,wh)],wall); quad([(x0,y1,0),(x0,y0,0),(x0,y0,wh),(x0,y1,wh)],wall)
    slab([(x0-oh,y1,wh-dz),(x0-oh,y0-oh,wh-dz),(xm,y0-oh,t),(xm,y1,t)],roof,-.14,w); slab([(x1+oh,y0-oh,wh-dz),(x1+oh,y1,wh-dz),(xm,y1,t),(xm,y0-oh,t)],roof,-.14,w)
def uzletek(): # három összeépült bolt
    for i,(c,r,a,h) in enumerate((((.72,.38,.24),None,(RED,(.85,.82,.75)),3.9),((.5,.58,.66),(.17,.08,.055),((.05,.16,.42),(.85,.82,.75)),4.6),((.86,.78,.6),(.3,.07,.05),(GREEN,(.85,.82,.75)),4.1))):
        x0=.4+i*3.45; x1=x0+3.45; gable(x0,x1,-8.2,-2.2,h,2.2,wallm(c),roofm(r),flat(WOOD),.12); shopfront(x0+.3,x1-.3,-8.2); awning(x0+.15,x1-.15,-8.26,2.9,*a)
        if h>4.5: window(x0+1.72,-8.2,3.25,.8,.9,None)
        chimney(x0+1.0,-4.4,h+1.0,h+2.7)
    window2(10.75,-6.6,1.2,1.0,1.3,GREEN); window2(10.75,-3.8,1.2,1.0,1.3,GREEN)
    for k,c in enumerate(((.5,.03,.02),(.75,.42,.04),(.12,.3,.04))): crate(8.0+k*.62,-9.0,.0,c)
# ---------- 4. szint: mezőváros ----------
def csarnok(): # vásárcsarnok
    x0,x1,y0,y1=.6,15.4,-9.4,-2.4; br=pbr('cb',T_,.8,(.55,.17,.1),.72,.5); W=flat(CREAM,.6); ym=(y0+y1)/2; gable(x0,x1,y0,y1,3.9,2.3,br,M('iron'),W,.35); box(x0-.06,y0-.06,0,x1+.06,y1+.06,.5,M('conc')); box(x0-.07,y0-.07,3.55,x1+.07,y1+.07,3.8,W)
    gable(x0+2.5,x1-2.5,ym-1.1,ym+1.1,6.4,.7,flat(GLASS,.12),M('iron'),W,.25); 
    for i in range(12): x=x0+2.5+(x1-x0-5)*i/11; box(x-.05,ym-1.14,5.2,x+.05,ym-1.08,6.4,W)
    def arch(x,w,h):
        n=14; r=w/2
        for k,m,o in((r+.16,W,.04),(r,flat(GLASS,.1),.08)): quad([(x-k,y0-o,0),(x+k,y0-o,0)]+[(x+k*math.cos(t),y0-o,h-r+k*math.sin(t)) for t in np.linspace(0,math.pi,n)],m)
        for q in(-.33,0,.33): box(x+q*w-.03,y0-.12,0,x+q*w+.03,y0-.08,h-r+math.sqrt(max(0,r*r-(q*w)**2)),W)
        box(x-r,y0-.12,h-r-.04,x+r,y0-.08,h-r+.04,W)
    for x in(2.3,4.9,11.1,13.7): arch(x,1.7,2.9)
    gable_front(6.2,9.8,y0-.5,y0+3.4,4.3,1.9,br,M('iron')); y0-=.5; arch(8.0,2.3,3.4); m=MB(W,flat((.8,.8,.76),.4)); m.stem((8,y0,4.75),(8,y0-.08,4.75),.55,0,.55,32); m.stem((8,y0-.08,4.75),(8,y0-.1,4.75),.45,1,.45,32); m.put(); box(7.97,y0-.13,4.75,8.03,y0-.1,5.12,flat(DARK)); box(8.0,y0-.13,4.72,8.28,y0-.1,4.78,flat(DARK)); y0+=.5
    for y in(-7.9,-5.9,-3.9): window2(x1,y,1.2,1.1,1.7,None)
    flag(8.0,y0+1,5.8,2.6)
def stand(): stall(.35,-.35,RED,2.7); stall(1.1,-2.05,(.05,.16,.42),2.6)
def emeletes(v): # emeletes városi ház
    w=6.6; x0,x1,y0,y1=.5,.5+w,-6.9,-1.0; h=5.3+(v==1)*.4; wl=wallm([(.84,.62,.3),(.66,.36,.27),(.52,.62,.55)][v]); W=flat(CREAM,.6); r=roofm([None,(.075,.08,.1),(.3,.07,.05)][v]); 
    if v==1: box(x0,y0,0,x1,y1,h,wl); hip(x0,x1,y0,y1,h,2.2,r,.35)
    else: gable(x0,x1,y0,y1,h,2.3,wl,r,flat(WOOD),.3)
    for z in(0,2.75,h-.28): box(x0-.08,y0-.08,z,x1+.08,y1+.08,z+(.4 if z==0 else .2),M('conc') if z==0 else W)
    for x in(.18,.5,.82): window(x0+w*x,y0,3.35,.85,1.35,None)
    for y in(-5.4,-2.6): window2(x1,y,3.3,.95,1.35,None)
    if v==2: shopfront(x0+.4,x1-.5,y0); awning(x0+.25,x1-.35,y0-.06,2.75,(.5,.2,.03),(.85,.82,.75),.9)
    else: window(x0+w*.18,y0,1.0,.85,1.25,None); window(x0+w*.82,y0,1.0,.85,1.25,None); door(x0+w*.5,y0,1.05,2.2)
    window2(x1,-5.4,1.0,.95,1.25,None); window2(x1,-2.6,1.0,.95,1.25,None); chimney(x0+w*.3,(y0+y1)/2+.8,h+1.0,h+2.9)
# ---------- 5. szint: város ----------
def varoshaza():
    x0,x1,y0,y1=.6,11.4,-9.4,-2.6; w=wallm((.86,.68,.32)); W=flat(CREAM,.6); h=6.3; box(x0,y0,0,x1,y1,h,w); hip(x0,x1,y0,y1,h,2.5,roofm(),.4); c=6.0
    for z,t in((0,.6),(3.15,.22),(h-.32,.32)): box(x0-.1,y0-.1,z,x1+.1,y1+.1,z+t,M('conc') if z==0 else W)
    for x in(x0,x1-.4): box(x,y0-.06,0,x+.4,y0,h,W)
    for x in(1.75,3.35,8.65,10.25): window(x,y0,1.15,.9,1.5,None); window(x,y0,3.95,.9,1.6,None)
    for y in(-8.0,-6.0,-4.0): window2(x1,y,1.2,1.0,1.4,None); window2(x1,y,3.9,1.0,1.5,None)
    a,b,d=c-1.45,c+1.45,y0-.7; box(a,d,0,b,y0+2.2,10.6,w)
    for z,t in((3.15,.22),(6.2,.3),(8.0,.2),(10.45,.3)): box(a-.12,d-.12,z,b+.12,y0+2.32,z+t,W)
    door(c,d,1.5,2.5); window(c,d,4.0,1.1,1.7,None); box(a,d-.8,0,b,d,.18,M('conc')); box(a+.1,d-.75,3.2,b-.1,d,3.3,W); [box(x-.03,d-.75,3.3,x+.03,d-.7,3.95,flat(DARK,.5)) for x in np.linspace(a+.13,b-.13,9)]; box(a+.1,d-.76,3.92,b-.1,d-.69,4.0,flat(DARK,.5))
    f=flat((.88,.87,.82),.4); k=flat(DARK,.5); yc=(d+y0+2.2)/2; m=MB(k,f); z=9.25
    m.stem((c,d,z),(c,d-.06,z),.95,0,.95,40); m.stem((c,d-.06,z),(c,d-.09,z),.83,1,.83,40); m.stem((b,yc,z),(b+.06,yc,z),.95,0,.95,40); m.stem((b+.06,yc,z),(b+.09,yc,z),.83,1,.83,40); m.put()
    box(c-.04,d-.13,z,c+.04,d-.09,z+.7,k); box(c,d-.13,z-.05,c+.5,d-.09,z+.05,k); box(b+.09,yc-.04,z,b+.13,yc+.04,z+.7,k); box(b+.09,yc,z-.05,b+.13,yc+.5,z+.05,k)
    g=flat(COPPER,.45,.3); pr=[(1.0,0),(1.02,.5),(.86,1.0),(.52,1.4),(.3,1.6),(.3,2.2)]; Q=[(-1.6,-1.6),(1.6,-1.6),(1.6,1.6),(-1.6,1.6)]
    for (r,u),(s,v) in zip(pr,pr[1:]):
        for i in range(4): p,q=Q[i],Q[(i+1)%4]; quad([(c+p[0]*r,yc+p[1]*r,10.75+u),(c+q[0]*r,yc+q[1]*r,10.75+u),(c+q[0]*s,yc+q[1]*s,10.75+v),(c+p[0]*s,yc+p[1]*s,10.75+v)],g)
    for i in range(4): p,q=Q[i],Q[(i+1)%4]; quad([(c+p[0]*.38,yc+p[1]*.38,12.95),(c+q[0]*.38,yc+q[1]*.38,12.95),(c,yc,14.7)],g)
    m=MB(flat(GOLD,.25,.9)); m.ball((c,yc,14.75),.16); m.put(); flag(a-.6,d-.4,0,6.5)
def sajatbolt(): # a gazda saját boltja
    x0,x1,y0,y1=.5,6.7,-6.4,-1.1; W=flat(CREAM,.6); gable(x0,x1,y0,y1,4.6,2.4,wallm((.88,.84,.72)),roofm(),flat(WOOD),.35); box(x0-.05,y0-.05,0,x1+.05,y1+.05,.45,flat(GREEN,.6)); shopfront(x0+.4,x1-.4,y0); awning(x0+.2,x1-.2,y0-.06,3.0,GREEN,(.86,.83,.76),1.3,10)
    box(x0+.9,y0-.12,3.2,x1-.9,y0,4.1,flat(GREEN,.5)); au=flat(GOLD,.35,.6); m=MB(au)
    for i in range(5): # búzakalász a cégéren
        x=x0+1.6+i*.75; rod((x,y0-.16,3.3),(x,y0-.16,3.75),.03,au,6)
        for j in range(3): m.ball((x-.07,y0-.17,3.6+j*.13),(.06,.04,.09)); m.ball((x+.07,y0-.17,3.6+j*.13),(.06,.04,.09))
    m.put(); window2(x1,-2.7,1.2,.95,1.2,GREEN); window2(x1,-4.7,1.2,.95,1.2,GREEN); window2(x1,-3.7,3.6,.9,1.1,GREEN); chimney(x0+1.7,-2.9,5.4,7.6)
    for k,c in enumerate(((.5,.03,.02),(.75,.42,.04),(.12,.3,.04),(.7,.55,.1))): crate(x0+.6+k*.68,y0-.55,.0,c,.6)
def kut(): # szökőkút
    x,y=2.0,-2.0; s=pbr('ks',P_,.5,(.55,.52,.46),.9,1.0,mode='MIX'); w=flat((.05,.2,.27),.06); cyl(x,y,0,1.75,.14,s); cyl(x,y,.1,1.5,.5,s); cyl(x,y,.6,1.34,.02,w); cyl(x,y,.6,.2,1.0,s); cyl(x,y,1.55,.25,.22,s,.75); cyl(x,y,1.77,.66,.02,w); cyl(x,y,1.75,.12,.55,s); m=MB(flat((.75,.85,.9),.15)); 
    for i in range(10):
        a=i/10*6.2832; u=[(x+math.cos(a)*r,y+math.sin(a)*r,z) for r,z in((.05,2.35),(.3,2.55),(.62,2.2),(.85,1.4),(.95,.65))]
        for p,q in zip(u,u[1:]): m.stem(p,q,.022,0,.022,5)
    m.put()
def lampa():
    x,y=0,0; k=flat((.02,.035,.03),.4,.5); cyl(x,y,0,.14,.35,k,.09); rod((x,y,.3),(x,y,2.9),.05,k); cyl(x,y,2.85,.1,.42,flat((.95,.85,.6),.3),.17); cyl(x,y,3.27,.24,.18,k,.03)
def ko(): plane(groundmat(lambda nt:mix(nt,.5,tex(nt,'cobblestone_floor_04/Diffuse',gpos(nt,10)),(.17,.15,.125)),'cobblestone_floor_04',.9,.85),lambda X,Y:hz(X,Y,2.0,13)*.05)
# név: (építő, keret ox,oy,w,h, kicsinyítés)
A1=(36,60,72,96)
FALU={'haranglab':(haranglab,(36,60,72,96),1),'vasar':(vasar,(78,46,160,116),1),'raktar':(raktar,(78,56,160,126),.74),'iskola':(iskola,(78,56,160,126),.7),'uzletek':(uzletek,(78,56,160,126),.7),'csarnok':(csarnok,(78,56,192,144),.75),'stand':(stand,(36,32,72,68),1),
 'varoshaza':(varoshaza,(78,92,160,164),.66),'sajatbolt':(sajatbolt,A1,.56),'kut':(kut,(36,30,72,66),1),'lampa':(lampa,(10,36,20,42),1),**{'e%d'%v:(lambda v=v:emeletes(v),A1,.535) for v in range(3)}}
for n,(f,fr,k) in FALU.items(): job(n,f,fr,(fr[0],fr[1]+40,fr[2]+110,fr[3]+40),None,(k,0,0))
for n,(f,fr,k) in FALU.items(): job(n+'_ho',snowy(f),fr,None,None,(k,0,0))
job('ko',ko,(0,0,512,256))
# ---------- járókelők: 0–3 lépés, 4 áll; a házakhoz illő, kicsinyített méretben ----------
EMBER=[dict(top=(.05,.13,.36),leg=(.05,.05,.07),hat=(.5,.36,.16),h=1),dict(top=(.55,.05,.06),leg=(.5,.32,.22),hair=(.09,.04,.02),skirt=(.08,.12,.3),h=.95),dict(top=(.75,.5,.05),leg=(.06,.12,.3),hair=(.25,.13,.04),h=.72),dict(top=(.62,.6,.54),leg=(.16,.1,.06),hair=(.3,.28,.26),bag=1,h=.98)]
def ember(d,f):
    K=.72*d['h']; P=lambda *q:tuple(np.array(q)*K); m=MB(flat(d['top'],.8),flat(d['leg'],.8),flat((.62,.36,.24),.6),flat(d.get('hair') or d.get('hat'),.8),flat((.03,.022,.018),.6),flat(d.get('skirt',(.4,.2,.06)),.8)); up=0 if f in(1,3) else -.02
    for i,s in enumerate((-1,1)):
        ph=6.283*(f/4+i*.5); dx,dz=(0,0) if f==4 else (.27*math.sin(ph),max(0,math.cos(ph))*.09); kn=P(dx*.45+.03,s*.1,.46+dz*.6); m.cap(P(0,s*.09,.88+up),kn,.095*K,.075*K,1); m.cap(kn,P(dx,s*.1,.09+dz),.072*K,.055*K,1); m.ball(P(dx+.05,s*.1,.05+dz),P(.13,.065,.055),4)
        a=-dx*.8; m.cap(P(0,s*.22,1.4+up),P(a*.5-.02,s*.27,1.14+up),.065*K,.055*K,0); m.cap(P(a*.5-.02,s*.27,1.14+up),P(a+.06,s*.26,.92+up),.05*K,.045*K,0); m.ball(P(a+.07,s*.26,.87+up),.055*K,2)
        if d.get('bag') and s>0: m.obox(P(a+.07,s*.28,.68+up),P(.13,0,0),P(0,.05,0),P(0,0,.13),5)
    m.cap(P(0,0,.95+up),P(.01,0,1.36+up),.165*K,.19*K,0); m.cap(P(.01,0,1.45+up),P(.02,0,1.55+up),.06*K,.06*K,2); m.ball(P(.03,0,1.68+up),P(.125,.115,.145),2)
    if 'skirt' in d: m.stem(P(0,0,1.02+up),P(0,0,.5+up),.17*K,5,.29*K,16)
    if 'hat' in d: m.stem(P(.03,0,1.74+up),P(.03,0,1.765+up),.24*K,3,.23*K,18); m.stem(P(.03,0,1.76+up),P(.03,0,1.89+up),.13*K,3,.11*K,18)
    else: m.ball(P(-.01,0,1.73+up),P(.135,.13,.13),3); 'skirt' in d and m.ball(P(-.13,0,1.62+up),P(.075,.1,.13),3)
    m.put()
for i,d in enumerate(EMBER):
    if want('a_ember%d'%i): sheet('a_ember%d'%i,8,[[group(lambda:ember(d,f))] for f in range(5)],(8,16,24,22),10); clean()
# ---------- platós teherautó üresen és háromféle rakománnyal ----------
def teher_body(big,load):
    CGL[0]=glass(); p,b=paint((.03,.2,.085)),BLK(); w=paint(CRM); g=flat((.09,.095,.105),.6,.3); wd=M('plank'); bx(-2.6,2.3,-.36,.36,.5,.74,g,.03)
    ext([(1.0,.5),(1.0,1.42),(2.36,1.34),(2.5,1.1),(2.5,.5)],-.86,.86,p,.08,4); ext([(1.02,1.36),(1.06,2.12),(1.98,2.12),(2.34,1.36)],-.78,.78,CGL[0],.05); ext([(.98,2.08),(1.04,2.24),(1.98,2.24),(2.1,2.09)],-.84,.84,w,.06); m=MB(p,b,STL())
    for s in(-1,1):
        for q,r in(((1.04,1.38),(1.08,2.12)),((1.5,1.38),(1.5,2.12)),((2.33,1.36),(1.99,2.12))): m.stem((q[0],s*.77,q[1]),(r[0],s*.77,r[1]),.04,0,None,8)
        m.stem((2.2,s*.84,1.45),(2.28,s*1.0,1.52),.014,1); m.obox((2.28,s*1.03,1.58),(.02,0,0),(0,.06,0),(0,0,.13),1); bx(1.02,2.44,min(s*.862,s*.872),max(s*.862,s*.872),.98,1.08,w,0)
        ext([(1.72+math.cos(t)*.56,.42+math.sin(t)*.56) for t in np.linspace(.15,3,14)]+[(1.72+math.cos(t)*.47,.42+math.sin(t)*.47) for t in np.linspace(3,.15,14)],min(s*.62,s*.93),max(s*.62,s*.93),b,.01,2); bx(-2.72,-2.66,min(s*.55,s*.78),max(s*.55,s*.78),.68,.78,flat((.7,.03,.02),.2),0)
    m.put(); bx(2.48,2.6,-.88,.88,.42,.6,STL(),.03); bx(2.49,2.52,-.4,.4,.72,1.0,b,0); lights([(2.51,s*.62,.86) for s in(-1,1)]); driver(1.45,1.2,(.1,.2,.4),(.5,.36,.16)); bx(.86,.94,-.86,.86,.9,1.95,b,.02)
    bx(-2.66,.84,-.92,.92,.82,.94,wd,.01) # plató, alacsony oldalfalakkal
    for s in(-1,1): bx(-2.66,.84,min(s*.88,s*.94),max(s*.88,s*.94),.94,1.3,p,.012); [bx(u-.03,u+.03,min(s*.93,s*.98),max(s*.93,s*.98),.84,1.32,w,.01) for u in(-2.6,-1.75,-.9,-.05,.78)]
    bx(-2.7,-2.64,-.92,.92,.94,1.3,p,.012); bx(.8,.86,-.92,.92,.94,1.3,p,.012)
    if load: load()
def teher_wheels(big,load,ph):
    for s in(-1,1): wheel(1.72,s*.75,.42,.24,paint(CRM),ph); wheel(-1.7,s*.74,.42,.3,paint(CRM),ph)
def r_gabona(): # ömlesztett termény
    old=set(CUR[0].objects); heap((.62,.4,.11),.045,1500)()
    for o in set(CUR[0].objects)-old: o.scale=(1.2,.92,1); o.location=(-.88,0,-.42)
def r_lada(): # ládák zöldséggel, gyümölccsel
    w=flat((.42,.26,.12),.8); C=((.5,.03,.02),(.75,.42,.04),(.12,.3,.04),(.55,.36,.16)); rs=np.random.default_rng(3); n=0
    for z,us in((.95,(-2.55,-1.71,-.87,-.03)),(1.41,(-2.13,-1.29,-.45))):
        for u in us:
            for v in(-.84,.02):
                x1=u+.8; y1=v+.82; bx(u,x1,v,y1,z,z+.4,w,.02); bx(u-.01,x1+.01,v-.01,y1+.01,z+.17,z+.22,flat((.2,.11,.05),.8),0); m=MB(flat(C[n%4],.45)); n+=1
                for i in range(5):
                    for j in range(5): m.ball((u+.1+i*.15,v+.11+j*.15,z+.42+rs.uniform(-.02,.03)),.09,0,8,6)
                m.put()
def r_aru(): # zsákok, hordók, ládák
    sk=flat((.7,.6,.42),.9)
    for z,us in((1.08,(-2.35,-1.75,-1.15)),(1.32,(-2.05,-1.45)),(1.56,(-1.75,))):
        for u in us:
            for v in(-.45,.42): m=MB(sk); m.ball((u,v,z),(.33,.42,.16),0,16,10); m.put()
    wd=flat((.3,.15,.06),.6); hp=flat((.09,.09,.1),.45,.7)
    for u,v in((-.45,-.45),(-.45,.42),(.3,-.45)):
        m=MB(wd,hp); m.stem((u,v,.95),(u,v,1.4),.3,0,.37,24); m.stem((u,v,1.4),(u,v,1.85),.37,0,.3,24); [m.stem((u,v,z),(u,v,z+.06),.35,1,.35,24) for z in(1.12,1.62)]; m.put()
    bx(-.0,.62,.08,.8,.95,1.5,flat((.42,.26,.12),.8),.02)
for n,l in(('teher',None),('teher_gabona',r_gabona),('teher_lada',r_lada),('teher_aru',r_aru)): vehicle(n,teher_body,teher_wheels,False,l,(36,42,122,66))
print('VEGE3')
