import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import drugs, { entry, makeCurve } from "../src/science.ts";
import {
  assess,
  directoryDrug,
  drugKey,
  events,
  ids,
  pairKey,
  pairRisks,
  routeView,
  routeText,
  searchMedications,
  searchTerms,
  swallowed,
  tabletModel,
  us,
} from "../src/atlas.ts";

const json = (file) =>
  JSON.parse(
    fs.readFileSync(new URL("../public/" + file + ".json", import.meta.url)),
  );
const library = json("data/library"),
  evidence = json("data/evidence"),
  labels = json("data/labels");
const atlas = { library, evidence };
const map = new Map(library.terms.map((t) => [t[0].toLowerCase(), t]));
const form = (name, i = 0) => {
  const t = map.get(name.toLowerCase());
  assert.ok(t, name);
  return directoryDrug(t, t[3][i]);
};
const compare = (a, b) => assess([entry(a), entry(b)], atlas)[0];
const names = Object.fromEntries(
  Object.entries(library.ingredients).map(([id, n]) => [n.toLowerCase(), id]),
);

test("All directory rows resolve to selectable, uniquely keyed products with a route and a schedule", () => {
  assert.deepEqual(
    library.terms.map((t) => t[0]),
    json("terms"),
  );
  assert.equal(library.terms.length, 9422);
  const keys = new Set(),
    ingredients = new Set(),
    curves = new Set();
  let direct = 0;
  for (const term of library.terms) {
    assert.ok(term[3].length > 0 && term[1].length > 0);
    for (const id of term[1]) {
      assert.ok(library.ingredients[id]);
      ingredients.add(id);
    }
    for (const product of term[3]) {
      const drug = directoryDrug(term, product);
      assert.ok(routeText[routeView(drug.selection)]);
      assert.equal(
        swallowed(drug),
        routeView(drug.selection) === "Digestive tract",
        product[1],
      );
      assert.equal(drug.half, 0);
      const code = drugKey(drug);
      assert.ok(!keys.has(code));
      keys.add(code);
      assert.equal(product[4], labels[code]?.length ?? 0);
      if (product[4]) direct++;
      const item = { ...entry(drug), repeat: 168, start: 10 };
      assert.equal(events(item, 9).count, 0);
      assert.equal(events(item, 10 + 168 * 3).count, 4);
      assert.equal(events(item, 8760).count, 53);
      const matched = tabletModel(drug);
      if (matched) {
        assert.match(product[2], /Oral (Tablet|Capsule)$/);
        assert.ok(matched.drug.doses.includes(matched.dose));
        assert.ok(makeCurve({ ...item, ...matched })(30) > 0);
        curves.add(code);
      }
    }
  }
  assert.equal(ingredients.size, 2388);
  assert.equal(keys.size, 20334);
  assert.equal(direct, 16573);
  assert.equal(curves.size, 121);
  console.log(
    curves.size,
    "products with exact form and example strength matches",
  );
});
test("Every direct label has a valid identifier and version", () => {
  for (const list of Object.values(labels))
    for (const [set, version] of list) {
      assert.match(set, /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i);
      assert.match(version, /^\d+$/);
    }
});
test("Every indexed pair resolves symmetrically to a traceable record, with source evidence categories intact", () => {
  const covered = new Set(),
    seen = new Set();
  const standin = (id) => ({
    doses: [],
    interval: 0,
    name: library.ingredients[id],
    selection: { ids: [id], route: "Other", product: [id], display: "test" },
  });
  for (const [key, refs] of Object.entries(evidence.index)) {
    const [a, b] = key.split(":");
    assert.ok(library.ingredients[a] && library.ingredients[b] && a !== b);
    assert.equal(pairKey(b, a), key);
    assert.ok(refs.length);
    assert.deepEqual(
      compare(standin(b), standin(a)).matches[0].rows.map((r) => r[0]),
      refs.map((i) => evidence.details[i][0]),
    );
    covered.add(key);
    for (const i of refs) {
      const [id, kind, rel, grouped, condition, consequence, pmids, topics] =
        evidence.details[i];
      assert.match(id, /^[a-f0-9-]{36}$/i);
      assert.ok([1, 2, 3, 4].includes(kind));
      assert.ok([1, 2, 3].includes(rel));
      assert.equal(typeof grouped, "boolean");
      assert.equal(typeof condition, "string");
      assert.ok(consequence.length && topics.length);
      assert.ok(pmids.every((n) => /^\d+$/.test(n)));
      seen.add(i);
    }
  }
  assert.equal(seen.size, evidence.details.length);
  assert.equal(covered.size, evidence.report.pairs);
  for (const [key, refs] of us) {
    const [a, b] = key.split(":").map((x) => names[x]);
    assert.ok(a && b && a !== b, key);
    assert.ok(refs.length);
    for (const ref of refs)
      assert.match(
        ref.source,
        /^https:\/\/(www.fda.gov|dailymed.nlm.nih.gov|pubmed.ncbi.nlm.nih.gov)\//,
      );
    covered.add(pairKey(a, b));
  }
  const ingredients = new Set([...covered].flatMap((x) => x.split(":")));
  const entries = library.terms.filter((t) =>
    t[1].some((id) => ingredients.has(id)),
  );
  assert.equal(covered.size, 21420);
  assert.ok(us.get(pairKey("sertraline", "apixaban")).length >= 2);
  const counts = json("data/coverage").combined;
  assert.deepEqual(counts, {
    pairs: covered.size,
    ingredients: ingredients.size,
    entries: entries.length,
    additionalPairs: covered.size - evidence.report.pairs,
    curves: 121,
  });
  console.log(
    covered.size,
    "indexed keys across",
    ingredients.size,
    "ingredients represented in",
    entries.length,
    "entries",
  );
});
test("Oral NSAID citations preserve the class and duration limits and exclude topical routes", () => {
  const ibuprofen = form("Ibuprofen (Oral Pill)");
  const valsartan = form("Valsartan (Oral Pill)");
  const rivaroxaban = form("Rivaroxaban (Oral Pill)");
  for (const pair of [
    compare(ibuprofen, valsartan),
    compare(valsartan, ibuprofen),
  ]) {
    assert.ok(
      pairRisks(pair).some(
        (r) => r.organ === "Kidneys" && /class interaction/.test(r.note),
      ),
    );
  }
  assert.ok(
    pairRisks(compare(rivaroxaban, ibuprofen)).some((r) =>
      /chronic NSAID/.test(r.note),
    ),
  );
  for (const drug of [valsartan, rivaroxaban]) {
    for (const name of ["Ibuprofen (Chewable)", "Ibuprofen (Oral Liquid)"]) {
      const oral = form(name);
      for (const match of [compare(oral, drug), compare(drug, oral)]) {
        assert.ok(
          pairRisks(match).some((r) => r.routes),
          name,
        );
      }
    }
    const pair = compare(form("Diclofenac (Topical)"), drug);
    assert.ok(!pair.matches.some((m) => m.citations.some((c) => c.routes)));
    assert.deepEqual(pairRisks(pair), []);
  }
});

test("Systemic NSAID class warnings include injections without admitting local forms or oral-only evidence", () => {
  for (const [a, b] of [
    ["CALDOLOR (Injectable)", "Lisinopril (Oral Pill)"],
    ["CALDOLOR (Injectable)", "ENTRESTO (Oral Pellet)"],
    ["CALDOLOR (Injectable)", "Sacubitril/Valsartan (Oral Pellet)"],
    ["CALDOLOR (Injectable)", "ENTRESTO (Oral Pill)"],
    ["Ibuprofen (Injectable)", "Lisinopril (Oral Pill)"],
    ["OTREXUP (Injectable)", "Ibuprofen (Oral Pill)"],
    ["Methotrexate (Injectable)", "Ibuprofen (Injectable)"],
  ]) {
    for (const pair of [compare(form(a), form(b)), compare(form(b), form(a))]) {
      assert.ok(
        pair.matches.some((m) =>
          m.citations.some((c) => c.routes === "oralOrInjection"),
        ),
      );
      assert.ok(pairRisks(pair).some((r) => r.organ === "Kidneys"));
    }
  }
  for (const local of ["Diclofenac (Topical)", "ZYNRELEF (Injectable)"]) {
    const pair = compare(form(local), form("OTREXUP (Injectable)"));
    assert.ok(!pair.matches.some((m) => m.citations.length));
    assert.deepEqual(pairRisks(pair), []);
  }
  const pair = compare(
    form("Warfarin (Oral Pill)"),
    form("CALDOLOR (Injectable)"),
  );
  assert.ok(
    !pair.matches.some((m) => m.citations.some((c) => c.routes === "oral")),
  );
});

test("Oral class warnings distinguish lithium carbonate, NSAIDs and diuretics from other formulations", () => {
  const nsaid = form("Ibuprofen (Chewable)");
  for (const [name, expected] of [
    ["Lithium carbonate (Oral Pill)", /lithium clearance/],
    ["Furosemide (Oral Liquid)", /sodium loss/],
    ["Methotrexate (Oral Pill)", /methotrexate toxicity/],
    ["Captopril (Oral Pill)", /ACE inhibitors/],
    ["Propranolol (Oral Pill)", /beta blockers/],
    ["Celecoxib (Oral Pill)", /gastrointestinal toxicity/],
  ]) {
    const drug = form(name);
    for (const pair of [compare(drug, nsaid), compare(nsaid, drug)]) {
      assert.ok(
        pairRisks(pair).some((risk) => expected.test(risk.note)),
        name,
      );
    }
    assert.deepEqual(
      pairRisks(compare(form("Diclofenac (Topical)"), drug)),
      [],
    );
  }
  assert.deepEqual(pairRisks(compare(nsaid, form("Lithium (Oral Pill)"))), []);
});
test("One library search preserves every product and sample in both modes", () => {
  for (const advanced of [false, true]) {
    const results = searchMedications(library, "", advanced);
    const terms = results.map((r) => r.term).filter(Boolean);
    assert.deepEqual(terms, searchTerms(library, "", advanced));
    assert.equal(terms.flatMap((t) => t[3]).length, 20334);
    const samples = results.filter((r) => r.example);
    assert.equal(samples.length, drugs.length);
    assert.deepEqual(new Set(samples.map((r) => r.example)), new Set(drugs));
    assert.equal(samples.filter((r) => r.term).length, 22);
    for (const { term, example } of samples) {
      if (!term) continue;
      assert.deepEqual(term[1], ids(example));
      assert.equal(
        term[2],
        example.category === "Peptide" ? "Injectable" : "Oral Pill",
      );
    }
    const names = results.map((r) => r.term?.[0] ?? r.example.name);
    if (advanced) {
      const collator = new Intl.Collator("en", {
        sensitivity: "base",
        numeric: true,
      });
      assert.deepEqual(names, [...names].sort(collator.compare));
    } else
      assert.deepEqual(
        results[0].term[1],
        ids(form("Atorvastatin (Oral Pill)")),
      );
    const matches = searchMedications(library, "metformin", advanced);
    const paired = matches.filter((r) => r.example);
    assert.equal(paired.length, 1);
    assert.equal(paired[0].term[0], "metFORMIN (Oral Pill)");
    assert.ok(
      matches.some(
        (r) => r.term[0] === "metFORMIN XR (Oral Pill)" && !r.example,
      ),
    );
    assert.ok(matches.some((r) => r.term[1].length > 1 && !r.example));
  }
  assert.equal(searchMedications(undefined, "", false).length, drugs.length);
  assert.equal(
    searchMedications(library, "855288", false)[0].term[0],
    "Warfarin (Oral Pill)",
  );
  const brand = searchMedications(library, "Lipitor", false);
  assert.equal(brand[0].term[0], "LIPITOR (Oral Pill)");
  assert.ok(brand.some((r) => r.example?.name === "Atorvastatin"));
});

test("Brand, RxCUI and ingredient search work and do not conflate forms", () => {
  assert.ok(
    searchTerms(library, "acetaminophen").some((t) => t[0].includes("TYLENOL")),
  );
  assert.ok(
    searchTerms(library, "855288").some((t) => t[0].startsWith("Warfarin")),
  );
  assert.equal(tabletModel(form("Semaglutide (Oral Pill)")), undefined);
  assert.equal(tabletModel(form("Semaglutide (Injectable)")), undefined);
  const s = form("Metformin (Oral Pill)");
  assert.equal(tabletModel(s), undefined);
  const t = map.get("metformin (oral pill)");
  for (const p of t[3].filter((p) => p[2].startsWith("Extended")))
    assert.equal(tabletModel(directoryDrug(t, p)), undefined);
  assert.equal(
    tabletModel(
      directoryDrug(
        t,
        t[3].find((p) => p[2] === "Oral Tablet" && p[3] === "500 mg"),
      ),
    ).dose,
    500,
  );
});
test("Known interactions, unknowns, ingredient duplication and pack-specific warnings remain distinct", () => {
  const war = form("Warfarin (Oral Pill)"),
    ibu = form("Ibuprofen (Oral Pill)");
  assert.match(compare(war, ibu).matches[0].citations[0].note, /bleeding/);
  assert.ok(compare(war, ibu).matches[0].rows.some((r) => r[4] && r[3]));
  assert.deepEqual(compare(ibu, form("Advil (Oral Pill)")).shared, [
    "ibuprofen",
  ]);
  const pack = library.terms.find((t) => t[0].includes("PAXLOVID"));
  const result = compare(
    directoryDrug(pack, pack[3][0]),
    form("Simvastatin (Oral Pill)"),
  );
  assert.ok(
    result.matches.some((m) =>
      m.citations.some((c) => c.note.includes("pack")),
    ),
  );
  const research = drugs.find((d) => d.name === "Retatrutide");
  assert.deepEqual(compare(war, research).matches, []);
  assert.equal(compare(war, research).note, undefined);
  assert.equal(
    compare(drugs[1], form("Acetaminophen (Oral Pill)")).study,
    true,
  );
  assert.equal(compare(drugs[1], form("Acetaminophen (Rectal)")).study, false);
});
test("A missing evidence download never converts an unassessed pair into a safe result", () => {
  const list = [
    entry(form("Warfarin (Oral Pill)")),
    entry(form("ADVIL (Oral Pill)")),
  ];
  const [p] = assess(list, null);
  assert.equal(p.note, undefined);
  assert.deepEqual(p.matches, []);
  assert.equal(assess(list, atlas)[0].matches.length, 1);
});
test("Guided ingredient assignments remain bound to the expected IDs", () => {
  for (const d of drugs) {
    if (["Insulin", "Retatrutide"].includes(d.name)) continue;
    if (d.name === "Adderall XR") {
      assert.deepEqual(
        ids(d).map((i) => library.ingredients[i]),
        ["dextroamphetamine", "amphetamine"],
      );
      continue;
    }
    assert.equal(
      library.ingredients[ids(d)[0]].toLowerCase(),
      d.name.toLowerCase(),
    );
  }
});
test("FDA terms require a direct versioned label and an exact ingredient name, even for a multi-product kit", () => {
  const { rows, byProduct } = library.classes;
  const expected = json("data/coverage").directory;
  const seen = new Set();
  let mechanisms = 0;
  for (const [, ids, , forms] of library.terms)
    for (const [code] of forms) {
      const refs = byProduct[code];
      if (!refs) continue;
      seen.add(code);
      for (const [i, pos] of refs) {
        const [id, version, substance, ...groups] = rows[i];
        assert.match(id, /^[a-f0-9-]{36}$/i);
        assert.match(version, /^\d+$/);
        assert.ok(labels[code][pos]);
        assert.ok(
          ids.some(
            (id) =>
              library.ingredients[id].toLowerCase() === substance.toLowerCase(),
          ),
        );
        assert.ok(groups.flat().length > 0);
      }
      if (refs.some(([i]) => rows[i][4].length)) mechanisms++;
    }
  assert.equal(seen.size, Object.keys(byProduct).length);
  assert.equal(seen.size, expected.classifiedProducts);
  assert.equal(mechanisms, expected.mechanismProducts);
  assert.deepEqual(
    byProduct["310965"].map(([x]) => rows[x][2]),
    ["IBUPROFEN"],
  );
  assert.ok(
    rows[byProduct["855288"][0][0]][3].includes("Vitamin K Antagonist"),
  );
});
