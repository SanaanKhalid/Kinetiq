import { test } from "node:test";
import assert from "node:assert/strict";
import drugs, { defaultProfile } from "../src/science.ts";
import { journey } from "../src/journey.ts";
import {
  displayMeasurements,
  emptyInput,
  exampleName,
  featured,
  findExamples,
  readMeasurements,
} from "../src/setup.ts";

test("The ten starting choices all launch guided journeys, including oral and injectable forms", () => {
  assert.deepEqual(findExamples("   "), featured);
  assert.equal(new Set(featured).size, 10);
  for (const drug of featured) {
    assert.ok(drugs.includes(drug));
    assert.ok(journey(drug).length > 1);
    assert.ok(exampleName(drug).every(Boolean));
  }
  assert.equal(journey(findExamples("tylenol")[0])[0].title, "Swallowing");
  assert.equal(journey(findExamples("ozempic")[0])[0].title, "Injection");
});

test("Search includes brands, ingredients and examples outside the featured ten", () => {
  for (const drug of drugs) {
    assert.ok(findExamples(drug.name).includes(drug));
    assert.ok(findExamples(drug.aliases.split(" · ")[0]).includes(drug));
  }
  assert.equal(findExamples(" zEpBouNd ")[0].name, "Tirzepatide");
  assert.deepEqual(findExamples("xyzunknown"), []);
});

test("Incomplete and unsupported fields cannot change the preview", () => {
  for (const us of [true, false]) {
    assert.deepEqual(readMeasurements(emptyInput, us), {});
    assert.deepEqual(
      readMeasurements({ weight: "0", age: "17", height: "215", feet: "" }, us),
      {},
    );
    assert.deepEqual(readMeasurements({ ...emptyInput, age: "25.5" }, us), {});
  }
  assert.deepEqual(
    readMeasurements({ ...emptyInput, height: "9", age: "37" }, true),
    { age: 37 },
  );
  assert.deepEqual(
    readMeasurements({ ...emptyInput, feet: "6", height: "12" }, true),
    {},
  );
  assert.deepEqual(
    readMeasurements({ ...emptyInput, feet: "4", height: "4" }, true),
    {},
  );
  assert.deepEqual(
    readMeasurements({ ...emptyInput, feet: "6", height: "11" }, true),
    {},
  );
  assert.deepEqual(
    readMeasurements(
      { ...emptyInput, weight: "160.1", age: "91", height: "210.1" },
      false,
    ),
    {},
  );
});

test("Metric and US profiles use the same model limits and correctly combine feet and inches", () => {
  for (const input of [
    defaultProfile,
    { weight: 40, height: 140, age: 18 },
    { weight: 160, height: 210, age: 90 },
  ]) {
    const { weight, height, age } = input;
    for (const us of [true, false]) {
      assert.deepEqual(readMeasurements(displayMeasurements(input, us), us), {
        weight,
        height,
        age,
      });
    }
  }
  assert.deepEqual(
    readMeasurements(
      { weight: "150", feet: "5", height: "8", age: "32" },
      true,
    ),
    { weight: 68, height: 172.7, age: 32 },
  );
  assert.deepEqual(
    readMeasurements(
      { weight: "75.5", feet: "", height: "168.2", age: "68" },
      false,
    ),
    { weight: 75.5, height: 168.2, age: 68 },
  );
});
