"""Refit the original sailor mesh and its details with more natural proportions."""
from math import cos, sin, tau
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE/'highland'))
from mesh import Shape

ASSETS=HERE.parents[1]/'lantern-cay'
BASE_PARTS=('SailorBase','CaptainCap','ShortCurls','LongBraid','SweptFringe',
            'NavigatorGlasses','Jersey','DiveSuit','DeckVest')


def surface(name,materials=None):
    """Project small decorative meshes onto the actual fitted surface."""
    obj=bpy.data.objects[name]
    vertices=[obj.matrix_world@v.co for v in obj.data.vertices]
    polygons=[tuple(p.vertices) for p in obj.data.polygons
              if materials is None or obj.data.materials[p.material_index].name.split('.')[0] in materials]
    tree=BVHTree.FromPolygons(vertices,polygons)

    def project(u,v,side='front',offset=.004):
        if side=='top':
            start=Vector((u,-v,4))
            direction=Vector((0,0,-1))
        else:
            d=1 if side=='front' else -1
            start=Vector((u,-4*d,v))
            direction=Vector((0,d,0))
        point,_,_,_=tree.ray_cast(start,direction)
        if point is None:
            return None
        point-=direction*offset
        return point.x,point.z,-point.y
    return project


def stitch(shape,project,points,color,radius,side='front'):
    path=[project(x,y,side) for x,y in points]
    if len(path)>1 and all(p is not None for p in path):
        shape.branch([(p,radius*(.74 if i in (0,len(path)-1) else 1))
                      for i,p in enumerate(path)],color,7)


def face_details():
    face=Shape()
    skin=surface('SailorBase',{'Skin'})
    for side in (-1,1):
        stitch(face,skin,[(side*x,y) for x,y in [(.087,1.392),(.112,1.409),(.145,1.415),
                                                (.172,1.410),(.197,1.390)]],
               '67463a',.010)
        for i,(x,y) in enumerate([(.108,1.232),(.129,1.227),(.148,1.236),(.165,1.228),(.183,1.243)]):
            point=skin(side*x,y,offset=.002)
            if point:
                face.oval(*point,.0044+.001*(i%3),.0043,.0022,'a26c53',9,5)
    return face.make('SailorFaceDetails')


def kit_details():
    kit=Shape()
    pack=surface('SailorBase',{'Leather','Flap'})
    for side in (-1,1):
        stitch(kit,pack,[(side*x,y) for x,y in [(.035,.616),(.096,.623),(.137,.647),(.160,.695),
                                               (.166,.741),(.163,.780)]],
               'a77951',.009,'back')
        for i in range(11):
            x=side*(.021+.013*i)
            y=.844+.083*(i/10)**1.3
            stitch(kit,pack,[(x-.003,y),(x+.003,y+.011)],'d3a574',.0037,'back')
    scarf=surface('SailorBase',{'Accent'})
    for side in (-1,1):
        for i in range(7):
            x=side*(.056+.021*i)
            y=.970-.026*sin(i*.54)
            stitch(kit,scarf,[(x,y),(x+side*.011,y+.005)],'e6b583',.0037)
    return kit.make('SailorKit')


def cap_details():
    cap=Shape()
    crown=surface('CaptainCap',{'Glint'})
    for side in (-1,1):
        stitch(cap,crown,[(side*x,z) for x,z in [(0,-.29),(.13,-.24),(.22,-.14),(.242,-.02),(.211,.11),(.135,.185)]],
               'd9c7a6',.006,'top')
    badge=surface('CaptainCap',{'Brass'})
    stitch(cap,badge,[(.023*cos(a),1.508+.025*sin(a)) for a in (i*tau/18 for i in range(19))],
           '806233',.0037)
    stitch(cap,badge,[(0,1.491),(0,1.526)],'fff0ad',.0039)
    return cap.make('CaptainCapDetails')


def hair_details():
    curls=Shape()
    top=surface('ShortCurls')
    for i in range(10):
        a=i*tau/10
        x,z=.207*cos(a),.178*sin(a)
        points=[(x+.040*cos(a+t),z+.041*sin(a+t)) for t in (-1.5,-.82,-.14,.54,1.22)]
        stitch(curls,top,points,'725243',.0055,'top')
    braid=Shape()
    back=surface('LongBraid',{'Hair'})
    for i in range(8):
        y=1.37-i*.057
        x=.065+.04*sin(i*1.6)
        stitch(braid,back,[(x-.043,y+.02),(x-.010,y+.038),(x+.03,y+.024)],
               '825940',.0058,'back')
    fringe=Shape()
    front=surface('SweptFringe')
    for i in range(5):
        x=-.23+i*.074
        stitch(fringe,front,[(x,1.397+.019*i),(x+.021,1.446+.013*i),(x+.074,1.488)],
               'c39864',.006)
    return [curls.make('ShortCurlsDetails'),braid.make('LongBraidDetails'),fringe.make('SweptFringeDetails')]


def reshape(obj):
    # Keep the boot soles and cap height while moving the hips and shoulders up.
    landmarks=[(0,0),(.35,.43),(.49,.57),(.89,1.00),(1.075,1.14),
               (1.26,1.32),(1.62,1.62),(1.70,1.69)]
    materials=['']*len(obj.data.vertices)
    for poly in obj.data.polygons:
        name=obj.data.materials[poly.material_index].name.split('.')[0]
        for index in poly.vertices:
            materials[index]=name
    inverse=obj.matrix_world.inverted()
    for vertex in obj.data.vertices:
        point=obj.matrix_world@vertex.co
        x,y,z=point.x,point.z,-point.y
        material=materials[vertex.index]
        # Make the eyes narrower and reduce the round, high-contrast cheeks and mouth.
        if obj.name=='SailorBase' and z>.20:
            side=-1 if x<0 else 1
            if material in ('Eye','Glint') and y>1.23:
                x=side*.134+(x-side*.134)*.76
                y=1.314+(y-1.314)*.61
                z=.272+(z-.272)*.76
            elif material=='Eye' and y<1.23:
                x*=.74
                y=1.144+(y-1.144)*.55
            elif material=='Blush' and abs(x)<.3:
                x=side*.185+(x-side*.185)*.62
                y=1.224+(y-1.224)*.49
                z-=.018
            elif material=='Skin' and abs(x)<.091 and 1.184<y<1.27 and z>.297:
                z=.297+(z-.297)*.64
        if obj.name=='SailorFaceDetails' and y>1.37:
            y-=.008
        head=min(1,max(0,(y-1.04)/.17))
        head=head*head*(3-2*head)
        x*=.88-.11*head
        z*=.94-.13*head
        for (a,left),(b,right) in zip(landmarks,landmarks[1:]):
            if y<=b:
                y=left+(right-left)*(y-a)/(b-a)
                break
        vertex.co=inverse@Vector((x,-z,y))
    obj.data.update()


def build():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete()
    bpy.ops.import_scene.gltf(filepath=str(ASSETS/'sailor.glb'))
    bpy.context.view_layer.update()
    parts=[bpy.data.objects[name] for name in BASE_PARTS]
    parts.extend([face_details(),kit_details(),cap_details(),*hair_details()])
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    for obj in parts:
        reshape(obj)
        obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(ASSETS/'sailor-details.glb'),use_selection=True,
                             export_format='GLB',export_meshopt_compression_enable=True)


if __name__=='__main__':
    build()
