import fs from "node:fs";
import { pairKey, us, directoryDrug, tabletModel } from "../src/atlas.ts";

const path = (name) =>
  new URL("../public/data/" + name + ".json", import.meta.url);
const read = (name) => JSON.parse(fs.readFileSync(path(name)));
const { index, report } = read("evidence");
const { terms, ingredients } = read("library");
const names = new Map(
  Object.entries(ingredients).map(([k, v]) => [v.toLowerCase(), k]),
);
const all = new Set(Object.keys(index));
for (const key of us.keys()) {
  const [x, y] = key.split(":").map((n) => names.get(n));
  if (!x || !y || x === y) throw Error("Invalid ingredient pair " + key);
  all.add(pairKey(x, y));
}
const covered = new Set([...all].flatMap((key) => key.split(":")));
const combined = {
  pairs: all.size,
  ingredients: covered.size,
  entries: terms.filter((t) => t[1].some((id) => covered.has(id))).length,
  additionalPairs: all.size - report.pairs,
  curves: terms.reduce(
    (n, t) => n + t[3].filter((p) => tabletModel(directoryDrug(t, p))).length,
    0,
  ),
};
fs.writeFileSync(
  path("coverage"),
  JSON.stringify({ ...read("coverage"), combined }) + "\n",
);
console.log(combined);
