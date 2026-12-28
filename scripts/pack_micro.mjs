// Offline Blender GLBs -> one indexed primitive per tissue. Quantize only
// custom data and low bits of the coordinates to keep a shared world frame.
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
  const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0];
  const pos = prim.getAttribute("POSITION").getArray();
  for (let i = 0; i < pos.length; i++)
    pos[i] = Math.round(pos[i] * 2048) / 2048;
  const [tone, phase, ao] = ["_TONE", "_PHASE", "_AO"].map((n) =>
    prim.getAttribute(n),
  );
  const detail = new Uint8Array(tone.getCount() * 4);
  for (let i = 0; i < tone.getCount(); i++) {
    detail[4 * i] = tone.getScalar(i);
    detail[4 * i + 1] = Math.round(255 * ao.getScalar(i));
    const offset = Math.round(32767 * phase.getScalar(i));
    detail[4 * i + 2] = offset >> 8;
    detail[4 * i + 3] = offset & 255;
  }
  prim.setAttribute(
    "_DETAIL",
    doc
      .createAccessor()
      .setBuffer(tone.getBuffer())
      .setArray(detail)
      .setType("VEC4")
      .setNormalized(true),
  );
  for (const attr of [tone, phase, ao]) attr.dispose();
  await doc.transform(reorder({ encoder: MeshoptEncoder, target: "size" }));
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  doc
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  await io.write(join(output, file), doc);
  console.log(file, detail.length / 4, "vertices");
}
