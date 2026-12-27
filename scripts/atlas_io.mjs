// Glue between Blender's evaluated geometry and Meshopt, offline only.
// A staging mesh stores [vertexCount, triangleCount], XYZ, indices,
// then (baked files only) normals and four normalized visibility bytes.
import { Document, NodeIO } from "@gltf-transform/core";
import {
  EXTMeshoptCompression,
  KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { reorder } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";
import { mkdir, readdir, readFile, writeFile, rename } from "node:fs/promises";
import { join } from "node:path";

const [action, work, folder, ...only] = process.argv.slice(2);
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({
    "meshopt.encoder": MeshoptEncoder,
    "meshopt.decoder": MeshoptDecoder,
  });
if (action === "unpack") {
  await mkdir(join(work, "base"), { recursive: true });
  for (const file of [
    "male",
    "female",
    "male-bones",
    "female-bones",
    "organs",
  ]) {
    const doc = await io.read(join(folder, file + ".glb"));
    for (const node of doc.getRoot().listNodes()) {
      if (!node.getMesh()) continue;
      const prim = node.getMesh().listPrimitives()[0];
      const p = prim.getAttribute("POSITION").getArray();
      const f = new Uint32Array(prim.getIndices().getArray());
      const n = new Uint32Array([p.length / 3, f.length / 3]);
      const out = [n, p, f].map((a) =>
        Buffer.from(a.buffer, a.byteOffset, a.byteLength),
      );
      await writeFile(
        join(
          work,
          "base",
          (file === "organs" ? node.getName() : file) + ".mesh",
        ),
        Buffer.concat(out),
      );
    }
  }
} else if (action === "pack") {
  await mkdir(folder, { recursive: true });
  const dir = join(work, "bakes");
  const folders = await readdir(dir, { withFileTypes: true });
  for (const file of only.length
    ? only
    : folders
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)) {
    const doc = new Document();
    const scene = doc.createScene("Studio");
    const buffer = doc.createBuffer();
    doc.getRoot().setDefaultScene(scene);
    const sources = (await readdir(join(dir, file)))
      .filter((s) => s.endsWith(".mesh"))
      .sort();
    if (sources.length !== (file === "organs" ? 14 : 1)) {
      throw Error(
        "Incomplete " +
          file +
          " bake. Build the full set before packing an edited overview.",
      );
    }
    for (const source of sources) {
      const data = await readFile(join(dir, file, source));
      const name = source.slice(0, -5);
      const v = data.readUInt32LE(0),
        f = data.readUInt32LE(4);
      const vert = 8,
        idx = vert + 12 * v,
        normal = idx + 12 * f,
        ao = normal + v * 12;
      if (ao + v * 4 !== data.length) throw Error("Bad buffer for " + file);
      const read = (Ctor, at, length) =>
        new Ctor(data.buffer, data.byteOffset + at, length);
      const accessor = (type, vals) =>
        doc.createAccessor().setBuffer(buffer).setType(type).setArray(vals);
      const xyz = read(Float32Array, vert, 3 * v);
      for (let i = 0; i < xyz.length; i++)
        xyz[i] = Math.round(xyz[i] * 65536) / 65536;
      const ids = read(Uint32Array, idx, 3 * f);
      const prim = doc
        .createPrimitive()
        .setAttribute("POSITION", accessor("VEC3", xyz))
        .setAttribute(
          "NORMAL",
          accessor("VEC3", read(Float32Array, normal, v * 3)),
        )
        .setAttribute(
          "_VISIBILITY",
          accessor("VEC4", read(Uint8Array, ao, v * 4)).setNormalized(true),
        )
        .setIndices(accessor("SCALAR", v < 65535 ? new Uint16Array(ids) : ids));
      const mesh = doc.createMesh(name).addPrimitive(prim);
      scene.addChild(doc.createNode(name).setMesh(mesh));
    }
    await doc.transform(reorder({ encoder: MeshoptEncoder, target: "size" }));
    doc.createExtension(KHRMeshQuantization).setRequired(true);
    doc
      .createExtension(EXTMeshoptCompression)
      .setRequired(true)
      .setEncoderOptions({
        method: EXTMeshoptCompression.EncoderMethod.FILTER,
      });
    doc.getRoot().getAsset().copyright =
      "BodyParts3D / DBCLS and HuBMAP / HRA, adapted via Human Atlas. CC BY 4.0. See credits.txt.";
    const out = join(folder, file + ".glb");
    const bytes = await io.writeBinary(doc);
    await writeFile(out + ".tmp", bytes);
    await rename(out + ".tmp", out);
    console.log(file, bytes.byteLength);
  }
} else throw Error("Expected unpack or pack");
