"""Shaped coats and articulated legs for the Highland mammals."""
from math import cos, sin, tau, exp
from random import Random
from mesh import Shape, rgb
from wildlife_detail import profile_sections


COATS = {
    'Deer': ('886044', 'aa754d', 'e3bd91'),
    'Wolf': ('515854', '7f827a', 'c0b8a5'),
    'Bear': ('49372d', '755742', 'a7815e'),
}

TORSOS = {
    # Sections are z, half width, center height, half height.
    'Deer': [(-.93,.07,1.46,.13),(-.77,.16,1.36,.26),(-.59,.237,1.18,.43),
             (-.36,.287,1.14,.43),(-.04,.274,1.10,.35),(.24,.242,1.10,.30),
             (.46,.277,1.15,.33),(.65,.233,1.15,.28),(.82,.098,1.15,.13),(.87,.02,1.14,.036)],
    'Wolf': [(-.81,.11,1.38,.19),(-.68,.215,1.29,.29),(-.49,.293,1.18,.37),
             (-.24,.286,1.15,.36),(.06,.244,1.12,.29),(.34,.21,1.13,.25),
             (.55,.271,1.13,.28),(.76,.191,1.08,.22),(.84,.045,1.07,.062)],
    'Bear': [(-.88,.18,1.38,.21),(-.69,.284,1.31,.34),(-.42,.449,1.19,.48),
             (-.15,.474,1.12,.45),(.18,.442,1.06,.40),(.48,.451,1.08,.38),
             (.72,.353,1.03,.31),(.90,.184,1.02,.17),(.96,.055,1.01,.079)],
}

HEADS = {
    'Deer': [(-1.36,.024,1.55,.025),(-1.28,.099,1.54,.08),(-1.12,.128,1.59,.116),
             (-.98,.165,1.64,.169),(-.81,.193,1.66,.203),(-.67,.161,1.61,.172),(-.56,.064,1.55,.09)],
    'Wolf': [(-1.45,.047,1.44,.027),(-1.35,.111,1.44,.075),(-1.17,.142,1.46,.10),
             (-1.01,.183,1.50,.149),(-.83,.236,1.53,.205),(-.66,.232,1.49,.200),(-.52,.102,1.40,.11)],
    'Bear': [(-1.36,.05,1.40,.039),(-1.26,.161,1.40,.114),(-1.12,.212,1.41,.17),
             (-.94,.280,1.48,.224),(-.77,.315,1.49,.253),(-.61,.273,1.45,.221),(-.51,.145,1.37,.117)],
}


def mix(a,b,t):
    return tuple(u+(v-u)*t for u,v in zip(a,b))


def surface_x(sections,y,z):
    for a,b in zip(sections,sections[1:]):
        if a[0]<=z<=b[0]:
            _,width,center,depth=mix(a,b,(z-a[0])/(b[0]-a[0]))
            return width*max(0,1-((y-center)/depth)**2)**.5
    return 0


def coat_surface(shape,kind,stations,face=False):
    """Bake dorsal, throat and flank markings onto the curved coat."""
    sections=list(profile_sections(stations,6))
    n=56
    dark,base,light=(rgb(color) for color in COATS[kind])
    spots=[(-.34,.25),(-.17,.41),(.02,.29),(.16,.47),(.33,.34),(.49,.48),(.62,.27),
           (-.08,.10),(.16,.12),(.35,.13),(.54,.11)]
    loops=[];colors=[]
    for z,w,y,h in sections:
        row=[]
        for i in range(n):
            a=i*tau/n
            vertical=sin(a)
            ripple=.015*sin(9*a+z*28)+.009*sin(19*a-z*24)
            row.append((w*cos(a)*(1+ripple),y+h*vertical*(1+ripple),z))
            back=max(0,vertical)**1.7*.79
            belly=max(0,-vertical)**2
            color=mix(mix(base,dark,back),light,belly*(.30 if kind=='Bear' else .86))
            if face:
                muzzle=max(0,min(1,(-z-.90)*3.4))
                color=mix(color,light,muzzle*(.69 if kind=='Bear' else .41))
            elif kind=='Deer':
                mark=sum(exp(-((z-u)/.048)**2-((vertical-v)/.094)**2) for u,v in spots)
                color=mix(color,light,min(.88,mark))
            fiber=1+.075*sin(25*a+42*z+.55*sin(a*8-z*11))+.053*sin(a*17-z*20)
            colors.append(tuple(c*fiber for c in color[:3])+(1,))
        loops.append(row)
    start=len(shape.colors)
    shape.loft(loops,COATS[kind][1])
    shape.colors[start:]=colors


def tuft(shape,root,tip,width,color):
    """A soft lock overlaps the coat with both ends buried below its surface."""
    side=-1 if root[0]<0 else 1
    dx,dy,dz=(v-u for u,v in zip(root,tip))
    length=(dy*dy+dz*dz)**.5
    sy,sz=-dz/length,dy/length
    loops=[]
    for t,r,bend in [(0,.16,-.48),(.27,1,.02),(.52,.83,.18),(.76,.60,.03),(1,.06,-.35)]:
        x,y,z=root[0]+t*dx+side*width*bend,root[1]+t*dy,root[2]+t*dz
        loops.append([(x+side*.26*width*r*sin(a),y+width*r*sy*cos(a),z+width*r*sz*cos(a))
                      for a in (j*tau/8 for j in range(8))])
    shape.loft(loops if side>0 else [list(reversed(loop)) for loop in loops],color)


def ears(shape,kind,side):
    base=COATS[kind][1]
    if kind=='Bear':
        shape.oval(side*.239,1.699,-.716,.123,.116,.083,base,22,12)
        shape.oval(side*.253,1.719,-.775,.074,.065,.021,'4d3c34',17,8)
        shape.oval(side*.249,1.691,-.786,.063,.034,.019,'8d6c53',13,7)
        return
    deer=kind=='Deer'
    sections=[(.135,1.72,-.76,.062),(.217,1.82,-.72,.10),(.304,1.93,-.69,.096),
              (.358,1.98,-.65,.05),(.394,2.013,-.64,.008)] if deer else [
              (.130,1.63,-.722,.097),(.151,1.70,-.71,.101),(.178,1.794,-.692,.088),
              (.207,1.887,-.674,.057),(.216,1.933,-.661,.010)]
    loops=[]
    for x,y,z,w in sections:
        loops.append([(side*x+w*cos(a),y+(-.44*side if deer else .12)*w*cos(a),z-.42*w*sin(a))
                      for a in (i*tau/22 for i in range(22))])
    first=len(shape.colors)
    shape.loft(loops,base)
    inner=rgb('bd8f77' if deer else 'a8988c')
    for j in range(1,4):
        for i in range(1,11):
            current=first+j*22+i
            shape.colors[current]=mix(shape.colors[current],inner,.90*sin(i*tau/22))


def mammal_body(kind):
    shape=Shape()
    dark,base,light=COATS[kind]
    torso=TORSOS[kind]
    torso_sections=list(profile_sections(torso,6))
    coat_surface(shape,kind,torso)
    head=HEADS[kind]
    head_sections=list(profile_sections(head,6))
    coat_surface(shape,kind,head,True)
    deer,bear=kind=='Deer',kind=='Bear'
    snout=-1.30 if bear else -1.395 if kind=='Wolf' else -1.31
    muzzle=1.425 if bear else 1.475 if kind=='Wolf' else 1.563
    shape.oval(0,muzzle,snout,.115 if bear else .075,.058,.057,'302a28',24,12)
    random=Random(kind)
    for side in (-1,1):
        ears(shape,kind,side)
        eye_y,eye_z=(1.57,-1.01) if bear else (1.679,-.981) if deer else (1.584,-1.015)
        eye_x=surface_x(head_sections,eye_y,eye_z)
        shape.oval(side*(eye_x-.011),eye_y,eye_z,.027,.034,.042,'584331' if deer else dark,18,9)
        shape.oval(side*(eye_x+.004),eye_y,eye_z-.011,.023,.027,.030,'251f1e',18,9)
        shape.oval(side*(eye_x+.023),eye_y+.009,eye_z-.023,.008,.007,.008,'f5ddbc',10,6)
        width=.131 if bear else .088
        shape.branch([((side*.033,muzzle-.037,snout-.027),.007),
                      ((side*width,muzzle-.059,snout+.060),.009),
                      ((side*(width+.04),muzzle-.048,snout+.158),.004)],'503c32',7)
        if deer:
            shape.branch([((side*.11,1.79,-.79),.043),((side*.174,1.94,-.71),.039),
                          ((side*.248,2.09,-.58),.030),((side*.323,2.22,-.49),.018),
                          ((side*.351,2.35,-.43),.006)],'795d49',11)
            for x,y,z,tip in [(.177,1.95,-.71,(.219,2.15,-.785)),(.269,2.13,-.55,(.31,2.28,-.65))]:
                shape.branch([((side*x,y,z),.026),((side*(x+tip[0])*.5,(y+tip[1])*.5,z-.045),.017),
                              ((side*tip[0],tip[1],tip[2]),.005)],'8b7055',9)
        # Keep long fur on the ruff and cheeks. Match each lock to the curve beneath it.
        for _ in range(42 if kind=='Wolf' else 35 if bear else 12):
            z=random.uniform(-.67,-.29)
            y=random.uniform(.95,1.48 if not bear else 1.53)
            r=random.uniform(.021,.035)
            tip_z=z+random.uniform(.085,.16)
            tip_y=y-r*.88
            x=surface_x(torso_sections,y,z)
            end=surface_x(torso_sections,tip_y,tip_z)
            if min(x,end)>.065:
                tuft(shape,(side*(x-r*.08),y,z),(side*(end+r*.16),tip_y,tip_z),r,base)
        for _ in range(15 if not deer else 6):
            z=random.uniform(-.93,-.70)
            y=random.uniform(1.36,1.52)
            tip_y=y-.038
            tip_z=z+.073
            x=surface_x(head_sections,y,z)
            end=surface_x(head_sections,tip_y,tip_z)
            if min(x,end)>.065:
                tuft(shape,(side*x,y,z),(side*(end+.009),tip_y,tip_z),.026,base)
    if kind=='Wolf':
        coat_surface(shape,kind,[(.65,.084,1.11,.089),(.81,.143,1.06,.135),(.98,.147,.957,.125),
                                  (1.17,.129,.825,.108),(1.34,.081,.733,.074),(1.44,.016,.704,.022)])
    if deer:
        shape.oval(0,1.22,.793,.087,.132,.105,light,18,10)
    if bear:
        shape.oval(0,1.102,.899,.119,.105,.101,base,20,10)
    return shape


def mammal_leg(kind,rear):
    shape=Shape()
    dark,base,light=COATS[kind]
    bear,deer=kind=='Bear',kind=='Deer'
    radius=.172 if bear else .104 if deer else .122
    knee=-.075 if rear else .045
    sections=[(.18,0,.77),(.08,0,1.04),(-.06,0,1.12),(-.21,knee*.55,.77),(-.37,knee,.56)]
    if kind!='Wolf':
        sections.extend([(-.53,knee*.72,.47 if deer else .62),(-.69,.015,.40 if deer else .63),
                         (-.77,-.023,.40 if deer else .69)])
    leg_profile(shape,sections,radius,base)
    if deer:
        for toe in (-1,1):
            shape.oval(toe*.027,-.755,-.048,.029,.067,.086,'514239',16,9)
    if bear:
        shape.oval(0,-.742,-.060,.129,.082,.194,dark,24,12)
        for toe in range(4):
            x=(toe-1.5)*.057
            z=-.183-.024*sin(toe/3*tau*.5)
            shape.oval(x,-.77,z,.038,.054,.067,base,14,8)
            shape.oval(x,-.798,z-.05,.015,.019,.036,'c4a17e',11,6)
    return shape


def leg_profile(shape,sections,radius,color):
    loops=[[(radius*r*cos(i*tau/24),y,z+radius*r*1.20*sin(i*tau/24)) for i in range(24)]
           for y,z,r in profile_sections(sections,4)]
    shape.loft(loops,color)


def wolf_paw(knee):
    shape=Shape()
    paw=.015-knee
    leg_profile(shape,[(.072,0,.78),(-.045,0,.86),(-.19,paw*.5,.69),
                       (-.31,paw,.60),(-.401,paw-.025,.69)],.093,'767a71')
    shape.oval(0,-.372,paw-.051,.082,.069,.123,'696e65',22,10)
    for toe in range(4):
        x=(toe-1.5)*.031
        shape.oval(x,-.394,paw-.127,.024,.042,.049,'62655d',14,8)
        shape.oval(x,-.420,paw-.168,.009,.011,.024,'434741',10,6)
    return shape
