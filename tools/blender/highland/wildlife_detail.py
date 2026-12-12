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


def eagle_wing(shape, side):
    shape.oval(side*.53,.041,-.094,.68,.111,.365,'75533c',18,8)
    shape.oval(side*1.12,.042,-.142,.57,.079,.265,'765439',17,7)
    # Secondaries graduate into long, separated primary fingers at the tip.
    for i in range(11):
        u=i/10
        feather(shape,(side*(.19+1.11*u),.006,-.13-.09*u),
                (side*(.36+1.32*u),-.043,.56-.15*u),.083,['5b3e2c','624532','725035'][i%3],True)
    for i in range(8):
        u=i/7
        feather(shape,(side*(1.06+.34*u),.018,-.21+.23*u),
                (side*(2.22-.31*u),-.052-.039*u,-.42+.91*u),.084,
                ['463429','533b2a','594130'][i%3],True)
    for row in range(3):
        for i in range(9-row):
            x=.17+i*.15+row*.057
            feather(shape,(side*x,.092+.037*sin(x*2.3)-row*.017,-.25+row*.098),
                    (side*(x+.192),.088-row*.01,.029+row*.135),.061,
                    ['8c6642','775638','97714d'][(i+row)%3])


def cheek_fur(shape, side, width, color, bear):
    for row in range(3):
        for i in range(6):
            z=-.87+i*.069
            y=1.37+.052*row-.041*i
            x=side*(width*(.61+.044*i)+.017*row)
            length=.11+.023*i+(.04 if bear else 0)
            feather(shape,(x,y,z),(x+side*.026,y-.085,z+length),.04,color)
