// Reuse the runtime's pose correction for Blender's assembled review stage.
// The original bake files stay in neutral coordinates for export.
import { BufferAttribute, BufferGeometry } from "three";
import { fitFemalePose } from "../src/scene/pose.ts";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
const work = process.argv[2];
await mkdir(join(work, "pose"), { recursive: true });
for (const [folder, part, layer] of [
  ["female", "Surface", "surface"],
  ["female-bones", "Skeleton", "skeleton"],
  ["organs", "Arteries", "vessels"],
  ["organs", "Veins", "vessels"],
]) {
  const bytes = await readFile(join(work, "bakes", folder, part + ".mesh"));
  const n = bytes.readUInt32LE(0),
    m = bytes.readUInt32LE(4);
  const v = new Float32Array(bytes.buffer, bytes.byteOffset + 8, 3 * n);
  const f = new Uint32Array(bytes.buffer, bytes.byteOffset + 8 + 12 * n, 3 * m);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(v, 3));
  geometry.setIndex(new BufferAttribute(f, 1));
  fitFemalePose(geometry, layer);
  await writeFile(
    join(work, "pose", part + ".mesh"),
    bytes.subarray(0, 8 + 12 * (n + m)),
  );
}
