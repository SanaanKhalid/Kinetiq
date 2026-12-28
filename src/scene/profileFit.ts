import type { Profile } from "../science.ts";

// Length is calibrated against the actual upright asset. Mass alone can't
// recover body composition. Keep frame changes smaller than soft-tissue
// changes and leave head shape independent of the waist adjustment.
export function profileFit(
  profile: Pick<Profile, "height" | "weight">,
  meters: number,
) {
  const height = profile.height / (100 * meters);
  const stature = profile.height / 175;
  const girth = Math.sqrt(profile.weight / 75 / stature);
  const frame = Math.pow(stature, 0.55) * Math.pow(girth, 0.35);
  const soft = Math.max(-0.14, Math.min(0.43, girth / frame - 1));
  return { height, width: frame, soft };
}
