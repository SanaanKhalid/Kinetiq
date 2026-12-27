import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { Vector3 } from "three";
import { atlasParts, anchors, companion } from "../src/scene/anatomy.ts";
import { AtlasQuality } from "../src/scene/quality.ts";
import { tissue } from "../src/scene/materials.ts";

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function load(file, expected) {
  const buf = await readFile(
    new URL("../src/atlas-models/" + file + ".glb", import.meta.url),
  );
  const { scene } = await loader.parseAsync(
    buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
    "",
  );
  const shapes = new Map();
  let triangles = 0;
  scene.traverse((obj) => {
    if (!obj.isMesh) return;
    const g = obj.geometry;
    const { position, normal, _visibility: sky } = g.attributes;
    assert.ok(
      obj.matrixWorld.equals(scene.matrixWorld),
      file + " must use atlas coordinates",
    );
    assert.equal(position.count, normal.count);
    assert.ok(normal.array.every(Number.isFinite));
    assert.ok(normal.array.some((x) => x > 0));
    assert.ok(
      sky.normalized && sky.itemSize === 4 && sky.count === position.count,
    );
    assert.ok(g.index.array.every((i) => i < position.count));
    assert.equal(g.index.count % 3, 0);
    assert.ok(
      position.array.every((n) => Number.isFinite(n) && Math.abs(n) < 2),
    );
    g.computeBoundingBox();
    assert.ok(!g.boundingBox.isEmpty());
    shapes.set(obj.name, g);
    triangles += g.index.count / 3;
  });
  // The glTF loader disambiguates duplicate scene/node names. Test the
  // decoded names so a suffix cannot silently break detail replacement.
  assert.deepEqual(new Set(shapes.keys()), new Set(expected), file);
  return { shapes, triangles, bytes: buf.byteLength };
}

test("Both Blender overviews fit the mobile budget and the high-resolution body stays aligned", async () => {
  const organs = await load("organs", atlasParts);
  for (const sex of ["male", "female"]) {
    let { bytes, triangles } = organs;
    for (const [name, file] of [
      ["Surface", sex],
      ["Skeleton", sex + "-bones"],
    ]) {
      const base = await load(file, [name]);
      const detail = await load(file + "-detail", [name]);
      const box = base.shapes.get(name).boundingBox;
      const high = detail.shapes.get(name).boundingBox;
      assert.ok(base.triangles < detail.triangles);
      assert.ok(
        box.min.distanceTo(high.min) < 0.01 &&
          box.max.distanceTo(high.max) < 0.01,
      );
      triangles += base.triangles;
      bytes += base.bytes;
    }
    assert.ok(triangles < 400000, sex + " overview triangle budget");
    assert.ok(bytes < 2700000, sex + " startup geometry budget");
  }
});

test("Every selectable structure has a distinct, correctly positioned Blender close-up and material", async () => {
  const { shapes } = await load("organs", atlasParts);
  assert.equal(atlasParts.length, 14);
  assert.equal(new Set(atlasParts).size, atlasParts.length);
  assert.ok(Object.keys(anchors).every((name) => shapes.has(name)));
  for (const name of atlasParts) {
    const detail = await load(name, [name]);
    const geometry = detail.shapes.get(name);
    const base = shapes.get(name);
    assert.ok(detail.triangles > base.index.count / 3, name);
    assert.ok(detail.bytes < 1150000, name + " close-up bytes");
    const center = base.boundingBox.getCenter(new Vector3());
    const close = geometry.boundingBox.getCenter(new Vector3());
    assert.ok(
      center.distanceTo(close) < 0.027,
      name + " cannot move when loaded",
    );
    const sky = geometry.attributes._visibility;
    assert.equal(sky.getW(0), 1);
    if (["Heart", "Kidneys", "Brain", "Lungs"].includes(name)) {
      const types = new Set();
      for (let i = 0; i < sky.count; i++)
        types.add(Math.round(255 * sky.getZ(i)));
      assert.deepEqual(
        types,
        new Set(name === "Brain" ? [0, 255] : [0, 128, 255]),
        name + " should include its vascular components",
      );
    }
    const material = tissue(name);
    assert.ok(material.uniforms.albedo.value.isColor);
    material.dispose();
    assert.ok(atlasParts.filter((other) => companion(name, other)).length <= 2);
  }
});

test("Atlas quality adapts during continuous motion and ignores isolated or paused frames", () => {
  const q = new AtlasQuality();
  const ratio = () => q.ratio(390, 500, 3);
  const initial = ratio();
  let now = 0;
  for (let i = 0; i < 50; i++) {
    q.sample((now += 40), true);
    q.sample((now += 60), false);
    q.sample((now += 600), true);
  }
  assert.equal(ratio(), initial);
  for (let i = 0; i < 60; i++) q.sample((now += 48), true);
  assert.ok(q.economy);
  const low = ratio();
  assert.ok(low < initial && low >= 1);
  for (let i = 0; i < 199; i++) q.sample((now += 16), true);
  assert.equal(ratio(), low);
  for (let i = 0; i < 420; i++) q.sample((now += 16), true);
  assert.equal(ratio(), initial);
  assert.ok(q.ratio(4000, 2000, 3) ** 2 * 4000 * 2000 <= 3150001);
});
