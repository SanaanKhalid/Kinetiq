import { test } from "node:test";
import assert from "node:assert/strict";
import { read } from "./fixtures.mjs";
import drugs, { entry } from "../src/science.ts";
import {
  directoryDrug,
  drugKey,
  ids,
  searchTerms,
  tabletModel,
} from "../src/atlas.ts";
import { journey } from "../src/journey.ts";
import { routeDefaults } from "../src/routeDefaults.ts";
import {
  variants,
  suggestedTerms,
  regionOf,
  regions,
  deliveryRoute,
  modelEntry,
  peptideName,
  peptideExamples,
} from "../src/delivery.ts";

const lib = read("library");
const guide = (name) => drugs.find((d) => d.name === name);
const product = (name) => {
  const row = lib.terms.find(([n]) => n === name);
  return directoryDrug(row, row[3][0]);
};

test("The peptide shelf uses real entries and GLP-1 search excludes standalone insulins", () => {
  const examples = peptideExamples(lib);
  assert.equal(new Set(examples.map(drugKey)).size, 10);
  const glp = peptideExamples(lib, true);
  assert.equal(glp.length, 8);
  assert.ok(
    glp.every((d) => journey(d, lib).some((s) => s.interior === "receptor")),
  );
  assert.ok(glp.some((d) => d.name === "Retatrutide"));
  assert.ok(glp.some((d) => d.name === "Dulaglutide"));
  assert.ok(peptideExamples(undefined, true).every((d) => !d.selection));
});

test("Strength changes retain the scenario count without converting pills into injection events", () => {
  const forms = variants(guide("Ibuprofen"), lib);
  const [first, second] = forms.get("Oral Pill");
  const previous = { ...modelEntry(first), units: 3 };
  assert.equal(modelEntry(second, previous).units, 3);
  assert.equal(modelEntry(forms.get("Injectable")[0], previous).units, undefined);
  assert.equal(modelEntry(second).units, undefined);
  const iron = guide("Ferrous sulfate");
  const tablet = variants(iron, lib).get("Oral Pill").find((d) => d.selection);
  for (const units of [0, 3, 101])
    assert.equal(modelEntry(iron, { ...modelEntry(tablet), units }).units, undefined);
});

test("All 20,334 products expose all listed routes for the exact ingredient set", () => {
  const groups = new Map();
  for (const t of lib.terms) {
    const key = [...t[1]].sort().join("|");
    assert.ok(key);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(t);
  }
  let products = 0;
  for (const [key, terms] of groups) {
    const routes = variants(directoryDrug(terms[0], terms[0][3][0]), lib);
    const available = new Set();
    for (const [route, options] of routes) {
      for (const d of options) {
        assert.equal([...ids(d)].sort().join("|"), key);
        assert.equal(deliveryRoute(d), route);
        assert.ok(!available.has(drugKey(d)));
        available.add(drugKey(d));
      }
    }
    for (const t of terms)
      for (const p of t[3]) {
        products++;
        assert.ok(available.has(p[0]));
      }
  }
  assert.equal(products, 20334);
  for (const d of [guide("Insulin"), guide("Retatrutide")]) {
    assert.deepEqual([...variants(d, lib).values()].flat(), [d]);
  }
});

test("Search favors observed common routes, preserves explicit routes and does not collapse combination products", () => {
  for (const [key, route] of Object.entries(routeDefaults))
    assert.ok(
      lib.terms.some(
        (t) => t[1].length === 1 && t[1][0] === key && t[2] === route,
      ),
    );
  for (const [name, route] of [
    ["aspirin", "Chewable"],
    ["semaglutide", "Injectable"],
    ["tylenol", "Oral Pill"],
    ["albuterol", "Inhalant"],
  ]) {
    assert.equal(suggestedTerms(searchTerms(lib, name))[0][2], route);
  }
  assert.equal(
    suggestedTerms(searchTerms(lib, "semaglutide (oral pill)"))[0][2],
    "Oral Pill",
  );
  assert.ok(
    suggestedTerms(searchTerms(lib, "tylenol")).some((t) => t[1].length > 1),
  );
});

test("Semaglutide routes have different absorption chapters and share the receptor story", () => {
  const options = variants(guide("Semaglutide"), lib);
  const oral = options.get("Oral Pill")[0];
  const injection = options.get("Injectable")[0];
  const a = journey(oral, lib, "Upper arm"),
    b = journey(injection, lib, "Upper arm");
  assert.equal(regionOf({ ...entry(oral), site: "Upper arm" }), undefined);
  assert.ok(
    a.every((s) => !s.site && !["depot", "villi"].includes(s.interior)),
  );
  assert.match(a[1].caption, /SNAC/);
  assert.ok(!tabletModel(oral));
  assert.equal(b[0].site, "Upper arm");
  const scenes = (list) => list.map(({ target, ...stage }) => stage);
  assert.deepEqual(scenes(a.slice(2)), scenes(b.slice(1)));
  const oralTarget = a.find((s) => s.target).target;
  const injectedTarget = b.find((s) => s.target).target;
  assert.equal(oralTarget.target, injectedTarget.target);
  assert.notEqual(oralTarget.source, injectedTarget.source);
  assert.equal(a.at(-1).title, "Breakdown");
  assert.equal(b.at(-1).title, "Breakdown");
  assert.equal(a[3].interior, "receptor");
  assert.equal(variants(guide("Tirzepatide"), lib).has("Oral Pill"), false);
});

test("Only supported injections use regions and combinations keep both ingredients", () => {
  for (const site of regions) {
    const d = guide("Retatrutide");
    assert.equal(journey(d, lib, site)[0].site, site);
    const other = product("Ibuprofen (Injectable)");
    assert.equal(regionOf({ ...entry(other), site }), undefined);
    assert.equal(journey(other, lib, site)[0].interior, "suspension");
  }
  const combo = product("SOLIQUA (Injectable)");
  assert.equal(peptideName(combo), "Lixisenatide");
  assert.match(
    journey(combo, lib)[0].caption,
    /insulin glargine with lixisenatide/,
  );
  assert.equal(peptideName(product("LANTUS (Injectable)")), undefined);
  assert.ok(
    !journey(product("LANTUS (Injectable)"), lib).some(
      (s) => s.interior === "receptor",
    ),
  );
});
