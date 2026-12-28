import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { microKind, microShot, subjects } from "../src/scene/microShot.ts";

test("Microscopy shows the current tissue without replacing a dedicated interior or guessing an organ", () => {
  assert.equal(microKind({ route: "Airways" }), "Lungs");
  for (const organ of subjects) {
    assert.equal(microKind({ organ }), organ);
    assert.equal(microKind({ organ, interior: "suspension" }), undefined);
  }
  for (const stage of [
    null,
    {},
    { organ: "Other" },
    { route: "Product specific" },
    { interior: "vessel" },
  ])
    assert.equal(microKind(stage), undefined);
});

test("Both microscopic cameras share a marker, seek deterministically and honor reduced motion", () => {
  for (const kind of subjects) {
    for (const progress of [0, 0.23, 0.5, 0.72, 1]) {
      const frame = microShot(kind, progress, false, false);
      const follow = microShot(kind, progress, true, false);
      assert.deepEqual(frame.beacon, follow.beacon);
      assert.ok(follow.reach < frame.reach);
      assert.ok(Math.abs(follow.x - follow.beacon[0]) < 0.15);
      assert.deepEqual(microShot(kind, progress, false, false), frame);
      for (const firstPerson of [true, false]) {
        assert.deepEqual(
          microShot(kind, progress, firstPerson, true),
          microShot(kind, 0, firstPerson, true),
        );
      }
    }
  }
});

test("Microscopy packs each Blender diorama as a single mesh with baked shadows and branch timing", async () => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let total = 0;
  for (const kind of subjects) {
    const bytes = await readFile(
      new URL(`../src/micro-models/${kind}.glb`, import.meta.url),
    );
    total += bytes.byteLength;
    assert.ok(bytes.byteLength <= 300 * 1024, kind);
    const { scene } = await loader.parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
      "",
    );
    const mesh = scene.getObjectByName(kind);
    assert.ok(mesh?.isMesh && mesh.matrixWorld.equals(scene.matrixWorld), kind);
    assert.equal(scene.children.length, 1);
    const { position, normal, _detail: detail } = mesh.geometry.attributes;
    assert.equal(position.count, normal.count);
    assert.equal(detail.count, position.count);
    assert.equal(detail.itemSize, 4);
    assert.equal(detail.normalized, true);
    assert.ok(
      mesh.geometry.index.count > 0 && mesh.geometry.index.count < 180000,
      kind,
    );
    assert.ok(position.array.every(Number.isFinite));
    let min = 1,
      max = 0;
    const pigments = new Set(),
      phases = new Set();
    for (let i = 0; i < detail.count; i++) {
      pigments.add(detail.array[i * 4]);
      min = Math.min(min, detail.getY(i));
      max = Math.max(max, detail.getY(i));
      phases.add(detail.array[i * 4 + 2] * 256 + detail.array[i * 4 + 3]);
    }
    assert.ok(pigments.size >= 3 && Math.max(...pigments) <= 7, kind);
    assert.ok(min > 0 && max - min > 0.2, kind);
    assert.ok(phases.size > 20, kind);
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
  assert.ok(total < 1.5 * 1024 * 1024);
});
