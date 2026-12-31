import assert from "node:assert/strict";
import test from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import { createServer } from "vite";
import drugs, { entry } from "../src/science.ts";
import { blankModel } from "../src/modelStorage.ts";

test("Onboarding renders mode choices and sorts examples for the selected mode", async (t) => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  t.after(() => server.close());
  const { Onboarding } = await server.ssrLoadModule("/src/Onboarding.tsx");
  const { HealthProvider } = await server.ssrLoadModule("/src/Health.tsx");
  const { modes } = await server.ssrLoadModule("/src/scene/atlasScene.ts");
  assert.deepEqual(modes, ["Anatomy", "Surface"]);
  const medication = entry(drugs.find((d) => d.name === "Metformin"));
  function setup(step, advanced, overrides = {}) {
    const plan = { advanced, list: [medication], index: 0, ...overrides };
    return render(
      h(
        HealthProvider,
        { ...plan, profile: blankModel.profile, interactions: [] },
        h(Onboarding, {
          step,
          model: { ...blankModel, memory: {} },
          drug: plan.list[plan.index].drug,
          images: {},
          plan,
        }),
      ),
    );
  }
  assert.match(setup("start", false), /aria-pressed="true">Simplified/);
  assert.match(setup("start", true), /aria-pressed="true">Advanced/);
  assert.match(
    setup("start", false),
    /long-term medications.*Start simulation.*Skip tutorial/,
  );
  assert.match(setup("guided", false), /1 of 2.*Search medications/);
  assert.match(
    setup("pair", false),
    /What is Metformin for\?.*2 of 2.*Diagnosis for Metformin.*Type 2 diabetes.*Continue without a diagnosis/,
  );
  assert.doesNotMatch(setup("medication", false), /1 of 2|2 of 2/);
  assert.match(setup("medication", false), /Browse by diagnosis/);
  assert.doesNotMatch(
    setup("medication", true, { temporary: true }),
    /Browse by diagnosis/,
  );
  const trial = {
    ...entry(drugs.find((d) => d.name === "Ibuprofen")),
    temporary: true,
  };
  const plan = setup("route", false, {
    list: [medication, trial],
    index: 1,
    temporary: true,
  });
  assert.match(
    plan,
    /Long-term <span>1.*Short-term scenario.*Remove Ibuprofen.*No warning does not mean.*doctor or pharmacist/,
  );
  assert.doesNotMatch(plan, /Diagnosis for Ibuprofen/);
  assert.match(
    setup("profile", false),
    /Any other conditions, even without medication\?.*Add health conditions/,
  );
  assert.match(
    setup("start", false),
    /best suited for doctors, pharmacists, researchers, and educators/,
  );
  const names = (advanced) =>
    [...setup("medication", advanced).matchAll(/<b>(.*?)<\/b>/g)].map(
      (m) => m[1],
    );
  assert.deepEqual(names(true), names(true).sort());
  assert.equal(names(false)[0], "Atorvastatin");
});
