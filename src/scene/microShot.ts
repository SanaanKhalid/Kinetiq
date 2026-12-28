import type { Stage } from "../journey.ts";

export const subjects = [
  "Brain",
  "Heart",
  "Kidneys",
  "Liver",
  "Lungs",
  "Pancreas",
] as const;
export type Subject = (typeof subjects)[number];
export const supported = (name?: string | null): name is Subject =>
  subjects.some((kind) => kind === name);

export function microKind(stage?: Stage | null): Subject | undefined {
  if (!stage || stage.interior) return;
  if (stage.route === "Airways") return "Lungs";
  if (supported(stage.organ)) return stage.organ;
}

const focusDepth: Record<Subject, number> = {
  Brain: 0.28,
  Heart: 0.31,
  Liver: 0.04,
  Kidneys: 0.8,
  Pancreas: 0.8,
  Lungs: 0.8,
};

// Both views follow the same optical marker on the stage clock. Cinematic
// frames the whole sample. First person travels low alongside the marker
// and banks toward the surface, crossing the specimen from left to right.
export function microShot(
  kind: Subject,
  progress: number,
  firstPerson: boolean,
  reduced: boolean,
) {
  const time = reduced ? 0.47 : progress;
  const focus = focusDepth[kind];
  const beacon: [number, number, number] = [
    1.88 * (time - 0.51),
    0.23 * Math.cos(time * 6.28 - 0.2),
    focus + 0.57 + 0.11 * Math.sin(time * 4),
  ];
  if (firstPerson) {
    return {
      time,
      beacon,
      x: beacon[0] * 0.86,
      y: beacon[1] * 0.88,
      z: focus + 0.33,
      yaw: -0.7 + 1.26 * time,
      pitch: -0.22 - 0.33 * Math.sin(time * 6.28),
      reach: 2.65 - 0.89 * Math.sin(time * 2.68) - 0.28 * time,
    };
  }
  return {
    time,
    beacon,
    x: 0,
    y: 0,
    z: focus,
    yaw: 0.88 * (time - 0.52),
    pitch: -0.34 - 0.19 * Math.sin(time * 4.72),
    reach: 4.84 - 1.61 * (1 - (1 - time) ** 2),
  };
}
