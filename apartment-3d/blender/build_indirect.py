"""Cycles sky bounce for the editable Mor Smes veg shell.
Run blender -b -t 5 --factory-startup -P apartment-3d/blender/build_indirect.py
No movable objects, lamps or direct sun in this bake. Three.js supplies those live.
Atlas UVs in 04-scene.js use the same order as WALLS, ignoring open boundaries.
"""
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_env_and_lightmaps import WALLS, HEIGHT, LM_DIR, MAP_W, MAP_D, clear_scene, setup_cycles

SIZE, H = 1024, HEIGHT
clear_scene()
sc = setup_cycles(samples=192)
sc.cycles.diffuse_bounces = 4
sc.world = bpy.data.worlds.new('Overcast sky')
sc.world.use_nodes = True
sky = sc.world.node_tree.nodes['Background']
sky.inputs['Strength'].default_value = .55
sky.inputs['Color'].default_value = (.79, .88, 1, 1)
atlas = bpy.data.images.new('Sky irradiance', SIZE, SIZE, float_buffer=True)
atlas.colorspace_settings.name = 'Non-Color'


def plaster(name, rgb):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes = m.node_tree.nodes
    bsdf = nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*rgb, 1)
    bsdf.inputs['Roughness'].default_value = .92
    tex = nodes.new('ShaderNodeTexImage')
    tex.image = atlas
    nodes.active = tex
    return m


paint = plaster('Limewash', (.73, .69, .62))
oak = plaster('Oak', (.31, .19, .095))
vertices, faces, uvs = [], [], []


def receiver(points, coords):
    start = len(vertices)
    vertices.extend(points)
    faces.append(tuple(range(start, start + 4)))
    uvs.extend(coords)


def solid(x, y, z, dx, dy, dz):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z))
    obj = bpy.context.object
    obj.dimensions = (dx, dy, dz)
    obj.data.materials.append(paint)


# The lower half holds floor and ceiling, with a 6 px guard around each chart.
for i in (0, 1):
    corners = [(0, 0), (MAP_W, 0), (MAP_W, MAP_D), (0, MAP_D)][::1-2*i]
    receiver([(x, z, H*i) for x, z in corners],
             [(.5*i+.006+.488*x/MAP_W, .006+.488*(1-z/MAP_D)) for x, z in corners])

for i, (a, b, t, windows) in enumerate(WALLS):
    length = math.dist(a, b)
    dx, dz = (b[0]-a[0])/length, (b[1]-a[1])/length

    def point(u, h, sign):
        return a[0]+dx*u-dz*t*sign/2, a[1]+dz*u+dx*t*sign/2, h

    def panel(left, right, lo, hi):
        if hi <= lo or right <= left:
            return
        for side in (0, 1):
            # h cross u -> positive normal. Exterior walls face the interior on side 0.
            if i < 8 and side:
                continue
            chart = 2*i + side
            corners = [(left, lo), (left, hi), (right, hi), (right, lo)][::1-2*side]
            receiver([point(u, h, 1-2*side) for u, h in corners],
                     [(.25*(chart % 4)+.006+.238*u/length,
                       .5+.0625*(chart//4)+.006+.0505*h/H) for u, h in corners])
        # Recess the core just behind the receiving faces for realistic jamb shadows.
        x, y, z = point((left+right)/2, (lo+hi)/2, 0)
        span = right-left
        solid(x, y, z, abs(dx)*span+abs(dz)*(t-.004), abs(dz)*span+abs(dx)*(t-.004), hi-lo)

    last = 0
    for pos, w, h, sill in ([] if i == 5 else windows):  # opaque front door
        left, right = pos-w/2, pos+w/2
        panel(last, left, 0, H)
        panel(left, right, 0, sill)
        panel(left, right, sill+h, H)
        last = right
        if i >= 8:
            continue
        # Soft aperture sources let Cycles importance-sample the sky through small windows.
        origin = Vector(point(pos, sill+h/2, -1))
        inward = Vector((-dz, dx, 0))
        bpy.ops.object.light_add(type='AREA', location=origin-.08*inward)
        light = bpy.context.object
        light.rotation_euler = inward.to_track_quat('-Z', 'Y').to_euler()
        light.data.shape = 'RECTANGLE'
        light.data.size, light.data.size_y = w-.08, h-.08
        light.data.energy = 32*w*h
        light.data.color = (.93, .96, 1)
    panel(last, length, 0, H)

mesh = bpy.data.meshes.new('Apartment')
mesh.from_pydata(vertices, [], faces)
mesh.materials.append(paint)
mesh.materials.append(oak)
mesh.polygons[0].material_index = 1
uv = mesh.uv_layers.new(name='Bounce')
for loop, co in zip(uv.data, uvs):
    loop.uv = co
obj = bpy.data.objects.new('Apartment', mesh)
sc.collection.objects.link(obj)
bpy.ops.object.select_all(action='DESELECT')
obj.select_set(True)
bpy.context.view_layer.objects.active = obj
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin_type='EXTEND', margin=5)
pixels = np.empty(SIZE*SIZE*4, dtype=np.float32)
atlas.pixels.foreach_get(pixels)
pixels = pixels.reshape(SIZE, SIZE, 4)
for region in [pixels[:SIZE//2, :SIZE//2], pixels[SIZE//2:]]:
    print('Irradiance percentiles', np.percentile(region[:, :, 1], [20, 50, 80, 95, 99]))
# Separable low pass within the UV gutters. Compress highlights before 8-bit output.
for axis in (0, 1):
    for _ in range(4):
        pixels = .25*(np.roll(pixels, 1, axis)+2*pixels+np.roll(pixels, -1, axis))
rgb = np.maximum(pixels[:, :, :3], 0)
pixels[:, :, :3] = rgb / (rgb + 1.25)
pixels[:, :, 3] = 1
atlas.pixels.foreach_set(pixels.ravel())
sc.view_settings.view_transform = 'Raw'
sc.render.image_settings.file_format = 'WEBP'
sc.render.image_settings.color_mode = 'RGB'
sc.render.image_settings.quality = 95
atlas.save_render(os.path.join(LM_DIR, 'daylight.webp'), scene=sc)
print('DAYLIGHT_BAKE_OK')
