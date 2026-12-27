"""Build the editable Blender human atlas and web LODs. See HUMAN.md."""

import argparse
import json
import re
from pathlib import Path
from math import pi, sin, cos
import bpy
import bmesh
import igl
import fast_simplification
import igl.embree
import numpy as np
from scipy.sparse import csr_matrix
from scipy.ndimage import map_coordinates
from mathutils import Vector

parser = argparse.ArgumentParser()
parser.add_argument("work", type=Path)
parser.add_argument(
    "atlas", type=Path, help="Pinned Human Atlas cache described in ANATOMY.md"
)
parser.add_argument(
    "--level", choices=("overview", "detail", "studio", "review", "all"), default="all"
)
parser.add_argument("--only", nargs="+")
parser.add_argument(
    "--edited",
    action="store_true",
    help="Export edited master meshes instead of recreating sources",
)
args = parser.parse_args()
work = args.work.resolve()
studio = work / "sources"
studio.mkdir(exist_ok=True, parents=True)
# Face budgets after Blender's triangulation. Fine branches need more faces
# per projected pixel than the broad, smooth surfaces of the solid organs.
budgets = {
    "male": (42000, 139000),
    "female": (44000, 145000),
    "male-bones": (76000, 179000),
    "female-bones": (69000, 166000),
    "Brain": (41200, 143000),
    "Heart": (21500, 84300),
    "Intestines": (33800, 115000),
    "Liver": (14500, 61200),
    "Lungs": (16900, 65400),
    "Stomach": (4250, 27200),
    "Pancreas": (5350, 32000),
    "Kidneys": (6470, 39600),
    "Airways": (13500, 48700),
    "Spleen": (3300, 19600),
    "Gallbladder": (2800, 17300),
    "Esophagus": (1100, 6440),
    "Arteries": (43100, 136000),
    "Veins": (42700, 136000),
}
nodes = {
    key: (
        "Skeleton"
        if key.endswith("-bones")
        else "Surface" if key in ("male", "female") else key
    )
    for key in budgets
}
vascular = {
    "Heart": r"coronary|cardiac vein|interventricular|^(right|left) marginal vein",
    "Brain": r"cerebral artery|callosomarginal|cerebral vein|cerebellar artery",
    "Kidneys": r"^(?:(?:Anterior|Posterior) division of )?(?:Left|Right) renal (artery|vein)$",
    "Lungs": r"pulmonary (artery|vein|trunk)",
}


def template(key):
    with open(work / "base" / (key + ".mesh"), "rb") as handle:
        nv, nf = np.fromfile(handle, "<u4", 2)
        return np.fromfile(handle, "<f4", 3 * nv).reshape(-1, 3), np.fromfile(
            handle, "<u4", 3 * nf
        ).reshape(-1, 3)


def branches(key, system):
    # Keep anatomical branches as separate components. Weld matching corners
    # within each anatomical part, never arbitrary neighbouring structures.
    if key not in vascular:
        return None
    manifest = json.loads((args.atlas / "atlas.json").read_text())
    chunks = {}
    verts = []
    faces = []
    offset = 0
    for obj in manifest["parts"]:
        if obj["system"] != system or not re.search(vascular[key], obj["name"], re.I):
            continue
        index = obj["chunk"]
        if index not in chunks:
            meta = manifest["chunks"][index]
            chunks[index] = (args.atlas / Path(meta["url"]).name).read_bytes()
            assert len(chunks[index]) == meta["bytes"]
        p = np.frombuffer(
            chunks[index], "<f4", 3 * obj["vertexCount"], obj["positions"]
        ).reshape(-1, 3)
        i = np.frombuffer(chunks[index], "<u4", obj["indexCount"], obj["indices"])
        _, first, ids = np.unique(
            np.round(p, 6), axis=0, return_index=True, return_inverse=True
        )
        v = p[first]
        f = ids[i].reshape(-1, 3)
        f = f[~np.any(f == np.roll(f, 1, axis=1), axis=1)]
        if not len(f):
            continue
        verts.append(v)
        faces.append(f + offset)
        offset += len(v)
    if verts:
        return np.vstack(verts), np.vstack(faces)


def clean(verts, faces):
    a, b, c = verts[faces].transpose(1, 0, 2)
    faces = faces[np.linalg.norm(np.cross(b - a, c - a), axis=1) > 1.0e-12]
    idx, reindex = np.unique(faces.ravel(), return_inverse=True)
    return np.ascontiguousarray(verts[idx], dtype=np.float64), np.ascontiguousarray(
        reindex.reshape(-1, 3), dtype=np.int64
    )


def normals(v, f):
    n = igl.per_vertex_normals(v, f, igl.PER_VERTEX_NORMALS_WEIGHTING_TYPE_ANGLE)
    n[np.linalg.norm(np.nan_to_num(n), axis=1) < 0.1] = (0.0, 1.0, 0.0)
    return n


def ease(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def relief(key, v, f):
    n = normals(v, f)
    x, y, z = v.T
    if nodes[key] == "Surface":
        side = abs(x)
        # A shallow, dimensional border for the fitted suit, plus a little
        # fullness over the deltoid and a soft ridge over each collarbone.
        collar = y - 1.462 + 0.027 * ease((z - 0.015) / 0.074) + 0.15 * side
        cuff = (
            y - 0.946 - 0.64 * (side - 0.365)
            if key == "female"
            else y - 0.889 - 0.22 * (side - 0.255)
        )
        arm = ease((side - 0.19) / 0.05)
        bias = 0.0019 * np.exp(-(((collar + 0.008) / 0.008) ** 2))
        bias += arm * 0.00175 * np.exp(-(((cuff - 0.013) / 0.012) ** 2))
        bias += 0.0028 * np.exp(
            -(((side - 0.162) / 0.047) ** 2) - ((y - 1.364) / 0.079) ** 2
        )
        bias += (
            0.00185
            * np.exp(-(((y - 1.396 - 0.15 * side) / 0.009) ** 2))
            * ease((z - 0.012) / 0.034)
            * ease((0.19 - side) / 0.08)
        )
        # Preserve the lips and nose through simplification. Keep this inside
        # the front-facing mask so the head still fits the visor and skull.
        lip = 1.535 if key == "male" else 1.539
        mask = ease((z - 0.040) / 0.038) * np.exp(-((side / 0.022) ** 4))
        bias += mask * (
            0.0017 * np.exp(-(((y - lip - 0.004) / 0.004) ** 2))
            + 0.0014 * np.exp(-(((y - lip + 0.004) / 0.004) ** 2))
            - 0.0017 * np.exp(-(((y - lip) / 0.0027) ** 2))
        )
        return v + n * bias[:, None]
    # Low-amplitude, non-periodic material relief. Surface variation on the
    # small organs is in fractions of a millimetre, never a new structure.
    amplitude, grain = {
        "Brain": (0.00034, 0.009),
        "Heart": (0.00027, 0.008),
        "Liver": (0.00019, 0.016),
        "Lungs": (0.00022, 0.011),
        "Pancreas": (0.00056, 0.005),
        "Stomach": (0.00018, 0.011),
        "Intestines": (0.00024, 0.007),
        "Kidneys": (0.00018, 0.009),
        "Spleen": (0.00022, 0.007),
        "Gallbladder": (0.00011, 0.006),
        "Esophagus": (0.00008, 0.006),
        "Airways": (0.00005, 0.004),
        "Skeleton": (0.00009, 0.005),
    }.get(nodes[key], (0, 1))
    if not amplitude:
        return v
    rng = np.random.default_rng(1953)
    tile = rng.normal(size=(34, 34, 34))
    delta = map_coordinates(tile, (v / grain).T, order=3, mode="grid-wrap")
    if key == "Heart":
        # Fine oblique muscular ripples, strongest near the apex.
        delta += (
            0.56
            * np.sin(550 * (y + 0.5 * x + 0.32 * z) + delta * 0.85)
            * ease((1.34 - y) / 0.058)
        )
    return v + n * (amplitude * np.tanh(delta))[:, None]


def close_segments(v, f, lungs):
    # The liver and lungs in the source contain disjoint segments. Close
    # its seams in a voxel field, independently on each side of the chest,
    # so the heart notch and the space between lungs are retained.
    from scipy.ndimage import distance_transform_edt, binary_fill_holes, gaussian_filter
    from scipy.sparse.csgraph import connected_components

    a, b = f.ravel(), np.roll(f, 1, axis=1).ravel()
    adj = csr_matrix((np.ones(len(a)), (a, b)), shape=(len(v),) * 2)
    _, part = connected_components(adj, directed=False)
    left = np.bincount(part, weights=v[:, 0])[part] > 0
    points = []
    triangles = []
    offset = 0
    for mask in ((left, ~left) if lungs else (slice(None),)):
        pitch = 0.00175 if lungs else 0.00145
        group = v[mask]
        origin = group.min(axis=0) - 0.047
        xyz = np.rint((group - origin) / pitch).astype(int)
        shape = xyz.max(axis=0) + 28
        field = np.ones(shape, dtype=bool)
        field[tuple(xyz.T)] = False
        radius = (0.033 if lungs else 0.015) / pitch
        hull = binary_fill_holes(distance_transform_edt(field) <= radius)
        distance = gaussian_filter(distance_transform_edt(hull), sigma=1.58)
        grid = np.indices(shape).reshape(3, -1).T[:, ::-1].astype(float)
        p, t, _ = igl.marching_cubes(
            distance.ravel(), grid, *shape[::-1], radius - 0.37
        )
        p = p[:, ::-1] * pitch + origin
        if (
            np.sum(np.einsum("ij,ij->i", p[t[:, 0]], np.cross(p[t[:, 1]], p[t[:, 2]])))
            < 0
        ):
            t = t[:, ::-1].copy()
        p, t = fast_simplification.simplify(p, t, target_count=25100)
        points.append(p)
        triangles.append(t + offset)
        offset += len(p)
    return np.vstack(points), np.vstack(triangles)


def create(name, coords, faces):
    if name in ("Lungs", "Liver"):
        coords, faces = close_segments(coords, faces, name == "Lungs")
    v, f = clean(coords, faces)
    if name in budgets:
        v = relief(name, v, f)
    # Y-up glTF to Z-up Blender, with a proper rotation.
    p = v[:, [0, 2, 1]].copy()
    p[:, 1] *= -1
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(p.tolist(), [], f.tolist())
    if name in ("Pancreas", "Stomach", "Kidneys"):
        # Repair the small missing patches in the surface scans without
        # bridging adjacent components or capping large openings.
        control = bmesh.new()
        control.from_mesh(mesh)
        edges = [edge for edge in control.edges if edge.is_boundary]
        faces = bmesh.ops.holes_fill(control, edges=edges, sides=20)["faces"]
        bmesh.ops.triangulate(control, faces=faces)
        control.to_mesh(mesh)
        control.free()
    mesh.update()
    mesh.polygons.foreach_set("use_smooth", np.ones(len(mesh.polygons), dtype=bool))
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def evaluate(obj, key, detail, branch):
    # Work on a copy. Export never applies modifiers to an artist's master.
    copy = obj.copy()
    bpy.context.collection.objects.link(copy)
    if detail:
        subdiv = copy.modifiers.new("Round control edges", "SUBSURF")
        subdiv.levels = subdiv.render_levels = 1
        subdiv.subdivision_type = "CATMULL_CLARK"
        subdiv.show_only_control_edges = False
        subdiv.use_limit_surface = False
        subdiv.quality = 1
    tri = copy.modifiers.new("Web triangles", "TRIANGULATE")
    tri.quad_method = "BEAUTY"
    count = len(copy.data.polygons) * (6 if detail else 1)
    target = budgets[key][int(detail)] if not branch else min(17600, int(count * 0.44))
    if not detail and target < count:
        dec = copy.modifiers.new("Screen detail", "DECIMATE")
        dec.decimate_type = "COLLAPSE"
        dec.ratio = target / count
        dec.use_collapse_triangulate = True
    deps = bpy.context.evaluated_depsgraph_get()
    proxy = copy.evaluated_get(deps)
    mesh = proxy.to_mesh()
    mesh.calc_loop_triangles()
    p = np.empty((len(mesh.vertices), 3), dtype=np.float32)
    f = np.empty((len(mesh.loop_triangles), 3), dtype=np.int32)
    mesh.vertices.foreach_get("co", p.ravel())
    mesh.loop_triangles.foreach_get("vertices", f.ravel())
    proxy.to_mesh_clear()
    bpy.data.objects.remove(copy, do_unlink=True)
    p[:, 1] *= -1
    v, f = clean(p[:, [0, 2, 1]], f)
    # Blender's collapse modifier has a large peak memory cost on millions
    # of subdivided triangles. Streamline the high-detail bake separately.
    if detail and target < len(f):
        v, f = fast_simplification.simplify(v, f, target_count=target)
        v, f = clean(v, f)
    return v, f


def bake(v, f):
    n = normals(v, f)
    occ = igl.embree.ambient_occlusion(v, f, v + n * 0.000072, n, 64)
    # Edge-length-normalized signed bend gives bright convex rims and dark
    # pockets even where the mesh density changes, e.g. a vessel junction.
    a, b = f[:, [0, 1, 2]].ravel(), f[:, [1, 2, 0]].ravel()
    d = v[a] - v[b]
    unit = d / np.maximum(1e-8, np.linalg.norm(d, axis=1))[:, None]
    bend = np.einsum("ij,ij->i", unit, n[a])
    k = np.bincount(a, weights=bend, minlength=len(v)) / np.maximum(
        1, np.bincount(a, minlength=len(v))
    )
    adj = csr_matrix((np.ones(len(a)), (a, b)), shape=(len(v), len(v)))
    adj = adj + adj.T
    count = np.maximum(1, np.asarray(adj.sum(axis=1)).ravel())
    occ = 0.49 * occ + 0.51 * (adj @ occ) / count
    k = 0.58 * k + 0.42 * (adj @ k) / count
    attributes = np.column_stack([1 - np.clip(occ, 0, 1), 0.5 + 0.49 * np.tanh(4 * k)])
    return n, attributes


def write(key, objs, detail):
    primary = nodes[key]
    file = (
        key + ("-detail" if detail else "")
        if primary in ("Surface", "Skeleton")
        else key if detail else "organs"
    )
    dest = work / "bakes" / file
    dest.mkdir(exist_ok=True, parents=True)
    vertices = []
    indices = []
    labels = []
    offset = 0
    for label, obj in objs.items():
        if not detail and label:
            continue
        p, f = evaluate(obj, key, detail, label)
        vertices.append(p)
        indices.append(f + offset)
        offset += len(p)
        labels.append(np.full(len(p), label, dtype=np.uint8))
    v = np.vstack(vertices)
    f = np.vstack(indices)
    n, shading = bake(v, f)
    assert np.all(np.isfinite(shading)) and np.all(np.isfinite(n))
    # Third channel distinguishes tissue, local veins and local arteries.
    # Fourth channel signals to the shader that curvature is available.
    attr = np.column_stack(
        [np.round(shading * 255), np.concatenate(labels), np.full(len(v), 255)]
    )
    with open(dest / (primary + ".mesh"), "wb") as out:
        for data, dtype in (
            ([len(v), len(f)], "<u4"),
            (v, "<f4"),
            (f, "<u4"),
            (n, "<f4"),
            (attr, "u1"),
        ):
            np.asarray(data, dtype=dtype).tofile(out)
    print(
        file,
        primary,
        len(v),
        len(f),
        np.percentile(shading[:, 1], [5, 50, 95]).round(2),
        flush=True,
    )


# These are editable material and camera studies. Browser lighting and
# interaction are authored separately in src/scene.
palette = {
    "Surface": (0.022, 0.135, 0.232),
    "Skeleton": (0.57, 0.77, 0.95),
    "Brain": (0.89, 0.39, 0.24),
    "Heart": (0.58, 0.026, 0.043),
    "Liver": (0.37, 0.038, 0.053),
    "Airways": (0.58, 0.76, 0.89),
    "Lungs": (0.20, 0.48, 0.65),
    "Intestines": (0.77, 0.22, 0.15),
    "Pancreas": (0.88, 0.51, 0.12),
    "Kidneys": (0.61, 0.042, 0.043),
    "Spleen": (0.29, 0.03, 0.11),
    "Stomach": (0.86, 0.27, 0.15),
    "Esophagus": (0.76, 0.22, 0.18),
    "Gallbladder": (0.19, 0.51, 0.18),
    "Arteries": (0.67, 0.022, 0.012),
    "Veins": (0.014, 0.13, 0.49),
}


def preview_mat(name):
    mat = bpy.data.materials.new(name)
    col = palette[name]
    mat.diffuse_color = (*col, 1)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*col, 1)
    bsdf.inputs["Roughness"].default_value = (
        0.39 if name in ("Brain", "Skeleton", "Lungs") else 0.28
    )
    bsdf.inputs["Coat Weight"].default_value = 0.16 if name == "Skeleton" else 0.30
    bsdf.inputs["Coat Roughness"].default_value = 0.23
    if name == "Surface":
        bsdf.inputs["Metallic"].default_value = 0.48
    tex = nodes.new("ShaderNodeTexCoord")
    tex.location = (-1120, 0)
    grain = nodes.new("ShaderNodeTexNoise")
    grain.location = (-895, 0)
    grain.inputs["Scale"].default_value = 390 if name == "Surface" else 139
    grain.inputs["Detail"].default_value = 3
    gain = nodes.new("ShaderNodeValToRGB")
    gain.location = (-570, 215)
    a, b = gain.color_ramp.elements
    a.position, b.position = 0.23, 0.78
    a.color = (*[x * 0.32 for x in col], 1)
    b.color = (*col, 1)
    bump = nodes.new("ShaderNodeBump")
    bump.location = (-505, -152)
    bump.inputs["Strength"].default_value = 0.21
    bump.inputs["Distance"].default_value = 0.00056
    links.new(tex.outputs["Object"], grain.inputs["Vector"])
    links.new(grain.outputs["Fac"], gain.inputs["Fac"])
    links.new(gain.outputs["Color"], bsdf.inputs["Base Color"])
    links.new(grain.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def photograph(scene, center, span, tall=False):
    scene.render.resolution_x = 1200 if tall else 1600
    scene.render.resolution_y = 1600 if tall else 1200
    scene.render.resolution_percentage = 100
    scene.render.fps = 30
    scene.frame_end = 181
    scene.world = bpy.data.worlds.new("Midnight")
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (
        0.004,
        0.016,
        0.048,
        1,
    )
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    crew = bpy.data.collections.new("Lighting and camera")
    scene.collection.children.link(crew)
    # Keep the same angular footprint and exposure on every subject,
    # from a gallbladder to the full skeleton.
    for name, coords, color, power, size in [
        ("Key", (-1.1, -0.94, 1.26), (1.0, 0.87, 0.78), 48, 0.75),
        ("Bounce", (0.85, -0.94, 0.05), (0.59, 0.74, 1.0), 17, 0.92),
        ("Rim", (0.54, 0.89, 0.76), (0.17, 0.71, 1.0), 61, 0.68),
        ("Strip", (-0.88, 0.26, -0.44), (0.98, 0.33, 0.22), 14, 0.53),
    ]:
        light = bpy.data.lights.new(name, "AREA")
        light.shape = "RECTANGLE"
        light.size = size * span
        light.size_y = size * span * 0.48
        light.energy = power * span**2
        light.color = color
        ob = bpy.data.objects.new(name, light)
        crew.objects.link(ob)
        ob.location = center + Vector(coords) * span
        ob.rotation_euler = (center - ob.location).to_track_quat("-Z", "Y").to_euler()
    lens = bpy.data.cameras.new("Portrait 61 mm")
    lens.lens = 61
    lens.clip_start = 0.001
    camera = bpy.data.objects.new("Orbit camera", lens)
    crew.objects.link(camera)
    scene.camera = camera
    for f in range(1, 182, 15):
        t = (f - 1) / 180
        a = -0.71 + t * 1.42
        d = (2.38 if tall else 3.0) * span * (1 - 0.10 * sin(t * pi))
        camera.location = (
            center + Vector((sin(a), -cos(a), 0.052 + 0.10 * cos(t * pi))) * d
        )
        camera.rotation_euler = (
            (center - camera.location).to_track_quat("-Z", "Y").to_euler()
        )
        camera.keyframe_insert(data_path="location", frame=f)
        camera.keyframe_insert(data_path="rotation_euler", frame=f)
    scene.frame_set(105)
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            view = area.spaces.active
            view.region_3d.view_location = center
            view.region_3d.view_distance = span * 1.75
            view.region_3d.view_perspective = "CAMERA"
            view.clip_start = 0.001
            view.shading.color_type = "MATERIAL"
            view.shading.show_cavity = True
            view.shading.cavity_type = "WORLD"
            view.overlay.show_overlays = False
    attribution = Path(__file__).resolve().parents[1] / "public" / "credits.txt"
    if attribution.exists():
        bpy.data.texts.load(str(attribution), internal=True)


def save_master(key, objs):
    primary = nodes[key]
    cols = {0: primary, 128: "Veins", 255: "Arteries"}
    for tag, obj in objs.items():
        obj.data.materials.append(preview_mat(cols[tag]))
        obj["atlas_component"] = tag
        # Studio modifier stays editable. The exporter recreates it at
        # the appropriate level when evaluating an artist's edited file.
        sub = obj.modifiers.new("Studio polish", "SUBSURF")
        sub.levels = sub.render_levels = 1
        sub.use_limit_surface = False
        sub.quality = 1
    bpy.context.view_layer.update()
    center = sum((Vector(b) for b in objs[0].bound_box), Vector()) / 8
    size = max(objs[0].dimensions)
    photograph(bpy.context.scene, center, size, size > 0.6 or key == "Esophagus")
    bpy.context.view_layer.objects.active = objs[0]
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(studio / (key + ".blend")), compress=True)


def export_source(key, objs):
    for obj in objs.values():
        polish = obj.modifiers.get("Studio polish")
        if polish:
            obj.modifiers.remove(polish)
    if args.level in ("all", "overview"):
        write(key, objs, False)
    if args.level in ("all", "detail"):
        write(key, objs, True)


def build(key):
    if args.edited:
        bpy.ops.wm.open_mainfile(
            filepath=str(studio / (key + ".blend")), use_scripts=False
        )
        objs = {
            obj["atlas_component"]: obj
            for obj in bpy.context.scene.objects
            if "atlas_component" in obj
        }
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        objs = {0: create(key, *template(key))}
        if args.level != "overview":
            for label, system in ((128, "venous"), (255, "arterial")):
                sample = branches(key, system)
                if sample is not None:
                    objs[label] = create(system, *sample)
        if args.level in ("all", "studio"):
            save_master(key, objs)
    export_source(key, objs)


def review(sex):
    # The assembled references are inspection scenes, not export inputs.
    # Keep each web layer independently editable and toggleable.
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    for key in budgets:
        if key.startswith("male" if sex == "female" else "female"):
            continue
        part = nodes[key]
        file = work / "bakes" / (key if key != part else "organs") / (part + ".mesh")
        if sex == "female" and part in ("Surface", "Skeleton", "Arteries", "Veins"):
            file = work / "pose" / (part + ".mesh")
        with file.open("rb") as stream:
            n, m = np.fromfile(stream, "<u4", 2)
            p = np.fromfile(stream, "<f4", n * 3).reshape(-1, 3)
            f = np.fromfile(stream, "<u4", m * 3).reshape(-1, 3)
        obj = create("Review " + part, p, f)
        mat = preview_mat(part)
        obj.data.materials.append(mat)
        if part in ("Surface", "Skeleton", "Lungs"):
            obj.display_type = "WIRE" if part == "Surface" else "SOLID"
            nodeset, links = mat.node_tree.nodes, mat.node_tree.links
            transp = nodeset.new("ShaderNodeBsdfTransparent")
            mix = nodeset.new("ShaderNodeMixShader")
            transp.location = (205, 325)
            mix.location = (434, 270)
            output = nodeset["Material Output"]
            output.location = (680, 270)
            if part == "Surface":
                glow = nodeset.new("ShaderNodeEmission")
                glow.location = (180, 100)
                glow.inputs["Color"].default_value = (0.055, 0.42, 0.87, 1)
                glow.inputs["Strength"].default_value = 1.8
                fr = nodeset.new("ShaderNodeFresnel")
                fr.location = (175, 525)
                fr.inputs["IOR"].default_value = 1.34
                links.new(fr.outputs["Fac"], mix.inputs[0])
                links.new(glow.outputs[0], mix.inputs[2])
            else:
                mix.inputs[0].default_value = 0.19 if part == "Skeleton" else 0.46
                links.new(nodeset["Principled BSDF"].outputs[0], mix.inputs[2])
            links.new(transp.outputs[0], mix.inputs[1])
            links.new(mix.outputs[0], output.inputs["Surface"])
    photograph(scene, Vector((0, 0, 1.2)), 1.21, True)
    scene.cycles.transparent_max_bounces = 28
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(
        filepath=str(studio / ("Atlas-" + sex + ".blend")), compress=True
    )


if args.level == "review":
    for sex in ("male", "female"):
        review(sex)
else:
    for key in args.only or budgets:
        build(key)
