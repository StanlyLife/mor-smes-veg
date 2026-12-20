"""Rebuild bed_hotel.glb and curtain_hotel.glb with Blender 5.3.

Run after the original build_hero_assets.py when regenerating every model:
blender -b --factory-startup --python-exit-code 1 -P apartment-3d/blender/build_textiles.py

Metres, Z up. Headboard and glazing are on the +Y side. Every material slot
is a single draw, with UVs measured on the unfurled cloth and baked contact
occlusion in COLOR_0. Material colour and weave stay editable in Three.js.
"""
from collections import defaultdict
from math import cos, exp, pi, sin, sqrt
from pathlib import Path

import bpy
from mathutils import Euler, Vector
from mathutils.bvhtree import BVHTree

OUT = Path(__file__).resolve().parent.parent / 'models'
SLOTS = {
    'c1': (.83, .79, .72), 'c2': (.35, .31, .28), 'c3': (.61, .55, .47),
    'c1_dark': (.42, .32, .26), 'linen_white': (.95, .93, .89),
    'throw': (.21, .235, .145), 'dark': (.08, .05, .04),
    'voile': (.94, .93, .91), 'brass': (.64, .42, .23),
}
parts = defaultdict(lambda: ([], [], [], []))


def patch(slot, us, vs, point, reverse=False, wrap=False, caps=False):
    verts, faces, uvs, shading = parts[slot]
    offset = len(verts)
    cols = len(us)
    for j, v in enumerate(vs):
        for i, u in enumerate(us):
            pos, uv, light = point(u, v)
            verts.append(tuple(pos))
            uvs.append(uv)
            shading.append(light)
            if j and (i or wrap):
                b = offset + j * cols + i
                a = offset + j * cols + (i - 1) % cols
                face = (a - cols, b - cols, b, a)
                faces.append(face[::-1] if reverse else face)
    if caps:
        faces.append(tuple(reversed(range(offset, offset + cols))))
        faces.append(tuple(range(len(verts) - cols, len(verts))))


def span(n, a=0, b=1):
    return [a + (b - a) * i / n for i in range(n + 1)]


def bell(x, scale):
    return exp(-(x / scale) ** 2)


def cushion(slot, center, w, d, thickness, radius, upright=False):
    """Soft box with a rounded contour and a recessed seam inside the edge."""
    profile = [(-.84, -.50, .85), (-.23, -.46, .88), (-.03, -.32, .92),
               (0, -.18, .97), (0, .18, .96), (-.07, .35, .97),
               (-.27, .46, 1), (-.75, .5, 1)]
    if upright:
        profile += [(-.96, .502, .96), (-1, .472, .6), (-1.08, .502, .97),
                    (-1.45, .543, 1)]
    def contour(i, ring):
        off, z, light = ring
        a = (i // 5 + i % 5 / 4) * pi / 2
        r = radius + off * min(radius * .66, thickness * .48)
        x = (1 if i // 5 in (0, 3) else -1) * (w/2 - radius) + r*cos(a)
        y = (1 if i < 10 else -1) * (d/2 - radius) + r*sin(a)
        t = thickness * z
        pos = (x, -t, y) if upright else (x, y, t)
        return Vector(center) + Vector(pos), (x, y), light
    patch(slot, range(20), profile, contour, wrap=True, caps=True)


def spindle(slot, center, shape, n=10, horizontal=False):
    def vertex(a, pair):
        r, h = pair
        x, y = r*cos(a), r*sin(a)
        v = (h, x, y) if horizontal else (x, y, h)
        return Vector(center) + Vector(v), (r*a, h), 1
    patch(slot, span(n, 0, 2*pi)[:-1], shape, vertex, wrap=True, caps=True)


def pillow(slot, center, w, h, thick, angles, phase, accent=False):
    """Two bowed faces terminate at a narrow flat seam, with compressed corners."""
    rot = Euler(angles).to_matrix()
    # Bias samples toward the pinched rim.
    def axis(n):
        return [-cos(pi*i/n) for i in range(n+1)]
    us, vs = axis(18 if accent else 23), axis(15)
    def surface(u, v, face):
        pu, pv = 1-u*u, 1-v*v
        puff = max(0, (1-u**4) * (1-v**4)) ** .43
        ear = .012 * (1-pu*pv) * sin(5*u+phase+3*v)
        pinch = .018*bell(u-.15, .28) * max(0, v)**2 if accent else 0
        x = .5*w*u*(1 - .047*pv - .026*(u*v)**12) + .5*ear
        z = .5*h*v*(1 - .044*pu - .033*(u*v)**12) + ear - pinch
        # Creases fan out from the seams, much shallower in the filled centre.
        ripple = .016*sin(v*19 + u*7 + phase) * u**6
        ripple += .011*cos(u*26 - v*8 + phase) * v**6
        # Short darts where the gathered pillowcase pulls into its welt.
        for i, seam in enumerate((-.79,-.45,.24,.63)):
            dart = u - seam - .29*sin(phase+2*i)*(1-abs(v))
            ripple -= (.026 if accent else .018)*bell(dart,.07)*abs(v)**3
            ripple += .009*bell(dart-.09,.075)*abs(v)**3
        ripple += .004*sin(u*7 + phase + v*6)
        y = face * (.003 + puff*(thick*.5 + ripple)) + ear
        pos = rot @ Vector((x, y, z)) + Vector(center)
        return pos, (u*w*.5, v*h*.5), .84 + .16*puff
    # Front normals face -Y. Side strips round off the sewn edge.
    for f in (-1, 1):
        patch(slot, us, vs, lambda u,v: surface(u,v,f), reverse=f>0)
    for end in (-1, 1):
        patch(slot, us, [-1, 1], lambda u,f: surface(u,end,f), reverse=end<0)
        patch(slot, vs, [-1, 1], lambda v,f: surface(end,v,f), reverse=end>0)


def drape(u, v, layer):
    """Fold a shared sheet coordinate system around the three mattress edges.

    Bend over a quarter-circle, then fall with the grain. At the corners the
    excess fabric hangs lower in a soft diagonal cascade. The runner inherits
    these bends so that the layers stay in contact at the mattress shoulder.
    """
    runner = layer in ('runner', 'binding')
    cuff = layer == 'cuff'
    x = abs(u)
    sign = 1 if u > 0 else -1
    if runner:
        v += .024*sin(u*2.8 + 1) + .013*sin(u*7 - 3*v)
    else:
        v += .012*sin(u*4 + v*2) + .006*sin(u*9-v*4)
    sx = max(0, x - .807)
    sy = max(0, -.881 - v)
    s = sqrt(sx*sx + sy*sy)
    a = min(s/.144, pi/2)
    drop = max(0, s - .144*pi/2)
    # Each ripple is grounded in the sheet, away from the flat mattress.
    folds = .008*sin(v*21+u*8) + .005*sin(12*u-18*v)
    folds += .004*cos(29*u-11*v)*sin(u*7+v*4)
    folds -= .019*bell(v-.14-.12*u, .075)*bell(u+.44,.45)
    folds += .016*bell(v+.27+.17*u, .09)*bell(u-.31,.55)
    folds += .012*bell(v+.03-.23*u, .06)*bell(u+.55,.35)
    folds += .006*sin(32*u+v*23) * bell(v-.39,.15)
    # Creases under tension sweep inward from the tucked sides.
    for x0, y0, slope, amplitude in ((-.57,.081,.46,.026),(-.31,-.19,.67,.021),
                                    (.58,-.042,-.35,.033),(.77,.16,.46,.014),
                                    (.19,-.308,-.53,.019),(-.58,-.94,.35,.018)):
        crease = v - y0 - (u-x0)*slope + .21*(u-x0)**2
        folds += amplitude*bell(u-x0,.27)*(bell(crease,.041) - .68*bell(crease+.044,.04))
    if cuff:
        folds += .037 + .009*cos((v-.33)*20) + .006*sin(19*u-12*v)
    if runner:
        # Relaxed parallel folds in the heavier throw with asymmetrical ends.
        folds += .022 + .007*cos(15*u+v*4)
        folds += .005*sin(57*v+2*u) + .005*cos(31*v-2*u)
        for i, y in enumerate([-.764, -.653, -.526, -.423]):
            ridge = v-y + .024*sin(4*u + i) + .022*u
            folds += (.036 + .018*sin(u*4+i))*bell(ridge,.032)
    if layer == 'binding':
        folds += .0016
    skirt = drop * (.11 + .068*sin((v if sx else u)*22) + .026*cos(38*(u+v)))
    radius = .144 + folds
    if s > 0:
        bend = (radius*sin(a)+skirt)/s
        x += sx*(bend-1)
        v -= sy*(bend-1)
    z = .451 + radius*cos(a) - drop
    z += .014*sin(14*u+10*v)*sin(a)**2
    return Vector((sign*x, v, z))


def cover(layer, slot, us, vs, depth):
    """Thin rolled hems follow the same varying normals as the cloth face."""
    def point(u,v):
        return drape(u,v,layer), (u,v), 1
    patch(slot, us, vs, point)
    ring = [(u,vs[0]) for u in us[:-1]] + [(us[-1],v) for v in vs[:-1]]
    ring += [(u,vs[-1]) for u in us[:0:-1]] + [(us[0],v) for v in vs[:0:-1]]
    def hem(uv, k):
        u,v = uv
        pos = drape(u,v,layer)
        du = (drape(u+.001,v,layer)-drape(u-.001,v,layer)).normalized()
        dv = (drape(u,v+.001,layer)-drape(u,v-.001,layer)).normalized()
        outward = Vector((0,0,0))
        if u == us[0]: outward -= du
        if u == us[-1]: outward += du
        if v == vs[0]: outward -= dv
        if v == vs[-1]: outward += dv
        normal = du.cross(dv).normalized()
        # A rolled rim, returning underneath to the next layer.
        pos += depth * (outward.normalized() * sin(pi*k)*.42 - normal*k)
        return pos, (u,v+depth*k), 1-.33*k
    patch(slot, ring, [0, .38, .87, 1.02], hem, reverse=True, wrap=True)


def bed():
    for side in (-1, 1):
        for end in (-1, 1):
            spindle('dark', (.77*side, .83*end, 0), [(.02,0), (.025,.09)])
    cushion('c2', (0,-.033,.194), 1.796, 1.925, .243, .056)
    cushion('c3', (0,.973,.6), 1.976, 1.10, .104, .097, upright=True)
    cushion('linen_white', (0,-.033,.416), 1.795, 1.91, .216, .068)
    cover('duvet','c1',span(58,-1.22,1.22),span(45,-1.302,.46),.052)
    cover('cuff','c1',span(46,-1.12,1.12),span(8,.213,.475),.042)
    # Oatmeal trim and two narrow selvedges on the moss throw.
    runner_x = span(48,-1.239,1.223)
    runner_y = [-.861,-.841] + span(20,-.825,-.398) + [-.382,-.362]
    cover('runner','throw',runner_x,runner_y,.022)
    for stripe in (runner_y[1:3],runner_y[-3:-1]):
        patch('c1_dark', runner_x, stripe,
              lambda u,v: (drape(u,v,'binding'),(u,v),1))
    for s in (-1,1):
        pillow('linen_white', (.393*s,.681,.73), .801,.47,.24,
               (-.67, .021*s,-.035*s), 1.3*s)
    pillow('throw', (-.198,.458,.769), .403,.368,.18, (-.34,-.05,-.097),2,True)
    pillow('c1_dark', (.184,.40,.772), .417,.385,.169, (-.24,.12,.145),7,True)
    # heroClone scales the bounds without translating the origin. Center the
    # footprint after the soft goods extend past the base on three sides.
    points = [v for verts, *_ in parts.values() for v in verts]
    cx, cy = [(min(axis)+max(axis))*.5 for axis in list(zip(*points))[:2]]
    for verts, *_ in parts.values():
        verts[:] = [(x-cx, y-cy, z) for x, y, z in verts]


def curtain():
    """Pinched headers, weighted hems, brass finials and a lighter inner sheer."""
    # Drape towards the room from the editor anchor. At the stock 0.12 m
    # depth the back of the voile sits 0.043 m forward, past the radiator.
    spindle('brass', (0,-.097,2.316), [(.010,-.85),(.010,.85)], 12, True)
    for side in (-1,1):
        profile = [(.010,.835),(.021,.844),(.021,.852),(.015,.865),(.009,.867)]
        spindle('brass', (0,-.097,2.316), [
                (r,side*h) for r,h in (profile if side>0 else profile[::-1])], 10, True)
        for index in range(5):
            def ring(a,b):
                x = side*(.805 - .359*(index+.5)/5) + .004*cos(a)
                r = .022 + .004*sin(a)
                return (x, -.097 + r*cos(b), 2.316 + r*sin(b)),(a,b),1
            patch('brass',span(4,0,2*pi)[:-1],span(8,0,2*pi),ring,wrap=True)
        def pleat(u,h):
            t = 1-h
            # A soft fan towards the foot and a small puddle at the hem.
            width = .359 + .047*t*t
            x = side*(.805 - width*(u if side<0 else 1-u) + .006*t*sin(8*u+side))
            theta = u*9.5*pi + .36*side + t*(.38*sin(u*7+side)+.14*sin(t*6+u))
            depth = .037 + .006*t - .019*bell(h-1,.043)
            front = .106 + depth*cos(theta) + .005*sin(2*theta - 2*t)
            front += t**4 * (.007*sin(13*u+side) + .004*cos(18*t+u*7))
            z = .016 + h*2.284 + .007*cos(theta+.18)*t**6
            z -= .005*bell(h-1,.066)*cos(u*10*pi)
            light = .91 + .09*cos(theta) - .10*bell(h-.029,.006)
            return (x,-front,z), (u*.72,h*2.30), light
        us = span(38)
        hs = [0,.021,.029,.036,.108,.24,.5,.76,.925,.964,.985,1]
        patch('c1', us, hs, pleat)
        # Backing and top/bottom returns for the overhead and exterior views.
        def back(u,h):
            (x,y,z), uv, shade = pleat(u,h)
            return (x,y+.003,z),uv,shade
        patch('c1', us, hs, back, reverse=True)
        for end in (0,1):
            patch('c1',us,[0,1],lambda u,f:(back if f else pleat)(u,end),reverse=end==0)
            patch('c1',hs,[0,1],lambda h,f:(back if f else pleat)(end,h),reverse=end==1)
    def sheer(u,h):
        phase = 24*pi*u + .33*sin(10*u - h*1.6)
        return ((u-.5)*1.52,-.049-.008*cos(phase), .022+h*2.285), (1.65*u,h*2.285), .87+.13*cos(phase)
    patch('voile', span(68), span(7), sheer)


def occlusion(mesh, tree, distance, strength):
    """Cosine-weighted hemispherical occlusion, with a short falloff for creases."""
    rays = []
    for i in range(44):
        q = (i+.5)/44
        rays.append(Vector((sqrt(q)*cos(i*2.4),sqrt(q)*sin(i*2.4),sqrt(1-q))))
    values = []
    for vertex in mesh.vertices:
        n = vertex.normal
        frame = n.to_track_quat('Z','Y')
        start = vertex.co+n*.0016
        total = 0
        for ray in rays:
            hit = tree.ray_cast(start,frame @ ray,distance)[3]
            if hit is not None:
                total += 1-hit/distance
        values.append(1-strength*total/len(rays))
    return values


def export(name, limit):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    solids, polygons = [], []
    for slot, (verts, faces, uvs, light) in parts.items():
        if slot != 'voile':
            polygons.extend(tuple(len(solids)+i for i in face) for face in faces)
            solids.extend(verts)
    tree = BVHTree.FromPolygons(solids, polygons)
    triangles = 0
    for slot, (verts, faces, uvs, light) in parts.items():
        mesh = bpy.data.meshes.new(name+'_'+slot)
        mesh.from_pydata(verts,[],faces)
        assert not mesh.validate(verbose=True), slot
        mesh.update()
        triangles += len(mesh.loop_triangles)
        for poly in mesh.polygons:
            poly.use_smooth = len(poly.vertices) == 4
        obj = bpy.data.objects.new(mesh.name,mesh)
        bpy.context.collection.objects.link(obj)
        material = bpy.data.materials.new('slot_'+slot)
        shader = material.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value = (*SLOTS[slot], 1)
        shader.inputs['Roughness'].default_value = .31 if slot == 'brass' else .89
        shader.inputs['Metallic'].default_value = .85 if slot == 'brass' else 0
        if slot == 'voile':
            shader.inputs['Alpha'].default_value = .32
            material.surface_render_method = 'BLENDED'
        mesh.materials.append(material)
        uv = mesh.uv_layers.new(name='UVMap')
        for loop in mesh.loops:
            uv.data[loop.index].uv = uvs[loop.vertex_index]
        colors = mesh.color_attributes.new(name='Col',type='BYTE_COLOR',domain='POINT')
        is_bed = name == 'bed_hotel'
        ao = occlusion(mesh,tree,.19 if is_bed else .084,.76 if is_bed else .48)
        for i, value in enumerate(ao):
            shade = max(.32,min(1,light[i]*value))
            colors.data[i].color = (shade,shade,shade,1)
    assert triangles <= limit, triangles
    path = OUT/(name+'.glb')
    result = bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',
        export_yup=True,export_texcoords=True,export_normals=True,
        export_vertex_color='ACTIVE',export_materials='EXPORT',
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,export_draco_position_quantization=14)
    assert 'FINISHED' in result
    print(name, triangles, 'triangles,', len(parts), 'draws,', path.stat().st_size, 'bytes')
    parts.clear()


if __name__ == '__main__':
    bed()
    export('bed_hotel', 20096)
    curtain()
    export('curtain_hotel', 5844)
