import { test } from "node:test";
import assert from "node:assert/strict";
import { Mesh, ShaderMaterial } from "three";
import { atlasParts } from "../src/scene/anatomy.ts";
import { boneMaterial, tissue } from "../src/scene/materials.ts";
import { livingMotion } from "../src/scene/motion.ts";

function atlas() {
  const parts = Object.fromEntries(
    atlasParts.map((name) => [name, new Mesh(undefined, tissue(name))]),
  );
  const shell = new ShaderMaterial();
  const skeleton = boneMaterial();
  return {
    parts,
    shell,
    skeleton,
    seek: (seconds) => livingMotion(parts, shell, skeleton, seconds),
  };
}

test("Every organ, the ribs and the shell share a seekable playhead", () => {
  const { parts, shell, skeleton, seek } = atlas();
  // Preview rendering may compile all of the tissue programs before
  // playback, so the uniform must exist while portraits are drawn.
  for (const { material } of Object.values(parts)) {
    assert.deepEqual(material.uniforms.life.value.toArray(), [0, 0, 0, 0]);
    assert.ok(material.uniforms.activity.value > 0);
  }
  seek(0.26);
  const signal = shell.uniforms.life.value;
  assert.equal(skeleton.uniforms.life.value, signal);
  for (const { material } of Object.values(parts)) {
    assert.equal(material.uniforms.life.value, signal);
  }
  const contraction = signal.clone();
  assert.equal(signal.y, 1);
  assert.ok(parts.Heart.scale.x < 0.93);
  seek(2.2);
  assert.equal(signal.z, 1);
  assert.equal(signal.w, 2.2);
  assert.equal(parts.Airways.scale.y, parts.Lungs.scale.y);
  seek(0.26);
  assert.deepEqual(signal, contraction);
  seek(0);
  assert.deepEqual(signal.toArray(), [0, 0, 0, 0]);
});

test("An independent atlas can stay at rest while another plays", () => {
  const preview = atlas();
  const playback = atlas();
  preview.seek(0);
  playback.seek(4.16);
  for (const name of atlasParts) {
    assert.equal(preview.parts[name].material.uniforms.life.value.w, 0);
    assert.equal(playback.parts[name].material.uniforms.life.value.w, 4.16);
  }
});

test("Distinct organ effects share only two tissue shader programs", () => {
  const { parts } = atlas();
  const variant = (name) => parts[name].material.uniforms.activity.value;
  assert.notEqual(variant("Arteries"), variant("Veins"));
  assert.notEqual(variant("Brain"), variant("Heart"));
  assert.notEqual(variant("Stomach"), variant("Intestines"));
  const programs = new Set();
  for (const { material } of Object.values(parts)) {
    programs.add(
      JSON.stringify([
        material.defines,
        material.vertexShader,
        material.fragmentShader,
      ]),
    );
  }
  assert.equal(programs.size, 2);
});
