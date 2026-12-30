import { targetRegions, type RegionSite } from "./targetRegions.ts";
import type { RouteView } from "../atlas.ts";
import type { Stage } from "../journey.ts";
import type { anchors, AtlasPart } from "./anatomy.ts";

// A route marker locates directory products without inferring an injection site.
export const markersByRoute: Partial<Record<RouteView | RegionSite, number[]>> =
  {
    ...targetRegions,
    Abdomen: [0, 1.05, 0.07],
    "Kidney region": [-0.079, 1.091, -0.04],
  };

// Cues describe the artwork for an existing chapter. They never supply a
// missing site from a profile, route default or another medication.
export type BodyCue = {
  targets: AtlasPart[];
  pin?:
    | keyof typeof anchors
    | "swallow"
    | "air"
    | { site: NonNullable<Stage["site"]> }
    | number[];
  label?: string;
};

export function bodyCue(stage: Stage, next?: Stage, sex?: string): BodyCue {
  if (
    stage.target?.scope === "multi-tissue" ||
    stage.target?.scope === "unranked"
  )
    return { targets: [] };
  const region = stage.target?.region ?? stage.region;
  if (region === "Circulation") {
    return {
      targets: ["Arteries", "Veins"],
      pin: targetRegions["Circulation"],
      label: "Circulation",
    };
  }
  if (stage.target?.diagram === "plasma") {
    return { targets: ["Veins", "Arteries"], label: "Blood" };
  }
  if (stage.target?.penile)
    return sex === "Female"
      ? { targets: [] }
      : {
          targets: [],
          pin: [0, 0.815, 0.107],
          label: "Penis · erectile tissue",
        };
  if (region)
    return {
      targets: [],
      pin: targetRegions[region],
      label: region,
    };
  const part = stage.target?.organ ?? stage.highlight;
  if (stage.condition && part)
    return {
      targets: [part],
      pin:
        part === "Lungs"
          ? [0.096, 1.325, 0.023]
          : part === "Airways"
            ? "air"
            : part === "Spleen" || part === "Gallbladder" || part === "Veins"
              ? undefined
              : part,
      label: part,
    };
  if (part === "Lungs")
    return {
      targets: [part],
      pin: [0.096, 1.325, 0.023],
      label: "Pulmonary vessels",
    };
  if (part === "Airways")
    return { targets: [part], pin: [0, 1.354, -0.01], label: part };
  if (part && part !== "Gallbladder" && part !== "Veins" && part !== "Spleen")
    return { targets: [part], pin: part, label: part };
  if (stage.site)
    return {
      targets: [],
      pin: { site: stage.site },
      label: stage.site,
    };
  if (stage.organ)
    return {
      targets: [stage.organ],
      pin: stage.organ,
      label: stage.organ === "Intestines" ? "Small intestine" : stage.organ,
    };
  if (stage.route === "Airways")
    return { targets: ["Airways"], pin: "air", label: stage.route };
  const marker = stage.route && markersByRoute[stage.route];
  if (marker) return { targets: [], pin: marker, label: stage.route };
  switch (stage.interior) {
    case "passage":
      return { targets: ["Esophagus"], pin: "swallow", label: "Swallowing" };
    case "gastric":
      return { targets: ["Stomach"], pin: "Stomach", label: "Stomach" };
    case "villi":
      return {
        targets: ["Intestines"],
        pin: "Intestines",
        label: "Small intestine",
      };
    case "vessel":
      return {
        targets: ["Arteries", "Veins", "Heart"],
        pin: "Heart",
        label: "Circulation",
      };
    case "receptor":
      // Receptor binding is microscopic. Use a tissue example only when
      // the same journey actually goes on to describe that tissue.
      if (next?.organ === "Pancreas")
        return {
          targets: ["Pancreas"],
          pin: "Pancreas",
          label: "Pancreas",
        };
      break;
  }
  // Ingredient listings and unspecified dose events are time-only.
  return { targets: [] };
}
