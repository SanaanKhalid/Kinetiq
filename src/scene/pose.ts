import { BufferGeometry, CatmullRomCurve3, MathUtils, Vector3 } from "three";

// The three reference meshes have different arm poses. Offsets in metres
// from the vessel and skeleton centre lines to the female surface centre
// line, sampled at 10 cm intervals from the shoulder down to the hand.
// Apply this fit in the atlas coordinate system before profile scaling.
const offsets = {
  // Femoral, knee, ankle and foot centre offsets relative to the shared
  // atlas, sampled every 10 cm from the sole up to the pelvis.
  legs: new CatmullRomCurve3([
    new Vector3(0.047, 0, 0.011),
    new Vector3(0.069, 0, 0.009),
    new Vector3(0.064, 0, 0.007),
    new Vector3(0.057, 0, 0.014),
    new Vector3(0.046, 0, 0.026),
    new Vector3(0.037, 0, 0.023),
    new Vector3(0.03, 0, 0.019),
    new Vector3(0.026, 0, 0.01),
    new Vector3(0.018, 0, 0.005),
    new Vector3(0, 0, 0),
  ]),
  vessels: new CatmullRomCurve3([
    new Vector3(0, 0, 0),
    new Vector3(0.02, 0, 0.005),
    new Vector3(0.034, 0.005, 0.012),
    new Vector3(0.048, 0.012, 0.02),
    new Vector3(0.08, 0.02, 0.012),
    new Vector3(0.112, 0.03, 0.012),
    new Vector3(0.161, 0.036, 0.002),
    new Vector3(0.184, 0.042, -0.012),
  ]),
  skeleton: new CatmullRomCurve3([
    new Vector3(0, 0, 0),
    new Vector3(-0.022, -0.008, 0.012),
    new Vector3(-0.05, -0.012, 0.04),
    new Vector3(-0.06, -0.023, 0.06),
    new Vector3(-0.06, -0.038, 0.064),
    new Vector3(-0.037, -0.052, 0.061),
    new Vector3(-0.024, -0.057, 0.052),
    new Vector3(-0.024, -0.057, 0.052),
  ]),
};

export function fitFemalePose(
  geometry: BufferGeometry,
  layer: "vessels" | "skeleton" | "surface",
) {
  const p = geometry.attributes.position;
  const delta = new Vector3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i);
    // The female head and skull sit 35 mm forward of the shared brain
    // and swallowing path. Gradually offset the neck to match.
    if (layer !== "vessels" && y > 1.42)
      p.setZ(i, p.getZ(i) - 0.035 * MathUtils.smoothstep(y, 1.42, 1.54));
    if (layer === "vessels" && y < 0.9 && Math.abs(x) < 0.18) {
      const weight = MathUtils.smoothstep(Math.abs(x), 0, 0.016);
      offsets.legs.getPoint(Math.max(0, y) / 0.9, delta).multiplyScalar(weight);
      p.setXYZ(i, x + Math.sign(x) * delta.x, y, p.getZ(i) + delta.z);
      continue;
    }
    if (layer === "surface" || y > 1.4 || y < 0.7) continue;
    // Blend at the shoulder and keep the ribs, pelvis and legs fixed.
    const inner =
      layer === "skeleton"
        ? 0.18
        : 0.133 + 0.04 * MathUtils.smoothstep(1 - y, 0, 0.1);
    const weight = MathUtils.smoothstep(Math.abs(x), inner, inner + 0.035);
    if (!weight) continue;
    offsets[layer].getPoint((1.4 - y) / 0.7, delta).multiplyScalar(weight);
    p.setXYZ(i, x + Math.sign(x) * delta.x, y + delta.y, p.getZ(i) + delta.z);
  }
  // Fit the narrower hands and feet to the outer reference. Coefficients
  // from the surface cross-sections blend to zero at the wrist and ankle.
  if (layer !== "surface") {
    const vessels = layer === "vessels";
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const side = Math.sign(x);
      if (y < 0.145) {
        const blend = 1 - MathUtils.smoothstep(y, 0.075, 0.145);
        const lateral = Math.abs(x) - 0.12;
        const dx = vessels
          ? 0.007 - 0.24 * lateral + 0.07 * (y - 0.06) - 0.07 * z
          : -0.113 * lateral - 0.018 * z;
        const dy = vessels ? 0.0063 + 0.053 * z : 0.0078;
        p.setXYZ(i, x + side * dx * blend, y + dy * blend, z);
      } else if (y < 0.99 && Math.abs(x) > 0.31) {
        const blend = 1 - MathUtils.smoothstep(y, 0.885, 0.99);
        const lateral = Math.abs(x) - 0.4;
        const dx = vessels
          ? -0.002 - 0.289 * lateral
          : -0.0013 - 0.37 * lateral;
        const dz = vessels
          ? -0.003 + 0.06 * lateral - 0.409 * (z - 0.03)
          : -0.001 - 0.021 * (y - 0.86) - 0.286 * (z - 0.03);
        p.setXYZ(i, x + side * dx * blend, y + 0.006 * blend, z + dz * blend);
      }
    }
  }
  // Meshopt's normalized byte normals cannot accumulate unnormalized face
  // normals. Recalculate on a floating point buffer after changing the pose.
  geometry.deleteAttribute("normal");
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
}
