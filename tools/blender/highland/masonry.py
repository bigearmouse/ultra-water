from math import pi,tau,sin,cos
from mesh import Shape

def arch(shape,x,y,z,r,thickness,color):
    for k in range(13):
        a,b=pi*k/13+.012,pi*(k+1)/13-.012
        face=[(x+rad*cos(t),y+rad*sin(t),z) for rad,t in [(r,a),(r+thickness,a),(r+thickness,b),(r,b)]]
        shape.part(face+[(u,v,w-.18) for u,v,w in face],[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],color if k%3 else 'd7c9ab')

def tower(shape,walls,x,z,roofed):
    n=32
    for i in range(n):
        a,b=tau*i/n,tau*(i+1)/n;m=(a+b)/2
        opening=cos(m)>.87
        bottom=2.65 if opening else 0
        points=[(x+r*sin(t),y,z+r*cos(t)) for y in (bottom,5.7) for r,t in [(2.27,a),(2.27,b),(1.93,b),(1.93,a)]]
        shape.part(points,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(3,7,6,2),(1,2,6,5),(0,4,7,3)],
                   ['9a9e93','969a91','a0a297','96998e'][i%4])
        xs=[p[0] for p in points[:4]];zs=[p[2] for p in points[:4]]
        walls.append([(max(xs)+min(xs))/2,bottom,(max(zs)+min(zs))/2,max(xs)-min(xs),5.7-bottom,max(zs)-min(zs)])
    for y in (3.32,5.42):
        for k in range(24):
            a,b=tau*k/24,tau*(k+1)/24
            shape.tube((x+2.27*sin(a),y,z+2.27*cos(a)),(x+2.27*sin(b),y,z+2.27*cos(b)),.105,.105,'c0b69e',6)
    colors=['aba896','a2a190','aeb0a1','969b90','b3ad9b']
    for row in range(13):
        y=.13+row*.415
        for i in range(24):
            a,b=tau*(i+.48*(row%2))/24,tau*(i+.92+.48*(row%2))/24
            if y<2.66 and cos((a+b)/2)>.84:continue
            arc=[a,(a+b)/2,b]
            face=[(x+2.282*sin(t),y+h,z+2.282*cos(t)) for h in (.02,.35) for t in arc]
            shape.part(face,[(0,1,4,3),(1,2,5,4)],colors[(i*3+row*7)%5])
    arch(shape,x,2.0,z+2.12,.79,.23,'c8bda1')
    for side in (-1,1):
        for j in range(5):shape.box(x+side*.91,.2+j*.4,z+2.09,.22,.38,.24,'bcb49f')
    for k in range(5):
        a=tau*(k+.5)/5
        shape.oval(x+2.26*sin(a),4.42,z+2.26*cos(a),.12,.49,.12,'454f50',10)
    if roofed:
        for j in range(6):
            r=2.87-j*.42;y=5.62+j*.51
            shape.rings(x,z,[(y,r,r),(y+.11,r+.02,r+.02),(y+.65,max(.13,r-.56),max(.13,r-.56))],
                        ['415e65','4a6970','45626a'][j%3],20)
        shape.oval(x,8.94,z,.17,.20,.17,'d0aa69')

def field(shape):
    # Barrel-vaulted corrugated hangar, with exposed trusses at its open mouth.
    cx=6.7
    def roof(a,z):return (cx+3.07*cos(a),3.17+1.49*sin(a),z)
    n=24
    for i in range(n):
        a,b=pi*i/n,pi*(i+1)/n
        shape.part([roof(a,8.76),roof(b,8.76),roof(b,15.24),roof(a,15.24)],[(0,1,2,3)],['ae604b','b66852','bd7157'][i%3])
    for z in (8.76,10.35,11.98,13.6,15.24):
        for i in range(12):
            shape.tube(roof(pi*i/12,z),roof(pi*(i+1)/12,z),.045,.045,'e3c4a0',7)
    shape.tube((3.68,3.17,8.76),(9.72,3.17,8.76),.065,.065,'565c55')
    for x in (4.3,5.5,7.9,9.1):
        shape.tube((x,3.18,8.8),(cx,4.61,8.8),.035,.035,'656e65')
    # Octagonal glazed lantern atop the operations tower.
    shape.rings(6.8,-4,[(3.85,1.43,1.43),(4.13,1.83,1.83),(4.28,1.83,1.83)],'f0d7ae',12)
    shape.rings(6.8,-4,[(4.26,1.53,1.53),(5.31,1.76,1.76)],'3e6977',12)
    for i in range(12):
        a=tau*i/12
        shape.tube((6.8+1.54*cos(a),4.26,-4+1.54*sin(a)),(6.8+1.77*cos(a),5.32,-4+1.77*sin(a)),.049,.049,'dfcfaf',6)
    shape.rings(6.8,-4,[(5.30,1.90,1.90),(5.45,1.92,1.92),(5.77,.45,.45)],'436069',12)
    shape.tube((6.8,5.66,-4),(6.8,6.84,-4),.055,.022,'d1c2a7')
    shape.oval(6.8,6.85,-4,.083,.10,.083,'e86c46')
    # A striped tapered windsock above ground traffic.
    shape.tube((8.85,0,4.8),(8.85,4,4.8),.085,.045,'cfc4ab')
    for k in range(6):
        a=(8.85+.31*k,3.94-.033*k*k,4.8+.07*k)
        b=(8.85+.31*(k+1),3.94-.033*(k+1)**2,4.8+.07*(k+1))
        shape.tube(a,b,.27-.029*k,.241-.029*k,'dc714b' if k%2==0 else 'f4dbc0',12)
    for z in (-20,20):
        for x in (-2,-1.45,-.9,.9,1.45,2):shape.box(x,.095,z,.24,.012,2.3,'ebdbb8')
