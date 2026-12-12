import json
from math import sin,cos,tau
from masonry import arch,tower,field
from mesh import Shape,empty,export,OUT

def build():
    stone,trim,roof='95998d','d4c5a5','395b65'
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
        for z in range(-8,9,2):shell.box(x,4.55,z,.68,1.1,1,trim)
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
    for x in (-2.26,2.26):
        shell.box(x,3.12,9.42,.46,1.4,.07,'ab4a45')
        shell.box(x,3.83,9.43,.59,.08,.09,'c8aa62')
    stair(4,-3.2,2,4.8,4,2.6)
    floor(6.4,6.6,-8.1,5.2,2.1)
    for x in (-10,10):
        for z in (-9,9):
            tower(shell,walls,x,z,x!=10 or z!=-9)
            if x==10 and z==-9:
                floor(x,6.6,z,4.4,4.5)
                for dx,dz,w,d in [(2,0,.4,4.5),(0,-2.1,4.4,.4),(0,2.1,4.4,.4)]:
                    wall(x+dx,7,z+dz,w,.8,d,trim)

            shell.box(x,9.4,z,.1,1,.1,'bca475')
            shell.box(x+.46,9.65,z,.9,.46,.05,'bb5742')
    for x in (-4.15,0,4.15):
        radius=1.12 if x else 2.38
        arch(shell,x,2.45 if x else 1.48,-2.92,radius,.17,trim)
    arch(shell,0,2.12,9.53,1.98,.32,trim)
    for x in (-6.5,-4.6,4.6,6.5):
        shell.oval(x,2.38,9.41,.26,.72,.055,'4e5a5a')
        shell.box(x,1.72,9.44,.73,.13,.24,trim)
    for i in range(11):
        for side in (-1,1):
            x=side*(2.5+i%5*1.15+(i//5)*.23)
            shell.box(x,.46+i//5*.63,9.41,1.04,.29,.09,['a5a699','b1ae9e','aca99c'][i%3])
    # Shallow dressed stone courses on both faces of the perimeter walls.
    def courses(length,origin,side_wall):
        for row in range(10):
            y=.19+row*.39
            u=-length/2+(row%2)*.42
            while u<length/2:
                width=min(.78+.16*sin(row*2.7+u*2.1),length/2-u)
                if width>.14:
                    palette=['9ea192','adb0a1','94978a','a6a798','a09e90']
                    color=palette[int(abs(u*9+row*13))%len(palette)]
                    for sign in (-1,1):
                        if side_wall:shell.dressed_stone(origin+sign*.377,y,u+width/2,width-.033,.351,.084,color,True)
                        else:shell.dressed_stone(u+width/2+origin[0],y,origin[1]+sign*.42,width-.033,.351,.084,color)
                u+=width+.035
    for x in (-10,10):courses(16,x,True)
    for x in (-6,6):courses(7.4,(x,9),False)
    # Pavers follow the gate-to-gallery route and sit just above the collision floor.
    for row in range(25):
        z=8.62-row*.47
        for col in range(5):
            x=(col-2)*.56+(row%2)*.13
            shell.box(x,.011,z,.52,.025,.42,['a9a48a','beb292','b4aa90'][(col+row)%3])
    # Chamfered spring stones and carved bosses frame the gallery entrances.
    for x in (-5.5,-2.8,2.8,5.5):
        for y,w in [(.16,.78),(2.30,.68),(2.51,.73),(3.78,.71)]:
            shell.dressed_stone(x,y,-2.94,w,.19,.12,trim)
        for side in (-1,1):
            shell.tube((x+side*.17,.38,-2.94),(x+side*.17,2.21,-2.94),.047,.03,'b6af99',8)
    for x in (-6.5,-4.6,4.6,6.5):
        arch(shell,x,2.50,9.47,.31,.15,trim)
        shell.tube((x,1.74,9.49),(x,3.02,9.49),.034,.034,'696c62',8)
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
    gate=Shape();gate.box(1.95,1.56,0,3.9,3.12,.18,'78513a')
    for y in (.55,2.55):gate.box(1.95,y,.12,3.85,.13,.06,'404f4d')
    for j in range(1,10):gate.box(.39*j,1.57,.101,.022,2.98,.018,'5d4435')
    for y in (.55,2.55):
        for j in range(10):gate.oval(.17+.39*j,y,.16,.044,.044,.028,'b5a888',8,4)
    door=gate.make('CourtGate',castle);door.location=(-1.95,-9,0)
    airport=Shape()
    airport.box(0,.04,0,6.6,.08,46,'525c61')
    for z in range(-21,23,4):airport.box(0,.09,z,.16,.02,2,'efdfb4')
    for x in (-2.8,2.8):
        for z in range(-21,23,4):airport.box(x,.16,z,.16,.25,.16,'f8d788')
    airport.box(6,.03,9,6,.06,13,'89938e')
    for x in (4.1,9.3):airport.box(x,1.6,12,.32,3.2,6,'859b9c')
    airport.box(6.7,1.6,14.9,5.5,3.2,.25,'78918f')
    field(airport)
    for z in (-16,-8,0,8,16):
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

    ice=Shape()
    for i in range(7):
        layers=[]
        for layer,(h,r) in enumerate([(0,1.65),(.65,1.46),(1.5+i*.19,.91),(2.1+i*.33,.19)]):
            layers.append([(i*.56+r*cos(k*tau/14+i*.8)+.25*layer,h+.28*sin(i+k*2.1),
                            i*.36-r*.64*sin(k*tau/14+i*.8)) for k in range(14)])
        ice.loft(layers,['88bfc9','a8d6dc','bce3e3'][i%3])
    export('landmarks',[castle,airport.make('Airfield'),ice.make('Serac')])
    (OUT/'castle.json').write_text(json.dumps(dict(walls=walls,floors=floors,stairs=stairs),separators=(',',':')))
