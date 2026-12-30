import {
  haloperidolForm,
  haloperidolDepot,
  haloperidolImmediate,
} from "./indications.ts";
import type { Stage } from "./journey.ts";
import type { Drug } from "./science.ts";
import type { ActiveDrug } from "./targets.ts";
import type { Diagram } from "./targetSites.ts";
import { diagramFor, nuclearReceptor } from "./targetSites.ts";

type Ref = NonNullable<Stage["reference"]>;
const routeGuide = {
  citation: "MSD Manual",
  source:
    "https://www.msdmanuals.com/home/drugs/administration-and-kinetics-of-drugs/drug-administration",
};
const absorptionGuide = {
  citation: "MSD Manual",
  source:
    "https://www.msdmanuals.com/professional/clinical-pharmacology/pharmacokinetics/drug-bioavailability",
};
const distributionGuide = {
  citation: "Distribution example",
  source:
    "https://www.msdmanuals.com/home/drugs/administration-and-kinetics-of-drugs/drug-distribution-within-the-body",
};

// A remote anatomical example can illustrate the journey of an absorbed
// fraction without claiming product-specific uptake. A mechanism alone or
// an action in the gut doesn't establish systemic exposure.
export function remoteOralExample(targets: ActiveDrug[]) {
  const remote = targets.some(
    (t) =>
      t.scope === "multi-tissue" ||
      t.penile ||
      (t.organ && !["Stomach", "Intestines"].includes(t.organ)) ||
      (t.region && !["Mouth", "Throat", "Colon", "Rectum"].includes(t.region)),
  );
  return remote ? distributionGuide : undefined;
}

export function portalPass(): Stage {
  return {
    title: "Liver",
    organ: "Liver",
    seconds: 8,
    caption:
      "Blood from the intestine flows through the portal vein to the liver. Some drugs are changed here before reaching the wider circulation.",
    reference: absorptionGuide,
  };
}

const injections: Record<
  string,
  Pick<Stage, "title" | "caption" | "interior" | "diagram" | "route" | "phase">
> = {
  iv: {
    title: "Into a vein",
    phase: "distribution",
    interior: "vessel",
    caption:
      "With intravenous delivery the drug enters venous blood directly. There is no separate step of absorption through the intestine.",
  },
  sc: {
    title: "Beneath the skin",
    interior: "depot",
    caption:
      "Subcutaneous delivery places the drug in tissue under the skin. Blood capillaries or lymphatic vessels can carry it away. No specific injection site is assumed.",
  },
  im: {
    title: "Into muscle",
    diagram: "muscle",
    caption:
      "Intramuscular delivery places the product between muscle fibers. Local blood flow and formulation can influence how quickly material leaves the tissue.",
  },
  vitreous: {
    title: "Inside the eye",
    route: "Eye",
    diagram: "eye",
    caption:
      "Intravitreal delivery places the product in the gel-filled cavity behind the lens, close to the retina.",
  },
  joint: {
    title: "Joint space",
    interior: "suspension",
    caption:
      "The product enters a joint space. This view leaves the specific joint open.",
  },
  spinal: {
    title: "Spinal fluid",
    interior: "suspension",
    caption:
      "Intrathecal delivery places the product into the fluid around the spinal cord.",
  },
};
const local: Partial<
  Record<NonNullable<Stage["route"]>, [string, Diagram, string]>
> = {
  Skin: [
    "Skin barrier",
    "skin",
    "The outermost layer of the skin limits what can pass through. The base of a topical product helps determine how much stays on the surface or reaches deeper tissue.",
  ],
  Nose: [
    "Nasal lining",
    "lining",
    "The nasal passage is lined with moist tissue. Some medicines act on the lining itself and others cross it into blood vessels.",
  ],
  Mouth: [
    "Oral surface",
    "lining",
    "Saliva spreads material across the mouth. Some products act on the surface, while others can pass across the moist lining.",
  ],
  Eye: [
    "Eye surface",
    "eye",
    "The tear film covers the transparent cornea. For surface treatments, blinking and drainage affect how long material stays in contact with the eye.",
  ],
  Airways: [
    "Airway lining",
    "lining",
    "The airways branch into progressively smaller passages. Particle size and airflow influence how far inhaled material travels.",
  ],
};
export function addPath(
  stages: Stage[],
  d: Drug,
  keys: string[],
  reference?: Ref,
  oralExample?: Ref,
) {
  const s = d.selection!;
  const route = stages[0].route;
  const haloperidol = haloperidolForm(d);
  if (haloperidol) {
    const depot = haloperidol === "depot";
    const reference = {
      source: depot ? haloperidolDepot : haloperidolImmediate,
      citation: depot
        ? "DailyMed. decanoate"
        : "DailyMed. haloperidol injection",
    };
    stages[0] = {
      ...injections.im,
      reference,
      seconds: 10,
      title: depot ? "Muscle depot" : "Into muscle",
      caption: depot
        ? `The ${s.product[3]} haloperidol decanoate injection leaves an oil reservoir between muscle fibers. Drug slowly leaves the oil, so blood levels rise over several days.`
        : `In this short-acting ${s.product[3]} injection, haloperidol is already dissolved in a water-based solution. It moves through fluid between muscle fibers into nearby capillaries without the slow release of the decanoate form.`,
    };
    stages.push({
      title: "Bloodstream",
      interior: "vessel",
      binding: true,
      phase: "distribution",
      seconds: 12,
      reference: {
        source: `https://www.medicines.org.uk/emc/product/${depot ? "15245" : "100592"}/smpc`,
        citation: "Haloperidol injection, distribution",
      },
      caption:
        (depot
          ? "The depot slowly replenishes circulating haloperidol. "
          : "Haloperidol enters blood from muscle. ") +
        "Most binds reversibly to plasma proteins, shown in blue. The unbound fraction can cross into the brain.",
    });
    return;
  }
  const first = keys.find((k) => Object.hasOwn(injections, k));
  if (first && (s.route === "Injectable" || s.route === "Pack") && reference) {
    stages[0] = { ...injections[first], reference, seconds: 8 };
  } else if (
    route &&
    local[route] &&
    (route !== "Eye" ||
      /solution|ointment|suspension|emulsion|gel/i.test(s.product[2]))
  ) {
    const [title, diagram, caption] = local[route];
    stages.push({
      title,
      diagram,
      route,
      caption:
        s.route === "Transdermal"
          ? "A transdermal formulation releases drug across the skin barrier. Once it reaches small blood vessels beneath that barrier it can enter circulation."
          : caption,
      seconds: 7,
      reference: routeGuide,
    });
  } else if (stages[0].interior === "passage") {
    const form = s.product[2];
    if (form.includes("Extended Release"))
      stages[1].caption =
        "This extended-release formulation is designed to release drug over time. Passage through the stomach is only part of that process.";
    else if (form.includes("Delayed Release"))
      stages[1].caption = `${d.name} is formulated to start releasing its contents later. The delay depends on the coating and formulation, not just stomach emptying.`;
    else if (s.route === "Oral Liquid")
      stages[1].caption =
        "The liquid mixes with stomach contents. Dissolved molecules and suspended particles can behave differently as the stomach empties.";
    if (keys.includes("uptake")) {
      stages[2].caption =
        "The label describes absorption or measured concentrations in blood. Villi give the intestine a large contact area. The exact site and amount absorbed can vary.";
      stages[2].reference = reference;
    }
  }
  const has = (k: string) => !!reference && keys.includes(k);
  const uptake = has("uptake") || has("binding");
  const swallowed = stages[0].interior === "passage";
  if (first !== "iv" && (uptake || (swallowed && oralExample))) {
    if (swallowed) stages.push(portalPass());
    stages.push({
      title: "Bloodstream",
      phase: "distribution",
      caption: uptake
        ? "Blood carries " +
          d.name +
          " through the circulation. As blood flows through small vessels, molecules can move between plasma and nearby tissues. The markers illustrate transport without estimating blood levels."
        : "Blood can carry absorbed molecules from the digestive tract to distant tissues. The gold markers show this pathway without estimating how much reaches the target.",
      interior: "vessel",
      seconds: 7,
      reference: uptake ? reference : oralExample,
    });
  }
}

export function showProteinBinding(stages: Stage[], d: Drug, reference: Ref) {
  const blood = stages.find((stage) => stage.interior === "vessel");
  if (!blood || blood.binding) return;
  blood.binding = true;
  blood.reference = reference;
  blood.seconds = Math.max(10, blood.seconds);
  blood.caption =
    (blood.title === "Into a vein"
      ? "This intravenous form enters blood directly. "
      : "") +
    "In the bloodstream, some " +
    d.name +
    " binds to plasma proteins. The gold markers attach to blue carriers and separate again. Free molecules can move into nearby tissues.";
}

export function addClearance(stages: Stage[], keys: string[], reference?: Ref) {
  if (!reference) return;
  if (keys.includes("liver"))
    stages.push({
      phase: "clearance",
      title: "Liver metabolism",
      organ: "Liver",
      caption:
        "The label discusses liver metabolism. Enzymes here can change a drug’s chemical structure. This view does not estimate how much is transformed.",
      reference,
      seconds: 8,
    });
  else if (keys.includes("transformation"))
    stages.push({
      phase: "clearance",
      title: "Metabolism",
      diagram: "protein",
      caption:
        "The label describes chemical transformation. Enzymes can convert a drug into metabolites whose effects may differ from the original drug.",
      reference,
      seconds: 7,
    });
  if (keys.includes("urine"))
    stages.push({
      phase: "clearance",
      title: "Urinary clearance",
      organ: "Kidneys",
      seconds: 7,
      caption:
        "The label describes urinary elimination. The kidneys can remove drug or its breakdown products. Other routes may account for much of the dose.",
      reference,
    });
}
export function targetScene(t: ActiveDrug): Partial<Stage> {
  const organ = t.organ;
  if (organ || t.penile) {
    // Keep the guided organ close-ups available when the directory supplies
    // the target. Other atlas structures use the full 3D target view.
    if (
      organ === "Brain" ||
      organ === "Heart" ||
      organ === "Liver" ||
      organ === "Kidneys" ||
      organ === "Pancreas" ||
      organ === "Stomach" ||
      organ === "Intestines" ||
      organ === "Arteries"
    )
      return { organ };
    return {};
  }
  if (t.diagram) return { diagram: t.diagram };
  if (
    t.level === "Example" &&
    !t.componentSites &&
    /receptors?|enzyme|decarboxylase|factor xa|signaling|transport|synthesis/i.test(
      t.target,
    )
  )
    return { diagram: diagramFor(t.target) };
  return { interior: "suspension" };
}
// Put evidence on the scene that demonstrates the effect. An earlier
// pass through the same organ during uptake is not a therapeutic target.
export function addTarget(
  stages: Stage[],
  t: ActiveDrug,
  combination?: ActiveDrug,
) {
  const existing = stages.find(
    (s) => s.phase === "effect" && t.organ && s.organ === t.organ && !s.target,
  );
  if (existing) {
    existing.target = t;
    existing.combination = combination;
    return;
  }
  const scene = targetScene(t);
  const site = t.penile ? "Erectile tissue" : (t.organ ?? t.region);
  const title =
    t.scope === "multi-tissue" || t.scope === "uncertain"
      ? "Active drug"
      : t.scope === "unranked" || (t.scope === "indication" && !site)
        ? "Drug actions"
        : t.scope === "origin"
          ? "Cancer origin"
          : t.scope === "response" && site
            ? (site === "Intestines"
                ? "Intestinal"
                : site === "Arteries"
                  ? "Arterial"
                  : site === "Airways"
                    ? "Airway"
                    : site) + " response"
            : (site ?? (scene.diagram ? "Molecular target" : "Active drug"));
  const repeated = stages.some((s) => s.title === title);
  const component = combination && stages.filter((s) => s.target).length + 1;

  stages.push({
    title:
      component && (!site || repeated)
        ? "Drug " + component
        : repeated
          ? title + " effect"
          : title,
    phase: "effect",
    target: t,
    combination,
    seconds: 10,
    ...scene,
    caption: t.effect,
  });
}

export function addMolecularDetail(stages: Stage[], t: ActiveDrug) {
  // A disease location or downstream response does not localize binding.
  if (t.scope === "origin" || t.scope === "response") return;
  const reference = { source: t.source, citation: t.citation };
  const organ = t.organ;
  // Only split out a close-up if it teaches a distinct transport process.
  if (!organ || t.diagram !== "channel") return;
  stages.push({
    title: "Molecular target",
    phase: "effect",
    diagram: "channel",
    highlight: organ,
    caption:
      t.target +
      ". Ion channels form selective pores through cell membranes. Changes in ion flow can alter membrane voltage and the electrical activity of the cell.",
    seconds: 9,
    reference,
  });
}

const cellSource = {
  citation: "Cell biology",
  source: "https://www.ncbi.nlm.nih.gov/books/NBK9924/",
};
const bacterialSource = {
  citation: "Medical Microbiology",
  source: "https://www.ncbi.nlm.nih.gov/books/NBK7986/",
};
const tissueChapters: Partial<Record<Diagram, [string, string, string]>> = {
  bone: [
    "Bone turnover",
    "Bone is constantly renewed. Cells called osteoclasts remove old material while osteoblasts build new bone.",
    "https://www.ncbi.nlm.nih.gov/books/NBK499863/",
  ],
  marrow: [
    "Blood cell formation",
    "Soft tissue inside bones contains developing blood cells. Different cell lineages produce red cells, white cells and platelets.",
    "https://www.cancer.gov/publications/dictionaries/cancer-terms/def/bone-marrow",
  ],
  node: [
    "Lymph circulation",
    "Immune cells move between blood, tissues and lymph nodes. Exit signals help determine which cells return to circulation.",
    "https://www.ncbi.nlm.nih.gov/books/NBK27092/",
  ],
  joint: [
    "Inside a joint",
    "The synovium lines the joint capsule. Its cells help maintain fluid that allows cartilage surfaces to glide past each other.",
    "https://www.ncbi.nlm.nih.gov/books/NBK507893/",
  ],
  nerve: [
    "Nerve signaling",
    "Nerve cells carry electrical impulses along their fibers and can pass messages to other cells at synapses.",
    "https://www.ncbi.nlm.nih.gov/books/NBK526047/",
  ],
  muscle: [
    "Muscle signaling",
    "Signals reaching a muscle cell can change how it contracts, uses energy or makes proteins.",
    "https://www.ncbi.nlm.nih.gov/books/NBK537140/",
  ],
};
export function addContext(stages: Stage[], t: ActiveDrug) {
  if (t.scope && t.scope !== "indication") return;
  const kind = t.diagram;
  const chapter = kind && tissueChapters[kind];
  if (chapter && t.region) {
    stages.push({
      title: chapter[0],
      seconds: 7,
      diagram: "surface",
      region: t.region,
      caption: chapter[1],
      reference: { source: chapter[2], citation: "Tissue anatomy" },
    });
  } else if (kind === "channel" || kind === "membrane") {
    stages.push({
      diagram: "surface",
      region: t.region,
      title: "Cell surface",
      seconds: 7,
      caption:
        t.names +
        ". " +
        t.target +
        ". " +
        (kind === "channel"
          ? "An ion channel forms a passage across a cell membrane. Changes in ion flow can affect the electrical activity of the cell."
          : /transporter/i.test(t.target)
            ? "Transport proteins move substances across cell membranes. The highlighted area shows where a transporter sits."
            : "At the surface of a responsive cell, proteins translate signals outside the cell into changes inside it."),
      reference: cellSource,
    });
  } else if (nuclearReceptor(t.target)) {
    stages.push({
      diagram: "nucleus",
      region: t.region,
      title: "Inside the cell",
      seconds: 8,
      caption:
        t.target +
        ". Signals from these receptors can change which genes the cell reads in its nucleus. This can alter the proteins the cell makes.",
      reference: cellSource,
    });
  } else if (kind === "wall" || kind === "bacterium") {
    stages.push({
      diagram: "protein",
      region: t.region,
      title: "Bacterial target",
      seconds: 7,
      caption:
        t.target +
        ". " +
        (kind === "wall"
          ? "The highlighted protein helps build a strong cell wall. Blocking it interferes with the protective layer around susceptible bacteria."
          : t.target.includes("ribosome")
            ? "Bacterial ribosomes assemble amino acids into proteins. A drug that interrupts this process can keep susceptible bacteria from growing."
            : "The highlighted machinery is a target inside susceptible bacteria. This schematic shows the target at molecular scale."),
      reference: bacterialSource,
    });
  } else if (
    t.target === "Fluid balance" ||
    t.target === "Antigens recognized by antibodies"
  ) {
    stages.push({
      interior: "vessel",
      region: t.region,
      title: "Plasma",
      seconds: 7,
      caption:
        t.names +
        ". Plasma is the liquid surrounding the blood cells. It carries large proteins throughout the circulation.",
      reference: { source: t.source, citation: t.citation },
    });
  } else if (kind === "plasma") {
    stages.push({
      interior: "vessel",
      region: t.region,
      title: "Blood clotting",
      seconds: 7,
      caption:
        t.names +
        ". " +
        t.target +
        ". Blood carries proteins involved in making a clot. A change in one of these proteins can affect the rest of the clotting process.",
      reference: { source: t.source, citation: t.citation },
    });
  }
}
