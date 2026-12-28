# Editing the Blender journey

The simulator uses seven original Blender projects for the dose and six for microscopic tissues. The browser downloads compressed geometry by chapter. Three.js lights and animates the sets, places the drug and repeated cells, and lets the viewer steer or seek. The seven dose assets total about 2.1 MB. The six tissue assets add less than 1.5 MiB across all journeys. No Blender installation is needed to run the site.

| Blender project | Contents |
| --- | --- |
| `passage` | An esophageal passage with lengthwise pleats |
| `gastric` | An asymmetric chamber with branching surface folds |
| `villi` | The intestinal wall behind the instanced villi |
| `vessel` | The vessel wall behind the moving cells |
| `cells` | A red blood cell, white blood cell, villus and fat lobule |
| `depot` | Branching vessels and collagen strands in the subcutaneous illustration |
| `receptor` | A schematic receptor and an approaching ligand |

Each of these seven .blend files has a six-second preview camera move, lights, materials and editable geometry. Use camera view and rendered shading to inspect the set. The cell project arranges the four assets side by side. The preview uses straight sets before the runtime camera path bends them. Motion, tablet erosion, fluid, receptor signaling, depth of field, backgrounds and the arrangement of repeated cells belong to the simulator. Use the running site to review the finished shots.

The chapters share visual assets across applicable medications. Colors, geometry, timing, particle density, molecular shapes and scale are illustrative. The animation does not calculate concentrations, binding affinities, delivery technique or individual outcomes. Organ views use the [anatomy atlas](ANATOMY.md). The abstract particle view remains procedural.

## Crossing into a tissue

The liver lobule, neuron, glomerulus, pancreatic islet, cardiac muscle and alveoli have their own Blender mesh projects. The geometry includes baked contact shadows and per-vertex timing. [The browser](src/scene/micro.ts) adds lighting, movement, a gold marker and a depth-aware lens. [Shot selection](src/scene/microShot.ts) uses only the active chapter. The viewer can see the exterior while an asset loads or if it fails. Stomach, intestine and artery effect chapters revisit the corresponding interiors with the entry props removed.

**Cinematic** opens with the organ. **First person** follows the marker directly. **Whole body** keeps the same playhead while the user rotates and zooms. The body map follows the same route curves and site selection. Unlocated events have no map pin. The transition reuses one GPU snapshot, with no snapshot during scrubbing or reduced motion. Each inactive scene releases its full-size render target.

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
cp scripts/pack_micro.mjs "$work/"
"$work/studio/bin/python" scripts/build_micro.py "$work/micro"
node "$work/pack_micro.mjs" "$work/micro/raw" src/micro-models
npm test
npm run build
```

Microscopic projects go to `$work/micro/sources`. The tissue mesh packer expects `_TONE`, `_PHASE` and `_AO` vertex attributes. Keep the two raw export directories separate.

The dose generator writes editable projects to `$work/sources` and uncompressed GLBs to `$work/raw`. To regenerate only some projects, append their names to the Python command. Running the generator overwrites the selected .blend files. Keep a separate copy of any manual edits.

## Export an edited project

Place the .blend files in `$work/sources`. Keep mesh names unchanged and make edits in Edit Mode. Object placement and animation are reset for export. Apply any scale changes to the mesh first. The example below exports a modified stomach without saving over the source.

```sh
"$work/studio/bin/python" scripts/build_journey.py "$work" --edited gastric
node "$work/pack_journey.mjs" "$work/raw" src/journey-models
cp scripts/pack_micro.mjs "$work/"
"$work/studio/bin/python" scripts/build_micro.py "$work/micro"
node "$work/pack_micro.mjs" "$work/micro/raw" src/micro-models
npm test
```

The exporter evaluates subdivisions, bakes short-range visibility into the lining vertices and exports in the viewer's Y-up coordinates. The camera travels toward negative Z. The packer preserves local positions, packs visibility into normalized bytes and uses Meshopt compression. Vite gives each asset a content hash on build.

## Check playback

- Start Tylenol with the sample profile. Compare 4.8, 10.9, 20.3 and 34.4 seconds. Seek back to the same point and inspect the tablet, liquid line and tissue motion.
- Select Peptides → Retatrutide → Upper arm. Inspect the move into tissue at 6.8 seconds and the receptor at 24.5 and 28.3 seconds. Repeat in portrait orientation. Keep the subject clear of the captions.
- At 28.5 seconds in Tylenol, switch among the three views. Verify that the liver lobule and exterior share the playhead. Compare the brain at 42 seconds and kidneys at 49 seconds. Block the six microscopic models and repeat. The atlas should remain interactive and the tissue labels should stay hidden.
- Test a capsule, an oral liquid and switching tracks while paused. The breakup effect applies only to tablets with a supported illustration.
- Block the seven journey model requests in a fresh browser session. The chapter should still play using procedural geometry. The atlas has its own required models. Interactive rendering requires WebGL 2.
- Check sustained frame timing on each device. The interior render target starts at a lower pixel budget on narrow screens. Sustained slow frames reduce the budget and lens samples. Sustained fast frames allow recovery. Pauses and large seeks reset the sampling window.
