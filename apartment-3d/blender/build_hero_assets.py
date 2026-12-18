"""
Blender 5.3.1 headless hero-asset builder for Mor Smes veg 11C.
Generates sculpted, organic, UV-mapped, vertex-AO-shaded boutique-hotel furniture & decor GLBs
with clean named material slots (slot_c1, slot_c2, slot_c3, slot_brass, slot_opal, etc.)
so Three.js dynamically binds live Inspector colors and PBR materials!

Coordinate convention (Blender Z-up -> glTF/Three.js Y-up with export_yup=True):
  Blender (x, y, z) -> Three.js (x, z, -y)
  - Floor: Blender z = 0  -> Three.js y = 0
  - Front: Blender -y     -> Three.js +z
  - Back:  Blender +y     -> Three.js -z
  - Right: Blender +x     -> Three.js +x

Usage:
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python apartment-3d/blender/build_hero_assets.py
"""
import os
import math
import random
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..', 'models'))
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def get_mat(name, color=(0.75, 0.7, 0.65, 1.0), rough=0.8, metal=0.0, alpha=1.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = color
        bsdf.inputs["Roughness"].default_value = rough
        bsdf.inputs["Metallic"].default_value = metal
        if alpha < 1.0:
            bsdf.inputs["Alpha"].default_value = alpha
    return m


def new_obj(name, bm, mat, smooth=True, subdiv=0, bevel=0.0, bevel_segs=2):
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)

    if bevel > 0.0:
        mod = obj.modifiers.new("Bevel", 'BEVEL')
        mod.width = bevel
        mod.segments = bevel_segs
        mod.limit_method = 'ANGLE'
        mod.angle_limit = math.radians(32)
    if subdiv > 0:
        mod = obj.modifiers.new("Subsurf", 'SUBSURF')
        mod.levels = subdiv
        mod.render_levels = subdiv
    if smooth:
        for p in obj.data.polygons:
            p.use_smooth = True
    return obj


def apply_all_modifiers_and_uv(objs):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objs:
        bpy.context.view_layer.objects.active = obj
        obj.select_set(True)
        for mod in list(obj.modifiers):
            try:
                bpy.ops.object.modifier_apply(modifier=mod.name)
            except Exception:
                pass
        # Smooth shading post-subsurf
        for p in obj.data.polygons:
            p.use_smooth = True
        # Clean box-projected world-scale UVs (1 UV unit = 1 meter)
        mesh = obj.data
        if not mesh.uv_layers:
            mesh.uv_layers.new(name="UVMap")
        uv_layer = mesh.uv_layers.active.data
        verts = mesh.vertices
        mat_w = obj.matrix_world
        for poly in mesh.polygons:
            n = (mat_w.to_3x3() @ poly.normal).normalized()
            ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
            for li in poly.loop_indices:
                v = mat_w @ verts[mesh.loops[li].vertex_index].co
                if az >= ax and az >= ay:
                    uv_layer[li].uv = (v.x, v.y)
                elif ax >= ay:
                    uv_layer[li].uv = (v.y, v.z)
                else:
                    uv_layer[li].uv = (v.x, v.z)
        obj.select_set(False)


def add_subtle_crevice_ao(objs, floor_ao=0.80, crease_strength=0.16):
    """Lightweight geometric ambient occlusion baked into vertex color 'Col' (COLOR_0)
    so Three.js MeshStandardMaterial/MeshPhysicalMaterial gets rich floor contact & fold shading."""
    for obj in objs:
        mesh = obj.data
        if "Col" in mesh.color_attributes:
            mesh.color_attributes.remove(mesh.color_attributes["Col"])
        col_attr = mesh.color_attributes.new(name="Col", type='BYTE_COLOR', domain='CORNER')
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bm.verts.ensure_lookup_table()
        vert_ao = [1.0] * len(bm.verts)
        mat_w = obj.matrix_world
        for i, v in enumerate(bm.verts):
            wp = mat_w @ v.co
            wn = (mat_w.to_3x3() @ v.normal).normalized()
            # 1. Floor proximity darkening (soft grounding shadow under sofas/beds/chairs)
            h_fac = min(1.0, max(0.0, wp.z / 0.24))
            ao = floor_ao + (1.0 - floor_ao) * (h_fac ** 0.7)
            # 2. Downward-facing undersides slightly shaded
            if wn.z < -0.1:
                ao *= (1.0 + 0.14 * wn.z)
            # 3. Concave vertex curvature darkening (creases, folds, cushion seams, flutes)
            if v.link_edges:
                avg = Vector((0, 0, 0))
                for e in v.link_edges:
                    avg += e.other_vert(v).co
                avg /= len(v.link_edges)
                concavity = (avg - v.co).dot(v.normal)
                if concavity > 0:
                    ao *= max(0.72, 1.0 - concavity * 18.0 * crease_strength)
            vert_ao[i] = max(0.62, min(1.0, ao))
        bm.free()
        for poly in mesh.polygons:
            for li in poly.loop_indices:
                vi = mesh.loops[li].vertex_index
                a = vert_ao[vi]
                col_attr.data[li].color = (a, a, a, 1.0)


def export_glb(filename, objs):
    apply_all_modifiers_and_uv(objs)
    add_subtle_crevice_ao(objs)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    out_path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format='GLB',
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_vertex_color='ACTIVE',
        export_materials='EXPORT',
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )
    kb = os.path.getsize(out_path) / 1024.0
    print(f"  exported {filename:26s} -> {kb:6.1f} KB")


def make_box_bm(w, d, h, cx=0, cy=0, cz=0, segs=(1, 1, 1)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    # Subdivide edges per axis if requested
    if segs != (1, 1, 1):
        bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=max(segs) - 1, use_grid_fill=True)
    bmesh.ops.translate(bm, vec=(cx, cy, cz + h / 2.0), verts=bm.verts)
    return bm


def make_plump_cushion(name, w, d, h, cx, cy, cz, mat, crown=0.025, pinch=0.012, rot=(0, 0, 0), seed=1):
    """Tailored upholstered cushion with crowned top/front, subtle sit-softness and pinched welt edges."""
    R = random.Random(seed)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=4, use_grid_fill=True)
    for v in bm.verts:
        ux, uy, uz = v.co.x * 2.0, v.co.y * 2.0, v.co.z * 2.0  # -1..1
        # Soft pillowing profile
        rad_xy = max(0.0, (1.0 - ux * ux * 0.88) * (1.0 - uy * uy * 0.88))
        rad_xz = max(0.0, (1.0 - ux * ux * 0.88) * (1.0 - uz * uz * 0.88))
        # Subtle organic softness
        wrinkle = math.sin(ux * 4.5 + seed) * math.cos(uy * 3.8 + seed * 0.7) * 0.0035 * rad_xy
        x = v.co.x * w * (1.0 + 0.025 * (1.0 - uz * uz) - pinch * abs(uz) * 0.3)
        y = v.co.y * d * (1.0 + 0.025 * (1.0 - uz * uz) - (0.015 if uy < -0.5 else 0.0))
        z = v.co.z * h + (crown * rad_xy + wrinkle) * (1.0 if uz > 0 else -0.45)
        # Soft rounded edge tuck
        if abs(uz) > 0.85 and (abs(ux) > 0.85 or abs(uy) > 0.85):
            z *= 0.92
        v.co = Vector((x, y, z + h / 2.0))
    obj = new_obj(name, bm, mat, smooth=True, subdiv=1)
    obj.location = (cx, cy, cz)
    obj.rotation_euler = Euler(rot, 'XYZ')
    return obj


def make_throw_pillow(name, w, h, t, cx, cy, cz, mat, rot=(0, 0, 0), seed=3):
    """Organic pinched boutique-hotel throw pillow with subtle corner ears and cloth crease."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=5, use_grid_fill=True)
    for v in bm.verts:
        ux, uy, uz = v.co.x * 2.0, v.co.y * 2.0, v.co.z * 2.0  # -1..1 (x=width, y=thickness, z=height)
        puff = max(0.0, (1.0 - ux * ux * 0.96) * (1.0 - uz * uz * 0.96)) ** 0.55
        # Pinched karate-chop top dip & gentle waist pull
        chop = -0.028 * max(0.0, uz - 0.3) * max(0.0, 1.0 - ux * ux * 2.2)
        crease = math.sin(ux * 5.2 + uz * 3.1 + seed) * 0.0045 * puff
        x = ux * (w / 2.0) * (1.0 - 0.07 * (1.0 - uz * uz))
        z = uz * (h / 2.0) * (1.0 - 0.06 * (1.0 - ux * ux)) + chop
        y = math.copysign(1.0, uy) * (t / 2.0) * (0.04 + 0.96 * puff) + crease
        v.co = Vector((x, y, z))
    obj = new_obj(name, bm, mat, smooth=True, subdiv=1)
    obj.location = (cx, cy, cz)
    obj.rotation_euler = Euler(rot, 'XYZ')
    return obj


def make_tapered_leg(name, r_top, r_bot, h, cx, cy, cz, mat, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=14, radius1=r_bot, radius2=r_top, depth=h)
    bmesh.ops.translate(bm, vec=(0, 0, h / 2.0), verts=bm.verts)
    obj = new_obj(name, bm, mat, smooth=True)
    obj.location = (cx, cy, cz)
    obj.rotation_euler = Euler(rot, 'XYZ')
    return obj


# =========================================================================
# 1. SOFA_HOTEL.GLB (2.00 x 0.92 x 0.78 m — back at +Y in Blender)
# =========================================================================
def build_sofa_hotel():
    clear_scene()
    m1 = get_mat("slot_c1", (0.50, 0.43, 0.36, 1.0), rough=0.88)
    m1d = get_mat("slot_c1_dark", (0.42, 0.36, 0.30, 1.0), rough=0.90)
    m2 = get_mat("slot_c2", (0.28, 0.18, 0.12, 1.0), rough=0.45)
    m3 = get_mat("slot_c3", (0.36, 0.38, 0.25, 1.0), rough=0.82)

    objs = []
    W, D, H = 2.00, 0.92, 0.78
    leg_h, arm_w, bk_d = 0.14, 0.15, 0.17

    # Recessed walnut perimeter plinth rail
    objs.append(new_obj("PlinthRail", make_box_bm(W - 0.06, D - 0.08, 0.035, 0, 0.0, leg_h - 0.015), m2, bevel=0.005))
    # Tailored lower upholstered deck
    objs.append(make_plump_cushion("Deck", W, D, 0.17, 0, 0, leg_h + 0.01, m1, crown=0.008, pinch=0.005, seed=10))
    # Sculpted arms (tapered softly inward at top)
    for s in (-1, 1):
        objs.append(make_plump_cushion(f"Arm_{s}", arm_w, D - 0.02, 0.44, s * (W / 2 - arm_w / 2), 0.0, leg_h + 0.02, m1, crown=0.016, pinch=0.01, seed=20 + s))
    # Back shell
    objs.append(make_plump_cushion("BackShell", W - 0.02, bk_d, H - leg_h - 0.05, 0, D / 2 - bk_d / 2, leg_h + 0.02, m1, crown=0.014, seed=30))

    # 3 deep crowned seat cushions + 3 plush angled back cushions
    inner_w = W - 2 * arm_w
    cw = inner_w / 3.0
    sy = leg_h + 0.175
    for i in range(3):
        x = -inner_w / 2 + cw * (i + 0.5)
        objs.append(make_plump_cushion(f"Seat_{i}", cw - 0.012, D - bk_d + 0.02, 0.155, x, -bk_d / 2 - 0.01, sy, m1, crown=0.026, pinch=0.014, seed=40 + i))
        # Subtle welt seam accent strip between cushions
        objs.append(make_plump_cushion(f"Back_{i}", cw - 0.016, 0.18, H - sy - 0.06, x, D / 2 - bk_d - 0.075, sy + 0.11, m1, crown=0.024, pinch=0.016, rot=(math.radians(11), 0, 0), seed=50 + i))

    # 4 tapered walnut legs slightly splayed
    for sx in (-1, 1):
        for sy_s in (-1, 1):
            objs.append(make_tapered_leg(
                f"Leg_{sx}_{sy_s}", 0.022, 0.013, leg_h + 0.01,
                sx * (W / 2 - 0.09), sy_s * (D / 2 - 0.09), 0, m2,
                rot=(-sy_s * 0.06, sx * 0.06, 0)
            ))

    # 3 organic throw pillows (2 olive accent + 1 warm tonal linen)
    objs.append(make_throw_pillow("Pillow_L", 0.46, 0.44, 0.17, -W / 2 + arm_w + 0.24, D / 2 - bk_d - 0.22, sy + 0.34, m3, rot=(math.radians(18), math.radians(-8), math.radians(-22)), seed=61))
    objs.append(make_throw_pillow("Pillow_R", 0.46, 0.44, 0.17, W / 2 - arm_w - 0.24, D / 2 - bk_d - 0.22, sy + 0.34, m3, rot=(math.radians(16), math.radians(7), math.radians(24)), seed=62))
    objs.append(make_throw_pillow("Pillow_M", 0.40, 0.34, 0.15, W / 2 - arm_w - 0.44, D / 2 - bk_d - 0.27, sy + 0.30, m1d, rot=(math.radians(22), math.radians(-4), math.radians(10)), seed=63))

    export_glb("sofa_hotel.glb", objs)


# =========================================================================
# 2. ARMCHAIR_HOTEL.GLB (0.78 x 0.84 x 0.78 m)
# =========================================================================
def build_armchair_hotel():
    clear_scene()
    m1 = get_mat("slot_c1", (0.54, 0.46, 0.39, 1.0), rough=0.88)
    m1d = get_mat("slot_c1_dark", (0.45, 0.38, 0.32, 1.0), rough=0.90)
    m2 = get_mat("slot_c2", (0.28, 0.18, 0.12, 1.0), rough=0.45)

    objs = []
    W, D, H = 0.78, 0.84, 0.78
    leg_h, arm_w, bk_d = 0.16, 0.13, 0.16

    objs.append(make_plump_cushion("Base", W, D - 0.02, 0.15, 0, 0, leg_h, m1, crown=0.008, seed=70))
    for s in (-1, 1):
        objs.append(make_plump_cushion(f"Arm_{s}", arm_w, D - 0.04, 0.42, s * (W / 2 - arm_w / 2), 0.01, leg_h + 0.01, m1, crown=0.018, seed=72 + s))
    objs.append(make_plump_cushion("BackShell", W - 0.02, bk_d, H - leg_h - 0.04, 0, D / 2 - bk_d / 2, leg_h + 0.01, m1, crown=0.018, seed=75))

    sy = leg_h + 0.15
    objs.append(make_plump_cushion("Seat", W - 2 * arm_w - 0.01, D - bk_d + 0.01, 0.155, 0, -bk_d / 2 - 0.01, sy, m1, crown=0.028, pinch=0.014, seed=76))
    objs.append(make_plump_cushion("BackCush", W - 2 * arm_w - 0.02, 0.17, H - sy - 0.05, 0, D / 2 - bk_d - 0.075, sy + 0.11, m1, crown=0.025, rot=(math.radians(12), 0, 0), seed=77))
    objs.append(make_throw_pillow("Lumbar", 0.38, 0.28, 0.13, 0.03, D / 2 - bk_d - 0.22, sy + 0.26, m1d, rot=(math.radians(20), math.radians(4), math.radians(-8)), seed=78))

    for sx in (-1, 1):
        for sy_s in (-1, 1):
            objs.append(make_tapered_leg(
                f"Leg_{sx}_{sy_s}", 0.021, 0.012, leg_h + 0.01,
                sx * (W / 2 - 0.08), sy_s * (D / 2 - 0.08), 0, m2,
                rot=(-sy_s * 0.07, sx * 0.07, 0)
            ))

    export_glb("armchair_hotel.glb", objs)


# =========================================================================
# 3. BED_HOTEL.GLB (1.80 x 2.05 x 1.14 m — headboard at +Y in Blender)
# =========================================================================
def build_bed_hotel():
    clear_scene()
    m_duv = get_mat("slot_c1", (0.94, 0.92, 0.89, 1.0), rough=0.88)
    m_base = get_mat("slot_c2", (0.76, 0.72, 0.66, 1.0), rough=0.90)
    m_head = get_mat("slot_c3", (0.82, 0.78, 0.72, 1.0), rough=0.88)
    m_sheet = get_mat("slot_linen_white", (0.96, 0.95, 0.92, 1.0), rough=0.86)
    m_throw = get_mat("slot_throw", (0.37, 0.42, 0.30, 1.0), rough=0.92)
    m_accent = get_mat("slot_c1_dark", (0.64, 0.58, 0.50, 1.0), rough=0.88)
    m_leg = get_mat("slot_dark", (0.12, 0.10, 0.09, 1.0), rough=0.45)

    objs = []
    W, D, H = 1.80, 2.05, 1.14

    # Recessed feet + tailored upholstered box spring
    for sx in (-1, 1):
        for sy_s in (-1, 1):
            objs.append(make_tapered_leg(f"Foot_{sx}_{sy_s}", 0.024, 0.018, 0.07, sx * (W / 2 - 0.10), sy_s * (D / 2 - 0.14), 0, m_leg))
    objs.append(make_plump_cushion("BaseBox", W, D - 0.10, 0.25, 0, -0.05, 0.06, m_base, crown=0.005, seed=100))

    # Upholstered hotel headboard with framed stitched border
    objs.append(make_plump_cushion("Headboard", W + 0.06, 0.11, H - 0.04, 0, D / 2 - 0.055, 0.04, m_head, crown=0.012, pinch=0.008, seed=101))
    # Subtle recessed frame panels inside headboard
    objs.append(make_plump_cushion("HeadCenter", W - 0.14, 0.03, H - 0.34, 0, D / 2 - 0.11, 0.26, m_head, crown=0.018, seed=102))

    # Plush mattress
    objs.append(make_plump_cushion("Mattress", W - 0.02, D - 0.14, 0.23, 0, -0.06, 0.31, m_sheet, crown=0.018, seed=103))

    # Sculpted draped hotel duvet (high-res organic cloth grid covering lower 72% of bed + side overhang)
    bm = bmesh.new()
    nx, ny = 36, 36
    duv_w, duv_d, drop = W + 0.04, D * 0.72, 0.22
    tot_w = duv_w + 2 * drop
    tot_d = duv_d + drop
    # In Blender: foot is -Y, head is +Y. Duvet goes from y_head = D/2 - 0.56 down to foot -D/2 - drop
    y_head = D / 2 - 0.56
    verts_grid = []
    for j in range(ny + 1):
        row = []
        v_t = j / ny  # 0 at head edge, 1 at foot drop edge
        sy = y_head - v_t * tot_d
        for i in range(nx + 1):
            u_t = i / nx  # 0..1 across width
            sx = -tot_w / 2 + u_t * tot_w
            x, y, z = sx, sy, 0.565
            # Side drape
            if abs(sx) > duv_w / 2:
                over = abs(sx) - duv_w / 2
                fold_wave = math.sin(sy * 14.0 + (1.2 if sx > 0 else 0.0)) * 0.012 * (over / drop)
                x = math.copysign(duv_w / 2 + 0.015 + over * 0.14 + fold_wave, sx)
                z -= over * 0.96
            # Foot drape (-Y end)
            y_foot = y_head - duv_d
            if sy < y_foot:
                over_f = y_foot - sy
                fold_f = math.sin(sx * 13.0 + 0.7) * 0.012 * (over_f / drop)
                y = y_foot - 0.015 - over_f * 0.14 + fold_f
                if abs(sx) > duv_w / 2:
                    z = min(z, 0.565 - max(abs(sx) - duv_w / 2, over_f) * 0.96)
                else:
                    z -= over_f * 0.96
            # Soft plush loft + gentle hotel wrinkles on top surface
            if abs(sx) <= duv_w / 2 and sy >= y_foot:
                loft = 0.026 * math.sin(u_t * math.pi) * math.sin(v_t * math.pi)
                wr = math.sin(sx * 7.5 + sy * 4.2) * 0.008 + math.cos(sx * 13.0 - sy * 9.0) * 0.004
                z += loft + wr
            row.append(bm.verts.new((x, y, z)))
        verts_grid.append(row)
    for j in range(ny):
        for i in range(nx):
            bm.faces.new((verts_grid[j][i], verts_grid[j][i + 1], verts_grid[j + 1][i + 1], verts_grid[j + 1][i]))
    duv_obj = new_obj("Duvet", bm, m_duv, smooth=True)
    mod_sol = duv_obj.modifiers.new("Solidify", 'SOLIDIFY')
    mod_sol.thickness = 0.032
    mod_sol.offset = 0.0
    objs.append(duv_obj)

    # Folded turn-down duvet cuff at top edge
    objs.append(make_plump_cushion("DuvetCuff", W + 0.04, 0.24, 0.065, 0, y_head - 0.10, 0.545, m_duv, crown=0.015, rot=(math.radians(-4), 0, 0), seed=108))

    # Folded luxury olive-linen throw blanket across the foot third of the bed (iconic hotel styling!)
    bm_t = bmesh.new()
    tx_n, ty_n = 28, 12
    th_w = duv_w + 2 * 0.24
    th_d = 0.56
    y_th_center = y_head - duv_d + 0.34
    t_grid = []
    for j in range(ty_n + 1):
        row = []
        sy = y_th_center + (0.5 - j / ty_n) * th_d
        for i in range(tx_n + 1):
            sx = -th_w / 2 + (i / tx_n) * th_w
            x, y, z = sx, sy, 0.626
            if abs(sx) > duv_w / 2 + 0.01:
                over = abs(sx) - (duv_w / 2 + 0.01)
                wave = math.sin(sy * 18.0 + (0.5 if sx > 0 else 2.1)) * 0.011 * (over / 0.24)
                x = math.copysign(duv_w / 2 + 0.048 + over * 0.14 + wave, sx)
                z -= over * 0.96
            else:
                z += math.sin(sx * 9.0 + sy * 11.0) * 0.006 + 0.010 * math.sin((j / ty_n) * math.pi)
            row.append(bm_t.verts.new((x, y, z)))
        t_grid.append(row)
    for j in range(ty_n):
        for i in range(tx_n):
            bm_t.faces.new((t_grid[j][i], t_grid[j][i + 1], t_grid[j + 1][i + 1], t_grid[j + 1][i]))
    throw_obj = new_obj("ThrowBlanket", bm_t, m_throw, smooth=True)
    ms = throw_obj.modifiers.new("Solidify", 'SOLIDIFY')
    ms.thickness = 0.016
    ms.offset = 0.0
    objs.append(throw_obj)

    # 2 plush reclined hotel down pillows + 2 soft decorative cushions (natural boutique hotel styling)
    for s in (-1, 1):
        # Plush down-filled sleeping pillows reclined softly against headboard & mattress
        objs.append(make_throw_pillow(f"SleepPillow_{s}", 0.68, 0.48, 0.21, s * 0.38, D / 2 - 0.34, 0.655, m_sheet, rot=(math.radians(56), 0, math.radians(-s * 4)), seed=120 + s))
    # 2 plump decorative accent cushions nestled naturally in front
    objs.append(make_throw_pillow("AccentPillow_L", 0.42, 0.36, 0.17, -0.17, D / 2 - 0.50, 0.685, m_throw, rot=(math.radians(26), math.radians(-5), math.radians(-10)), seed=131))
    objs.append(make_throw_pillow("AccentPillow_R", 0.44, 0.38, 0.18, 0.16, D / 2 - 0.54, 0.695, m_accent, rot=(math.radians(28), math.radians(6), math.radians(8)), seed=132))

    export_glb("bed_hotel.glb", objs)


# =========================================================================
# 4. CURTAIN_HOTEL.GLB (normalized width 1.0 m, height 2.34 m — scaled by p.w, p.h)
# =========================================================================
def build_curtain_hotel():
    clear_scene()
    m_linen = get_mat("slot_c1", (0.85, 0.81, 0.75, 1.0), rough=0.90)
    m_voile = get_mat("slot_voile", (0.97, 0.96, 0.94, 0.42), rough=0.82, alpha=0.42)
    m_brass = get_mat("slot_brass", (0.72, 0.58, 0.36, 1.0), rough=0.28, metal=0.88)

    objs = []
    W, H = 1.0, 2.34

    # Heavy S-fold linen side drapes (left & right 24% of total width)
    panel_w = 0.24
    for s in (-1, 1):
        bm = bmesh.new()
        nx, nz = 36, 16
        grid = []
        x_start = -W / 2 if s < 0 else W / 2 - panel_w
        for k in range(nz + 1):
            vt = k / nz  # 0 bottom, 1 top
            z = 0.008 + vt * (H - 0.03)
            # Folds flare slightly wider near floor for natural gravity weight
            flare = 1.0 + 0.14 * ((1.0 - vt) ** 1.4)
            row = []
            for i in range(nx + 1):
                ut = i / nx
                x = x_start + ut * panel_w
                # Deep rhythmic hotel S-fold waves (5.5 waves per side panel)
                wave = math.sin(ut * math.pi * 11.0 + (0.4 if s > 0 else 1.8)) * 0.042 * flare
                sub_w = math.sin(ut * math.pi * 23.0 + vt * 2.4) * 0.006 * (1.0 - vt * 0.5)
                y = -0.025 + wave + sub_w
                row.append(bm.verts.new((x, y, z)))
            grid.append(row)
        for k in range(nz):
            for i in range(nx):
                bm.faces.new((grid[k][i], grid[k][i + 1], grid[k + 1][i + 1], grid[k + 1][i]))
        dr = new_obj(f"Drape_{s}", bm, m_linen, smooth=True)
        ms = dr.modifiers.new("Solidify", 'SOLIDIFY')
        ms.thickness = 0.006
        objs.append(dr)

    # Full-width sheer pleated voile inner curtain behind the linen drapes
    bm_v = bmesh.new()
    vx_n, vz_n = 48, 8
    vgrid = []
    for k in range(vz_n + 1):
        vt = k / vz_n
        z = 0.015 + vt * (H - 0.04)
        row = []
        for i in range(vx_n + 1):
            ut = i / vx_n
            x = -W * 0.46 + ut * (W * 0.92)
            y = 0.022 + math.sin(ut * math.pi * 28.0) * 0.012 * (1.0 + 0.12 * (1.0 - vt))
            row.append(bm_v.verts.new((x, y, z)))
        vgrid.append(row)
    for k in range(vz_n):
        for i in range(vx_n):
            bm_v.faces.new((vgrid[k][i], vgrid[k][i + 1], vgrid[k + 1][i + 1], vgrid[k + 1][i]))
    objs.append(new_obj("SheerVoile", bm_v, m_voile, smooth=True))

    # Slender brushed brass ceiling/rod track
    bm_r = bmesh.new()
    bmesh.ops.create_cone(bm_r, cap_ends=True, segments=14, radius1=0.009, radius2=0.009, depth=W + 0.08)
    bmesh.ops.rotate(bm_r, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'), verts=bm_r.verts)
    bmesh.ops.translate(bm_r, vec=(0, -0.015, H - 0.015), verts=bm_r.verts)
    objs.append(new_obj("BrassRod", bm_r, m_brass, smooth=True))

    export_glb("curtain_hotel.glb", objs)


# =========================================================================
# 5 & 6. OLIVE_TREE.GLB (1.68 m potted tree) & OLIVE_VASE.GLB (0.54 m tabletop)
# =========================================================================
def add_branch_tube(bm, pts, r0, r1, segs=7):
    rings = []
    n = len(pts)
    for idx, p in enumerate(pts):
        t = idx / max(1, n - 1)
        rad = r0 * (1.0 - t) + r1 * t
        if idx < n - 1:
            tang = (pts[idx + 1] - p).normalized()
        else:
            tang = (p - pts[idx - 1]).normalized()
        up = Vector((1, 0, 0)) if abs(tang.z) > 0.9 else Vector((0, 0, 1))
        side1 = tang.cross(up).normalized()
        side2 = tang.cross(side1).normalized()
        ring = []
        for k in range(segs):
            a = 2.0 * math.pi * k / segs
            v = bm.verts.new(p + (side1 * math.cos(a) + side2 * math.sin(a)) * rad)
            ring.append(v)
        rings.append(ring)
    for idx in range(n - 1):
        rA, rB = rings[idx], rings[idx + 1]
        for k in range(segs):
            k2 = (k + 1) % segs
            bm.faces.new((rA[k], rA[k2], rB[k2], rB[k]))
    bm.faces.new(rings[-1])


def add_olive_leaf(bm, pos, direction, length=0.068, width=0.017, roll=0.0):
    d = direction.normalized()
    up = Vector((1, 0, 0)) if abs(d.z) > 0.9 else Vector((0, 0, 1))
    side = d.cross(up).normalized()
    norm = side.cross(d).normalized()
    # Rotate side/norm around d by roll
    cs, sn = math.cos(roll), math.sin(roll)
    s2 = side * cs + norm * sn
    n2 = -side * sn + norm * cs
    # Elongated lanceolate olive leaf (6 verts -> 4 quads/tris with slight natural arch)
    v0 = bm.verts.new(pos)
    v1L = bm.verts.new(pos + d * (length * 0.35) - s2 * (width * 0.5) + n2 * 0.004)
    v1R = bm.verts.new(pos + d * (length * 0.35) + s2 * (width * 0.5) + n2 * 0.004)
    v2L = bm.verts.new(pos + d * (length * 0.72) - s2 * (width * 0.38) + n2 * 0.002)
    v2R = bm.verts.new(pos + d * (length * 0.72) + s2 * (width * 0.38) + n2 * 0.002)
    v3 = bm.verts.new(pos + d * length - n2 * 0.005)
    bm.faces.new((v0, v1R, v1L))
    bm.faces.new((v1L, v1R, v2R, v2L))
    bm.faces.new((v2L, v2R, v3))


def make_lathe_obj(name, profile, segs, mat):
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        if r <= 0.0005:
            rings.append([bm.verts.new((0, 0, z))])
        else:
            ring = [bm.verts.new((r * math.cos(2 * math.pi * k / segs), r * math.sin(2 * math.pi * k / segs), z)) for k in range(segs)]
            rings.append(ring)
    for i in range(len(rings) - 1):
        rA, rB = rings[i], rings[i + 1]
        if len(rA) == 1 and len(rB) > 1:
            for k in range(segs):
                bm.faces.new((rA[0], rB[(k + 1) % segs], rB[k]))
        elif len(rA) > 1 and len(rB) == 1:
            for k in range(segs):
                bm.faces.new((rA[k], rA[(k + 1) % segs], rB[0]))
        elif len(rA) > 1 and len(rB) > 1:
            for k in range(segs):
                k2 = (k + 1) % segs
                bm.faces.new((rA[k], rA[k2], rB[k2], rB[k]))
    return new_obj(name, bm, mat, smooth=True)


def build_olive_tree():
    clear_scene()
    m_pot = get_mat("slot_pot", (0.78, 0.74, 0.68, 1.0), rough=0.72)
    m_soil = get_mat("slot_soil", (0.18, 0.14, 0.11, 1.0), rough=0.95)
    m_bark = get_mat("slot_bark", (0.34, 0.28, 0.22, 1.0), rough=0.88)
    m_la = get_mat("slot_leaf_a", (0.29, 0.37, 0.24, 1.0), rough=0.58)
    m_lb = get_mat("slot_leaf_b", (0.44, 0.50, 0.39, 1.0), rough=0.62)

    objs = []
    # Sculpted stoneware planter (h = 0.42 m)
    pot_prof = [
        (0.0, 0.0), (0.14, 0.0), (0.175, 0.06), (0.205, 0.18), (0.20, 0.30),
        (0.185, 0.39), (0.192, 0.42), (0.172, 0.42), (0.165, 0.36), (0.0, 0.36)
    ]
    objs.append(make_lathe_obj("Pot", pot_prof, 32, m_pot))
    objs.append(make_lathe_obj("Soil", [(0.0, 0.36), (0.165, 0.36), (0.155, 0.382), (0.0, 0.39)], 24, m_soil))

    R = random.Random(42)
    bm_bark = bmesh.new()
    bm_la = bmesh.new()
    bm_lb = bmesh.new()

    # Main gnarled trunk from z=0.37 to z=0.96
    trunk_pts = [
        Vector((0.0, 0.0, 0.36)),
        Vector((0.018, -0.012, 0.54)),
        Vector((-0.015, 0.020, 0.74)),
        Vector((0.010, 0.005, 0.94)),
    ]
    add_branch_tube(bm_bark, trunk_pts, 0.028, 0.016, segs=8)

    # 6 main branches radiating upward & outward with sub-twigs and olive leaves
    for b_idx in range(6):
        ang = (b_idx / 6.0) * 2 * math.pi + R.uniform(-0.22, 0.22)
        start_z = 0.78 + (b_idx % 3) * 0.075
        p0 = Vector((math.cos(ang) * 0.01, math.sin(ang) * 0.01, start_z))
        reach = R.uniform(0.24, 0.34)
        top_z = R.uniform(1.36, 1.64)
        p1 = p0 + Vector((math.cos(ang) * reach * 0.45, math.sin(ang) * reach * 0.45, (top_z - start_z) * 0.48))
        p2 = p0 + Vector((math.cos(ang + 0.15) * reach, math.sin(ang + 0.15) * reach, top_z - start_z))
        add_branch_tube(bm_bark, [p0, p1, p2], 0.013, 0.004, segs=6)

        # 4 secondary twigs per main branch
        for t_idx in range(4):
            u = 0.32 + t_idx * 0.21
            tp0 = p0.lerp(p1, u * 1.4) if u < 0.5 else p1.lerp(p2, (u - 0.5) * 2.0)
            tang = ang + R.uniform(-0.95, 0.95)
            tlen = R.uniform(0.14, 0.22)
            tp1 = tp0 + Vector((math.cos(tang) * tlen * 0.5, math.sin(tang) * tlen * 0.5, R.uniform(0.06, 0.14)))
            tp2 = tp0 + Vector((math.cos(tang) * tlen, math.sin(tang) * tlen, R.uniform(0.10, 0.22)))
            add_branch_tube(bm_bark, [tp0, tp1, tp2], 0.005, 0.002, segs=5)

            # Cluster 16 alternating opposite olive leaves along each twig
            for l_idx in range(16):
                lt = 0.18 + (l_idx / 15.0) * 0.82
                lp = tp0.lerp(tp1, lt * 2) if lt < 0.5 else tp1.lerp(tp2, (lt - 0.5) * 2)
                la = tang + (0.85 if l_idx % 2 == 0 else -0.85) + R.uniform(-0.3, 0.3)
                ldir = Vector((math.cos(la), math.sin(la), R.uniform(-0.35, 0.55)))
                target_bm = bm_la if (l_idx + b_idx) % 3 != 0 else bm_lb
                add_olive_leaf(target_bm, lp, ldir, length=R.uniform(0.055, 0.082), width=R.uniform(0.014, 0.020), roll=R.uniform(-0.7, 0.7))

    objs.append(new_obj("Bark", bm_bark, m_bark, smooth=True))
    objs.append(new_obj("LeavesA", bm_la, m_la, smooth=True))
    objs.append(new_obj("LeavesB", bm_lb, m_lb, smooth=True))
    export_glb("olive_tree.glb", objs)


def build_olive_vase():
    clear_scene()
    m_pot = get_mat("slot_pot", (0.34, 0.28, 0.22, 1.0), rough=0.42)
    m_bark = get_mat("slot_bark", (0.34, 0.28, 0.22, 1.0), rough=0.88)
    m_la = get_mat("slot_leaf_a", (0.29, 0.37, 0.24, 1.0), rough=0.58)
    m_lb = get_mat("slot_leaf_b", (0.44, 0.50, 0.39, 1.0), rough=0.62)

    objs = []
    vase_prof = [(0.0, 0.0), (0.065, 0.0), (0.105, 0.07), (0.11, 0.14), (0.075, 0.20), (0.045, 0.23), (0.05, 0.25), (0.04, 0.25), (0.036, 0.21), (0.0, 0.21)]
    objs.append(make_lathe_obj("Vase", vase_prof, 32, m_pot))

    R = random.Random(77)
    bm_bark, bm_la, bm_lb = bmesh.new(), bmesh.new(), bmesh.new()
    for b_idx in range(6):
        ang = (b_idx / 6.0) * 2 * math.pi + R.uniform(-0.3, 0.3)
        p0 = Vector((0, 0, 0.21))
        reach = R.uniform(0.14, 0.24)
        top_z = R.uniform(0.42, 0.56)
        p1 = Vector((math.cos(ang) * reach * 0.45, math.sin(ang) * reach * 0.45, 0.21 + (top_z - 0.21) * 0.58))
        p2 = Vector((math.cos(ang) * reach, math.sin(ang) * reach, top_z))
        add_branch_tube(bm_bark, [p0, p1, p2], 0.0045, 0.0018, segs=5)
        for l_idx in range(22):
            lt = 0.22 + (l_idx / 21.0) * 0.78
            lp = p0.lerp(p1, lt * 2) if lt < 0.5 else p1.lerp(p2, (lt - 0.5) * 2)
            la = ang + (0.9 if l_idx % 2 == 0 else -0.9) + R.uniform(-0.35, 0.35)
            ldir = Vector((math.cos(la), math.sin(la), R.uniform(-0.3, 0.6)))
            add_olive_leaf(bm_la if l_idx % 3 != 0 else bm_lb, lp, ldir, length=R.uniform(0.045, 0.068), width=R.uniform(0.013, 0.018), roll=R.uniform(-0.8, 0.8))

    objs.append(new_obj("Stems", bm_bark, m_bark, smooth=True))
    objs.append(new_obj("LeavesA", bm_la, m_la, smooth=True))
    objs.append(new_obj("LeavesB", bm_lb, m_lb, smooth=True))
    export_glb("olive_vase.glb", objs)


# =========================================================================
# 7. PETAL_LAMP.GLB (sculpted 10-petal alabaster/linen hotel chandelier head)
# =========================================================================
def build_petal_lamp():
    clear_scene()
    m_petal = get_mat("slot_opal", (0.93, 0.88, 0.79, 1.0), rough=0.68)
    m_brass = get_mat("slot_brass", (0.68, 0.53, 0.34, 1.0), rough=0.30, metal=0.88)

    objs = []
    # Antique brass central rosette hub (z=0.05..0.14)
    hub_prof = [(0.0, 0.04), (0.045, 0.045), (0.072, 0.075), (0.072, 0.105), (0.042, 0.135), (0.018, 0.15), (0.0, 0.15)]
    objs.append(make_lathe_obj("BrassHub", hub_prof, 32, m_brass))

    # 10 overlapping sculpted translucent linen/alabaster petals (2 alternating tiers!)
    n_petals = 10
    for i in range(n_petals):
        ang = (i / n_petals) * 2 * math.pi
        upper = (i % 2 == 1)
        bm = bmesh.new()
        nu, nv = 10, 14
        plen = 0.31 if not upper else 0.29
        pwid = 0.19 if not upper else 0.18
        grid = []
        for j in range(nv + 1):
            t = j / nv  # 0 hub -> 1 tip
            hw = (pwid / 2.0) * (math.sin(math.pi * (0.08 + 0.86 * t)) ** 0.72)
            row = []
            for k in range(nu + 1):
                u = (k / nu) * 2.0 - 1.0  # -1..1 across petal width
                r = 0.045 + t * plen
                # Cupped cross-section + graceful upward arch & curled tip
                cup = 0.026 * (u * u) * (hw / (pwid / 2.0))
                lift = 0.085 * (t ** 1.65) + (0.022 if upper else 0.0)
                z = 0.072 + lift + cup
                x = r
                y = u * hw
                row.append(bm.verts.new((x, y, z)))
            grid.append(row)
        for j in range(nv):
            for k in range(nu):
                bm.faces.new((grid[j][k], grid[j][k + 1], grid[j + 1][k + 1], grid[j + 1][k]))
        pet = new_obj(f"Petal_{i}", bm, m_petal, smooth=True)
        ms = pet.modifiers.new("Solidify", 'SOLIDIFY')
        ms.thickness = 0.004
        pet.rotation_euler = Euler((0, 0, ang), 'XYZ')
        objs.append(pet)

    export_glb("petal_lamp.glb", objs)


# =========================================================================
# 8. SCONCE_BRASS.GLB (Globen Juni-style antique brass + opal glass globe)
# =========================================================================
def build_sconce_brass():
    clear_scene()
    m_brass = get_mat("slot_brass", (0.72, 0.56, 0.34, 1.0), rough=0.26, metal=0.90)
    m_opal = get_mat("slot_opal", (0.98, 0.95, 0.88, 1.0), rough=0.24)

    objs = []
    # Back against +Y = 0.09 (total depth 0.18, front at -Y)
    back_y = 0.09
    # Beveled circular brass wall backplate (diameter 10 cm, facing -Y)
    plate_prof = [(0.0, 0.0), (0.050, 0.0), (0.050, 0.008), (0.044, 0.015), (0.015, 0.017), (0.0, 0.017)]
    bp = make_lathe_obj("Backplate", plate_prof, 32, m_brass)
    bp.rotation_euler = Euler((math.pi / 2, 0, 0), 'XYZ')
    bp.location = (0, back_y, 0.11)
    objs.append(bp)

    # Slender horizontal stem + vertical decorative brass rod (signature Juni silhouette)
    bm_arm = bmesh.new()
    add_branch_tube(bm_arm, [
        Vector((0, back_y - 0.014, 0.11)),
        Vector((0, back_y - 0.095, 0.11)),
        Vector((0, back_y - 0.108, 0.13)),
        Vector((0, back_y - 0.108, 0.165)),
    ], 0.007, 0.007, segs=12)
    # Lower decorative drop stem below arm
    add_branch_tube(bm_arm, [Vector((0, back_y - 0.108, 0.11)), Vector((0, back_y - 0.108, 0.02))], 0.0065, 0.0055, segs=12)
    objs.append(new_obj("BrassStem", bm_arm, m_brass, smooth=True))

    # Knurled brass socket cup
    cup = make_lathe_obj("BrassCup", [(0.0, 0.155), (0.018, 0.16), (0.024, 0.185), (0.022, 0.192), (0.0, 0.192)], 24, m_brass)
    cup.location = (0, back_y - 0.108, 0)
    objs.append(cup)

    # Smooth satin blown-glass opal globe (diameter 13 cm)
    bm_g = bmesh.new()
    bmesh.ops.create_uvsphere(bm_g, u_segments=28, v_segments=20, radius=0.066)
    bmesh.ops.translate(bm_g, vec=(0, back_y - 0.108, 0.248), verts=bm_g.verts)
    objs.append(new_obj("OpalGlobe", bm_g, m_opal, smooth=True))

    export_glb("sconce_brass.glb", objs)


# =========================================================================
# 9. CHAIR_BOUCLE.GLB (0.50 x 0.54 x 0.82 m — matches spisestue-1.webp!)
# =========================================================================
def build_chair_boucle():
    clear_scene()
    m_fab = get_mat("slot_c1", (0.88, 0.85, 0.79, 1.0), rough=0.90)
    m_wood = get_mat("slot_c2", (0.34, 0.22, 0.14, 1.0), rough=0.44)

    objs = []
    W, D, H = 0.50, 0.54, 0.82
    sh = 0.46

    # 4 gracefully splayed tapered walnut legs + under-seat frame
    for sx in (-1, 1):
        for sy_s in (-1, 1):
            objs.append(make_tapered_leg(
                f"Leg_{sx}_{sy_s}", 0.017, 0.011, sh - 0.05,
                sx * (W / 2 - 0.055), sy_s * (D / 2 - 0.065), 0, m_wood,
                rot=(-sy_s * 0.06, sx * 0.04, 0)
            ))
    objs.append(new_obj("Frame", make_box_bm(W - 0.10, D - 0.14, 0.032, 0, 0, sh - 0.085), m_wood, bevel=0.004))

    # Plump rounded bouclé seat cushion with waterfall front edge
    objs.append(make_plump_cushion("Seat", W - 0.01, D - 0.05, 0.095, 0, -0.02, sh - 0.08, m_fab, crown=0.018, pinch=0.008, seed=200))

    # Sculpted curved enveloping backrest shell (U-curved smoothly around sides, tapered softly toward top)
    bm = bmesh.new()
    nu, nv = 20, 10
    bh = H - sh + 0.09
    grid = []
    for j in range(nv + 1):
        vt = j / nv  # 0 bottom -> 1 top
        z = sh - 0.06 + vt * bh
        width_t = (W + 0.02) * (1.0 - 0.11 * vt)
        wrap = 0.105 * (1.0 - 0.25 * vt)
        lean = 0.055 * vt
        row = []
        for i in range(nu + 1):
            u = (i / nu) * 2.0 - 1.0  # -1..1
            x = u * (width_t / 2.0)
            y = D / 2 - 0.045 - wrap * (u * u) + lean
            # Soft rounded top corner dip
            z_off = -0.028 * (u * u) * (vt ** 2)
            row.append(bm.verts.new((x, y, z + z_off)))
        grid.append(row)
    for j in range(nv):
        for i in range(nu):
            bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    back = new_obj("BackShell", bm, m_fab, smooth=True, subdiv=1)
    ms = back.modifiers.new("Solidify", 'SOLIDIFY')
    ms.thickness = 0.058
    ms.offset = 0.0
    objs.append(back)

    export_glb("chair_boucle.glb", objs)


# =========================================================================
# 10. SIDEBOARD_FLUTED.GLB (1.80 x 0.44 x 0.80 m — REAL 3D half-round flutes!)
# =========================================================================
def build_sideboard_fluted():
    clear_scene()
    m_wood = get_mat("slot_c1", (0.36, 0.24, 0.16, 1.0), rough=0.45)
    m_body = get_mat("slot_c2", (0.32, 0.21, 0.14, 1.0), rough=0.48)
    m_dark = get_mat("slot_dark", (0.12, 0.10, 0.09, 1.0), rough=0.55)
    m_brass = get_mat("slot_brass", (0.72, 0.56, 0.34, 1.0), rough=0.28, metal=0.88)

    objs = []
    W, D, H = 1.80, 0.44, 0.80
    leg_h = 0.17

    # 4 splayed tapered walnut legs + subtle center support
    for sx in (-1, 1):
        for sy_s in (-1, 1):
            objs.append(make_tapered_leg(f"Leg_{sx}_{sy_s}", 0.022, 0.013, leg_h + 0.01, sx * (W / 2 - 0.08), sy_s * (D / 2 - 0.06), 0, m_body, rot=(-sy_s * 0.05, sx * 0.05, 0)))

    # Main cabinet carcass + chamfered overhanging top slab
    objs.append(new_obj("Carcass", make_box_bm(W - 0.01, D - 0.03, H - leg_h - 0.028, 0, 0.012, leg_h), m_body, bevel=0.004))
    objs.append(new_obj("TopSlab", make_box_bm(W + 0.014, D + 0.008, 0.028, 0, 0.0, H - 0.028), m_wood, bevel=0.005))

    # Dark reveal backing behind doors
    objs.append(new_obj("DoorShadow", make_box_bm(W - 0.02, 0.008, H - leg_h - 0.044, 0, -D / 2 + 0.022, leg_h + 0.008), m_dark))

    # 4 doors covered in REAL 3D half-round convex wooden flutes (14 flutes per door = 56 crisp flutes!)
    n_doors = 4
    door_w = (W - 0.03) / n_doors
    door_h = H - leg_h - 0.052
    bm_flutes = bmesh.new()
    for d_idx in range(n_doors):
        dx0 = -W / 2 + 0.015 + d_idx * door_w + 0.003
        dw = door_w - 0.006
        # Door backing slab
        bmesh.ops.create_cube(bm_flutes, size=1.0)
        verts_new = bm_flutes.verts[-8:]
        bmesh.ops.scale(bm_flutes, vec=(dw, 0.014, door_h), verts=verts_new)
        bmesh.ops.translate(bm_flutes, vec=(dx0 + dw / 2, -D / 2 + 0.015, leg_h + 0.012 + door_h / 2), verts=verts_new)
        # 14 convex half-round reeds per door (6-segment half-cylinders -> ultra low-poly yet catches real specular highlights!)
        n_reeds = 14
        rw = dw / n_reeds
        rr = rw * 0.48
        for r_idx in range(n_reeds):
            rx = dx0 + (r_idx + 0.5) * rw
            # Half-cylinder reed facing -Y (front in Three.js)
            r_bot, r_top = [], []
            z0 = leg_h + 0.014
            z1 = z0 + door_h - 0.004
            for s in range(6):
                a = math.pi + (s / 5.0) * math.pi  # pi..2pi -> sin(a) <= 0 (protruding towards -Y!)
                vx = rx + math.cos(a) * rr
                vy = -D / 2 + 0.009 + math.sin(a) * (rr * 0.85)
                r_bot.append(bm_flutes.verts.new((vx, vy, z0)))
                r_top.append(bm_flutes.verts.new((vx, vy, z1)))
            for s in range(5):
                bm_flutes.faces.new((r_bot[s], r_bot[s + 1], r_top[s + 1], r_top[s]))
    objs.append(new_obj("FlutedDoors", bm_flutes, m_wood, smooth=True))

    # Subtle brass bar pulls along top edge of doors
    for d_idx in range(n_doors):
        px = -W / 2 + 0.015 + (d_idx + 0.5) * door_w
        objs.append(new_obj(f"Pull_{d_idx}", make_box_bm(0.06, 0.012, 0.008, px, -D / 2 - 0.004, H - 0.044), m_brass, bevel=0.002))

    export_glb("sideboard_fluted.glb", objs)


# =========================================================================
# 11. LAMP_CERAMIC.GLB (0.36 x 0.36 x 0.62 m — artisan speckled ceramic + linen shade)
# =========================================================================
def build_lamp_ceramic():
    clear_scene()
    m_base = get_mat("slot_c2", (0.84, 0.80, 0.74, 1.0), rough=0.52)
    m_shade = get_mat("slot_opal", (0.93, 0.89, 0.81, 1.0), rough=0.84)
    m_brass = get_mat("slot_brass", (0.72, 0.56, 0.34, 1.0), rough=0.28, metal=0.88)

    objs = []
    # Hand-thrown bulbous stoneware ceramic base (h = 0.34 m)
    base_prof = [
        (0.0, 0.0), (0.072, 0.0), (0.115, 0.05), (0.132, 0.13), (0.125, 0.21),
        (0.088, 0.28), (0.044, 0.32), (0.042, 0.345), (0.0, 0.345)
    ]
    objs.append(make_lathe_obj("CeramicBase", base_prof, 36, m_base))
    objs.append(make_lathe_obj("BrassNeck", [(0.0, 0.345), (0.022, 0.345), (0.014, 0.37), (0.014, 0.42), (0.0, 0.42)], 24, m_brass))
    # Slightly tapered warm linen drum shade (open top/bottom, solidified)
    shade_prof = [(0.185, 0.34), (0.145, 0.60)]
    sh = make_lathe_obj("LinenShade", shade_prof, 40, m_shade)
    ms = sh.modifiers.new("Solidify", 'SOLIDIFY')
    ms.thickness = 0.005
    objs.append(sh)
    objs.append(make_lathe_obj("Finial", [(0.0, 0.60), (0.014, 0.605), (0.012, 0.625), (0.0, 0.63)], 20, m_brass))

    export_glb("lamp_ceramic.glb", objs)


# =========================================================================
# 12. GLOBE_FLUSH.GLB (0.24 x 0.24 x 0.28 m — boutique brass & opal glass globe flush mount)
# =========================================================================
def build_globe_flush():
    clear_scene()
    m_brass = get_mat("slot_brass", (0.74, 0.58, 0.34, 1.0), rough=0.25, metal=0.92)
    m_opal = get_mat("slot_opal", (0.98, 0.95, 0.88, 1.0), rough=0.18)

    objs = []
    # Brushed antique-brass flush ceiling canopy + tapered neck (top at z = 0.28)
    canopy_prof = [
        (0.0, 0.28), (0.072, 0.28), (0.072, 0.264), (0.056, 0.252),
        (0.020, 0.242), (0.018, 0.215), (0.036, 0.205), (0.036, 0.195), (0.0, 0.195)
    ]
    objs.append(make_lathe_obj("BrassCanopy", canopy_prof, 36, m_brass))
    # Hand-blown glowing opal-glass sphere (diameter 22 cm, bottom at z = 0.0)
    bm_g = bmesh.new()
    bmesh.ops.create_uvsphere(bm_g, u_segments=32, v_segments=20, radius=0.108)
    bmesh.ops.translate(bm_g, verts=bm_g.verts, vec=(0, 0, 0.108))
    objs.append(new_obj("OpalGlobe", bm_g, m_opal, smooth=True))

    export_glb("globe_flush.glb", objs)


if __name__ == "__main__":
    print(f"Building Blender 5.3 hero GLBs into {OUT_DIR} ...")
    build_sofa_hotel()
    build_armchair_hotel()
    build_bed_hotel()
    build_curtain_hotel()
    build_olive_tree()
    build_olive_vase()
    build_petal_lamp()
    build_sconce_brass()
    build_chair_boucle()
    build_sideboard_fluted()
    build_lamp_ceramic()
    build_globe_flush()
    print("ALL_HERO_GLBS_BUILT_OK")
    print("ALL_HERO_GLBS_BUILT_OK")
