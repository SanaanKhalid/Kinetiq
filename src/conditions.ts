import { viagra, viagraLabel } from "./targets.ts";
import catalog from "./conditionCatalog.json" with { type: "json" };
import { ids, lookup, swallowed, type LibraryData } from "./atlas.ts";
import { inject, label, type Drug, type Entry } from "./science.ts";
import type { AtlasPart } from "./scene/anatomy.ts";

export const statusOptions = ["Current", "Past", "Uncertain"] as const;
export const severityOptions = [
  "Mild",
  "Moderate",
  "Severe",
  "Unknown",
] as const;
export type Condition = {
  id: string;
  name: string;
  organ?: AtlasPart;
  status?: (typeof statusOptions)[number];
  severity?: (typeof severityOptions)[number];
  notes?: string;
};
export const conditions = catalog as (Condition & {
  terms: string[];
  aliases?: string[];
})[];
export function reviewConditions(profile: Condition[], list: Entry[]) {
  const selected = new Map(profile.map((c) => [c.id, c]));
  for (const { diagnosis, temporary } of list) {
    if (!diagnosis || temporary || selected.has(diagnosis)) continue;
    const condition = conditions.find((c) => c.id === diagnosis);
    if (condition) selected.set(diagnosis, condition);
  }
  return Array.from(selected.values());
}
export type ConditionData = {
  date: string;
  supplement?: string;
  extraConditions?: string[];
  warnings?: Record<string, Record<string, number>>;
  precautions?: Record<string, Record<string, [string, number, string]>>;
  interactionMentions?: Record<string, [number, string[]][]>;
  uses?: Record<string, [number, number]>;
  sentences?: string[];
  links?: Record<string, Record<string, number>>;
  sources: [string, string][];
  sections: string[];
  index: Record<string, number>;
  groups: [string, number, number, string][][];
};
export function labelUse(code: string, data: ConditionData) {
  const row = data.uses?.[code];
  if (!row) return;
  const [set, version] = data.sources[row[0]];
  const text = data.sentences?.[row[1]];
  if (text) return { text, version, source: label(set) };
}

export function interactionReferences(
  from: Drug,
  other: Drug,
  data: ConditionData,
  library: LibraryData,
) {
  if (!from.selection) return [];
  const matches = data.interactionMentions?.[from.selection.product[0]] ?? [];
  const names = new Map<string, number>();
  for (const [index, mentioned] of matches) {
    for (const id of ids(other)) {
      if (mentioned.includes(id) && !names.has(id)) names.set(id, index);
    }
  }
  return Array.from(names, ([id, index]) => {
    const [set, version] = data.sources[index];
    return { name: library.ingredients[id], source: label(set), version };
  });
}
const sectionNames: Record<string, string> = {
  indications_and_usage: "Uses",
  safety: "Safety sections",
  drug_interactions: "Drug interactions",
  ask_doctor_or_pharmacist: "Ask a doctor or pharmacist",
  label: "Product label (sections not indexed)",
};
export function productReferences(code: string, data: ConditionData) {
  const links = data.links?.[code];
  return Object.entries(sectionNames).flatMap(([field, title]) => {
    const index = links?.[field];
    if (index === undefined || !data.sources[index]) return [];
    const [set, version] = data.sources[index];
    return [{ title, version, source: label(set) }];
  });
}
export type Finding = {
  condition: Condition;
  mechanism?: "filtration" | "excretion" | "hepaticClearance";
  evidence?: string;
  riskOrgan?: AtlasPart;
  kind: "warning" | "reference" | "unknown" | "pending";
  headline: string;
  message: string;
  source?: string;
  citation?: string;
  productLabel?: { source: string; citation: string };
};
const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
// Common US chronic conditions first. Other entries have no comparable rank.
const common = [
  "pressure",
  "obesity",
  "cholesterol",
  "arthritis",
  "depression",
  "type2",
  "asthma",
  "heart",
  "copd",
  "kidney",
  "stroke",
];
const order = (id: string) =>
  common.includes(id) ? common.indexOf(id) : common.length;
export function searchConditions(query: string, advanced = false) {
  const q = normalize(query);
  const matches = conditions.filter((c) =>
    [c.name, c.organ ?? "", ...c.terms, ...(c.aliases ?? [])].some((value) =>
      normalize(value).includes(q),
    ),
  );
  return matches.sort(
    (a, b) =>
      (!advanced && order(a.id) - order(b.id)) ||
      a.name.localeCompare(b.name, "en"),
  );
}

const tylenol = "201b860d-dc3c-4380-affa-e757bf2103cf";
const advil = "4a64522f-b7d8-47f7-bf07-c9e8f1086425";
export const ibuprofenLabel = "00872852-680a-41b3-901b-b991b12a176d";
const peptideLabels: Record<string, [string, string]> = {
  "1551291": ["Trulicity", "463050bd-2b1c-40f5-b3c3-0a04bb433309"],
  "1991302": ["Ozempic", "42bdd912-2393-44c4-b7e0-47672ca28991"],
  "2601723": ["Mounjaro", "d2d7da5d-ad07-4228-955f-cf7e355c8cc0"],
};

// These summaries use a named reference label. No severity
// or clinical direction is ever generated from the text search below.
function summary(drug: Drug, condition: Condition): Finding | undefined {
  const key = ["afib", "longQT"].includes(condition.id)
    ? "rhythm"
    : condition.id;
  const liver = ["liver", "cirrhosis", "fattyLiver", "hepatitis"].includes(key);
  const kidney = key === "kidney" || key === "dialysis";
  const note = (product: string, id: string, message: string): Finding => ({
    condition,
    kind: "warning",
    riskOrgan:
      key === "failure" && ["Lisinopril", "Losartan"].includes(product)
        ? "Kidneys"
        : condition.organ,
    headline: "Label warning",
    message,
    source: label(id),
    citation: product + " reference label",
  });
  if (!drug.selection && drug.name === "Adderall XR") {
    if (["heart", "coronary", "rhythm", "failure"].includes(key))
      return note(
        drug.name,
        "aff45863-ffe1-4d4f-8acf-c7081512a6c0",
        "The label advises avoiding Adderall XR with coronary artery disease, serious rhythm disorders or other serious heart disease. The model cannot assess severity.",
      );
    if (key === "pressure")
      return note(
        drug.name,
        "aff45863-ffe1-4d4f-8acf-c7081512a6c0",
        "Adderall XR can raise blood pressure and heart rate. Its label calls for monitoring both.",
      );
  }
  if (viagra(drug)) {
    if (key === "liver" || key === "cirrhosis")
      return note(
        "Viagra",
        viagraLabel,
        "In studies of mild to moderate liver impairment, the body cleared sildenafil more slowly, increasing exposure. A diagnosis alone cannot predict how long it stays in the body.",
      );
    if (key === "lowPressure")
      return note(
        "Viagra",
        viagraLabel,
        "Sildenafil can lower blood pressure. The label calls for caution with resting hypotension. The model cannot measure blood pressure.",
      );
    if (key === "failure" || key === "coronary" || key === "rhythm")
      return note(
        "Viagra",
        viagraLabel,
        "The label calls for caution with heart failure, unstable angina or a recent life-threatening arrhythmia. A diagnosis alone cannot establish whether these cautions apply.",
      );
    if (kidney)
      return note(
        "Viagra",
        viagraLabel,
        "Severe kidney impairment can slow sildenafil clearance and increase exposure. A profile entry cannot establish kidney function.",
      );
  }
  const ingredients = ids(drug);
  if (ingredients.length !== 1) return;
  const [ingredient] = ingredients;
  const reference = inject(drug)
    ? peptideLabels[ingredient]
    : ingredient === "1991302" && drug.selection?.route === "Oral Pill"
      ? ["Semaglutide tablets", "27f15fac-7d98-4114-a2ec-92494a91da98"]
      : undefined;
  if (reference) {
    const [name, id] = reference;
    const warn = (message: string) => note(name, id, message);
    if (key === "mtc")
      return warn(
        "The label lists a personal or family history of medullary thyroid carcinoma as a contraindication. This warning is specific to that type of thyroid cancer.",
      );
    if (key === "gastroparesis")
      return warn(
        "This medicine slows stomach emptying. Its label advises against use in severe gastroparesis. Severity matters.",
      );
    if (key === "pancreatitis")
      return warn(
        "Acute pancreatitis has been reported with this medicine. A history of pancreatitis is worth discussing with the prescriber. This model cannot estimate recurrence.",
      );
    if (key === "retinopathy")
      return warn(
        "The label calls for monitoring people with a history of diabetic retinopathy for changes in their eye disease.",
      );
    if (key === "gallbladder")
      return warn(
        "The label reports gallbladder problems including gallstones. It does not predict how an existing gallbladder condition will change.",
      );
    if (kidney)
      return warn(
        "Vomiting or diarrhea can cause dehydration. The label links loss of fluid to acute kidney injury and calls for kidney monitoring when this happens.",
      );
    return;
  }
  if (ingredient === "5640" && kidney && swallowed(drug))
    return {
      ...note(
        "Ibuprofen tablets",
        ibuprofenLabel,
        "Ibuprofen can reduce blood flow to the kidneys. With impaired kidney function, this can worsen filtration and lead to acute kidney injury. This example uses the oral tablet reference label.",
      ),
      mechanism: "filtration",
    };
  if (inject(drug) || (drug.selection && drug.selection.route !== "Oral Pill"))
    return;
  if (ingredient === "161" && liver)
    return note(
      "Tylenol Extra Strength",
      tylenol,
      "The label advises asking a doctor before using acetaminophen with liver disease. Taking too much or combining acetaminophen products can cause serious liver damage.",
    );
  if (ingredient === "5640") {
    if (["ulcer", "giBleed", "bleeding"].includes(key))
      return note(
        "Advil",
        advil,
        "Ibuprofen can cause serious stomach bleeding. A history of stomach ulcers or bleeding problems increases that risk.",
      );
    if (
      [
        "heart",
        "failure",
        "coronary",
        "pressure",
        "asthma",
        "reflux",
        "cirrhosis",
      ].includes(key)
    )
      return note(
        "Advil",
        advil,
        "The ibuprofen label advises asking a doctor before use with " +
          (["heart", "coronary", "failure"].includes(key)
            ? "heart disease"
            : key === "reflux"
              ? "a history of stomach problems such as heartburn"
              : condition.name.toLowerCase()) +
          ".",
      );
  }
  if (ingredient === "6809" && (kidney || liver))
    return note(
      "Metformin",
      "8c1848f9-c113-4552-b6ef-715e72630ad9",
      kidney
        ? "Reduced kidney function can let metformin build up, increasing the risk of lactic acidosis. The label contraindicates use in severe renal impairment. This profile does not measure kidney function."
        : "Impaired liver function raises the risk of lactic acidosis with metformin. The label advises avoiding use in hepatic impairment. A condition name alone does not establish impairment.",
    );
  if (ingredient === "83367" && liver)
    return note(
      "Atorvastatin",
      "7fc58ce3-f069-409b-b36f-bb23ce21fb6f",
      "A history of liver disease may increase the chance of liver injury. The label lists acute liver failure and decompensated cirrhosis as contraindications. This profile cannot establish either.",
    );
  if (ingredient === "29046" && (kidney || key === "failure"))
    return note(
      "Lisinopril",
      "4aa518e1-d989-1fde-e054-00144ff88e88",
      "In chronic kidney disease or severe heart failure, kidney function can be vulnerable to changes with lisinopril. Its label calls for monitoring kidney function.",
    );
  if (ingredient === "52175" && (kidney || key === "failure"))
    return note(
      "Losartan",
      "9949448f-c3b9-44ee-94ed-c1aca8c90f39",
      "With chronic kidney disease or severe heart failure, losartan may increase the risk of acute kidney failure. Its label calls for periodic checks of kidney function.",
    );
  if (ingredient === "4450" && liver)
    return note(
      "Fluconazole",
      "f694c617-3383-416c-91b6-b94fda371204",
      "Serious liver injury has occurred rarely with fluconazole. The label calls for caution when liver function is impaired. A diagnosis alone cannot measure liver function.",
    );
  if (
    ingredient === "10582" &&
    ["heart", "rhythm", "coronary", "failure"].includes(key)
  )
    return note(
      "Levothyroxine",
      "510349d0-6397-7e2b-e063-6394a90a8a68",
      "Too much levothyroxine can trigger chest pain or abnormal heart rhythms, particularly in people with cardiovascular disease.",
    );
  if (ingredient === "1364430" && ["bleeding", "giBleed"].includes(key))
    return note(
      "Apixaban",
      "7be1f4c1-bb2f-4ded-ae9a-515d2a22f93e",
      "Apixaban increases bleeding risk. Active pathological bleeding is a contraindication. A past event alone cannot establish active bleeding. Stopping treatment early also carries a clotting risk.",
    );
  if (ingredient === "135447") {
    const id = "ee54a472-6783-41df-b8bb-9c3e4c996907";
    if (key === "asthma" || key === "copd")
      return note(
        "Donepezil",
        id,
        "The donepezil label calls for caution in people with a history of asthma or obstructive lung disease.",
      );
    if (key === "ulcer" || key === "giBleed")
      return note(
        "Donepezil",
        id,
        "The label calls for monitoring for bleeding in the digestive tract, especially for people at higher risk of ulcers.",
      );
  }
  if (ingredient === "36437" || ingredient === "321988") {
    const warn = (message: string) =>
      ingredient === "36437"
        ? note("Sertraline", "575da603-b038-421f-9894-6796d9ac33cc", message)
        : note("Escitalopram", "9c68f89b-1d34-4735-9631-817f012935d7", message);
    if (key === "seizures")
      return warn(
        "The label calls for caution in people with a seizure history. The simulation cannot estimate the risk of a seizure.",
      );
    if (key === "bipolar")
      return warn(
        "In bipolar disorder, treatment with this antidepressant can trigger a manic or mixed episode. The label calls for screening for bipolar disorder.",
      );
  }
}

function guideKey(drug: Drug) {
  if (drug.name === "Acetaminophen") return tylenol;
  if (drug.name === "Ibuprofen") return advil;
  return drug.source.split("setid=")[1];
}
const restrictions: Record<string, string> = {
  asthma:
    "acute or severe bronchial asthma in an unmonitored setting or without resuscitation equipment",
  obstruction: "known or suspected gastrointestinal obstruction",
  seizures: "a seizure disorder",
  failure: "decompensated heart failure",
  pressure: "uncontrolled high blood pressure",
  liver: "severe hepatic impairment",
  kidney: "severe renal impairment",
};
const precautions: Record<string, string> = {
  excretion:
    "The label describes substantial removal through the kidneys and a greater potential for adverse reactions with impaired kidney function. This can concern one component or a specific population, such as older adults.",
  renalRisk:
    "The label advises avoiding use in advanced renal disease unless expected benefits outweigh the risk of worsening kidney function.",
  heartFailure:
    "The label advises avoiding use in severe heart failure unless expected benefits outweigh the risk of worsening heart failure.",
  seizureHistory:
    "The label calls for caution in people with a history of seizures. This is not an estimate of seizure risk.",
  hepaticClearance:
    "The label describes slower clearance or possible accumulation of a component with impaired liver function. The degree of impairment matters.",
};

export function reviewCondition(
  drug: Drug,
  condition: Condition,
  data: ConditionData | null | undefined,
): Finding {
  const custom = condition.id.startsWith("custom:");
  if (custom)
    return {
      condition,
      kind: "unknown",
      headline: "Profile note only",
      message:
        "Custom entries have no automated label check. Ask a pharmacist to review this condition with the exact product.",
    };
  const known = summary(drug, condition);
  const key = drug.selection?.product[0] ?? guideKey(drug);
  const id = condition.id === "dialysis" ? "kidney" : condition.id;
  const restriction = restrictions[id];
  const warning = key && data?.warnings?.[key]?.[id];
  if (!known && restriction && data && typeof warning === "number") {
    const [set, version] = data.sources[warning];
    return {
      condition,
      kind: "warning",
      headline: "Label contraindication to review",
      message: `This product’s label lists ${restriction} as a contraindication. The selected condition alone cannot establish whether that restriction applies. Check the full label with a doctor or pharmacist.`,
      source: label(set),
      citation: `Contraindications · product label v${version}`,
      riskOrgan: condition.organ,
    };
  }
  const caution = key && data?.precautions?.[key]?.[id];
  if (!known && data && caution && precautions[caution[0]]) {
    const [rule, index, section] = caution;
    const [set, version] = data.sources[index];
    return {
      condition,
      kind: "warning",
      headline: "Product precaution to review",
      message:
        precautions[rule] +
        " A diagnosis alone cannot determine how this applies. The simulated timing is unchanged.",
      citation: `${section} · product label v${version}`,
      source: label(set),
      riskOrgan: condition.organ,
      mechanism:
        rule === "excretion" || rule === "hepaticClearance" ? rule : undefined,
    };
  }
  if (data === undefined && key && !known)
    return {
      condition,
      kind: "pending",
      headline: "Checking labels…",
      message: "Waiting for the local label index.",
    };
  const missingSupplement =
    drug.selection &&
    key &&
    data?.extraConditions?.includes(condition.id) &&
    data.links?.[key]?.safety === undefined;
  const group =
    key && data && !missingSupplement
      ? data.groups[data.index[key]]
      : undefined;
  const hit = group?.find((row) => row[0] === condition.id);
  if (data && hit) {
    const [, section, source, term] = hit;
    const [setId, version] = data.sources[source];
    if (known) {
      known.evidence = data.sections[section] + ", “" + term + "” v" + version;
      if (drug.selection && known.source !== label(setId))
        known.productLabel = {
          source: label(setId),
          citation: "Product label v" + version,
        };
      return known;
    }
    return {
      condition,
      kind: "reference",
      headline: "Label reference",
      message:
        "The “" +
        data.sections[section] +
        "” section mentions “" +
        term +
        "”. Check the full context. A mention alone does not establish a risk or a contraindication.",
      citation: (drug.selection ? "Product" : "Example") + " label v" + version,
      source: label(setId),
    };
  }
  if (known) return known;
  const investigational = drug.category === "Investigational";
  return {
    condition,
    kind: "unknown",
    headline:
      data === null
        ? "Label index unavailable"
        : group
          ? "No indexed mention"
          : "No safety index match",
    message: investigational
      ? "This investigational example has no supported product label check."
      : group
        ? "The sections searched had no matching term. This does not rule out a risk."
        : "The safety index has no matching label sections for this product. A journey may still use a separate reference for its mechanism or formulation.",
    source: investigational
      ? drug.source
      : lookup(drug.selection?.product[1] ?? drug.name),
    citation: investigational ? "Research source" : "Search DailyMed",
  };
}
export function reviewDrug(
  drug: Drug,
  selected: Condition[],
  data: ConditionData | null | undefined,
) {
  const order = { warning: 0, reference: 1, pending: 2, unknown: 3 };
  return selected
    .map((c) => reviewCondition(drug, c, data))
    .sort((a, b) => order[a.kind] - order[b.kind]);
}
