import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { fitFemalePose } from "../src/scene/pose.ts";

async function model(file) {
  const bytes = await readFile(
    new URL("../public/models/" + file + ".glb", import.meta.url),
  );
  const gltf = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    "",
  );
  return gltf.scene;
}

test("Arm vessels follow the female forearms without moving the torso or original geometry", async () => {
  const organs = await model("organs");
  for (const name of ["Arteries", "Veins"]) {
    const original = organs.getObjectByName(name).geometry;
    const copy = original.clone();
    fitFemalePose(copy, "vessels");
    const before = original.attributes.position;
    const after = copy.attributes.position;
    const arms = new Set();
    for (let i = 0; i < before.count; i++) {
      const x = before.getX(i),
        y = before.getY(i);
      if (Math.abs(x) < 0.13 || y < 0.7 || y > 1.4) {
        assert.equal(after.getX(i), x);
        assert.equal(after.getY(i), y);
        assert.equal(after.getZ(i), before.getZ(i));
      }
      if (Math.abs(x) > 0.2 && y > 0.9 && y < 1.0) {
        arms.add(Math.sign(x));
        assert.ok((after.getX(i) - x) * Math.sign(x) > 0.07);
      }
    }
    assert.equal(arms.size, 2);
  }
});
