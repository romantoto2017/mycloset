"""Renderiza el maniquí de MyCloset (hombre o mujer) en un cuarto blanco con reflector cenital.

Malla, targets y rig: MakeHuman / MPFB2, CC0 1.0 (ver assets/LICENSE.ASSETS.md).
Uso:  python render.py male|female [--samples 128] [--scale 1.0] [--out DIR]
Salida: lit.webp, dark.webp, shade.webp, anchors.json
"""
import argparse, gzip, json, math, pathlib, tempfile
from collections import defaultdict

import bpy  # antes que bmesh: bmesh solo existe después de importar bpy
import bmesh
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
ASSETS = HERE / "assets"
W, H = 1080, 1920
ARM_ANGLE = 30.0  # grados desde la vertical; la silueta guía de la cámara usa el mismo ángulo
LEG_ANGLE = 3.5


def obj_to_blender(v):
    # OBJ de MakeHuman: y arriba, decímetros. Blender: z arriba, metros, mirando a -Y.
    return np.stack([v[:, 0], -v[:, 2], v[:, 1]], axis=1) * 0.1


def load_base():
    verts, groups, cur = [], defaultdict(list), None
    for line in open(ASSETS / "base.obj"):
        if line.startswith("v "):
            verts.append([float(x) for x in line.split()[1:4]])
        elif line.startswith("g "):
            cur = line.split()[1]
        elif line.startswith("f "):
            groups[cur].append([int(p.split("/")[0]) - 1 for p in line.split()[1:]])
    return np.array(verts), groups


def apply_targets(v, gender):
    out = v.copy()
    for eth in ("african", "asian", "caucasian"):  # mezcla neutra, como el default de MakeHuman
        for line in gzip.open(ASSETS / f"{eth}-{gender}-young.target.gz", "rt"):
            if line.startswith("#") or not line.strip():
                continue
            i, dx, dy, dz = line.split()
            out[int(i)] += np.array([float(dx), float(dy), float(dz)]) / 3.0
    return out


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def build_body(vb, groups):
    mesh = bpy.data.meshes.new("body")
    mesh.from_pydata([tuple(p) for p in vb], [], groups["body"])
    obj = bpy.data.objects.new("body", mesh)
    bpy.context.scene.collection.objects.link(obj)
    # Cerrar huecos (ojos, boca): el maniquí es una superficie continua.
    bm = bmesh.new()
    bm.from_mesh(mesh)
    boundary = [e for e in bm.edges if e.is_boundary]
    bmesh.ops.holes_fill(bm, edges=boundary, sides=0)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    return obj


def bone_point(spec, vb, group_verts):
    s = spec["strategy"]
    if s == "CUBE":
        return Vector(vb[group_verts[spec["cube_name"]]].mean(axis=0))
    if s == "VERTEX":
        return Vector(vb[spec["vertex_index"]])
    if s == "MEAN":
        return Vector(vb[spec["vertex_indices"]].mean(axis=0))
    raise ValueError(s)


def build_rig(body, vb, groups):
    rig = json.load(open(ASSETS / "rig.default.json"))
    weights = json.load(open(ASSETS / "weights.default.json"))["weights"]
    group_verts = {g: sorted({i for f in fs for i in f}) for g, fs in groups.items()}

    arm_data = bpy.data.armatures.new("rig")
    arm = bpy.data.objects.new("rig", arm_data)
    bpy.context.scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    for name, b in rig.items():
        eb = arm_data.edit_bones.new(name)
        eb.head = bone_point(b["head"], vb, group_verts)
        eb.tail = bone_point(b["tail"], vb, group_verts)
        if (eb.tail - eb.head).length < 1e-5:
            eb.tail = eb.head + Vector((0, 0, 0.01))
        eb.roll = b.get("roll", 0.0)
    for name, b in rig.items():
        if b.get("parent"):
            arm_data.edit_bones[name].parent = arm_data.edit_bones[b["parent"]]
    bpy.ops.object.mode_set(mode="OBJECT")

    for bone, pairs in weights.items():
        vg = body.vertex_groups.new(name=bone)
        for i, w in pairs:
            vg.add([i], w, "REPLACE")
    mod = body.modifiers.new("armature", "ARMATURE")
    mod.object = arm
    return arm


def rotate_bone(arm, name, axis, degrees):
    """Rota un hueso en espacio de armature alrededor de su cabeza."""
    pb = arm.pose.bones[name]
    h = pb.head.copy()
    R = Matrix.Rotation(math.radians(degrees), 4, axis)
    pb.matrix = Matrix.Translation(h) @ R @ Matrix.Translation(-h) @ pb.matrix
    bpy.context.view_layer.update()


def side_angle(arm, a, b):
    pa, pb_ = arm.pose.bones[a].head, arm.pose.bones[b].head
    d = pb_ - pa
    return math.degrees(math.atan2(abs(d.x), abs(d.z)))


def pose(arm):
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="POSE")
    for side, sign in (("L", 1), ("R", -1)):
        cur = side_angle(arm, f"upperarm01.{side}", f"wrist.{side}")
        rotate_bone(arm, f"upperarm01.{side}", "Y", sign * (cur - ARM_ANGLE))
        cur = side_angle(arm, f"upperleg01.{side}", f"foot.{side}")
        rotate_bone(arm, f"upperleg01.{side}", "Y", sign * (cur - LEG_ANGLE))
        # El pie vuelve a apoyar plano.
        rotate_bone(arm, f"foot.{side}", "Y", -sign * (cur - LEG_ANGLE))
    bpy.ops.object.mode_set(mode="OBJECT")


def apply_armature(body):
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.modifier_apply(modifier="armature")


HEAD_BONES = ("head", "jaw", "eye.", "eyelid", "tongue", "levator", "oris", "temporalis", "risorius",
              "orbicularis", "special", "oculi", "nose", "cheek", "mylohyoid")


def egghead(body, skull_base_z):
    """Cabeza de maniquí: un óvalo liso, pieza aparte que encastra en el cuello (como las cabezas
    desmontables reales). La cabeza humana original se esconde dentro del óvalo.
    Devuelve (centro, radios) del óvalo; además alisa los pezones."""
    me = body.data
    co = np.array([v.co[:] for v in me.vertices])
    used = np.zeros(len(co), bool)
    used[[i for p in me.polygons for i in p.vertices]] = True
    head_groups = {vg.index for vg in body.vertex_groups if vg.name.startswith(HEAD_BONES)}
    w = np.zeros(len(co))
    for v in me.vertices:
        w[v.index] = min(1.0, sum(g.weight for g in v.groups if g.group in head_groups))

    top = co[used, 2].max()
    upper = co[used & (w > 0.5) & (co[:, 2] > skull_base_z)]
    rz = 0.114
    c = np.array([0.0, np.median(upper[:, 1]) - 0.004, top - rz + 0.004])
    rx = (np.percentile(upper[:, 0], 98) - np.percentile(upper[:, 0], 2)) / 2 * 0.80
    ry = (np.percentile(upper[:, 1], 98) - np.percentile(upper[:, 1], 2)) / 2 * 0.97
    r = np.array([rx, ry, rz])

    # Todo lo que asome fuera del óvalo (por encima de su base) se mete adentro.
    d = co - c
    e = np.sqrt(((d / r) ** 2).sum(axis=1))
    inside_span = used & (co[:, 2] > c[2] - rz * 0.92) & (np.abs(co[:, 0]) < rx * 1.6)
    out = inside_span & (e > 0.96)
    co[out] = c + d[out] / e[out][:, None] * 0.96

    # Pecho de fibra de vidrio: sin pezones (relajación local, el volumen queda).
    edges = np.array([ed.vertices[:] for ed in me.edges])
    deg = np.bincount(edges.ravel(), minlength=len(co)).astype(float)
    tips = np.zeros(len(co), bool)
    for side in ("L", "R"):
        vg = body.vertex_groups.get(f"breast.{side}")
        if vg is None:
            continue
        bw = np.zeros(len(co))
        for v in me.vertices:
            for g in v.groups:
                if g.group == vg.index:
                    bw[v.index] = g.weight
        if bw.max() > 0:
            front = co[:, 1] < np.percentile(co[bw > 0.5, 1], 30)
            tips |= used & (bw > 0.5) & front
    for _ in range(25):
        acc = np.zeros_like(co)
        np.add.at(acc, edges[:, 0], co[edges[:, 1]])
        np.add.at(acc, edges[:, 1], co[edges[:, 0]])
        co[tips] = co[tips] * 0.5 + (acc / np.maximum(deg, 1)[:, None])[tips] * 0.5

    for i in np.nonzero(out | tips)[0]:
        me.vertices[i].co = co[i]
    return c, r


def add_egg(body, c, r):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=1.0)
    egg = bpy.context.active_object
    egg.name = "head"
    egg.scale = tuple(r)
    egg.location = tuple(Vector(c) + body.location)
    for p in egg.data.polygons:
        p.use_smooth = True
    return egg


def finish_surface(body, skull_base_z):
    c, r = egghead(body, skull_base_z)
    sm = body.modifiers.new("smooth_all", "LAPLACIANSMOOTH")
    sm.iterations = 4
    sm.lambda_factor = 0.5
    sub = body.modifiers.new("subsurf", "SUBSURF")
    sub.levels = sub.render_levels = 2
    return add_egg(body, c, r)


def body_bounds(body):
    pts = np.array([body.matrix_world @ v.co for v in body.data.vertices if v.select or True])
    used = {i for p in body.data.polygons for i in p.vertices}
    pts = pts[sorted(used)]
    return pts


def material_fiberglass():
    m = bpy.data.materials.new("fiberglass")
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (0.86, 0.85, 0.82, 1)
    p.inputs["Roughness"].default_value = 0.42
    if "Subsurface Weight" in p.inputs:
        p.inputs["Subsurface Weight"].default_value = 0.03
        p.inputs["Subsurface Radius"].default_value = (0.05, 0.05, 0.05)
    if "Coat Weight" in p.inputs:
        p.inputs["Coat Weight"].default_value = 0.15
        p.inputs["Coat Roughness"].default_value = 0.3
    return m


def material_room():
    m = bpy.data.materials.new("room")
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (0.82, 0.81, 0.78, 1)
    p.inputs["Roughness"].default_value = 0.95
    return m


def build_room():
    """Ciclorama: piso que se curva en pared, sin esquina visible."""
    prof = []
    r, wall_y = 1.2, 2.2
    for y in np.linspace(-12, wall_y - r, 20):
        prof.append((y, 0.0))
    for t in np.linspace(0, math.pi / 2, 24)[1:]:
        prof.append((wall_y - r + r * math.sin(t), r - r * math.cos(t)))
    for z in np.linspace(r, 8, 10)[1:]:
        prof.append((wall_y, z))
    xs = (-10, 10)
    verts = [(x, y, z) for x in xs for (y, z) in prof]
    n = len(prof)
    faces = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]
    mesh = bpy.data.meshes.new("room")
    mesh.from_pydata(verts, [], faces)
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new("room", mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(material_room())
    return obj


def setup_scene(samples, scale):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sc.render.resolution_percentage = int(scale * 100)
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "None"
    sc.cycles.max_bounces = 6

    cam_data = bpy.data.cameras.new("cam")
    cam_data.sensor_fit = "VERTICAL"
    cam_data.sensor_height = 24
    cam_data.lens = 92
    cam = bpy.data.objects.new("cam", cam_data)
    sc.collection.objects.link(cam)
    cam.location = (0, -8.0, 0.92)
    cam.rotation_euler = (math.radians(89.0), 0, 0)
    sc.camera = cam

    spot_data = bpy.data.lights.new("spot", "SPOT")
    spot_data.energy = 2600
    spot_data.spot_size = math.radians(34)
    spot_data.spot_blend = 0.35
    spot_data.shadow_soft_size = 0.3
    spot = bpy.data.objects.new("spot", spot_data)
    sc.collection.objects.link(spot)
    spot.location = (0, -0.9, 3.4)
    spot.rotation_euler = (math.radians(15), 0, 0)

    world = bpy.data.worlds.new("world")
    world.use_nodes = True
    sc.world = world
    bpy.context.view_layer.update()  # sin esto matrix_world de la cámara sigue en identidad
    return spot, world


def set_ambient(world, strength):
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (1, 1, 1, 1)
    bg.inputs["Strength"].default_value = strength


def render_to(path_png):
    bpy.context.scene.render.filepath = str(path_png)
    bpy.ops.render.render(write_still=True)


def project(p):
    sc = bpy.context.scene
    c = world_to_camera_view(sc, sc.camera, Vector(p))
    return [round(c.x * W, 1), round((1 - c.y) * H, 1)]


def compute_anchors(arm, body, shift):
    def bh(name, end="head"):
        pb = arm.pose.bones[name]
        return arm.matrix_world @ getattr(pb, end) + shift

    head_c = (bh("head") + bh("head", "tail")) / 2
    pairs = {  # nombre -> (punto .L del maniquí, punto .R del maniquí)
        "shoulder": (bh("upperarm01.L"), bh("upperarm01.R")),
        "hip": (bh("upperleg01.L"), bh("upperleg01.R")),
        "wrist": (bh("wrist.L"), bh("wrist.R")),
        "knee": (bh("lowerleg01.L"), bh("lowerleg01.R")),
        "ankle": (bh("foot.L"), bh("foot.R")),
        "foot": (bh("foot.L", "tail"), bh("foot.R", "tail")),
    }
    pts = {
        "head": project(head_c),
        "neck": project(bh("neck01")),
        "chest": project(bh("spine02")),
        "waist": project(bh("spine04")),
    }
    # L/R = izquierda/derecha de la IMAGEN (lo que ve quien usa la app).
    for k, (a, b) in pairs.items():
        pa, pb = project(a), project(b)
        left, right = (pa, pb) if pa[0] < pb[0] else (pb, pa)
        pts[k + "L"], pts[k + "R"] = left, right

    # Anchos del torso a la altura de hombros, cintura y cadera: corte horizontal de la malla,
    # quedándose con la pieza que contiene el eje del cuerpo (los brazos quedan separados por aire).
    used = sorted({i for p in body.data.polygons for i in p.vertices})
    world = np.array([(body.matrix_world @ body.data.vertices[i].co)[:] for i in used])

    def width_at(z, band=0.012, gap=0.025):
        xs = np.sort(world[np.abs(world[:, 2] - z) < band, 0])
        if len(xs) == 0:
            return 0.0
        splits = np.nonzero(np.diff(xs) > gap)[0]
        bounds = np.split(xs, splits + 1)
        center = min(bounds, key=lambda b: 0 if b[0] <= 0 <= b[-1] else min(abs(b[0]), abs(b[-1])))
        y0 = float(world[:, 1].mean())
        left, right = project((center[0], y0, z)), project((center[-1], y0, z))
        return round(right[0] - left[0], 1)

    widths = {
        "shoulders": width_at(((bh("upperarm01.L") + bh("upperarm01.R")) / 2).z),
        "waist": width_at(bh("spine04").z),
        "hips": width_at(((bh("upperleg01.L") + bh("upperleg01.R")) / 2).z),
    }
    return {"width": W, "height": H, "points": pts, "widths": widths, "armAngleDeg": ARM_ANGLE}


def to_webp(png, webp, gray=False):
    im = Image.open(png).convert("RGB")
    if gray:
        im = im.convert("L")
    im.save(webp, "WEBP", quality=85, method=6)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("gender", choices=["male", "female"])
    ap.add_argument("--samples", type=int, default=128)
    ap.add_argument("--scale", type=float, default=1.0)
    ap.add_argument("--out", default=str(HERE.parents[1] / "public" / "mannequin"))
    ap.add_argument("--only", default="lit,dark,shade")
    a = ap.parse_args()
    out = pathlib.Path(a.out) / a.gender
    out.mkdir(parents=True, exist_ok=True)

    reset_scene()
    v, groups = load_base()
    vb = obj_to_blender(apply_targets(v, a.gender))
    body = build_body(vb, groups)
    arm = build_rig(body, vb, groups)
    pose(arm)
    apply_armature(body)

    used = sorted({i for p in body.data.polygons for i in p.vertices})
    zmin = min(body.data.vertices[i].co.z for i in used)
    shift = Vector((0, 0, -zmin))
    body.location = shift
    bpy.context.view_layer.update()

    spot, world = setup_scene(a.samples, a.scale)
    build_room()
    anchors = compute_anchors(arm, body, shift)
    skull_base_z = (arm.matrix_world @ arm.pose.bones["head"].head).z  # en coords del mesh (antes del shift)
    (out / "anchors.json").write_text(json.dumps(anchors, indent=1))
    bpy.data.objects.remove(arm)

    egg = finish_surface(body, skull_base_z)
    mat = material_fiberglass()
    body.data.materials.append(mat)
    egg.data.materials.append(mat)

    tmp = pathlib.Path(tempfile.mkdtemp())
    only = a.only.split(",")
    if "lit" in only:
        set_ambient(world, 0.035)
        spot.hide_render = False
        render_to(tmp / "lit.png")
        to_webp(tmp / "lit.png", out / "lit.webp")
    if "dark" in only:
        set_ambient(world, 0.07)  # penumbra: la silueta apenas se adivina
        spot.hide_render = True
        render_to(tmp / "dark.png")
        to_webp(tmp / "dark.png", out / "dark.webp")
    if "shade" in only:
        # Mapa de luz: todo blanco difuso, solo luminancia. Las prendas se multiplican por esto.
        spot.hide_render = False
        set_ambient(world, 0.035)
        white = bpy.data.materials.new("white")
        white.use_nodes = True
        white.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 1.0
        bpy.context.view_layer.material_override = white
        render_to(tmp / "shade.png")
        bpy.context.view_layer.material_override = None
        to_webp(tmp / "shade.png", out / "shade.webp", gray=True)
    print("listo", out)


if __name__ == "__main__":
    main()
