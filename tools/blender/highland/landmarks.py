import json
from math import sin,cos,tau,hypot
from masonry import arch,tower,field,lancet,courtyard_inlay
from mesh import Shape,empty,export,OUT,rgb

def glacial_ice():
    ice=Shape()
    for i,(x,z,width,depth,height) in enumerate([
        (-1.25,.18,1.44,.71,.65),(.12,-.48,1.18,.94,1.05),
        (1.13,.53,1.17,.82,.84),(2.43,-.29,1.12,.69,1.18),
        (.26,1.3,.92,.63,.58)]):
        loops=[]
        for row,(y,r) in enumerate([(-.6,.64),(-.16,1),(.22,.94),(.66,.81),(.89,.52),(1,.22)]):
            loops.append([(x+width*r*cos(a)*(1+.14*cos(3*a+i))-.24*y,
                           height*y+.10*sin(2*a+i)*(1-y*.4),
                           z-depth*r*sin(a)*(1+.18*sin(4*a+row*.38))+.23*y)
                          for a in (k*tau/24 for k in range(24))])
        offset=len(ice.vertices)
        ice.loft(loops,'9ccad3')
        for row in range(len(loops)):
            for k in range(24):
                u=.5+.5*cos(k*.82+i*.9)
                color='b4dce5' if row<4 else 'e1f0ed'
                shade=.76+.20*u+row*.024
                ice.colors[offset+row*24+k]=tuple(c*shade for c in rgb(color)[:3])+(1,)
    return ice

def build():
    stone,trim='92938a','c7b99e'
    walls=[];floors=[];stairs=[]
    castle=empty('Castle')
    shell=Shape()
    def wall(x,y,z,w,h,d,color=stone):
        shell.box(x,y,z,w,h,d,color)
        walls.append([x,y-h/2,z,w,h,d])
    def floor(x,y,z,w,d):
        shell.box(x,y-.12,z,w,.24,d,trim)
        floors.append([x,y,z,w,d])
    def stair(x,z,w,length,base,rise):
        for i in range(20):
            h=(i+1)*rise/20
            shell.box(x,base+h/2,z-(i+.5)*length/20,w,h,length/20,trim)
        stairs.append([x,z,w,length,base,rise])
    for x in (-10,10):
        wall(x,2,0,.7,4,18)
        floor(x,4,0,2.1,18)
        for z in range(-8,9,2):
            shell.dressed_stone(x,4.53,z,.98,1.06,.68,stone,True)
            shell.dressed_stone(x,5.06,z,1.05,.145,.77,trim,True)
    wall(0,2,-9,20,4,.7);floor(0,4,-8.5,20,2)
    for x in (-6,6):wall(x,2,9,8,4,.8)
    shell.box(0,3.65,9,4,.7,.8,trim)
    stair(-8,6,2.3,12,0,4)
    floor(-8,4,-7,4.3,3)
    # The north gallery has an open colonnade facing the courtyard.
    floor(0,4,-5.4,12,5)
    for x in (-5.5,-2.8,2.8,5.5):wall(x,2,-3.3,.56,4,.65,trim)
    floor(0,.12,-5.4,12,5)
    for x in (-6,6):
        wall(x,2,-5.6,.34,4,5)
        for z in (-6.6,-4.6):
            shell.box(x*.966,2.5,z,.065,1.4,.62,'a54f48')
    for x in (-3.7,3.7):
        wall(x,.59,-6.4,2,.94,.8,'765a43')
        shell.box(x,.22,-5.6,2,.42,.32,'916c48')
    for x in (-7,-5,-3,-1,1,3,5,7):
        shell.box(x,4.45,-9,.98,.9,.65,trim)
    for x in (-2.55,2.55):
        shell.tube((x-.34,3.88,9.64),(x+.34,3.88,9.64),.038,.038,'7a6c50',10)
        cloth=[]
        for i in range(8):
            t=i/7
            width=.275*(1-.88*max(0,t-.78)/.22)
            cloth.extend([(x+side*width,3.87-1.43*t,9.63+.032*sin(i*1.7+side*.65))
                          for side in (-1,1)])
        shell.part(cloth,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(7)],'8b443b')
        for side in (-1,1):
            shell.oval(x+side*.353,3.88,9.64,.049,.050,.051,'ba9b5d',10,5)
    stair(4,-3.2,2,4.8,4,2.6)
    floor(6.4,6.6,-8.1,5.2,2.1)
    for x in (-10,10):
        for z in (-9,9):
            tower(shell,walls,x,z,x!=10 or z!=-9)
            if x==10 and z==-9:
                floor(x,6.6,z,4.4,4.5)
                for dx,dz,w,d in [(2,0,.4,4.5),(0,-2.1,4.4,.4),(0,2.1,4.4,.4)]:
                    wall(x+dx,7,z+dz,w,.8,d,trim)

            shell.tube((x,8.74,z),(x,9.95,z),.049,.034,'ac9161',10)
            flags=[]
            for j in range(11):
                u=j/10
                flags.extend([(x+u*.96,9.75-.15*u,z+.13*sin(u*7)),
                              (x+u*.96,9.30-.09*u,z+.15*sin(u*7+.3))])
            faces=[(2*j,2*j+1,2*j+3,2*j+2) for j in range(10)]
            shell.part(flags,faces,'a2473b')
    for x in (-4.15,0,4.15):
        radius=1.12 if x else 2.38
        arch(shell,x,2.45 if x else 1.48,-2.92,radius,.17,trim)
    arch(shell,0,2.12,9.53,1.98,.32,trim)
    shell.dressed_stone(0,4.25,9.63,.41,.37,.24,'baa681')
    shell.part([(-.095,4.31,9.762),(0,4.20,9.771),(.095,4.31,9.763),(0,4.375,9.77)],
               [(0,1,2,3)],'61786f')
    # Shallow dressed stone courses on both faces of the perimeter walls.
    def courses(length,origin,side_wall):
        for row in range(10):
            y=.19+row*.39
            u=-length/2+(row%2)*.42
            while u<length/2:
                width=min(.78+.16*sin(row*2.7+u*2.1),length/2-u)
                if width>.14:
                    palette=['a3a195','aeaa9b','98998d','a9a798','a39e91']
                    color=palette[int(abs(u*9+row*13))%len(palette)]
                    for sign in (-1,1):
                        if side_wall:shell.dressed_stone(origin+sign*.377,y,u+width/2,width-.033,.351,.084,color,True)
                        else:shell.dressed_stone(u+width/2+origin[0],y,origin[1]+sign*.42,width-.033,.351,.084,color)
                u+=width+.035
    for x in (-10,10):courses(16,x,True)
    for x in (-6,6):courses(7.4,(x,9),False)
    courses(18,(0,-9),False)
    # Pavers follow the gate-to-gallery route and sit just above the collision floor.
    for row in range(33):
        z=12.38-row*.47
        for col in range(5):
            x=(col-2)*.56+(row%2)*.13
            if hypot(x,z-2.48)<1.66:
                continue
            shell.dressed_stone(x,.014,z,.53,.042,.43,['a9a38d','b9ad96','b0a58e'][(col+row)%3])
    courtyard_inlay(shell,2.48)
    for x in (-6.7,6.7):
        for z in (1.6,4.6):
            shell.dressed_stone(x,.12,z,.65,.17,.62,'8f8d7b')
            shell.dressed_stone(x,.24,z,.74,.11,.72,trim)
    # Chamfered spring stones and carved bosses frame the gallery entrances.
    for x in (-5.5,-2.8,2.8,5.5):
        for y,w in [(.16,.78),(2.30,.68),(2.51,.73),(3.78,.71)]:
            shell.dressed_stone(x,y,-2.94,w,.19,.12,trim)
        for side in (-1,1):
            shell.tube((x+side*.17,.38,-2.94),(x+side*.17,2.21,-2.94),.047,.03,'b6af99',8)
    for x in (-6.5,-4.6,4.6,6.5):
        lancet(shell,x,2.42,9.489,trim)
    # Cut-stone surrounds, carved capitals and iron lanterns at the gallery.
    for x in (-5.5,-2.8,2.8,5.5):
        shell.rings(x,-2.96,[(.05,.37,.21),(.17,.36,.20),(.21,.29,.16)],trim,16)
        shell.rings(x,-2.96,[(2.29,.28,.16),(2.40,.34,.21),(2.48,.36,.23)],trim,16)
        for i in range(9):
            a=tau*i/9
            shell.oval(x+.28*cos(a),2.41,-2.96+.176*sin(a),.057,.064,.053,'ddd2b2',12,5)
        for y in (.52,1.05,1.58):
            shell.dressed_stone(x,y,-3.67,.31,.18,.092,stone)
    for x in (-2.52,2.52):
        shell.tube((x,2.73,9.48),(x,2.74,9.88),.037,.024,'4a4c46')
        shell.rings(x,9.88,[(2.35,.16,.16),(2.40,.14,.14),(2.65,.14,.14),
                            (2.71,.18,.18),(2.80,.037,.037)],'524c3e',12)
        for i in range(6):
            a=tau*i/6
            shell.oval(x+.132*cos(a),2.53,9.88+.132*sin(a),.051,.09,.054,'d5ad68',10,5)
    shell.make('CastleMasonry',castle)
    gate=Shape();gate.box(1.95,1.56,0,3.9,3.12,.13,'533c31')
    for i in range(12):
        x=(i+.5)*.325
        gate.box(x,1.56,0,.312,3.10,.18,['79543d','836147','8e6548','76513b'][i%4])
        for j in range(3):
            points=[]
            for k in range(8):
                t=k/7
                xx=x+.072*(j-1)+.012*sin(6*t+3*j+i)
                width=.001+.004*sin(t*3.14159)
                points.extend([(xx-width,.16+2.82*t,.091),(xx+width,.16+2.82*t,.091)])
            gate.part(points,[(2*k,2*k+2,2*k+3,2*k+1) for k in range(7)],
                      ['815c42','75533e','966d50','80593f'][i%4])
    for y in (.56,2.56):
        gate.dressed_stone(1.95,y,.126,3.76,.13,.071,'42504b')
        for j in range(12):gate.oval(.1625+.325*j,y,.165,.032,.031,.019,'af9b77',8,4)
    for x in (1.69,2.21):
        gate.dressed_stone(x,1.54,.113,.21,.39,.088,'4a4e42')
        circle=[((x+.080*cos(a),1.49+.086*sin(a),.181),.019)
                for a in (i*tau/20 for i in range(21))]
        gate.branch(circle,'b09a6d',7)
    door=gate.make('CourtGate',castle);door.location=(-1.95,-9,0)
    airport=Shape()
    airport.box(0,.04,0,6.6,.08,46,'525c61')
    for z in range(-21,23,4):airport.box(0,.09,z,.16,.02,2,'efdfb4')
    airport.box(6,.03,9,6,.06,13,'89938e')
    for x in (4.1,9.3):airport.box(x,1.6,12,.32,3.2,6,'859b9c')
    airport.box(6.7,1.6,14.9,5.5,3.2,.25,'78918f')
    field(airport)
    for z in range(-21,23,4):
        for side in (-1,1):
            airport.rings(side*2.8,z,[(.04,.14,.14),(.11,.13,.13),(.23,.071,.071)],'4d5c60',12)
            airport.oval(side*2.8,.236,z,.095,.062,.095,'f7d896',12,5)
    for side in (-1,1):
        x=6.7+side*2.43
        airport.tube((x,.25,8.79),(x,3.05,8.79),.082,.082,'5d6865',12)
        airport.oval(x,2.86,8.64,.16,.10,.11,'e9ba81')
    for x in (5.1,6.7,8.3):
        airport.box(x,.085,6.7,.86,.018,.075,'e7ce8b')
    airport.rings(6.8,-4,[(0,1.48,1.48),(.36,1.46,1.46),(.54,1.28,1.28),(3.9,1.10,1.10),(4.08,1.31,1.31)],'dfcfaa',16)
    for y in (1.5,2.55):
        airport.oval(6.8,y,-2.81,.27,.39,.085,'4e7680')

    export('landmarks',[castle,airport.make('Airfield'),glacial_ice().make('Serac')])
    (OUT/'castle.json').write_text(json.dumps(dict(walls=walls,floors=floors,stairs=stairs),separators=(',',':')))
