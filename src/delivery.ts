import drugs, {
  entry,
  inject,
  label,
  openingExample,
  type Drug,
  type Entry,
} from "./science.ts";
import { routeDefaults } from "./routeDefaults.ts";
import {
  simpleName,
  directoryDrug,
  drugKey,
  ids,
  type LibraryData,
  type Term,
} from "./atlas.ts";

export const regions = ["Abdomen", "Thigh", "Upper arm"] as const;
export type Region = (typeof regions)[number];

export const deliveryRoute = (d: Drug) =>
  d.selection?.route ?? (inject(d) ? "Injectable" : "Oral Pill");
export const routeName = (route: string) => {
  switch (route) {
    case "Injectable":
      return "Injection";
    case "Oral Pill":
      return "Oral pill";
    case "Oral Liquid":
      return "Oral liquid";
    default:
      return route;
  }
};

// Match the entire ingredient set. Never suggest a combination as a route
// for one of its ingredients, or group compounds with unknown identities.
const signature = (keys: string[]) => [...keys].sort().join("|");
const index = new WeakMap<LibraryData, Map<string, Term[]>>();
function equivalents(library: LibraryData, key: string) {
  let table = index.get(library);
  if (!table) {
    table = new Map();
    for (const term of library.terms) {
      const k = signature(term[1]);
      if (!table.has(k)) table.set(k, []);
      table.get(k)!.push(term);
    }
    index.set(library, table);
  }
  return table.get(key) ?? [];
}

export function variants(d: Drug, library?: LibraryData) {
  const key = signature(ids(d));
  const options = new Map<string, Drug[]>();
  const add = (drug: Drug) => {
    const route = deliveryRoute(drug);
    if (!options.has(route)) options.set(route, []);
    options.get(route)!.push(drug);
  };
  if (!key) {
    add(d);
    return options;
  }
  for (const guide of drugs) if (signature(ids(guide)) === key) add(guide);
  if (library) {
    const terms = equivalents(library, key);
    const rank = (t: Term) =>
      t[0].startsWith(d.name + " (")
        ? 0
        : t[0]
              .toLowerCase()
              .startsWith(library.ingredients[t[1][0]].toLowerCase() + " (")
          ? 1
          : 2;
    for (const t of [...terms].sort((a, b) => rank(a) - rank(b))) {
      for (const p of [...t[3]].sort((a, b) =>
        a[3].localeCompare(b[3], "en", { numeric: true }),
      ))
        add(directoryDrug(t, p));
    }
  }
  if (!options.get(deliveryRoute(d))?.some((x) => drugKey(x) === drugKey(d)))
    add(d);
  return options;
}

export function scenarioUnit(d: Drug) {
  if (d.category === "Investigational" || (!d.selection && !d.doses.length))
    return;
  return deliveryRoute(d) === "Oral Pill" ? "pill" : "event";
}

export function modelEntry(d: Drug, previousForm?: Entry): Entry {
  const next = d === openingExample.drug ? { ...openingExample } : entry(d);
  if (
    previousForm &&
    scenarioUnit(d) &&
    deliveryRoute(previousForm.drug) === deliveryRoute(d)
  )
    next.units = previousForm.units;
  return next;
}

export function temporaryEntry(drug: Drug, previousForm?: Entry): Entry {
  return { ...modelEntry(drug, previousForm), temporary: true, repeat: 0 };
}

// Only these two matched combinations have a dedicated two-component story.
const combinations: Record<string, [string, string]> = {
  "1440051|274783": ["Lixisenatide", "insulin glargine"],
  "1670007|475968": ["Liraglutide", "insulin degludec"],
};
export function insulinPair(d: Drug) {
  return deliveryRoute(d) === "Injectable"
    ? combinations[signature(ids(d))]
    : undefined;
}
const peptideNames: Record<string, string> = {
  "1991302": "Semaglutide",
  "2601723": "Tirzepatide",
  "475968": "Liraglutide",
  "60548": "Exenatide",
  "1551291": "Dulaglutide",
};
export function peptideName(d: Drug) {
  if (insulinPair(d)) return insulinPair(d)![0];
  if (!d.selection && d.name === "Retatrutide") return d.name;
  const key = signature(ids(d));
  if (
    deliveryRoute(d) === "Injectable" ||
    (key === "1991302" && deliveryRoute(d) === "Oral Pill")
  )
    return peptideNames[key];
}

export function selectableSite(d: Drug) {
  if (deliveryRoute(d) !== "Injectable") return false;
  return !!peptideName(d) || signature(ids(d)) === "274783";
}
export function regionOf(e: Entry) {
  return selectableSite(e.drug) ? (e.site ?? regions[0]) : undefined;
}

// Pin one example per story. Use the same product records as the full
// directory so the user can still switch forms and inspect the label.
export function peptideExamples(library?: LibraryData, glpOnly = false) {
  const examples = drugs.filter((d) =>
    glpOnly ? !!peptideName(d) : inject(d),
  );
  if (!library) return examples;
  for (const name of [
    "Dulaglutide",
    "Liraglutide",
    "Exenatide",
    "SOLIQUA",
    "XULTOPHY",
    "LANTUS",
  ]) {
    const term = library.terms.find((t) => t[0] === name + " (Injectable)");
    if (!term) continue;
    const drug = directoryDrug(term, term[3][0]);
    if (glpOnly ? peptideName(drug) : selectableSite(drug)) examples.push(drug);
  }
  return examples;
}

export const liraglutideLabel = label("35e613e3-7aae-4152-b827-99d1ee7841be");
export const soliquaLabel = label("4bba538b-cf7c-4310-ae8f-cb711ed21bcc");
export const xultophyLabel = label("21335fe4-d395-4501-ac2a-2f20d7520da9");

export const deliverySources = [
  [
    "Oral semaglutide, DailyMed",
    "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=27f15fac-7d98-4114-a2ec-92494a91da98",
  ],
  [
    "Semaglutide forms, DailyMed",
    "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=ee06186f-2aa3-4990-a760-757579d8f77b",
  ],
  [
    "Tirzepatide, DailyMed",
    "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=d2d7da5d-ad07-4228-955f-cf7e355c8cc0",
  ],
  ["Liraglutide, DailyMed", liraglutideLabel],
  [
    "Exenatide, MedlinePlus",
    "https://medlineplus.gov/druginfo/meds/a605034.html",
  ],
  [
    "Dulaglutide, MedlinePlus",
    "https://medlineplus.gov/druginfo/meds/a614047.html",
  ],
  ["Insulin glargine and lixisenatide, DailyMed", soliquaLabel],
  ["Insulin degludec and liraglutide, DailyMed", xultophyLabel],
  [
    "Insulin glargine, DailyMed",
    "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=ae27bb66-5dbe-4f01-a89e-f4fa7cb09c99",
  ],
  [
    "Retatrutide, research mechanism",
    "https://www.lilly.com/hcp/medical-information/answers/what-is-the-mechanism-of-action-of-retatrutide-301926",
  ],
  ["Receptor binding, PubMed", "https://pubmed.ncbi.nlm.nih.gov/17635131/"],
  [
    "Peptide clearance review",
    "https://link.springer.com/article/10.1007/s00228-026-04234-0",
  ],
  [
    "US dosage forms, MEPS 2024",
    "https://meps.ahrq.gov/mepsweb/data_stats/download_data_files_codebook.jsp?PUFId=H254A&varName=RXFORM",
  ],
  [
    "Retatrutide, FDA status",
    "https://www.fda.gov/drugs/drug-alerts-and-statements/fdas-concerns-unapproved-glp-1-drugs-used-weight-loss",
  ],
] as const;

// Group same-name search results with exactly the same ingredients. Keep
// explicitly queried products and every route available via the full library.
export function suggestedTerms(terms: Term[]) {
  const groups = new Map<string, Term>();
  for (const t of terms) {
    const name = simpleName(t[0]).toLowerCase();
    const ingredients = signature(t[1]);
    const id = name + "|" + ingredients;
    if (!groups.has(id) || (ingredients && routeDefaults[ingredients] === t[2]))
      groups.set(id, t);
  }
  return Array.from(groups.values());
}
export const commonRoute = (drug: Drug) => routeDefaults[signature(ids(drug))];
