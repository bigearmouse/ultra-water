"""Geometry helpers take Three.js coordinates (X east, Y up, Z south)."""
import bpy
import math
from mathutils import Vector
from pathlib import Path

OUT = Path(__file__).resolve().parents[3] / "lantern-cay/highland/assets"
OUT.mkdir(parents=True, exist_ok=True)

def rgb(color):
    return tuple((int(color[i:i+2],16)/255)**2.2 for i in (0,2,4)) + (1,)

def empty(name):
    obj=bpy.data.objects.new(name,None)
    bpy.context.collection.objects.link(obj)
    return obj

class Shape:
    def __init__(self,detail=1):
        self.detail=detail
        self.vertices, self.faces, self.colors = [], [], []
        self.smooth_faces = []

    def loft(self, loops, color, omit=None):
        """Join elliptical cross-sections; optionally leave a cockpit or doorway open."""
        n=len(loops[0])
        faces=[tuple(reversed(range(n)))]
        for j in range(len(loops)-1):
            for i in range(n):
                if omit and omit(j,i):continue
                a=j*n+i;b=j*n+(i+1)%n
                faces.append((a,b,b+n,a+n))
        faces.append(tuple(range((len(loops)-1)*n,len(loops)*n)))
        start=len(self.faces)
        self.part([v for loop in loops for v in loop],faces,color)
        self.smooth_faces.extend(range(start+1,len(self.faces)-1))

    def oval(self,x,y,z,rx,ry,rz,color,n=12,bands=6):
        n=round(n*self.detail);bands=round(bands*self.detail)
        loops=[]
        for j in range(bands+1):
            phi=-math.pi*.499+j/bands*math.pi*.998
            loops.append([(x+rx*math.cos(phi)*math.cos(i*math.tau/n),y+ry*math.sin(phi),
                           z-rz*math.cos(phi)*math.sin(i*math.tau/n)) for i in range(n)])
        self.loft(loops,color)

    def tube(self,a,b,r1,r2,color,n=10):
        a,b=Vector(a),Vector(b)
        direction=(b-a).normalized()
        u=direction.orthogonal().normalized();v=direction.cross(u)
        self.loft([[p+r*(u*math.cos(i*math.tau/n)+v*math.sin(i*math.tau/n)) for i in range(n)]
                   for p,r in ((a,r1),(b,r2))],color)

    def branch(self,sections,color,n=9):
        points=[Vector(point) for point,_ in sections]
        loops=[]
        normal=None
        for i,(point,(_,radius)) in enumerate(zip(points,sections)):
            axis=(points[min(i+1,len(points)-1)]-points[max(i-1,0)]).normalized()
            normal=axis.orthogonal().normalized() if normal is None else (normal-axis*axis.dot(normal)).normalized()
            tangent=axis.cross(normal)
            loops.append([point+radius*(normal*math.cos(j*math.tau/n)+tangent*math.sin(j*math.tau/n))
                          for j in range(n)])
        self.loft(loops,color)

    def part(self, vertices, faces, color):
        start=len(self.vertices)
        self.vertices.extend((x,-z,y) for x,y,z in vertices)
        self.faces.extend(tuple(start+i for i in face) for face in faces)
        self.colors.extend([rgb(color)]*len(vertices))

    def box(self,x,y,z,w,h,d,color):
        self.part([(x+a*w/2,y+b*h/2,z+c*d/2) for a,b,c in
                   [(-1,-1,-1),(1,-1,-1),(1,-1,1),(-1,-1,1),(-1,1,-1),(1,1,-1),(1,1,1),(-1,1,1)]],
                  [(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],color)

    def dressed_stone(self,x,y,z,w,h,d,color,side_wall=False):
        bevel=min(w,h)*.13
        outline=[(-1,-.72),(-.72,-1),(.72,-1),(1,-.72),(1,.72),(.72,1),(-.72,1),(-1,.72)]
        loops=[]
        for depth,inset in [(-d/2,bevel),(-d/2+.017,0),(d/2-.017,0),(d/2,bevel)]:
            loops.append([(x+(depth if side_wall else a*(w/2-inset)),
                           y+b*(h/2-inset),
                           z+(-a*(w/2-inset) if side_wall else depth)) for a,b in outline])
        count=len(self.smooth_faces)
        self.loft(loops,color)
        del self.smooth_faces[count:]

    def rings(self,x,z,levels,color,n=8):
        verts=[(x+rx*math.cos(i*math.tau/n),y,z+rz*math.sin(i*math.tau/n)) for y,rx,rz in levels for i in range(n)]
        faces=[tuple(range(n)),tuple(reversed(range(len(verts)-n,len(verts))))]
        for j in range(len(levels)-1):
            for i in range(n):
                a=j*n+i;b=j*n+(i+1)%n
                faces.append((a,a+n,b+n,b))
        self.part(verts,faces,color)

    def make(self,name,parent=None):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.vertices,[],self.faces)
        mesh.update()
        for i in self.smooth_faces:mesh.polygons[i].use_smooth=True
        mesh.validate(clean_customdata=False)
        attr=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
        attr.data.foreach_set('color',[v for color in self.colors for v in color])
        mat=bpy.data.materials.get('Highland pigment')
        if not mat:
            mat=bpy.data.materials.new('Highland pigment')
            mat.use_nodes=True
            shader=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
            colors=mat.node_tree.nodes.new('ShaderNodeVertexColor')
            colors.layer_name='Color'
            mat.node_tree.links.new(colors.outputs['Color'],shader.inputs['Base Color'])
        mesh.materials.append(mat)
        obj=bpy.data.objects.new(name,mesh)
        bpy.context.collection.objects.link(obj)
        obj.parent=parent
        return obj

def distant(root):
    """Bake the resting hierarchy into one draw call and simplify the silhouette."""
    bpy.context.view_layer.update()
    inverse=root.matrix_world.inverted()
    shape=Shape()
    for obj in [root,*root.children_recursive]:
        if obj.type!='MESH':continue
        transform=inverse @ obj.matrix_world
        offset=len(shape.vertices)
        shape.vertices.extend(tuple(transform @ v.co) for v in obj.data.vertices)
        shape.colors.extend(tuple(v.color) for v in obj.data.color_attributes['Color'].data)
        first_face=len(shape.faces)
        shape.smooth_faces.extend(first_face+f.index for f in obj.data.polygons if f.use_smooth)
        shape.faces.extend(tuple(offset+i for i in f.vertices) for f in obj.data.polygons)
    proxy=shape.make(root.name+'Low')
    proxy.scale=root.scale
    mod=proxy.modifiers.new('Distance simplification','DECIMATE')
    mod.ratio=.15
    bpy.context.view_layer.objects.active=proxy
    bpy.ops.object.modifier_apply(modifier=mod.name)
    proxy.data.validate(clean_customdata=False)
    return proxy

def export(name,roots,animated=False):
    if name in ('landmarks','vehicles','fauna'):
        roots=roots+[distant(root) for root in roots]
    bpy.ops.object.select_all(action='DESELECT')
    for root in roots:
        for obj in [root,*root.children_recursive]:
            obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(OUT/(name+'.glb')),use_selection=True,
        export_format='GLB',export_draco_mesh_compression_enable=True,export_draco_position_quantization=16,
        export_animations=animated)
