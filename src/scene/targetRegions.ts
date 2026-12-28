// World-space coordinates in the atlas's neutral pose, in metres. A landmark
// identifies an example of a tissue (e.g. iliac marrow), never exposure,
// disease severity or a suggested site of administration.
export const targetRegions = {
  Mouth: [0, 1.537, 0.092],
  Skin: [-0.166, 1.33, 0.045],
  Nose: [0, 1.572, 0.102],
  Eye: [0.029, 1.6, 0.077],
  Ear: [0.084, 1.57, -0.006],
  "Pelvic region": [0, 0.879, 0.02],
  "Peripheral nerve": [-0.203, 1.104, 0.023],
  "Lung tissue": [0.104, 1.283, -0.02],
  "Breast tissue": [0.109, 1.266, 0.101],
  Scalp: [0.024, 1.719, -0.012],
  Throat: [0, 1.505, 0.027],
  "Skeletal muscle": [-0.112, 0.682, 0.052],
  "Spinal cord": [0, 1.295, -0.086],
  "Bone marrow": [0.105, 0.956, -0.041],
  Bone: [-0.106, 0.744, -0.006],
  "Joint lining": [-0.105, 0.488, 0.041],
  "Lymph node": [0.161, 1.311, -0.014],
  "Cranial vessels": [0.067, 1.63, 0.021],
  Parathyroid: [0.019, 1.45, 0.022],
  Thyroid: [-0.016, 1.451, 0.043],
  Pituitary: [0, 1.592, 0.001],
  Bladder: [0, 0.913, 0.045],
  Colon: [-0.11, 1.008, 0.046],
  Rectum: [0, 0.874, -0.048],
  Circulation: [-0.076, 1.348, -0.026],
};
export type RegionSite = keyof typeof targetRegions;
export function isRegion(value: string): value is RegionSite {
  return Object.hasOwn(targetRegions, value);
}
