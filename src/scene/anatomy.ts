import type { Location } from "../science.ts";

// Browsing the atlas is independent of the sites described for a given drug.
export const systems = {
  "Heart and circulation": ["Heart", "Arteries", "Veins"],
  "Respiratory system": ["Lungs", "Airways"],
  "Digestive system": [
    "Esophagus",
    "Stomach",
    "Liver",
    "Gallbladder",
    "Pancreas",
    "Intestines",
  ],
  "Other organs": ["Brain", "Kidneys", "Spleen"],
} as const;

export type AtlasPart = (typeof systems)[keyof typeof systems][number];
export const atlasParts: AtlasPart[] = Object.values(systems).flat();

export const anchors: Record<Location | "Esophagus", number[]> = {
  Brain: [0.026, 1.644, 0.005],
  Esophagus: [0, 1.406, -0.025],
  Heart: [0.038, 1.293, 0.07],
  Pancreas: [-0.015, 1.114, 0.075],
  Stomach: [0.06, 1.18, 0.075],
  Liver: [-0.08, 1.194, 0.045],
  Kidneys: [-0.079, 1.091, -0.04],
  Arteries: [-0.048, 1.36, 0.02],
  Intestines: [0.065, 0.988, 0.07],
};

export const isVessel = (name: string) =>
  name === "Arteries" || name === "Veins";

// Keep one or two neighboring structures as orientation cues. Rendering
// every organ almost invisibly still runs every vertex and fragment shader.
export function companion(focus: AtlasPart, name: string) {
  if (focus === "Airways") return name === "Lungs";
  if (focus === "Lungs") return name === "Airways";
  if (focus === "Gallbladder") return name === "Liver";
  if (focus === "Pancreas" || focus === "Spleen") return name === "Stomach";
  if (focus === "Esophagus") return name === "Stomach" || name === "Airways";
  if (focus === "Heart") return name === "Lungs";
  return false;
}
