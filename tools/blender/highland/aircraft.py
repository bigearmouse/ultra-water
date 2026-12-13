"""A two-seat-size open cockpit tourer. Hinges are in game coordinates."""
from math import sin, cos, pi, tau
from mesh import Shape, empty

OCHRE='e49a38'
CREAM='f4d79d'
TEAL='245258'
LEATHER='763f2d'

def attach(root,name,shape,xyz=(0,0,0)):
    obj=shape.make(name,root)
    x,y,z=xyz
    obj.location=(x,-z,y)
    return obj

def foil(shape,stations,color):
    # Spanwise airfoil sections, with a rounded leading edge and thin trailing edge.
    loops=[]
    for x,y,z,chord,thickness in stations:
        loop=[]
        for i in range(20):
            a=tau*i/20
            t=(1-cos(a))/2
            loop.append((x,y+thickness*sin(a)*(1-.65*t)+.035*chord*sin(pi*t),z+chord*t))
        loops.append(loop)
    if stations[-1][0]<stations[0][0]:loops.reverse()
    shape.loft(loops,color)

def airplane():
    root=empty('BushPlane');body=Shape(detail=1.35)
    stations=[(-2.03,.34,.29,.85),(-1.9,.50,.43,.85),(-1.64,.55,.46,.85),
              (-.57,.56,.47,.85),(-.32,.56,.47,.85),(.32,.52,.44,.85),
              (.64,.46,.39,.87),(1.24,.32,.29,.93),(1.82,.17,.19,1.00),(2.33,.045,.075,1.07)]
    loops=[[(w*cos(tau*i/24),y+h*sin(tau*i/24),z) for i in range(24)] for z,w,h,y in stations]
    body.loft(loops,OCHRE,lambda j,i:3<=j<=5 and 2<=i<10)
    for side in (-1,1):
        for j in (3,4,5):
            i=2 if side==1 else 10
            body.tube(loops[j][i],loops[j+1][i],.033,.033,LEATHER)
        # A swept ivory coachline drawn against the tapering fuselage.
        ribbon=[]
        for z,w,h,y in stations[1:-1]:
            for angle in (.00,.13):
                ribbon.append((side*(w+.006)*cos(angle),y+h*sin(angle),z))
        body.part(ribbon,[(i,i+1,i+3,i+2) for i in range(0,len(ribbon)-2,2)],CREAM)
        foil(body,[(side*x,y,z,c,t) for x,y,z,c,t in
                   [(.34,.90,-.91,1.48,.105),(1.23,.92,-.87,1.39,.10),
                    (2.55,1,-.67,1.07,.075),(3.09,1.05,-.53,.86,.055),
                    (3.38,1.08,-.27,.41,.035),(3.43,1.09,-.12,.10,.012)]],CREAM)
        body.oval(side*3.36,1.09,-.17,.095,.043,.08,'be4941' if side<0 else '57a787')
        # Round wing insignia sits on the cambered surface.
        for r,h,c in [(.24,1.102,TEAL),(.16,1.11,CREAM),(.085,1.118,'ce6642')]:
            body.oval(side*2.32,h,-.31,r,.013,r,c,16,3)
        foil(body,[(side*x,1.08,z,c,t) for x,z,c,t in
                   [(0,1.56,.76,.08),(.76,1.65,.64,.055),(1.1,1.9,.36,.03),(1.18,2.04,.12,.012)]],OCHRE)
        for k in range(8):
            rivet_z=-1.93+k*.111
            body.oval(side*(.46+.064*sin(k*.32)),1.034,rivet_z,.014,.016,.015,'ba7c40',8,4)
        body.tube((side*.50,1.045,-1.88),(side*.55,1.035,-1.08),.013,.010,'a96b35',8)
        for k in range(4):
            body.oval(side*.52, .87, -1.72+k*.115,.035,.115,.037,TEAL,10,4)
        strut=[((side*.24,.53,.03),.031),((side*.58,.61,-.062),.027),
               ((side*1.37,.79,-.24),.026),((side*1.81,.92,-.34),.021)]
        body.branch(strut,'9a8e78',10)
        for k in range(5):
            body.oval(side*(.55-.021*k),.96,.23+k*.14,.013,.016,.013,'c4873f',8,4)
    # Raised cowl lip, dark intake and the spinner on the propeller axis.
    for z,r,depth,c in [(-1.98,.445,.105,'c57830'),(-2.06,.355,.08,'343e40')]:
        body.oval(0,.86,z,r,r*.89,depth,c,24,8)
    body.oval(0,.94,.50,.36,.39,.09,LEATHER)
    body.oval(0,.77,.18,.34,.09,.32,'ad7250')
    for x in (-.12,.12):
        body.branch([((x,.84,.06),.023),((x,1.09,.40),.022),((x*.74,1.21,.46),.012)],'e0bb7d',7)
    body.branch([((0,.79,-.07),.045),((0,1.03,-.11),.032),((0,1.10,-.17),.027)],'334a4c',10)
    body.oval(0,1.21,-.51,.45,.18,.092,'34484a')
    for x,y,r in [(-.20,1.24,.075),(0,1.26,.085),(.20,1.24,.075)]:
        for z,rad,c in [(-.421,r,'cfac73'),(-.409,r*.78,'24363a')]:
            body.tube((x,y,z-.012),(x,y,z),rad,rad,c,18)
        body.tube((x,y,-.402),(x+.028,y+.037,-.402),.007,.005,CREAM,6)
        for k in range(9):
            a=.22+k*.62
            body.tube((x+r*.64*cos(a),y+r*.64*sin(a),-.396),(x+r*.74*cos(a),y+r*.74*sin(a),-.396),.004,.004,CREAM,5)
    # Curved windscreen edging and translucent glazing.
    glass=Shape();points=[]
    for i in range(13):
        a=pi*i/12
        points.append((.46*cos(a),1.23+.36*sin(a),-.48-.15*sin(a)))
    for a,b in zip(points,points[1:]):body.tube(a,b,.017,.017,'d9c8a1',7)
    glass.part(points+[(x,1.22,z-.045) for x,y,z in points],
               [(i,i+1,i+14,i+13) for i in range(12)],'a4d5dc')
    pane=attach(root,'Windscreen',glass)
    mat=pane.data.materials[0].copy();pane.data.materials[0]=mat
    shader=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    shader.inputs['Alpha'].default_value=.34
    mat.surface_render_method='DITHERED'
    attach(root,'Airframe',body)

    prop=Shape()
    prop.oval(0,0,0,.19,.19,.22,'dcba82',18,8)
    for sign in (-1,1):
        loops=[]
        for d,w,bend in [(.13,.035,0),(.35,.082,.018),(.68,.094,.064),(.86,.065,.105),(.94,.018,.12)]:
            loops.append([(sign*(bend+w*cos(i*tau/12)),sign*d,.026*sin(i*tau/12)) for i in range(12)])
        if sign>0:loops.reverse()
        prop.loft(loops,'594437')
        prop.oval(sign*.114,sign*.88,.0,.05,.052,.029,'e9b454',10,4)
    attach(root,'Propeller',prop,(0,.86,-2.16))
    for name,side in [('LeftAileron',-1),('RightAileron',1)]:
        flap=Shape();foil(flap,[(-.84,0,-.05,.21,.025),(0,0,-.03,.20,.027),(.84,0,-.02,.16,.018)],TEAL)
        attach(root,name,flap,(side*2.05,.99,.38))
    elevator=Shape();elevator.oval(0,0,.07,.99,.055,.21,TEAL,20)
    attach(root,'Elevator',elevator,(0,1.075,2.17))
    rudder=Shape()
    rudder.oval(0,.28,.03,.075,.57,.33,TEAL,16,9)
    rudder.oval(0,.56,.036,.079,.055,.29,CREAM,16)
    attach(root,'Rudder',rudder,(0,1.23,2.02))
    gear=Shape()
    for x,y,z,r in [(-.70,.28,-.64,.28),(.70,.28,-.64,.28),(0,.16,1.78,.16)]:
        gear.oval(x,y,z,r*.46,r,r,'323638',20,10)
        for s in (-1,1):
            gear.tube((x+s*r*.40,y,z),(x+s*r*.48,y,z),r*.53,r*.43,'aeaaa0',14)
        gear.tube((x,y,z),(x*.46,.72,z-.25),.045,.051,TEAL)
        gear.tube((x,y,z),(x*.42,.72,z+.49),.039,.046,'9b9d92')
    attach(root,'LandingGear',gear)
    return root
