import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import drugs, { defaultProfile, entry } from "../src/science.ts";
import { assess, directoryDrug, pairRisks, activeNames } from "../src/atlas.ts";
import { conditions, reviewCondition } from "../src/conditions.ts";
import { encodeModel, decodeModel, modelInput } from "../src/modelStorage.ts";
import { journey, journeyTarget, locate } from "../src/journey.ts";
import { bodyCue } from "../src/scene/bodyJourney.ts";
import { profileFit } from "../src/scene/profileFit.ts";

const read = (name) =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + name + ".json", import.meta.url)),
  );
const library = read("library"),
  actions = read("actions"),
  labels = read("labels");
library.actions = actions;
library.mechanisms = read("mechanisms");
const atlas = { library, evidence: read("evidence") };
const guide = (name) => drugs.find((d) => d.name === name);
const product = (name) => {
  const term = library.terms.find(([s]) => s === name);
  assert.ok(term, name);
  return directoryDrug(term, term[3][0]);
};
const action = (d) => journey(d, library).find((s) => s.target);
const risk = (a, b) => pairRisks(assess([entry(a), entry(b)], atlas)[0]);

test("Every catalog option retains the complete active set and shows action before clearance", () => {
  let total = 0,
    locations = 0,
    fallbacks = 0,
    clearances = 0;
  const levels = {};
  for (const term of library.terms)
    for (const p of term[3]) {
      const d = directoryDrug(term, p);
      const stages = journey(d, library);
      const summary = journeyTarget(stages);
      const targets = stages.filter((s) => s.target);
      const active = stages.filter((s) => s.title === "Active drug");
      if (active.length) {
        fallbacks++;
        assert.deepEqual(active, targets);
        assert.equal(active.length, 1);
        assert.ok(!summary.componentSites);
        assert.ok(!summary.organ || summary.scope === "multi-tissue");
        assert.ok(!summary.region && !summary.penile);
      }
      const clearance = stages.findIndex((s) => s.phase === "clearance");
      if (clearance !== -1) {
        clearances++;
        assert.ok(
          stages
            .slice(clearance)
            .every((s) => s.phase === "clearance" && !s.target),
          p[0],
        );
      }
      const firstAction = stages.indexOf(targets[0]);
      assert.ok(
        firstAction > stages.findLastIndex((s) => s.phase === "distribution"),
        p[0],
      );
      assert.equal(
        summary.names.toLowerCase(),
        activeNames(d, library).join(" + ").toLowerCase(),
      );
      assert.equal(locate(stages, Infinity).stage, stages.at(-1));
      assert.equal(new Set(stages.map((s) => s.title)).size, stages.length);
      for (const stage of stages) {
        assert.ok(stage.seconds > 0 && Number.isFinite(stage.seconds));
        assert.ok(stage.caption && !stage.caption.includes("undefined"));
        if (!stage.target) continue;
        const t = stage.target;
        assert.ok(t.effect && t.where && t.target);
        assert.match(t.source, /^https:\/\//);
        const cue = bodyCue(stage);
        if (t.organ) assert.deepEqual(cue.targets, [t.organ]);
        if (t.region) assert.equal(cue.label, t.region);
        if (!t.organ && !t.penile && !t.region)
          assert.equal(cue.pin, undefined);
        if (t.level !== "Example") assert.equal(cue.pin, undefined);
      }
      const record = actions.groups[actions.index[p[0]]];
      if (record) {
        assert.ok(
          labels[p[0]].some(([id, v]) => id === record[0] && v === record[1]),
        );
        for (const text of record.slice(3))
          if (text) {
            assert.ok(text.split(/\s+/).length <= 25);
            assert.doesNotMatch(
              text,
              /\b(?:mg|mcg|doses?|dosage|recommended|must|should|take)\b/i,
            );
          }
      }
      if (
        stages.some(
          (s) => s.target?.organ || s.target?.penile || s.target?.region,
        )
      )
        locations++;
      levels[summary.level] = (levels[summary.level] ?? 0) + 1;
      total++;
    }
  assert.equal(total, 20334);
  const report = read("coverage").journeys;
  assert.equal(Object.keys(actions.index).length, 16118);
  assert.deepEqual(levels, report.targetLevels);
  assert.equal(fallbacks, report.activeDrugFallback);
  assert.equal(clearances, report.clearanceEndings);
  assert.equal(locations, report.anatomicalExample);
  for (const d of drugs) {
    assert.equal(
      action(d).title === "Active drug",
      d.name === "Levothyroxine",
      d.name,
    );
    const guided = journey(d, library);
    assert.equal(guided.filter((s) => s.target).length, 1);
    if (d.peak) assert.equal(guided.at(-1).phase, "clearance", d.name);
    assert.equal(
      action(d).target.level,
      d.name === "Retatrutide" ? "Research" : "Example",
    );
  }
});

test("The selected product determines the site, including products sharing sildenafil", () => {
  for (const drug of [guide("Sildenafil"), product("VIAGRA (Oral Pill)")]) {
    const s = action(drug);
    assert.equal(s.target.penile, true);
    assert.match(s.target.where, /Penis/);
    assert.match(s.caption, /sexual stimulation/);
    assert.ok(bodyCue(s, undefined, "Male").pin);
    assert.equal(bodyCue(s, undefined, "Female").pin, undefined);
  }
  for (const route of ["Injectable", "Oral Pill", "Oral Liquid"]) {
    const s = action(product("REVATIO (" + route + ")"));
    assert.equal(s.target.organ, "Lungs");
    assert.equal(s.target.penile, undefined);
    assert.deepEqual(bodyCue(s).targets, ["Lungs"]);
  }
  assert.equal(
    bodyCue(action(product("Sildenafil (Oral Pill)"))).pin,
    undefined,
  );
  assert.equal(action(product("Albuterol (Inhalant)")).target.organ, "Airways");
  assert.equal(
    action(product("Acetaminophen (Oral Pill)")).target.organ,
    "Brain",
  );
  assert.equal(action(guide("Retatrutide")).target.level, "Research");
});

test("Label context and components cannot invent an organ for the entire combination", () => {
  const t = library.terms.find(
    (t) => t[1].length === 2 && t[1].includes("29046") && t[2] === "Oral Pill",
  );
  const stages = journey(directoryDrug(t, t[3][0]), library);
  assert.ok(
    stages.some(
      (s) => s.target?.names === "lisinopril" && s.target.organ === "Arteries",
    ),
  );
  assert.ok(journeyTarget(stages).names.includes(" + "));
  assert.ok(
    journeyTarget(stages).componentSites.some(
      (c) => c.name === "lisinopril" && c.site.includes("vascular"),
    ),
  );
  assert.ok(!stages.some((s) => s.title === "Active drug"));
  const missing = journey(product("Ibuprofen (Injectable)"), {
    ...library,
    actions: undefined,
  });
  assert.ok(missing.every((s) => !bodyCue(s).pin && !s.reference));
});

test("Only a supported risk, drug pair and route light up a region", () => {
  const a = guide("Lisinopril"),
    b = guide("Ibuprofen");
  assert.equal(risk(a, b)[0].organ, "Kidneys");
  assert.deepEqual(risk(a, b), risk(b, a));
  assert.equal(
    risk(guide("Sildenafil"), product("Nitroglycerin (Sublingual)"))[0].organ,
    "Arteries",
  );
  assert.deepEqual(
    risk(guide("Sildenafil"), product("Nitroglycerin (Topical)")),
    [],
  );
  assert.equal(
    risk(guide("Acetaminophen"), product("TYLENOL (Oral Pill)"))[0].organ,
    "Liver",
  );
  assert.equal(risk(guide("Sertraline"), b)[0].organ, "Stomach");
  assert.deepEqual(risk(guide("Acetaminophen"), b), []);
  const check = (drug, id) =>
    reviewCondition(
      drug,
      conditions.find((c) => c.id === id),
      read("condition-labels"),
    );
  assert.equal(check(guide("Sildenafil"), "lowPressure").riskOrgan, "Arteries");
  assert.equal(check(a, "failure").riskOrgan, "Kidneys");
  assert.equal(
    check(product("REVATIO (Oral Pill)"), "lowPressure").riskOrgan,
    undefined,
  );
});

test("History survives opt-in persistence, retains trusted mappings and never controls warning severity", () => {
  const liver = conditions.find((c) => c.id === "liver");
  const profile = {
    ...defaultProfile,
    conditions: [
      { ...liver, status: "Past", severity: "Mild", notes: "Example context" },
    ],
  };
  const stored = encodeModel({
    profile,
    us: false,
    input: modelInput(profile, false),
  });
  assert.deepEqual(decodeModel(stored).profile.conditions, profile.conditions);
  const forged = JSON.parse(stored);
  Object.assign(forged.conditions[0], {
    organ: "Heart",
    status: "test",
    severity: "critical",
    notes: "1".repeat(260),
  });
  const c = decodeModel(JSON.stringify(forged)).profile.conditions[0];
  assert.equal(c.organ, "Liver");
  assert.equal(c.status, undefined);
  assert.equal(c.severity, undefined);
  assert.equal(c.notes.length, 180);
  assert.equal(
    reviewCondition(guide("Acetaminophen"), c, null).kind,
    "warning",
  );
});

test("Profile calibration preserves entered stature across base meshes and changes torso with weight", () => {
  for (const height of [140, 165.2, 175, 210])
    for (const mesh of [1.719, 1.742]) {
      const fit = (weight) => profileFit({ height, weight }, mesh);
      assert.ok(Math.abs(fit(75).height * mesh * 100 - height) < 1e-10);
      assert.ok(fit(40).soft < fit(160).soft);
      assert.ok(fit(75).width < fit(110).width);
    }
});

test("Site and entry stay distinct across oral, injectable and rectal forms", () => {
  const expected = new Map([
    ["Acetaminophen (Injectable)", "Into a vein"],
    ["TYLENOL (Chewable)", "Swallowing"],
    ["Acetaminophen (Rectal)", "Pelvic region"],
  ]);
  for (const [name, first] of expected) {
    const list = journey(product(name), library);
    assert.equal(list[0].title, first);
    const scene = list.find((s) => s.target);
    assert.equal(scene.target.organ, "Brain");
    assert.match(scene.caption, /precise mechanism/i);
    assert.equal(scene.target.records, undefined);
  }
  const iv = journey(product("Acetaminophen (Injectable)"), library);
  assert.ok(iv.some((s) => s.organ === "Liver"));
  assert.ok(iv.some((s) => s.organ === "Kidneys"));
  assert.ok(
    iv.every((s) => s.interior !== "gastric" && s.interior !== "villi"),
  );
  assert.equal(action(product("CIALIS (Oral Pill)")).target.penile, true);
  assert.equal(action(product("ADCIRCA (Oral Pill)")).target.organ, "Lungs");
});

test("Anatomical examples track camera changes and microscopic targets never assign an infection site", () => {
  const lamotrigine = journey(product("lamoTRIgine (Oral Pill)"), library);
  const channel = lamotrigine.find((s) => s.title === "Molecular target");
  assert.equal(channel.diagram, "channel");
  assert.deepEqual(bodyCue(channel).targets, ["Brain"]);
  assert.match(lamotrigine.find((s) => s.target).caption, /uncertain/);
  const ocular = action(product("Latanoprost (Ophthalmic)"));
  assert.equal(ocular.diagram, "eye");
  assert.equal(bodyCue(ocular).label, "Eye");
  assert.equal(
    bodyCue(action(product("Benzoyl peroxide (Soap)"))).label,
    "Skin",
  );
  const stages = journey(product("Doxycycline (Oral Pill)"), library);
  assert.ok(stages.some((s) => s.organ === "Kidneys"));
  const scene = stages.find((s) => s.target);
  assert.equal(scene.diagram, "bacterium");
  assert.equal(scene.target.level, "Mechanism");
  assert.ok(scene.target.records.length > 1);
  assert.equal(
    scene.target.source,
    "https://www.ebi.ac.uk/chembl/explore/compound/" +
      scene.target.records[0][3],
  );
  assert.deepEqual(bodyCue(scene), { targets: [] });
  const fallback = journey(product("Doxycycline (Oral Pill)"), {
    ...library,
    actions: undefined,
    mechanisms: undefined,
  });
  assert.ok(
    fallback.every((s) => !s.diagram && !s.reference && !s.target?.organ),
  );
});

test("Catalog data retain source identities, including incompletely mapped combinations", () => {
  const counts = {};
  let all = 0,
    any = 0;
  for (const [id, records] of Object.entries(library.mechanisms)) {
    assert.ok(library.ingredients[id]);
    for (const [target, action, targetId, sourceId] of records) {
      assert.ok(target && action);
      for (const code of [targetId, sourceId])
        assert.match(code, /^CHEMBL\d+$/);
    }
  }
  for (const t of library.terms)
    for (const p of t[3]) {
      const stages = journey(directoryDrug(t, p), library);
      counts[stages.length] = (counts[stages.length] ?? 0) + 1;
      const summary = journeyTarget(stages);
      if (actions.paths[p[0]]) assert.ok(Number.isInteger(actions.index[p[0]]));
      if (
        stages.some((s) => ["Example", "Mechanism"].includes(s.target?.level))
      )
        any++;
      if (["Example", "Mechanism"].includes(summary.level)) all++;
      if (summary.componentSites) {
        const components = stages.filter((s) => s.target);
        assert.equal(components.length, summary.componentSites.length);
        assert.equal(summary.partial, components.length < t[1].length);
        assert.ok(components.every((s) => s.combination === summary));
        assert.deepEqual(
          new Set(components.map((s) => s.target.names)),
          new Set(summary.componentSites.map((c) => c.name)),
        );
      }
    }
  const report = read("coverage").journeys;
  assert.deepEqual(counts, report.stageCounts);
  assert.equal(report.anyTarget, any);
  assert.equal(report.completeTargetSet, all);
  assert.ok(any > 16000 && all > 15000);
});

test("Whole body and the close-up chapters use the same tissue landmarks", () => {
  for (const [name, diagram, site, title] of [
    ["Adalimumab (Injectable)", "joint", "Joint lining", "Inside a joint"],
    [
      "Filgrastim (Injectable)",
      "marrow",
      "Bone marrow",
      "Blood cell formation",
    ],
    ["Denosumab (Injectable)", "bone", "Bone", "Bone turnover"],
    ["Baclofen (Oral Pill)", "nerve", "Spinal cord", "Nerve signaling"],
    ["Fingolimod (Oral Pill)", "node", "Lymph node", "Lymph circulation"],
  ]) {
    const stages = journey(product(name), library);
    const scene = stages.find((s) => s.target),
      prelude = stages.find((s) => s.title === title);
    assert.equal(scene.diagram, diagram);
    assert.equal(bodyCue(scene).label, site);
    assert.ok(prelude?.reference?.source.startsWith("https://"));
    assert.deepEqual(bodyCue(prelude).pin, bodyCue(scene).pin);
  }
  for (const name of [
    "Levothyroxine",
    "Ferrous sulfate",
    "Apixaban",
    "Ibuprofen",
  ]) {
    const direct = action(guide(name)),
      directory = action(product(name + " (Oral Pill)"));
    assert.ok(bodyCue(direct).pin);
    assert.deepEqual(bodyCue(direct), bodyCue(directory));
  }
});

test("A selected label can narrow the site for one product without affecting its neighbors", () => {
  const byId = (id) => {
    const term = library.terms.find((t) => t[3].some((p) => p[0] === id));
    return directoryDrug(
      term,
      term[3].find((p) => p[0] === id),
    );
  };
  assert.equal(action(byId("1234236")).target.penile, true);
  assert.equal(bodyCue(action(byId("237212"))).pin, undefined);
  assert.equal(bodyCue(action(byId("2671462"))).label, "Joint lining");
  assert.equal(bodyCue(action(byId("2377333"))).pin, undefined);
  const incomplete = { ...library, actions: { ...actions, index: {} } };
  assert.equal(
    bodyCue(journey(byId("2671462"), incomplete).find((s) => s.target)).pin,
    undefined,
  );
  assert.equal(bodyCue(action(byId("152932"))).label, "Lymph node");
  assert.equal(bodyCue(action(byId("1243227"))).pin, undefined);
  assert.equal(action(product("VEMLIDY (Oral Pill)")).target.organ, "Liver");
  const pair = journey(product("SOLIQUA (Injectable)"), library);
  assert.deepEqual(
    new Set(pair.flatMap((s) => s.target?.organ ?? [])),
    new Set(["Liver", "Pancreas"]),
  );
  assert.equal(pair.filter((s) => s.target).length, 2);
  assert.equal(pair.find((s) => s.title === "Liver").target.organ, "Liver");
  assert.equal(
    pair.find((s) => s.title === "Pancreas").target.organ,
    "Pancreas",
  );
  assert.ok(!pair.some((s) => s.title === "Active drug"));
});

test("All label sites point to the indexed revision and every location belongs to its own active", () => {
  let reviewed = 0,
    complete = 0;
  for (const t of library.terms)
    for (const p of t[3]) {
      const stages = journey(directoryDrug(t, p), library);
      const summary = journeyTarget(stages);
      const where = new Set(
        stages.flatMap(({ target: a }) =>
          a?.region || a?.organ || a?.penile ? [a.names.toLowerCase()] : [],
        ),
      );
      const names = t[1].map((id) => library.ingredients[id].toLowerCase());
      for (const name of where) assert.ok(names.includes(name), p[0]);
      if (names.every((n) => where.has(n))) complete++;
      if (!actions.sites[p[0]]) continue;
      reviewed++;
      const [set, v] = actions.groups[actions.index[p[0]]];
      assert.equal(names.length, 1);
      assert.equal(summary.level, "Example");
      assert.ok(summary.source.includes(set));
      assert.equal(summary.citation, "DailyMed · v" + v);
      assert.equal(where.size, 1);
    }
  const report = read("coverage").journeys;
  assert.ok(report.anatomicalExample > 12000);
  assert.equal(reviewed, report.labelSiteExamples);
  assert.equal(complete, report.allActivesLocalized);
});

test("Guided actions reuse the right organ and finish on the elimination chapter", () => {
  const tylenol = journey(guide("Acetaminophen"), library);
  assert.deepEqual(
    tylenol.map((s) => s.title),
    [
      "Swallowing",
      "Stomach",
      "Absorption",
      "Liver",
      "Bloodstream",
      "Brain",
      "Kidneys",
    ],
  );
  assert.equal(tylenol[5].target.organ, "Brain");
  assert.equal(tylenol[6].phase, "clearance");
  assert.equal(locate(tylenol, 45).stage.title, "Kidneys");
  const metformin = journey(guide("Metformin"), library);
  const liver = metformin.filter((s) => s.organ === "Liver");
  assert.equal(liver.length, 2);
  assert.equal(liver[0].target, undefined);
  assert.equal(liver[1].target.target, "Glucose production");
  assert.ok(
    metformin.indexOf(liver[1]) >
      metformin.findIndex((s) => s.interior === "vessel"),
  );
  const ibuprofen = journey(guide("Ibuprofen"), library);
  assert.equal(ibuprofen.find((s) => s.target).target.region, "Joint lining");
  assert.ok(
    ibuprofen.findIndex((s) => s.target) <
      ibuprofen.findIndex((s) => s.organ === "Kidneys"),
  );
  for (const name of ["Semaglutide", "Retatrutide"]) {
    const list = journey(guide(name), library);
    assert.equal(
      list.find((s) => s.title === "Pancreas").target.organ,
      "Pancreas",
    );
    assert.equal(list.at(-1).declining, true);
    assert.equal(list.at(-1).target, undefined);
  }
});

test("Broad thyroid action follows distribution, before any breakdown or elimination", () => {
  for (const drug of [
    guide("Levothyroxine"),
    product("SYNTHROID (Oral Pill)"),
    product("Levothyroxine (Oral Pill)"),
  ]) {
    const list = journey(drug, library);
    const i = list.findIndex((s) => s.title === "Active drug");
    assert.ok(i > list.findIndex((s) => s.title === "Bloodstream"));
    assert.match(list[i].target.where, /one thyroid-responsive tissue/);
    assert.equal(list[i].target.scope, "multi-tissue");
    assert.equal(list[i + 1].phase, "clearance");
    assert.equal(
      list.filter((s) => s.interior === "villi" || s.organ === "Intestines")
        .length,
      1,
    );
    assert.ok(i < list.findIndex((s) => s.phase === "clearance"));
    assert.equal(list.at(-1).organ, "Kidneys");
  }
});

test("Directory uptake precedes effect and label-backed clearance follows effect", () => {
  const iv = journey(product("Acetaminophen (Injectable)"), library);
  assert.equal(iv[0].title, "Into a vein");
  assert.ok(
    iv.findIndex((s) => s.target) <
      iv.findIndex((s) => s.title === "Liver metabolism"),
  );
  assert.equal(iv.at(-1).title, "Urinary clearance");
  const tablet = journey(product("TYLENOL (Oral Pill)"), library);
  assert.deepEqual(
    tablet.map((s) => s.title),
    [
      "Swallowing",
      "Stomach",
      "Small intestine",
      "Liver",
      "Bloodstream",
      "Brain",
      "Urinary clearance",
    ],
  );
});

test("Swallowed products with distant targets illustrate transport without imposing it on local actions", () => {
  const remote = journey(product("ABILIFY (Oral Pill)"), library);
  const blood = remote.findIndex((s) => s.phase === "distribution");
  assert.ok(blood > 0);
  assert.equal(remote[blood - 1].organ, "Liver");
  assert.equal(remote[blood + 1].target.organ, "Brain");
  assert.equal(remote.at(-1).phase, "clearance");
  assert.equal(remote.at(-1).organ, undefined);
  const local = journey(product("Docusate (Oral Pill)"), library);
  assert.equal(local.find((s) => s.target).target.region, "Colon");
  assert.ok(local.every((s) => !s.phase || s.phase === "effect"));
});
