# Editing the Blender journey

The simulator uses seven original Blender projects. The browser downloads compressed geometry by chapter. Three.js lights and animates the sets, places the drug and repeated cells, and lets the viewer steer or seek. The full set of GLBs is about 2.1 MB. No Blender installation is needed to run the site.

| Blender project | Contents |
| --- | --- |
| `passage` | An esophageal passage with lengthwise pleats |
| `gastric` | An asymmetric chamber with branching surface folds |
| `villi` | The intestinal wall behind the instanced villi |
| `vessel` | The vessel wall behind the moving cells |
| `cells` | A red blood cell, white blood cell, villus and fat lobule |
| `depot` | Branching vessels and collagen strands in the subcutaneous illustration |
| `receptor` | A schematic receptor and an approaching ligand |

Each .blend has a six-second preview camera move, lights, materials and editable geometry. Use camera view and rendered shading to inspect the set. The cell project arranges the four assets side by side. The preview uses straight sets before the runtime camera path bends them. Motion, tablet erosion, fluid, receptor signaling, depth of field, backgrounds and the arrangement of repeated cells belong to the simulator. Use the running site to review the finished shots.

The chapters share visual assets across applicable medications. Colors, geometry, timing, particle density, molecular shapes and scale are illustrative. The animation does not calculate concentrations, binding affinities, delivery technique or individual outcomes. Organ views use the [anatomy atlas](ANATOMY.md). The abstract particle view remains procedural.

## Build the art

Use Python 3.13, Blender's Python package and Node.js 24. Run from the repository root. The temporary workspace keeps art tools out of the runtime and the Amplify build.

```sh
work="$(mktemp -d)"
echo "$work"
python3.13 -m venv "$work/studio"
"$work/studio/bin/python" -m pip install bpy==5.2.6
npm install --prefix "$work" @gltf-transform/core@4.5.1 @gltf-transform/functions@4.5.1 @gltf-transform/extensions@4.5.1 meshoptimizer@1.3.0
cp scripts/pack_journey.mjs "$work/"
"$work/studio/bin/python" scripts/build_journey.py "$work"
node "$work/pack_journey.mjs" "$work/raw" src/journey-models
npm test
npm run build
```

The generator writes editable projects to `$work/sources` and uncompressed GLBs to `$work/raw`. To regenerate only some projects, append their names to the Python command. Running the generator overwrites the selected .blend files. Keep a separate copy of any manual edits.

## Export an edited project

Place the .blend files in `$work/sources`. Keep mesh names unchanged and make edits in Edit Mode. Object placement and animation are reset for export. Apply any scale changes to the mesh first. The example below exports a modified stomach without saving over the source.

```sh
"$work/studio/bin/python" scripts/build_journey.py "$work" --edited gastric
node "$work/pack_journey.mjs" "$work/raw" src/journey-models
npm test
```

The exporter evaluates subdivisions, bakes short-range visibility into the lining vertices and exports in the viewer's Y-up coordinates. The camera travels toward negative Z. The packer preserves local positions, packs visibility into normalized bytes and uses Meshopt compression. Vite gives each asset a content hash on build.

## Check playback

- Start Tylenol with the sample profile. Compare 4.8, 10.9, 20.3 and 34.4 seconds. Seek back to the same point and inspect the tablet, liquid line and tissue motion.
- Select Peptides → Retatrutide → Upper arm. Inspect the move into tissue at 6.8 seconds and the receptor at 24.5 and 28.3 seconds. Repeat in portrait orientation. Keep the subject clear of the captions.
- Test a capsule, an oral liquid and switching tracks while paused. The breakup effect applies only to tablets with a supported illustration.
- Block the seven journey model requests in a fresh browser session. The chapter should still play using procedural geometry. The atlas has its own required models. Interactive rendering requires WebGL 2.
- Check sustained frame timing on each device. The interior render target starts at a lower pixel budget on narrow screens. Sustained slow frames reduce the budget and lens samples. Sustained fast frames allow recovery. Pauses and large seeks reset the sampling window.
