"""Kinetiq stylized microscopy dioramas. Run offline using Blender's bpy.

python scripts/build_micro.py /tmp/studio [Brain ...]
node scripts/pack_micro.mjs /tmp/studio/raw src/micro-models

Topology references (illustrative, different scales, no drug-specific binding):
https://histology.leeds.ac.uk/home/digestive/liver_hepatocyte/
https://histology.leeds.ac.uk/home/digestive/pancreas/
https://histology.leeds.ac.uk/home/tissue_types/nerves/nerves_synapses/
https://histology.leeds.ac.uk/home/urinary/nephron/
https://histology.leeds.ac.uk/home/respiratory/respiratory/
https://histology.leeds.ac.uk/home/tissue_types/muscle/muscle_sarcomere/
"""

from pathlib import Path
from math import pi, tau, sin, cos, sqrt
from random import seed, random, uniform
import sys
import bpy
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree

points, faces, pigments, phases = [], [], [], []
# Base palettes in build order. Web lighting and emissive patterns live in micro.ts.
CORAL, AMBER, BLUE, VIOLET, CRIMSON, CYAN, PEARL, MUSCLE = range(8)


def ring(coords, tone, phase, previous):
    start = len(points)
    for x, y, z in coords:
        points.append((x, -z, y))
        pigments.append(tone)
        phases.append(phase)
    if previous:
        n = len(points) - start
        for i in range(n):
            a, b = start + i, start + (i + 1) % n
            faces.append((a - n, b - n, b, a))


def orb(center, r, tone, n=10, squareness=1, start=-pi / 2, end=pi / 2, phase=None):
    center = V(center)
    rx, ry, rz = (r, r, r) if isinstance(r, (float, int)) else r
    m = n // 2 + 1
    ph = random() if phase is None else phase

    def shape(x):
        return (1 if x > 0 else -1) * abs(x) ** squareness

    for i in range(m + 1):
        a = max(-1.567, min(1.567, start + (end - start) * i / m))
        coords = []
        for j in range(n):
            b = tau * j / n
            f = (
                1
                + 0.05 * sin(4 * b + ph * 8) * cos(a) ** 2
                + 0.024 * cos(9 * a + 2 * b) * cos(a)
            )
            coords.append(
                center
                + V(
                    (
                        rx * shape(cos(a) * cos(b)),
                        ry * shape(cos(a) * sin(b)),
                        rz * shape(sin(a)),
                    )
                )
                * f
            )
        ring(coords, tone, ph, i)


def tube(path, r, tone, n=7, phase=0, span=1):
    path = list(map(V, path))
    normal = None
    for i, p in enumerate(path):
        t = i / (len(path) - 1)
        direction = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        if normal is None:
            normal = direction.orthogonal()
        side = direction.cross(normal).normalized()
        normal = side.cross(direction)
        radius = r(t) if callable(r) else r
        ring(
            [
                p + radius * (normal * cos(tau * j / n) + side * sin(tau * j / n))
                for j in range(n)
            ],
            tone,
            phase + span * t,
            i,
        )


def curve(func, count, r, tone, n=7, **options):
    tube([func(i / count) for i in range(count + 1)], r, tone, n, **options)


def polar(angle, r, z):
    return V((r * cos(angle), r * sin(angle), z))


def liver():
    # Branching plates of hepatocytes, with sinusoids draining toward a central vein.
    for i in range(13):

        def axis(t):
            return (
                i * tau / 13
                + 0.14 * sin(t * 8 + i * 0.44)
                + 0.026 * sin(t * 24 - i * 0.34)
            )

        def depth(t):
            return -0.13 - 0.57 * t + 0.21 * sin(6 * t + i * 0.45)

        curve(
            lambda t: polar(axis(t), 0.32 + 5 * t, depth(t)),
            24,
            lambda t: 0.079 + 0.037 * t,
            CRIMSON,
            8,
            phase=1,
            span=-1,
        )
        curve(
            lambda t: polar(
                axis(t * 0.40 + 0.104) + 0.24 * sin(pi * t) * sin(i * 3.8),
                0.84 + t * 2.0,
                depth(t * 0.40 + 0.104) + 0.094 * sin(pi * t),
            ),
            13,
            lambda t: 0.049 - 0.018 * t,
            CRIMSON,
            6,
            phase=0.82,
            span=-0.48,
        )
        for j in range(9):
            t = (j + random() * 0.37) / 9
            r = 0.59 + t * 5.38
            count = 1 + int(r * 0.82)
            for k in range(count):
                a = axis(t) + tau * (0.5 + k) / count / 13
                p = polar(
                    a + uniform(-0.038, 0.038),
                    r,
                    depth(t) - 0.127 + uniform(-0.17, 0.17),
                )
                s = min(0.345, 0.22 + 0.135 * t + 0.044 * j) * uniform(0.86, 1.15)
                orb(
                    p,
                    (s, s, s * 1.05),
                    CORAL if (j + i) % 4 else AMBER,
                    10 if j < 3 else 8 if j < 6 else 6,
                    uniform(0.64, 0.87),
                )
                if j < 5:
                    orb(
                        p + V((uniform(-0.06, 0.07), uniform(-0.05, 0.04), s * 0.89)),
                        (0.097, 0.11, 0.069),
                        VIOLET,
                        8,
                    )
    # Cut rim of the venule.
    tube([(0, 0, z) for z in [-2, -0.35, -0.15, 0, 0.04]], 0.32, CRIMSON, 38)
    curve(
        lambda t: polar(t * tau, 0.32, 0.05 + 0.025 * sin(4 * tau * t)),
        40,
        0.048,
        CORAL,
        9,
    )


def brain():
    # An arbor with tapering branches, spines and axon-like projections.
    def neuron(c, scale, tone, offset, hero):
        c = V(c)
        orb(c, scale * 0.38, tone, 22 if hero else 12)
        if hero:
            orb(c + V((0.045, 0.01, 0.261)), (0.24, 0.23, 0.145), VIOLET, 18)

        def branch(p, a, length, r, d, phase, z):
            delta = uniform(-0.32, 0.32)
            path = [
                p
                + polar(
                    a + delta * t + 0.09 * sin(8 * t),
                    length * t,
                    z * t + 0.067 * sin(9 * t),
                )
                for t in (j / 11 for j in range(12))
            ]
            tube(
                path,
                lambda t: r * (0.42 + 0.58 * (1 - t) ** 3),
                tone,
                9 if d == 2 else 6,
                phase,
                length / 5.5,
            )
            if d and hero:
                for j in [4, 8]:
                    sign = 1 if j == 4 else -1
                    tip = path[j] + polar(a + 1.3 * sign, 0.10, 0.09)
                    tube([path[j], tip], 0.019, tone, 5)
                    orb(tip, 0.038, tone, 6)
            if d:
                # Rounded branch points seal the radiating daughter branches.
                orb(path[-1], 0.51 * r, tone, 8, phase=phase + length / 5.5)
                for sign in (-1, 1):
                    branch(
                        path[-1],
                        a + delta + sign * uniform(0.26, 0.69),
                        length * uniform(0.65, 1.21),
                        r * 0.51,
                        d - 1,
                        phase + length / 5.5,
                        z * 0.5,
                    )
            else:
                orb(path[-1], 0.045 * scale, tone, 6, phase=phase + length / 5.5)

        for i in range(8 if hero else 5):
            a = i * tau / (8 if hero else 5) + offset + uniform(-0.19, 0.19)
            branch(
                c + polar(a, 0.19 * scale, 0),
                a,
                scale * uniform(0.86, 1.46),
                0.19 * scale,
                2 if hero else 1,
                0,
                uniform(-0.65, 0.54),
            )

    neuron((0, 0, 0.04), 1, CYAN, 0.12, True)
    for i in range(9):
        neuron(
            polar(i * tau / 9 + 0.4, uniform(2.8, 6.2), uniform(-4.3, -2.2)),
            1.64,
            VIOLET if i % 2 else BLUE,
            i,
            False,
        )


def kidneys():
    # Loops of a glomerular capillary tuft inside a cutaway capsule.
    orb((0, 0, 0), 1.46, PEARL, 48, start=-1.57, end=0.24)
    curve(lambda t: polar(t * tau, 1.41, 0.35), 60, 0.065, CYAN, 9)
    for i in range(6):
        a = i * tau / 6

        def tuft(t):
            v = t * tau * (3.14 + 0.32 * sin(i * 7.3)) + 2.13 * i
            return polar(
                a + 0.52 * cos(v) + 0.26 * sin(v * 1.32 + i),
                (0.61 + 0.42 * sin(v)) * (1.0 - 0.42 * t * t),
                -0.44 + 1.18 * t + 0.25 * cos(v + 1.45 * i),
            )

        curve(
            tuft,
            92,
            lambda t: 0.124 + 0.012 * sin(t * 61 + i * 3.5),
            CRIMSON if i % 2 else CORAL,
            10,
        )
        # Tuck each end into the central vascular pole.
        for end in (0, 1):
            tip = tuft(end)
            center = V((0, 0.09, 0.22))
            tube(
                [tip, tip.lerp(center, 0.48) + V((0, 0.06, 0.12)), center],
                0.116,
                CRIMSON,
                8,
            )
            orb(tip, 0.128, CRIMSON if i % 2 else CORAL, 10, phase=0.5)
        for j in range(8):
            p = tuft((j + 0.7) / 8) + V((0.035, 0, 0.13))
            orb(p, (0.1, 0.08, 0.051), VIOLET, 8)
    for i in [-1, 1]:
        curve(
            lambda t: (
                0.06 * i + 1.7 * t + 0.43 * sin(t * 7) * i,
                0.11 + 5.5 * t,
                0.22 + 0.47 * (1.0 - (1.0 - t) ** 12) + 0.45 * sin(t * 4) - 0.9 * t,
            ),
            32,
            0.18 + i * 0.029,
            CRIMSON,
            11,
        )
    for i in range(8):
        curve(
            lambda t: polar(
                i * tau / 8 + 0.28 * sin(9 * t + i),
                1.34 + t * 5.22 + 0.37 * cos(24 * t),
                -0.82 + 0.81 * sin(12 * t + i) - t * t * 2.0,
            ),
            56,
            0.35,
            BLUE if i % 2 else PEARL,
            11,
        )


def pancreas():
    # Light-staining islet in a field of compact, darker acini.
    for i in range(72):
        a = i * 2.39996
        r = sqrt(i / 72) * 1.42
        p = polar(a, r, 0.69 * sqrt(1 - (r / 1.5) ** 2) + uniform(-0.19, 0.11))
        orb(p, uniform(0.18, 0.26), AMBER if i % 4 else PEARL, 12, 0.85)
        orb(p + V((0.024, 0.01, 0.181)), (0.086, 0.087, 0.055), CORAL, 8)
    for i in range(3):
        curve(
            lambda t: polar(
                t * 4.25 + i * tau / 3 + 0.18 * sin(18 * t + i),
                1.66 - 1.33 * t + 0.12 * sin(13 * t),
                -1.22 + 2.05 * sin(t * 1.87) + 0.14 * sin(t * 24 + i) - 0.34 * t**12,
            ),
            48,
            0.057,
            CRIMSON,
            7,
        )
    for i in range(59):
        p = polar(i * 2.39996, sqrt(3.76 + i * 0.38), uniform(-1, -0.29))
        for j in range(6):
            orb(
                p + polar(j * tau / 6 + i, 0.39, uniform(-0.2, 0.19)),
                (0.31, 0.32, 0.39),
                VIOLET if i % 3 else BLUE,
                8 if i < 24 else 6,
            )


def heart():
    # Branching cardiac cells with bands, dark junctions and central nuclei.
    for i in range(-8, 9):
        z = -0.14 * abs(i) ** 1.18

        def pos(t, offset=0):
            x = t * 13 - 6.5
            return V(
                (
                    x,
                    0.43 * x + i * 0.77 + 0.12 * sin(i + x * 1.4) + offset,
                    z + 0.14 * cos(10 * t + i * 0.72),
                )
            )

        curve(
            pos,
            66,
            lambda t: 0.341 + 0.031 * cos(t * 31 + i),
            MUSCLE,
            12 if abs(i) < 5 else 8,
        )
        for j in range(3):
            t = (j + uniform(0.22, 0.75)) / 3
            orb(pos(t) + V((0, 0.01, 0.31)), (0.211, 0.107, 0.083), VIOLET, 10)
        curve(
            lambda t: pos(t, 0.38)
            + V((0, 0.079 * sin(17 * t), 0.27 + 0.044 * cos(31 * t))),
            43,
            0.058,
            CRIMSON,
            7,
        )
        if i % 2 == 0:
            t0 = uniform(0.23, 0.55)
            curve(
                lambda t: pos(t0 + t * 0.18, 0.77 * (3 - 2 * t) * t * t)
                + V((0, 0, 0.094 * sin(t * pi))),
                28,
                lambda t: 0.20 + 0.07 * cos(t * pi) ** 2,
                MUSCLE,
                10,
                phase=t0,
                span=0.18,
            )
    for i in [-1, 1]:
        curve(
            lambda t: (14 * t - 7, i * 2.56 - 1.56 * t, 1.25 + 0.23 * sin(8 * t)),
            32,
            0.112,
            CRIMSON,
            9,
        )


def lungs():
    # Distal airway and alveolar clusters with capillary networks.
    for i in range(8):
        c = polar(i * 2.4, 0 if i == 0 else 3.3, -2.17 if i else 0)
        curve(
            lambda t: c
            + V((1.72 * t + 0.24 * sin(t * 7), 5.5 * t, -0.25 + 0.49 * sin(t * 4))),
            30,
            lambda t: 0.31 + 0.09 * t,
            PEARL,
            12,
        )
        for j in range(13):
            r = uniform(0.39, 0.52)
            p = c + polar(
                j * 2.39996 + i,
                sqrt(j * 0.145),
                0.54 - j * 0.058 + uniform(-0.13, 0.09),
            )
            orb(p, r, PEARL if j % 3 else CORAL, 16 if i == 0 else 10)
            if i == 0:
                for k in range(3):
                    a = j + k * tau / 3 + uniform(-0.71, 0.71)

                    def vessel(t):
                        b = t * pi * 1.14 - 0.32
                        return p + polar(
                            a + 0.33 * sin(16 * t + j),
                            r * cos(b),
                            r * sin(b) - 0.04 * sin(t * pi) - 0.063 * cos(j + k),
                        )

                    curve(vessel, 22, 0.028, CRIMSON if (j + k) % 3 else BLUE, 6)


def export(name, build):
    seed(482)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for array in [points, faces, pigments, phases]:
        array.clear()
    build()
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces, shade_flat=False)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.context.view_layer.update()
    # Bake short rays in Blender. These keep contact shadows in the crevices
    # at all playback quality levels without a realtime screen-space pass.
    tree = BVHTree.FromPolygons(points, faces)
    rays = [
        polar(i * 2.4, sqrt(1 - ((i + 0.5) / 18) ** 2), (i + 0.5) / 18)
        for i in range(18)
    ]
    ao = []
    for v in mesh.vertices:
        n = v.normal
        p = v.co + n * 0.003
        frame = n.to_track_quat("Z", "Y")
        dist = [tree.ray_cast(p, frame @ ray, 0.63)[3] for ray in rays]
        ao.append(
            max(
                0.085,
                1 - 1.24 * sum(1 - d / 0.63 for d in dist if d is not None) / len(rays),
            )
        )
    for key, values in [("_TONE", pigments), ("_PHASE", phases), ("_AO", ao)]:
        attr = mesh.attributes.new(name=key, type="FLOAT", domain="POINT")
        attr.data.foreach_set("value", values)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(
        filepath=str(root / "sources" / (name + ".blend")), compress=True
    )
    bpy.ops.export_scene.gltf(
        filepath=str(root / "raw" / (name + ".glb")),
        export_format="GLB",
        export_attributes=True,
        export_materials="NONE",
        export_animations=False,
        export_texcoords=False,
        export_yup=True,
        export_copyright="Kinetiq, MIT",
    )


args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
root = Path(args[0]).resolve()
for folder in ["raw", "sources"]:
    (root / folder).mkdir(parents=True, exist_ok=True)
for kind in [brain, kidneys, pancreas, liver, heart, lungs]:
    name = kind.__name__.capitalize()
    if len(args) == 1 or name in args[1:]:
        export(name, kind)
