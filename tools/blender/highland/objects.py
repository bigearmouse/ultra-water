from aircraft import airplane
from math import cos, sin, tau
from nature import plant, animal_body, animal_limb, eagle_nest, mushrooms, trail_props, baobab_fruit
from mammals import wolf_paw
from mesh import Shape,empty,export
from wildlife_detail import eagle_feet

def pivot(root,name,x,y,z,shape):
    node=shape.make(name,root)
    node.location=(x,-z,y)
    return node

def build():
    plane=airplane()
    board=Shape()
    sections=[(-1.26,.021,.185,.014),(-1.21,.123,.163,.032),(-1.06,.237,.134,.044),
              (-.78,.322,.119,.052),(-.31,.363,.121,.056),(.23,.36,.12,.053),
              (.61,.309,.126,.045),(.91,.221,.138,.036),(1.10,.11,.151,.025),(1.15,.032,.16,.014)]
    board.loft([[(w*cos(i*tau/28),y+h*sin(i*tau/28),z) for i in range(28)]
                for z,w,y,h in sections],'e9af52')
    stripe=[(x,y+h+.003,z) for z,w,y,h in sections for x in (-min(w*.6,.041),min(w*.6,.041))]
    board.part(stripe,[(i,i+2,i+3,i+1) for i in range(0,len(stripe)-2,2)],'ba5747')
    for side in (-1,1):
        board.oval(side*.15,.161,-.61,.073,.009,.22,'34747b')
        board.tube((side*.16,.08,.76),(side*.17,-.12,.87),.072,.014,'725743')
    for side in (-1,1):
        for i in range(7):
            board.oval(side*.089,.186,-.30+i*.085,.041,.007,.019,'d68f4d',8,3)
    suit=Shape()
    for side in (-1,1):
        rim=[(.18*side,1.34,-.06),(.95*side,1.35,-.03),(.71*side,.88,-.10),(.24*side,.40,-.09)]
        for j in range(7):
            u=j/7
            v=(j+1)/7
            def cloth(t,s):
                x=(.18+.77*s)*(1-t)+(.24+.47*s)*t
                return (side*x,1.35-t*(.95-.48*s),-.05-.05*t-.14*sin(t*3.14)*sin(s*3.14))
            patch=[cloth(t,s) for t,s in [(0,u),(.43,u),(1,u),(1,v),(.43,v),(0,v)]]
            faces=[(0,1,4,5),(1,2,3,4)]
            suit.part(patch,faces,['ca623f','db7048','e08051'][j%3])
            suit.branch([(cloth(t,u),.013) for t in (0,.25,.52,.76,1)],'ebb478',5)
        for a,b in zip(rim,rim[1:]+rim[:1]):suit.tube(a,b,.014,.014,'b85439',7)
    suit.part([(-.25,.62,-.06),(.25,.62,-.06),(.31,.01,-.05),(-.31,.01,-.05)],[(0,1,2,3)],'31767a')
    export('vehicles',[plane,board.make('Surfboard'),suit.make('Wingsuit')])
    build_flora()
    build_fauna()


def build_flora():
    plants=[]
    for kind in ['Baobab','Grass','Flowers']:
        for detail in (0,1):
            s=plant(kind,detail)
            plants.append(s.make(kind+str(detail)))
    plants.append(eagle_nest().make('EagleNest'))
    plants.append(mushrooms().make('Mushrooms'))
    branch,pod=baobab_fruit()
    plants.extend([branch.make('BaobabFruit'),pod.make('BaobabPod')])
    log,rock=trail_props()
    plants.extend([log.make('FallenLog'),rock.make('TrailRock')])
    export('flora',plants)


def build_fauna():
    animals=[]
    for name,color in [('Deer','ab7850'),('Bear','755747'),('Wolf','8e9390'),('Gull','f3ede2'),('Eagle','76523c')]:
        root=empty(name);animals.append(root)
        bird=name in ('Gull','Eagle');size={'Deer':1,'Bear':1.26,'Wolf':.76,'Gull':.36,'Eagle':1.52}[name]
        s=animal_body(name,color)
        s.make(name+'Body',root)
        if name=='Eagle':
            feet=Shape()
            eagle_feet(feet)
            pivot(root,'EagleFeet',0,.63,-.065,feet)
        points=[(-1,0),(1,0)] if bird else [(-1,-1),(1,-1),(-1,1),(1,1)]
        for i,(side,end) in enumerate(points):
            limb=animal_limb(name,side,end)
            joint=pivot(root,name+'Limb'+str(i),side*.24,1.05 if bird else .84,end*.46,limb)
            if name=='Wolf':
                knee_z=-.075 if end>0 else .045
                pivot(joint,'WolfHock'+str(i),0,-.37,knee_z,wolf_paw(knee_z))
            axis=1 if bird else 0
            sign=1 if i in (0,3) else -1
            for frame,value in [(1,0),(7,.48),(13,0),(19,-.48),(25,0)]:
                joint.rotation_euler[axis]=sign*value
                joint.keyframe_insert(data_path='rotation_euler',index=axis,frame=frame)
            joint.animation_data.action.name=name+'Stride'+str(i)
            joint.rotation_euler[axis]=0
        root.scale=(size,)*3
    export('fauna',animals,animated=True)
