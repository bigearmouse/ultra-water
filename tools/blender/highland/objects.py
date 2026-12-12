from aircraft import airplane
from nature import plant, animal_body, animal_limb, eagle_nest, mushrooms, wolf_shin, trail_props
from mesh import Shape,empty,export

def pivot(root,name,x,y,z,shape):
    node=shape.make(name,root)
    node.location=(x,-z,y)
    return node

def build():
    plane=airplane()
    board=Shape()
    board.rings(0,0,[(.04,.28,1.12),(.12,.39,1.23),(.18,.32,1.17)],'e9af52',32)
    board.box(0,.184,0,.09,.015,2.12,'e76450')
    for side in (-1,1):
        board.oval(side*.15,.187,-.61,.088,.012,.28,'34747b')
        board.tube((side*.16,.08,.76),(side*.17,-.12,.87),.072,.014,'725743')
    for side in (-1,1):
        for i in range(7):
            board.oval(side*.089,.186,-.30+i*.085,.041,.007,.019,'d68f4d',8,3)
    suit=Shape()
    for side in (-1,1):
        rim=[(.18*side,1.34,-.06),(.95*side,1.35,-.03),(.71*side,.88,-.10),(.24*side,.40,-.09)]
        suit.part(rim+[(.36*side,1,-.17)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],'df7548')
        suit.part(rim,[(3,2,1,0)],'bc5839')
        for a,b in zip(rim,rim[1:]):suit.tube(a,b,.022,.022,'eed49d',7)
    suit.part([(-.25,.62,-.06),(.25,.62,-.06),(.31,.01,-.05),(-.31,.01,-.05)],[(0,1,2,3),(3,2,1,0)],'31767a')
    export('vehicles',[plane,board.make('Surfboard'),suit.make('Wingsuit')])
    plants=[]
    for kind in ['Baobab','Grass','Flowers']:
        for detail in (0,1):
            s=plant(kind,detail)
            plants.append(s.make(kind+str(detail)))
    plants.append(eagle_nest().make('EagleNest'))
    plants.append(mushrooms().make('Mushrooms'))
    log,rock=trail_props()
    plants.extend([log.make('FallenLog'),rock.make('TrailRock')])
    export('flora',plants)
    animals=[]
    for name,color in [('Deer','ab7850'),('Bear','755747'),('Wolf','8e9390'),('Gull','f3ede2'),('Eagle','76523c')]:
        root=empty(name);animals.append(root);s=Shape()
        bird=name in ('Gull','Eagle');size={'Deer':1,'Bear':1.26,'Wolf':.76,'Gull':.36,'Eagle':1.52}[name]
        s=animal_body(name,color)
        s.make(name+'Body',root)
        points=[(-1,0),(1,0)] if bird else [(-1,-1),(1,-1),(-1,1),(1,1)]
        for i,(side,end) in enumerate(points):
            limb=animal_limb(name,side,end,color)
            joint=pivot(root,name+'Limb'+str(i),side*.24,1.05 if bird else .84,end*.46,limb)
            if name=='Wolf':
                knee_z=-.075 if end>0 else .045
                pivot(joint,'WolfHock'+str(i),0,-.37,knee_z,wolf_shin(knee_z,color))
            axis=1 if bird else 0
            sign=1 if i in (0,3) else -1
            for frame,value in [(1,0),(7,.48),(13,0),(19,-.48),(25,0)]:
                joint.rotation_euler[axis]=sign*value
                joint.keyframe_insert(data_path='rotation_euler',index=axis,frame=frame)
            joint.animation_data.action.name=name+'Stride'+str(i)
            joint.rotation_euler[axis]=0
        root.scale=(size,)*3
    export('fauna',animals,animated=True)
