import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import drugs, { defaultProfile, entry } from "../src/science.ts";
import { assess, directoryDrug, pairRisks, activeNames } from "../src/atlas.ts";
import { conditions, reviewCondition } from "../src/conditions.ts";
import { encodeModel, decodeModel, modelInput } from "../src/modelStorage.ts";
import { journey, locate } from "../src/journey.ts";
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
const end = (d) => journey(d, library).at(-1);
const risk = (a, b) => pairRisks(assess([entry(a), entry(b)], atlas)[0]);

test("Every catalog option ends with the complete active set and a bounded, sourced journey", () => {
  let total = 0,
    locations = 0;
  const levels = {};
  for (const term of library.terms)
    for (const p of term[3]) {
      const d = directoryDrug(term, p);
      const stages = journey(d, library);
      const final = stages.at(-1);
      assert.equal(final.title, "Active drug");
      assert.equal(
        final.target.names.toLowerCase(),
        activeNames(d, library).join(" + ").toLowerCase(),
      );
      assert.equal(locate(stages, Infinity).stage, final);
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
      levels[final.target.level] = (levels[final.target.level] ?? 0) + 1;
      total++;
    }
  assert.equal(total, 20334);
  const report = read("coverage").journeys;
  assert.equal(Object.keys(actions.index).length, 16118);
  assert.deepEqual(levels, report.finales);
  assert.equal(locations, report.anatomicalExample);
  for (const d of drugs) {
    assert.equal(end(d).title, "Active drug");
    assert.equal(
      end(d).target.level,
      d.name === "Retatrutide" ? "Research" : "Example",
    );
  }
});

test("The selected product determines the site, including products sharing sildenafil", () => {
  for (const drug of [guide("Sildenafil"), product("VIAGRA (Oral Pill)")]) {
    const s = end(drug);
    assert.equal(s.target.penile, true);
    assert.match(s.target.where, /Penis/);
    assert.match(s.caption, /sexual stimulation/);
    assert.ok(bodyCue(s, undefined, "Male").pin);
    assert.equal(bodyCue(s, undefined, "Female").pin, undefined);
  }
  for (const route of ["Injectable", "Oral Pill", "Oral Liquid"]) {
    const s = end(product("REVATIO (" + route + ")"));
    assert.equal(s.target.organ, "Lungs");
    assert.equal(s.target.penile, undefined);
    assert.deepEqual(bodyCue(s).targets, ["Lungs"]);
  }
  assert.equal(bodyCue(end(product("Sildenafil (Oral Pill)"))).pin, undefined);
  assert.equal(end(product("Albuterol (Inhalant)")).target.organ, "Airways");
  assert.equal(end(product("Acetaminophen (Oral Pill)")).target.organ, "Brain");
  assert.equal(end(guide("Retatrutide")).target.level, "Research");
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
  assert.ok(stages.at(-1).target.names.includes(" + "));
  assert.ok(
    stages
      .at(-1)
      .target.componentSites.some(
        (c) => c.name === "lisinopril" && c.site.includes("vascular"),
      ),
  );
  assert.equal(bodyCue(stages.at(-1)).pin, undefined);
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
    assert.equal(list.at(-1).target.organ, "Brain");
    assert.match(list.at(-1).caption, /precise mechanism/i);
    assert.equal(list.at(-1).target.records, undefined);
  }
  const iv = journey(product("Acetaminophen (Injectable)"), library);
  assert.ok(iv.some((s) => s.organ === "Liver"));
  assert.ok(iv.some((s) => s.organ === "Kidneys"));
  assert.ok(
    iv.every((s) => s.interior !== "gastric" && s.interior !== "villi"),
  );
  assert.equal(end(product("CIALIS (Oral Pill)")).target.penile, true);
  assert.equal(end(product("ADCIRCA (Oral Pill)")).target.organ, "Lungs");
});

test("Anatomical examples track camera changes and microscopic targets never assign an infection site", () => {
  const lamotrigine = journey(product("lamoTRIgine (Oral Pill)"), library);
  const channel = lamotrigine.find((s) => s.title === "Molecular target");
  assert.equal(channel.diagram, "channel");
  assert.deepEqual(bodyCue(channel).targets, ["Brain"]);
  assert.match(lamotrigine.at(-1).caption, /uncertain/);
  const ocular = end(product("Latanoprost (Ophthalmic)"));
  assert.equal(ocular.diagram, "eye");
  assert.equal(bodyCue(ocular).label, "Eye");
  assert.equal(bodyCue(end(product("Benzoyl peroxide (Soap)"))).label, "Skin");
  const stages = journey(product("Doxycycline (Oral Pill)"), library);
  assert.ok(stages.some((s) => s.organ === "Kidneys"));
  const final = stages.at(-1);
  assert.equal(final.diagram, "bacterium");
  assert.equal(final.target.level, "Mechanism");
  assert.ok(final.target.records.length > 1);
  assert.equal(
    final.target.source,
    "https://www.ebi.ac.uk/chembl/explore/compound/" +
      final.target.records[0][3],
  );
  assert.deepEqual(bodyCue(final), { targets: [] });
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
      const final = stages.at(-1).target;
      if (actions.paths[p[0]]) assert.ok(Number.isInteger(actions.index[p[0]]));
      if (
        stages.some((s) => ["Example", "Mechanism"].includes(s.target?.level))
      )
        any++;
      if (["Example", "Mechanism"].includes(final.level)) all++;
      if (final.componentSites) {
        const components = stages.slice(0, -1).filter((s) => s.target);
        assert.equal(components.length, final.componentSites.length);
        assert.equal(final.partial, components.length < t[1].length);
        assert.deepEqual(bodyCue(stages.at(-1)).targets, [
          ...new Set(components.map((s) => s.target.organ).filter(Boolean)),
        ]);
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
    const final = stages.at(-1),
      prelude = stages.find((s) => s.title === title);
    assert.equal(final.diagram, diagram);
    assert.equal(bodyCue(final).label, site);
    assert.ok(prelude?.reference?.source.startsWith("https://"));
    assert.deepEqual(bodyCue(prelude).pin, bodyCue(final).pin);
  }
  for (const name of [
    "Levothyroxine",
    "Ferrous sulfate",
    "Apixaban",
    "Ibuprofen",
  ]) {
    const direct = end(guide(name)),
      directory = end(product(name + " (Oral Pill)"));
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
  assert.equal(end(byId("1234236")).target.penile, true);
  assert.equal(bodyCue(end(byId("237212"))).pin, undefined);
  assert.equal(bodyCue(end(byId("2671462"))).label, "Joint lining");
  assert.equal(bodyCue(end(byId("2377333"))).pin, undefined);
  const incomplete = { ...library, actions: { ...actions, index: {} } };
  assert.equal(
    bodyCue(journey(byId("2671462"), incomplete).at(-1)).pin,
    undefined,
  );
  assert.equal(bodyCue(end(byId("152932"))).label, "Lymph node");
  assert.equal(bodyCue(end(byId("1243227"))).pin, undefined);
  assert.equal(end(product("VEMLIDY (Oral Pill)")).target.organ, "Liver");
  const pair = journey(product("SOLIQUA (Injectable)"), library);
  assert.deepEqual(
    new Set(pair.flatMap((s) => s.target?.organ ?? [])),
    new Set(["Liver", "Pancreas"]),
  );
  assert.equal(bodyCue(pair.at(-1)).pin, undefined);
});

test("All label sites point to the indexed revision and every location belongs to its own active", () => {
  let reviewed = 0,
    complete = 0;
  for (const t of library.terms)
    for (const p of t[3]) {
      const stages = journey(directoryDrug(t, p), library);
      const final = stages.at(-1).target;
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
      assert.equal(final.level, "Example");
      assert.ok(final.source.includes(set));
      assert.equal(final.citation, "DailyMed · v" + v);
      assert.equal(where.size, 1);
    }
  const report = read("coverage").journeys;
  assert.ok(report.anatomicalExample > 12000);
  assert.equal(reviewed, report.labelSiteExamples);
  assert.equal(complete, report.allActivesLocalized);
});
