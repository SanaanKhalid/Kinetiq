// Offline only. Keep art-space coordinates unchanged for camera and particle paths.
import { NodeIO } from "@gltf-transform/core";
import {
  EXTMeshoptCompression,
  KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { reorder } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import { readdir, mkdir } from "node:fs/promises";
import { join } from "node:path";

const [input, output] = process.argv.slice(2);
await mkdir(output, { recursive: true });
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
for (const file of (await readdir(input)).filter((n) => n.endsWith(".glb"))) {
  const doc = await io.read(join(input, file));
  for (const mesh of doc.getRoot().listMeshes()) {
    const prim = mesh.listPrimitives()[0];
    const pos = prim.getAttribute("POSITION").getArray();
    for (let i = 0; i < pos.length; i++)
      pos[i] = Math.round(pos[i] * 4096) / 4096;
    const visibility = prim.getAttribute("_VISIBILITY");
    if (mesh.getName() === "Lining") {
      const values = visibility.getArray();
      const bytes = new Uint8Array(values.length * 4);
      for (let i = 0; i < values.length; i++)
        bytes[i * 4] = Math.round(values[i] * 255);
      visibility.setArray(bytes).setType("VEC4").setNormalized(true);
    } else visibility.dispose();
  }
  await doc.transform(reorder({ encoder: MeshoptEncoder, target: "size" }));
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  doc
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  await io.write(join(output, file), doc);
}
