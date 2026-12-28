import test from "node:test";
import assert from "node:assert/strict";
import { defaultProfile, tones } from "../src/science.ts";
import { conditions } from "../src/conditions.ts";
import { displayMeasurements, readMeasurements } from "../src/setup.ts";
import {
  blankModel,
  completeModel,
  decodeModel,
  encodeModel,
  modelInput,
} from "../src/modelStorage.ts";

const liver = conditions.find((c) => c.id === "liver");
const note = { id: "custom:sample note", name: "Sample note", organ: "Lungs" };
const profile = {
  ...defaultProfile,
  age: 60,
  sex: "Female",
  race: "Example",
  tone: tones[4],
  conditions: [liver, note],
};
const metric = {
  profile,
  us: false,
  input: displayMeasurements(profile, false),
};
const encoded = JSON.parse(encodeModel(metric));

test("Only model settings survive. Presets use current catalog definitions and notes stay notes", () => {
  const text = encodeModel({
    ...metric,
    medications: ["Example medication"],
    profile: { ...profile, extra: "arbitrary value" },
  });
  assert.deepEqual(JSON.parse(text).conditions, [
    "liver",
    { name: note.name, organ: "Lungs" },
  ]);
  assert.doesNotMatch(text, /Example medication|arbitrary value|aliases|terms/);
  assert.deepEqual(decodeModel(text), metric);
  assert.equal(completeModel(metric), true);
  assert.equal(completeModel(blankModel), false);
  assert.equal(
    completeModel({ ...metric, input: { ...metric.input, age: "17" } }),
    false,
  );
});

test("US measurements retain entered precision and follow later edits in metric units", () => {
  const input = { weight: "150", feet: "5", height: "4", age: "90" };
  const measured = { ...profile, ...readMeasurements(input, true) };
  const model = { profile: measured, input, us: true };
  assert.equal(measured.weight, 68);
  assert.equal(measured.height, 162.6);
  assert.deepEqual(decodeModel(encodeModel(model)), model);
  const edits = { ...measured, age: 45, height: 180 };
  assert.deepEqual(modelInput(edits, true, input), {
    ...displayMeasurements(edits, true),
    weight: "150",
  });
  const badUnits = JSON.parse(encodeModel(model));
  badUnits.imperial.weight = "300";
  assert.equal(
    decodeModel(JSON.stringify(badUnits)).input.weight,
    displayMeasurements(measured, true).weight,
  );
});

test("Missing, malformed and out-of-range records cannot initialize a profile", () => {
  for (const bad of [null, "", "null", "{bad", "[]", "true"])
    assert.equal(decodeModel(bad), undefined);
  for (const change of [
    { age: 91 },
    { height: 139 },
    { weight: 160.2 },
    { age: 18.5 },
    { age: "30" },
    { sex: "bad" },
    { tone: "#000" },
    { race: "x".repeat(49) },
    { us: 1 },
    { conditions: null },
  ]) {
    assert.equal(
      decodeModel(JSON.stringify({ ...encoded, ...change })),
      undefined,
    );
  }
});

test("Obsolete and duplicate conditions are skipped and custom notes cannot supply an organ outside the atlas", () => {
  const data = {
    ...encoded,
    conditions: [
      "retired",
      "liver",
      "liver",
      null,
      { name: "Demo", organ: "unknown" },
      { name: " " },
      { name: "x".repeat(71) },
    ],
  };
  const restored = decodeModel(JSON.stringify(data));
  assert.deepEqual(restored.profile.conditions, [
    liver,
    { id: "custom:demo", name: "Demo", organ: undefined },
  ]);
});
