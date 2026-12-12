"""Streamlined reef mounts in game metres. Tail pivots face aft along +Z."""
import sys
from pathlib import Path
import bmesh

sys.path.insert(0,str(Path(__file__).resolve().parent))
from mesh import Shape, empty, export, rgb
from wildlife_detail import body_profile, profile_sections


def fin(shape, outline, thickness, color, axis=0):
    center=[sum(p[i] for p in outline)/len(outline) for i in range(3)]
    loops=[]
    for offset,scale in [(-thickness,.55),(-thickness*.55,.87),(0,1),(thickness*.55,.87),(thickness,.55)]:
        loops.append([tuple(center[i]+(p[i]-center[i])*scale+(offset if i==axis else 0)
                            for i in range(3)) for p in outline])
    shape.loft(loops,color)


def model(kind):
    shark=kind=='Shark'
    root=empty(kind)
    skin='526b78' if shark else '567f90'
    shadow='344b57' if shark else '355969'
    pale='e7dcc3' if shark else 'bfcdd0'
    volume=Shape(detail=1.15)
    if shark:
        stations=[(-2.18,.025,-.02,.026),(-2.06,.22,.021,.094),(-1.79,.413,.02,.22),
                  (-1.39,.54,.035,.37),(-.77,.60,.035,.47),(-.08,.551,.025,.43),
                  (.67,.434,.005,.32),(1.32,.272,-.014,.208),(1.82,.141,-.028,.121)]
    else:
        stations=[(-1.94,.091,-.114,.057),(-1.83,.151,-.108,.069),(-1.52,.176,-.069,.10),
                  (-1.37,.294,.043,.22),(-1.19,.414,.105,.35),(-.83,.476,.10,.429),
                  (-.31,.503,.054,.439),(.29,.436,.014,.359),(.85,.325,-.014,.26),
                  (1.27,.221,-.017,.169),(1.62,.113,-.015,.087)]
    body_profile(volume,stations,[(stations[0][0],skin),(stations[-1][0],shadow)],52)
    belly=rgb(pale)
    for j,(_,_,y,h) in enumerate(profile_sections(stations)):
        for i in range(52):
            idx=j*52+i
            relative=(volume.vertices[idx][2]-y)/h
            blend=min(1,max(0,(.02-relative)*3.2))
            volume.colors[idx]=tuple(c+(p-c)*blend for c,p in zip(volume.colors[idx][:3],belly[:3]))+(1,)

    dorsal=[(0,.39,-.72),(0,.64,-.49),(0,1.29 if shark else .96,-.08),
            (0,1.32 if shark else 1.00,.14),(0,.88 if shark else .66,.21),
            (0,.61,.35),(0,.39,.64)]
    fin(volume,dorsal,.08,shadow)
    for side in (-1,1):
        fin(volume,[(side*.33,-.145,-.67),(side*.62,-.19,-.47),
                    (side*1.31,-.36,.34),(side*1.27,-.37,.53),
                    (side*.8,-.26,.40),(side*.33,-.15,.14)],.056,skin,1)
        eye_x=.409 if shark else .325
        eye_z=-1.62 if shark else -1.34
        eye_y=.102 if shark else .041
        volume.oval(side*eye_x,eye_y,eye_z,.047,.053,.066,'192b32',15,7)
        volume.oval(side*(eye_x+.031),eye_y+.018,eye_z-.024,.017,.014,.019,'b4ced0',10,4)
        if shark:
            for i in range(5):
                z=-1.20+i*.082;x=side*(.546+i*.010)
                volume.tube((x,.103,z),(x+side*.014,-.111,z-.046),.014,.008,'344b51',8)
            volume.tube((side*.198,-.094,-1.99),(side*.377,-.164,-1.77),.014,.012,'425454',9)
        else:
            volume.tube((side*.147,-.123,-1.82),(side*.198,-.132,-1.49),.009,.013,'425866',9)
            volume.tube((side*.198,-.132,-1.49),(side*.287,-.070,-1.34),.013,.009,'425866',9)
    if not shark:
        volume.oval(0,.521,-.85,.102,.016,.091,'3b5765',16,5)
    volume.make(kind+'Body',root)

    tail=Shape()
    root_z=stations[-1][0]-.09
    body_profile(tail,[(-.12,.134,.002,.119),(.06,.123,.003,.103),(.29,.093,.003,.077),
                       (.48,.082,.002,.065)], [(-.12,skin),(.48,shadow)],32)
    if shark:
        fin(tail,[(0,.04,.26),(0,.36,.46),(0,1.05,.96),(0,1.03,1.12),
                  (0,.55,.94),(0,.07,.67),(0,-.50,.92),(0,-.71,1.13),
                  (0,-.57,.73),(0,-.29,.39)],.064,shadow)
    else:
        for side in (-1,1):
            fin(tail,[(0,.04,.26),(side*.42,.05,.32),(side*1.02,.08,.68),
                      (side*1.10,.08,.89),(side*.67,.067,.88),
                      (side*.20,.045,.69),(0,.035,.72)],.043,shadow,1)
    part=tail.make(kind+'Tail',root)
    part.location=(0,-root_z,0)
    for child in root.children:
        mesh=bmesh.new()
        mesh.from_mesh(child.data)
        bmesh.ops.recalc_face_normals(mesh,faces=list(mesh.faces))
        mesh.to_mesh(child.data)
        mesh.free()
    return root


if __name__=='__main__':
    export('marine-rides',[model('Dolphin'),model('Shark')])
