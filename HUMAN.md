# The Blender human atlas

The simulator serves 23 compressed GLBs from [src/atlas-models](src/atlas-models). A normal overview loads the shared organ set, the selected body and its skeleton. The close-up meshes are independent so inspecting an organ never requires unpacking the entire high-resolution atlas. Vite names the models by content. Blender runs offline only.

| View | Male | Female |
| --- | ---: | ---: |
| Overview download, three GLBs | 2.29 MB | 2.28 MB |
| Anatomy overview, mesh triangles | 368,467 | 363,466 |

These totals exclude controls, route artwork and the optional [interior journeys](JOURNEY.md). All 14 internal structures have their own detail mesh. Heart, lungs and kidneys also include selected nearby vessels in the detail files. The brain includes local arteries. The viewer shades these differently from the surrounding tissue.

## Open the studio projects

Open `Atlas-male.blend` or `Atlas-female.blend` in Blender 5.2.6 LTS to inspect the layered overview. Toggle the body, skeleton, organ or vessel objects in the Outliner. The remaining 18 files are the editable source projects for both bodies, both skeletons and all 14 internal structures. Each includes a camera orbit, a four-light setup and procedural preview materials. Use rendered shading for transparency or render a still with F12. Play frames 1–181 for a six-second camera study.

Edit the individual source projects in Edit Mode. Keep the mesh names and the `atlas_component` property. Keep object transforms at identity and preserve the shared metric coordinates used by camera anchors, organ motion and dose paths. The exporter recreates the **Studio polish** modifier for detail meshes. The assembled review projects are generated from the overview bakes and include the app's female pose adjustments. Editing these two assemblies has no effect on the export. Three.js handles lighting, clothing, visor, highlighting and interactive motion in the simulator.

## Build or export

Use Node.js 24 with the repository dependencies installed. Blender's Python package requires Python 3.13 for this build. The scripts below run from the repository root. Reuse the pinned Human Atlas cache under `$work/source` from the [reference anatomy build](ANATOMY.md) when generating new source projects. An edited export from a complete Blender kit needs no atlas cache.

```sh
# Set work to your art workspace. Omit this line if reusing the reference workspace.
work="$(mktemp -d)"
python3.13 -m venv "$work/human"
py="$work/human/bin/python"
"$py" -m pip install bpy==5.2.6 numpy==2.5.5 scipy==1.18.1 libigl==2.6.3 fast-simplification==0.2.0
npm install --prefix "$work" @gltf-transform/core@4.5.1 @gltf-transform/extensions@4.5.1 @gltf-transform/functions@4.5.1 meshoptimizer@1.3.0
cp scripts/atlas_io.mjs "$work/"
```

Choose **one** of the following workflows.

**From the Blender kit**. Copy the 18 master files to `$work/sources`, keeping the file names. This command reads saved projects without overwriting them.

```sh
"$py" scripts/build_human.py "$work" "$work/source" --edited
```

**From the reference inputs**. These commands regenerate the projects and overwrite the 18 master files in `$work/sources`. Keep a separate copy of manual edits. The second command needs the cached `atlas.json` and its binary chunks.

```sh
node "$work/atlas_io.mjs" unpack "$work" src/models
"$py" scripts/build_human.py "$work" "$work/source"
```

After either workflow, generate the review scenes, pack the evaluated meshes, and verify the app.

```sh
node --experimental-strip-types scripts/pose_studio.mjs "$work"
"$py" scripts/build_human.py "$work" "$work/source" --level review
node "$work/atlas_io.mjs" pack "$work" src/atlas-models
npm test
npm run build
```

After one full build, add `--edited --only Heart Liver` to the Python export command to refresh just those meshes. Keep all bake directories when doing this. The overview pack needs all 14 structures. A partial set is rejected.

## Geometry and provenance

- The five [reference inputs](ANATOMY.md) and selected branches from the pinned atlas remain subject to the [CC BY 4.0 anatomy credits](public/credits.txt). Keep these notices with copies and derivatives. The application code has its own license.
- Kinetiq adds a fitted surface contour, submillimetre tissue relief, rounded close-up meshes and simplified overview meshes. Small gaps in the stomach, pancreas and kidney surfaces are filled in Blender. The source liver and lungs contain separated patches. The generator reconstructs contiguous envelopes from these samples with a voxel distance field, processing both lungs independently.
- Each export stores angle-weighted normals and four normalized bytes per vertex. The channels encode visibility from a 64-ray occlusion bake, signed curvature, vascular component and a format marker. Embree sampling can cause small shading differences on successive exports. Positions and camera anchors use metres.
- The two reference bodies share an illustrative organ set. Surface repairs and tissue relief are visual approximations. Individual anatomical variation, circulation and clinical outcomes are outside this model's scope.
