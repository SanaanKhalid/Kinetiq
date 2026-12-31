import test from "node:test";
import assert from "node:assert/strict";
import { read } from "./fixtures.mjs";
import drugs, { defaultProfile } from "../src/science.ts";
import { directoryDrug } from "../src/atlas.ts";
import {
  conditions,
  searchConditions,
  reviewCondition,
  reviewDrug,
  productReferences,
  interactionReferences,
  labelUse,
} from "../src/conditions.ts";
import { atlasParts } from "../src/scene/anatomy.ts";

const data = read("condition-labels");
const labels = read("labels");
const library = read("library");
const { terms } = library;
const preset = Object.fromEntries(conditions.map((c) => [c.id, c]));
const guided = (name) => drugs.find((d) => d.name === name);
function product(name) {
  const term = terms.find((t) => t[0].toLowerCase() === name.toLowerCase());
  assert.ok(term, name);
  return directoryDrug(term, term[3][0]);
}
const check = (name, key) => reviewCondition(guided(name), preset[key], data);

test("Profiles start empty. Search includes every atlas part, common abbreviations and aliases", () => {
  assert.deepEqual(defaultProfile.conditions, []);
  assert.equal(Object.keys(preset).length, 95);
  assert.deepEqual(
    new Set(conditions.map((c) => c.organ).filter(Boolean)),
    new Set(atlasParts),
  );
  for (const [query, id] of [
    ["CKD", "kidney"],
    ["kidneys", "dialysis"],
    ["DVT", "dvt"],
    ["heartburn", "reflux"],
    ["fatty liver", "fattyLiver"],
    ["liver damage", "liver"],
    ["T2D", "type2"],
    ["T1DM", "type1"],
    ["schizophrenia", "schizophrenia"],
    ["PAH", "pah"],
    ["SMA", "sma"],
    ["UTI", "uti"],
    ["eczema", "atopic"],
    ["exertional angina", "stableAngina"],
    ["Crohn’s disease", "crohn"],
  ]) {
    assert.ok(searchConditions(query).includes(preset[id]), query);
  }
});

test("Liver warnings follow the active medication and never assume impairment or set doses", () => {
  const tylenol = guided("Acetaminophen");
  const initial = structuredClone(tylenol);
  const selected = [preset.kidney, preset.liver];
  const [warning, unmatched] = reviewDrug(tylenol, selected, data);
  assert.equal(warning.kind, "warning");
  assert.equal(warning.condition.organ, "Liver");
  assert.match(warning.message, /asking a doctor/);
  assert.match(warning.source, /201b860d-dc3c-4380-affa-e757bf2103cf/);
  assert.equal(unmatched.kind, "unknown");
  assert.match(unmatched.message, /does not rule out/);
  assert.deepEqual(selected, [preset.kidney, preset.liver]);
  assert.deepEqual(tylenol, initial);
  const metformin = reviewDrug(guided("Metformin"), selected, data);
  assert.equal(metformin[0].condition.organ, "Kidneys");
  assert.match(metformin[0].message, /severe renal impairment/);
  assert.match(metformin[1].message, /does not establish impairment/);
  assert.deepEqual(reviewDrug(tylenol, [], data), []);
});

test("Reference label rules respect ingredients and routes and link named sources", () => {
  for (const [name, key] of [
    ["Ibuprofen", "ulcer"],
    ["Ibuprofen", "asthma"],
    ["Lisinopril", "kidney"],
    ["Losartan", "failure"],
    ["Atorvastatin", "cirrhosis"],
    ["Semaglutide", "gastroparesis"],
    ["Tirzepatide", "mtc"],
    ["Adderall XR", "pressure"],
    ["Levothyroxine", "rhythm"],
    ["Fluconazole", "liver"],
    ["Apixaban", "giBleed"],
    ["Donepezil", "copd"],
    ["Sertraline", "bipolar"],
    ["Escitalopram", "seizures"],
  ]) {
    const item = check(name, key);
    assert.equal(item.kind, "warning", name);
    assert.match(
      item.source,
      /^https:\/\/dailymed\.nlm\.nih\.gov\/dailymed\/drugInfo\.cfm\?setid=[\da-f-]{36}$/,
    );
  }
  const selected = (name, id) =>
    reviewCondition(product(name), preset[id], data);
  assert.equal(selected("TYLENOL (Oral Pill)", "liver").kind, "warning");
  assert.equal(selected("TYLENOL PM (Oral Pill)", "liver").kind, "reference");
  assert.notEqual(
    selected("Acetaminophen (Injectable)", "liver").kind,
    "warning",
  );
  assert.notEqual(selected("Ibuprofen (Injectable)", "asthma").kind, "warning");
  const liquid = product("metFORMIN (Oral Liquid)");
  assert.notEqual(reviewCondition(liquid, preset.kidney, null).kind, "warning");
  const renal = reviewCondition(liquid, preset.kidney, data);
  assert.equal(renal.kind, "warning");
  assert.match(renal.source, /df61d56e-18ff-404c-b671-42b39aa23574/);
  assert.match(renal.message, /severe renal impairment/);
  assert.match(
    selected("metFORMIN (Oral Pill)", "kidney").productLabel.citation,
    /Product label/,
  );
  assert.match(
    selected("TRULICITY (Injectable)", "pancreatitis").citation,
    /Trulicity/,
  );
  assert.match(
    selected("RYBELSUS (Oral Pill)", "gastroparesis").citation,
    /tablets/,
  );
  assert.match(
    selected("OZEMPIC (Injectable)", "gastroparesis").citation,
    /Ozempic/,
  );
  assert.notEqual(check("Semaglutide", "thyroid").kind, "warning");
});

test("Label mentions remain unclassified. Missing sources, notes and unavailable data stay explicit", () => {
  const warfarin = product("Warfarin (Oral Pill)");
  const result = reviewCondition(warfarin, preset.liver, data);
  assert.equal(result.kind, "reference");
  assert.match(result.message, /mention alone does not establish/);
  assert.match(result.citation, /Product label v/);
  assert.equal(
    reviewCondition(warfarin, preset.liver, undefined).kind,
    "pending",
  );
  assert.equal(
    reviewCondition(warfarin, preset.liver, null).headline,
    "Label index unavailable",
  );
  assert.equal(
    reviewCondition(guided("Acetaminophen"), preset.liver, null).kind,
    "warning",
  );
  assert.equal(check("Retatrutide", "liver").kind, "unknown");
  assert.match(check("Retatrutide", "liver").message, /investigational/);
  const note = reviewCondition(
    guided("Acetaminophen"),
    { id: "custom:liver", name: "Liver", organ: "Liver" },
    data,
  );
  assert.equal(note.kind, "unknown");
  assert.equal(note.source, undefined);
  assert.equal(note.headline, "Profile note only");
});

test("Every indexed mention uses a catalog term, a named section and the mapped product label revision", () => {
  const codes = new Set(terms.flatMap((t) => t[3].map((p) => p[0])));
  assert.equal(codes.size, 20334);
  let searchable = 0,
    matched = 0;
  for (const [key, idx] of Object.entries(data.index)) {
    const rows = data.groups[idx];
    assert.ok(rows);
    const directory = /^\d+$/.test(key);
    if (directory) {
      assert.ok(codes.has(key));
      searchable++;
      if (rows.length) matched++;
    }
    const seen = new Set();
    for (const [id, section, source, term] of rows) {
      const [setId, version] = data.sources[source];
      assert.ok(data.sections[section]);
      assert.ok(preset[id].terms.includes(term));
      assert.ok(!seen.has(id));
      seen.add(id);
      if (directory)
        assert.ok(labels[key].some(([id, v]) => id === setId && v === version));
      else assert.equal(key, setId);
    }
  }
  assert.equal(searchable, 15971);
  assert.equal(matched, 14141);
  assert.equal(data.sources.length, 15358);
});

test("Every product has either traceable label links or an explicit gap", () => {
  for (const term of terms)
    for (const [code, , , , count] of term[3]) {
      const refs = productReferences(code, data);
      assert.equal(refs.length > 0, count > 0, code);
      for (const { source, version } of refs)
        assert.ok(
          labels[code].some(([id, v]) => source.endsWith(id) && v === version),
          code,
        );
    }
});

test("Supplemental warnings require a mapped product revision and preserve qualifiers", () => {
  for (const [code, warnings] of Object.entries(data.warnings)) {
    for (const [id, index] of Object.entries(warnings)) {
      assert.ok(preset[id]);
      const [set, revision] = data.sources[index];
      assert.ok(labels[code].some(([s, v]) => s === set && v === revision));
    }
  }
  const oxy = product("Oxycodone (Oral Pill)");
  const asthma = reviewCondition(oxy, preset.asthma, data);
  assert.equal(asthma.kind, "warning");
  assert.match(asthma.message, /acute or severe.*unmonitored.*resuscitation/);
  assert.equal(reviewCondition(oxy, preset.obstruction, data).kind, "warning");
  assert.notEqual(reviewCondition(oxy, preset.copd, data).kind, "warning");
  assert.notEqual(reviewCondition(oxy, preset.asthma, null).kind, "warning");
});

test("Excerpts, interaction text and precautions use mapped revisions and distinct evidence types", () => {
  const mapped = (code, index) => {
    const [set, version] = data.sources[index];
    assert.ok(
      labels[code].some(([s, v]) => s === set && v === version),
      code,
    );
  };
  for (const [code, [index]] of Object.entries(data.uses)) {
    mapped(code, index);
    const excerpt = labelUse(code, data);
    assert.ok(excerpt.source.endsWith(data.sources[index][0]));
    assert.match(excerpt.text, /\.$/);
  }
  for (const [code, rows] of Object.entries(data.interactionMentions)) {
    const seen = new Set();
    for (const [index, ids] of rows) {
      mapped(code, index);
      for (const id of ids) {
        assert.ok(library.ingredients[id]);
        assert.ok(!seen.has(id));
        seen.add(id);
      }
    }
  }
  for (const [code, rules] of Object.entries(data.precautions)) {
    for (const [key, [, index, section]] of Object.entries(rules)) {
      assert.ok(preset[key]);
      assert.ok(data.sections.includes(section));
      mapped(code, index);
    }
  }
  const amoxicillin = product("Amoxicillin (Chewable)");
  const other = product("Allopurinol (Oral Pill)");
  assert.equal(
    interactionReferences(amoxicillin, other, data, library)[0].name,
    "allopurinol",
  );
  assert.deepEqual(
    interactionReferences(amoxicillin, amoxicillin, data, library),
    [],
  );
  assert.equal(
    reviewCondition(amoxicillin, preset.kidney, data).mechanism,
    "excretion",
  );
  assert.equal(
    reviewCondition(amoxicillin, preset.dialysis, data).mechanism,
    "excretion",
  );
  assert.notEqual(
    reviewCondition(amoxicillin, preset.kidney, null).kind,
    "warning",
  );
  const inhaler = product("Budesonide/Formoterol (Inhalant)");
  assert.equal(
    reviewCondition(inhaler, preset.liver, data).mechanism,
    "hepaticClearance",
  );
});

test("Each product and guided journey returns one explicit result per condition", () => {
  let withWarning = 0;
  const review = (drug) => {
    const items = reviewDrug(drug, conditions, data);
    assert.equal(items.length, conditions.length);
    assert.ok(
      items.every((item) =>
        ["warning", "reference", "unknown"].includes(item.kind),
      ),
    );
    assert.ok(
      items.every(
        (item) =>
          item.kind !== "warning" ||
          item.source?.startsWith("https://dailymed.nlm.nih.gov/"),
      ),
    );
    return items.some((item) => item.kind === "warning");
  };
  for (const t of terms)
    for (const product of t[3]) {
      if (review(directoryDrug(t, product))) withWarning++;
    }
  assert.equal(withWarning, 2295);
  assert.equal(drugs.filter(review).length, 16);
});
