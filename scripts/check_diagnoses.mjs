// Exhaustive journey generation, including combinations without an indication.
import { loadLibrary } from "../tests/fixtures.mjs";
import { journey } from "../src/journey.ts";
import { conditions } from "../src/conditions.ts";
import { diagnosisDirectory, indication } from "../src/indications.ts";
import { bodyCue } from "../src/scene/bodyJourney.ts";
const lib = loadLibrary();
for (const advanced of [false, true]) {
  const dir = diagnosisDirectory(lib, advanced);
  let count = 0,
    linked = 0;
  for (const d of dir.all)
    for (const c of conditions) {
      const stages = journey(d, lib, undefined, { diagnosis: c.id, advanced });
      const pair = indication(d, c.id);
      if (pair) linked++;
      const chapter = stages.find((s) => s.condition);
      if (
        !chapter ||
        chapter.condition !== c.name ||
        !chapter.diagram ||
        !bodyCue(chapter).targets ||
        !stages.some((s) => s.target) ||
        stages.some((s) => !s.seconds || s.caption.includes("undefined")) ||
        !!pair !== !!stages.find((s) => s.context) ||
        (!pair && !chapter.caption.includes("background only"))
      )
        throw Error(d.name + " / " + c.name);
      count++;
    }
  console.log(advanced ? "Advanced" : "Simplified", {
    scenarios: count,
    linked,
  });
}
