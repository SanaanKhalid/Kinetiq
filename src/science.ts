export type Profile = {
  conditions: import("./conditions.ts").Condition[];
  sex: "Male" | "Female";
  age: number;
  weight: number;
  height: number;
  race: string;
  tone: string;
};
export const defaultProfile: Profile = {
  conditions: [],
  sex: "Male",
  age: 35,
  weight: 75,
  height: 175,
  race: "Unspecified",
  tone: "#c28c65",
};
export const tones = [
  "#f0ceb0",
  "#dbab81",
  "#c28c65",
  "#a76d47",
  "#7a4a30",
  "#492b22",
];
export type Location =
  | "Brain"
  | "Pancreas"
  | "Stomach"
  | "Intestines"
  | "Heart"
  | "Liver"
  | "Kidneys"
  | "Arteries";
type Sites = Partial<Record<Location, string>>;
export type Drug = {
  selection?: import("./atlas.ts").Selection;
  name: string;
  aliases: string;
  category: string;
  source: string;
  sites: Sites;
  half: number;
  peak: number;
  doses: number[];
  interval: number;
  pdb?: string[];
  unit?: string;
};
export const liqrevLabel =
  "https://www.accessdata.fda.gov/drugsatfda_docs/label/2023/214952s000lbl.pdf";
export const label = (id: string) =>
  "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=" + id;
const paper = (id: string) => "https://pubmed.ncbi.nlm.nih.gov/" + id + "/";
const glp: Sites = {
  Brain: "Helps regulate appetite and food intake.",
  Pancreas: "Increases insulin release when glucose is elevated.",
  Stomach: "Slows the movement of food into the small intestine.",
};
const peptide = "Peptide";
const rx = "Prescription";
const otc = "Over the counter";
const drugs: Drug[] = [
  {
    name: "Semaglutide",
    aliases: "Ozempic",
    category: peptide,
    half: 168,
    peak: 48,
    doses: [0.25, 0.5, 1, 2],
    interval: 168,
    sites: glp,
    pdb: ["7KI0"],
    source: label("42bdd912-2393-44c4-b7e0-47672ca28991"),
  },
  {
    name: "Tirzepatide",
    aliases: "Mounjaro, Zepbound",
    category: peptide,
    half: 120,
    peak: 24,
    doses: [2.5, 5, 7.5, 10, 12.5, 15],
    interval: 168,
    sites: {
      ...glp,
      Pancreas:
        "Activates GIP and GLP-1 receptors, increasing glucose-dependent insulin secretion.",
    },
    pdb: ["7FIM", "7RBT"],
    source: label("7dd5ae1d-2156-44c1-a2d0-4be1bc76420e"),
  },
  {
    name: "Retatrutide",
    aliases: "LY3437943",
    category: "Investigational",
    half: 144,
    peak: 0,
    doses: [],
    interval: 168,
    sites: {
      Pancreas:
        "Researchers are studying the response to GIP and GLP-1 receptor activation.",
      Liver: "The glucagon receptor is a third target under investigation.",
    },
    pdb: ["8YW3", "8YW4", "8YW5"],
    source: paper("36354040"),
  },
  {
    name: "Acetaminophen",
    aliases: "Paracetamol, Tylenol",
    category: otc,
    half: 2.51,
    peak: 1.48,
    doses: [325, 500],
    interval: 0,
    sites: {
      Intestines: "The small intestine absorbs most of the oral dose.",
      Liver: "The liver processes most of the absorbed medication.",
      Brain:
        "Acts in the central nervous system to relieve pain and reduce fever.",
    },
    source: paper("7744384"),
  },
  {
    name: "Ibuprofen",
    aliases: "Advil, Motrin",
    category: otc,
    half: 2,
    peak: 1.5,
    doses: [200, 400],
    interval: 0,
    sites: {
      Stomach:
        "Reduced protective prostaglandins can irritate the stomach lining.",
      Kidneys:
        "Reduced prostaglandin activity can affect blood flow to the kidneys.",
    },
    source: label("701ee488-c57f-a82c-e053-2991aa0af403"),
  },
  {
    name: "Metformin",
    aliases: "Immediate release",
    category: rx,
    half: 6.2,
    peak: 2.5,
    doses: [500, 850],
    interval: 24,
    sites: {
      Liver: "Reduces the amount of glucose the liver makes.",
      Intestines: "Reduces intestinal absorption of glucose.",
      Kidneys: "Excreted largely unchanged in urine.",
    },
    source: label("583dac53-65e7-4710-912a-ecd89d07ad03"),
  },
  {
    name: "Glipizide",
    aliases: "Immediate release",
    category: rx,
    half: 3,
    peak: 2,
    doses: [5, 10],
    interval: 24,
    sites: {
      Pancreas: "Stimulates insulin release from pancreatic beta cells.",
      Liver: "Metabolizes most of the drug.",
    },
    source: label("a59e2aaf-692c-4696-817b-3fed7a9dc52c"),
  },
  {
    name: "Adderall XR",
    aliases: "Mixed amphetamine salts",
    category: rx,
    half: 10,
    peak: 7,
    doses: [5, 10, 15, 20],
    interval: 24,
    sites: {
      Brain:
        "Affects dopamine and norepinephrine signaling. The reference timing describes the d-amphetamine component.",
      Heart: "Heart rate and blood pressure can increase.",
      Kidneys: "Urinary pH influences elimination.",
    },
    source: label("aff45863-ffe1-4d4f-8acf-c7081512a6c0"),
  },
  {
    name: "Sertraline",
    aliases: "Zoloft",
    category: rx,
    half: 26,
    peak: 6,
    doses: [25, 50, 100],
    interval: 24,
    sites: {
      Brain: "Inhibits serotonin reuptake at nerve terminals.",
      Liver: "Undergoes extensive first-pass metabolism.",
    },
    source: label("575da603-b038-421f-9894-6796d9ac33cc"),
  },
  {
    name: "Atorvastatin",
    aliases: "Lipitor",
    category: rx,
    half: 14,
    peak: 1.5,
    doses: [10, 20, 40],
    interval: 24,
    sites: {
      Liver:
        "Reduces cholesterol synthesis and increases LDL receptor activity.",
    },
    source: label("5b9a5a36-7814-4d19-b146-01e819676ae2"),
  },
  {
    name: "Amlodipine",
    aliases: "Norvasc",
    category: rx,
    half: 40,
    peak: 9,
    doses: [2.5, 5, 10],
    interval: 24,
    sites: {
      Arteries: "Relaxes vascular smooth muscle.",
      Heart: "Lower vascular resistance can reduce cardiac workload.",
    },
    source: label("9c0f83f4-06ad-4bb1-a8e3-dcac43b840cf"),
  },
  {
    name: "Cetirizine",
    aliases: "Zyrtec",
    category: otc,
    half: 8.3,
    peak: 1,
    doses: [5, 10],
    interval: 24,
    sites: {
      Kidneys: "Much of the drug is eliminated in urine.",
      Brain: "This antihistamine may cause drowsiness.",
    },
    source: label("efabbad5-a162-45c8-a896-5af58e5d2d39"),
  },
  {
    name: "Omeprazole",
    aliases: "Delayed release, Prilosec",
    category: otc,
    half: 0.75,
    peak: 1,
    doses: [20],
    interval: 24,
    sites: {
      Stomach:
        "Blocks acid pumps in the stomach lining. Acid suppression can outlast plasma exposure.",
      Liver: "Metabolized by liver enzymes.",
    },
    source: label("dcaadc8c-32d1-476f-b821-973c012b7fa7"),
  },
  {
    name: "Fluconazole",
    aliases: "Diflucan",
    category: rx,
    half: 30,
    peak: 1.5,
    doses: [50, 100, 150],
    interval: 0,
    sites: {
      Kidneys: "The kidneys clear much of the drug unchanged.",
      Liver: "Inhibits several enzymes involved in drug metabolism.",
    },
    source: label("f694c617-3383-416c-91b6-b94fda371204"),
  },
  {
    name: "Levothyroxine",
    aliases: "Synthetic T4",
    category: rx,
    half: 168,
    peak: 3,
    doses: [25, 50, 75, 100],
    unit: "mcg",
    interval: 24,
    sites: {
      Intestines: "Absorption occurs mainly in the small intestine.",
      Liver: "Contributes to conversion of T4 to T3.",
    },
    source: label("510349d0-6397-7e2b-e063-6394a90a8a68"),
  },
  {
    name: "Calcium carbonate",
    aliases: "Calcium supplement",
    category: "Supplement",
    half: 0,
    peak: 0,
    doses: [],
    interval: 0,
    sites: {
      Intestines:
        "Calcium can bind some medicines in the digestive tract and reduce absorption.",
    },
    source: "https://ods.od.nih.gov/factsheets/Calcium-HealthProfessional/",
  },
  {
    name: "Ferrous sulfate",
    aliases: "Iron supplement",
    category: "Supplement",
    half: 0,
    peak: 0,
    doses: [],
    interval: 0,
    sites: {
      Intestines:
        "Iron is absorbed in the small intestine and can interfere with levothyroxine absorption.",
    },
    source: "https://ods.od.nih.gov/factsheets/Iron-HealthProfessional/",
  },
  {
    name: "Insulin",
    aliases: "Class overview",
    category: peptide,
    half: 0,
    peak: 0,
    doses: [],
    interval: 0,
    sites: {
      Liver:
        "Reduces glucose output. Absorption varies widely across insulin formulations.",
    },
    source:
      "https://www.niddk.nih.gov/health-information/diabetes/overview/insulin-medicines-treatments",
  },
  {
    name: "Lisinopril",
    aliases: "Zestril, Prinivil",
    category: rx,
    half: 12,
    peak: 7,
    doses: [5, 10, 20],
    interval: 24,
    sites: {
      Arteries:
        "ACE inhibition reduces angiotensin II formation and lowers vascular resistance.",
      Kidneys:
        "Lisinopril is eliminated unchanged in urine. This model uses the effective half-life.",
    },
    source: label("f5db9549-e179-3db6-e053-2995a90a1544"),
  },
  {
    name: "Sildenafil",
    aliases: "Viagra",
    category: rx,
    half: 4,
    peak: 1,
    doses: [25, 50, 100],
    interval: 0,
    sites: {
      Arteries:
        "PDE5 inhibition promotes smooth muscle relaxation and can lower blood pressure.",
      Liver:
        "The liver produces an active metabolite. Reference timing describes the parent drug under fasting conditions.",
    },
    source: label("dc998a9c-0770-111b-e053-2a95a90a88a4"),
  },
  {
    name: "Losartan",
    aliases: "Cozaar",
    category: rx,
    half: 2,
    peak: 1,
    doses: [25, 50, 100],
    interval: 24,
    sites: {
      Liver:
        "First-pass metabolism forms an active metabolite. Reference timing describes losartan itself.",
      Arteries:
        "Blocking angiotensin II receptors reduces blood vessel constriction.",
    },
    source: label("9949448f-c3b9-44ee-94ed-c1aca8c90f39"),
  },
  {
    name: "Apixaban",
    aliases: "Eliquis",
    category: rx,
    half: 12,
    peak: 3.5,
    doses: [2.5, 5],
    interval: 0,
    sites: {
      Intestines:
        "Oral absorption produces a peak around three to four hours in adults.",
      Kidneys:
        "Renal excretion accounts for part of elimination. The time course of anticoagulant activity can differ.",
    },
    source: label("7be1f4c1-bb2f-4ded-ae9a-515d2a22f93e"),
  },
  {
    name: "Escitalopram",
    aliases: "Lexapro",
    category: rx,
    half: 29.5,
    peak: 5,
    doses: [5, 10, 20],
    interval: 24,
    sites: {
      Brain: "Inhibits serotonin reuptake.",
      Liver:
        "Hepatic metabolism contributes to clearance. The model uses the midpoint of a reported half-life range.",
    },
    source: label("9c68f89b-1d34-4735-9631-817f012935d7"),
  },
  {
    name: "Donepezil",
    aliases: "Aricept",
    category: rx,
    half: 70,
    peak: 3,
    doses: [10],
    interval: 24,
    sites: {
      Brain: "Inhibits acetylcholinesterase, reducing acetylcholine breakdown.",
      Liver:
        "Metabolism involves CYP2D6 and CYP3A4. The example uses timing for the 10 mg tablet.",
    },
    source: label("ee54a472-6783-41df-b8bb-9c3e4c996907"),
  },
];
export default drugs;
export const inject = (drug: Drug) =>
  drug.selection?.route === "Injectable" ||
  [peptide, "Investigational"].includes(drug.category);
export type Entry = {
  temporary?: boolean;
  diagnosis?: string;
  units?: number;
  drug: Drug;
  dose: number;
  repeat: number;
  start: number;
  site?: import("./delivery.ts").Region;
};
export function entry(drug: Drug): Entry {
  return { drug, dose: drug.doses[0] ?? 1, repeat: drug.interval, start: 0 };
}
export type Pair = {
  first: Drug;
  second: Drug;
  note?: string;
  source?: string;
};
const links: [string, string, string, string?][] = [
  [
    "Semaglutide",
    "Tirzepatide",
    "Zepbound labeling advises against coadministration with a GLP-1 receptor agonist.",
    label("487cd7e7-434c-4925-99fa-aa80b1cc776b"),
  ],
  [
    "Tirzepatide",
    "Acetaminophen",
    "After a first 5 mg tirzepatide dose in a study, acetaminophen peaked about an hour later and its maximum concentration fell by 50%. At week four this difference was no longer meaningful. Overall exposure was similar.",
  ],
  [
    "Levothyroxine",
    "Calcium carbonate",
    "Calcium can bind levothyroxine in the gut and reduce its absorption.",
    paper("21595516"),
  ],
  [
    "Levothyroxine",
    "Ferrous sulfate",
    "Iron can form a complex with levothyroxine, reducing absorption.",
  ],
  [
    "Levothyroxine",
    "Omeprazole",
    "Reduced stomach acidity may reduce levothyroxine absorption.",
  ],
  [
    "Adderall XR",
    "Omeprazole",
    "A crossover study found an earlier median peak for mixed amphetamine salts XR with omeprazole. Total exposure was similar.",
    paper("19820270"),
  ],
  [
    "Adderall XR",
    "Sertraline",
    "Combining amphetamines with an SSRI increases the risk of serotonin syndrome.",
  ],
  [
    "Sertraline",
    "Ibuprofen",
    "Taking an SSRI with an NSAID may increase bleeding risk.",
  ],
  [
    "Fluconazole",
    "Atorvastatin",
    "Enzyme inhibition may raise the risk of muscle injury.",
  ],
  [
    "Fluconazole",
    "Glipizide",
    "Increased glipizide exposure may cause low blood glucose.",
  ],
  [
    "Fluconazole",
    "Ibuprofen",
    "Fluconazole can increase exposure to the active form of ibuprofen.",
  ],
  [
    "Fluconazole",
    "Amlodipine",
    "Inhibition of CYP3A4 may increase amlodipine exposure.",
  ],
  [
    "Metformin",
    "Insulin",
    "Use together may increase the risk of low blood glucose.",
  ],
  [
    "Metformin",
    "Glipizide",
    "Use together may increase the risk of low blood glucose.",
  ],
  [
    "Glipizide",
    "Insulin",
    "Combining glucose-lowering medicines can increase the risk of low blood glucose.",
  ],
];
for (const a of ["Semaglutide", "Tirzepatide"]) {
  for (const b of ["Insulin", "Glipizide"])
    links.push([
      a,
      b,
      "The combined glucose-lowering effects can increase the risk of hypoglycemia, including severe episodes.",
    ]);
}
export function pairs(items: Entry[]): Pair[] {
  return items.flatMap(({ drug: first }, i) =>
    items.slice(i + 1).map(({ drug: second }) => {
      const hit = links.find(
        ([a, b]) =>
          (a === first.name && b === second.name) ||
          (b === first.name && a === second.name),
      );
      if (first.selection || second.selection || !hit) return { first, second };
      return {
        first,
        second,
        note: hit[2],
        source:
          hit[3] ?? (hit[0] === first.name ? first.source : second.source),
      };
    }),
  );
}

// Illustrative one-compartment response. Solve for absorption from the selected
// peak time and sum prior doses analytically so a year is as cheap as a day.
export function modelRates({ peak, half }: Drug) {
  if (!half) return null;
  const k = Math.LN2 / half;
  let low = k + 1e-9,
    high = 100;
  for (let j = 0; j < 60; j++) {
    const mid = (low + high) / 2;
    if (Math.log(mid / k) / (mid - k) > peak) low = mid;
    else high = mid;
  }
  return { elimination: k, absorption: peak ? high : 0 };
}
export function makeCurve({ drug, dose, repeat, start }: Entry) {
  const { peak, doses } = drug;
  const rates = modelRates(drug);
  if (!rates) return () => 0;
  const { elimination: k, absorption: ka } = rates;
  const factor = peak ? Math.exp(-k * peak) - Math.exp(-ka * peak) : 1;
  const reference = drug.name === "Semaglutide" ? 1 : (doses[0] ?? 1);
  return (hour: number) => {
    const elapsed = hour - start;
    if (elapsed < 0) return 0;
    const count = repeat ? Math.floor(elapsed / repeat) + 1 : 1;
    const since = elapsed - (count - 1) * repeat;
    function sum(rate: number) {
      const current = Math.exp(-rate * since);
      if (!repeat) return current;
      return (
        (current * Math.expm1(-rate * repeat * count)) /
        Math.expm1(-rate * repeat)
      );
    }
    return Math.max(
      0,
      ((sum(k) - (peak ? sum(ka) : 0)) * dose) / (reference * factor),
    );
  };
}
export const spans = [24, 168, 672, 24 * 180, 24 * 365];
export const spanLabels = [
  "24 hours",
  "1 week",
  "4 weeks",
  "6 months",
  "1 year",
];
export const time = (h: number) =>
  h < 24
    ? Number(h.toFixed(1)) + "h"
    : Math.floor(h / 24) + "d " + Math.floor(h % 24) + "h";
export const initial: Entry = { ...entry(drugs[0]), dose: 1 };

export const openingExample: Entry = {
  ...entry(drugs.find((d) => d.name === "Acetaminophen")!),
  dose: 500,
};

// Sample at dosing boundaries and nominal single-dose peaks.
// Only built-in example data is exported. No profile or free text is used.
export function curveCSV(item: Entry, span: number) {
  const { drug, repeat, start, dose } = item;
  if (!drug.peak || drug.selection || (item.units ?? 1) !== 1) return null;
  const response = makeCurve(item);
  const hours = new Set<number>();
  const step = span <= 24 ? 1 / 60 : span <= 672 ? 0.25 : 1;
  for (let i = 0; i * step <= span; i++) hours.add(i * step);
  for (let t = start; t <= span; t += repeat || span + 1) {
    hours.add(t);
    if (t + drug.peak <= span) hours.add(t + drug.peak);
  }
  const header =
    "example,example_amount,unit,start_h,repeat_h,time_h,modeled_relative_level";
  const rows = Array.from(hours)
    .sort((a, b) => a - b)
    .map((h) =>
      [
        drug.name,
        dose,
        drug.unit ?? "mg",
        start,
        repeat,
        +h.toFixed(6),
        response(h).toPrecision(9),
      ].join(","),
    );
  return [header, ...rows].join("\r\n");
}
