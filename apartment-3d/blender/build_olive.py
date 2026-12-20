"""Rebuild the freestanding olive after the general hero export.
blender -b --factory-startup --python-exit-code 1 --python blender/build_olive.py
"""
from math import cos, sin, sqrt, pi, tau
from pathlib import Path
from random import Random
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

OUT = Path(__file__).resolve().parent.parent / 'models' / 'olive_tree.glb'
rng = Random(1024)
rand = rng.uniform
up = Vector((0, 0, 1))
palette = {
    'pot': (.76, .69, .58), 'soil': (.04, .03, .02), 'bark': (.12, .08, .055),
    'leaf_a': (.075, .117, .048), 'leaf_b': (.174, .217, .128),
}
parts = {k: ([], [], []) for k in palette}


def polar(a, r=1, z=0):
    return Vector((r*cos(a), r*sin(a), z))


def ring(slot, points, shade, connect):
    vertices, faces, tones = parts[slot]
    start = len(vertices)
    n = len(points)
    for i, p in enumerate(points):
        vertices.append(p)
        tones.append(shade(i))
        if connect:
            a, b = start+i, start+(i+1)%n
            faces.append((a-n, b-n, b, a))


def planter():
    # Rounded stoneware belly, inset foot, glazed rolled lip and a recessed soil bed.
    for slot, n, profile in [
        ('pot', 30, [(.125, 0), (.131,.007), (.132,.020), (.168,.047),
                     (.196,.110), (.205,.188), (.202,.273), (.183,.375),
                     (.187,.400), (.190,.411), (.186,.419), (.174,.42),
                     (.167,.413), (.166,.362)]),
        ('soil', 18, [(.17,.38), (.125,.388), (.05,.393), (.001,.391)])]:
        for j,(r,h) in enumerate(profile):
            pts = [polar(i*tau/n,r,h+(rand(-.004,.004) if slot=='soil' else 0)) for i in range(n)]
            ring(slot,pts,lambda i: rand(.55,1) if slot=='soil' else min(1,.6+h*4.2),j>0)


def stem(points, radii, n):
    # Parallel transport avoids twisting the tube through changes in direction.
    tangent = (points[1]-points[0]).normalized()
    right = tangent.orthogonal().normalized()
    phase = rand(0,tau)
    for j,(p,r) in enumerate(zip(points,radii)):
        tangent = (points[min(j+1,len(points)-1)]-points[max(0,j-1)]).normalized()
        other = tangent.cross(right).normalized()
        right = other.cross(tangent)
        row = []
        for i in range(n):
            a = tau*i/n
            grain = 1 + .105*cos(3*a+phase+.7*j) + rand(-.064,.064)
            row.append(p+r*grain*(right*cos(a)+other*sin(a)))
        ring('bark',row,lambda i: .80+.183*cos(i*3+phase+.6*j), j>0)


def sample(path,t):
    k = t*(len(path)-1)
    j = min(len(path)-2,int(k))
    return path[j].lerp(path[j+1], k-j)


def spray(path, heading, scale, pairs):
    # Opposite olive leaves with a slight cup, lighter tips and a rolled silhouette.
    for j in range(pairs):
        t = .14+.85*j/(pairs-1)
        azimuth = heading+j*1.46+rand(-.48,.48)
        for sign in (-1,1):
            a = azimuth+sign*pi/2
            p = sample(path,t+rand(-.014,.01))
            direction = (polar(a)+polar(heading,.48,rand(-.32,.87)+.27*t)).normalized()
            side = up.cross(direction).normalized()
            normal = direction.cross(side)
            roll = rand(-1.08,1.08)
            side = side*cos(roll)+normal*sin(roll)
            length = rand(.080,.122)*scale*(1-.21*t**5)
            width = rand(.108,.154)*length
            bend = up*length*rand(-.26,.015)+side*length*rand(-.12,.12)
            slot = 'leaf_b' if rng.random() < .22+.18*t else 'leaf_a'
            vertices, faces, tones = parts[slot]
            start = len(vertices)
            vertices.append(p)
            for u,w in ((.32,1),(.72,.79)):
                centre = p+direction*(length*u)+bend*u*u
                vertices.extend([centre-side*(width*w),centre+side*(width*w)])
            vertices.append(p+direction*length+bend)
            for triangle in [(0,1,2),(1,3,2),(2,3,4),(3,5,4)]:
                faces.append(tuple(start+i for i in triangle))
            value = rand(.75,1.04)
            tones.extend([v*value for v in (.52,.86,.98,.99,.93,1.06)])


def canopy():
    trunk = [Vector(p) for p in [
        (.005,0,.374), (-.018,.007,.45), (-.033,.016,.55),
        (-.031,.007,.61), (-.006,-.009,.69), (.025,-.014,.78),
        (.022,.012,.86), (-.012,.033,.95), (-.054,.035,1.09),
        (-.046,.055,1.19), (-.005,.08,1.3)]]
    stem(trunk,[.059,.04,.035,.037,.033,.031,.027,.023,.02,.014,.009],10)
    # A few spreading root flares at the surface of the pot.
    for i in range(5):
        stem([trunk[1],polar(1.25*i,.054,.401),polar(1.25*i,.12,.379)],[.02,.014,.004],6)
    # Irregular tiers of branches. Each carries five lateral sprays, each with
    # two further short shoots. The tips on lower limbs bend under their weight.
    for i,(idx,a,r,h) in enumerate([
        (3, .43,.267,.90), (4,3.39,.257,1.02), (4,5.22,.29,1.12),
        (5,2.1,.27,1.15), (6,4.17,.236,1.22), (7,.07,.259,1.33),
        (7,1.31,.20,1.40), (8,3.03,.212,1.46), (9,5.45,.169,1.52),
        (10,1.37,.095,1.607)]):
        base = trunk[idx]
        end = polar(a,r,h)
        bow = rand(-.085,.085)
        path = [base.lerp(end,j/5)+polar(a+1.57,bow*sin(pi*j/5),-.032*sin(tau*j/5))
                for j in range(6)]
        stem(path,[.017,.014,.011,.008,.005,.002],5)
        for j in range(5):
            t = .28+j*.18
            origin = sample(path,t)
            b = a+(-1 if j%2 else 1)*rand(.78,1.71) if j<4 else a+rand(-.48,.48)
            extent = rand(.103,.164)
            lift = rand(.055,.168) if j<4 else rand(-.047,.083)
            v = polar(b,extent,lift)
            branch = [origin,origin+.34*v+up*.018,
                      origin+.7*v+polar(b+pi/2,.014,.028),origin+v]
            stem(branch,[.0048,.0034,.0023,.0009],4)
            spray(branch[1:],b,1.05,6)
            for s in (-1,1):
                p = sample(branch, .31 if s<0 else .64)
                direction = b+s*rand(.84,1.76)
                shift = polar(direction,rand(.073,.124),rand(-.054,.115))
                twig = [p,p+shift*.51+up*.019,p+shift]
                stem(twig,[.0029,.0018,.00068],3)
                spray(twig,direction,.97,5)
    # Match the prior asset's bounding box without moving the planter origin.
    points = [p for k,(verts,_,_) in parts.items() if k not in ('pot','soil') for p in verts]
    spans = [max(p[i] for p in points)-min(p[i] for p in points) for i in (0,1)]
    height = max(p.z for p in points)
    for p in points:
        p.x *= .8209/spans[0]
        p.y *= .9477/spans[1]
        p.z = .39+(p.z-.39)*(1.739-.39)/(height-.39)


def export():
    verts,faces = [],[]
    for points,polys,_ in parts.values():
        faces.extend(tuple(len(verts)+j for j in poly) for poly in polys)
        verts.extend(points)
    bvh = BVHTree.FromPolygons(verts,faces)
    # Short cosine-weighted rays capture shadows at branch joints and clusters.
    rays = [polar(2.399963*i,sqrt((i+.5)/24),sqrt(1-(i+.5)/24)) for i in range(24)]
    for k,(points,polys,tones) in parts.items():
        mat = bpy.data.materials.new('slot_'+k)
        shader = mat.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value = (*palette[k],1)
        shader.inputs['Roughness'].default_value = .62 if k.startswith('leaf') else .84
        mat.use_backface_culling = not k.startswith('leaf')
        mesh = bpy.data.meshes.new(k)
        mesh.from_pydata(points,[],polys)
        mesh.materials.append(mat)
        bpy.context.collection.objects.link(bpy.data.objects.new(k,mesh))
        mesh.update()
        uv = mesh.uv_layers.new(name='UVMap').data
        colors = mesh.color_attributes.new(name='Col',type='BYTE_COLOR',domain='POINT')
        mesh.color_attributes.active_color = colors
        for f in mesh.polygons:
            f.use_smooth = True
            axis = max(range(3),key=lambda i: abs(f.normal[i]))
            for li in f.loop_indices:
                p = mesh.vertices[mesh.loops[li].vertex_index].co
                uv[li].uv = ((p.y,p.z),(p.x,p.z),(p.x,p.y))[axis]
        for v in mesh.vertices:
            rotation = v.normal.to_track_quat('Z','Y')
            origin = v.co+v.normal*.0006
            occ = 0
            for ray in rays:
                dist = bvh.ray_cast(origin,rotation@ray,.14)[3]
                if dist is not None:
                    occ += (1-dist/.14)**2
            tone = min(1,tones[v.index]*(1-.59*occ/len(rays)))
            colors.data[v.index].color = (tone,tone,tone,1)
    bpy.ops.export_scene.gltf(filepath=str(OUT),export_format='GLB',export_yup=True,
        export_vertex_color='ACTIVE',export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,export_draco_position_quantization=14)
    print(OUT, OUT.stat().st_size, 'bytes')


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    planter()
    canopy()
    export()
