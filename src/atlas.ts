import prescriptionOrder from "./prescriptionOrder.json" with { type: "json" };
import type { AtlasPart } from "./scene/anatomy.ts";
import drugs, {
  type Drug,
  type Entry,
  pairs,
  label,
  inject,
} from "./science.ts";

export type Product = [
  code: string,
  name: string,
  form: string,
  strength: string,
  labels: number,
];
export type Term = [
  display: string,
  ids: string[],
  route: string,
  products: Product[],
];
export type ClassRow = [
  id: string,
  version: string,
  name: string,
  category: string[],
  mechanism: string[],
  physiology: string[],
];
export type LibraryData = {
  halfLives?: Record<string, [value: string, setId: string, version: string]>;
  mechanisms?: import("./targetSites.ts").Mechanisms;
  actions?: import("./targets.ts").ActionData;
  classes: {
    rows: ClassRow[];
    byProduct: Record<string, [row: number, labelPosition: number][]>;
  };
  ingredients: Record<string, string>;
  terms: Term[];
};
export type EvidenceRow = [
  id: string,
  kind: number,
  relevance: number,
  group: boolean,
  condition: string,
  consequence: string,
  pmids: string[],
  topics: string[],
];
export type Evidence = {
  report: {
    date: string;
    pairs: number;
    matchedRules: number;
    studyOrCasePairs: number;
    onlyIndirectPairs: number;
    singleSubstanceUnconditionalStudyOrCasePairs: number;
  };
  index: Record<string, number[]>;
  details: EvidenceRow[];
};
export type Atlas = { library: LibraryData; evidence: Evidence };
export type Selection = {
  display: string;
  ids: string[];
  route: string;
  product: Product;
};
export const pairKey = (a: string, b: string) => [a, b].sort().join(":");
export const festURL =
  "https://www.dmp.no/en/about-us/distribution-of-data-on-medicinal-products/electronic-prescription-support-system-fest/downloading-fest-and-safest";
export const matchKinds = [
  "",
  "Interaction study",
  "Case report",
  "Study and case report",
  "Indirect evidence",
];
export const rxIds: Record<string, string[]> = {
  Lisinopril: ["29046"],
  Sildenafil: ["136411"],
  Losartan: ["52175"],
  Apixaban: ["1364430"],
  Escitalopram: ["321988"],
  Donepezil: ["135447"],
  Semaglutide: ["1991302"],
  Tirzepatide: ["2601723"],
  Retatrutide: [],
  Acetaminophen: ["161"],
  Ibuprofen: ["5640"],
  Metformin: ["6809"],
  Glipizide: ["4821"],
  "Adderall XR": ["3288", "725"],
  Sertraline: ["36437"],
  Atorvastatin: ["83367"],
  Amlodipine: ["17767"],
  Cetirizine: ["20610"],
  Omeprazole: ["7646"],
  Fluconazole: ["4450"],
  Levothyroxine: ["10582"],
  "Calcium carbonate": ["1897"],
  "Ferrous sulfate": ["24947"],
  Insulin: [],
};
export const ids = (drug: Drug) =>
  drug.selection?.ids ?? rxIds[drug.name] ?? [];
export const drugKey = (drug: Drug) => drug.selection?.product[0] ?? drug.name;
export function formulation([code, raw, form]: Product) {
  const brand = raw.match(/\[([^\]]+)\]$/)?.[1];
  const description = raw.replace(/\s*\[[^\]]+\]$/, "");
  const body = description.endsWith(" " + form)
    ? description.slice(0, -form.length - 1)
    : description;
  // Keep packs and nonstandard names intact rather than guessing where a
  // strength ends or dropping device, salt or release information.
  const prefix = body.match(
    /^((?:(?:[\d.]+ MG, )*[\d.]+ MG Dose )?[\d.]+ ML|\d+ HR) /i,
  )?.[1];
  const contents = prefix ? body.slice(prefix.length + 1) : body;
  const ingredients = form === "Pack" ? [body] : contents.split(" / ");
  const parts = ingredients.map((part) => {
    const match = part.match(/^(.+) ([\d.]+ (?:[A-Z/-]+|%|Amb a 1-U))$/);
    return match ? { name: match[1], strength: match[2] } : { name: part };
  });
  return { code, brand, form, prefix, parts };
}
export const lookup = (s: string) =>
  "https://dailymed.nlm.nih.gov/dailymed/search.cfm?query=" +
  encodeURIComponent(s);
export const simpleName = (s: string) => s.replace(/\s*\([^()]*\)$/, "");
export const activeNames = (drug: Drug, l: LibraryData) =>
  ids(drug).map((x) => l.ingredients[x]);
export function directoryDrug(
  [display, ingredientIds, route]: Term,
  product: Product,
): Drug {
  const selection = { display, ids: ingredientIds, route, product };
  const name = simpleName(display);
  return {
    name,
    category: "Directory",
    aliases: product[1],
    source: lookup(name),
    sites: {},
    doses: [],
    interval: 0,
    peak: 0,
    half: 0,
    selection,
  };
}
export function routeView(s: Selection) {
  const group = s.route;
  if (s.product[2] === "Chewing Gum") return "Mouth";
  if (group === "Pack") {
    // A pack can contain several forms and schedules. Use its printed form only if uniform.
    const names = s.product[1].match(/\([^()]*\)/g);
    if (names?.length && names.every((t) => /Oral (Tablet|Capsule)/i.test(t)))
      return "Digestive tract";
    return "Pack contents";
  }
  if (
    /^(Oral Pill|Oral Liquid|Chewable|Effervescent|Oral Disintegrating|Oral Powder|Oral Granules|Oral Solution Powder|Oral Pellet|Oral Suspension Powder|Oral Suspension Tablet|Oral Suspension Granules|Oral Wafer|Oral Solution Granules)$/.test(
      group,
    )
  )
    return "Digestive tract";
  if (/^(Oral |Sublingual|Buccal|Mouthwash|Toothpaste)/.test(group))
    return "Mouth";
  if (/^(Soap|Shampoo|Topical|Transdermal)$/.test(group)) return "Skin";
  if (group === "Injectable") return "Injection";
  if (group === "Inhalant" || group === "Intratracheal") return "Airways";
  if (group.startsWith("Nasal")) return "Nose";
  if (group === "Ophthalmic") return "Eye";
  if (group === "Otic") return "Ear";
  if (
    ["Rectal", "Vaginal", "Urethral", "Intravesical", "Intrauterine"].includes(
      group,
    )
  )
    return "Pelvic region";
  if (group === "Intraperitoneal") return "Abdomen";
  if (group === "Pyelocalyceal Solution Powder") return "Kidney region";
  return "Product specific";
}
export type RouteView = ReturnType<typeof routeView>;
export const routeText: Record<RouteView, string> = {
  "Digestive tract":
    "Follow a schematic trip from the mouth through the digestive tract. Absorption varies by formulation.",
  Mouth:
    "The highlighted area represents an oral product. Swallowing and absorption depend on the formulation.",
  Injection:
    "A pulse marks the event. The directory does not specify a single injection site or technique.",
  Skin: "The surface marker represents skin contact. The intended application site depends on the product.",
  Airways:
    "The path illustrates entry into the airways. Deposition and uptake are not estimated.",
  Eye: "The marker locates the eye region for this ophthalmic product.",
  Ear: "The marker locates the ear region for this otic product.",
  Nose: "The marker locates the nasal region.",
  "Pelvic region":
    "The marker locates the general pelvic region. The specific route appears in the product details.",
  Abdomen: "The marker represents the abdominal region.",
  "Kidney region": "The marker represents the kidney region.",
  "Pack contents":
    "The components may use different routes and schedules. One marker tracks the pack, without assuming a common path.",
  "Product specific":
    "The exact site depends on the product. Only timeline events are shown.",
};
export function events(e: Entry, now: number) {
  const elapsed = now - e.start;
  const count =
    elapsed < 0 ? 0 : e.repeat ? Math.floor(elapsed / e.repeat) + 1 : 1;
  const next =
    count === 0 ? e.start : e.repeat ? e.start + count * e.repeat : null;
  return {
    count,
    next,
    previous: count ? e.start + (count - 1) * e.repeat : null,
  };
}
export function guidedMatch(d: Drug) {
  if (!d.selection) return d;
  const s = d.selection;
  if (s.display === "ADDERALL XR (Oral Pill)")
    return drugs.find((g) => g.name === "Adderall XR");
  if (s.ids.length !== 1) return;
  const model = drugs.find(
    (g) => ids(g).length === 1 && ids(g)[0] === s.ids[0],
  );
  if (!model) return;
  if (["Semaglutide", "Tirzepatide"].includes(model.name))
    return s.route === "Injectable" ? model : undefined;
  if (s.route !== "Oral Pill") return;
  if (model.name === "Omeprazole")
    return s.product[2].startsWith("Delayed Release") ? model : undefined;
  if (["Extended", "Delayed"].some((t) => s.product[2].startsWith(t))) return;
  return model;
}

// Single-unit examples require an exact form, release and sample amount.
// A device concentration (mg/mL) never becomes a dose.
export function tabletModel(d: Drug) {
  const s = d.selection,
    g = guidedMatch(d);
  if (!s || !g?.peak || s.route !== "Oral Pill") return;
  const form =
    g.name === "Adderall XR"
      ? "Extended Release Oral Capsule"
      : g.name === "Omeprazole"
        ? "Delayed Release Oral Capsule"
        : "Oral Tablet";
  if (s.product[2] !== form) return;
  const parsed = s.product[3].match(/^([0-9]+(?:\.[0-9]+)?) (mg|mcg)$/i);
  if (!parsed) return;
  const amount =
    (Number(parsed[1]) * (parsed[2].toLowerCase() === "mcg" ? 1 : 1000)) /
    (g.unit === "mcg" ? 1 : 1000);
  if (g.doses.includes(amount)) return { drug: g, dose: amount };
}
type Citation = {
  note: string;
  source: string;
  organ?: AtlasPart;
  routes?: "oral" | "oralOrInjection";
};
type Group = [
  left: string[],
  right: string[],
  source: string,
  note: string,
  organ?: AtlasPart,
  routes?: Citation["routes"],
];
const list = (s: string) => s.split("|");
const ssri = list(
  "sertraline|fluoxetine|paroxetine|fluvoxamine|citalopram|escitalopram",
);
const snri = list(
  "duloxetine|desvenlafaxine|venlafaxine|levomilnacipran|milnacipran",
);
const opioids = list(
  "codeine|hydrocodone|hydromorphone|fentanyl|meperidine|methadone|morphine|oxycodone|oxymorphone|tapentadol|tramadol|butorphanol|buprenorphine|nalbuphine|pentazocine|sufentanil|remifentanil|alfentanil",
);
const benzos = list(
  "alprazolam|chlordiazepoxide|clobazam|clonazepam|clorazepate|diazepam|estazolam|flurazepam|lorazepam|midazolam|oxazepam|quazepam|temazepam|triazolam",
);
const nsaids = list(
  "ibuprofen|naproxen|indomethacin|diclofenac|celecoxib|meloxicam|ketorolac|nabumetone|piroxicam|sulindac|etodolac|ketoprofen|flurbiprofen|oxaprozin|tolmetin|diflunisal",
);
const serotonin = [
  ...ssri,
  ...snri,
  ...list(
    "sumatriptan|frovatriptan|zolmitriptan|eletriptan|almotriptan|rizatriptan|naratriptan|amitriptyline|clomipramine|imipramine|nortriptyline|phenelzine|tranylcypromine|isocarboxazid|linezolid",
  ),
];
const blood = list(
  "warfarin|aspirin|apixaban|rivaroxaban|edoxaban|clopidogrel|ticagrelor|prasugrel|heparin|enoxaparin",
);
const diabetes = list(
  "glipizide|glyburide|glimepiride|repaglinide|nateglinide|insulin detemir|insulin glargine|insulin lispro|insulin isophane|insulin degludec|insulin icodec|insulin, regular, human|insulin aspart, human|insulin glulisine, human",
);
const pde = list("sildenafil|avanafil|vardenafil|tadalafil");
const met = label("583dac53-65e7-4710-912a-ecd89d07ad03");
const gly =
  "Insulin or an insulin secretagogue may increase the risk of low blood sugar with this injectable medicine.";
const nap = label("545fe39a-4777-b149-e063-6394a90a53cf");
const lis = label("d32923fe-a323-43c6-af46-bcba7274b0bf");
const celebrex = label("2d6675e4-5859-4be2-8037-a20ce9f707aa");
const lithiumCarbonate = label("0daf09f8-d884-439d-aa5e-00d445edc38f");
const ace = list(
  "benazepril|ramipril|lisinopril|moexipril|quinapril|trandolapril|fosinopril|perindopril|captopril|enalapril",
);
const arbs = list(
  "losartan|valsartan|irbesartan|telmisartan|olmesartan|candesartan|azilsartan",
);
const diuretics = list(
  "furosemide|bumetanide|torsemide|hydrochlorothiazide|chlorothiazide",
);
const fdaSerotonergic = [
  ...ssri,
  ...snri.filter((x) => x !== "levomilnacipran"),
  ...list(
    "amitriptyline|desipramine|clomipramine|imipramine|nortriptyline|protriptyline|doxepin|trimipramine|isocarboxazid|phenelzine|selegiline|tranylcypromine|amoxapine|nefazodone|trazodone|buspirone|vilazodone|mirtazapine|lithium|almotriptan|frovatriptan|naratriptan|sumatriptan|zolmitriptan|ondansetron|granisetron|dolasetron|palonosetron|dextromethorphan|linezolid|cyclobenzaprine|methylene blue|tryptophan",
  ),
];
const paxlovid = list(
  "alfuzosin|ranolazine|amiodarone|dronedarone|flecainide|propafenone|quinidine|lurasidone|pimozide|silodosin|eplerenone|ivabradine|dihydroergotamine|ergotamine|methylergonovine|simvastatin|lovastatin|voclosporin|lomitapide|eletriptan|ubrogepant|finerenone|suzetrigine|naloxegol|rifampin|rifapentine",
);
const rules: Group[] = [
  [
    ["lithium carbonate"],
    nsaids,
    lithiumCarbonate,
    "The lithium carbonate label warns that NSAIDs can reduce kidney blood flow and lithium clearance, raising blood lithium levels.",
    "Kidneys",
    "oralOrInjection",
  ],
  [
    ["lithium carbonate"],
    diuretics,
    lithiumCarbonate,
    "Sodium loss from a diuretic may slow kidney clearance of lithium and raise blood lithium levels.",
    "Kidneys",
    "oral",
  ],
  [
    ["lithium carbonate"],
    [...ace, ...arbs],
    lithiumCarbonate,
    "The lithium carbonate label warns that blocking the renin–angiotensin system can raise steady-state lithium levels in the blood.",
    "Arteries",
    "oral",
  ],
  [
    ["lithium carbonate"],
    ["metronidazole"],
    lithiumCarbonate,
    "Metronidazole may increase lithium levels by reducing clearance through the kidneys.",
    "Kidneys",
    "oral",
  ],
  [
    nsaids,
    diuretics,
    celebrex,
    "The celecoxib label describes a class interaction. NSAIDs can reduce the sodium loss caused by loop or thiazide diuretics in some people, possibly by reducing kidney prostaglandin synthesis.",
    "Kidneys",
    "oralOrInjection",
  ],
  [
    nsaids.filter((name) => name !== "naproxen"),
    ace.filter((name) => name !== "lisinopril"),
    celebrex,
    "The celecoxib label describes a class interaction. NSAIDs may weaken the blood pressure effect of ACE inhibitors and worsen kidney function in older adults, people with low fluid volume or those with kidney impairment.",
    "Kidneys",
    "oralOrInjection",
  ],
  [
    nsaids,
    list(
      "propranolol|metoprolol|atenolol|bisoprolol|carvedilol|nebivolol|nadolol|acebutolol|pindolol",
    ),
    celebrex,
    "The celecoxib label describes a class interaction. NSAIDs may weaken the blood pressure lowering effect of beta blockers.",
    "Arteries",
    "oralOrInjection",
  ],
  [
    nsaids,
    ["methotrexate"],
    celebrex,
    "The celecoxib label warns that NSAIDs may increase the risk of methotrexate toxicity, including reduced white blood cells or platelets and impaired kidney function. The simulation does not estimate risk by dose.",
    "Kidneys",
    "oralOrInjection",
  ],
  [
    ["celecoxib"],
    ["cyclosporine"],
    celebrex,
    "Celecoxib may increase the risk of kidney injury from cyclosporine.",
    "Kidneys",
    "oral",
  ],
  [
    ["celecoxib"],
    nsaids.filter((name) => name !== "celecoxib"),
    celebrex,
    "Taking celecoxib with another NSAID increases the risk of gastrointestinal toxicity, with little or no added benefit.",
    "Stomach",
    "oral",
  ],
  [
    ["rivaroxaban"],
    nsaids,
    label("e8e4275c-6cbe-4976-8cae-f62baf954d27"),
    "Rivaroxaban labeling warns that chronic NSAID use may increase bleeding risk. This simulation cannot determine the risk from a single event.",
    "Arteries",
    "oral",
  ],
  [
    arbs,
    nsaids.filter((name) => name !== "naproxen"),
    label("5ddba454-f3e6-43c2-a7a6-58365d297213"),
    "The valsartan label describes a class interaction: NSAIDs can weaken the blood pressure effect of angiotensin receptor blockers and impair kidney function, especially in older adults, people with low fluid volume or those with reduced kidney function.",
    "Kidneys",
    "oralOrInjection",
  ],
  [
    [...opioids.filter((n) => n !== "nalbuphine"), "dihydrocodeine"],
    fdaSerotonergic,
    "https://www.fda.gov/media/96472/download",
    "The FDA lists opioids and serotonergic medicines in a class warning about serotonin syndrome. Risk varies between medicines.",
  ],
  [
    ssri,
    nsaids,
    "https://pubmed.ncbi.nlm.nih.gov/36526813/",
    "A meta-analysis found more gastrointestinal bleeding during combined SSRI and NSAID use than with either class alone.",
    "Stomach",
  ],
  [
    ssri,
    list("apixaban|warfarin|edoxaban|rivaroxaban"),
    "https://pubmed.ncbi.nlm.nih.gov/38517440/",
    "An observational study linked combined use of SSRIs and oral anticoagulants with increased major bleeding in people with atrial fibrillation.",
  ],
  [
    ["nirmatrelvir"],
    paxlovid,
    label("8a99d6d6-fd9e-45bb-b1bf-48c7f761232a"),
    "The nirmatrelvir and ritonavir pack label lists this medicine as contraindicated with the combination. The warning concerns the complete pack.",
  ],
  [
    opioids,
    benzos,
    "https://www.fda.gov/drugs/drug-safety-and-availability/fda-requiring-boxed-warning-updated-improve-safe-use-benzodiazepine-drug-class",
    "The FDA warns that opioids and benzodiazepines together can severely slow breathing and may be fatal.",
    "Lungs",
  ],
  [
    opioids,
    ["gabapentin", "pregabalin"],
    "https://www.fda.gov/safety/medical-product-safety-information/neurontin-gralise-horizant-gabapentin-and-lyrica-lyrica-cr-pregabalin-drug-safety-communication",
    "Opioids can increase the risk of serious breathing problems with gabapentin or pregabalin.",
    "Lungs",
  ],
  [
    ["nitroglycerin"],
    pde,
    label("5265648f-3062-48a2-a4e3-fea1207807a8"),
    "Sublingual nitroglycerin labeling contraindicates use with PDE5 inhibitors because blood pressure can drop severely.",
    "Arteries",
  ],
  [
    ["isosorbide dinitrate"],
    pde,
    label("829ed058-333f-453c-9f0e-9202e03acf97"),
    "Isosorbide dinitrate labeling warns against this combination because of severe drops in blood pressure.",
    "Arteries",
  ],
  [
    ["warfarin"],
    ["ibuprofen"],
    label("408c977c-2cf7-4175-877d-d221ed49248a"),
    "Warfarin and oral ibuprofen together increase gastrointestinal bleeding risk.",
    "Stomach",
    "oral",
  ],
  [
    ["sertraline"],
    [...nsaids, ...blood],
    label("575da603-b038-421f-9894-6796d9ac33cc"),
    "Sertraline can increase bleeding risk with medicines that affect clotting, including NSAIDs.",
  ],
  [
    ["apixaban"],
    [...ssri, ...snri, ...nsaids, ...blood.filter((b) => b !== "apixaban")],
    label("7be1f4c1-bb2f-4ded-ae9a-515d2a22f93e"),
    "Apixaban labeling warns of increased bleeding with other medicines that affect hemostasis.",
    "Arteries",
  ],
  [
    ["naproxen"],
    [...ssri, ...snri, ...blood],
    nap,
    "Naproxen can increase bleeding risk with these medicines.",
  ],
  [
    ["naproxen"],
    [...ace, ...arbs],
    nap,
    "Naproxen can reduce the blood pressure effect of ACE inhibitors or ARBs. Kidney risk can rise in susceptible people.",
    "Kidneys",
    "oral",
  ],
  [
    ["tramadol"],
    [...serotonin, ...list("mirtazapine|trazodone|cyclobenzaprine|metaxalone")],
    label("6b0b95b2-ae4c-42e8-9f2e-bcdaffda62e2"),
    "Tramadol labeling identifies a risk of serotonin syndrome with other serotonergic medicines.",
  ],
  [
    ["amphetamine", "dextroamphetamine"],
    [...serotonin, ...list("fentanyl|lithium|tramadol|buspirone")],
    label("aff45863-ffe1-4d4f-8acf-c7081512a6c0"),
    "Mixed amphetamine salts labeling warns of serotonin syndrome with other serotonergic medicines.",
  ],
  [
    ["lisinopril"],
    ["spironolactone", "amiloride", "triamterene"],
    lis,
    "Combining lisinopril with a potassium-sparing diuretic can raise blood potassium.",
  ],
  [
    ["lisinopril"],
    nsaids,
    lis,
    "NSAIDs can weaken the blood pressure effect of lisinopril and affect kidney function in susceptible people.",
    "Kidneys",
    "oralOrInjection",
  ],
  [
    ["metformin"],
    list("topiramate|zonisamide|acetazolamide|dichlorphenamide"),
    met,
    "Carbonic anhydrase inhibitors can increase the risk of lactic acidosis with metformin.",
  ],
  [
    ["metformin"],
    list("ranolazine|vandetanib|dolutegravir|cimetidine"),
    met,
    "Reduced kidney clearance can increase metformin exposure and the risk of lactic acidosis.",
    "Kidneys",
  ],
  [
    ["semaglutide"],
    diabetes,
    label("42bdd912-2393-44c4-b7e0-47672ca28991"),
    gly,
  ],
  [
    ["tirzepatide"],
    diabetes,
    label("7dd5ae1d-2156-44c1-a2d0-4be1bc76420e"),
    gly,
  ],
  [
    ["tirzepatide"],
    list("semaglutide|dulaglutide|exenatide|liraglutide|lixisenatide"),
    label("487cd7e7-434c-4925-99fa-aa80b1cc776b"),
    "Zepbound labeling advises against combining tirzepatide with GLP-1 receptor agonists.",
  ],
];
export const us = new Map<string, Citation[]>();
for (const [a, b, source, note, organ, routes] of rules)
  for (const x of a)
    for (const y of b) {
      const key = pairKey(x, y);
      const refs = us.get(key) ?? [];
      if (!refs.some((r) => r.source === source && r.note === note))
        refs.push({ source, note, organ, routes });
      us.set(key, refs);
    }
export type Match = {
  left: string;
  right: string;
  rows: EvidenceRow[];
  citations: Citation[];
};
export type Assessment = {
  first: Drug;
  second: Drug;
  shared: string[];
  matches: Match[];
  note?: string;
  source?: string;
  study: boolean;
  unknown: number;
};
const route = (d: Drug) =>
  d.selection?.route ?? (inject(d) ? "Injectable" : "Oral Pill");
export const swallowed = (d: Drug) =>
  d.selection ? routeView(d.selection) === "Digestive tract" : !inject(d);

function matchesRoute(scope: Citation["routes"], drug: Drug) {
  if (!scope || swallowed(drug)) return true;
  // RxTerms groups local bupivacaine/meloxicam instillation with injections.
  return (
    scope === "oralOrInjection" &&
    route(drug) === "Injectable" &&
    !(ids(drug).includes("1815") && ids(drug).includes("41493"))
  );
}

export function assess(items: Entry[], atlas: Atlas | null): Assessment[] {
  return pairs(items).map(({ first, second, note, source }) => {
    const a = guidedMatch(first),
      b = guidedMatch(second);
    if (a && b && !note) {
      const [study] = pairs([
        { ...items[0], drug: a },
        { ...items[0], drug: b },
      ]);
      note = study.note;
      source = study.source;
    }
    const study =
      !!note &&
      [a?.name, b?.name].sort().join("|") === "Acetaminophen|Tirzepatide";
    const matches: Match[] = [],
      shared: string[] = [];
    const seen = new Set<string>();
    let unknown = 0;
    if (atlas) {
      const name = atlas.library.ingredients;
      for (const x of ids(first))
        for (const y of ids(second)) {
          const key = pairKey(x, y);
          if (seen.has(key)) continue;
          seen.add(key);
          if (x === y) {
            shared.push(name[x]);
            continue;
          }
          const rows = (atlas.evidence.index[key] ?? []).map(
            (i) => atlas.evidence.details[i],
          );
          const involvesPack =
            name[x].toLowerCase() === "nirmatrelvir" ||
            name[y].toLowerCase() === "nirmatrelvir";
          const isPax = [first, second].some(
            (d) => ids(d).includes("2587892") && ids(d).includes("85762"),
          );
          const citations =
            involvesPack && !isPax
              ? []
              : (
                  us.get(
                    pairKey(name[x].toLowerCase(), name[y].toLowerCase()),
                  ) ?? []
                ).filter(
                  (ref) =>
                    matchesRoute(ref.routes, first) &&
                    matchesRoute(ref.routes, second),
                );
          if (rows.length || citations.length)
            matches.push({ left: name[x], right: name[y], rows, citations });
          else if (!note) unknown++;
        }
    }
    return { first, second, note, source, study, matches, shared, unknown };
  });
}
export const hasEvidence = (p: Assessment) => !!(p.note || p.matches.length);
const byName = new Intl.Collator("en", { sensitivity: "base", numeric: true });
const prescriptionRanks = new Map(prescriptionOrder.map((id, i) => [id, i]));
function popularity(ingredients: string[]) {
  return prescriptionRanks.get(ingredients.join("|")) ?? prescriptionRanks.size;
}
export function orderDrugs(list: Drug[], advanced: boolean) {
  return [...list].sort(
    (a, b) =>
      (!advanced && popularity(ids(a)) - popularity(ids(b))) ||
      byName.compare(a.name, b.name),
  );
}
function matchingTerms(data: LibraryData, q: string) {
  const keys = q.split(/\s+/);
  return data.terms.filter(([display, ids, , products]) => {
    const name = display.toLowerCase();
    if (!q || name.includes(q)) return true;
    if (/^\d+$/.test(q) && products.some(([rx]) => rx === q)) return true;
    const hay =
      name + " " + ids.map((i) => data.ingredients[i].toLowerCase()).join(" ");
    return keys.every((k) => hay.includes(k));
  });
}

function searchOrder(q: string, advanced: boolean) {
  const rank = (name: string) =>
    simpleName(name).toLowerCase() === q
      ? 0
      : name.toLowerCase().startsWith(q)
        ? 1
        : name.toLowerCase().includes(q)
          ? 2
          : 3;
  return (a: string, aIds: string[], b: string, bIds: string[]) =>
    (!advanced && q && rank(a) - rank(b)) ||
    (!advanced && popularity(aIds) - popularity(bIds)) ||
    byName.compare(a, b);
}

export function searchTerms(
  data: LibraryData,
  query: string,
  advanced = false,
) {
  const q = query.toLowerCase().trim();
  const compare = searchOrder(q, advanced);
  return matchingTerms(data, q).sort((a, b) => compare(a[0], a[1], b[0], b[1]));
}

export type MedicationResult =
  | { term: Term; example?: Drug }
  | { term?: undefined; example: Drug };

export function searchMedications(
  data: LibraryData | undefined,
  query: string,
  advanced: boolean,
) {
  const q = query.trim().toLowerCase();
  const examples = new Map(
    drugs
      .filter((d) =>
        `${d.name} ${d.aliases} ${d.category}`.toLowerCase().includes(q),
      )
      .map((d) => [d.name.toLowerCase(), d]),
  );
  const results: MedicationResult[] = [];
  for (const term of data ? matchingTerms(data, q) : []) {
    const name = simpleName(term[0]).toLowerCase();
    const example = examples.get(name);
    if (
      example &&
      route(example) === term[2] &&
      term[1].length &&
      ids(example).length === term[1].length &&
      ids(example).every((id) => term[1].includes(id))
    ) {
      results.push({ term, example });
      examples.delete(name);
    } else results.push({ term });
  }
  for (const example of examples.values()) results.push({ example });
  const compare = searchOrder(q, advanced);
  return results.sort((a, b) =>
    compare(
      a.term ? a.term[0] : a.example.name,
      a.term ? a.term[1] : ids(a.example),
      b.term ? b.term[0] : b.example.name,
      b.term ? b.term[1] : ids(b.example),
    ),
  );
}

// Organ illustrations require an explicit sourced effect. A co-mention,
// interaction topic or metabolic pathway alone is never enough.
export type PairRisk = {
  organ: AtlasPart;
  mechanism?: "bleeding";
  source: string;
  note: string;
  pair: string;
};
export function pairRisks(p: Assessment) {
  const risks: PairRisk[] = [];
  const systemic = [p.first, p.second].every(
    (d) => swallowed(d) || /^(Sublingual.*|Injectable)$/.test(route(d)),
  );
  if (!systemic) return risks;
  if (p.shared.some((n) => n.toLowerCase() === "acetaminophen"))
    risks.push({
      pair: p.first.name + " + " + p.second.name,
      organ: "Liver",
      source: label("201b860d-dc3c-4380-affa-e757bf2103cf"),
      note: "Both products contain acetaminophen. Taking multiple acetaminophen products can cause severe liver damage.",
    });
  for (const m of p.matches) {
    const nitro = [m.left, m.right].findIndex(
      (n) => n.toLowerCase() === "nitroglycerin",
    );
    if (
      nitro >= 0 &&
      !route(nitro === 0 ? p.first : p.second).startsWith("Sublingual")
    )
      continue;
    for (const c of m.citations) {
      if (!c.organ || risks.some((r) => r.note === c.note)) continue;
      if (c.organ === "Stomach" && ![p.first, p.second].every(swallowed))
        continue;
      risks.push({
        ...c,
        mechanism:
          pairKey(m.left.toLowerCase(), m.right.toLowerCase()) ===
          pairKey("apixaban", "ibuprofen")
            ? "bleeding"
            : undefined,
        organ: c.organ,
        pair: [m.left, m.right].sort().join(" + "),
      });
    }
  }
  return risks;
}
