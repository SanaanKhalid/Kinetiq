import test from "node:test";
import assert from "node:assert/strict";
import drugs, { curveCSV, entry } from "../src/science.ts";
import { loadLibrary, read } from "./fixtures.mjs";
import {
  directoryDrug,
  formulation,
  orderDrugs,
  searchTerms,
  drugKey,
} from "../src/atlas.ts";
import { conditions, searchConditions } from "../src/conditions.ts";
import {
  diagnosisDirectory,
  diagnosisExamples,
  indication,
} from "../src/indications.ts";
import { topics } from "../src/diagnosisTopics.ts";
import index from "../src/indicationIndex.json" with { type: "json" };
import { journey } from "../src/journey.ts";
import {
  halfLife,
  multiUnit,
  riskExample,
  scenarioUnit,
  validUnits,
} from "../src/scenario.ts";

const lib = loadLibrary();
const guided = (name) => drugs.find((d) => d.name === name);
function product(title, pattern = /./) {
  const t = lib.terms.find((t) => t[0] === title);
  return directoryDrug(
    t,
    t[3].find((p) => pattern.test(p[1])),
  );
}
const path = (d, diagnosis, advanced = false) =>
  journey(d, lib, undefined, { diagnosis, advanced });

test("Advanced lists are alphabetical, Simplified prioritizes common entries and retains search matches", () => {
  const collator = new Intl.Collator("en", {
    sensitivity: "base",
    numeric: true,
  });
  const advanced = orderDrugs(drugs, true).map((d) => d.name);
  assert.deepEqual(advanced, [...advanced].sort(collator.compare));
  assert.equal(orderDrugs(drugs, false)[0].name, "Atorvastatin");
  assert.equal(searchConditions("")[0].id, "pressure");
  const names = searchConditions("", true).map((c) => c.name);
  assert.deepEqual(
    names,
    [...names].sort((a, b) => a.localeCompare(b, "en")),
  );
  const terms = searchTerms(lib, "metformin", true).map((t) => t[0]);
  assert.ok(terms.length > 1);
  assert.deepEqual(
    terms,
    searchTerms(lib, "metformin")
      .map((t) => t[0])
      .sort(collator.compare),
  );
});

test("Every diagnosis-first example reaches its linked site and cites a source in both modes", () => {
  const covered = new Set();
  for (const d of diagnosisExamples(lib, true)) {
    const pairs = conditions.filter((c) => indication(d, c.id));
    assert.ok(pairs.length, d.name);
    for (const c of pairs) {
      covered.add(c.id);
      for (const advanced of [true, false]) {
        const scenes = path(d, c.id, advanced).filter((s) => s.context);
        assert.equal(scenes.length, 1, d.name + " / " + c.id);
        assert.equal(scenes[0].context.label, c.name);
        assert.match(scenes[0].context.source, /^https:\/\//);
        assert.ok(scenes[0].caption.includes(indication(d, c.id).text));
      }
    }
  }
  assert.equal(covered.size, conditions.length);
});

test("Specific vascular diagnoses use distinct, supported pathways", () => {
  const revatio = product("REVATIO (Oral Pill)");
  const pulmonary = path(revatio, "pah", true);
  assert.equal(pulmonary.find((s) => s.context).target.organ, "Lungs");
  assert.match(pulmonary.find((s) => s.condition).caption, /guanylyl cyclase/);
  assert.ok(!indication(guided("Sildenafil"), "pah"));
  assert.match(indication(guided("Amlodipine"), "stableAngina").text, /oxygen/);
  assert.ok(!indication(guided("Amlodipine"), "pah"));
});

test("New diagnosis chapters distinguish skin from bowel or airway responses and minor from severe pain", () => {
  for (const id of ["psoriasis", "atopic"]) {
    for (const drug of diagnosisExamples(lib, true, id)) {
      for (const stage of path(drug, id, true).filter((s) => s.target)) {
        const { where, effect } = stage.target;
        assert.doesNotMatch(`${where} ${effect}`, /joint|acne/i, drug.name);
        if (id === "atopic")
          assert.doesNotMatch(`${where} ${effect}`, /psoriasis/i, drug.name);
      }
    }
  }
  for (const [id, ingredient] of [
    ["psoriasis", "adalimumab"],
    ["atopic", "dupilumab"],
  ]) {
    const d = diagnosisExamples(lib, true, id).find((d) =>
      d.selection?.ids.some(
        (key) => lib.ingredients[key].toLowerCase() === ingredient,
      ),
    );
    assert.ok(d, ingredient);
    const action = path(d, id, true).find((s) => s.target).target;
    assert.equal(action.region, "Skin");
    assert.doesNotMatch(action.effect, /bowel|joint|airways/i);
  }
  const opioid = diagnosisExamples(lib, true, "severePain")[0];
  assert.match(
    indication(opioid, "severePain").text,
    /alternatives are inadequate/,
  );
  assert.ok(!indication(opioid, "pain"));
  assert.ok(!indication(guided("Ibuprofen"), "severePain"));
});

test("A diagnosis changes relevant stages without assigning a treatment from a label mention", () => {
  const d = guided("Semaglutide");
  const diabetes = path(d, "type2", true);
  assert.equal(diabetes.find((s) => s.context).organ, "Pancreas");
  assert.ok(diabetes.some((s) => s.caption.includes("Epac2")));
  assert.ok(!diabetes.some((s) => s.organ === "Brain"));
  assert.equal(path(d, "obesity").find((s) => s.context).organ, "Brain");
  assert.ok(!indication(product("OZEMPIC (Injectable)"), "obesity"));
  assert.ok(!indication(product("WEGOVY (Injectable)"), "type2"));
  // The combination now has its own evidence. It cannot inherit a component's other uses.
  const pm = product("TYLENOL PM (Oral Pill)");
  const own = indication(pm, "pain");
  assert.ok(own.source.endsWith("435b1a31-353d-af20-e063-6294a90aa907"));
  assert.ok(!indication(pm, "fever"));
  assert.ok(!indication(guided("Metformin"), "type1"));
  const insulin = guided("Insulin");
  assert.notEqual(
    indication(insulin, "type1").text,
    indication(insulin, "type2").text,
  );
  assert.match(
    path(insulin, "diabetes").find((s) => s.context).caption,
    /specific role/,
  );
});

test("Short-acting haloperidol and haloperidol decanoate have different entry scenes and half-lives", () => {
  const short = product("Haloperidol (Injectable)", /5 MG\/ML/);
  const depot = product("HALDOL (Injectable)");
  assert.equal(halfLife(short).value, "≈21 h");
  assert.equal(halfLife(depot).value, "≈3 weeks");
  assert.notEqual(halfLife(short).source, halfLife(depot).source);
  assert.equal(path(short)[0].title, "Into muscle");
  assert.match(path(short)[0].caption, /5 mg\/ml.*water-based/i);
  const scenes = path(depot, "schizophrenia", true);
  assert.equal(scenes[0].title, "Muscle depot");
  assert.match(scenes[0].caption, /haloperidol decanoate.*oil reservoir/i);
  assert.ok(scenes[1].binding);
  assert.match(scenes[1].caption, /plasma proteins/);
  assert.ok(!scenes.some((s) => s.title === "Molecular target"));
  const scene = scenes.find((s) => s.context);
  assert.equal(scene.organ, "Brain");
  assert.match(scene.caption, /adenylyl cyclase/);
  assert.doesNotMatch(
    path(short, "schizophrenia").find((s) => s.context).caption,
    /adenylyl cyclase/,
  );
});

test("Formulation rows preserve release time, pen volume and component strengths", () => {
  const form = (name, pattern) =>
    formulation(product(name, pattern).selection.product);
  assert.equal(form("Acetaminophen XR (Oral Pill)", /8 HR/).prefix, "8 HR");
  const pen = form("OZEMPIC (Injectable)", /0.25 MG,/);
  assert.equal(pen.brand, "Ozempic");
  assert.equal(pen.form, "Pen Injector");
  assert.equal(pen.prefix, "0.25 MG, 0.5 MG Dose 3 ML");
  assert.deepEqual(pen.parts, [
    { name: "semaglutide", strength: "0.68 MG/ML" },
  ]);
  const combination = formulation(
    lib.terms.flatMap((t) => t[3]).find((p) => p[0] === "1117243"),
  );
  assert.deepEqual(combination.parts, [
    { name: "dimethicone", strength: "10 MG/ML" },
    { name: "zinc oxide", strength: "100 MG/ML" },
  ]);
  for (const term of lib.terms) {
    for (const p of term[3]) {
      const { parts, form, brand, prefix } = formulation(p);
      if (form === "Pack") {
        assert.equal(parts.length, 1);
        assert.equal(parts[0].strength, undefined);
      } else {
        for (const part of parts)
          assert.match(part.strength, /^[\d.]+ (?:\S+|Amb a 1-U)$/, p[1]);
      }
      const contents = parts
        .map(({ name, strength }) => [name, strength].filter(Boolean).join(" "))
        .join(" / ");
      assert.equal(
        [prefix, contents, form, brand && `[${brand}]`]
          .filter(Boolean)
          .join(" "),
        p[1],
      );
    }
  }
});

test("Albumin and label-supported binding are part of a single bloodstream scene", () => {
  const cases = [
    guided("Tirzepatide"),
    guided("Atorvastatin"),
    guided("Ibuprofen"),
  ];
  for (const d of [guided("Metformin"), product("metFORMIN (Oral Pill)")])
    assert.ok(!path(d).some((s) => s.binding));
  for (const route of ["Oral Pill", "Injectable"]) {
    for (const t of lib.terms.filter((t) => t[2] === route)) {
      const p = t[3].find((p) => {
        const keys = lib.actions.paths[p[0]] ?? [];
        return (
          keys.includes("binding") &&
          (route !== "Injectable" || keys.includes("iv"))
        );
      });
      if (p) {
        cases.push(directoryDrug(t, p));
        break;
      }
    }
  }
  assert.equal(cases.length, 5);
  for (const [name, text] of [
    ["Liraglutide", /liraglutide binds/],
    ["XULTOPHY", /liraglutide and insulin degludec/],
    ["SOLIQUA", /lixisenatide component, not insulin glargine/],
  ]) {
    const drug = product(`${name} (Injectable)`);
    const blood = path(drug).find((s) => s.binding);
    assert.match(blood.caption, text);
    assert.match(blood.reference.source, /dailymed/);
    cases.push(drug);
  }
  for (const d of cases) {
    const blood = path(d).filter((s) => s.interior === "vessel");
    assert.equal(blood.length, 1, d.name);
    assert.ok(blood[0].binding, d.name);
    assert.match(blood[0].caption, /protein/);
  }
});

test("Only positive whole quantities up to 100 can start. Multi-unit playback cannot export a scaled curve", () => {
  for (const n of [NaN, Infinity, 0, -1, 2.5, 101])
    assert.equal(validUnits(n), false);
  const one = entry(guided("Acetaminophen"));
  assert.ok(curveCSV(one, 24));
  assert.equal(scenarioUnit(one.drug), "pill");
  assert.equal(scenarioUnit(guided("Retatrutide")), undefined);
  const many = { ...one, units: 100 };
  assert.ok(multiUnit(many));
  assert.equal(curveCSV(many, 24), null);
  assert.match(riskExample(many.drug).message, /NAPQI/);
  assert.equal(riskExample(guided("Sertraline")), undefined);
  assert.equal(halfLife(guided("Retatrutide")).value, "≈6 days");
});

test("Every extracted half-life uses a matching product and label revision", () => {
  const labels = read("labels");
  const halfLives = read("half-lives");
  const available = { ...lib, halfLives };
  let estimates = 0;
  const mapped = new Set();
  for (const term of lib.terms)
    for (const p of term[3]) {
      const d = directoryDrug(term, p);
      if (halfLife(d, available)) estimates++;
      const hit = halfLives[p[0]];
      if (!hit) continue;
      const [value, setId, version] = hit;
      assert.ok(labels[p[0]].some(([id, v]) => id === setId && v === version));
      const ref = halfLife(d, available);
      assert.equal(ref.value, value);
      assert.ok(ref.source.endsWith(setId));
      assert.ok(ref.note.endsWith("v" + version));
      mapped.add(p[0]);
    }
  assert.equal(mapped.size, Object.keys(halfLives).length);
  assert.equal(estimates, 585);
});

test("Advanced cellular pathways preserve the original action and use a separate reference", () => {
  const d = product("ALPRAZolam (Oral Pill)");
  const basic = path(d);
  const advanced = path(d, undefined, true);
  const closeup = advanced.find((s) => s.title === "Molecular target");
  assert.match(closeup.caption, /chloride conductance/);
  assert.match(closeup.scienceSource, /NBK2510/);
  const action = advanced.find((s) => s.target);
  assert.ok(action.caption.startsWith(basic.find((s) => s.target).caption));
  assert.match(action.caption, /allosteric pocket/);
  assert.notEqual(action.scienceSource, closeup.scienceSource);
  assert.deepEqual(
    advanced.map((s) => s.title),
    basic.map((s) => s.title),
  );
});

test("Advanced adds sourced, readable text to each stage of every product and linked diagnosis", () => {
  const { all, linked } = diagnosisDirectory(lib, true);
  function check(d, id) {
    const basic = path(d, id);
    const advanced = path(d, id, true);
    const label = `${d.name} ${d.selection?.product[0] ?? ""} / ${id ?? "default"}`;
    assert.equal(advanced.length, basic.length, label);
    for (const [i, s] of advanced.entries()) {
      const where = label + " / " + s.title;
      assert.equal(s.title, basic[i].title, where);
      assert.notEqual(s.caption, basic[i].caption, where);
      assert.doesNotMatch(s.caption, /undefined|\[object Object\]/, where);
      assert.match(s.scienceSource, /^https:\/\//, where);
      assert.equal(basic[i].scienceSource, undefined, where);
      assert.equal(s.bodyCaption, undefined, where);
      assert.ok(s.seconds * 19 >= s.caption.length, where);
      if (s.title === "Molecular target" && !s.target) {
        assert.equal(s.diagram, "channel", where);
        assert.ok(
          !advanced.find((a) => a.target).caption.includes(s.caption),
          where,
        );
      }
      if (s.condition) {
        assert.ok(s.caption.includes(topics[id].detail), where);
        assert.ok(!basic[i].caption.includes(topics[id].detail), where);
        assert.ok(s.scienceSource.endsWith(`/PMC${topics[id].pmc}/`), where);
      }
    }
  }
  for (const d of all) check(d);
  for (const [id, products] of linked) for (const d of products) check(d, id);
});

test("Advanced keeps delivery, action, disease biology and clearance distinct", () => {
  const tylenol = path(guided("Acetaminophen"), "fever", true);
  assert.match(tylenol.find((s) => s.title === "Liver").caption, /NAPQI/);
  assert.match(tylenol.find((s) => s.condition).caption, /EP3/);
  assert.match(tylenol.find((s) => s.target).caption, /AM404.*uncertain/);
  assert.match(tylenol.at(-1).caption, /glomerular/);
  const calcium = guided("Calcium carbonate");
  const antacid = path(calcium, "reflux", true).find((s) => s.target);
  assert.match(antacid.caption, /CaCO₃ \+ 2 H⁺/);
  assert.doesNotMatch(antacid.caption, /hydroxyapatite/);
  assert.match(
    path(calcium, "osteoporosis", true).find((s) => s.target).caption,
    /hydroxyapatite/,
  );
  const metformin = path(guided("Metformin"), "type1", true);
  assert.match(
    metformin.find((s) => s.condition).caption,
    /CD8.*background only/,
  );
  assert.match(metformin.at(-1).caption, /OCT2.*MATE1/);
  assert.ok(!metformin.some((s) => s.context));
  const oral = path(product("RYBELSUS (Oral Pill)"), "type2", true);
  assert.match(
    oral.find((s) => s.interior === "gastric").caption,
    /SNAC.*pepsin/,
  );
  assert.match(oral.find((s) => s.target).caption, /KATP/);
  assert.match(oral.find((s) => s.condition).caption, /GLUT4/);
});

test("A diagnosis-specific HBV action retains the ingredient’s nucleotide analogue", () => {
  const lamivudine = product("lamiVUDine (Oral Pill)", /100 MG/);
  for (const id of ["hepatitis", "liver"]) {
    const action = path(lamivudine, id, true).find((s) => s.target);
    assert.match(action.caption, /Lamivudine triphosphate.*dCTP/);
    assert.doesNotMatch(action.caption, /Tenofovir|dATP/);
  }
});

test("Broad target labels do not substitute one ingredient’s mechanism for another", () => {
  for (const [name, expected, unrelated] of [
    ["TEGSEDI (Injectable)", /RNase H1/, /Argonaute/],
    ["Vutrisiran (Injectable)", /Argonaute/, /RNase H1/],
    ["Carboprost (Injectable)", /myometrial contraction/, /uveoscleral/],
    ["Bimatoprost (Topical)", /couples to Gq/, /uveoscleral/],
    ["Latanoprost (Ophthalmic)", /uveoscleral/, /myometrial/],
    ["VIBATIV (Injectable)", /D-Ala–D-Ala/, /lipid A/],
    ["Colistin (Injectable)", /lipid A/, /D-Ala–D-Ala/],
    ["RADIOGARDASE (Oral Pill)", /ion exchange/, /chelating ligand/],
    ["COLACE (Oral Pill)", /surface tension/, /osmoles|gel matrix/],
    ["Sodium chloride (Nasal)", /ciliary beating/, /tear film/],
    ["Theophylline (Oral Pill)", /phosphodiesterases/, /M3 receptor/],
    ["Nitroglycerin (Sublingual)", /cGMP/, /L-type channels/],
    ["ITVISMA (Injectable)", /SMN1/, /exon 7/],
    ["Entecavir (Oral Pill)", /guanosine/, /lacking a 3′ hydroxyl/],
    ["VEMLIDY (Oral Pill)", /Tenofovir diphosphate.*dATP/, /dCTP/],
    ["Terbinafine (Topical)", /Squalene epoxidase/, /CYP51/],
    ["guaiFENesin (Oral Pill)", /mucin network/, /CFTR/],
    ["Propofol (Injectable)", /transmembrane domain/, /benzodiazepine/],
    ["Zuranolone (Oral Pill)", /extrasynaptic/, /benzodiazepine/],
    ["GAS-X (Chewable)", /surface tension/, /half the sites/],
    ["ACTOS (Oral Pill)", /heterodimer with RXR/, /half the sites/],
  ]) {
    const action = path(product(name), undefined, true).find((s) => s.target);
    assert.match(action.caption, expected, name);
    assert.doesNotMatch(action.caption, unrelated, name);
  }
});

test("Delayed release does not imply a pH trigger for prednisone", () => {
  for (const name of ["RAYOS", "predniSONE"]) {
    const d = product(name + " (Oral Pill)", /Delayed Release/);
    const stomach = path(d, undefined, true).find((s) => s.title === "Stomach");
    assert.match(stomach.caption, /timed lag/);
    assert.doesNotMatch(stomach.caption, /enteric coating|intestinal pH/);
  }
});

test("Advanced explains combination components separately without assigning a target to unknown products", () => {
  const colace = path(
    product("COLACE W/SENNOSIDES (Oral Pill)"),
    undefined,
    true,
  );
  const senna = colace.find((s) => s.target?.target === "Colonic motility");
  assert.match(senna.caption, /rhein anthrone/);
  assert.doesNotMatch(senna.caption, /5-HT₄/);
  const docusate = colace.find((s) => s.target?.names === "docusate");
  assert.match(docusate.caption, /surface tension/);
  assert.doesNotMatch(docusate.caption, /rhein anthrone|osmoles|gel matrix/);
  const actions = path(product("TYLENOL PM (Oral Pill)"), "pain", true).filter(
    (s) => s.target,
  );
  assert.equal(actions.length, 2);
  assert.match(
    actions.find((s) => s.target.names === "acetaminophen").caption,
    /AM404/,
  );
  assert.match(
    actions.find((s) => s.target.names === "diphenhydramine").caption,
    /IP₃/,
  );
  const limited = path(
    product("A.E.R. WITCH HAZEL (Topical)"),
    undefined,
    true,
  ).find((s) => s.target);
  assert.equal(limited.target.target, "Specific target unconfirmed");
  assert.match(limited.caption, /cannot establish/);
});
test("All condition pickers and every product lookup agree in both directions", () => {
  const { all, linked } = diagnosisDirectory(lib, true);
  const simple = diagnosisDirectory(lib, false);
  assert.equal(all.length, 20334 + drugs.length);
  assert.equal(linked.size, conditions.length);
  assert.equal(new Set(all.map(drugKey)).size, all.length);
  assert.deepEqual(
    new Set(Object.keys(topics)),
    new Set(conditions.map((c) => c.id)),
  );
  for (const c of conditions) {
    const expected = new Set(
      all.filter((d) => indication(d, c.id)).map(drugKey),
    );
    assert.ok(expected.size > 0, c.name);
    assert.deepEqual(new Set(linked.get(c.id).map(drugKey)), expected, c.name);
    assert.deepEqual(
      new Set(simple.linked.get(c.id).map(drugKey)),
      expected,
      c.name,
    );
    const chapter = path(linked.get(c.id)[0], c.id, true).filter(
      (s) => s.condition,
    );
    assert.equal(chapter.length, 1);
    assert.equal(chapter[0].condition, c.name);
    assert.ok(chapter[0].caption.includes(topics[c.id].detail));
    assert.ok(chapter[0].reference.source.startsWith("https://"));
  }
});
test("Every label reference has the right revision and any equivalent is the exact clinical form", () => {
  const labels = read("labels");
  const products = new Map(
    diagnosisDirectory(lib, true).all.map((d) => [drugKey(d), d.selection]),
  );
  for (const [code, uses] of Object.entries(index.products)) {
    for (const [id, [scope, source]] of Object.entries(uses)) {
      const [set, v] = index.sources[source];
      assert.ok(topics[id] && index.scopes[scope]);
      assert.ok(
        labels[code].some(([s, version]) => s === set && version === v),
        code,
      );
    }
  }
  for (const [code, ref] of Object.entries(index.equivalents)) {
    const a = products.get(code),
      b = products.get(ref);
    assert.equal(a.route, b.route);
    assert.deepEqual([...a.ids].sort(), [...b.ids].sort());
    assert.equal(a.product[1].replace(/ \[[^\]]+\]$/, ""), b.product[1]);
    assert.deepEqual(a.product.slice(2, 4), b.product.slice(2, 4));
    assert.ok(!labels[code]?.length);
  }
});
test("Background, research, prevention, and formulation-specific uses stay distinct", () => {
  const unrelated = path(guided("Metformin"), "type1");
  assert.match(unrelated.find((s) => s.condition).caption, /background only/);
  assert.equal(unrelated.filter((s) => s.context).length, 0);
  assert.match(
    indication(guided("Retatrutide"), "obesity").role,
    /Investigational/,
  );
  assert.match(
    indication(guided("Metformin"), "prediabetes").role,
    /Prevention/,
  );
  assert.match(
    indication(product("Octreotide (Injectable)", /MG\/ML/), "obstruction")
      .role,
    /Palliative/,
  );
  assert.ok(!indication(product("Octreotide (Oral Pill)"), "obstruction"));
  for (const [title, id] of [
    ["SAXENDA (Injectable)", "type2"],
    ["WEGOVY (Oral Pill)", "fattyLiver"],
    ["BRISDELLE (Oral Pill)", "majorDepression"],
    ["REVATIO (Oral Pill)", "ed"],
    ["CABOMETYX (Oral Pill)", "mtc"],
    ["ELIQUIS (Oral Suspension Tablet)", "afib"],
    ["OZEMPIC (Injectable)", "mtc"],
    ["ZEPBOUND (Injectable)", "type2"],
  ])
    assert.equal(indication(product(title), id), undefined, title);
});

test("The selected indication controls tissue chapters as well as the condition caption", () => {
  const d = product("ABRILADA (Injectable)");
  for (const advanced of [true, false]) {
    const bowel = path(d, "crohn", advanced);
    assert.equal(bowel.find((s) => s.target).target.organ, "Intestines");
    assert.match(bowel.find((s) => s.target).caption, /TNF/);
    assert.equal(
      path(d, "ulcerative", advanced).find((s) => s.target).target.region,
      "Colon",
    );
    assert.equal(
      path(d, "ra", advanced).find((s) => s.target).target.region,
      "Joint lining",
    );
    const directory = diagnosisDirectory(lib, advanced);
    for (const id of [
      "crohn",
      "ulcerative",
      "colitis",
      "lung",
      "asthma",
      "copd",
    ]) {
      for (const drug of directory.linked.get(id)) {
        const story = path(drug, id, advanced);
        assert.ok(
          !story.some((s) =>
            ["Joint lining", "Skin"].includes(s.target?.region ?? s.region),
          ),
          drug.name + " / " + id,
        );
      }
    }
    const cancer = path(product("RETEVMO (Oral Pill)"), "mtc", advanced);
    assert.equal(cancer.find((s) => s.target).target.region, "Thyroid");
    assert.equal(
      path(guided("Calcium carbonate"), "reflux", advanced).find(
        (s) => s.target,
      ).target.organ,
      "Stomach",
    );
    assert.equal(
      path(guided("Calcium carbonate"), "osteoporosis", advanced).find(
        (s) => s.target,
      ).target.region,
      "Bone",
    );
  }
});

test("Route-specific references and condition-specific packs stay separate", () => {
  const oral = product("Albuterol (Oral Pill)");
  assert.match(indication(oral, "asthma").source, /a607004/);
  const inhaled = product("Albuterol (Inhalant)");
  assert.match(indication(inhaled, "asthma").source, /a682145/);
  const kit = product("HUMIRA PEN - CROHN'S DISEASE STARTER PACK (Pack)");
  assert.ok(indication(kit, "crohn"));
  assert.ok(!indication(kit, "ulcerative"));
  assert.ok(!indication(kit, "ra"));
  assert.ok(indication(product("NEURONTIN (Oral Liquid)"), "seizures"));
  assert.ok(!indication(product("GRALISE (Oral Pill)"), "seizures"));
  assert.match(
    indication(product("Levothyroxine (Injectable)"), "hypothyroid").text,
    /myxedema coma/,
  );
});
