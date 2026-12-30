import assert from "node:assert/strict";
import test from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import { createServer } from "vite";
import {
  lessonLink,
  readLesson,
  prediction,
  routes,
  signals,
} from "../src/lessonSteps.ts";
import drugs from "../src/science.ts";
import { blankModel } from "../src/modelStorage.ts";

const origin = "https://example.org";
test("Shared chapters round-trip only the lesson state, never a plan or profile", () => {
  for (const compare of [true, false]) {
    for (const step of (compare ? routes : signals).keys()) {
      const chapter = { compare, step, enabled: true };
      const link = lessonLink(origin + "/simulator?name=private#profile", {
        ...chapter,
        plan: "private",
        notes: "private",
        answer: 1,
      });
      assert.match(
        link,
        /^https:\/\/example.org\/simulator#semaglutide-type2\/(routes|cell)\/\d$/,
      );
      assert.deepEqual(readLesson(new URL(link).hash), chapter);
    }
  }
  const baseline = { compare: false, step: 4, enabled: false };
  assert.deepEqual(
    readLesson(new URL(lessonLink(origin, baseline)).hash),
    baseline,
  );
  for (const value of [
    "routes/5",
    "baseline/3",
    "cell/0",
    "cell/1?age=33",
    "cell/6",
    "other/1",
  ])
    assert.equal(readLesson("#semaglutide-type2/" + value), undefined);
});

test("Mode choices, sorted examples and lesson chapters render for the selected state", async (t) => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  t.after(() => server.close());
  const { Onboarding } = await server.ssrLoadModule("/src/Onboarding.tsx");
  const { Lesson } = await server.ssrLoadModule("/src/Lesson.tsx");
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
  const lesson = (step, enabled, compare = false) =>
    render(h(Lesson, { initial: { step, enabled, compare }, origin }));
  for (const step of [3, 4]) {
    assert.ok(lesson(step, true).includes(prediction(step, true).prompt));
    assert.ok(!lesson(step, true).includes(signals[step].text));
  }
  assert.match(lesson(4, false), /No drug boost.*Calcium can still trigger/);
  for (const [step, route] of routes.entries()) {
    const html = lesson(step, true, true);
    assert.ok(html.includes(route.oral) && html.includes(route.injection));
  }
});
