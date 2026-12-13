"""Smooth cross-sections and tapered feather vanes for the close wildlife models."""
from math import cos, sin, tau, hypot
from mesh import rgb


def profile_sections(stations, subdivisions=4):
    for i, (a, b) in enumerate(zip(stations, stations[1:])):
        prev = stations[max(0, i - 1)]
        after = stations[min(i + 2, len(stations) - 1)]
        for j in range(subdivisions):
            t = j / subdivisions
            values = [a[0] + (b[0] - a[0]) * t]
            for p, u, v, q in zip(prev[1:], a[1:], b[1:], after[1:]):
                values.append(u + .5*t*((v-p)+t*((2*p-5*u+4*v-q)+t*(3*u-3*v+q-p))))
            yield values
    yield stations[-1]


def body_profile(shape, stations, palette, sides=44):
    """Stations run from nose to tail as z, half-width, center height, half-height."""
    sections = list(profile_sections(stations))
    start = len(shape.vertices)
    loops = [[(w*cos(tau*i/sides), y+h*sin(tau*i/sides), z) for i in range(sides)]
             for z, w, y, h in sections]
    shape.loft(loops, palette[0][1])
    colors = [(z, rgb(c)) for z, c in palette]
    for j, (z, _, _, _) in enumerate(sections):
        k = next((i for i in range(1, len(colors)) if colors[i][0] >= z), len(colors)-1)
        za, ca = colors[k-1]
        zb, cb = colors[k]
        blend = min(1, max(0, (z-za)/(zb-za)))
        for i in range(sides):
            a = tau*i/sides
            light = 1+.15*sin(a)+.022*sin(9*a+z*13)+.031*cos(4*a-z*11)
            shape.colors[start+j*sides+i] = tuple((u+(v-u)*blend)*light for u,v in zip(ca[:3],cb[:3]))+(1,)


def feather(shape, root, tip, width, color, pale=False):
    """A curved vane with a highlight along the rachis and patterned barbs."""
    dx, dz = tip[0]-root[0], tip[2]-root[2]
    length = hypot(dx, dz)
    lateral_x, lateral_z = dz/length, -dx/length
    rows, segments = 14, 12
    loops = []
    for row in range(rows+1):
        t = row/rows
        extent = width*(.035+.965*sin(t*tau/2)**.64)*(1-.26*t)
        bow = width*.38*sin(t*tau/2)
        x = root[0]+t*dx+lateral_x*bow
        z = root[2]+t*dz+lateral_z*bow
        y = root[1]+t*(tip[1]-root[1])+.043*sin(t*tau/2)
        loops.append([(x+extent*cos(i*tau/segments)*lateral_x,
                       y+(.006+extent*.14)*sin(i*tau/segments),
                       z+extent*cos(i*tau/segments)*lateral_z) for i in range(segments)])
    start = len(shape.vertices)
    shape.loft(loops, color)
    base = rgb(color)
    for row in range(rows+1):
        t = row/rows
        for i in range(segments):
            side = abs(cos(i*tau/segments))
            edge = .08*side
            rachis = (.17 if pale else .10)*(1-side)**7
            bars = (.13 if pale else .07)*cos(row*1.7-side*2.5)
            light = 1+rachis+bars-edge-.19*t
            shape.colors[start+row*segments+i] = tuple(c*light for c in base[:3])+(1,)


def eagle_body(shape):
    body_profile(shape,[(-.96,.059,1.44,.065),(-.83,.16,1.47,.162),
                        (-.66,.204,1.43,.213),(-.49,.214,1.27,.244),
                        (-.30,.292,1.14,.313),(-.08,.358,1.07,.335),
                        (.19,.343,1.04,.295),(.45,.241,1,.204),(.72,.094,.98,.072)],
                 [(-.96,'95683f'),(-.67,'bd934f'),(-.44,'8e663d'),
                  (-.20,'624631'),(.26,'543a2e'),(.72,'3f2f27')])
    body_profile(shape,[(-1.16,.012,1.305,.023),(-1.135,.043,1.349,.065),
                        (-1.086,.077,1.408,.081),(-1.00,.104,1.433,.096),
                        (-.894,.106,1.43,.077),(-.85,.071,1.427,.051)],
                 [(-1.16,'423830'),(-1.08,'987046'),(-1.02,'d39e51'),(-.85,'dfad59')],32)
    for side in (-1,1):
        shape.oval(side*.176,1.504,-.777,.041,.044,.058,'463025',14,8)
        shape.oval(side*.207,1.508,-.786,.021,.030,.035,'d7a34f',14,8)
        shape.oval(side*.221,1.509,-.800,.014,.018,.017,'262222',12,7)
        shape.oval(side*.232,1.519,-.806,.006,.007,.006,'fff1d2',8,4)
        shape.branch([((side*.143,1.536,-.848),.013),((side*.179,1.547,-.78),.024),
                      ((side*.182,1.534,-.717),.009)],'8a6340',9)
        shape.oval(side*.093,1.446,-.962,.012,.012,.026,'765035',10,5)
        for i in range(5):
            feather(shape,(side*(.10+.015*i),1.34+.053*i,-.60+.022*i),
                    (side*(.155+.019*i),1.23+.054*i,-.38+.018*i),.051,
                    ['997043','a77c46','ba8f50'][i%3])
    for i in range(10):
        t=(i-4.5)/4.5
        feather(shape,(t*.114,1.017,.35),(t*.35,.925,1.12-.15*abs(t)),
                .073,['50392e','594032','654834'][i%3],True)


def eagle_feet(shape):
    """Both legs share a hip pivot so the bird can tuck them under its tail in flight."""
    for side in (-1,1):
        x=side*.181
        shape.oval(x,-.125,.008,.104,.252,.13,'594031',16,8)
        shape.branch([((x,-.28,.014),.048),((x,-.42,-.017),.042),((x,-.514,-.077),.036)],
                     'be8d47',12)
        for toe in range(3):
            tx=x+(toe-1)*.047
            shape.branch([((x,-.503,-.07),.026),((tx,-.552,-.175),.023),
                          ((tx,-.562,-.24),.015)],'cb9d51',8)
            shape.branch([((tx,-.56,-.23),.015),((tx,-.57,-.278),.013),
                          ((tx,-.606,-.294),.003)],'3b332b',8)


def eagle_wing(shape, side):
    sections=[(0,.015,-.32,.42,.15),(.4,.048,-.40,.45,.12),
              (.83,.065,-.39,.39,.085),(1.21,.075,-.32,.31,.061),
              (1.56,.06,-.25,.23,.042),(1.87,.048,-.13,.15,.026)]
    loops=[]
    for x,y,front,chord,depth in sections:
        loops.append([(side*x,y+depth*sin(i*tau/20),
                       front+chord*(1-cos(i*tau/20))/2) for i in range(20)])
    shape.loft(loops if side>0 else list(reversed(loops)),'775338')
    for i in range(12):
        u=i/11
        feather(shape,(side*(.1+1.22*u),.033,-.22+.02*u),
                (side*(.28+1.42*u),.007,.56-.12*u),.083,
                ['563e31','5f4332','674935'][i%3],True)
    for i in range(8):
        u=i/7
        feather(shape,(side*(1.51-.29*u),.055,-.24+.35*u),
                (side*(2.25-.49*u),-.024-.025*u,-.42+1.02*u),.087,
                ['3e312a','49362c','523b2d'][i%3],True)
    for row in range(3):
        for i in range(11-row):
            x=.13+i*.142+row*.041
            front=-.31+.08*(x-.66)**2+row*.103
            y=.142-.043*x-row*.021
            feather(shape,(side*x,y,front),
                    (side*(x+.14),y-.023,front+.23),.065,
                    ['805b3b','8f6641','926c48'][(i+row)%3])
