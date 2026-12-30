import index from "./indicationIndex.json" with { type: "json" };
import drugs, { label, liqrevLabel, type Drug } from "./science.ts";
import {
  directoryDrug,
  guidedMatch,
  ids,
  orderDrugs,
  type LibraryData,
} from "./atlas.ts";
import { conditions } from "./conditions.ts";
import { deliveryRoute } from "./delivery.ts";

// Each entry is a teaching example. Label warnings and co-mentions do not
// establish an indication. Keep brand-specific uses separate.
const uses: Record<string, Record<string, string>> = {
  Haloperidol: {
    schizophrenia:
      "In schizophrenia, blocking dopamine D2 receptors in the brain may help reduce hallucinations and delusions. The full mechanism remains uncertain.",
  },
  Insulin: {
    type1:
      "In type 1 diabetes the pancreas produces little or no insulin. Replacement insulin signals the liver to release less glucose and helps muscle and fat take up glucose.",
    type2:
      "In type 2 diabetes tissues respond less to insulin. Additional insulin can reduce glucose output from the liver and increase uptake by muscle and fat.",
  },
  Metformin: {
    type2:
      "With type 2 diabetes the liver can keep releasing glucose even when blood sugar is high. Metformin reduces that output and improves the response to insulin.",
  },
  Glipizide: {
    type2:
      "In type 2 diabetes, glipizide stimulates pancreatic beta cells that still make insulin. The extra insulin helps move glucose out of the blood.",
  },
  Semaglutide: {
    type2:
      "In type 2 diabetes, semaglutide helps beta cells release more insulin when glucose rises. It also reduces glucagon release, which can lower glucose output from the liver.",
    obesity:
      "In obesity, semaglutide affects brain signals involved in appetite and fullness. Reduced food intake contributes to weight loss.",
  },
  Tirzepatide: {
    type2:
      "In type 2 diabetes, tirzepatide activates GIP and GLP-1 receptors. This amplifies insulin release when glucose rises and helps regulate blood sugar after meals.",
    obesity:
      "In obesity, tirzepatide affects appetite regulation and can reduce calorie intake. The brain is one part of this response.",
  },
  Atorvastatin: {
    cholesterol:
      "With high LDL cholesterol, reducing cholesterol production prompts the liver to take up more LDL particles from the blood.",
  },
  Amlodipine: {
    pressure:
      "For high blood pressure, amlodipine relaxes the muscles in small arteries. Wider arteries offer less resistance to blood flow.",
  },
  Lisinopril: {
    pressure:
      "With high blood pressure, reducing angiotensin II helps arteries relax and lowers resistance to blood flow.",
    failure:
      "In heart failure, reducing angiotensin II relaxes blood vessels. This reduces the resistance the heart works against when pumping blood.",
  },
  Losartan: {
    pressure:
      "In high blood pressure, losartan blocks a signal that tightens blood vessels, lowering resistance to blood flow.",
  },
  Sertraline: {
    majorDepression:
      "In major depression, sertraline changes serotonin signaling between nerve cells. Changes in mood can take longer than the initial change at the synapse.",
    ocd: "For obsessive-compulsive disorder, sertraline slows serotonin reuptake. How this change reduces obsessions and compulsions is still under study.",
    panic:
      "For panic disorder, sertraline alters serotonin signaling in the brain. This scene cannot predict when panic attacks may become less frequent.",
    ptsd: "For post-traumatic stress disorder, sertraline changes how nerve cells recycle serotonin. The link between this action and symptom relief is complex.",
  },
  Escitalopram: {
    majorDepression:
      "In major depression, escitalopram slows the return of serotonin into nerve cells. The change in serotonin signaling precedes any change in mood.",
    anxiety:
      "For generalized anxiety disorder, escitalopram slows serotonin reuptake. How that change affects persistent worry varies across individuals.",
  },
  Apixaban: {
    dvt: "In deep vein thrombosis, apixaban reduces the formation of thrombin, limiting further clot formation in the veins.",
    pe: "In pulmonary embolism, a clot blocks blood flow to part of the lung. Apixaban acts on clotting proteins in circulating blood to limit further clot formation.",
    afib: "In nonvalvular atrial fibrillation, blood can pool in the atria. Reducing clot formation helps lower the risk of a clot traveling to the brain.",
  },
  Omeprazole: {
    reflux:
      "In acid reflux, stomach contents move back into the esophagus. Omeprazole reduces the acidity of that fluid by blocking acid pumps in the stomach.",
  },
  Donepezil: {
    alzheimer:
      "In Alzheimer’s disease, some nerve cells that release acetylcholine are lost. Donepezil slows breakdown of this messenger at the remaining connections.",
  },
  Levothyroxine: {
    hypothyroid:
      "In hypothyroidism, levothyroxine replaces the thyroid hormone T4. Tissues convert some T4 to T3, which helps regulate energy use.",
  },
  Sildenafil: {
    ed: "In erectile dysfunction, sildenafil helps sustain a signal that relaxes smooth muscle during sexual stimulation, allowing more blood into erectile tissue.",
  },
  "Adderall XR": {
    adhd: "In ADHD, amphetamine changes dopamine and norepinephrine signaling in the brain. The exact link to attention and impulse control is uncertain.",
  },
  Cetirizine: {
    allergy:
      "In allergic rhinitis, histamine can trigger sneezing and itching. Cetirizine blocks H1 receptors in the nasal lining.",
  },
  Acetaminophen: {
    pain: "Acetaminophen can reduce minor aches by changing how pain signals are processed in the central nervous system. Its precise mechanism remains uncertain.",
    fever:
      "During fever, acetaminophen acts on temperature regulation in the brain. The precise mechanism is still under study.",
  },
  Ibuprofen: {
    oa: "In osteoarthritis, lower prostaglandin production can relieve joint pain and inflammation. This pathway does not rebuild lost cartilage.",
    ra: "In rheumatoid arthritis, reducing prostaglandins can ease pain and swelling. The underlying autoimmune process can continue.",
    pain: "During minor aches, prostaglandins can make nerve endings more sensitive to pain. Ibuprofen reduces their production.",
    fever:
      "During fever, prostaglandins help raise the body’s temperature setting. Ibuprofen reduces prostaglandin production.",
  },
  Fluconazole: {
    candida:
      "In susceptible Candida fungi, fluconazole interferes with production of ergosterol, disrupting the fungal cell membrane.",
  },
  "Ferrous sulfate": {
    ironDeficiency:
      "With iron deficiency anemia, iron absorbed in the small intestine supplies material needed to make hemoglobin in developing red blood cells.",
  },
};

export const haloperidolDepot = label("4f9af14a-38c4-4826-aca0-3501edb854e3");
export const haloperidolImmediate = label(
  "e2eed126-cb82-42b1-9b48-9cbeb6873b50",
);
export function haloperidolForm(d: Drug) {
  if (ids(d).join() !== "5093" || deliveryRoute(d) !== "Injectable") return;
  return /decanoate/i.test(d.selection!.product[1]) ? "depot" : "immediate";
}
export function teachingName(d: Drug) {
  if (!d.selection) return d.name;
  const key = ids(d).join();
  if (key === "5093") return "Haloperidol";
  if (
    key === "6809" &&
    ["Oral Pill", "Oral Liquid"].includes(d.selection.route)
  )
    return "Metformin";
  if (key === "274783" && deliveryRoute(d) === "Injectable") return "Insulin";
  if (key === "1991302" && deliveryRoute(d) === "Oral Pill")
    return "Semaglutide";
  if (key === "136411" && d.name !== "VIAGRA") return;
  return guidedMatch(d)?.name;
}

function teachingUse(d: Drug, id?: string) {
  if (!id) return;
  const name = teachingName(d);
  if (!name) return;
  if (!Object.hasOwn(uses, name) || !Object.hasOwn(uses[name], id)) return;
  const text = uses[name][id];
  if (!text) return;
  const weightBrand = ["WEGOVY", "ZEPBOUND"].includes(d.name);
  if (weightBrand && id !== "obesity") return;
  if (d.selection && id === "obesity" && !weightBrand && d.name !== name)
    return;
  if (name === "Ibuprofen" && ["oa", "ra"].includes(id) && d.selection) return;
  const source =
    name === "Ibuprofen"
      ? "https://www.ncbi.nlm.nih.gov/books/NBK595001/"
      : name === "Acetaminophen"
        ? "https://www.ncbi.nlm.nih.gov/books/NBK482369/"
        : id === "obesity"
          ? label(
              name === "Semaglutide"
                ? "ee06186f-2aa3-4990-a760-757579d8f77b"
                : "487cd7e7-434c-4925-99fa-aa80b1cc776b",
            )
          : name === "Haloperidol"
            ? haloperidolForm(d) === "depot"
              ? haloperidolDepot
              : haloperidolForm(d)
                ? haloperidolImmediate
                : label("afb3ac3e-7459-42d3-b5ca-e0d6d27ced73")
            : name === "Semaglutide" && d.selection?.route === "Oral Pill"
              ? label("27f15fac-7d98-4114-a2ec-92494a91da98")
              : drugs.find((g) => g.name === name)!.source;
  return { text, source, condition: conditions.find((c) => c.id === id)! };
}

// Source-linked clinical contexts that do not necessarily appear as
// standalone indications in a US prescribing label. Keep their roles visible.
function clinicalContext(d: Drug, id: string) {
  const key = ids(d).join("|");
  const route = deliveryRoute(d);
  const name = teachingName(d);
  if (
    d.name === "Retatrutide" &&
    ["type2", "diabetes", "obesity"].includes(id)
  ) {
    const weight = id === "obesity";
    return {
      role: "Investigational, phase 2 study",
      text: weight
        ? "Researchers studied how stimulation of GIP, GLP-1 and glucagon receptors affects body weight in adults with obesity. This is a research illustration."
        : "A phase 2 study of retatrutide in type 2 diabetes examined glucose control during activation of three hormone receptors. This is a research illustration.",
      source:
        "https://pubmed.ncbi.nlm.nih.gov/" +
        (weight ? "37366315" : "37385280") +
        "/",
    };
  }
  if (!d.selection && name === "Calcium carbonate" && id === "osteoporosis")
    return {
      role: "Nutritional support",
      text: "Calcium supplies mineral for bone. A supplement can help meet calcium needs when dietary intake is inadequate. The illustration cannot estimate fracture risk.",
      source: "https://ods.od.nih.gov/factsheets/Calcium-consumer/",
    };
  if (!d.selection && name === "Calcium carbonate" && id === "reflux")
    return {
      role: "Heartburn relief",
      text: "In an antacid formulation, calcium carbonate neutralizes acid in the stomach. This can relieve heartburn even though the mechanism of reflux may persist.",
      source: "https://medlineplus.gov/druginfo/meds/a601032.html",
    };
  if (!d.selection && name === "Omeprazole" && id === "ulcer")
    return {
      role: "Acid suppression",
      text: "Omeprazole reduces acid secretion by stomach cells, giving an ulcer an opportunity to heal. H. pylori eradication requires a separate combination regimen.",
      source: label("43a63143-114b-2640-e054-00144ff8d46c"),
      focus: true,
    };
  if (!d.selection && name === "Losartan" && id === "kidney")
    return {
      role: "Diabetic nephropathy",
      text: "In adults with type 2 diabetes, hypertension and proteinuric kidney disease, losartan blocks angiotensin II signaling. This can slow loss of kidney function.",
      source: label("5edb843a-66ed-4950-9ed0-393e6a5d7c99"),
    };
  if (
    !d.selection &&
    name === "Amlodipine" &&
    ["coronary", "heart", "stableAngina"].includes(id)
  )
    return {
      role: "Stable angina example",
      text: "In chronic stable angina, relaxing small arteries reduces the pressure the heart pumps against and can lower its demand for oxygen.",
      source: label("abd6a2ca-40c2-485c-bc53-db1c652505ed"),
      focus: true,
    };
  if (
    !d.selection &&
    name === "Atorvastatin" &&
    ["coronary", "heart"].includes(id)
  )
    return {
      role: "Cardiovascular risk reduction",
      text: "In coronary disease, reducing LDL cholesterol can lower the risk of further cardiovascular events. The illustration follows cholesterol processing in the liver.",
      source: label("a3c08a6d-f986-4efc-9f96-3f0e652704dc"),
    };
  if (
    key === "2677894" &&
    route === "Oral Pill" &&
    ["liver", "fattyLiver"].includes(id)
  )
    return {
      role: "Noncirrhotic steatohepatitis",
      text: "Resmetirom activates thyroid hormone receptor beta in the liver. This example concerns adults with steatohepatitis and moderate to advanced fibrosis without cirrhosis.",
      source: label("e67ea09f-a840-439c-86c8-f98585f978b2"),
    };
  if (
    d.name === "WEGOVY" &&
    route === "Injectable" &&
    ["liver", "fattyLiver"].includes(id)
  )
    return {
      role: "Noncirrhotic MASH",
      text: "This injection example concerns adults with metabolic dysfunction-associated steatohepatitis and moderate to advanced fibrosis without cirrhosis. The liver response involves more than appetite regulation.",
      source: label("ee06186f-2aa3-4990-a760-757579d8f77b"),
    };
  if (
    ((["435", "237159"].includes(key) && route === "Inhalant") ||
      (key === "435" && ["Oral Liquid", "Oral Pill"].includes(route))) &&
    ["lung", "asthma", "copd"].includes(id)
  )
    return {
      role: "Bronchospasm relief",
      text:
        d.name +
        " stimulates beta-2 receptors to relax muscle around narrowed airways. This illustrates relief of reversible airway tightening in " +
        (id === "copd"
          ? "COPD."
          : id === "asthma"
            ? "asthma."
            : "obstructive lung disease."),
      source:
        "https://medlineplus.gov/druginfo/meds/" +
        (key === "237159"
          ? "a603025"
          : route === "Inhalant"
            ? "a682145"
            : "a607004") +
        ".html",
    };
  if (
    key === "136411" &&
    id === "pah" &&
    ["REVATIO", "LIQREV"].includes(d.name)
  )
    return {
      role: "Pulmonary arterial hypertension",
      text: "Sildenafil inhibits PDE5 in pulmonary vascular smooth muscle, slowing the breakdown of cGMP. Relaxing these vessels can reduce resistance to blood flow through the lungs.",
      source:
        d.name === "REVATIO"
          ? label("f158fe10-d5dc-4432-b2c9-fc665401291b")
          : liqrevLabel,
      focus: true,
    };
  if (
    key === "136411" &&
    id === "lung" &&
    (["REVATIO", "LIQREV"].includes(d.name) ||
      ["Injectable", "Oral Liquid"].includes(route) ||
      d.selection?.product[3] === "20 MG")
  )
    return {
      role: "Pulmonary arterial hypertension",
      text: "In pulmonary arterial hypertension, sildenafil slows cGMP breakdown in pulmonary vascular smooth muscle. Relaxing these vessels can reduce resistance to blood flow through the lungs.",
      source:
        d.name === "LIQREV"
          ? liqrevLabel
          : label("f158fe10-d5dc-4432-b2c9-fc665401291b"),
    };
  if (key === "475968" && route === "Injectable") {
    const weight =
      d.name === "SAXENDA" ||
      /weight management/i.test(d.selection!.product[1]);
    if (weight && id === "obesity")
      return {
        role: "Weight management",
        text: "Liraglutide activates GLP-1 receptors involved in appetite regulation. Reduced calorie intake contributes to weight loss.",
        source: label("3946d389-0926-4f77-a708-0acb8153b143"),
        focus: true,
      };
    if (!weight && ["type2", "diabetes"].includes(id))
      return {
        role: "Type 2 diabetes",
        text: "Liraglutide activates GLP-1 receptors, helping pancreatic beta cells release insulin when glucose rises in type 2 diabetes.",
        source: label("5a9ef4ea-c76a-4d34-a604-27c5b505f5a4"),
        focus: true,
      };
  }
  if (
    key === "1363268" &&
    /capsule/i.test(d.selection!.product[1]) &&
    ["mtc", "thyroid"].includes(id)
  )
    return {
      role: "Progressive metastatic disease",
      text: "The cabozantinib capsule example concerns progressive metastatic medullary thyroid cancer. Blocking receptor kinases can disrupt tumor growth signals. History alone does not establish active disease.",
      source: label("1a0c3bea-c87b-4d25-bb44-5f0174da6b34"),
    };
  if (key === "1364430" && route.startsWith("Oral Suspension") && id === "clot")
    return {
      role: "Pediatric VTE label",
      text: "The apixaban suspension forms have a pediatric venous thromboembolism use after initial anticoagulation. Factor Xa inhibition limits thrombin formation. The adult avatar cannot model pediatric dosing.",
      source: label("a454cd24-0c6d-46e8-b1e4-197388606175"),
    };
  if (key === "2621880" && ["type1", "diabetes"].includes(id))
    return {
      role: "Type 1 diabetes progression",
      text: "Teplizumab binds CD3 on T cells. In eligible patients with stage 2 type 1 diabetes, this immune pathway can delay progression to symptomatic stage 3 disease.",
      source: label("e8a39a5f-139c-4510-9777-71cbb00138fa"),
    };
  if (
    key === "6901" &&
    id === "adhd" &&
    (route.startsWith("Oral") || ["Chewable", "Transdermal"].includes(route))
  )
    return {
      role: "ADHD example",
      text: "Methylphenidate slows dopamine and norepinephrine reuptake in the brain. The link between these changes and the clinical response in ADHD is complex.",
      source: "https://medlineplus.gov/druginfo/meds/a682188.html",
    };
  if (d.name === "KAPVAY XR" && id === "adhd")
    return {
      role: "ADHD example",
      text: "Extended-release clonidine activates central alpha-2 adrenergic receptors. How this action affects ADHD symptoms is incompletely understood.",
      source: label("aa7700e2-ae5d-44c4-a609-76de19c705a7"),
    };
  if (
    key === "36437" &&
    route === "Oral Liquid" &&
    Object.hasOwn(uses.Sertraline, id === "depression" ? "majorDepression" : id)
  )
    return {
      role: "Sertraline oral solution",
      text: uses.Sertraline[id === "depression" ? "majorDepression" : id],
      source: label("f5da1754-2aed-4777-ad2e-593ee43e6e86"),
      focus: true,
    };
  if (id === "prediabetes" && name === "Metformin")
    return {
      role: "Prevention study",
      text: "The Diabetes Prevention Program studied metformin in adults at high risk. Reducing liver glucose output can help delay progression to type 2 diabetes. This is a prevention example.",
      source: "https://www.ncbi.nlm.nih.gov/books/NBK619261/",
    };
  if (
    id === "gestational" &&
    (d.name === "Insulin" ||
      (route === "Injectable" &&
        ["253182", "1605101", "51428", "86009", "274783", "139825"].includes(
          key,
        )))
  )
    return {
      role: "Insulin class example",
      text: "Insulin helps muscle and fat take up glucose when pregnancy increases insulin requirements. This is a class example. It cannot establish the suitability of an individual formulation in pregnancy.",
      source:
        "https://www.niddk.nih.gov/health-information/diabetes/overview/what-is-diabetes/gestational/management-treatment",
    };
  if (
    id === "longQT" &&
    ["7226", "8787"].includes(key) &&
    route === "Oral Pill"
  )
    return {
      role: "Inherited long QT",
      text: "In selected inherited forms of long QT syndrome, beta blockade can blunt the heart’s response to adrenaline and reduce the risk of triggered arrhythmias. This example does not cover acquired QT prolongation.",
      source: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8301722/",
    };
  if (
    id === "obstruction" &&
    key === "7617" &&
    route === "Injectable" &&
    /MG\/ML/i.test(d.selection!.product[1])
  )
    return {
      role: "Palliative symptom relief",
      text: "In selected cases of malignant bowel obstruction, short-acting octreotide reduces digestive secretions and may ease vomiting. The blockage remains. This example concerns specialist palliative care.",
      source:
        "https://www.cancer.gov/about-cancer/treatment/side-effects/constipation/gi-complications-hp-pdq",
    };
  if (id === "spleen" && key === "1193326" && route === "Oral Pill")
    return {
      role: "Myelofibrosis complication",
      text: "In myelofibrosis, blood cell production outside the marrow can enlarge the spleen. Ruxolitinib inhibits JAK signaling and can reduce spleen size in this specific setting.",
      source:
        "https://www.cancer.gov/types/myeloproliferative/hp/myeloproliferative-neoplasms-treatment",
    };
}

type Link = { text: string; source: string; role: string; focus?: boolean };
type ProductIndex = Record<string, Record<string, number[]>>;
const products: ProductIndex = index.products;
const sources: string[][] = index.sources;
const equivalents: Record<string, string> = index.equivalents;
const catalog = new Map(conditions.map((c) => [c.id, c]));
const byGuide = new Map(drugs.map((d) => [d.name, d]));
const insulin = new Set([
  "51428",
  "86009",
  "139825",
  "253182",
  "274783",
  "314684",
  "352385",
  "400008",
  "1605101",
  "1670007",
  "2740394",
  "2754142",
]);
function scopedUse(d: Drug, id: string): Link | undefined {
  const context = clinicalContext(d, id);
  if (context) return context;
  const guided = teachingUse(d, id);
  if (guided) return { ...guided, role: "Reference example", focus: true };
  if (id === "diabetes" && teachingName(d) === "Insulin")
    return {
      role: "Insulin class example",
      text: "Insulin signals muscle and fat to take up glucose and helps limit glucose release from the liver. The specific role of replacement insulin depends on the diabetes type.",
      source: byGuide.get("Insulin")!.source,
    };
  if (
    ["type1", "type2", "diabetes"].includes(id) &&
    d.selection &&
    ids(d).every((i) => insulin.has(i)) &&
    ids(d).length &&
    ["Injectable", "Inhalant"].includes(deliveryRoute(d)) &&
    !["2740394", "2754142"].includes(ids(d)[0])
  ) {
    return {
      role: "Insulin class example",
      text:
        id === "diabetes"
          ? "Insulin helps move glucose into responsive tissues. Different formulations have different time courses."
          : uses.Insulin[id],
      source: byGuide.get("Insulin")!.source,
    };
  }
  const code = d.selection?.product[0];
  const refCode = code && equivalents[code];
  const hit = code && products[refCode || code]?.[id];
  if (
    hit &&
    !(
      ["WEGOVY", "ZEPBOUND", "SAXENDA"].includes(d.name) &&
      ["type2", "diabetes"].includes(id)
    )
  ) {
    const [scope, source] = hit;
    const [set, version] = sources[source];
    return {
      role: (refCode ? "Matching formulation v" : "Product label v") + version,
      text:
        (refCode
          ? "A reference formulation with the same ingredients, route and strength has a labeled use involving "
          : "The label for " + d.name + " describes ") +
        index.scopes[scope] +
        ".",
      source: label(set),
    };
  }
  const specific: Record<string, string[]> = {
    diabetes: ["type2", "type1"],
    depression: ["majorDepression"],
    dementia: ["alzheimer"],
    thyroid: ["hypothyroid"],
    heart: ["failure", "afib"],
    rhythm: ["afib"],
    clot: ["dvt", "pe"],
    arthritis: ["oa", "ra"],
    anemia: ["ironDeficiency"],
  };
  for (const subtype of specific[id] ?? []) {
    const example = teachingUse(d, subtype);
    if (example)
      return { ...example, role: "Example, " + catalog.get(subtype)!.name };
  }
}

export function indication(d: Drug, id?: string) {
  if (!id || !catalog.has(id)) return;
  const result = scopedUse(d, id);
  if (result) return { ...result, condition: catalog.get(id)! };
}

// Index every eligible formulation under every applicable diagnosis. A brand
// or a strength with no matching evidence must never displace another one.
const directoryCache = new WeakMap<
  LibraryData,
  Map<boolean, ReturnType<typeof collect>>
>();
function collect(library: LibraryData | undefined, advanced: boolean) {
  const all: Drug[] = [...drugs];
  if (library) {
    for (const term of library.terms) {
      for (const form of [...term[3]].sort((a, b) =>
        a[3].localeCompare(b[3], "en", { numeric: true }),
      ))
        all.push(directoryDrug(term, form));
    }
  }
  const ordered = orderDrugs(all, advanced);
  const linked = new Map<string, Drug[]>();
  const eligible: Drug[] = [];
  const relatedKeys = new Set([
    "2677894",
    "435",
    "237159",
    "136411",
    "475968",
    "1363268",
    "1364430",
    "2621880",
    "6901",
    "36437",
    "2599",
    "7226",
    "8787",
    "7617",
    "1193326",
    ...insulin,
  ]);
  for (const d of ordered) {
    const code = d.selection?.product[0];
    const possible =
      !code ||
      d.name === "KAPVAY XR" ||
      teachingName(d) ||
      ids(d).some((i) => relatedKeys.has(i))
        ? catalog.keys()
        : Object.keys(products[equivalents[code] ?? code] ?? {});
    let included = false;
    for (const id of possible) {
      if (!indication(d, id)) continue;
      if (!linked.has(id)) linked.set(id, []);
      linked.get(id)!.push(d);
      included = true;
    }
    if (included) eligible.push(d);
  }
  return { all: ordered, linked, eligible };
}
export function diagnosisDirectory(
  library: LibraryData | undefined,
  advanced: boolean,
) {
  if (!library) return collect(undefined, advanced);
  let cache = directoryCache.get(library);
  if (!cache) directoryCache.set(library, (cache = new Map()));
  if (!cache.has(advanced)) cache.set(advanced, collect(library, advanced));
  return cache.get(advanced)!;
}
export function diagnosisExamples(
  library: LibraryData | undefined,
  advanced: boolean,
  id?: string,
) {
  const directory = diagnosisDirectory(library, advanced);
  return id ? (directory.linked.get(id) ?? []) : directory.eligible;
}
