import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { fitFemalePose } from "../src/scene/pose.ts";

async function model(file) {
  const bytes = await readFile(
    new URL("../public/models/" + file + ".glb", import.meta.url),
  );
  const gltf = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
      "",
    );
  return gltf.scene;
}

test("Shared vessels follow the female limbs without moving the torso or original geometry", async () => {
  const organs = await model("organs");
  for (const name of ["Arteries", "Veins"]) {
    const original = organs.getObjectByName(name).geometry;
    const saved = original.attributes.position.array.slice();
    const copy = original.clone();
    fitFemalePose(copy, "vessels");
    const before = original.attributes.position;
    const after = copy.attributes.position;
    const arms = new Set();
    const legs = new Set();
    for (let i = 0; i < before.count; i++) {
      const x = before.getX(i),
        y = before.getY(i);
      if ((Math.abs(x) < 0.13 && y >= 0.9) || y > 1.4) {
        assert.equal(after.getX(i), x);
        assert.equal(after.getY(i), y);
        assert.equal(after.getZ(i), before.getZ(i));
      }
      if (y > 0.1 && y < 0.3) {
        legs.add(Math.sign(x));
        assert.ok(Math.abs(after.getX(i)) > 0.07);
        assert.ok((after.getX(i) - x) * Math.sign(x) > 0.04);
      }
      if (Math.abs(x) > 0.2 && y > 0.9 && y < 1.0) {
        arms.add(Math.sign(x));
        assert.ok((after.getX(i) - x) * Math.sign(x) > 0.07);
      }
    }
    assert.equal(arms.size, 2);
    assert.equal(legs.size, 2);
    assert.deepEqual(original.attributes.position.array, saved);
  }
});

test("Packed anatomy decodes in atlas coordinates with normals and baked visibility", async () => {
  for (const file of [
    "male",
    "female",
    "male-bones",
    "female-bones",
    "organs",
  ]) {
    const scene = await model(file);
    const names = new Set();
    scene.traverse((mesh) => {
      if (!mesh.isMesh) return;
      names.add(mesh.name);
      const g = mesh.geometry;
      const { position, normal, _visibility: visibility } = g.attributes;
      assert.equal(normal.count, position.count);
      assert.equal(visibility.count, position.count);
      assert.ok(visibility.normalized);
      assert.ok(normal.array.some((x) => x !== 0));
      assert.ok(visibility.array.some((x) => x !== 0));
      assert.ok(
        position.array.every((v) => Number.isFinite(v) && Math.abs(v) < 2),
      );
      assert.ok(g.index.array.every((i) => i < position.count));
      assert.equal(g.index.count % 3, 0);
    });
    const required =
      file === "organs"
        ? [
            "Heart",
            "Brain",
            "Stomach",
            "Esophagus",
            "Intestines",
            "Lungs",
            "Liver",
            "Pancreas",
            "Arteries",
            "Veins",
            "Kidneys",
            "Airways",
            "Spleen",
            "Gallbladder",
          ]
        : [file.endsWith("-bones") ? "Skeleton" : "Surface"];
    assert.deepEqual(names, new Set(required));
  }
});
