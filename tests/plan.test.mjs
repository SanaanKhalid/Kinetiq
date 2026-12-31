import assert from "node:assert/strict";
import test from "node:test";
import { loadLibrary, read } from "./fixtures.mjs";
import drugs, {
  defaultProfile,
  entry,
  label,
  makeCurve,
} from "../src/science.ts";
import { assess, directoryDrug, events } from "../src/atlas.ts";
import { conditions, reviewConditions, reviewDrug } from "../src/conditions.ts";
import { temporaryEntry } from "../src/delivery.ts";
import { diagnosisDirectory } from "../src/indications.ts";
import { diagnosisGroups, diagnosisStory } from "../src/planView.ts";
import { planWarnings } from "../src/planWarnings.ts";
import { decodeModel, encodeModel } from "../src/modelStorage.ts";
import { displayMeasurements } from "../src/setup.ts";
import { anchors } from "../src/scene/anatomy.ts";

const library = loadLibrary();
const atlas = { library, evidence: read("evidence") };
const data = read("condition-labels");
const drug = (name) => drugs.find((d) => d.name === name);
function product(name) {
  const term = library.terms.find(([display]) => display === name);
  return directoryDrug(term, term[3][0]);
}
const condition = (id) => conditions.find((c) => c.id === id);
const linked = (name, diagnosis) => ({ ...entry(drug(name)), diagnosis });
function warnings(list, profile = []) {
  const selected = reviewConditions(profile, list);
  const findings = list.map(({ drug }) => reviewDrug(drug, selected, data));
  return planWarnings(list, assess(list, atlas), findings);
}

test("A single diagnosis compares only supported long-term roles and action sites in both modes", () => {
  const list = [
    linked("Metformin", "type2"),
    linked("Insulin", "type2"),
    linked("Ibuprofen", "type2"),
    { ...temporaryEntry(drug("Insulin")), diagnosis: "type2" },
    linked("Acetaminophen", "fever"),
    entry(drug("Lisinopril")),
  ];
  const groups = diagnosisGroups(list);
  assert.deepEqual([...groups.keys()], ["type2", "fever"]);
  assert.deepEqual(groups.get("type2").background, [
    { entry: list[2], index: 2 },
  ]);
  for (const advanced of [false, true]) {
    const story = diagnosisStory(
      groups.get("type2"),
      library,
      advanced,
      "Male",
    );
    assert.deepEqual(
      story.stages.map((s) => s.title),
      ["Type 2 diabetes", "Metformin", "Insulin"],
    );
    assert.ok(story.overview.targets.includes("Liver"));
    assert.ok(!story.overview.targets.includes("Kidneys"));
    for (const member of story.members) {
      assert.ok(member.sites.length);
      assert.match(member.link.source, /^https:/);
    }
    assert.equal(/PI3K/.test(story.stages[2].caption), advanced);
  }
});

test("A background-only diagnosis view offers separate journeys without inventing a treatment site", () => {
  const list = [temporaryEntry(drug("Insulin")), linked("Ibuprofen", "type2")];
  const group = diagnosisGroups(list).get("type2");
  for (const advanced of [false, true]) {
    const story = diagnosisStory(group, library, advanced, "Male");
    assert.deepEqual(story.background, [{ entry: list[1], index: 1 }]);
    assert.equal(story.members.length, 0);
    assert.equal(story.stages.length, 1);
    assert.match(story.stages[0].caption, /No verified use/);
    assert.deepEqual(story.cueAt(0, 0.5), { targets: [] });
    assert.match(story.conditionSource, /^https:/);
  }
});

test("Every regular product can be grouped; trials never create a diagnosis group", () => {
  const { all } = diagnosisDirectory(library, true);
  for (const medication of all) {
    const regular = { ...entry(medication), diagnosis: "type2" };
    const trial = { ...temporaryEntry(medication), diagnosis: "type2" };
    const group = diagnosisGroups([regular, trial]).get("type2");
    assert.equal(group.members.length + group.background.length, 1);
    assert.equal((group.members[0] ?? group.background[0]).entry, regular);
    assert.equal(trial.repeat, 0);
  }
});

test("Obesity narration marks the brain while the overview retains other action sites", () => {
  const group = diagnosisGroups([
    linked("Semaglutide", "obesity"),
    linked("Tirzepatide", "obesity"),
  ]).get("obesity");
  for (const advanced of [false, true]) {
    const { members, overview } = diagnosisStory(
      group,
      library,
      advanced,
      "Male",
    );
    assert.ok(overview.targets.includes("Pancreas"));
    for (const member of members) {
      assert.equal(member.cue.pin, "Brain");
      assert.deepEqual(member.cue.targets, ["Brain"]);
    }
  }
});

test("A region-only overview respects the same anatomy limits as its chapter", () => {
  const group = diagnosisGroups([linked("Sildenafil", "ed")]).get("ed");
  const story = diagnosisStory(group, library, true, "Male");
  assert.equal(story.overview.label, "Penis, erectile tissue");
  assert.deepEqual(story.cueAt(0, 1), story.cueAt(1, 0));
  assert.deepEqual(diagnosisStory(group, library, true, "Female").overview, {
    targets: [],
  });
});

test("The overview cycles through distinct regions without dropping organ highlights", () => {
  const products = diagnosisDirectory(library, true).linked.get("pain");
  const list = ["ZOSTRIX (Topical)", "Menthol/Pectin (Oral Lozenge)"].map(
    (name) => ({
      ...entry(products.find((d) => d.selection?.display === name)),
      diagnosis: "pain",
    }),
  );
  const group = diagnosisGroups([...list, linked("Acetaminophen", "pain")]).get(
    "pain",
  );
  const story = diagnosisStory(group, library, true, "Male");
  assert.equal(story.cueAt(0, 0).label, "Skin");
  assert.equal(story.cueAt(0, 1).label, "Throat");
  assert.ok(story.overview.targets.length);
  assert.deepEqual(story.cueAt(0, 1).targets, story.overview.targets);
});

test("A trial remains a single event without a diagnosis across a formulation change", () => {
  const first = temporaryEntry(drug("Ibuprofen"));
  const changed = temporaryEntry(product("Ibuprofen (Oral Pill)"), first);
  for (const trial of [first, changed]) {
    assert.equal(trial.temporary, true);
    assert.equal(trial.diagnosis, undefined);
    assert.deepEqual(events(trial, 8760), {
      count: 1,
      previous: 0,
      next: null,
    });
  }
});

test("A remembered condition still informs new plans without altering example clearance", () => {
  const profile = { ...defaultProfile, conditions: [condition("liver")] };
  const saved = decodeModel(
    encodeModel({
      profile,
      us: false,
      input: displayMeasurements(profile, false),
    }),
  );
  const medication = entry(drug("Sildenafil"));
  const baseline = makeCurve(medication)(8);
  const [warning] = warnings([medication], saved.profile.conditions);
  assert.equal(warning.organ, "Liver");
  assert.match(warning.note, /more slowly.*cannot predict/);
  assert.equal(makeCurve(medication)(8), baseline);
  const selected = reviewConditions(saved.profile.conditions, [
    linked("Sildenafil", "liver"),
    linked("Metformin", "type2"),
  ]);
  assert.deepEqual(
    selected.map((c) => c.id),
    ["liver", "type2"],
  );
  assert.deepEqual(
    saved.profile.conditions.map((c) => c.id),
    ["liver"],
  );
});

test("Apixaban, temporary ibuprofen and kidney disease yield two independently sourced body markers", () => {
  // The RxTerms tablet crosswalk also includes combination kits.
  const aurobindoTablets = label("00872852-680a-41b3-901b-b991b12a176d");
  for (const [a, b] of [
    [drug("Apixaban"), drug("Ibuprofen")],
    [product("ELIQUIS (Oral Pill)"), product("ADVIL (Oral Pill)")],
    [drug("Apixaban"), product("Ibuprofen (Chewable)")],
    [drug("Apixaban"), product("Ibuprofen (Oral Liquid)")],
  ]) {
    const plan = [entry(a), temporaryEntry(b)];
    for (const list of [plan, [...plan].reverse()]) {
      const result = warnings(list, [condition("kidney")]);
      assert.deepEqual(
        result.map((w) => [w.organ, w.mechanism]),
        [
          ["Arteries", "bleeding"],
          ["Kidneys", "filtration"],
        ],
      );
      assert.match(result[0].note, /bleeding/);
      assert.match(result[1].note, /blood flow/);
      assert.notEqual(result[0].source, result[1].source);
      assert.equal(result[1].source, aurobindoTablets);
      for (const warning of result) {
        assert.match(warning.source, /^https:\/\/dailymed\.nlm\.nih\.gov/);
        assert.ok(anchors[warning.organ]);
      }
    }
  }
});

test("A contraindication without an organ stays in the plan alongside a mapped warning", () => {
  const result = warnings(
    [entry(drug("Semaglutide"))],
    [condition("kidney"), condition("mtc")],
  );
  assert.deepEqual(
    result.map((w) => w.organ),
    ["Kidneys", undefined],
  );
  assert.match(result[1].note, /contraindication/);
  assert.match(result[1].source, /^https:/);
});

test("Plan-wide review checks linked diagnoses, not custom notes or mere label references", () => {
  const trial = temporaryEntry(drug("Ibuprofen"));
  assert.equal(
    warnings([linked("Metformin", "kidney"), trial]).find(
      (w) => w.mechanism === "filtration",
    ).organ,
    "Kidneys",
  );
  assert.deepEqual(
    warnings(
      [trial],
      [{ id: "custom:kidney", name: "Kidney", organ: "Kidneys" }],
    ),
    [],
  );
  assert.deepEqual(
    warnings([entry(product("Ibuprofen (Injectable)"))], [condition("kidney")]),
    [],
  );
  assert.deepEqual(warnings([entry(drug("Acetaminophen")), trial]), []);
});
