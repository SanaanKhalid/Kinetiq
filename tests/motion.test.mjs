import { test } from "node:test";
import assert from "node:assert/strict";
import { BufferGeometry, Mesh, Vector3 } from "three";
import { AtlasOrbit, AtlasOutline, chestMotion } from "../src/scene/motion.ts";

test("Chest motion keeps anchors fixed and returns to rest when rewound", () => {
  const heart = new Mesh(),
    lungs = new Mesh(),
    airway = new Mesh();
  const base = new Vector3(0.017, 1.335, 0.023);
  const apex = new Vector3(0, 1.43, 0);
  for (const t of [0.26, 2.2, 0.2, 0]) {
    chestMotion(heart, lungs, airway, t);
    assert.ok(heart.localToWorld(base.clone()).distanceTo(base) < 1e-9);
    assert.ok(lungs.localToWorld(apex.clone()).distanceTo(apex) < 1e-9);
    assert.deepEqual(lungs.scale, airway.scale);
    assert.deepEqual(lungs.position, airway.position);
    if (t === 0.26) assert.ok(heart.scale.x < 0.93);
    if (t === 2.2) assert.ok(lungs.scale.y > 1.02);
  }
  for (const mesh of [heart, lungs, airway]) {
    assert.deepEqual(mesh.scale, new Vector3(1, 1, 1));
    assert.deepEqual(mesh.position, new Vector3());
  }
});

test("Orbit and zoom follow the same path at different refresh rates, then settle", () => {
  const samples = [30, 60, 120].map((hz) => {
    const orbit = new AtlasOrbit();
    orbit.drag(120, 60, 800, false);
    orbit.magnify(1.5);
    for (let i = 0; i < hz / 10; i++)
      assert.ok(orbit.step(1000 / hz, false, false, false));
    const sample = [orbit.yaw, orbit.pitch, orbit.zoom];
    for (let i = 0; i < hz; i++) orbit.step(1000 / hz, false, false, false);
    assert.equal(orbit.step(1000 / hz, false, false, false), false);
    assert.equal(orbit.zoom, 1.5);
    return sample;
  });
  for (const sample of samples)
    sample.forEach((v, i) => assert.ok(Math.abs(v - samples[0][i]) < 1e-9));
});

test("Fit and focus ease between pivots, support interruption and snap with reduced motion", () => {
  const orbit = new AtlasOrbit();
  orbit.frame(new Vector3(0, 1, 0), 1);
  orbit.reset();
  for (let i = 0; i < 6; i++) orbit.step(40, false, false, false);
  const pivot = new Vector3(0, 1.6, 0);
  assert.ok(Math.abs(orbit.frame(pivot, 0.25) - 0.5) < 1e-9);
  assert.ok(Math.abs(pivot.y - 1.3) < 1e-9);
  orbit.reset();
  const next = new Vector3();
  assert.ok(Math.abs(orbit.frame(next, 2) - 0.5) < 1e-9);
  assert.deepEqual(next, pivot);
  assert.equal(orbit.step(16, true, false, false), false);
  assert.equal(orbit.frame(new Vector3(), 2), 2);
});

test("Auto-rotation pauses while dragging and reset takes the short arc", () => {
  const orbit = new AtlasOrbit();
  const initial = orbit.yaw;
  for (let i = 0; i < 600; i++) orbit.step(1000 / 30, false, true, false);
  const angle = orbit.yaw;
  assert.ok(Math.abs(angle - initial - 6.6) < 1e-9);
  orbit.step(16, false, true, true);
  assert.equal(orbit.yaw, angle);
  orbit.reset();
  assert.ok(Math.abs(orbit.yaw - initial) < Math.PI);
});

test("Label clearance follows the body outline at each height as the body turns", () => {
  const mesh = new Mesh(
    new BufferGeometry().setFromPoints([
      new Vector3(-0.3, 0, 0),
      new Vector3(0.3, 0, 0),
      new Vector3(0.1, 0.7, 0),
    ]),
  );
  const outline = new AtlasOutline();
  outline.project(mesh, 100, 200, 200);
  assert.equal(outline.clearance(100, 100, 1), 36);
  assert.equal(outline.clearance(100, 100, -1), 36);
  assert.equal(outline.clearance(100, 30, 1), 16);
  mesh.rotation.y = Math.PI / 2;
  mesh.updateMatrixWorld();
  outline.project(mesh, 100, 200, 200);
  assert.equal(outline.clearance(100, 100, 1), 6);
});
