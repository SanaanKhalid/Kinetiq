import { BufferGeometry, CatmullRomCurve3, MathUtils, Vector3 } from "three";

// The three reference meshes have different arm poses. Offsets in metres
// from the vessel and skeleton centre lines to the female surface centre
// line, sampled at 10 cm intervals from the shoulder down to the hand.
// Apply this fit in the atlas coordinate system before profile scaling.
const offsets = {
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
  layer: keyof typeof offsets | "surface",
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
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
}
