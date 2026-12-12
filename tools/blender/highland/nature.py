from math import pi, sin, cos, tau
from mesh import Shape, rgb
from wildlife_detail import body_profile, eagle_wing, feather, cheek_fur

def plant(kind,low):
    s=Shape()
    if kind=='Baobab':
        return baobab(low)
    for i in range(3 if low else 11):
        a=i*2.4;r=.15+.027*i;x=r*cos(a);z=r*sin(a);h=.29+.20*(i%3)/2
        s.part([(x-.045,0,z),(x+.045,0,z),(x+.08,h*.65,z+.04),(x+.14,h,z+.1)],
               [(0,2,1),(0,3,2)],'769555')
        if kind=='Flowers':
            x+=.14;z+=.1;n=10
            rim=[(x+(.105 if k%2==0 else .041)*cos(k*tau/n),h+(.028 if k%2==0 else .012),
                  z+(.105 if k%2==0 else .041)*sin(k*tau/n)) for k in range(n)]
            s.part([(x,h,z)]+rim,[(0,1+(j+1)%n,1+j) for j in range(n)],['f1ce6b','cb82a0','f2e4b9'][i%3])
            center=[(x+.029*cos(k*tau/6),h+.017,z+.029*sin(k*tau/6)) for k in reversed(range(6))]
            s.part(center,[tuple(range(6))],'dfaa47')
    return s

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
    leaves=['527854','648653','76965d','88a46b']
    for i in range(count):
        a=i*2.39996
        h=4.72+.24*sin(i*1.8)
        reach=1.83+.5*cos(i*2.1)
        x,z=reach*cos(a),reach*sin(a)
        bend=(x*.53,h-.62,z*.53)
        s.tube((.19*cos(a),2.85+.18*(i%3),.19*sin(a)),bend,.26,.157,bark[i%6],9)
        s.tube(bend,(x,h,z),.162,.073,bark[(i+1)%6],8)
        for j in range(1 if low else 5):
            b=a+(j-(0 if low else 2))*.43
            tx=x+.56*cos(b);tz=z+.56*sin(b);ty=h+.29+.20*cos(j*3.1+i)
            s.tube((x,h,z),(tx,ty,tz),.078,.023,bark[(i+2)%6],6)
            s.oval(tx,ty+.11,tz,.66,.29,.53,leaves[(i+j)%4],8 if low else 14,4 if low else 7)
            if not low:
                s.oval(tx+.25*cos(b),ty+.25,tz+.25*sin(b),.33,.17,.31,leaves[(i+j+1)%4],9,4)
                s.tube((tx,ty,tz),(tx+.38*cos(b+.7),ty+.13,tz+.38*sin(b+.7)),.044,.013,bark[i%6],5)
            if not low and i%2==0 and j<2:
                s.tube((tx,ty,tz),(tx,ty-.48,tz),.021,.013,'63583e',6)
                s.oval(tx,ty-.53,tz,.072,.145,.071,'a28b5e',9,5)
    return s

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
    for layer,(h,r) in enumerate([(.01,.64),(.13,1),(.40,.92),(.64,.57),(.71,.31)]):
        row=[]
        for i in range(14):
            a=i*tau/14
            ridge=1+.12*cos(a*3+.51*layer)
            row.append((.57*r*ridge*cos(a)+.034*layer,h+.027*sin(i*3+layer),-.41*r*ridge*sin(a)))
        if layer==0:loops=[row]
        else:loops.append(row)
    rock.loft(loops,'878c80')
    for layer,row in enumerate(loops):
        for i in range(len(row)):
            rock.colors[layer*len(row)+i]=rgb(['727a71','8e958a','9fa495','a6a69a','83966e'][(i*3+layer)%5])
    return log,rock

def mushrooms():
    s=Shape()
    for x,z,h,r,color in [(-.21,-.08,.45,.215,'ca7248'),(.16,.04,.30,.16,'ba643e'),(.03,.27,.22,.13,'dc965b')]:
        s.tube((x,0,z),(x+.046,h*.91,z),r*.29,r*.19,'e7cfaa',12)
        s.rings(x+.046,z,[(h*.73,r*.64,r*.64),(h*.87,r,r),(h,r*.86,r*.86),
                        (h+r*.38,r*.49,r*.49),(h+r*.45,.024,.024)],color,22)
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
    s.rings(0,0,[(-.12,.45,.41),(-.08,1.23,1.17),(.03,1.57,1.47),(.17,1.68,1.57)],'70533c',22)
    colors=['70513b','886748','9a7a53','604c39','ae8e65']
    for row in range(7):
        for i in range(35):
            a=i*tau/35+row*.23;b=a+.33+.075*sin(i*1.4)
            r=1.34+row*.043+.086*sin(i*2.39996)
            s.tube((r*cos(a),.04+row*.058,r*.94*sin(a)),
                   ((r+.03)*cos(b),.085+row*.058+.065*sin(i*3.4),(r+.03)*.94*sin(b)),
                   .053,.022,colors[(row+i*3)%5],6)
    for i in range(43):
        a=i*2.39996
        r=.12+.027*i
        x,z=r*cos(a),r*sin(a)
        s.tube((x,.17,z),(x+.38*cos(a+.9),.18,z+.38*sin(a+.9)),.027,.012,colors[i%5],5)
    return s

def animal_body(name,c):
    s=Shape(detail=2.15);bird=name=='Gull';bear=name=='Bear';wolf=name=='Wolf'
    if name=='Eagle':
        body_profile(s,[(-.98,.061,1.42,.082),(-.88,.201,1.49,.206),(-.72,.265,1.49,.262),
                        (-.52,.274,1.36,.285),(-.34,.368,1.17,.375),(-.13,.464,1.01,.423),
                        (.14,.458,1,.385),(.42,.336,.99,.279),(.64,.169,.99,.141),(.79,.035,1,.041)],
                     [(-.98,'d3a76a'),(-.65,'c69a64'),(-.37,'896042'),(-.12,c),(.79,'634831')])
        s.oval(0,1.384,-.935,.14,.091,.18,'c8943d')
        s.tube((0,1.405,-.99),(0,1.27,-1.13),.102,.031,'deaa4d',10)
        for side in (-1,1):
            s.oval(side*.223,1.529,-.83,.048,.037,.069,'45372b')
            s.oval(side*.249,1.532,-.831,.024,.022,.035,'e4a94b')
            s.oval(side*.26,1.532,-.844,.015,.015,.019,'282322')
            s.tube((side*.19,.72,-.11),(side*.19,.11,-.15),.071,.043,'cf993e')
            for toe in range(3):
                x=side*.19+(toe-1)*.061
                s.tube((side*.19,.11,-.14),(x,.052,-.35),.029,.015,'cb963e',7)
                s.tube((x,.052,-.35),(x,.026,-.425),.017,.005,'44372f',7)
        for i in range(13):
            a=(i/12)*tau
            s.oval(.246*cos(a),1.23+.042*sin(i*2.1),-.56+.26*sin(a),.068,.115,.079,['b28455','a4774b','c49761'][i%3],8,4)
        for i in range(9):
            x=(i-4)*.073
            feather(s,(x*.39,1.022,.46),(x*1.25,.925,.81+.19*cos((i-4)*.26)),.077,'634634',True)
        return s
    if bird:
        s.oval(0,1.07,0,.32,.36,.72,c)
        s.oval(0,1.4,-.55,.235,.27,.28,c)
        s.tube((0,1.39,-.75),(0,1.34,-1.04),.085,.018,'e5ac52')
        s.oval(0,1.05,.62,.21,.055,.39,'a7b3b3')
        for side in (-1,1):s.oval(side*.201,1.46,-.66,.042,.041,.04,'2c3433')
        return s
    width=.47 if bear else .29
    # Shoulder, ribcage and haunch share one continuous silhouette.
    ribs=[(-.79,.13,1.32,.16),(-.62,.76,1.22,.43),(-.40,1,1.13,.47),
          (-.14,.93,1.05,.42),(.18,.84,1.02,.33),(.42,.94,1.04,.36),(.62,.78,1.05,.29),(.77,.23,1.08,.12)]
    body_profile(s,[(z,width*w,y,h) for z,w,y,h in ribs],[(ribs[0][0],c),(ribs[-1][0],c)])
    s.oval(0,1.31,-.64,width*.63,.34,.27,c)
    snout='b69b79' if bear else 'aaa69a' if wolf else 'baa78a'
    body_profile(s,[(-1.20,.057,1.444,.061),(-1.11,width*.45,1.445,.111),(-.98,width*.54,1.472,.149),
                    (-.82,width*.73,1.543,.249),(-.69,width*.84,1.548,.292),
                    (-.52,width*.72,1.535,.232),(-.36,width*.28,1.462,.086)],
                 [(-1.2,snout),(-.94,snout),(-.79,c),(-.36,c)],40)
    s.oval(0,1.50,-1.17,.106,.071,.081,'383734')
    for side in (-1,1):
        s.oval(side*width*.69,1.61,-.885,.047,.052,.042,'292f2e')
        s.oval(side*(width*.69+.019),1.629,-.903,.018,.015,.014,'d7bd84',8,4)
        if bear:
            s.oval(side*.255,1.81,-.66,.122,.128,.102,c)
            s.oval(side*.256,1.826,-.733,.071,.078,.028,'594638')
        else:
            feather(s,(side*.15,1.755,-.642),(side*.269,2.016,-.55),.10,c)
            feather(s,(side*.163,1.791,-.685),(side*.25,1.984,-.595),.061,'b29780' if wolf else 'd0a881')
        if wolf or bear:cheek_fur(s,side,width,'a4a29a' if wolf else '826247',bear)
        if name=='Deer':
            pts=[(side*.16,1.76,-.61),(side*.27,1.98,-.54),(side*.38,2.14,-.41),(side*.43,2.26,-.27)]
            for j in range(3):s.tube(pts[j],pts[j+1],.042-j*.009,.035-j*.011,'6c5342',7)
            s.tube(pts[1],(side*.34,2.16,-.65),.028,.007,'725945',6)
            for j in range(8):
                z=-.35+j*.115
                s.oval(side*(width*(.87-.16*abs(z))),1.14+.10*sin(j*2.7),z,.025,.025,.040,'e2c796',8,4)
    if wolf:s.tube((0,1.15,.54),(0,.73,1.24),.17,.08,c);s.oval(0,.73,1.21,.11,.12,.17,'c1b8a3')
    if name=='Deer':s.oval(0,1.16,.72,.11,.14,.16,'eddbc1')
    return s

def animal_limb(name,side,end,color):
    s=Shape(detail=2.02)
    if name=='Eagle':
        eagle_wing(s,side)
    elif name=='Gull':
        s.oval(side*.48,.03,0,.61,.085,.29,'d3dada')
        for i in range(7):
            feather(s,(side*(.66+i*.057),.023,-.18+.046*i),
                    (side*(1.28+i*.033),-.015,-.074+i*.07),.057,'495859',True)
    else:
        radius=.135 if name=='Bear' else .084
        knee=(0,-.37,-.075 if end>0 else .045)
        s.tube((0,.085,0),knee,radius*1.35,radius,color,18)
        s.oval(0,-.087,knee[2]*.38,radius*1.28,.212,radius*1.34,color,15,8)
        if name=='Wolf':
            s.oval(*knee,.10,.105,.093,color,10,5)
        else:
            s.tube(knee,(0,-.76,.015),radius,radius*.64,color)
            if name=='Deer':
                for toe in (-1,1):
                    s.oval(toe*.038,-.759,-.031,.040,.073,.122,'524337',10,6)
            else:
                s.oval(0,-.743,-.023,radius*1.12,.092,radius*1.61,'735640')
                for toe in range(4):
                    s.oval((toe-1.5)*radius*.43,-.766,-.171,.045,.049,.071,'594534',8,5)
    return s

def wolf_shin(knee_z,color):
    s=Shape()
    paw_z=.015-knee_z
    s.tube((0,.045,0),(0,-.39,paw_z),.086,.056,color,12)
    s.oval(0,-.37,paw_z-.045,.094,.093,.146,'65675e',18,9)
    for toe in range(4):
        s.oval((toe-1.5)*.038,-.401,paw_z-.145,.026,.042,.048,'565953',12,7)
    return s
