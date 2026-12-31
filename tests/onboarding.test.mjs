import assert from "node:assert/strict";
import test from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import { createServer } from "vite";
import drugs from "../src/science.ts";
import { blankModel } from "../src/modelStorage.ts";

test("Onboarding renders mode choices and sorts examples for the selected mode", async (t) => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  t.after(() => server.close());
  const { Onboarding } = await server.ssrLoadModule("/src/Onboarding.tsx");
  const { modes } = await server.ssrLoadModule("/src/scene/atlasScene.ts");
  assert.deepEqual(modes, ["Anatomy", "Surface"]);
  function setup(step, advanced) {
    return render(
      h(Onboarding, {
        step,
        model: blankModel,
        drug: drugs[0],
        images: {},
        plan: { advanced, list: [], index: 0 },
      }),
    );
  }
  assert.match(setup("start", false), /aria-pressed="true">Simplified/);
  assert.match(setup("start", true), /aria-pressed="true">Advanced/);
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
