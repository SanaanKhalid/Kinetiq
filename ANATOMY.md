# Building the reference anatomy

The [Blender atlas](HUMAN.md) uses the five files in [src/models](src/models) as reference inputs. These files also serve as a fallback if an overview download fails. Vite gives each web model a content hash. The web build does not need Blender, Python or access to the original studies. The following steps are for rebuilding the reference inputs themselves.

## Source and limits

- The [pinned Human Atlas export](https://github.com/slorksmo/Human-Atlas/tree/5bb5713aab18d7fe9380c3339eb09f173491ea06/public/models) supplies BodyParts3D surfaces, bone, vessels, brain, cardiac walls, airways and selected abdominal organs. The [source attribution](https://github.com/slorksmo/Human-Atlas/blob/5bb5713aab18d7fe9380c3339eb09f173491ea06/public/ATTRIBUTION.md) describes the underlying studies.
- The remaining organs and the female reference surface and lower skeleton come from the previous Kinetiq atlas at commit `0cd4afa`. Use the original files from that commit to avoid smoothing an already processed mesh again. Keep the [CC BY 4.0 notices](public/credits.txt) with derivative assets.
- Both bodies share an illustrative organ set. The female skeleton retains a fitted BodyParts3D skull. The [pose adjustments](src/scene/pose.ts) fit the limbs to the reference surfaces and do not reproduce the anatomy of an individual. Small intersections remain possible around joints, fingers and toes. Surface view uses stylized clothing and a procedural visor.
- Heart contraction, breathing, lighting, movement and particle positions are visual cues. These effects are independent of medication dose and do not estimate vital signs or clinical outcomes.

## Offline rebuild

Use Python 3.12 and Node 24. Run these commands at the repository root in a clone with the baseline commit available. The temporary directory keeps the offline toolchain separate from the app's dependencies.

```sh
work=$(mktemp -d)
mkdir -p "$work/baseline" "$work/packed"
for name in female female-bones organs; do
  git show "0cd4afa:public/models/$name.glb" > "$work/baseline/$name.glb"
done
python3.12 -m venv "$work/env"
"$work/env/bin/python" -m pip install numpy==2.5.5 scipy==1.18.1 trimesh==5.2.6 \
  libigl==2.6.3 fast-simplification==0.2.0 networkx==3.7
"$work/env/bin/python" scripts/build_anatomy.py "$work/source" "$work/baseline" "$work/raw"
cp scripts/pack_anatomy.mjs "$work/"
npm install --prefix "$work" @gltf-transform/core@4.5.1 @gltf-transform/functions@4.5.1 \
  @gltf-transform/extensions@4.5.1 meshoptimizer@1.3.0
node "$work/pack_anatomy.mjs" "$work/raw" "$work/packed"
```

The [builder](scripts/build_anatomy.py) downloads and caches the source chunks. To rebuild a subset, append one or more model names without the extension. It keeps adjacent bones and vessel branches separate, refines surface contours, fits a smooth front panel to the suit and computes angle-weighted normals. An offline 64-ray occlusion pass stores sky visibility in the first channel of the normalized `_VISIBILITY` attribute per vertex. Sampling and simplification can produce small differences across rebuilds.

The [packer](scripts/pack_anatomy.mjs) snaps positions to a 1/65536 metre grid, reorders vertices and compresses the result with Meshopt. It keeps positions in metres so the camera anchors, markers and particles all share the same coordinates. The renderer uses Three.js's Meshopt decoder and its glTF loader exposes the baked attribute as `_visibility`.

After inspecting the generated files, copy them into the working tree and run the checks with the app dependencies installed.

```sh
cp "$work"/packed/*.glb src/models/
npm test
npm run build
npm run preview
```

Regenerate the [Blender scenes and runtime models](HUMAN.md) to propagate changes in the references. Check both profiles in Anatomy, X-ray and Surface, including full-body fit, rotation, switching while loading, and chest and brain close-ups. Compare the same timeline positions with and without reduced motion. Verify the production build requests the hashed GLBs from `/assets/`. For legacy meshes that only contain positions, the renderer reconstructs normals and assumes full visibility.
