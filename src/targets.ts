import { corticosteroid, labelSite, systemicNSAID } from "./labelSites.ts";
import drugs, { label, type Drug } from "./science.ts";
import {
  siteExample,
  molecularExample,
  type Diagram,
  type RegionSite,
  type Mechanism,
} from "./targetSites.ts";
import {
  routeView,
  activeNames,
  ids,
  rxIds,
  type LibraryData,
} from "./atlas.ts";
import {
  deliveryRoute,
  insulinPair,
  peptideName,
  selectableSite,
} from "./delivery.ts";
import type { AtlasPart } from "./scene/anatomy.ts";

// One product-linked SPL revision. Empty fields mean no suitable short excerpt.
export type ActionData = {
  shared?: Record<number, true>;
  sites?: Record<string, string>;
  paths?: Record<string, string[]>;
  index: Record<string, number>;
  groups: [
    setId: string,
    version: string,
    sections: number,
    mechanism: string,
    kinetics: string,
    dynamics: string,
    purpose: string,
  ][];
};
export type ActiveDrug = {
  names: string;
  where: string;
  target: string;
  effect: string;
  // Only an anatomical example can have a pin. A response site and a
  // disease origin describe different things from a drug binding site.
  scope?:
    | "multi-tissue"
    | "indication"
    | "origin"
    | "response"
    | "unranked"
    | "uncertain";
  organ?: AtlasPart;
  region?: RegionSite;
  diagram?: Diagram;
  records?: Mechanism[];
  penile?: boolean;
  className?: string;
  componentSites?: {
    name: string;
    site: string;
    target: string;
    organ?: AtlasPart;
  }[];
  partial?: boolean;
  details?: {
    terms: string;
    sections: string;
    shared?: boolean;
    uncertain?: boolean;
    excerpt?: string;
    mechanism?: string;
    source?: string;
    version?: string;
  };
  level:
    | "Mechanism"
    | "Example"
    | "Research"
    | "Label excerpt"
    | "Class only"
    | "Limited";
  source: string;
  citation: string;
};
export const viagraLabel = "d905dc8d-917f-4ea3-a4ee-a1ecf6967d4e";
export function viagra(d: Drug) {
  return d.selection
    ? d.selection.display === "VIAGRA (Oral Pill)" && ids(d).join() === "136411"
    : d.name === "Sildenafil";
}
type Action = Pick<
  ActiveDrug,
  | "target"
  | "where"
  | "effect"
  | "organ"
  | "penile"
  | "region"
  | "diagram"
  | "scope"
> & { source?: string };
function action(
  target: string,
  where: string,
  effect: string,
  organ?: AtlasPart,
): Action {
  return { target, where, effect, organ };
}
// These are example sites of action. Clearance organs, adverse effects and
// enzyme interactions must never silently become destinations.
const serotonin = action(
  "Serotonin transporter",
  "Nerve terminals in the brain",
  "Blocks serotonin reuptake, leaving more serotonin available between nerve cells.",
  "Brain",
);
const examples: Record<string, Action> = {
  Acetaminophen: {
    ...action(
      "Pain and temperature signals",
      "Brain and spinal cord",
      "Eases pain and reduces fever. The precise mechanism is still being studied.",
      "Brain",
    ),
    source: "https://www.ncbi.nlm.nih.gov/books/NBK482369/",
  },
  Ibuprofen: {
    ...systemicNSAID,
    effect:
      "Ibuprofen reduces the production of prostaglandins. This can relieve pain, reduce inflammation and bring down a fever.",
    source: "https://medlineplus.gov/druginfo/meds/a682159.html",
  },
  Metformin: action(
    "Glucose production",
    "Liver and other tissues",
    "Reduces glucose output from the liver and improves the response to insulin.",
    "Liver",
  ),
  Glipizide: action(
    "Insulin release",
    "Beta cells in the pancreas",
    "Stimulates cells that make insulin to release more of it.",
    "Pancreas",
  ),
  "Adderall XR": action(
    "Dopamine and norepinephrine signaling",
    "Brain",
    "Changes how these chemical messengers are released and taken back up by nerve cells.",
    "Brain",
  ),
  Sertraline: serotonin,
  Escitalopram: serotonin,
  Atorvastatin: action(
    "HMG-CoA reductase",
    "Liver cells",
    "Slows cholesterol production and helps the liver remove LDL from the blood.",
    "Liver",
  ),
  Amlodipine: action(
    "Calcium channels",
    "Arterial smooth muscle",
    "Relaxes vessel walls, reducing resistance to blood flow.",
    "Arteries",
  ),
  Cetirizine: {
    region: "Nose",
    diagram: "lining",
    ...action(
      "Histamine H1 receptors",
      "Nasal lining · allergy example",
      "Blocks histamine signals involved in itching, sneezing and a runny nose.",
    ),
  },
  Omeprazole: action(
    "Proton pumps",
    "Acid-producing cells in the stomach",
    "Blocks the final step of stomach acid secretion.",
    "Stomach",
  ),
  Fluconazole: action(
    "Fungal sterol synthesis",
    "Susceptible fungi at the infection site",
    "Disrupts production of a building block of fungal cell membranes.",
  ),
  "Calcium carbonate": action(
    "Acid neutralization · antacid use",
    "Stomach contents",
    "In an antacid formulation, calcium carbonate reacts with stomach acid.",
    "Stomach",
  ),
  Insulin: action(
    "Insulin receptors",
    "Muscle, fat and liver",
    "Helps muscle and fat take up glucose and reduces glucose output from the liver.",
    "Liver",
  ),
  Lisinopril: action(
    "Angiotensin-converting enzyme",
    "Circulation and vascular tissues",
    "Less angiotensin II forms, helping blood vessels relax.",
    "Arteries",
  ),
  Losartan: action(
    "Angiotensin II type 1 receptors",
    "Blood vessels and other tissues",
    "Blocks a signal that normally narrows blood vessels.",
    "Arteries",
  ),
  Apixaban: {
    region: "Circulation",
    ...action(
      "Factor Xa",
      "Blood and the clotting system",
      "Inhibits a step in thrombin formation and reduces clot formation.",
    ),
  },
  Donepezil: action(
    "Acetylcholinesterase",
    "Nerve connections in the brain",
    "Slows the breakdown of acetylcholine, a chemical messenger.",
    "Brain",
  ),
};
const oral = new Map(
  drugs
    .filter(
      (d) =>
        rxIds[d.name]?.length === 1 &&
        examples[d.name] &&
        d.name !== "Calcium carbonate",
    )
    .map((d) => [rxIds[d.name][0], d]),
);

function specific(d: Drug): Action | undefined {
  const peptide = peptideName(d);
  if (peptide === "Retatrutide")
    return action(
      "GLP-1, GIP and glucagon receptors",
      "Pancreas and liver, among other tissues",
      "Investigational. Effects on insulin signaling, glucose production and appetite are under study.",
      "Pancreas",
    );
  // Paired insulins have two distinct component stages below.
  if (insulinPair(d)) return;
  if (peptide)
    return action(
      peptide === "Tirzepatide" ? "GIP and GLP-1 receptors" : "GLP-1 receptors",
      "Pancreatic beta cells, among other sites",
      "Helps release insulin as glucose rises. Signaling can also slow stomach emptying.",
      "Pancreas",
    );
  if (selectableSite(d)) return examples.Insulin;
  if (viagra(d) || (ids(d).join() === "136411" && d.name === "VYBRIQUE"))
    return {
      ...action(
        "PDE5 enzyme",
        "Penis · erectile tissue (corpora cavernosa)",
        "Sildenafil circulates throughout the body. During sexual stimulation, it slows cGMP breakdown here, relaxing smooth muscle and increasing blood flow.",
      ),
      penile: true,
      source: label(
        d.name === "VYBRIQUE"
          ? "9213fec1-e0c0-4ef7-9718-d97922a3f4d8"
          : viagraLabel,
      ),
    };
  if (!d.selection) {
    // Guided examples bypass the directory loop. Use the same sourced
    // tissue view as the corresponding oral ingredient where applicable.
    const name = d.name.toLowerCase();
    return siteExample(name, "Oral Pill", true, [name], []) ?? examples[d.name];
  }
  const key = ids(d).join();
  if (key === "136411" && d.name === "LIQREV")
    return {
      ...action(
        "PDE5 enzyme",
        "Blood vessels in the lungs",
        "Helps pulmonary blood vessels relax, reducing resistance to blood flow.",
        "Lungs",
      ),
      source: label("3bb9363e-b28d-4019-8aae-539233dca214"),
    };
  if (key === "136411") {
    if (d.name === "REVATIO")
      return {
        ...action(
          "PDE5 enzyme",
          "Blood vessels in the lungs",
          "Relaxes pulmonary vascular smooth muscle, reducing resistance to blood flow through the lungs.",
          "Lungs",
        ),
        source: label("f158fe10-d5dc-4432-b2c9-fc665401291b"),
      };
    return {
      ...action(
        "PDE5 enzyme",
        "Varies by indication",
        "Sildenafil can relax smooth muscle in different tissues. Choose Viagra or Revatio to see a specific example.",
      ),
      source: label(viagraLabel),
    };
  }
}

// Apply an example only to the named active and supported route. Class
// metadata by itself never controls the camera. Keep the representative
// source distinct from the exact product's own label.
const guideSource = (name: string) =>
  drugs.find((d) => d.name === name)!.source;
const asExample = (name: string): Action => ({
  ...examples[name],
  source: examples[name].source ?? guideSource(name),
});
const families = new Map<string, Action>();
function group(names: string, example: Action, reference: string) {
  for (const name of names.split("|"))
    families.set(name, { ...example, source: reference });
}
group(
  "prednisone|prednisolone|dexamethasone|methylprednisolone",
  corticosteroid,
  label("f02ffa5a-1292-4ec9-bb54-e2cd2db4be74"),
);
group(
  "naproxen|indomethacin|meloxicam|diclofenac|celecoxib|etodolac|sulindac|ketoprofen|nabumetone|oxaprozin|piroxicam|flurbiprofen|fenoprofen|tolmetin|meclofenamate",
  systemicNSAID,
  "https://www.ncbi.nlm.nih.gov/books/NBK526006/",
);
group(
  "rosuvastatin|fluvastatin|simvastatin|lovastatin|pitavastatin|pravastatin",
  examples.Atorvastatin,
  label("989dffcf-0254-439d-9f3f-3b0e9d32de0a"),
);
group(
  "citalopram|fluoxetine|paroxetine|fluvoxamine",
  serotonin,
  guideSource("Sertraline"),
);
group(
  "esomeprazole|rabeprazole|lansoprazole|pantoprazole|dexlansoprazole",
  examples.Omeprazole,
  label("6814cd6d-fbb7-4504-8c01-45b31df7b566"),
);
group(
  "nifedipine|isradipine|nisoldipine|felodipine|nicardipine",
  examples.Amlodipine,
  guideSource("Amlodipine"),
);
group(
  "olmesartan|azilsartan|irbesartan|candesartan|valsartan|telmisartan",
  examples.Losartan,
  guideSource("Losartan"),
);
group(
  "captopril|ramipril|trandolapril|quinapril|perindopril|fosinopril|enalapril|benazepril",
  examples.Lisinopril,
  guideSource("Lisinopril"),
);
group("rivaroxaban|edoxaban", examples.Apixaban, guideSource("Apixaban"));
group(
  "methylphenidate|dexmethylphenidate",
  action(
    "Dopamine and norepinephrine transport",
    "Nerve connections in the brain",
    "Blocks reuptake of these messengers at nerve terminals.",
    "Brain",
  ),
  label("35be77db-fbe3-487e-a220-a08a11aaec28"),
);
group(
  "hydrochlorothiazide|chlorothiazide",
  action(
    "Salt reabsorption",
    "Distal kidney tubules",
    "Less sodium and chloride return to the blood. More salt and water leave in urine.",
    "Kidneys",
  ),
  label("71691ccf-0ed9-4a14-8da6-7ab9b9698f52"),
);
group(
  "furosemide",
  action(
    "Salt reabsorption",
    "Kidney tubules, including the loop of Henle",
    "Reduces sodium and chloride uptake, increasing urine output.",
    "Kidneys",
  ),
  label("4bd1b15e-354e-051f-e063-6294a90a3f3b"),
);
group(
  "dapagliflozin|empagliflozin|canagliflozin|ertugliflozin|bexagliflozin",
  action(
    "SGLT2 transporters",
    "Proximal kidney tubules",
    "Less filtered glucose returns to the blood. More glucose leaves in urine.",
    "Kidneys",
  ),
  label("ac3370ae-7057-48e7-9e04-9fb406baf81c"),
);
function component(id: string, name: string, route: string) {
  if (name === "acetaminophen" && ["Injectable", "Rectal"].includes(route))
    return asExample("Acetaminophen");
  if (route === "Oral Pill" || route === "Oral Liquid") {
    const g = oral.get(id);
    if (g) return asExample(g.name);
    return families.get(name);
  }
  if (
    route === "Injectable" &&
    [
      "insulin glargine",
      "insulin lispro",
      "insulin degludec",
      "insulin detemir",
      "insulin aspart",
    ].includes(name)
  )
    return asExample("Insulin");
  if (
    route === "Inhalant" &&
    [
      "levalbuterol",
      "formoterol",
      "vilanterol",
      "olodaterol",
      "salmeterol",
      "arformoterol",
      "albuterol",
    ].includes(name)
  )
    return {
      ...action(
        "Beta-2 adrenergic receptors",
        "Smooth muscle around the airways",
        "Relaxes bronchial smooth muscle, opening the airways.",
        "Airways",
      ),
      source: label("081b7bbb-6692-4512-b135-863b73bf30a5"),
    };
  if (
    [
      "budesonide",
      "fluticasone",
      "mometasone",
      "beclomethasone",
      "triamcinolone",
      "hydrocortisone",
      "betamethasone",
      "clobetasol",
      "desonide",
      "fluocinonide",
    ].includes(name)
  ) {
    if (route === "Inhalant")
      return {
        ...action(
          "Inflammatory signaling",
          "Lining of the airways",
          "This corticosteroid can reduce airway inflammation.",
          "Airways",
        ),
        source: label("a645756c-c692-4bc6-a858-7e7e249561bd"),
      };
    if (route === "Topical")
      return {
        ...action(
          "Inflammatory signaling",
          "Treated area of skin",
          "A topical corticosteroid can reduce local inflammation and itching.",
        ),
        region: "Skin" as const,
        diagram: "skin" as const,
        source: label("20c1234b-6749-422d-9420-9d5a98f5f30a"),
      };
    if (route.startsWith("Nasal"))
      return {
        ...action(
          "Inflammatory signaling",
          "Nasal lining",
          "A nasal corticosteroid can reduce local inflammation.",
        ),
        region: "Nose" as const,
        diagram: "lining" as const,
        source: label("4916301d-bcc8-4cd1-86b4-7bf0aecfbf68"),
      };
  }
}

const sectionNames = [
  "Mechanism",
  "Pharmacokinetics",
  "Pharmacodynamics",
  "Clinical pharmacology",
  "Interactions",
  "Contraindications",
  "Indications",
  "Purpose",
];
// A verbatim sentence can still be a poor explanation (a study design,
// an animal observation or a reference to a missing table). Keep the link
// to the original label without turning that sentence into a chapter.
export function forPlayback(text?: string) {
  if (
    !text ||
    /\b(?:stud(?:y|ies|ied)|trials?|volunteers?|subjects?|animals?|preclinical|nonclinical|in vitro|ex vivo|mice|rats?|rabbits?|dogs?|monkeys|murine|mouse|below|above|following table|as follows|described elsewhere|figure|section|bioequivalen\w*|confidence interval)\b|\.{2,}|\b([a-z]{4,})\s+\1\b/i.test(
      text,
    )
  )
    return;
  return text;
}
function transportExcerpt(text?: string) {
  const line = forPlayback(text);
  if (
    line &&
    /\b(?:absorb\w*|absorption|distribut\w*|bioavailability|metaboli\w*|excret\w*|eliminat\w*|clearance|bind\w*|bound|half-life|peak|concentrations?)\b/i.test(
      line,
    ) &&
    !/\b(?:unknown|not (?:well )?(?:known|established|determined|characterized)|evaluated|measured|assessed|investigated)\b/i.test(
      line,
    )
  )
    return line;
}

export function activeDrug(d: Drug, lib?: LibraryData) {
  const code = d.selection?.product[0];
  const names =
    (lib && code && activeNames(d, lib).join(" + ")) ||
    (d.name === "Adderall XR" ? "Amphetamine + dextroamphetamine" : d.name);
  const data = lib?.actions;
  const group = code && data ? data.index[code] : undefined;
  const linked = group !== undefined ? data?.groups[group] : undefined;
  // A kit may share a label with every drug inside it. Preserve the link,
  // but don't use that label to infer one component's action or movement.
  const shared = group !== undefined && data?.shared?.[group];
  const row = shared ? undefined : linked;
  const paths = code && row ? (data?.paths?.[code] ?? []) : [];
  const ref = row
    ? { source: label(row[0]), citation: "DailyMed · v" + row[1] }
    : undefined;
  const classes =
    code && lib && !shared
      ? (lib.classes.byProduct[code] ?? []).map(([n]) => lib.classes.rows[n])
      : [];
  const purpose = forPlayback(row?.[6]);
  const mechanism = forPlayback(row?.[3]);
  const exact = specific(d);
  const components: ActiveDrug[] = [];
  if (!exact && lib && d.selection) {
    const ingredients = ids(d).map((id) => lib.ingredients[id].toLowerCase());
    const swallowed = routeView(d.selection) === "Digestive tract";
    for (const id of ids(d)) {
      const name = lib.ingredients[id].toLowerCase();
      const records = lib.mechanisms?.[id];
      const context =
        ref && code && ingredients.length === 1
          ? labelSite(lib.actions?.sites?.[code], d.selection.route)
          : undefined;
      if (context && ref) {
        components.push({
          ...context,
          ...ref,
          names: name,
          level: "Example",
          records,
        });
        continue;
      }
      const tadalafil =
        name === "tadalafil" && d.name === "CIALIS"
          ? {
              ...action(
                "PDE5 enzyme",
                "Penis · erectile tissue (erectile dysfunction example)",
                "During sexual stimulation, slowing cGMP breakdown helps smooth muscle relax and increases blood flow. Other uses involve different tissues.",
              ),
              penile: true,
              source: label("e899da81-a28e-4a7e-a0e6-ed6d557c0bcd"),
            }
          : name === "tadalafil" &&
              ["ADCIRCA", "ALYQ", "TADLIQ", "OPSYNVI"].includes(d.name)
            ? {
                ...action(
                  "PDE5 enzyme",
                  "Blood vessels in the lungs",
                  "Helps pulmonary blood vessels relax, reducing resistance to blood flow.",
                  "Lungs",
                ),
                source: label("ff61b237-be8e-461b-8114-78c52a8ad0ae"),
              }
            : undefined;
      const item =
        tadalafil ??
        siteExample(name, d.selection.route, swallowed, ingredients, paths) ??
        component(id, name, swallowed ? "Oral Pill" : d.selection.route);

      if (item?.source)
        components.push({
          ...item,
          source: item.source,
          names: name,
          level: "Example",
          citation: "Reference example",
        });
      else if (records?.length) {
        const molecular = molecularExample(name, records);
        if (
          d.selection.route === "Ophthalmic" &&
          (molecular.diagram === "wall" || molecular.diagram === "bacterium") &&
          [
            "gentamicin",
            "azithromycin",
            "erythromycin",
            "sulfacetamide",
            "tobramycin",
            "neomycin",
            "polymyxin b",
          ].includes(name)
        ) {
          molecular.level = "Example";
          molecular.scope = "indication";
          molecular.citation = "Eye infection example";
          molecular.source = label("b119bfa5-33b0-84eb-e053-2995a90a2cad");
          molecular.region = "Eye";
          molecular.where = "Susceptible bacteria at an eye infection site";
        }
        components.push(molecular);
      }
    }
  }
  let target: ActiveDrug;
  if (exact) {
    target = {
      names,
      ...exact,
      source: exact.source ?? ref?.source ?? d.source,
      citation: exact.source
        ? "Reference"
        : (ref?.citation ?? (code ? "Find label" : "Reference")),
      level: d.category === "Investigational" ? "Research" : "Example",
    };
  } else if (components.length === 1 && ids(d).length === 1) {
    target = components.pop()!;
  } else {
    const terms = [...new Set(classes.flatMap((r) => r[3]))];
    const effects = [...new Set(classes.flatMap((r) => r[5]))];
    const excerpt = purpose || mechanism || forPlayback(row?.[5]);
    const combination = components.length > 0;
    const mapped = combination && components.length === ids(d).length;
    target = {
      names,
      level: mapped
        ? components.some((c) => c.level === "Mechanism")
          ? "Mechanism"
          : "Example"
        : excerpt
          ? "Label excerpt"
          : terms.length || effects.length
            ? "Class only"
            : "Limited",
      className: terms.length ? terms.join(" / ") : undefined,
      partial: combination && !mapped,
      componentSites: combination
        ? components.map((item) => ({
            name: item.names,
            site: item.where,
            organ: item.organ,
            target: item.target,
          }))
        : undefined,
      target: mapped
        ? "Multiple targets"
        : combination
          ? "Partially mapped"
          : "Specific target unconfirmed",
      where: mapped
        ? "See individual drug views"
        : combination
          ? "Some sites unconfirmed"
          : "No verified site mapped",
      effect: excerpt
        ? (purpose === excerpt ? "Label purpose · " : "") + "“" + excerpt + "”"
        : effects.length
          ? "Indexed effects include " +
            effects.join(", ") +
            ". This does not predict your response."
          : combination
            ? "Each active drug may act at a different site. See the individual examples in the timeline."
            : "The route shows how this product is used. Its specific site and effect haven’t been mapped here.",
      source: ref?.source ?? d.source,
      citation: ref?.citation ?? "Find label",
    };
  }
  // An interaction in a compound database cannot resolve an explicitly
  // unknown clinical mechanism for this product or indication.
  const uncertain =
    !!mechanism &&
    ids(d).length === 1 &&
    /\bmechanism/i.test(mechanism) &&
    /\b(?:unknown|unclear|uncertain|not (?:fully |completely |well )?(?:known|understood|established|elucidated))\b/i.test(
      mechanism,
    );
  if (uncertain && target.level === "Mechanism" && ref) {
    target = {
      ...target,
      ...ref,
      scope: "uncertain",
      target: "Clinical mechanism uncertain",
      where: "No specific site established here",
      effect: "“" + mechanism + "”",
      diagram: undefined,
    };
  }
  for (const item of [target, ...components])
    if (item.target === "Factor Xa") item.diagram = "plasma";
  const terms = [...new Set(classes.flatMap((c) => c[4]))].join(" · ");
  const sections = row
    ? sectionNames.filter((_, i) => row[2] & (1 << i)).join(", ")
    : "";
  if (terms || sections || linked)
    target.details = {
      shared,
      uncertain,
      terms,
      mechanism,
      excerpt: [mechanism, purpose, forPlayback(row?.[5])].find(
        (line) => line && !target.effect.includes(line),
      ),
      sections,
      source: linked && label(linked[0]),
      version: linked?.[1],
    };
  return {
    target,
    components,
    kinetics: transportExcerpt(row?.[4]),
    ref,
    paths,
  };
}
