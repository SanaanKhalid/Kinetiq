import { bodyCue } from "../src/scene/bodyJourney.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import drugs, {
  curveCSV,
  entry,
  makeCurve,
  openingExample,
  modelRates,
} from "../src/science.ts";
import { directoryDrug, routeView, tabletModel } from "../src/atlas.ts";
import { journey, routeJourney, locate, oralForm } from "../src/journey.ts";

const library = JSON.parse(
  readFileSync(new URL("../public/data/library.json", import.meta.url)),
);
const guide = (name) => drugs.find((d) => d.name === name);
const product = (name, form) => {
  const row = library.terms.find(([title]) => title === name);
  return directoryDrug(
    row,
    row[3].find((p) => p[2] === form),
  );
};

test("A swallowed example changes scale, then follows the drug, not an intact tablet", () => {
  const stages = routeJourney(openingExample.drug);
  assert.deepEqual(
    stages.map((s) => s.interior ?? s.organ),
    ["passage", "gastric", "villi", "Liver", "vessel", "Brain", "Kidneys"],
  );
  const tylenol = product("TYLENOL (Oral Pill)", "Oral Tablet");
  assert.deepEqual(routeJourney(tabletModel(tylenol).drug), stages);
  assert.equal(oralForm(guide("Omeprazole")), "capsule");
  assert.equal(
    oralForm(product("TYLENOL (Oral Liquid)", "Oral Suspension")),
    "particles",
  );
});
test("The clock lands on exact boundaries, supports rewinding and stays at the final frame", () => {
  for (const drug of drugs) {
    const stages = journey(drug);
    assert.equal(new Set(stages.map((s) => s.title)).size, stages.length);
    let t = 0;
    for (const [index, s] of stages.entries()) {
      assert.equal(locate(stages, t).index, index);
      assert.equal(locate(stages, t).progress, 0);
      assert.equal(locate(stages, t + s.seconds / 2).progress, 0.5);
      t += s.seconds;
    }
    assert.equal(locate(stages, t).progress, 1);
    assert.equal(locate(stages, t + 1).index, stages.length - 1);
    assert.equal(locate(stages, -1).progress, 0);
    if (!drug.peak && drug.category !== "Investigational")
      assert.ok(!stages.some((s) => s.interior === "vessel"));
  }
});
test("Guided peptide scenes bypass swallowing, including matching directory injectables", () => {
  for (const d of [
    guide("Tirzepatide"),
    guide("Semaglutide"),
    product("OZEMPIC (Injectable)", "Pen Injector"),
  ]) {
    const scenes = journey(d, library);
    assert.equal(scenes[0].interior, "depot");
    assert.equal(scenes[1].interior, "vessel");
    assert.ok(scenes.some((s) => s.organ === "Pancreas"));
    assert.ok(!scenes.some((s) => s.interior === "passage"));
  }
  const research = routeJourney(guide("Retatrutide"), "Thigh");
  assert.equal(research[0].site, "Thigh");
  assert.match(research[0].caption, /investigational/i);
  assert.deepEqual(
    research.map((s) => s.interior ?? s.organ),
    ["depot", "vessel", "receptor", "Pancreas", "Liver", "Brain", "suspension"],
  );
  assert.match(research.at(-1).caption, /under study/);
  assert.deepEqual(guide("Retatrutide").doses, []);
});
test("All product options have a finite journey and unsupported routes do not inherit organs", () => {
  let total = 0;
  for (const term of library.terms) {
    for (const row of term[3]) {
      const drug = directoryDrug(term, row),
        route = routeView(drug.selection);
      const stages = routeJourney(drug);
      assert.ok(stages.length);
      for (const s of stages) {
        assert.ok(s.seconds > 0 && Number.isFinite(s.seconds));
        assert.equal([s.route, s.interior, s.organ].filter(Boolean).length, 1);
        assert.ok(s.caption && !s.caption.includes("undefined"));
        if (s.interior === "passage") assert.equal(route, "Digestive tract");
        if (s.organ || ["depot", "receptor", "vessel"].includes(s.interior)) {
          const ingredients = [...term[1]].sort().join("|");
          if (route === "Digestive tract") {
            assert.equal(ingredients, "1991302");
            assert.equal(term[2], "Oral Pill");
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
              ].includes(ingredients),
            );
          }
        }
      }
      total++;
    }
  }
  assert.equal(total, 20334);
});
test("Curve export matches the model, including delayed and repeated examples", () => {
  const item = { ...entry(guide("Metformin")), start: 3.5 };
  const csv = curveCSV(item, 168);
  const rows = csv
    .split("\r\n")
    .slice(1)
    .map((line) => line.split(","));
  const curve = makeCurve(item);
  assert.equal(+rows[0][6], 0);
  assert.equal(+rows.at(-1)[5], 168);
  for (const row of rows) assert.ok(Math.abs(curve(+row[5]) - +row[6]) < 1e-7);
  const rates = modelRates(item.drug);
  assert.ok(Math.abs(rates.elimination * item.drug.half - Math.LN2) < 1e-10);
  assert.equal(curveCSV(entry(guide("Insulin")), 24), null);
  assert.equal(curveCSV(entry(guide("Retatrutide")), 24), null);
});

test("Whole-body locations stay synchronized with oral and injectable chapters", () => {
  const oral = routeJourney(openingExample.drug);
  const labels = (stages) =>
    stages.map((stage, i) => bodyCue(stage, stages[i + 1]).label);
  assert.deepEqual(labels(oral), [
    "Swallowing",
    "Stomach",
    "Small intestine",
    "Liver",
    "Circulation",
    "Brain",
    "Kidneys",
  ]);
  const trulicity = library.terms.find(([name]) =>
    name.startsWith("TRULICITY ("),
  );
  const drug = directoryDrug(trulicity, trulicity[3][0]);
  for (const region of ["Upper arm", "Thigh", "Abdomen"]) {
    const stages = routeJourney(drug, region);
    assert.deepEqual(labels(stages), [
      region,
      "Circulation",
      "Pancreas",
      "Pancreas",
      "Stomach",
    ]);
    assert.deepEqual(bodyCue(stages[0]).pin, { site: region });
    const { stage, progress, index } = locate(stages, 25);
    assert.equal(stage.interior, "receptor");
    assert.equal(progress, 6 / 11);
    assert.match(stage.bodyCaption, /example/);
    assert.equal(bodyCue(stage, stages[index + 1]).pin, "Pancreas");
    assert.equal(bodyCue(stage).pin, undefined);
    assert.deepEqual(locate(stages, 25), { stage, progress, index, start: 19 });
  }
});

test("Whole-body cues keep unspecified locations and dose events unpinned", () => {
  let checked = 0;
  for (const term of library.terms) {
    for (const row of term[3]) {
      const drug = directoryDrug(term, row);
      const route = routeView(drug.selection);
      checked++;
      const stages = routeJourney(drug);
      for (const [index, stage] of stages.entries()) {
        const cue = bodyCue(stage, stages[index + 1]);
        if (
          stage.interior === "suspension" ||
          (stage.interior === "depot" && !stage.site)
        ) {
          assert.equal(cue.pin, undefined);
          assert.deepEqual(cue.targets, []);
        } else {
          assert.ok(cue.pin, route);
          assert.ok(cue.label, route);
        }
      }
    }
  }
  assert.equal(checked, 20334);
});
