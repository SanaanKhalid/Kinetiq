import test from "node:test";
import assert from "node:assert/strict";
import { loadLibrary, read } from "./fixtures.mjs";
import drugs, { defaultProfile, entry } from "../src/science.ts";
import { assess, directoryDrug, pairRisks } from "../src/atlas.ts";
import { conditions, reviewCondition } from "../src/conditions.ts";
import { encodeModel, decodeModel, modelInput } from "../src/modelStorage.ts";
import { journey, journeyTarget, locate } from "../src/journey.ts";
import { forPlayback } from "../src/targets.ts";
import { molecularExample } from "../src/targetSites.ts";
import { bodyCue } from "../src/scene/bodyJourney.ts";
import { profileFit } from "../src/scene/profileFit.ts";

const library = loadLibrary();
const { actions } = library;
const atlas = { library, evidence: read("evidence") };
const guide = (name) => drugs.find((d) => d.name === name);
const product = (name) => {
  const term = library.terms.find(([s]) => s === name);
  assert.ok(term, name);
  return directoryDrug(term, term[3][0]);
};
const action = (d) => journey(d, library).find((s) => s.target);
const risk = (a, b) => pairRisks(assess([entry(a), entry(b)], atlas)[0]);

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
  assert.equal(action(product("CIALIS (Oral Pill)")).target.penile, true);
  assert.equal(action(product("ADCIRCA (Oral Pill)")).target.organ, "Lungs");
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
  const conditionLabels = read("condition-labels");
  const check = (drug, id) =>
    reviewCondition(
      drug,
      conditions.find((c) => c.id === id),
      conditionLabels,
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

test("Acetaminophen keeps its target across routes and clears after acting", () => {
  for (const [name, first] of [
    ["Acetaminophen (Injectable)", "Into a vein"],
    ["TYLENOL (Chewable)", "Swallowing"],
    ["Acetaminophen (Rectal)", "Pelvic region"],
    ["TYLENOL (Oral Pill)", "Swallowing"],
  ]) {
    const stages = journey(product(name), library);
    assert.equal(stages[0].title, first, name);
    const scene = stages.find((s) => s.target);
    assert.equal(scene.target.organ, "Brain", name);
    assert.match(scene.caption, /precise mechanism/i);
    assert.equal(scene.target.records, undefined);
    if (first === "Into a vein") {
      const liver = stages.find((s) => s.title === "Liver metabolism");
      assert.equal(liver.organ, "Liver");
      assert.ok(stages.indexOf(scene) < stages.indexOf(liver));
      assert.equal(stages.at(-1).organ, "Kidneys");
      assert.equal(stages.at(-1).title, "Urinary clearance");
      assert.ok(
        stages.every((s) => s.interior !== "gastric" && s.interior !== "villi"),
      );
    }
    if (name === "TYLENOL (Oral Pill)") {
      assert.deepEqual(
        stages.map((s) => s.title),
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
    }
  }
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
  assert.equal(scene.target.level, "Example");
  assert.match(scene.caption, /bacterial infections/);
  assert.match(scene.caption, /rosacea/);
  assert.equal(
    scene.target.source,
    "https://medlineplus.gov/druginfo/meds/a682063.html",
  );
  assert.deepEqual(bodyCue(scene), { targets: [] });
  const fallback = journey(product("Amantadine (Oral Pill)"), {
    ...library,
    actions: undefined,
    mechanisms: undefined,
  });
  assert.ok(
    fallback.every((s) => !s.diagram && !s.reference && !s.target?.organ),
  );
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
  for (const name of ["Ferrous sulfate", "Apixaban"]) {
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

test("Guided actions reuse the right organ and finish on the elimination chapter", () => {
  for (const d of drugs) {
    const stages = journey(d, library);
    const actions = stages.filter((s) => s.target);
    assert.equal(actions.length, 1, d.name);
    assert.equal(
      actions[0].title === "Active drug",
      ["Levothyroxine", "Ibuprofen"].includes(d.name),
      d.name,
    );
    assert.equal(
      actions[0].target.level,
      d.name === "Retatrutide" ? "Research" : "Example",
      d.name,
    );
    if (d.peak) assert.equal(stages.at(-1).phase, "clearance", d.name);
  }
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
  assert.ok(tylenol[4].binding);
  const clearanceStart = tylenol.slice(0, 6).reduce((sum, s) => sum + s.seconds, 0);
  assert.equal(locate(tylenol, clearanceStart - 0.1).stage.title, "Brain");
  assert.equal(locate(tylenol, clearanceStart).stage.title, "Kidneys");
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
  assert.equal(ibuprofen.find((s) => s.target).target.scope, "multi-tissue");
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
    assert.equal(list[i].diagram, "nucleus");
    assert.match(list[i].caption, /T4 to T3/);
    assert.match(list[i].caption, /energy/);
    assert.match(list[i].caption, /bone turnover/);
    assert.doesNotMatch(list[i].caption + list[i].target.where, /heart/i);
    assert.match(list[i].target.source, /1e11ad30-1041-4520-10b0-8f9d30d30fcc/);
    assert.deepEqual(bodyCue(list[i]), { targets: [] });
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

test("Systemic action stays broad across families while local preparations keep their sites", () => {
  for (const name of [
    "predniSONE (Oral Pill)",
    "dexAMETHasone (Oral Pill)",
    "Ibuprofen (Oral Pill)",
    "Naproxen (Oral Pill)",
    "Aspirin (Oral Pill)",
    "Pioglitazone (Oral Pill)",
    "Testosterone (Topical)",
    "Estradiol (Transdermal)",
    "EPIPEN (Injectable)",
    "Somatropin (Injectable)",
    "Orforglipron (Oral Pill)",
    "Potassium chloride (Oral Pill)",
    "Glycopyrronium (Oral Pill)",
    "Folic acid (Oral Pill)",
  ]) {
    const stages = journey(product(name), library);
    const stage = stages.find((s) => s.target);
    assert.equal(stage.target.scope, "multi-tissue", name);
    assert.equal(stage.title, "Active drug", name);
    assert.deepEqual(bodyCue(stage), { targets: [] }, name);
    assert.ok(
      !stages.some((s) =>
        ["Inside the cell", "Cell surface", "Label mechanism"].includes(
          s.title,
        ),
      ),
      name,
    );
  }
  for (const [name, site] of [
    ["methIMAzole (Oral Pill)", "Thyroid"],
    ["dexAMETHasone (Ophthalmic)", "Eye"],
    ["Estradiol (Vaginal)", "Pelvic region"],
    ["Glycopyrronium (Inhalant)", "Airways"],
    ["Ciprofloxacin (Ophthalmic)", "Eye"],
  ])
    assert.equal(bodyCue(action(product(name))).label, site, name);
  assert.match(
    action(product("Liothyronine (Oral Pill)")).caption,
    /supplies T3 directly/,
  );
  assert.match(
    action(product("Levothyroxine (Injectable)")).caption,
    /myxedema coma/,
  );
  assert.equal(
    action(product("Abemaciclib (Oral Pill)")).title,
    "Cancer origin",
  );
  assert.equal(
    action(product("SITagliptin (Oral Pill)")).target.scope,
    "response",
  );
});

test("Mechanism order cannot change the proposed action or select a tissue", () => {
  const d = product("Amantadine (Oral Pill)");
  const scene = action(d);
  assert.equal(scene.target.scope, "unranked");
  const records = scene.target.records;
  const before = structuredClone(records);
  for (const order of [records, [...records].reverse()]) {
    const t = molecularExample(scene.target.names, order);
    for (const key of ["where", "target", "effect", "diagram", "source"])
      assert.equal(t[key], scene.target[key], key);
  }
  assert.deepEqual(records, before);
  const mixed = molecularExample("test", [
    ["DNA", "inhibitor", "a", "1"],
    ["Bacterial 70S ribosome", "inhibitor", "b", "1"],
  ]);
  assert.equal(mixed.diagram, undefined);
  assert.equal(mixed.scope, "unranked");
  const uncertain = action(product("Acamprosate (Oral Pill)"));
  assert.equal(uncertain.target.scope, "uncertain");
  assert.match(uncertain.caption, /not completely understood/);
  assert.ok(uncertain.target.records.length);
  assert.equal(uncertain.diagram, undefined);
  assert.equal(
    action(product("cloZAPine (Oral Pill)")).target.details.uncertain,
    true,
  );
});

test("Different combinations explain the role of the companion drug", () => {
  const find = (name, ingredient) =>
    journey(product(name), library).find((s) => s.target?.names === ingredient)
      .target;
  const booster = find("Nirmatrelvir/Ritonavir (Pack)", "ritonavir");
  assert.match(booster.effect, /nirmatrelvir/);
  assert.doesNotMatch(booster.target + booster.effect, /HIV/);
  assert.match(find("KALETRA (Oral Pill)", "ritonavir").effect, /lopinavir/);
  assert.equal(
    find("NUEDEXTA (Oral Pill)", "quinidine").target,
    "CYP2D6 enzymes",
  );
  assert.match(
    find("NUEDEXTA (Oral Pill)", "dextromethorphan").effect,
    /pseudobulbar/,
  );
  assert.match(
    find("AUVELITY XR (Oral Pill)", "bupropion").effect,
    /dextromethorphan/,
  );
  assert.equal(
    find("Dextromethorphan/guaiFENesin (Oral Pill)", "dextromethorphan").target,
    "Cough reflex",
  );
  const local = find("BUPivacaine/EPINEPHrine (Injectable)", "epinephrine");
  assert.match(local.effect, /anesthetic/);
  assert.doesNotMatch(local.effect, /anaphylaxis/);
});

test("Safety effects follow the action and study boilerplate stays out of narration", () => {
  for (const [name, organ] of [
    ["Ibuprofen", "Stomach"],
    ["Cetirizine", "Brain"],
    ["Adderall XR", "Heart"],
    ["Fluconazole", "Liver"],
    ["Sildenafil", "Arteries"],
  ]) {
    const list = journey(guide(name), library);
    const i = list.findIndex((s) => s.phase === "safety" && s.organ === organ);
    assert.ok(i > list.findIndex((s) => s.target), name);
    assert.ok(list[i].reference.source && !list[i].target);
  }
  for (const text of [
    "Studies in animals suggest a response.",
    "A study in adults was performed.",
    "The individual components are described below.",
    "Estradiol Estradiol is absorbed.",
    "Antihistamine.........Decongestant",
  ])
    assert.equal(forPlayback(text), undefined);
  assert.equal(forPlayback("Cough suppressant"), "Cough suppressant");
});
