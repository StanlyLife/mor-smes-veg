"""Rebuild models/sectional.glb with Blender 5.3 in background mode.

Use: blender -b --factory-startup --python-exit-code 1 --python blender/build_sectional.py
The three modules share a back-left origin. The web editor scales them independently
at the two 0.95 m joints, so changing the return length leaves the main sofa alone.
"""
from collections import defaultdict
from pathlib import Path
from math import sin, cos, pi, exp, sqrt
import bmesh
import bpy
from mathutils import Vector, Euler
from mathutils.bvhtree import BVHTree

OUT = Path(__file__).resolve().parent.parent / 'models' / 'sectional.glb'
SLOTS = {
    'c1': (.11, .15, .22),  # upholstery
    'c2': (.12, .06, .03),  # legs
    'c3': (.59, .32, .07),  # loose cushions
    'throw': (.81, .71, .60),
}
# Each material in a module is a single mesh. Model in metres, positive Y
# towards the viewer, then reflect across Y for Blender and glTF export.
parts = defaultdict(lambda: ([], [], []))


def patch(module, slot, nx, ny, point, reverse=False):
    verts, faces, values = parts[module, slot]
    for j in range(ny + 1):
        for i in range(nx + 1):
            x, y, z, shade = point(i / nx, j / ny)
            verts.append((x, -y, z))
            values.append(shade)
            if i and j:
                k = len(verts)-1
                face = (k-nx-2, k-nx-1, k, k-1)
                faces.append(face if reverse else face[::-1])


def padded(module, centre, size, radius=.026, pitch=0, turn=0, kind='rail', seed=0):
    """Rounded fabric shell. Roll the boxing at the seam, tuft the face, crown the seat."""
    a,b,c = [v / 2 for v in size]
    transform = Euler((pitch, 0, turn)).to_matrix()
    is_back = kind == 'back'
    is_seat = kind == 'seat'
    radius = min(a*.81, b*.81, c*.81, radius)
    # Sampling near each rolled edge keeps broad faces cheap.
    def coords(half, interior):
        edge = 1 - radius/half
        return ([-1, -(1+edge)*.5] + [edge*(2*i/interior-1) for i in range(interior+1)]
                + [(1+edge)*.5, 1])
    xs = coords(a, 8 if is_back else 4)
    ys = coords(b, 4 if is_seat else 1)
    zs = coords(c, 6 if is_back else 1)

    def surface(u,v,t):
        p = Vector((a*u,b*v,c*t))
        clamped = Vector([max(-half+radius, min(half-radius, q)) for half,q in zip((a,b,c),p)])
        p = clamped + (p-clamped).normalized()*radius
        shade = 1
        if is_seat:
            crown = (1-u*u)*(1-v*v)
            p.z += .021*crown*t + .002*sin(8*v+seed)*sin(5*u)*t
            p.x += .003*u*(1-t*t)
            p.y += .003*v*(1-t*t)
        if is_back:
            puff = (1-u*u)*(1-t*t)
            tuft = exp(-((abs(u)-.43)**2*42 + t*t*14))
            p.y += .024*puff*v + .005*sin(13*u+t+seed)*v*t*t - .022*tuft*max(v,0)
            p.z += .011*t*(1-u*u) + .003*sin(6*u+seed)*t
            p.x += .004*u*(1-v*v)*(1-t*t)
            shade -= max(0, v)*tuft*.38
        q = transform @ p + Vector(centre)
        return (*q, shade)

    axes = (xs,ys,zs)
    for axis in range(3):
        along, across = (axis+1)%3, (axis+2)%3
        nx, ny = len(axes[along])-1, len(axes[across])-1
        for side in (-1,1):
            def face(s,t):
                sample = [side]*3
                sample[along] = axes[along][round(s*nx)]
                sample[across] = axes[across][round(t*ny)]
                return surface(*sample)
            patch(module,'c1',nx,ny,face,side<0)

    if is_seat:
        # Continuous round welt follows the rolled upper perimeter.
        def cord(s,t):
            s %= 1
            arc = int(s*4)
            # Start each quadrant at its outgoing tangent. The last segment
            # of the quadrant spans the straight portion to the next corner.
            angle = (arc + min(1,(s*4-arc)*5/4))*pi/2
            corner = [(1,1),(-1,1),(-1,-1),(1,-1)][arc]
            u = (corner[0]*(a-radius)+radius*cos(angle))/a
            v = (corner[1]*(b-radius)+radius*sin(angle))/b
            x,y,z,_ = surface(u,v,(c-radius)/c)
            return (x+.0028*cos(2*pi*t)*cos(angle+turn),
                    y+.0028*cos(2*pi*t)*sin(angle+turn),z+.003*sin(2*pi*t),.79)
        patch(module,'c1',20,5,cord)


def pillow(module, centre, width, height, depth, tilt, yaw, roll, seed, slot='c3'):
    rot = Euler((tilt, roll, yaw)).to_matrix()
    def side(u,v):
        # Close two gently gathered surfaces at a narrow sewn knife edge.
        x,t = sin(pi*(u-.5)),sin(pi*(v-.5))
        puff = max(0,(1-x*x)*(1-t*t))**.45
        fold = cos(18*x-4*t+seed)*t**4 + sin(15*t+3*x+seed)*x**4
        rise = .5*depth * puff * (1+.23*fold)
        sag = .03*max(t,0)**4*exp(-7*(x-.12*sin(seed))**2)
        pos = Vector((width*.5*x*(.94+.06*t*t), sign*rise+.006*sin(7*t+4*x+seed),
                      height*.5*t*(.95+.05*x*x)-sag+.006*sin(9*x+seed)*t**3))
        return (*(rot @ pos + Vector(centre)),.81+.19*puff+.075*fold)
    for sign in (1,-1):
        patch(module,slot,16,14,side,sign>0)


def foot(module,x,y,dx,dy):
    def edge(u,v):
        z = .129*v
        radius = .015+.009*v
        return (x+dx*(1-v)+radius*cos(2*pi*u),
                y+dy*(1-v)+radius*sin(2*pi*u), z, .75+.25*v)
    patch(module,'c2',12,1,edge)


def blanket():
    # Two narrow woven contrast bands and staggered fringe folds follow a
    # curved centreline. The loose fabric hangs over the *front*, not the wall.
    path = [(.350,.433),(.370,.435),(.450,.438),(.54,.437),(.66,.435),
            (.77,.430),(.84,.427),(.90,.422),(.926,.419),(.945,.408),
            (.953,.387),(.957,.368),(.962,.305),(.963,.243),(.969,.188),
            (.969,.178),(.970,.164),(.972,.150),(.974,.14),(.974,.13),
            (.973,.122),(.972,.115)]
    def folds(u,t,offset=0):
        j = round(t*(len(path)-1))
        d,z = path[j]
        # Roll from horizontal to vertical at the seat edge.
        theta = min(pi/2, max(0,(j-7)*pi/10))
        f = .5+.24*sin(25*u+5*t)+.14*cos(43*u-5*t+2)+.10*sin(69*u+2*t)
        wave = .034*f+.006*sin(9*u+5*t)+offset
        d += sin(theta)*wave
        z += cos(theta)*wave + .068*(u-.5)*sin(theta) + .005*sin(16*u+4*t)
        x = 2.387+.466*(u-.5)+.057*sin(3*t+2*u)+.038*u*t
        tone = .7+.30*f
        if j in (15,18): tone *= .44
        if j==20 or u in (0,1): tone *= .75
        return x,d,z,tone
    patch('Long','throw',32,len(path)-1,lambda u,t: folds(u,t,.005))
    patch('Long','throw',32,len(path)-1,folds,True)
    for side in (0,1):
        patch('Long','throw',len(path)-1,1,lambda t,r: folds(side,t,.005*r),side==0)
        patch('Long','throw',32,1,lambda u,r: folds(u,side,.005*r),side==1)
    # Tufts along the free hem.
    for i in range(32):
        def tassel(u,t):
            x,d,z,_ = folds((i+.5)/32,1)
            r = .0048*(1-.5*t)
            return (x+.009*sin(i)*t+r*cos(2*pi*u), d+.01*cos(i)*t+r*sin(2*pi*u),
                    z-t*(.044+.008*sin(i*4)),.92)
        patch('Long','throw',4,1,tassel,True)


def build():
    # Three separate fitted bases and tapered walnut feet.
    padded('Corner',(.475,.475,.199),(.95,.95,.158))
    padded('Long',(1.9,.475,.199),(1.9,.95,.158))
    padded('Return',(.475,1.525,.199),(.95,1.15,.158))
    for module,x,y,s,t in [
        ('Corner',.085,.085,-1,-1),('Corner',.855,.855,1,1),
        ('Long',1.05,.09,-1,-1),('Long',1.05,.85,-1,1),
        ('Long',2.76,.085,1,-1),('Long',2.76,.865,1,1),
        ('Return',.085,1.06,-1,-1),('Return',.86,1.06,1,-1),
        ('Return',.085,2.015,-1,1),('Return',.86,2.015,1,1)]:
        foot(module,x,y,s*.017,t*.017)
    # Slimmer upholstered rear rails sit just beneath the back cushions.
    padded('Corner',(.475,.065,.496),(.95,.13,.444),.041)
    padded('Corner',(.065,.54,.496),(.13,.82,.444),.041)
    padded('Long',(1.9,.065,.496),(1.90,.13,.444),.041)
    padded('Return',(.065,1.525,.496),(.13,1.15,.444),.041)
    padded('Long',(2.766,.54,.452),(.168,.82,.358),.054)
    padded('Return',(.54,2.016,.452),(.82,.168,.358),.054)
    padded('Corner',(.542,.542,.347),(.806,.806,.153),.035,kind='seat')
    padded('Corner',(.636,.228,.598),(.624,.195,.342),.066,-.158,kind='back')
    padded('Corner',(.228,.542,.598),(.814,.195,.342),.066,-.158,-pi/2,'back',1)
    for module, n, run in [('Long',3,1.732),('Return',2,.982)]:
        for i in range(n):
            w = run/n
            centre = .95+(i+.5)*w
            turn = 0 if module == 'Long' else -pi/2
            seed = 2+i+(n*2)
            def pos(y,z):
                return (centre,y,z) if module == 'Long' else (y,centre,z)
            padded(module,pos(.542,.347),(w-.005,.806,.153),.035,0,turn,'seat',seed)
            padded(module,pos(.226,.598),(w-.002,.195,.337+.006*cos(seed)),.062,
                   -.155+.02*sin(seed),turn,'back',seed)
    # Loose contrasting scatter cushions at different angles.
    pillow('Long',(2.30,.45,.59),.44,.434,.18,-.34,-.23,.08,1)
    pillow('Corner',(.521,.492,.588),.454,.416,.193,-.36,-.74,-.07,3)
    pillow('Long',(1.22,.421,.563),.45,.331,.16,-.33,.185,.095,6)
    pillow('Return',(.45,1.57,.555),.46,.344,.177,-.36,-1.37,.056,2)
    blanket()


def bake_and_export():
    """Bake contact between neighbouring pieces using cosine-weighted BVH rays."""
    materials = {}
    for slot,colour in SLOTS.items():
        m = bpy.data.materials.new('slot_'+slot)
        shader = m.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value = (*colour, 1)
        shader.inputs['Roughness'].default_value = .83
        m.use_backface_culling = True
        materials[slot] = m
    verts,faces = [],[]
    scale = .78/max(z for points,_,_ in parts.values() for x,y,z in points)
    for points,polys,_ in parts.values():
        points[:] = [(x,y,z*scale) for x,y,z in points]
        faces.extend(tuple(len(verts)+j for j in poly) for poly in polys)
        verts.extend(points)
    bvh = BVHTree.FromPolygons(verts,faces)
    sample_count = 48
    rays = []
    for i in range(sample_count):
        f = (i+.5)/sample_count
        a = 2.39996323*i
        rays.append(Vector((sqrt(f)*cos(a),sqrt(f)*sin(a),sqrt(1-f))))
    for (module,slot),(points,polys,tones) in parts.items():
        mesh = bpy.data.meshes.new(module+'_'+slot)
        mesh.from_pydata(points,[],polys)
        # The independent parametric faces share positions. Weld before
        # calculating normals to remove any faceting across curved edges.
        bm = bmesh.new()
        bm.from_mesh(mesh)
        shade = bm.verts.layers.float.new('shade')
        for v,value in zip(bm.verts,tones):
            v[shade] = value
        bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00001)
        bm.to_mesh(mesh)
        bm.free()
        mesh.update()
        mesh.materials.append(materials[slot])
        obj = bpy.data.objects.new(mesh.name,mesh)
        bpy.context.collection.objects.link(obj)
        uv = mesh.uv_layers.new(name='UVMap').data
        colour = mesh.color_attributes.new(name='Col', type='BYTE_COLOR', domain='POINT')
        mesh.color_attributes.active_color = colour
        for poly in mesh.polygons:
            poly.use_smooth = True
            axis = max(range(3),key=lambda i: abs(poly.normal[i]))
            for li in poly.loop_indices:
                p = mesh.vertices[mesh.loops[li].vertex_index].co
                uv[li].uv = ((p.y,p.z),(p.x,p.z),(p.x,p.y))[axis]
        for v in mesh.vertices:
            rotation = v.normal.to_track_quat('Z','Y')
            origin = v.co + .0017*v.normal
            total = 0
            for ray in rays:
                d = bvh.ray_cast(origin, rotation @ ray, .19)[3]
                if d is not None:
                    total += (1-d/.19)**2
            ao = 1-.71*total/sample_count
            shade = mesh.attributes['shade'].data[v.index].value * ao
            if v.co.z < .25:
                shade *= .70+1.2*v.co.z
            colour.data[v.index].color = (*([min(1,shade)]*3),1)
        mesh.attributes.remove(mesh.attributes['shade'])
    bpy.ops.export_scene.gltf(
        filepath=str(OUT), export_format='GLB', export_yup=True,
        export_vertex_color='ACTIVE', export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6, export_draco_position_quantization=14)
    print(OUT, OUT.stat().st_size, 'bytes')


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build()
    bake_and_export()
