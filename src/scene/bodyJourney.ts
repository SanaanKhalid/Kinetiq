import type { RouteView } from "../atlas.ts";
import type { Stage } from "../journey.ts";
import type { anchors, AtlasPart } from "./anatomy.ts";

// A route marker locates directory products without inferring an injection site.
export const markersByRoute: Partial<Record<RouteView, number[]>> = {
  Mouth: [0, 1.537, 0.092],
  Skin: [-0.166, 1.33, 0.045],
  Nose: [0, 1.572, 0.102],
  Eye: [0.029, 1.6, 0.077],
  Ear: [0.084, 1.57, -0.006],
  "Pelvic region": [0, 0.879, 0.02],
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

export function bodyCue(stage: Stage, next?: Stage): BodyCue {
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
