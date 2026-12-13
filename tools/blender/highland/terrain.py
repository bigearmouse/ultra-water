from math import sin,cos,exp,hypot,atan2
import json
from mesh import Shape,OUT,export,rgb

def smooth(x):
    x=min(1,max(0,x))
    return x*x*(3-2*x)

def height(x,z):
    radius=hypot(x/78,z/64)
    angle=atan2(z/64,x/78)
    coast=1+.055*sin(3*angle)+.035*sin(5*angle)
    inland=coast-radius
    y=max(-9,min(6,inland*27))
    y+=smooth(inland*5)*(1.6*sin(x*.13)*cos(z*.09)+1.2*sin(z*.22))
    for px,pz,h,w in [(23,-20,44,27),(45,-6,32,19),(5,-34,26,18)]:
        r=hypot(x-px,(z-pz)*1.3)
        y+=h*max(0,1-r/w)**1.35
    rock=smooth((y-14)/15)
    y+=rock*(1.7*sin(.29*x+.21*z)+1.2*sin(.43*z-.13*x)+.78*cos(.75*x+.36*z)+.48*sin(1.52*x-.96*z))
    # A scalloped glacial tongue descends between the two eastern summits.
    along=x-22
    cross=z+20-.46*along
    if 0<along<24:
        y+=1.55*exp(-(cross/4.5)**2)*sin(along*1.25)*sin(along*3.14159/24)
    for cx,cz,rx,rz,level in [(-48,0,9,25,2.4),(4,23,15,13,7)]:
        mix=smooth(1-max(0,abs(x-cx)-rx,abs(z-cz)-rz)/6)
        y=y*(1-mix)+level*mix
    return round(y*100)/100

def build():
    grid=[[height(x,z) for x in range(-96,97)] for z in range(-80,81)]
    (OUT/'heights.json').write_text(json.dumps([[round(v*100) for v in row] for row in grid],separators=(',',':')))
    stops=[(-4,'608f85'),(0,'eed4a3'),(2,'e5cf91'),(4,'a6ba6a'),(8,'739859'),(14,'5b775a'),(19,'797e76'),(27,'929391'),(32,'d8e4df'),(39,'f5f8ef')]
    def ground_color(x,z,y):
        k=next((k for k in range(1,len(stops)) if stops[k][0]>=y),len(stops)-1)
        a,b=stops[k-1:k+1];t=smooth((y-a[0])/(b[0]-a[0]))
        color=tuple(u*(1-t)+v*t for u,v in zip(rgb(a[1]),rgb(b[1])))
        # Broken snowline follows the exposure and drainage of the ridge.
        slope=(height(x+1,z)-height(x-1,z))*.5
        snow=smooth((y-26+3.8*sin(.27*x+.12*z)-4*max(0,slope))/7)
        granite=rgb('68747b')
        if y>18:
            outcrop=smooth((abs(slope)-.55)/1.4)*.72
            color=tuple(c*(1-outcrop)+g*outcrop for c,g in zip(color,granite))
            color=tuple(c*(1-snow)+v*snow for c,v in zip(color,rgb('e9f1ee')))
        strata=.055*sin(y*3.8+x*.36-z*.54)*smooth((y-14)/9)*(1-snow)
        grain=1+strata+.10*sin(x*.31+z*.17)*cos(z*.32-x*.14)+.042*sin(z*.71-x*.19)
        color=tuple(c*grain for c in color[:3])+(1,)
        ice=smooth(1-abs(z+20-.46*(x-22))/5)*smooth((x-20)/3)*smooth((49-x)/4)
        band=.5+.5*cos((x-22)*1.14+z*.23+.75*sin(z*.59))
        frozen=tuple(a+(b-a)*band for a,b in zip(rgb('81b5c0'),rgb('d2e4e3')))
        color=tuple(u*(1-ice)+v*ice for u,v in zip(color,frozen))
        # Worn grass follows the forest clearing and merges back into the meadow.
        trail=smooth(1-abs(z+16+.16*(x+20)-2.0*sin(x*.17))/1.65)
        trail*=smooth((x+34)/6)*smooth((13-x)/6)*smooth((19-y)/9)
        return tuple(c+(d-c)*.61*trail for c,d in zip(color,rgb('b6a778')))
    def grid_height(x,z):
        if -96<=x<=96 and -80<=z<=80:
            return grid[z+80][x+96]
        return height(x,z)
    roots=[]
    for iz in range(5):
        for ix in range(6):
            for step in (1,2,4):
                shape=Shape()
                boundary={}
                origin_x,origin_z=32*ix-96,32*iz-80
                def vertex(x,z,y):
                    index=len(shape.vertices)
                    shape.vertices.append((x,-z,y))
                    shape.colors.append(ground_color(x,z,y))
                    return index
                for j in range(0,33,step):
                    for i in range(0,33,step):
                        x,z=origin_x+i,origin_z+j
                        index=vertex(x,z,grid_height(x,z))
                        if i in (0,32) or j in (0,32):boundary[x,z]=index
                n=32//step+1
                def triangle(vertices):
                    # Keep every 1 m edge sample at all three levels so adjacent tiles meet.
                    rim=[]
                    for a,b in zip(vertices,vertices[1:]+vertices[:1]):
                        rim.append(a)
                        x,neg_z,_=shape.vertices[a];xx,neg_zz,_=shape.vertices[b]
                        z,zz=-neg_z,-neg_zz
                        if (x==xx and x in (origin_x,origin_x+32) or z==zz and z in (origin_z,origin_z+32)):
                            for offset in range(1,step):
                                px=x+(xx-x)*offset//step;pz=z+(zz-z)*offset//step
                                if (px,pz) not in boundary:boundary[px,pz]=vertex(px,pz,grid_height(px,pz))
                                rim.append(boundary[px,pz])
                    if len(rim)==3:
                        shape.faces.append(vertices)
                        return
                    x,z,y=(sum(v)/3 for v in zip(*(shape.vertices[i] for i in vertices)))
                    center=vertex(x,-z,y)
                    shape.faces.extend((a,b,center) for a,b in zip(rim,rim[1:]+rim[:1]))
                for j in range(n-1):
                    for i in range(n-1):
                        a=j*n+i
                        b,c,d=a+1,a+n,a+n+1
                        if step==1:
                            # Split through the existing diagonal so terrain still matches the collision surface.
                            x1,z1,y1=shape.vertices[b]
                            x2,z2,y2=shape.vertices[c]
                            x,z,y=(x1+x2)*.5,(z1+z2)*.5,(y1+y2)*.5
                            mid=vertex(x,-z,y)
                            shape.faces.extend([(a,c,mid),(a,mid,b),(mid,c,d),(b,mid,d)])
                        else:
                            triangle((a,c,b))
                            triangle((b,c,d))
                tile=shape.make(f'Tile_{ix}_{iz}_{step}')
                for face in tile.data.polygons:face.use_smooth=True
                tile.data.normals_split_custom_set_from_vertices([
                    ((height(x-1,-z)-height(x+1,-z))*.5,
                     (height(x,-z+1)-height(x,-z-1))*.5,1)
                    for x,z,_ in shape.vertices])
                roots.append(tile)
    export('terrain',roots)
