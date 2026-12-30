import test from "node:test";
import assert from "node:assert/strict";
import { directoryDrug, routeView } from "../src/atlas.ts";
import {
  journey,
  journeyTarget,
  locate,
  routeJourney,
} from "../src/journey.ts";
import { bodyCue } from "../src/scene/bodyJourney.ts";
import { activeDrug } from "../src/targets.ts";
import { loadLibrary, read } from "./fixtures.mjs";

const library = loadLibrary();
const { actions, ingredients, terms } = library;
const labels = read("labels");

// Check the route before target enrichment. Only the supported peptide
// and insulin forms can supply their own organ or circulation scenes.
function checkRoute(drug, ingredientKey) {
  const route = routeView(drug.selection);
  const stages = routeJourney(drug);
  assert.ok(stages.length);
  for (const [i, s] of stages.entries()) {
    checkStage(s);
    assert.equal([s.route, s.interior, s.organ].filter(Boolean).length, 1);
    if (s.interior === "passage") assert.equal(route, "Digestive tract");
    const cue = bodyCue(s, stages[i + 1]);
    if (s.interior === "suspension" || (s.interior === "depot" && !s.site)) {
      assert.equal(cue.pin, undefined);
      assert.deepEqual(cue.targets, []);
    } else {
      assert.ok(cue.pin && cue.label, route);
    }
    if (!s.organ && !["depot", "receptor", "vessel"].includes(s.interior))
      continue;
    if (route === "Digestive tract") {
      assert.equal(ingredientKey, "1991302");
      assert.equal(drug.selection.route, "Oral Pill");
      assert.notEqual(s.interior, "depot");
    } else {
      assert.equal(route, "Injection");
      assert.ok(
        [
          "1991302",
          "2601723",
          "60548",
          "475968",
          "1551291",
          "274783",
          "1440051|274783",
          "1670007|475968",
        ].includes(ingredientKey),
      );
    }
  }
}

function checkStage(stage) {
  assert.notEqual(stage.title, "Protein binding");
  if (stage.binding) assert.equal(stage.interior, "vessel");
  assert.ok(stage.seconds > 0 && Number.isFinite(stage.seconds));
  assert.ok(stage.caption && !stage.caption.includes("undefined"));
}

function checkTarget(stage) {
  const t = stage.target;
  assert.ok(t.effect && t.where && t.target);
  assert.match(t.source, /^https:\/\//);
  const cue = bodyCue(stage);
  if (t.scope === "multi-tissue" || t.scope === "unranked") {
    assert.ok(!t.organ && !t.region && !t.penile);
    assert.deepEqual(cue, { targets: [] });
    assert.ok(!stage.organ && !stage.region && !stage.highlight);
    if (t.scope === "multi-tissue") assert.ok(stage.diagram);
    else assert.ok(t.records.length >= 2);
  }
  if (
    t.level === "Mechanism" &&
    t.scope !== "uncertain" &&
    new Set(t.records.map((r) => r[0])).size > 1
  )
    assert.equal(t.scope, "unranked");
  if (t.organ) assert.deepEqual(cue.targets, [t.organ]);
  if (t.region) assert.equal(cue.label, t.region);
  if (t.level !== "Example" || !(t.organ || t.penile || t.region))
    assert.equal(cue.pin, undefined);
}

function checkJourney(stages, names, counts) {
  const summary = journeyTarget(stages);
  const targets = stages.filter((s) => s.target);
  assert.equal(summary.names.toLowerCase(), names.join(" + "));
  assert.equal(locate(stages, Infinity).stage, stages.at(-1));
  assert.equal(new Set(stages.map((s) => s.title)).size, stages.length);
  stages.forEach(checkStage);
  assert.ok(
    stages.indexOf(targets[0]) >
      stages.findLastIndex((s) => s.phase === "distribution"),
  );
  const clearance = stages.findIndex((s) => s.phase === "clearance");
  if (clearance !== -1) {
    counts.clearanceEndings++;
    assert.ok(
      stages
        .slice(clearance)
        .every((s) => s.phase === "clearance" && !s.target),
    );
  }
  const fallback = stages.find((s) => s.title === "Active drug");
  if (fallback) {
    counts.activeDrugFallback++;
    assert.deepEqual(targets, [fallback]);
    assert.ok(
      !summary.componentSites &&
        !summary.organ &&
        !summary.region &&
        !summary.penile,
    );
  }
  if (summary.componentSites) {
    assert.equal(targets.length, summary.componentSites.length);
    assert.equal(summary.partial, targets.length < names.length);
    assert.ok(targets.every((s) => s.combination === summary));
    assert.deepEqual(
      new Set(targets.map((s) => s.target.names)),
      new Set(summary.componentSites.map((c) => c.name)),
    );
  }
  const sites = new Set();
  for (const stage of targets) {
    checkTarget(stage);
    const t = stage.target;
    if (t.region || t.organ || t.penile) {
      const name = t.names.toLowerCase();
      assert.ok(names.includes(name));
      sites.add(name);
    }
  }
  if (sites.size) counts.anatomicalExample++;
  if (names.every((name) => sites.has(name))) counts.allActivesLocalized++;
  const mapped = (t) => ["Example", "Mechanism"].includes(t.level);
  if (targets.some((s) => mapped(s.target))) counts.anyTarget++;
  if (mapped(summary)) counts.completeTargetSet++;
  counts.stageCounts[stages.length] =
    (counts.stageCounts[stages.length] ?? 0) + 1;
  counts.targetLevels[summary.level] =
    (counts.targetLevels[summary.level] ?? 0) + 1;
  return { summary, sites };
}

// Rebuild the shared-label index independently of the Python extractor.
function labelIngredients() {
  const sets = new Map();
  for (const [, ids, , products] of terms) {
    const ingredients = [...ids].sort().join("|");
    for (const [code] of products)
      for (const link of labels[code] ?? []) {
        const key = link.join("/");
        if (!sets.has(key)) sets.set(key, new Set());
        sets.get(key).add(ingredients);
      }
  }
  return sets;
}

function checkLabel(drug, summary, sites, sets, counts) {
  const [code] = drug.selection.product;
  const group = actions.index[code];
  if (actions.paths[code] || actions.sites[code])
    assert.ok(Number.isInteger(group));
  if (group === undefined) return;
  const [set, version] = actions.groups[group];
  assert.ok(labels[code].some(([id, v]) => id === set && v === version));
  const shared = sets.get(set + "/" + version).size > 1;
  assert.equal(!!actions.shared[group], shared);
  if (shared) {
    counts.sharedLabelsExcluded++;
    assert.equal(summary.details.shared, true);
    assert.ok(summary.details.source.includes(set));
    assert.equal(summary.details.excerpt, undefined);
    const { ref, paths, kinetics } = activeDrug(drug, library);
    assert.equal(ref, undefined);
    assert.deepEqual(paths, []);
    assert.equal(kinetics, undefined);
  } else if (actions.sites[code]) {
    counts.labelContexts++;
    assert.equal(drug.selection.ids.length, 1);
    assert.equal(summary.level, "Example");
    assert.ok(summary.source.includes(set));
    assert.equal(summary.citation, "DailyMed · v" + version);
    assert.equal(sites.size, summary.scope === "multi-tissue" ? 0 : 1);
    counts.labelSiteExamples += sites.size;
  }
}

test("Catalog sources have traceable identifiers and bounded, non-dosing excerpts", () => {
  for (const [id, records] of Object.entries(library.mechanisms)) {
    assert.ok(ingredients[id]);
    for (const [target, action, targetId, sourceId] of records) {
      assert.ok(target && action);
      for (const code of [targetId, sourceId])
        assert.match(code, /^CHEMBL\d+$/);
    }
  }
  assert.equal(Object.keys(actions.index).length, 16118);
  for (const row of actions.groups)
    for (const text of row.slice(3))
      if (text) {
        assert.ok(text.split(/\s+/).length <= 25);
        assert.doesNotMatch(
          text,
          /\b(?:mg|mcg|doses?|dosage|recommended|must|should|take)\b/i,
        );
      }
});

test("Every product keeps its route, targets, label evidence and clearance order", () => {
  const sets = labelIngredients();
  const counts = {
    products: 0,
    targetLevels: {},
    stageCounts: {},
    anyTarget: 0,
    completeTargetSet: 0,
    activeDrugFallback: 0,
    clearanceEndings: 0,
    anatomicalExample: 0,
    allActivesLocalized: 0,
    labelContexts: 0,
    labelSiteExamples: 0,
    sharedLabelsExcluded: 0,
  };
  for (const term of terms) {
    const names = term[1].map((id) => ingredients[id].toLowerCase());
    const key = [...term[1]].sort().join("|");
    for (const product of term[3]) {
      const drug = directoryDrug(term, product);
      try {
        checkRoute(drug, key);
        journey(drug, library, undefined, { advanced: true }).forEach(
          checkStage,
        );
        const { summary, sites } = checkJourney(
          journey(drug, library),
          names,
          counts,
        );
        checkLabel(drug, summary, sites, sets, counts);
        counts.products++;
      } catch (cause) {
        throw new Error(term[0] + " (RxCUI " + product[0] + ")", { cause });
      }
    }
  }
  assert.equal(counts.products, 20334);
  assert.ok(counts.anyTarget > 16000 && counts.completeTargetSet > 15000);
  assert.ok(counts.sharedLabelsExcluded > 0);
  const report = read("coverage").journeys;
  for (const [key, value] of Object.entries(counts))
    assert.deepEqual(value, report[key], key);
});
