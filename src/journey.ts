import {
  tabletModel,
  routeText,
  routeView,
  type LibraryData,
  type RouteView,
} from "./atlas.ts";
import { inject, type Drug, type Location } from "./science.ts";

import {
  insulinPair,
  peptideName,
  selectableSite,
  type Region,
} from "./delivery.ts";

import {
  addContext,
  addPath,
  addSite,
  addClearance,
  targetScene,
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
  diagram?: Diagram;
  region?: import("./scene/targetRegions.ts").RegionSite;
  highlight?: AtlasPart;
  target?: ActiveDrug;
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
  stages.push({
    title: "Bloodstream",
    interior: "vessel",
    seconds: 8,
    caption:
      name === "Semaglutide" || name === "Tirzepatide"
        ? "Most circulating " +
          name.toLowerCase() +
          " binds to albumin, a blood protein. Gold particles trace the medicine through plasma among red blood cells."
        : "Blood carries the peptide through the body. The glowing markers show circulation without estimating the amount absorbed or the speed of uptake.",
  });
  if (name === "Insulin glargine" || insulin) {
    stages.push({
      title: "Liver",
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
        organ: "Pancreas",
        seconds: 7,
        caption:
          "Researchers are studying how retatrutide affects insulin release and glucose regulation through several signaling pathways.",
      },
      {
        title: "Liver",
        organ: "Liver",
        seconds: 7,
        caption:
          "Glucagon receptors in the liver help regulate glucose production. This is one of the pathways researchers are investigating.",
      },
      {
        title: "Brain",
        organ: "Brain",
        seconds: 7,
        caption:
          "Appetite regulation involves signaling between the gut and brain. This highlights a research question, without predicting an individual effect.",
      },
      {
        title: "Over time",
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
        organ: "Pancreas",
        seconds: 7,
        caption:
          "When glucose levels rise, this signaling helps pancreatic beta cells release insulin.",
      },
      {
        title: "Stomach effect",
        organ: "Stomach",
        seconds: 7,
        caption:
          "Signals can slow the movement of stomach contents into the small intestine. This is an effect on digestion, separate from the route of entry.",
      },
    );
    if (["Semaglutide", "Tirzepatide", "Liraglutide"].includes(name))
      stages.push({
        title: "Brain",
        organ: "Brain",
        seconds: 7,
        caption:
          "Signals involved in appetite and fullness can reduce food intake. This view highlights the brain’s role in that response.",
      });
    if (["Semaglutide", "Tirzepatide"].includes(name))
      stages.push({
        title: "Breakdown",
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

export function journey(
  drug: Drug,
  library?: LibraryData,
  site: Region = "Abdomen",
): Stage[] {
  const example = tabletModel(drug)?.drug ?? drug;
  const stages = routeJourney(example, site);
  const { target, components, kinetics, mechanism, ref } = activeDrug(
    drug,
    library,
  );
  const paths = drug.selection
    ? (library?.actions?.paths?.[drug.selection.product[0]] ?? [])
    : [];
  const directory =
    example.selection && !selectableSite(drug) && !peptideName(drug);
  if (directory) {
    addPath(stages, drug, paths, ref);
    if (
      kinetics &&
      !paths.some((key) =>
        ["liver", "uptake", "transformation", "binding", "urine"].includes(key),
      ) &&
      target.effect !== "“" + kinetics + "”"
    )
      stages.push({
        title: "In the body",
        interior: "suspension",
        seconds: 10,
        caption: "“" + kinetics + "”",
        reference: ref,
      });
    addSite(stages, target);
    if (!target.organ && !target.penile) addContext(stages, target);
    if (
      ref &&
      mechanism &&
      (target.level === "Mechanism" || target.level === "Example") &&
      !target.componentSites &&
      !target.organ &&
      !target.penile
    ) {
      stages.push({
        title: "Label mechanism",
        caption: "“" + mechanism + "”",
        seconds: 9,
        reference: ref,
        interior: "suspension",
      });
    }
  }
  // Separate examples for supported components. Never assign one
  // component’s effect to every substance in a combination.
  for (const [i, t] of components.entries()) {
    stages.push({
      title: "Drug " + (i + 1),
      target: t,
      seconds: 9,
      caption: t.effect,
      ...targetScene(t),
    });
  }
  if (directory) addClearance(stages, paths, ref);
  stages.push({
    title: "Active drug",
    target,
    seconds: 12,
    ...targetScene(target),
    caption: target.effect,
  });
  return stages;
}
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
        : "This example represents an injection. The gold points mark a dose event. Site and uptake are not modeled.",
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
    stages.push(
      {
        title: "Absorption",
        interior: "villi",
        seconds: 8,
        caption: acetaminophen
          ? "Finger-like projections called villi increase the surface area of the small intestine. Most acetaminophen enters the blood through this lining."
          : "Finger-like villi give the small intestine more surface area. Dissolved drug can cross the lining into tiny blood vessels.",
      },
      {
        title: "Liver",
        organ: "Liver",
        seconds: 8,
        caption: acetaminophen
          ? "Blood from the intestine reaches the liver first. Over time, liver enzymes convert most acetaminophen into forms the kidneys can remove."
          : "The portal vein carries absorbed drug to the liver before it reaches the wider circulation. How much the liver processes varies by drug.",
      },
    );
  }
  if (drug.peak)
    stages.push({
      title: "Bloodstream",
      interior: "vessel",
      seconds: 7,
      caption:
        "The heart pumps blood around the body. The gold points represent dissolved drug traveling in plasma among red blood cells.",
    });
  for (const [organ, caption] of Object.entries(drug.sites) as [
    Location,
    string,
  ][]) {
    if (acetaminophen && organ !== "Brain") continue;
    const shown = stages.find((s) => s.organ === organ);
    if (shown) {
      shown.caption =
        "The portal vein carries blood from the intestine to the liver. " +
        caption;
      continue;
    }
    stages.push({
      title: organ === "Stomach" && !inject(drug) ? "Stomach effect" : organ,
      organ,
      seconds: 7,
      caption: acetaminophen
        ? "Acetaminophen acts in the central nervous system to ease pain and reduce fever. Researchers are still studying exactly how it works."
        : caption,
    });
  }
  if (acetaminophen)
    stages.push({
      title: "Kidneys",
      organ: "Kidneys",
      seconds: 8,
      caption:
        "The kidneys remove breakdown products from the blood. Most of the dose leaves in urine as glucuronide and sulfate conjugates.",
    });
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
