"""
Blender 5.3.1 Cycles HDRI & Architectural Room AO Lightmap baker for Mor Smes veg 11C.

Generates:
  1. apartment-3d/env/hotel_warm.hdr      (512x256 Cycles equirectangular warm boutique-hotel IBL)
  2. apartment-3d/env/daylight_nordic.hdr (512x256 Cycles equirectangular crisp Nordic daylight IBL)
  3. apartment-3d/lightmaps/floor_ao.webp (1024x1024 Cycles-baked floor AO matching exact 03-state.js walls)
  4. apartment-3d/lightmaps/ceil_ao.webp  (1024x1024 Cycles-baked ceiling AO matching exact 03-state.js walls)

UV2 mapping in Three.js (world-space planar):
  u = x / 9.2
  v = 1.0 - (z / 8.8)   (so Three.js flipY=true maps image top-left -> z=0, bottom-right -> z=8.8)

Usage:
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python apartment-3d/blender/build_env_and_lightmaps.py
"""
import os
import math
import bpy
import bmesh
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ENV_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..', 'env'))
LM_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..', 'lightmaps'))
os.makedirs(ENV_DIR, exist_ok=True)
os.makedirs(LM_DIR, exist_ok=True)

MAP_W = 9.2
MAP_D = 8.8


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def setup_cycles(samples=64):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4
    sc.cycles.diffuse_bounces = 3
    sc.cycles.glossy_bounces = 2
    return sc


def make_emissive_panel(name, loc, scale, rot_deg, color, strength):
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    obj.rotation_euler = tuple(math.radians(a) for a in rot_deg)
    m = bpy.data.materials.new(name + "_mat")
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*color, 1.0)
    em.inputs["Strength"].default_value = strength
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    obj.data.materials.append(m)
    return obj


def make_diffuse_box(name, loc, scale, color, rough=0.85):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    m = bpy.data.materials.new(name + "_mat")
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    obj.data.materials.append(m)
    return obj


def render_hdri(filename, mode="warm"):
    """Renders a physically balanced 512x256 360° equirectangular Radiance .hdr in Cycles."""
    clear_scene()
    sc = setup_cycles(samples=32)

    # Enclosing warm or daylight interior room dome
    room_col = (0.28, 0.23, 0.19) if mode == "warm" else (0.72, 0.71, 0.68)
    floor_col = (0.14, 0.08, 0.05) if mode == "warm" else (0.34, 0.24, 0.15)
    ceil_col = (0.48, 0.42, 0.36) if mode == "warm" else (0.86, 0.85, 0.82)

    # Room walls (inward facing hollow box: 8 x 8 x 4 m)
    make_diffuse_box("Floor", (0, 0, -2.0), (10, 10, 0.2), floor_col, rough=0.45)
    make_diffuse_box("Ceil", (0, 0, 2.0), (10, 10, 0.2), ceil_col, rough=0.9)
    make_diffuse_box("WallN", (0, 4.5, 0), (10, 0.2, 4.2), room_col, rough=0.88)
    make_diffuse_box("WallS", (0, -4.5, 0), (10, 0.2, 4.2), room_col, rough=0.88)
    make_diffuse_box("WallE", (4.5, 0, 0), (0.2, 10, 4.2), room_col, rough=0.88)
    make_diffuse_box("WallW", (-4.5, 0, 0), (0.2, 10, 4.2), room_col, rough=0.88)

    if mode == "warm":
        # Soft twilight blue-amber window glow on one side + rich 2700K hotel chandeliers & sconces
        make_emissive_panel("WinDusk", (0, -4.3, 0.2), (3.4, 1.8, 1), (90, 0, 0), (0.95, 0.72, 0.48), 2.4)
        make_emissive_panel("WinEastBlue", (0, 4.3, 0.2), (2.6, 1.8, 1), (-90, 0, 0), (0.55, 0.66, 0.85), 1.4)
        make_emissive_panel("CeilSoft1", (1.2, 0.6, 1.85), (1.4, 1.4, 1), (180, 0, 0), (1.0, 0.82, 0.56), 4.5)
        make_emissive_panel("CeilSoft2", (-1.8, -0.8, 1.85), (1.1, 1.1, 1), (180, 0, 0), (1.0, 0.80, 0.52), 3.6)
        make_emissive_panel("SconceL", (-4.3, 1.4, 0.25), (0.6, 0.9, 1), (0, 90, 0), (1.0, 0.78, 0.48), 5.5)
        make_emissive_panel("SconceR", (4.3, -1.2, 0.25), (0.6, 0.9, 1), (0, -90, 0), (1.0, 0.78, 0.48), 5.0)
        make_emissive_panel("LedHalo", (4.3, 1.8, 1.5), (0.35, 3.2, 1), (0, -90, 0), (1.0, 0.80, 0.50), 3.5)
    else:
        # Clean Scandinavian daylight sky windows + subtle warm interior fill
        make_emissive_panel("WinWestSun", (0, -4.3, 0.3), (4.2, 2.2, 1), (90, 0, 0), (1.0, 0.96, 0.88), 5.2)
        make_emissive_panel("WinEastSky", (0, 4.3, 0.3), (3.6, 2.2, 1), (-90, 0, 0), (0.76, 0.88, 1.0), 3.8)
        make_emissive_panel("CeilBounce", (0, 0, 1.85), (4.5, 4.5, 1), (180, 0, 0), (0.98, 0.96, 0.92), 1.4)

    # 360° Panoramic Equirectangular Camera at center
    cam_data = bpy.data.cameras.new("EnvCam")
    cam_data.type = 'PANO'
    cam_data.panorama_type = 'EQUIRECTANGULAR'
    cam_obj = bpy.data.objects.new("EnvCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    cam_obj.location = (0, 0, 0)
    cam_obj.rotation_euler = (math.pi / 2, 0, 0)
    sc.camera = cam_obj

    sc.render.resolution_x = 512
    sc.render.resolution_y = 256
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'HDR'
    out_path = os.path.join(ENV_DIR, filename)
    sc.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    kb = os.path.getsize(out_path) / 1024.0
    print(f"  rendered {filename:24s} -> {kb:6.1f} KB")


def add_wall_segment(bm, x0, z0, x1, z1, t, y_bot, y_top):
    """Adds a wall box in Blender coords where Blender X = Three X, Blender Y = Three Z, Blender Z = Three Y."""
    dx, dz = x1 - x0, z1 - z0
    L = math.hypot(dx, dz)
    if L < 0.01 or y_top <= y_bot:
        return
    nx, nz = -dz / L * (t / 2.0), dx / L * (t / 2.0)
    b0 = bm.verts.new((x0 + nx, z0 + nz, y_bot))
    b1 = bm.verts.new((x1 + nx, z1 + nz, y_bot))
    b2 = bm.verts.new((x1 - nx, z1 - nz, y_bot))
    b3 = bm.verts.new((x0 - nx, z0 - nz, y_bot))
    t0 = bm.verts.new((x0 + nx, z0 + nz, y_top))
    t1 = bm.verts.new((x1 + nx, z1 + nz, y_top))
    t2 = bm.verts.new((x1 - nx, z1 - nz, y_top))
    t3 = bm.verts.new((x0 - nx, z0 - nz, y_top))
    bm.faces.new((b0, b3, b2, b1))
    bm.faces.new((t0, t1, t2, t3))
    bm.faces.new((b0, b1, t1, t0))
    bm.faces.new((b1, b2, t2, t1))
    bm.faces.new((b2, b3, t3, t2))
    bm.faces.new((b3, b0, t0, t3))


def bake_apartment_ao_maps():
    """Builds exact Mor Smes veg 11C walls + fixed cabinetry in Blender and bakes
    Cycles AO maps for floor (floor_ao.webp) and ceiling (ceil_ao.webp)."""
    clear_scene()
    sc = setup_cycles(samples=96)
    sc.world = bpy.data.worlds.new("AOWorld")
    sc.world.use_nodes = True
    bg = sc.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (1, 1, 1, 1)
        bg.inputs["Strength"].default_value = 1.0
    # Configure AO distance for realistic room-corner falloff (~0.95 m)
    sc.world.light_settings.distance = 0.95

    H = 2.40
    # Exact walls from apartment-3d/src/03-state.js: (a, b, thickness, openings[(pos, w, h, sill)])
    WALLS = [
        ([-0.1, -0.1], [3.6, -0.1], 0.2, [(2.7, 1.5, 1.15, 0.95)]),
        ([3.6, -0.1], [6.05, -0.1], 0.2, [(0.575, 0.89, 2.05, 0), (1.69, 0.95, 1.45, 0.6)]),
        ([6.05, -0.1], [8.93, -0.1], 0.2, [(1.115, 1.0, 1.2, 0.85)]),
        ([8.93, -0.1], [8.93, 8.52], 0.2, []),
        ([8.93, 8.52], [1.17, 8.52], 0.2, [(1.33, 2.0, 1.3, 0.78), (5.96, 1.0, 1.2, 0.85)]),
        ([1.17, 8.52], [1.17, 4.19], 0.2, [(3.62, 0.9, 2.05, 0)]),
        ([2.11, 4.19], [-0.1, 4.19], 0.14, []),
        ([-0.1, 4.19], [-0.1, -0.1], 0.2, []),
        ([3.6, -0.1], [3.6, 4.23], 0.1, [(1.32, 0.72, 2.02, 0)]),
        ([-0.1, 2.27], [3.6, 2.27], 0.1, []),
        ([2.11, 2.27], [2.11, 4.19], 0.1, [(0.99, 0.7, 2.0, 0)]),
        ([1.17, 5.40], [3.6, 5.40], 0.1, [(1.12, 0.8, 2.02, 0)]),
        ([3.6, 5.40], [3.6, 8.52], 0.1, []),
        ([3.6, 4.23], [6.05, 4.23], 0.1, [(1.25, 1.8, 2.1, 0)]),
        ([6.05, 4.23], [8.93, 4.23], 0.1, []),
        ([6.05, -0.1], [6.05, 4.23], 0.12, [(2.93, 0.8, 2.02, 0)]),
    ]

    bm_arch = bmesh.new()
    for a, b, t, ops in WALLS:
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        dx, dz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        segs = [(0.0, L, None)]
        for pos, ow, oh, sill in sorted(ops, key=lambda o: o[0]):
            l, r = max(0.0, pos - ow / 2), min(L, pos + ow / 2)
            new_segs = []
            for s0, s1, o in segs:
                if o is not None or r <= s0 or l >= s1:
                    new_segs.append((s0, s1, o))
                else:
                    if l > s0:
                        new_segs.append((s0, l, None))
                    new_segs.append((max(s0, l), min(s1, r), (oh, sill)))
                    if r < s1:
                        new_segs.append((r, s1, None))
            segs = new_segs
        for s0, s1, o in segs:
            x0, z0 = a[0] + dx * s0, a[1] + dz * s0
            x1, z1 = a[0] + dx * s1, a[1] + dz * s1
            if o is None:
                add_wall_segment(bm_arch, x0, z0, x1, z1, t, 0.0, H)
            else:
                oh, sill = o
                if sill > 0.01:
                    add_wall_segment(bm_arch, x0, z0, x1, z1, t, 0.0, sill)
                if sill + oh < H - 0.01:
                    add_wall_segment(bm_arch, x0, z0, x1, z1, t, sill + oh, H)

    # Fixed permanent built-ins that always ground contact shadows (bath shaft, closets, kitchen U-base)
    def add_box(x, z, w, d, y0, y1):
        add_wall_segment(bm_arch, x - w / 2, z, x + w / 2, z, d, y0, y1)

    add_box(0.55, 2.56, 1.1, 0.48, 0, H)        # Bath pipe shaft
    add_box(1.58, 2.405, 0.96, 0.17, 0, H)      # Bath toilet wall
    add_box(7.47, 3.89, 2.72, 0.58, 0, 2.36)    # Soverom 1 wardrobe
    add_box(3.31, 3.26, 0.48, 1.88, 0, 2.36)    # Entré wardrobe
    add_box(0.30, 1.11, 0.60, 2.22, 0, 0.91)    # Kitchen west base
    add_box(1.90, 0.30, 2.80, 0.60, 0, 0.91)    # Kitchen east base
    add_box(1.90, 1.92, 2.80, 0.60, 0, 0.91)    # Kitchen south base
    add_box(2.95, 1.92, 1.20, 0.60, 0, 2.22)    # Kitchen tall columns

    arch_mesh = bpy.data.meshes.new("ArchShell")
    bm_arch.normal_update()
    bm_arch.to_mesh(arch_mesh)
    bm_arch.free()
    arch_obj = bpy.data.objects.new("ArchShell", arch_mesh)
    bpy.context.collection.objects.link(arch_obj)
    m_arch = bpy.data.materials.new("ArchMat")
    arch_obj.data.materials.append(m_arch)

    # Create Floor and Ceiling bake planes (exact [0..MAP_W] x [0..MAP_D])
    def make_bake_plane(name, z_height, face_up=True):
        bm = bmesh.new()
        v0 = bm.verts.new((0.0, 0.0, z_height))
        v1 = bm.verts.new((MAP_W, 0.0, z_height))
        v2 = bm.verts.new((MAP_W, MAP_D, z_height))
        v3 = bm.verts.new((0.0, MAP_D, z_height))
        f = bm.faces.new((v0, v1, v2, v3) if face_up else (v0, v3, v2, v1))
        uv_layer = bm.loops.layers.uv.new("UVMap")
        # Map x -> u = x/MAP_W, z -> v = 1 - z/MAP_D (matches Three.js flipY=true!)
        for loop in f.loops:
            co = loop.vert.co
            loop[uv_layer].uv = (co.x / MAP_W, 1.0 - co.y / MAP_D)
        mesh = bpy.data.meshes.new(name)
        bm.normal_update()
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj

    floor_obj = make_bake_plane("BakeFloor", 0.002, face_up=True)
    ceil_obj = make_bake_plane("BakeCeil", H - 0.002, face_up=False)

    for obj, out_name in [(floor_obj, "floor_ao.webp"), (ceil_obj, "ceil_ao.webp")]:
        img = bpy.data.images.new(out_name, width=1024, height=1024, alpha=False)
        m = bpy.data.materials.new(out_name + "_mat")
        nt = m.node_tree
        nt.nodes.clear()
        out_n = nt.nodes.new("ShaderNodeOutputMaterial")
        em_n = nt.nodes.new("ShaderNodeEmission")
        ao_n = nt.nodes.new("ShaderNodeAmbientOcclusion")
        ao_n.samples = 32
        ao_n.inputs["Distance"].default_value = 1.15
        # Soft gamma curve to keep room centers bright (1.0) and corners softly shaded (~0.52)
        gam_n = nt.nodes.new("ShaderNodeGamma")
        gam_n.inputs["Gamma"].default_value = 1.35
        nt.links.new(ao_n.outputs["AO"], gam_n.inputs["Color"])
        nt.links.new(gam_n.outputs["Color"], em_n.inputs["Color"])
        nt.links.new(em_n.outputs["Emission"], out_n.inputs["Surface"])

        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = img
        nt.nodes.active = tex
        obj.data.materials.clear()
        obj.data.materials.append(m)

        bpy.ops.object.select_all(action='DESELECT')
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.bake(type='EMIT', margin=4, use_clear=True)

        # Remap 0..1 -> 0.45..1.0 so corners look natural and never pitch black
        px = list(img.pixels)
        for i in range(0, len(px), 4):
            v = 0.45 + 0.55 * min(1.0, max(0.0, px[i]))
            px[i] = px[i + 1] = px[i + 2] = v
        img.pixels = px

        out_path = os.path.join(LM_DIR, out_name)
        sc.render.image_settings.file_format = 'WEBP'
        sc.render.image_settings.quality = 90
        img.save_render(out_path, scene=sc)
        kb = os.path.getsize(out_path) / 1024.0
        print(f"  baked    {out_name:24s} -> {kb:6.1f} KB")


if __name__ == "__main__":
    print("Rendering Cycles HDRIs and baking apartment AO maps in Blender 5.3.1 ...")
    render_hdri("hotel_warm.hdr", mode="warm")
    render_hdri("daylight_nordic.hdr", mode="daylight")
    bake_apartment_ao_maps()
    print("ALL_ENV_AND_LIGHTMAPS_OK")
