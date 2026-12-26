"""Author the interactive journey sets in Blender. See JOURNEY.md."""

import math
from math import cos, sin, pi, tau, exp
from pathlib import Path
import random
import sys

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
dest = Path(argv[0]).resolve()
edited = "--edited" in argv
if edited:
    argv.remove("--edited")
for folder in ["sources", "raw"]:
    (dest / folder).mkdir(parents=True, exist_ok=True)


# Work in the viewer's Y-up coordinates. Blender's glTF exporter reverses
# this rotation, leaving a common centreline for the animation rig.
def studio(x, y, z):
    return (x, -z, y)


def mesh(name, vertices, faces, color, subdiv=1):
    data = bpy.data.meshes.new(name)
    data.from_pydata([studio(*p) for p in vertices], [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.roughness = 0.37
    # Studio shading for the editable sources. GLSL takes over on the web.
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    surface = nodes.get("Principled BSDF")
    surface.inputs["Base Color"].default_value = (*color, 1)
    surface.inputs["Roughness"].default_value = 0.31
    surface.inputs["Coat Weight"].default_value = 0.23
    surface.inputs["Coat Roughness"].default_value = 0.24
    if name in ("Lining", "Disc", "Villus", "Lobule", "Leukocyte"):
        coord = nodes.new("ShaderNodeTexCoord")
        coord.location = (-1060, 100)
        tissue = nodes.new("ShaderNodeTexNoise")
        tissue.location = (-850, 100)
        tissue.inputs["Scale"].default_value = 4.6 if name == "Lining" else 17
        tissue.inputs["Detail"].default_value = 4
        relief = nodes.new("ShaderNodeBump")
        relief.location = (-550, -150)
        relief.inputs["Strength"].default_value = 0.33
        relief.inputs["Distance"].default_value = 0.06 if name == "Lining" else 0.008
        pigment = nodes.new("ShaderNodeValToRGB")
        pigment.location = (-565, 235)
        dark, light = pigment.color_ramp.elements
        dark.position, light.position = 0.24, 0.83
        dark.color = (*[c * 0.24 for c in color], 1)
        light.color = (*color, 1)
        links.new(coord.outputs["Object"], tissue.inputs["Vector"])
        links.new(tissue.outputs["Fac"], pigment.inputs["Fac"])
        links.new(pigment.outputs["Color"], surface.inputs["Base Color"])
        links.new(tissue.outputs["Fac"], relief.inputs["Height"])
        links.new(relief.outputs["Normal"], surface.inputs["Normal"])
    data.materials.append(mat)
    for face in data.polygons:
        face.use_smooth = True
    if subdiv:
        modifier = obj.modifiers.new("Round the control cage", "SUBSURF")
        modifier.render_levels = modifier.levels = subdiv
    return obj


def lining(kind):
    # Each angular band shares vertices across its seam. The stomach is
    # asymmetric, with a broad fundus narrowing toward an outlet. Low,
    # uneven ridges on the vessel are intentionally much shallower.
    cols, rows = {
        "passage": (84, 128),
        "gastric": (116, 160),
        "villi": (64, 124),
        "vessel": (72, 134),
    }[kind]
    vertices, faces = [], []
    for j in range(rows + 1):
        z = -36 + 45 * j / rows
        for i in range(cols):
            a = tau * i / cols
            u = a + 0.066 * sin(3 * a + 0.59 * z) + 0.039 * sin(5 * a - 0.82 * z)
            if kind == "passage":
                groove = cos(8 * u + 0.85 * sin(z * 0.47) + 0.2 * sin(3 * z + 5 * a))
                r = (
                    3.42
                    + 0.58 * groove
                    + 0.18 * cos(16 * u + 0.64 * sin(z))
                    + 0.15 * cos(3 * a - z * 0.47)
                )
                r += 0.095 * sin(3.1 * z + 0.8 * sin(a * 4 + z)) + 0.11 * cos(
                    13 * a + z * 0.91
                )
                x, y = r * cos(a) * 1.03, r * sin(a) * 0.87
            elif kind == "gastric":
                s = (z + 6.2) / 15
                lumen = 2.35 + 3.28 * exp(-s * s * 1.7)
                u += 0.11 * sin(z * 0.71 + sin(a * 4)) + 0.034 * sin(a * 4 - z * 1.52)
                folds = cos(12 * u + sin(4 * a + z * 0.26))
                r = lumen * (
                    1.0
                    + 0.125 * folds
                    + 0.047 * cos(24 * u)
                    + 0.055 * sin(5 * a + 0.8 * z)
                )
                r += 0.14 * sin(3 * z + 4 * a + sin(u * 8)) + 0.074 * cos(
                    6 * z + 17 * a
                )
                x, y = r * cos(a) * 1.23 + 0.7 * sin(0.3 * z), r * sin(a) * 0.94 - 0.6
            elif kind == "villi":
                r = (
                    4.24
                    + 0.39 * cos(z * 2.35 + sin(4 * a + 0.37 * z))
                    + 0.16 * sin(a * 12 + z)
                )
                x, y = r * cos(a), r * sin(a)
            else:
                r = 4.25 + 0.13 * sin(3 * a + z * 0.83) + 0.13 * cos(7 * a - z * 0.65)
                r += (
                    0.06 * sin(19 * u + z * 0.55)
                    + 0.045 * cos(4 * z + 5 * u)
                    + 0.032 * sin(28 * a - 3 * z)
                )
                x, y = r * cos(a), r * sin(a)
            vertices.append((x, y, z))
            if j:
                k = (j - 1) * cols + i
                l = (j - 1) * cols + (i + 1) % cols
                faces.append((k, k + cols, l + cols, l))
    return mesh("Lining", vertices, faces, (0.51, 0.088, 0.053))


def lathe(name, profile, deform, cols, color, subdiv=1):
    v, f = [], []
    rings = []
    for r, h in profile:
        ring = []
        for i in range(cols if r else 1):
            ring.append(len(v))
            v.append(deform(r, h, tau * i / cols))
        if rings:
            last = rings[-1]
            for i in range(cols):
                j = (i + 1) % cols
                points = (
                    last[i % len(last)],
                    ring[i % len(ring)],
                    ring[j % len(ring)],
                    last[j % len(last)],
                )
                f.append(tuple(dict.fromkeys(points)))
        rings.append(ring)
    return mesh(name, v, f, color, subdiv)


def cells():
    def disc(r, y, a):
        wave = sin(a * 3 + 0.7) + 0.42 * cos(5 * a - 0.3)
        return (
            r * cos(a) * (1 + 0.024 * wave),
            y + 0.046 * wave * r * r,
            0.96 * r * sin(a) * (1 + 0.025 * wave),
        )

    profile = [
        (0, -0.105),
        (0.24, -0.112),
        (0.48, -0.22),
        (0.71, -0.30),
        (0.88, -0.26),
        (0.99, -0.14),
        (1.02, 0),
    ]
    lathe(
        "Disc",
        profile + [(r, -y) for r, y in profile[-2::-1]],
        disc,
        20,
        (0.57, 0.014, 0.04),
    )

    def villus(r, h, a):
        q = r * (1 + 0.085 * sin(5 * a - h * 3) + 0.08 * cos(3 * a + h * 5))
        return (q * cos(a) + 0.09 * sin(h * 3), h, 0.79 * q * sin(a) + 0.12 * h * h)

    lathe(
        "Villus",
        [
            (0, -1),
            (0.36, -0.9),
            (0.27, -0.54),
            (0.195, -0.2),
            (0.174, 0.18),
            (0.175, 0.41),
            (0.158, 0.56),
            (0.095, 0.67),
            (0, 0.704),
        ],
        villus,
        9,
        (0.78, 0.26, 0.12),
        0,
    )

    def lobule(r, h, a):
        q = r * (1 + 0.055 * cos(4 * a + h * 2) + 0.035 * cos(3 * a - 4 * h))
        return (q * cos(a), h + 0.06 * r * sin(3 * a), q * sin(a))

    def soft(t):
        return math.copysign(abs(t) ** 0.78, t)

    lathe(
        "Lobule",
        [(0, -1)]
        + [(soft(sin(pi * i / 8)), -soft(cos(pi * i / 8))) for i in range(1, 8)]
        + [(0, 1)],
        lobule,
        12,
        (0.95, 0.55, 0.18),
    )

    def leukocyte(r, h, a):
        q = (
            1
            + 0.048 * sin(11 * a + 4 * h) * r
            + 0.068 * cos(7 * a + 9 * h) * r
            + 0.043 * sin(21 * h + 4 * r * sin(a))
        )
        return (q * r * cos(a), q * h, q * r * sin(a))

    lathe(
        "Leukocyte",
        [(0, -1)]
        + [(sin(pi * i / 20), -cos(pi * i / 20)) for i in range(1, 20)]
        + [(0, 1)],
        leukocyte,
        32,
        (0.86, 0.61, 0.49),
    )


def bundle(name, paths, color, sides=6):
    # Parallel transport keeps small vessels and collagen strands from
    # twisting at inflection points.
    vs, fs = [], []
    for path in paths:
        offsets = len(vs)
        axis = Vector((0, 1, 0))
        for j, (p, r) in enumerate(path):
            v = Vector(p)
            tangent = (
                Vector(path[min(j + 1, len(path) - 1)][0])
                - Vector(path[max(j - 1, 0)][0])
            ).normalized()
            if abs(axis.dot(tangent)) > 0.99:
                axis = Vector((1, 0, 0))
            b = tangent.cross(axis).normalized()
            axis = b.cross(tangent).normalized()
            for i in range(sides):
                a = tau * i / sides
                vs.append(tuple(v + (axis * cos(a) + b * sin(a)) * r))
                if j:
                    k = offsets + (j - 1) * sides + i
                    l = offsets + (j - 1) * sides + (i + 1) % sides
                    fs.append((k, l, l + sides, k + sides))
    return mesh(name, vs, fs, color, 0)


def depot():
    rng = random.Random(372)
    strands = []
    for k in range(31):
        a = tau * rng.random()
        z0 = rng.uniform(-30, 1)
        twist = rng.uniform(-1.75, 1.75)
        for line in range(3):
            path = []
            for i in range(28):
                t = i / 27
                z = z0 + 9 * t
                u = a + t * twist + 0.039 * sin(t * 11 + k) + line * 0.018
                r = (
                    3.19
                    + 0.55 * cos(6 * t)
                    + 0.12 * sin(13 * t + k + line)
                    + 1.55 * (2 * t - 1) ** 6
                )
                path.append(
                    (
                        (r * cos(u), r * sin(u), z),
                        (0.018 + 0.01 * cos(t * 6.4)) * sin(pi * t) ** 0.35 + 0.002,
                    )
                )
            strands.append(path)
    bundle("Collagen", strands, (0.89, 0.66, 0.43), 4)
    for k, name in enumerate(["Capillary", "Venule"]):
        paths = []
        for s in range(3):
            trunk = []
            for i in range(120):
                z = 8 - i * 0.31
                a = (
                    s * tau / 3
                    + k * 0.48
                    + sin(z * 0.39 + s) * 0.56
                    + 0.048 * cos(z * 1.72)
                    + 0.25
                )
                r = 2.87 + 0.25 * sin(z * 0.78 + s)
                trunk.append(
                    ((r * cos(a), r * sin(a), z), 0.094 + 0.016 * sin(z * 2.2))
                )
                if i % 11 == 4:
                    branch = []
                    direction = rng.choice([-1, 1])
                    for j in range(17):
                        t = j / 16
                        u = a + direction * t * (0.43 + 0.12 * sin(t * 9))
                        radius = r + t * t * 2.44
                        branch.append(
                            (
                                (radius * cos(u), radius * sin(u), z - t * 2.4),
                                0.064 * (1 - t) + 0.007,
                            )
                        )
                    paths.append(branch)
            paths.append(trunk)
        bundle(name, paths, (0.41, 0.035, 0.04) if k == 0 else (0.11, 0.04, 0.14), 8)


def receptor():
    # Art-directed signalling illustration, intentionally schematic.
    helices = []
    for k in range(7):
        a = k * tau / 7 - 0.2
        path = []
        for i in range(110):
            t = i / 109
            turn = t * 43
            r = 0.64 + 0.12 * t
            p = (
                r * cos(a + 0.19 * t) + 0.148 * cos(turn),
                -1.03 + t * (2.22 + 0.24 * sin(a * 3)),
                r * sin(a + 0.19 * t) + 0.148 * sin(turn),
            )
            path.append((p, 0.103 + 0.014 * cos(2 * turn)))
        if k % 2:
            path.reverse()
        if helices:
            start = Vector(helices[-1][-1][0])
            end = Vector(path[0][0])
            loop = []
            for i in range(23):
                t = i / 22
                v = start.lerp(end, t)
                v.y += (
                    (-1 if k % 2 == 0 else 1) * (0.28 + 0.12 * sin(a * 2)) * sin(pi * t)
                )
                loop.append((tuple(v), 0.07 + 0.016 * cos(pi * t * 2)))
            helices.append(loop)
        helices.append(path)
    bundle("Helices", helices, (0.012, 0.43, 0.54), 10)
    coil = []
    for i in range(175):
        t = i / 174
        coil.append(
            (
                (
                    0.195 * cos(t * 33.28) + t * t * 0.56,
                    1.84 * t,
                    0.195 * sin(t * 33.28) + t * t * 0.21,
                ),
                0.089 + 0.012 * cos(t * 63),
            )
        )
    bundle("Ligand", [coil], (0.95, 0.49, 0.04), 10)


def bake(obj):
    # Short visibility rays darken the grooves. An unlimited sky ray
    # inside a closed chamber would make almost the whole lining black.
    data = obj.data
    attr = data.attributes.new(name="_VISIBILITY", type="FLOAT", domain="POINT")
    if obj.name != "Lining":
        attr.data.foreach_set("value", [1.0] * len(data.vertices))
        return
    tree = BVHTree.FromPolygons(
        [v.co for v in data.vertices], [p.vertices[:] for p in data.polygons]
    )
    rays = []
    for i in range(24):
        z = (i + 0.5) / 24
        r = math.sqrt(1 - z * z)
        rays.append(Vector((cos(i * 2.4) * r, sin(i * 2.4) * r, z)))
    values = []
    for v in data.vertices:
        n = v.normal
        origin = v.co + n * 0.004
        frame = n.to_track_quat("Z", "Y")
        blocked = 0
        for ray in rays:
            d = tree.ray_cast(origin, frame @ ray, 1.55)[3]
            if d is not None:
                blocked += 1 - d / 1.55
        values.append(max(0.06, 1 - 1.72 * blocked / len(rays)))
    attr.data.foreach_set("value", values)


def save_studio(kind):
    # Preview the editable, unbent sets with a moving camera in Blender.
    # At runtime the app can steer the camera independently of these keys.
    scene = bpy.context.scene
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1080
    scene.render.resolution_percentage = 100
    scene.render.fps = 30
    scene.frame_end = 181
    scene.world = bpy.data.worlds.new("Midnight")
    scene.world.color = (0.002, 0.006, 0.018)
    scene.world.node_tree.nodes.get("Background").inputs["Color"].default_value = (
        *scene.world.color,
        1,
    )
    camera_data = bpy.data.cameras.new("Tracking lens")
    camera = bpy.data.objects.new("Tracking camera", camera_data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera_data.lens = 25 if kind == "cells" else 21
    camera_data.clip_start = 0.04

    def lamp(name, energy, tone, size):
        light = bpy.data.lights.new(name, "POINT")
        light.energy, light.color, light.shadow_soft_size = energy, tone, size
        node = bpy.data.objects.new(name, light)
        scene.collection.objects.link(node)
        return node

    key = lamp("Softbox", 920, (1, 0.81, 0.71), 1.4)
    fill = lamp("Cool fill", 450, (0.49, 0.77, 1), 1)
    rim = lamp("Edge light", 1390, (1, 0.24, 0.09), 0.85)
    if kind in ("cells", "receptor"):
        rim.data.color = (0.1, 0.68, 1)
    if kind == "cells":
        for i, name in enumerate(["Disc", "Villus", "Leukocyte", "Lobule"]):
            obj = scene.objects[name]
            obj.location.x = (i - 1.5) * 2.28
            if name == "Disc":
                obj.rotation_euler.x = 0.59

    for frame in range(1, 182, 10):
        u = (frame - 1) / 180
        if kind in ("cells", "receptor"):
            a = (u - 0.5) * (0.73 if kind == "cells" else 1.6)
            radius = 7.6 if kind == "cells" else 7.25 - u * 2.52
            target = Vector((0, 0, 0 if kind == "cells" else 1.72 - 1.03 * u))
            pos = target + Vector(
                (sin(a) * radius, -cos(a) * radius, 1.47 + 0.45 * cos(5 * u))
            )
            if kind == "receptor":
                ligand = scene.objects["Ligand"]
                f = min(1, u / 0.72)
                ligand.location = (
                    0.68 * (1 - f),
                    -0.43 * (1 - f),
                    0.54 + 1.84 * (1 - f * f * (3 - 2 * f)),
                )
                ligand.rotation_euler.z = 3.7 * u
                ligand.keyframe_insert(data_path="location", frame=frame)
                ligand.keyframe_insert(data_path="rotation_euler", frame=frame)
            key.location = target + Vector((-2, -3, 3))
            fill.location = target + Vector((2.2, -1, 1))
            rim.location = target + Vector((0.4, 3, 2))
        else:
            pos = Vector((0.55 * sin(u * 5), -5 + 15 * u, 0.3 * cos(u * 6)))
            target = Vector((0.26 * cos(u * 6), pos.y + 5, -0.18))
            key.location = pos + Vector((-1, 3, 1.7))
            fill.location = pos + Vector((1.4, 1, 0.45))
            rim.location = pos + Vector((0.35, 10, -0.44))
        camera.location = pos
        camera.rotation_euler = (target - pos).to_track_quat("-Z", "Y").to_euler()
        camera.keyframe_insert(data_path="rotation_euler", frame=frame)
        for obj in (camera, key, fill, rim):
            obj.keyframe_insert(data_path="location", frame=frame)
    scene.frame_set(1)
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            view = area.spaces.active
            view.region_3d.view_perspective = "CAMERA"
            view.shading.color_type = "MATERIAL"
            view.overlay.show_overlays = False
    bpy.ops.wm.save_as_mainfile(
        filepath=str(dest / "sources" / (kind + ".blend")), compress=True
    )


def export(kind):
    if edited:
        bpy.ops.wm.open_mainfile(
            filepath=str(dest / "sources" / (kind + ".blend")), use_scripts=False
        )
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        if kind in ["vessel", "villi", "passage", "gastric"]:
            lining(kind)
        else:
            {"cells": cells, "depot": depot, "receptor": receptor}[kind]()
        bpy.context.preferences.filepaths.save_version = 0
        save_studio(kind)
    # Keep the web meshes in common local space for instancing and seeking.
    for obj in list(bpy.context.scene.objects):
        if obj.type != "MESH":
            bpy.data.objects.remove(obj, do_unlink=True)
            continue
        obj.animation_data_clear()
        obj.location = (0, 0, 0)
        obj.rotation_euler = (0, 0, 0)
        obj.scale = (1, 1, 1)
    bpy.context.view_layer.update()
    for obj in list(bpy.context.scene.objects):
        bpy.context.view_layer.objects.active = obj
        for modifier in list(obj.modifiers):
            bpy.ops.object.modifier_apply(modifier=modifier.name)
        bake(obj)
        print(kind, obj.name, len(obj.data.vertices), flush=True)
    bpy.ops.export_scene.gltf(
        filepath=str(dest / "raw" / (kind + ".glb")),
        export_format="GLB",
        export_attributes=True,
        export_materials="NONE",
        export_animations=False,
        export_texcoords=False,
        export_yup=True,
        export_copyright="Kinetiq, MIT",
    )


for stage in argv[1:] or [
    "cells",
    "depot",
    "receptor",
    "gastric",
    "passage",
    "villi",
    "vessel",
]:
    export(stage)
