// Offline build only. Keep coordinates in atlas space for camera anchors,
// CPU-side pose adjustments and point sampling. See ANATOMY.md.
import { NodeIO } from "@gltf-transform/core";
import {
  EXTMeshoptCompression,
  KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { reorder } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
const [input, output] = process.argv.slice(2);
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
for (const file of (await readdir(input)).filter((s) => s.endsWith(".glb"))) {
  const doc = await io.read(join(input, file));
  for (const mesh of doc.getRoot().listMeshes()) {
    const prim = mesh.listPrimitives()[0];
    const pos = prim.getAttribute("POSITION").getArray();
    for (let i = 0; i < pos.length; i++)
      pos[i] = Math.round(pos[i] * 65536) / 65536;
    prim.getAttribute("_VISIBILITY").setNormalized(true);
  }
  await doc.transform(reorder({ encoder: MeshoptEncoder, target: "size" }));
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  doc
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  doc.getRoot().getAsset().copyright =
    "BodyParts3D / DBCLS and HuBMAP / HRA, adapted via Human Atlas. CC BY 4.0. See credits.txt.";
  await io.write(join(output, file), doc);
}
