import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  cameraCut,
  createContinuity,
  tissueSet,
} from "../src/scene/continuity.ts";
import { microKind } from "../src/scene/microShot.ts";
import { bodyCue } from "../src/scene/bodyJourney.ts";
import { mapPoint } from "../src/scene/routes.ts";
import { journey } from "../src/journey.ts";
import { directoryDrug } from "../src/atlas.ts";
import drugs from "../src/science.ts";

test("All catalog products and examples have bounded camera paths with consistent body locations", () => {
  const library = JSON.parse(
    readFileSync(new URL("../public/data/library.json", import.meta.url)),
  );
  for (const key of ["actions", "mechanisms"])
    library[key] = JSON.parse(
      readFileSync(new URL("../public/data/" + key + ".json", import.meta.url)),
    );
  let checked = 0;
  const run = (drug, site) => {
    const stages = journey(drug, library, site);
    for (const [i, stage] of stages.entries()) {
      const target = microKind(stage) ?? tissueSet(stage.organ);
      assert.ok(
        stage.interior ||
          target ||
          stage.route ||
          stage.diagram ||
          stage.target?.organ ||
          stage.target?.penile,
      );
      if (stage.organ) assert.ok(target);
      if (stage.interior) assert.equal(target, undefined);
      const { pin } = bodyCue(stage, stages[i + 1]);
      for (const progress of [0, 0.25, 0.33, 0.4, 0.8, 1]) {
        for (const firstPerson of [true, false]) {
          const cut = cameraCut({ stage, progress }, !!target, firstPerson);
          assert.ok(cut.progress >= 0 && cut.progress <= 1);
          assert.ok(cut.remaining >= 0 && cut.remaining <= stage.seconds);
          if (firstPerson) assert.equal(cut.outside, false);
        }
        const pos = mapPoint(pin, progress);
        if (pin)
          assert.ok(pos[0] > 0 && pos[0] < 96 && pos[1] > 0 && pos[1] < 182);
        else assert.equal(pos, undefined);
      }
    }
    checked++;
  };
  for (const drug of drugs)
    for (const site of ["Upper arm", "Abdomen", "Thigh"]) run(drug, site);
  for (const term of library.terms)
    for (const item of term[3]) run(directoryDrug(term, item));
  assert.equal(checked, 20334 + drugs.length * 3);
});
test("Site markers and effect scenes respect injected products", () => {
  const drug = drugs.find((d) => d.name === "Semaglutide");
  const positions = ["Upper arm", "Abdomen", "Thigh"].map((site) => {
    const stages = journey(drug, undefined, site);
    const effect = stages.find((s) => s.organ === "Stomach");
    assert.equal(tissueSet(effect.organ), "gastric");
    assert.ok(
      !stages.some((s) => s.interior === "gastric" || s.interior === "passage"),
    );
    const at = bodyCue(stages[0]).pin;
    assert.equal(at.site, site);
    return mapPoint(at, 0.5)[1];
  });
  assert.ok(positions[0] < positions[1] && positions[1] < positions[2]);
  assert.ok(mapPoint("swallow", 0.75)[1] > mapPoint("swallow", 0.15)[1]);
});
test("Only one capture per cut and no retained frame after seeks, pauses or resizing", () => {
  let width = 400,
    captures = 0,
    composites = 0,
    freed = 0;
  const dispose = () => freed++;
  const gpu = {
    autoClear: true,
    getDrawingBufferSize: (size) => size.set(width, 800),
    copyFramebufferToTexture(frame) {
      captures++;
      frame.addEventListener("dispose", dispose);
    },
    render() {
      assert.equal(gpu.autoClear, false);
      composites++;
    },
  };
  const fx = createContinuity(gpu);
  fx.draw(1, 0.34);
  assert.equal(composites, 0);
  fx.draw(1.15, 0.19);
  fx.draw(1.2, 0.14);
  fx.draw(1.36, 8);
  assert.equal(captures, 1);
  assert.equal(composites, 3);
  assert.equal(gpu.autoClear, true);
  fx.draw(1.38, 7);
  fx.reset();
  fx.draw(1.4, 7);
  fx.draw(6.9, 0.1);
  fx.draw(6, 0.98);
  assert.equal(composites, 5);
  fx.draw(6.9, 0.1);
  width = 612;
  fx.draw(7.1, 4);
  assert.equal(freed, 1);
  assert.equal(composites, 6);
  fx.dispose();
});
