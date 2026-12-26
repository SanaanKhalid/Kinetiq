"""Offline atlas build. See ANATOMY.md for source versions and reproduction."""

import gzip
import json
import re
import sys
from pathlib import Path
from urllib.request import urlopen

import igl
import igl.embree
import numpy as np
import trimesh
from scipy.sparse import csr_matrix

SOURCE = "https://raw.githubusercontent.com/slorksmo/Human-Atlas/5bb5713aab18d7fe9380c3339eb09f173491ea06/public/models/"
cache, baseline, output = map(Path, sys.argv[1:4])
cache.mkdir(exist_ok=True, parents=True)
output.mkdir(exist_ok=True, parents=True)


def read(name):
    file = cache / name
    if not file.exists():
        compressed = name.endswith(".bin")
        with urlopen(
            SOURCE + name + (".gz" if compressed else ""), timeout=90
        ) as source:
            data = source.read()
        file.write_bytes(gzip.decompress(data) if compressed else data)
    return file.read_bytes()


manifest = json.loads(read("atlas.json"))
chunks = [read(part["url"].split("/")[-1]) for part in manifest["chunks"]]
assert all(len(c) == part["bytes"] for c, part in zip(chunks, manifest["chunks"]))


def extract(part):
    buf = chunks[part["chunk"]]
    pos = np.frombuffer(buf, "<f4", part["vertexCount"] * 3, part["positions"])
    idx = np.frombuffer(buf, "<u4", part["indexCount"], part["indices"])
    assert idx.max() < part["vertexCount"]
    return trimesh.Trimesh(pos.reshape(-1, 3), idx.reshape(-1, 3), process=False)


def layer(system, pattern=".", exclude=None):
    # Weld each structure separately. Adjacent bones and vessel branches
    # can touch but should never be smoothed into a single solid.
    meshes = []
    for p in manifest["parts"]:
        if p["system"] != system or not re.search(pattern, p["name"], re.I):
            continue
        if exclude and re.search(exclude, p["name"], re.I):
            continue
        m = extract(p)
        m.merge_vertices(digits_vertex=6)
        m.update_faces(m.nondegenerate_faces(height=1e-8) & m.unique_faces())
        if len(m.faces):
            meshes.append(m)
    return trimesh.util.concatenate(meshes)


def original(name):
    return trimesh.load(baseline / (name + ".glb"), process=False).geometry


def smooth(m, steps=1):
    # Alternating Laplacian passes with length weighting keep thin walls,
    # narrow joints and folds. Avoid averaging across long, skinny edges.
    a, b = m.edges_sorted.T
    weights = 1 / np.maximum(
        np.linalg.norm(m.vertices[a] - m.vertices[b], axis=1), 0.00016
    )
    adj = csr_matrix((weights, (a, b)), shape=(len(m.vertices),) * 2)
    adj = adj + adj.T
    total = np.maximum(1e-8, np.asarray(adj.sum(axis=1)))
    vs = m.vertices.copy()
    for _ in range(steps):
        for factor in (0.48, -0.49):
            vs += factor * (adj @ vs / total - vs)
    m.vertices = vs
    return m


def refine(m):
    # Split every edge once, then round the new edge vertices and let
    # the original vertices move only a fraction of a local edge length.
    m.merge_vertices(digits_vertex=6)
    m.update_faces(m.nondegenerate_faces(height=1e-8) & m.unique_faces())
    m.remove_unreferenced_vertices()
    old = len(m.vertices)
    m = m.subdivide()
    v = m.vertices.copy()
    avg = trimesh.smoothing.laplacian_calculation(m, equal_weight=False)
    m.vertices = (
        v + (avg @ v - v) * np.where(np.arange(len(v)) < old, 0.37, 0.85)[:, None]
    )
    return smooth(m, 2)


def simplify(m, n):
    if len(m.faces) > n:
        m = m.simplify_quadric_decimation(face_count=n)
    return m


def bake(name, m):
    m.update_faces(m.nondegenerate_faces(height=1e-8))
    m.remove_unreferenced_vertices()
    # Welded angle normals keep the specular lobe continuous on triangles
    # with very different aspect ratios. Add submillimetre ray bias.
    v, f = m.vertices, m.faces
    norm = igl.per_vertex_normals(v, f, igl.PER_VERTEX_NORMALS_WEIGHTING_TYPE_ANGLE)
    norm = np.nan_to_num(norm)
    occ = igl.embree.ambient_occlusion(v, f, v + norm * 0.00008, norm, 64)
    vtx = trimesh.smoothing.laplacian_calculation(m)
    occ = 0.55 * occ + 0.45 * (vtx @ occ)
    assert np.isfinite(occ).all()
    m.vertex_normals = norm
    # AO goes in a custom accessor so it won't tint non-Kinetiq viewers.
    m.vertex_attributes["_VISIBILITY"] = (
        np.round(255 * (1 - np.clip(occ, 0, 1))).astype(np.uint8).reshape((-1, 1))
    )
    print(
        name, len(v), len(f), np.round(np.percentile(occ, [5, 50, 95]), 2), flush=True
    )


def write(name, parts):
    scene = trimesh.Scene()
    for key, m in parts.items():
        bake(key, m)
        scene.add_geometry(m, node_name=key, geom_name=key)
    (output / (name + ".glb")).write_bytes(
        trimesh.exchange.gltf.export_glb(scene, include_normals=True)
    )


def suit_panel(m):
    # Fit a smooth fabric panel over the front of the male pelvis. Keep
    # the original leg separation and the outer contours of both thighs.
    x, y, z = m.vertices.T
    cut = ((x / 0.062) ** 2 + ((y - 0.823) / 0.072) ** 2 < 1) & (z > -0.016)
    m.update_faces(~cut[m.faces].any(axis=1))
    m.remove_unreferenced_vertices()
    edges = m.edges[trimesh.grouping.group_rows(m.edges_sorted, require_count=1)]
    x, y, z = m.vertices[edges].mean(axis=1).T
    edges = edges[(abs(x) < 0.09) & (abs(y - 0.82) < 0.14)]
    rim, index = np.unique(edges, return_inverse=True)
    assert len(edges) == len(rim)
    index = index.reshape(-1, 2)
    center = np.array([0, 0.82, 0.076])
    vertices = [m.vertices]
    faces = [m.faces]
    start = len(m.vertices)
    for t in np.linspace(0.9, 0.1, 9):
        ring = center + (m.vertices[rim] - center) * [t, t, t * t]
        vertices.append(ring)
        a, b = edges.T
        edges = start + index
        c, d = edges.T
        faces.extend([np.column_stack([b, a, c]), np.column_stack([b, c, d])])
        start += len(ring)
    faces.append(np.column_stack([edges[:, ::-1], np.full(len(edges), start)]))
    panel = trimesh.Trimesh(
        np.vstack([*vertices, center]), np.vstack(faces), process=False
    )
    # Relax the rings and blend the perimeter into the unmodified mesh.
    avg = trimesh.smoothing.laplacian_calculation(panel)
    v = panel.vertices.copy()
    weight = np.zeros((len(v), 1))
    weight[rim] = 0.09
    weight[len(m.vertices) :] = 0.58
    for _ in range(18):
        v += weight * (avg @ v - v)
    panel.vertices = v
    return panel


def surface():
    # BodyParts3D has two nested skin layers and many small disconnected
    # triangles around openings. Keep only the outer envelope.
    m = extract(next(p for p in manifest["parts"] if p["name"] == "Skin"))
    outer = max(
        m.split(only_watertight=False, repair=False), key=lambda c: len(c.vertices)
    )
    assert outer.volume > 0
    caps, extra = trimesh.repair.stitch(outer, insert_vertices=True)
    outer = trimesh.Trimesh(
        np.vstack((outer.vertices, extra)),
        np.vstack((outer.faces, caps)),
        process=False,
    )
    return suit_panel(refine(outer))


def fit_veins(m):
    # Move the superficial medial branch inside both reference shins.
    # Taper between the measured offsets so the ankle and thigh stay fixed.
    x, y, _ = m.vertices.T

    def ease(v, lo, hi):
        t = np.clip((v - lo) / (hi - lo), 0, 1)
        return t * t * (3 - 2 * t)

    dx = 0.011 * ease(y, 0.185, 0.26) * (1 - ease(y, 0.325, 0.39))
    dx += 0.006 * ease(y, 0.46, 0.525) * (1 - ease(y, 0.59, 0.67))
    m.vertices[:, 0] += np.sign(x) * dx * (1 - ease(abs(x), 0.03, 0.065))


def organs():
    parts = original("organs")
    # Exclude the inner cerebral structures, cranial nerves and duplicate
    # lumens from the external organ tour.
    cortex = layer(
        "nervous",
        "gyrus|occipital lobe|parietal lobule|cerebellum|angular gyrus|^pons$|medulla oblongata|white matter of .*cerebral|insula$",
    )
    parts["Brain"] = simplify(refine(cortex), 108000)
    parts["Heart"] = refine(layer("cardiac", "^Wall of"))
    parts["Intestines"] = refine(
        layer(
            "digestive",
            "ileum|jejunum|colon$|duodenum|ileocecal junction|appendix$",
            "meso",
        )
    )
    parts["Airways"] = smooth(layer("respiratory", "bronch|trachea"), 2)
    for name in ["Stomach", "Pancreas", "Kidneys", "Esophagus", "Liver", "Lungs"]:
        parts[name] = refine(parts[name])
    parts["Gallbladder"] = refine(layer("digestive", "^Gallbladder$"))
    parts["Spleen"] = refine(layer("lymphatic", "^Spleen$"))
    # Both profiles share this vascular layer. Omit sex-specific structures.
    for name, system in [("Arteries", "arterial"), ("Veins", "venous")]:
        vessels = layer(
            system,
            exclude="testicular|penis|scrotal|prostat|deferens|penile|hepatovenous segment",
        )
        parts[name] = smooth(simplify(vessels, 119000))
    fit_veins(parts["Veins"])
    return parts


for name in sys.argv[4:] or ["male", "female", "male-bones", "female-bones", "organs"]:
    if name == "male":
        write(name, {"Surface": surface()})
    elif name == "female":
        write(name, {"Surface": simplify(refine(original(name)["Surface"]), 96000)})
    elif name == "male-bones":
        skeleton = layer("skeletal", exclude="gingiva")
        write(name, {"Skeleton": smooth(simplify(skeleton, 164000))})
    elif name == "female-bones":
        lower = original(name)["Skeleton"]
        # The reference already borrows the skull from BodyParts3D. Restore
        # that section at the same resolution as the new male skull.
        lower.update_faces(lower.triangles_center[:, 1] < 1.498)
        lower.remove_unreferenced_vertices()
        skull = layer("skeletal", exclude="gingiva")
        skull.update_faces(skull.triangles_center[:, 1] >= 1.498)
        skull.remove_unreferenced_vertices()
        skull = simplify(skull, 44000)
        skull.apply_translation([-0.006, 0, 0.035])
        write(name, {"Skeleton": smooth(trimesh.util.concatenate([lower, skull]))})
    elif name == "organs":
        write(name, organs())
