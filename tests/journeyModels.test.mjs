import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { JourneyQuality } from "../src/scene/quality.ts";

const packs = {
  passage: ["Lining"],
  gastric: ["Lining"],
  villi: ["Lining"],
  vessel: ["Lining"],
  cells: ["Disc", "Leukocyte", "Villus", "Lobule"],
  depot: ["Capillary", "Collagen", "Venule"],
  receptor: ["Helices", "Ligand"],
};

test("Blender chapters decode with the expected meshes, coordinates and shading", async () => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let total = 0;
  for (const [file, names] of Object.entries(packs)) {
    const bytes = await readFile(
      new URL("../src/journey-models/" + file + ".glb", import.meta.url),
    );
    total += bytes.byteLength;
    const { scene } = await loader.parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
      "",
    );
    for (const name of names) {
      const obj = scene.getObjectByName(name);
      const label = file + " / " + name;
      assert.ok(obj?.isMesh, label);
      assert.ok(
        obj.matrixWorld.equals(scene.matrixWorld),
        label + " must be in common local space",
      );
      const geometry = obj.geometry;
      const { position: p, normal: n, _visibility: sky } = geometry.attributes;
      assert.ok(
        p.count > 0 && n.count === p.count && geometry.index.count % 3 === 0,
        label,
      );
      geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox;
      assert.ok([...min, ...max].every(Number.isFinite), label);
      if (name !== "Lining") continue;
      assert.ok(
        min.z <= -34 && max.z >= 6,
        label + " must cover the entire camera rail",
      );
      assert.equal(sky.count, p.count);
      assert.equal(sky.normalized, true);
      let darkest = 1,
        brightest = 0,
        radial = 0;
      for (let i = 0; i < p.count; i++) {
        darkest = Math.min(darkest, sky.getX(i));
        brightest = Math.max(brightest, sky.getX(i));
        radial += p.getX(i) * n.getX(i) + p.getY(i) * n.getY(i);
      }
      assert.ok(
        radial / p.count < -1,
        label + " normals should face the inside",
      );
      assert.ok(
        brightest - darkest > 0.2 && brightest <= 1 && darkest > 0,
        label + " needs baked shading",
      );
    }
  }
  assert.ok(
    total < 3 * 1024 * 1024,
    "Combined compressed chapter assets should stay under 3 MiB",
  );
});

test("Quality ignores pauses, backwards seeks, isolated stalls and tab changes", () => {
  const quality = new JourneyQuality(false);
  const initial = quality.pixels;
  let now = 0;
  for (let i = 0; i < 60; i++) {
    quality.sample((now += 60), 0.43);
    quality.sample((now += 40), 0.1);
    quality.sample((now += 850), 0.12);
    quality.sample((now += 38), 0.13);
  }
  assert.equal(quality.pixels, initial);
});

test("Quality reacts to sustained stutter and recovers gradually with spare time", () => {
  const quality = new JourneyQuality(false);
  const compact = new JourneyQuality(true);
  const initial = quality.pixels;
  assert.ok(compact.pixels < initial);
  let t = 0,
    now = 0;
  function frames(n, dt) {
    for (let i = 0; i < n; i++) quality.sample((now += dt), (t += 0.0006));
  }
  frames(13, 48);
  assert.equal(quality.pixels, initial);
  frames(1, 48);
  assert.ok(quality.pixels < initial);
  frames(84, 48);
  const low = quality.pixels;
  assert.equal(quality.economy, true);
  assert.ok(low < compact.pixels);
  frames(179, 16);
  assert.equal(quality.pixels, low);
  frames(1, 16);
  assert.ok(quality.pixels > low && quality.pixels < initial);
  frames(720, 16);
  assert.equal(quality.pixels, initial);
  assert.equal(quality.economy, false);
});
