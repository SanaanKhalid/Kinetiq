import fs from "node:fs";
import { haloperidolForm, indication } from "../src/indications.ts";
import {
  conditions,
  labelUse,
  productReferences,
  reviewDrug,
} from "../src/conditions.ts";
import { journey, journeyTarget } from "../src/journey.ts";
import { pairKey, us, directoryDrug, tabletModel } from "../src/atlas.ts";

const path = (name) =>
  new URL("../public/data/" + name + ".json", import.meta.url);
const read = (name) => JSON.parse(fs.readFileSync(path(name)));
const { index, report } = read("evidence");
const library = read("library");
library.actions = read("actions");
library.mechanisms = read("mechanisms");
const { terms, ingredients } = library;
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
const labels = read("condition-labels");
const clinical = {
  conditions: conditions.length,
  diagnosisProducts: 0,
  warningProducts: 0,
  useSections: 0,
  interactionSections: 0,
  labelExcerpts: 0,
  interactionTextMatches: 0,
  ingredientPairRulesWithSite: [...us.values()].filter((refs) =>
    refs.some((r) => r.organ),
  ).length,
};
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
// Optional offline review file. No profile or simulation session data.
const reportPath = process.argv[2];
const review = [
  [
    "RxCUI",
    "Product",
    "Form",
    "Route",
    "Active substances",
    "Mapped targets",
    "Anatomical examples",
    "Actives still needing an example",
    "Actives without a single site",
    "Scope of each action",
    "Action captions",
    "Action sources",
    "Label flags uncertain mechanism",
    "Label rule in use",
    "Shared label excluded from automation",
    "Stages",
    "Label set",
    "Version",
    "Linked conditions (educational examples)",
    "Condition sources",
    "Written warnings by condition (not a safety assessment)",
    "Warning sources",
    "Indexed label sections and sources",
    "Ingredients without indexed pair evidence",
    "Indications excerpt source (not a verified pairing)",
    "Drug Interactions name matches (not warnings)",
    "Warning details (not individual predictions)",
  ],
];
const journeys = {
  products: 0,
  matchedLabels: 0,
  shortPharmacology: 0,
  shortPurpose: 0,
  anatomicalExample: 0,
  allActivesLocalized: 0,
  labelContexts: 0,
  labelSiteExamples: 0,
  sharedLabelsExcluded: 0,
  multiTissue: 0,
  multiTissueSolo: 0,
  unrankedMechanisms: 0,
  uncertainMechanisms: 0,
  diseaseOrigins: 0,
  responseSites: 0,
  componentExamples: 0,
  mechanismMatch: 0,
  allMechanismsMatched: 0,
  anyTarget: 0,
  completeTargetSet: 0,
  primaryOrgan: 0,
  preciseInjectionRoute: 0,
  processesShown: 0,
  stageCounts: {},
  targetLevels: {},
  activeDrugFallback: 0,
  clearanceEndings: 0,
};
for (const term of terms)
  for (const product of term[3]) {
    const { index, groups } = library.actions;
    const group = index[product[0]];
    const shared = library.actions.shared?.[group];
    const row = groups[group];
    if (shared) journeys.sharedLabelsExcluded++;
    const drug = directoryDrug(term, product);
    const linked = conditions.flatMap((c) => indication(drug, c.id) ?? []);
    const warnings = reviewDrug(drug, conditions, labels).filter(
      (r) => r.kind === "warning",
    );
    if (linked.length) clinical.diagnosisProducts++;
    if (warnings.length) clinical.warningProducts++;
    const links = labels.links[product[0]];
    const excerpt = labelUse(product[0], labels);
    const namesInLabel = labels.interactionMentions?.[product[0]];
    if (excerpt) clinical.labelExcerpts++;
    if (namesInLabel?.length) clinical.interactionTextMatches++;
    if (links?.indications_and_usage != null) clinical.useSections++;
    if (links?.drug_interactions != null) clinical.interactionSections++;
    const stages = journey(drug, library);
    const summary = journeyTarget(stages);
    const level = summary.level;
    if (stages.some((s) => s.title === "Active drug"))
      journeys.activeDrugFallback++;
    if (stages.at(-1).phase === "clearance") journeys.clearanceEndings++;
    const sites = stages.flatMap(({ target: t }) =>
      t && (t.organ || t.region || t.penile) ? [t] : [],
    );
    if (sites.length) journeys.anatomicalExample++;
    if (sites.length === term[1].length) journeys.allActivesLocalized++;
    const rule = shared ? undefined : library.actions.sites?.[product[0]];
    if (rule) {
      journeys.labelContexts++;
      if (sites.length) journeys.labelSiteExamples++;
    }
    const scopes = new Set(stages.map((s) => s.target?.scope));
    if (scopes.has("multi-tissue")) journeys.multiTissue++;
    if (summary.scope === "multi-tissue") journeys.multiTissueSolo++;
    if (scopes.has("unranked")) journeys.unrankedMechanisms++;
    if (scopes.has("uncertain")) journeys.uncertainMechanisms++;
    if (scopes.has("origin")) journeys.diseaseOrigins++;
    if (scopes.has("response")) journeys.responseSites++;
    if (reportPath) {
      const targets = stages.flatMap((s) =>
        s.target &&
        !s.target.componentSites &&
        ["Mechanism", "Example"].includes(s.target.level)
          ? [s.target]
          : [],
      );
      const names = term[1].map((id) => ingredients[id]);
      const missing = summary.partial
        ? names.filter(
            (name) =>
              !targets.some(
                (t) => t.names.toLowerCase() === name.toLowerCase(),
              ),
          )
        : targets.length
          ? []
          : names;

      review.push([
        product[0],
        product[1],
        product[2],
        term[2],
        names.join(" + "),
        targets.map((t) => t.names + " – " + t.target).join(" | "),
        sites.map((t) => t.names + " – " + t.where).join(" | "),
        missing.join(" + "),
        names
          .filter(
            (name) =>
              !sites.some((t) => t.names.toLowerCase() === name.toLowerCase()),
          )
          .join(" + "),
        targets.map((t) => t.names + " – " + (t.scope ?? t.level)).join(" | "),
        stages
          .filter((s) => s.target)
          .map((s) => s.caption)
          .join(" | "),
        stages.flatMap((s) => s.target?.source ?? []).join(" | "),
        summary.details?.uncertain ? "yes" : "",
        rule ?? "",
        shared ? "yes" : "",
        stages.length,
        row?.[0] ?? "",
        row?.[1] ?? "",
        linked.map((r) => r.condition.name).join(" | ") || "No linked chapter",
        linked.map((r) => r.source).join(" | "),
        warnings.map((r) => r.condition.name).join(" | ") || "Unknown",
        warnings.map((r) => r.source).join(" | "),
        productReferences(product[0], labels)
          .map((r) => `${r.title} v${r.version}: ${r.source}`)
          .join(" | ") || "No direct label",
        term[1]
          .filter((id) => !covered.has(id))
          .map((id) => ingredients[id])
          .join(" + "),
        excerpt ? `v${excerpt.version}: ${excerpt.source}` : "",
        namesInLabel
          ?.flatMap(([, ids]) => ids.map((id) => ingredients[id]))
          .join(" | ") ?? "",
        warnings.map((w) => `${w.condition.name}: ${w.message}`).join(" | "),
      ]);
    }
    journeys.products++;
    if (row) journeys.matchedLabels++;
    if (!shared && row?.slice(3, 6).some(Boolean)) journeys.shortPharmacology++;
    if (!shared && row?.[6]) journeys.shortPurpose++;
    if (term[1].some((i) => library.mechanisms[i])) journeys.mechanismMatch++;
    if (term[1].every((i) => library.mechanisms[i]))
      journeys.allMechanismsMatched++;
    if (
      stages.some(
        (s) => s.target?.level === "Example" || s.target?.level === "Mechanism",
      )
    )
      journeys.anyTarget++;
    if (level === "Example" || level === "Mechanism")
      journeys.completeTargetSet++;
    if (stages.some((s) => s.target?.organ || s.target?.penile))
      journeys.primaryOrgan++;
    if (
      haloperidolForm(drug) ||
      (!shared && term[2] === "Injectable" && library.actions.paths[product[0]])
    )
      journeys.preciseInjectionRoute++;
    if (
      stages.some(
        (s) =>
          (s.binding ||
            [
              "Bloodstream",
              "Liver metabolism",
              "Metabolism",
              "Urinary clearance",
            ].includes(s.title)) &&
          s.reference,
      )
    )
      journeys.processesShown++;
    journeys.stageCounts[stages.length] =
      (journeys.stageCounts[stages.length] ?? 0) + 1;
    if (summary.componentSites) journeys.componentExamples++;
    journeys.targetLevels[level] = (journeys.targetLevels[level] ?? 0) + 1;
  }
console.log(journeys);
fs.writeFileSync(
  path("coverage"),
  JSON.stringify({ ...read("coverage"), combined, journeys, clinical }) + "\n",
);
console.log(combined);
console.log(clinical);

if (reportPath) {
  if (!reportPath.endsWith(".csv")) throw Error("Expected a CSV output path");
  const quote = (v) =>
    '"' +
    String(v)
      .replace(/^[+@=\-]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  fs.writeFileSync(
    reportPath,
    "\uFEFF" +
      review.map((row) => row.map(quote).join(",")).join("\r\n") +
      "\r\n",
  );
}
