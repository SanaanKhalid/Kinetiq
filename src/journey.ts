import { describeJourney, type StoryOptions } from "./scenario.ts";
import { applyDiagnosis } from "./diagnosisActions.ts";
import {
  guidedMatch,
  tabletModel,
  ids,
  rxIds,
  routeText,
  routeView,
  type LibraryData,
  type RouteView,
} from "./atlas.ts";
import { inject, label, type Drug, type Location } from "./science.ts";

import {
  insulinPair,
  liraglutideLabel,
  peptideName,
  selectableSite,
  soliquaLabel,
  xultophyLabel,
  type Region,
} from "./delivery.ts";

import {
  addContext,
  addPath,
  showProteinBinding,
  addTarget,
  addMolecularDetail,
  portalPass,
  remoteOralExample,
  addClearance,
} from "./pathways.ts";
import type { Diagram } from "./targetSites.ts";
import type { AtlasPart } from "./scene/anatomy.ts";
import { activeDrug, type ActiveDrug } from "./targets.ts";
export type Interior =
  | "receptor"
  | "passage"
  | "gastric"
  | "villi"
  | "vessel"
  | "depot"
  | "suspension";
export type Stage = {
  binding?: boolean;
  scienceSource?: string;
  context?: { label: string; source: string; role: string };
  condition?: string;
  diagram?: Diagram;
  region?: import("./scene/targetRegions.ts").RegionSite;
  highlight?: AtlasPart;
  target?: ActiveDrug;
  combination?: ActiveDrug;
  phase?: "distribution" | "effect" | "safety" | "clearance";
  reference?: { source: string; citation: string };
  title: string;
  caption: string;
  bodyCaption?: string;
  declining?: boolean;
  seconds: number;
  interior?: Interior;
  organ?: Location;
  route?: RouteView;
  site?: Region;
};
export type Shot = { stage: Stage; progress: number };
export const journeySources = [
  [
    "Swallowing and digestion",
    "https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works",
  ],
  [
    "Routes of administration",
    "https://www.msdmanuals.com/home/drugs/administration-and-kinetics-of-drugs/drug-administration",
  ],
  [
    "Drug absorption and first pass",
    "https://www.msdmanuals.com/professional/clinical-pharmacology/pharmacokinetics/drug-absorption",
  ],
  [
    "Acetaminophen pharmacology",
    "https://www.ncbi.nlm.nih.gov/books/NBK482369/",
  ],
  [
    "Metabolism and excretion",
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC6800176/",
  ],
] as const;

function peptideStages(
  name: string,
  site: Region | undefined,
  insulin?: string,
) {
  const research = name === "Retatrutide";
  const triple = research
    ? "GLP-1, GIP and glucagon"
    : name === "Tirzepatide"
      ? "GLP-1 and GIP"
      : "GLP-1";
  const stages: Stage[] = [];
  if (site) {
    stages.push({
      title: "Injection",
      site,
      interior: "depot",
      seconds: 11,
      bodyCaption:
        !insulin && !research
          ? "The gold pulse marks the selected region. " +
            name +
            " gradually moves from tissue beneath the skin into circulation."
          : undefined,
      caption: insulin
        ? "This product combines " +
          insulin +
          " with " +
          name.toLowerCase() +
          ". Both enter tissue under the skin. Each component has its own time course."
        : research
          ? "Retatrutide is investigational. This hypothetical view of tissue beneath the skin illustrates the research route. The selected region only sets the camera."
          : "The camera dives beneath the skin into fatty tissue. Gold particles represent " +
            name.toLowerCase() +
            " gradually leaving this space and entering circulation.",
    });
  } else {
    stages.push(
      {
        title: "Swallowing",
        interior: "passage",
        seconds: 7,
        caption:
          "The esophagus moves the semaglutide tablet toward the stomach. This formulation takes a different path from an injection.",
      },
      {
        title: "Stomach",
        interior: "gastric",
        seconds: 9,
        caption:
          "As the tablet breaks apart, an ingredient called SNAC helps a small fraction of semaglutide cross the stomach lining. Most absorption happens here.",
      },
    );
  }
  let bindingText, bindingSource;
  if (name === "Semaglutide" || name === "Tirzepatide") {
    bindingText = `Most circulating ${name.toLowerCase()} binds to albumin, a blood protein.`;
  } else if (name === "Liraglutide") {
    bindingSource = insulin ? xultophyLabel : liraglutideLabel;
    bindingText = insulin
      ? "Both liraglutide and insulin degludec bind extensively to plasma proteins."
      : "Most circulating liraglutide binds to plasma proteins.";
  } else if (name === "Lixisenatide" && insulin) {
    bindingSource = soliquaLabel;
    bindingText =
      "About half of circulating lixisenatide binds to proteins. This describes the lixisenatide component, not insulin glargine.";
  }
  stages.push({
    title: "Bloodstream",
    binding: !!bindingText,
    reference: bindingSource
      ? { source: bindingSource, citation: "DailyMed, distribution" }
      : undefined,
    phase: "distribution",
    interior: "vessel",
    seconds: 8,
    caption: bindingText
      ? bindingText + " Gold particles attach to the blue carriers and separate again as they circulate."
      : "Blood carries the peptide through the body. The glowing markers show circulation without estimating the amount absorbed or the speed of uptake.",
  });
  if (name === "Insulin glargine" || insulin) {
    stages.push({
      title: "Liver",
      phase: "effect",
      organ: "Liver",
      seconds: 7,
      caption:
        "Insulin signaling reduces glucose production by the liver. The camera highlights one of several tissues involved.",
    });
    if (!insulin) return stages;
  }
  stages.push({
    title: research
      ? "Three receptors"
      : name === "Tirzepatide"
        ? "Two receptors"
        : "Receptor binding",
    interior: "receptor",
    seconds: 11,
    bodyCaption:
      name +
      " activates " +
      triple +
      " receptors. The pancreas is highlighted as one example. Choose Cinematic to see the signal at the cell membrane.",
    caption:
      name +
      " activates " +
      triple +
      " receptors. This simplified view shows a peptide binding to one receptor and triggering a signal across the cell membrane.",
  });
  if (research) {
    stages.push(
      {
        title: "Pancreas",
        phase: "effect",
        organ: "Pancreas",
        seconds: 7,
        caption:
          "Researchers are studying how retatrutide affects insulin release and glucose regulation through several signaling pathways.",
      },
      {
        title: "Liver",
        phase: "effect",
        organ: "Liver",
        seconds: 7,
        caption:
          "Glucagon receptors in the liver help regulate glucose production. This is one of the pathways researchers are investigating.",
      },
      {
        title: "Brain",
        phase: "effect",
        organ: "Brain",
        seconds: 7,
        caption:
          "Appetite regulation involves signaling between the gut and brain. This highlights a research question, without predicting an individual effect.",
      },
      {
        title: "Over time",
        phase: "clearance",
        declining: true,
        interior: "suspension",
        seconds: 7,
        caption:
          "Early studies report a half-life of about six days. The precise breakdown and elimination routes are still under study. This scene represents declining exposure only.",
      },
    );
  } else {
    stages.push(
      {
        title: "Pancreas",
        phase: "effect",
        organ: "Pancreas",
        seconds: 7,
        caption:
          "When glucose levels rise, this signaling helps pancreatic beta cells release insulin.",
      },
      {
        title: "Stomach effect",
        phase: "effect",
        organ: "Stomach",
        seconds: 7,
        caption:
          "Signals can slow the movement of stomach contents into the small intestine. This is an effect on digestion, separate from the route of entry.",
      },
    );
    if (["Semaglutide", "Tirzepatide", "Liraglutide"].includes(name))
      stages.push({
        title: "Brain",
        phase: "effect",
        organ: "Brain",
        seconds: 7,
        caption:
          "Signals involved in appetite and fullness can reduce food intake. This view highlights the brain’s role in that response.",
      });
    if (["Semaglutide", "Tirzepatide"].includes(name))
      stages.push({
        title: "Breakdown",
        phase: "clearance",
        declining: true,
        interior: "suspension",
        seconds: 7,
        caption:
          "Enzymes break down the peptide chain and its fatty side group. Breakdown products leave the body in urine and feces.",
      });
  }
  return stages;
}

export function routeJourney(drug: Drug, site: Region = "Abdomen"): Stage[] {
  const peptide = peptideName(drug);
  if (peptide || selectableSite(drug))
    return peptideStages(
      peptide ?? "Insulin glargine",
      inject(drug) ? site : undefined,
      insulinPair(drug)?.[1],
    );
  return routeStages(drug);
}

// A selected product can have several component targets, and the last
// scene can be clearance. Reports use the product evidence at the action.
export function journeyTarget(stages: Stage[]) {
  const action = stages.find((s) => s.target);
  if (!action?.target) throw new Error("Missing journey action");
  return action.combination ?? action.target;
}

const oralExamples = {
  Acetaminophen: {
    clearance:
      "The kidneys remove breakdown products from the blood. Most of the dose leaves in urine as glucuronide and sulfate conjugates.",
    reference: {
      source: "https://www.ncbi.nlm.nih.gov/books/NBK482369/",
      citation: "Acetaminophen pharmacology",
    },
  },
  Ibuprofen: {
    clearance: "The kidneys remove much of the broken-down ibuprofen in urine.",
    reference: {
      source: label("4522b794-5c93-44cd-e063-6394a90ab39a"),
      citation: "DailyMed, ibuprofen",
    },
  },
  Levothyroxine: {
    clearance:
      "The kidneys help remove thyroid hormones. Some material also leaves the body in stool.",
    reference: {
      source: label("1e11ad30-1041-4520-10b0-8f9d30d30fcc"),
      citation: "DailyMed, Synthroid",
    },
  },
};

function oralReference(drug: Drug) {
  if (drug.selection && routeView(drug.selection) !== "Digestive tract") return;
  const active = ids(drug);
  if (active.length !== 1) return;
  const name = (
    Object.keys(oralExamples) as (keyof typeof oralExamples)[]
  ).find((name) => rxIds[name][0] === active[0]);
  return name ? oralExamples[name] : undefined;
}

export function journey(
  drug: Drug,
  library?: LibraryData,
  site: Region = "Abdomen",
  options: StoryOptions = {},
): Stage[] {
  const example = tabletModel(drug)?.drug ?? drug;
  const route = routeJourney(example, site);
  const action = activeDrug(drug, library);
  if (options.diagnosis) applyDiagnosis(drug, action, options.diagnosis);
  const { target, components, kinetics, ref, paths } = action;
  const peptide = peptideName(drug);
  const directory = example.selection && !selectableSite(drug) && !peptide;
  const oral = oralReference(drug);
  const guide = guidedMatch(drug);
  // Keep secondary effects (e.g. stomach irritation) after the main action.
  // Peptide receptor and organ sequences already have a deliberate order.
  const secondary: Stage[] = [];
  const clearance: Stage[] = [];
  const stages: Stage[] = [];
  for (const stage of route) {
    if (stage.phase === "clearance") clearance.push(stage);
    else if (stage.phase === "safety") secondary.push(stage);
    else if (
      stage.phase === "effect" &&
      !components.length &&
      stage.organ !== target.organ &&
      !peptide
    )
      secondary.push(stage);
    else stages.push(stage);
  }
  if (directory) {
    // A matching guided pill can illustrate transport even when the
    // strength does not qualify for its numerical exposure curve.
    const transport =
      oral?.reference ??
      (guide?.peak && drug.selection?.route === "Oral Pill"
        ? { source: guide.source, citation: "Reference example" }
        : remoteOralExample(components.length ? components : [target]));
    addPath(stages, drug, paths, ref, transport);
    if (
      kinetics &&
      !paths.some((key) =>
        ["liver", "uptake", "transformation", "binding", "urine"].includes(key),
      ) &&
      target.effect !== "“" + kinetics + "”"
    ) {
      // A verbatim label excerpt can describe several processes at once.
      // Do not interrupt the approach to the target with elimination text.
      const later = /excret|metaboli|elimin|clearance/i.test(kinetics);
      (later ? clearance : stages).push({
        title: "In the body",
        phase: later ? "clearance" : undefined,
        interior: "suspension",
        seconds: 10,
        caption: "“" + kinetics + "”",
        reference: ref,
      });
    }
    if (!target.organ && !target.penile) addContext(stages, target);
  }
  // Metformin labels can discuss protein binding of comparator drugs.
  if (ref && paths.includes("binding") && ids(drug).join() !== "6809")
    showProteinBinding(stages, drug, ref);
  else if (oral === oralExamples.Acetaminophen)
    showProteinBinding(stages, drug, {
      source:
        "https://www.accessdata.fda.gov/drugsatfda_docs/label/2010/022450lbl.pdf",
      citation: "Acetaminophen distribution, reference label",
    });
  else if (
    guide &&
    [
      "Amlodipine",
      "Apixaban",
      "Atorvastatin",
      "Donepezil",
      "Escitalopram",
      "Glipizide",
      "Levothyroxine",
      "Losartan",
      "Omeprazole",
      "Sertraline",
      "Sildenafil",
      "Fluconazole",
      "Cetirizine",
      "Ibuprofen",
    ].includes(guide.name)
  )
    showProteinBinding(stages, drug, {
      source: oral?.reference.source ?? guide.source,
      citation: "Reference formulation",
    });
  if (components.length) {
    for (const component of components) addTarget(stages, component, target);
  } else {
    addTarget(stages, target);

    if (directory) addMolecularDetail(stages, target);
  }
  stages.push(...secondary);
  if (!clearance.length) addClearance(clearance, paths, ref);
  if (oral && !clearance.some((s) => s.organ === "Kidneys")) {
    clearance.push({
      phase: "clearance",
      title: "Urinary clearance",
      organ: "Kidneys",
      caption: oral.clearance,
      seconds: 7,
      reference: oral.reference,
    });
  }
  if (!clearance.length && stages.some((s) => s.phase === "distribution")) {
    clearance.push({
      title: "Elimination",
      phase: "clearance",
      declining: true,
      interior: "suspension",
      seconds: 7,
      caption:
        "As the body clears material from the blood, less remains in circulation. The fading particles illustrate this process. The route and timing of elimination vary.",
      reference: {
        citation: journeySources[4][0],
        source: journeySources[4][1],
      },
    });
  }
  return describeJourney([...stages, ...clearance], drug, options);
}
// A site can describe travel, action, a side effect or elimination. Its
// anatomic name alone cannot distinguish those roles.
const guidedRoles: Record<
  string,
  Partial<
    Record<
      Location,
      "absorption" | "firstPass" | "clearance" | { safety: string }
    >
  >
> = {
  Levothyroxine: { Intestines: "absorption", Liver: "firstPass" },
  Apixaban: { Intestines: "absorption", Kidneys: "clearance" },
  Sertraline: { Liver: "firstPass" },
  Losartan: { Liver: "firstPass" },
  Sildenafil: { Liver: "firstPass", Arteries: { safety: "Blood pressure" } },
  Ibuprofen: { Stomach: { safety: "Stomach irritation" } },
  Glipizide: { Liver: "clearance" },
  Omeprazole: { Liver: "clearance" },
  Escitalopram: { Liver: "clearance" },
  Donepezil: { Liver: "clearance" },
  Metformin: { Kidneys: "clearance" },
  "Adderall XR": { Kidneys: "clearance", Heart: { safety: "Heart rate" } },
  Cetirizine: { Kidneys: "clearance", Brain: { safety: "Drowsiness" } },
  Lisinopril: { Kidneys: "clearance" },
  Fluconazole: { Kidneys: "clearance", Liver: { safety: "Drug interactions" } },
};

function routeStages(drug: Drug): Stage[] {
  if (drug.selection) {
    const route = routeView(drug.selection);
    if (route === "Digestive tract") {
      return [
        {
          title: "Swallowing",
          interior: "passage",
          caption:
            "Muscle contractions carry the swallowed contents of this formulation down the esophagus.",
          seconds: 7,
        },
        {
          title: "Stomach",
          interior: "gastric",
          caption:
            "The stomach mixes its contents and empties into the small intestine. Release depends on the formulation.",
          seconds: 7,
        },
        {
          title: "Small intestine",
          interior: "villi",
          caption:
            "The intestinal lining is covered with villi. This route view does not predict whether or how much drug is absorbed.",
          seconds: 7,
        },
      ];
    }

    if (
      route === "Injection" ||
      route === "Product specific" ||
      route === "Pack contents"
    )
      return [
        {
          title: route,
          interior: "suspension",
          caption: routeText[route],
          seconds: 10,
        },
      ];
    return [{ title: route, route, caption: routeText[route], seconds: 10 }];
  }
  const acetaminophen = drug.name === "Acetaminophen";
  const capsule = isCapsule(drug);
  const stages: Stage[] = [];
  if (inject(drug)) {
    stages.push({
      title: "Injection",
      interior: drug.peak ? "depot" : "suspension",
      seconds: 8,
      caption: drug.peak
        ? "This peptide is injected under the skin. It gradually moves from the tissue into circulation. Gold points represent the medicine."
        : "Injected insulin reaches the bloodstream and signals tissues that help regulate blood glucose. The rate of absorption varies by insulin formulation. This class overview leaves the injection site unspecified.",
    });
  } else {
    stages.push(
      {
        title: "Swallowing",
        interior: "passage",
        seconds: 7,
        caption:
          "A wave of muscle contractions pushes the " +
          (capsule ? "capsule" : "tablet") +
          " down the esophagus toward the stomach.",
      },
      {
        title: "Stomach",
        interior: "gastric",
        seconds: 8,
        caption: capsule
          ? "The stomach mixes its contents. This formulation controls when the medicine is released as it moves through the digestive tract."
          : "The tablet breaks apart in stomach fluid. As the drug dissolves, the stomach gradually empties its contents into the small intestine.",
      },
    );
  }
  if (drug.peak && !inject(drug)) {
    const firstPass = portalPass();
    if (acetaminophen) {
      firstPass.caption =
        "Blood from the intestine reaches the liver first. Over time, liver enzymes convert most acetaminophen into forms the kidneys can remove.";
      firstPass.reference = oralExamples.Acetaminophen.reference;
    }
    stages.push(
      {
        title: "Absorption",
        interior: "villi",
        seconds: 8,
        caption: acetaminophen
          ? "Finger-like projections called villi increase the surface area of the small intestine. Most acetaminophen enters the blood through this lining."
          : "Finger-like villi give the small intestine more surface area. Dissolved drug can cross the lining into tiny blood vessels.",
      },
      firstPass,
    );
  }
  if (drug.peak)
    stages.push({
      title: "Bloodstream",
      phase: "distribution",
      interior: "vessel",
      seconds: 7,
      caption:
        "The heart pumps blood around the body. The gold points represent dissolved " +
        drug.name.toLowerCase() +
        " traveling in plasma among red blood cells.",
    });
  const clearance: Stage[] = [];
  for (const [organ, caption] of Object.entries(drug.sites) as [
    Location,
    string,
  ][]) {
    if (acetaminophen && organ !== "Brain") continue;
    if (organ === "Intestines" && !drug.peak) {
      stages.push({ title: "Intestines", organ, caption, seconds: 7 });
      continue;
    }
    const role = guidedRoles[drug.name]?.[organ];
    if (typeof role === "object") {
      stages.push({
        title: role.safety,
        phase: "safety",
        caption,
        organ,
        seconds: 7,
        reference: { source: drug.source, citation: "Reference label" },
      });
      continue;
    }
    if (role === "absorption") {
      const absorption = stages.find((s) => s.interior === "villi");
      if (absorption) {
        absorption.caption = caption + " " + absorption.caption;
        continue;
      }
    }
    if (role === "firstPass") {
      const firstPass = stages.find((s) => s.organ === "Liver");
      if (firstPass) {
        firstPass.caption =
          "The portal vein carries blood from the intestine to the liver. " +
          (drug.name === "Levothyroxine"
            ? "The liver is one of several tissues that can convert T4 to T3."
            : drug.name === "Sertraline"
              ? "Sertraline undergoes extensive first-pass metabolism."
              : caption);
        firstPass.reference = { source: drug.source, citation: "Reference" };
        continue;
      }
    }
    if (organ === "Kidneys" && drug.name === "Ibuprofen") {
      clearance.push({
        title: "Kidneys",
        organ,
        phase: "clearance",
        seconds: 9,
        caption: caption + " " + oralExamples.Ibuprofen.clearance,
        reference: oralExamples.Ibuprofen.reference,
      });
      continue;
    }
    const elimination = role === "clearance";
    const title =
      organ === "Liver" && elimination
        ? "Liver metabolism"
        : (organ === "Stomach" || organ === "Liver") && !inject(drug)
          ? organ + " effect"
          : organ;
    (elimination ? clearance : stages).push({
      phase: elimination ? "clearance" : "effect",
      title,
      organ,
      seconds: 7,
      caption: acetaminophen
        ? "Acetaminophen acts in the central nervous system to ease pain and reduce fever. Researchers are still studying exactly how it works."
        : caption,
    });
  }
  if (acetaminophen)
    clearance.push({
      phase: "clearance",
      title: "Kidneys",
      organ: "Kidneys",
      seconds: 8,
      caption: oralExamples.Acetaminophen.clearance,
      reference: oralExamples.Acetaminophen.reference,
    });
  stages.push(...clearance);
  return stages;
}
export function oralForm(d: Drug) {
  if (d.selection) {
    if (d.selection.route !== "Oral Pill") return "particles";
    return d.selection.product[2].includes("Capsule") ? "capsule" : "tablet";
  }
  return isCapsule(d) ? "capsule" : "tablet";
}
export const isCapsule = (d: Drug) =>
  d.name === "Adderall XR" || d.name === "Omeprazole";

export function locate(stages: Stage[], seconds: number) {
  let start = 0;
  for (const [index, stage] of stages.entries()) {
    if (seconds < start + stage.seconds || index === stages.length - 1) {
      const progress = Math.min(
        1,
        Math.max(0, (seconds - start) / stage.seconds),
      );
      return { start, index, stage, progress };
    }
    start += stage.seconds;
  }
  throw new Error("A journey needs at least one stage");
}
