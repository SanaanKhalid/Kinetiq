import { test } from "node:test";
import assert from "node:assert/strict";
import drugs, {
  entry,
  initial,
  makeCurve,
  pairs,
  spans,
} from "../src/science.ts";
const get = (name) => entry(drugs.find((drug) => drug.name === name));
const near = (a, b) =>
  assert.ok(Math.abs(a - b) < 1e-8, a + " differs from " + b);

test("Each single reference dose has a peak at the declared example time", () => {
  for (const drug of drugs.filter((d) => d.peak)) {
    const f = makeCurve({
      ...entry(drug),
      repeat: 0,
      dose: drug === initial.drug ? 1 : drug.doses[0],
    });
    near(f(0), 0);
    near(f(drug.peak), 1);
    assert.ok(f(drug.peak - 0.01) < 1 && f(drug.peak + 0.01) < 1, drug.name);
  }
});
test("Changing amount scales the reference, and a later dose cannot appear early", () => {
  const late = makeCurve({ ...initial, start: 31.5, dose: 2 });
  near(late(31), 0);
  near(late(31.5), 0);
  near(late(31.5 + 48), 2);
});
test("Closed-form repeated exposure equals an explicit sum, even at one year", () => {
  for (const drug of drugs.filter((d) => d.interval)) {
    const single = makeCurve({ ...entry(drug), repeat: 0 });
    const repeat = makeCurve(entry(drug));
    for (const t of [0, 2.25, 168, 170.5, ...spans]) {
      let total = 0;
      for (let h = t; h >= 0; h -= drug.interval) total += single(h);
      near(total, repeat(t));
    }
  }
});
test("Research decay has no example doses and halves in six days", () => {
  const research = get("Retatrutide");
  assert.deepEqual(research.drug.doses, []);
  near(makeCurve(research)(144), 0.5);
});
test("Mechanism-only entries do not fabricate exposure", () => {
  for (const drug of drugs.filter((d) => !d.half)) {
    near(makeCurve(entry(drug))(2), 0);
    assert.equal(drug.doses.length, 0);
  }
});
test("Every unordered pair appears once. Uncovered pairs have no safety verdict", () => {
  const all = pairs(drugs.map(entry));
  assert.equal(all.length, (drugs.length * (drugs.length - 1)) / 2);
  assert.equal(all.filter((p) => p.note).length, 19);
  for (const p of all) {
    const reverse = pairs([entry(p.second), entry(p.first)])[0];
    assert.equal(reverse.note, p.note);
    assert.equal(reverse.source, p.source);
    if (p.note) assert.match(p.source, /^https:\/\//);
  }
  const [unknown] = pairs([get("Retatrutide"), get("Metformin")]);
  assert.equal(unknown.note, undefined);
  assert.equal(unknown.source, undefined);
});
test("A published observation is preserved across schedules without editing the curve", () => {
  const a = get("Acetaminophen");
  const [comparison] = pairs([{ ...a, start: 48 }, get("Tirzepatide")]);
  assert.match(comparison.note, /50%/);
  near(makeCurve(a)(a.drug.peak), 1);
});
