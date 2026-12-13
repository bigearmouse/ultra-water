from math import pi, sin, cos, tau
from mesh import Shape, rgb
from wildlife_detail import eagle_body, eagle_wing, feather
from mammals import mammal_body, mammal_leg

def blade(shape,x,y,z,a,h,lean,width,color):
    dx,dz=cos(a),sin(a)
    shape.part([(x-dz*width,y,z+dx*width),(x+dz*width,y,z-dx*width),
                (x+dx*lean*.3,y+h*.55,z+dz*lean*.3),
                (x+dx*lean+dz*width*.45,y+h*.74,z+dz*lean-dx*width*.45),
                (x+dx*lean*1.5,y+h,z+dz*lean*1.5)],
               [(0,1,2),(0,2,3),(1,3,2),(2,3,4)],color)

def plant(kind,low):
    s=Shape()
    if kind=='Baobab':
        return baobab(low)
    for i in range(3 if low else 10):
        a=i*2.4;r=.075+.032*i;x=r*cos(a);z=r*sin(a);h=.21+.23*(.5+.5*sin(i*2.65))
        blade(s,x,0,z,a,h,.10+.045*cos(i),.018+.007*(i%3),['68844e','8aa264','a2ae6c'][i%3])
        if kind=='Flowers':
            dx,dz=.08*cos(a),.08*sin(a)
            s.branch([((x,0,z),.011),((x+dx*.35,h*.55,z+dz*.35),.009),((x+dx,h,z+dz),.006)],'57783f',5)
            x+=dx;z+=dz
            for j in range(5):
                turn=j*tau/5+a
                px,pz=cos(turn),sin(turn)
                s.part([(x,h,z),(x+.052*px-.033*pz,h+.012,z+.052*pz+.033*px),
                        (x+.095*px,h+.033,z+.095*pz),(x+.052*px+.033*pz,h+.012,z+.052*pz-.033*px),
                        (x+.052*px,h+.004,z+.052*pz)],[(0,4,1),(1,4,2),(2,4,3),(3,4,0)],
                       ['f2cf69','cf778f','f0e1be'][i%3])
            s.oval(x,h+.017,z,.026,.013,.025,'bc8736',7,3)
    return s

def leaflet(shape,x,y,z,angle,length,width,bend,color,low):
    """Fold the blade gently around a raised midrib."""
    dx,dz=cos(angle),sin(angle)
    sections=[(.38,.89)] if low else [(.24,.74),(.52,1),(.77,.60)]
    vertices=[(x,y,z)]
    colors=[.72]
    for t,r in sections:
        height=y+bend*t+.038*sin(pi*t)
        for side in (-1,0,1):
            vertices.append((x+dx*length*t-dz*width*r*side,height-.026*abs(side)*r,
                             z+dz*length*t+dx*width*r*side))
            colors.append(1.13 if side==0 else .90+.12*t)
    tip=len(vertices)
    vertices.append((x+dx*length,y+bend,z+dz*length))
    colors.append(1.03)
    faces=[(0,2,1),(0,3,2)]
    for i in range(1,tip-3,3):
        faces.extend([(i,i+1,i+4,i+3),(i+1,i+2,i+5,i+4)])
    faces.extend([(tip-3,tip-2,tip),(tip-2,tip-1,tip)])
    start=len(shape.vertices)
    first_face=len(shape.faces)
    shape.part(vertices,faces,color)
    shape.smooth_faces.extend(range(first_face,len(shape.faces)))
    pigment=rgb(color)
    shape.colors[start:]=[tuple(c*light for c in pigment[:3])+(1,) for light in colors]


def canopy(shape,x,y,z,angle,low):
    # A baobab leaf is palmate. Each spray spreads five tapered leaflets from one stem.
    greens=['4f7743','5e8848','6a924e','7a9d54','8aab59','5e8451']
    for i in range(4 if low else 6):
        a=angle+i*2.39996
        r=.14+.105*(i%4)
        tx,tz=x+r*cos(a),z+r*sin(a)
        ty=y+.09*sin(i*1.9+angle)+.16*(i%3)/2
        if not low:
            shape.tube((x,y-.055,z),(tx,ty,tz),.013,.006,'748047',5)
        for j in range(-2,3):
            size=(.38 if low else .32)+.063*cos(i*2.9+j)-.029*abs(j)
            spread=a+j*.48+.08*sin(i+j)
            bend=.09*cos(i*1.3+j*.67)-.06
            leaflet(shape,tx,ty,tz,spread,size,size*.27,bend,greens[(i*3+j)%len(greens)],low)

def baobab(low):
    s=Shape()
    n=12 if low else 42
    levels=[(0,1.02),(.24,.91),(.73,.85),(1.42,.84),(2.35,.77),(3.15,.62),(3.87,.45),(4.58,.30),(5.2,.22),(5.76,.16),(5.98,.09)]
    loops=[]
    for y,r in levels:
        loop=[]
        for i in range(n):
            a=i*tau/n
            ridge=.11*cos(a*6)+.043*sin(a*11+y*.7)
            ruffled=r*(1+ridge)
            loop.append((ruffled*cos(a),y+.025*sin(a*5),-ruffled*sin(a)))
        loops.append(loop)
    s.loft(loops,'a38770')
    bark=['715744','937460','b0957d','9d826c','a18570','8d6c57']
    for j,row in enumerate(loops):
        for i in range(n):s.colors[j*n+i]=rgb(bark[(i*7+i//5+j//4)%len(bark)])
    for i in range(5 if low else 8):
        a=tau*i/(5 if low else 8)
        s.tube((.58*cos(a),.55,.58*sin(a)),(1.39*cos(a),.02,1.39*sin(a)),.27,.038,bark[(i+2)%len(bark)],8)
    count=5 if low else 8
    for i in range(count):
        a=i*2.39996
        h=4.72+.24*sin(i*1.8)
        reach=1.83+.5*cos(i*2.1)
        x,z=reach*cos(a),reach*sin(a)
        bend=(x*.53,h-.62,z*.53)
        s.branch([((.19*cos(a),2.85+.18*(i%3),.19*sin(a)),.27),
                  ((x*.31,h-1.04,z*.30),.21),(bend,.156),
                  ((x*.77,h-.20,z*.79),.119),((x,h,z),.072)],bark[i%6],8 if low else 12)
        sprays=2 if low else 5
        for j in range(sprays):
            b=a+(j-(sprays-1)/2)*.63
            tx=x+(.41+.08*(j%2))*cos(b);tz=z+(.41+.08*(j%2))*sin(b);ty=h+.29+.18*cos(j*2.2+i)
            s.branch([((x*.86,h-.15,z*.86),.062),((x,h+.03,z),.053),((tx,ty,tz),.018)],bark[(i+2)%6],7)
            canopy(s,tx,ty+.09,tz,b,low)
    return s


def baobab_fruit():
    shape=Shape()
    shape.branch([((-.58,.67,0),.037),((-.21,.65,.015),.027),
                  ((.12,.58,.060),.018),((.36,.48,.11),.009)],'806447',9)
    def pod(shape,x,y,z,r):
        levels=[(-.28,.12),(-.244,.53),(-.188,.84),(-.091,1),(-.005,.88),(.089,.60),(.128,.23)]
        start=len(shape.colors)
        rows=[]
        for j,(height,width) in enumerate(levels):
            rows.append([(x+.031+r*width*(1+.048*sin(a*5))*cos(a)+.085*height,y+height,
                          z+.026-r*width*sin(a)) for a in (i*tau/24 for i in range(24))])
        shape.loft(rows,'b88f50')
        base=rgb('b88f50')
        for j in range(len(rows)):
            for i in range(24):
                shade=.84+.115*cos(i*tau/24)+.019*j+.041*sin(i*2.2+j)
                shape.colors[start+j*24+i]=tuple(c*shade for c in base[:3])+(1,)
    for x,y,z in [(-.13,.52,-.015),(.11,.46,.060),(.34,.40,.105)]:
        shape.tube((x,y+.105,z),(x+.031,y-.061,z+.026),.020,.013,'61523b',8)
    pod(shape,-.13,.52,-.015,.119)
    pod(shape,.34,.40,.105,.102)
    held=Shape()
    pod(held,0,0,0,.135)
    return shape,held


def trail_props():
    log=Shape()
    loops=[]
    for x,r,y,z in [(-1.34,.20,.23,-.01),(-1.17,.31,.30,-.05),(-.49,.32,.32,-.06),
                    (.14,.295,.31,.015),(.75,.27,.28,.055),(1.30,.25,.27,.03)]:
        row=[]
        for i in range(24):
            a=i*tau/24
            ridge=1+.09*cos(a*6)+.025*sin(a*11+x)
            row.append((x,y+r*ridge*sin(a),z+r*ridge*cos(a)))
        loops.append(row)
    log.loft(loops,'776044')
    for i in range(11):
        a=i*tau/11
        log.tube((-.99,.30+.30*sin(a),-.05+.29*cos(a)),
                 (.95,.29+.25*sin(a),.044+.25*cos(a)),.021,.009,
                 ['9b7d54','654d37','886745'][i%3],7)
    for sign,y,z in [(-1,.23,-.01),(1,.27,.03)]:
        x=-1.34 if sign<0 else 1.30
        for i in range(4):
            r=(.186 if sign<0 else .23)-i*.044
            a=x+sign*(.005+i*.004)
            log.tube((a,y,z),(a+sign*.004,y,z),r,r,['c29967','8d6946','b98f61','95724b'][i],20)
    log.tube((-.45,.44,-.16),(-.60,.61,-.31),.115,.044,'755b3d',12)

    rock=Shape()
    for layer,(h,r) in enumerate([(.01,.61),(.11,.90),(.24,1),(.40,.91),(.54,.72),(.66,.48),(.71,.18)]):
        row=[]
        for i in range(24):
            a=i*tau/24
            ridge=1+.12*cos(a*3+.34*layer)+.048*sin(a*7+layer*.56)
            row.append((.57*r*ridge*cos(a)+.034*layer,h+.027*sin(i*3+layer),-.41*r*ridge*sin(a)))
        if layer==0:loops=[row]
        else:loops.append(row)
    rock.loft(loops,'878c80')
    for layer,row in enumerate(loops):
        for i in range(len(row)):
            t=.5+.5*sin(i*.72+layer*.96)
            rock.colors[layer*len(row)+i]=tuple(a+(b-a)*t for a,b in zip(rgb('69796d'),rgb('a0a08e')))
    return log,rock

def mushrooms():
    s=Shape()
    for x,z,h,r,color in [(-.21,-.08,.45,.215,'ca7248'),(.16,.04,.30,.16,'ba643e'),(.03,.27,.22,.13,'dc965b')]:
        s.tube((x,0,z),(x+.046,h*.91,z),r*.29,r*.19,'e7cfaa',12)
        levels=[(h*.73,r*.64),(h*.81,r*.91),(h*.87,r),(h*.96,r*.95),(h+r*.17,r*.78),
                (h+r*.32,r*.62),(h+r*.43,r*.33),(h+r*.46,.021)]
        s.loft([[(x+.046+w*cos(a),y+.008*sin(a*5),z-w*sin(a))
                 for a in (j*tau/28 for j in range(28))] for y,w in levels],color)
        for i in range(12):
            a=i*tau/12
            s.tube((x+.046,h*.744,z),
                   (x+.046+.76*r*cos(a),h*.824,z+.76*r*sin(a)),.011,.006,'e8b991',5)
        for i in range(6):
            a=i*2.4
            q=r*(.26+.075*i)
            s.oval(x+.046+q*cos(a),h+r*(.43-.44*(q/r)**2),z+q*sin(a),.025,.008,.021,'f3dda9',7,3)
    return s

def eagle_nest():
    s=Shape()
    s.rings(0,0,[(-.17,.45,.41),(-.12,1.10,1.04),(-.02,1.51,1.42),(.13,1.62,1.48)],'584535',28)
    colors=['70513b','886748','9a7a53','604c39','ae8e65']
    for row in range(7):
        for i in range(26):
            a=i*tau/26+row*.23
            r=1.31+row*.052+.067*sin(i*2.39996)
            arc=[]
            for j in range(4):
                turn=a+.15*j
                reach=r+.085*sin(j*1.84+i)
                arc.append(((reach*cos(turn),-.035+row*.068+.07*sin(i*2.3+j*1.4),
                             reach*.92*sin(turn)),.050-.009*j))
            s.branch(arc,colors[(row+i*3)%5],6)
            if i%4==0 and row>3:
                p=arc[2][0]
                s.tube(p,(p[0]+.28*cos(a+.28),p[1]+.17,p[2]+.25*sin(a+.28)),.023,.006,colors[i%5],5)
    for i in range(43):
        a=i*2.39996
        r=.12+.027*i
        x,z=r*cos(a),r*sin(a)
        s.tube((x,.17,z),(x+.38*cos(a+.9),.18,z+.38*sin(a+.9)),.027,.012,colors[i%5],5)
    return s

def animal_body(name,c):
    s=Shape(detail=2.15)
    if name=='Eagle':
        eagle_body(s)
        return s
    if name=='Gull':
        s.oval(0,1.07,0,.32,.36,.72,c)
        s.oval(0,1.4,-.55,.235,.27,.28,c)
        s.tube((0,1.39,-.75),(0,1.34,-1.04),.085,.018,'e5ac52')
        s.oval(0,1.05,.62,.21,.055,.39,'a7b3b3')
        for side in (-1,1):s.oval(side*.201,1.46,-.66,.042,.041,.04,'2c3433')
        return s
    return mammal_body(name)

def animal_limb(name,side,end):
    s=Shape(detail=2.02)
    if name=='Eagle':
        eagle_wing(s,side)
    elif name=='Gull':
        s.oval(side*.48,.03,0,.61,.085,.29,'d3dada')
        for i in range(7):
            feather(s,(side*(.66+i*.057),.023,-.18+.046*i),
                    (side*(1.28+i*.033),-.015,-.074+i*.07),.057,'495859',True)
    else:
        return mammal_leg(name,end>0)
    return s
