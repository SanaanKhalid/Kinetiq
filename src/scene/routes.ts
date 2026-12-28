import * as T from "three";
import type { Region } from "../delivery.ts";
import type { BodyCue } from "./bodyJourney.ts";
import { anchors } from "./anatomy.ts";

export const route = new T.CatmullRomCurve3([
  new T.Vector3(0, 1.537, 0.092),
  new T.Vector3(0, 1.49, -0.005),
  new T.Vector3(0, 1.33, -0.012),
  new T.Vector3(0.008, 1.21, 0.01),
  new T.Vector3(0.063, 1.16, 0.057),
  new T.Vector3(0.052, 1.142, 0.072),
  new T.Vector3(-0.014, 1.113, 0.068),
  new T.Vector3(-0.035, 1.09, 0.046),
  new T.Vector3(0.018, 1.04, 0.053),
]);
export const airway = new T.CatmullRomCurve3([
  new T.Vector3(0, 1.537, 0.092),
  new T.Vector3(0, 1.49, 0.0),
  new T.Vector3(0, 1.37, 0.02),
  new T.Vector3(0.055, 1.32, 0.02),
]);
export const regionPoint = (
  region: Region,
  female: boolean,
): [number, number, number] => {
  switch (region) {
    case "Upper arm":
      return female ? [0.256, 1.264, -0.015] : [0.225, 1.264, -0.024];
    case "Abdomen":
      return [-0.067, 1.052, female ? 0.105 : 0.088];
    case "Thigh":
      return [female ? 0.132 : 0.105, 0.657, 0.067];
  }
};

// Orthographic front projection onto a schematic 1.74 m figure. Both the
// map and the 3D view follow the same splines and site on the same clock.
export function mapPoint(pin: BodyCue["pin"], progress: number) {
  if (!pin) return;
  let x: number, y: number;
  if (pin === "swallow" || pin === "air") {
    const pt =
      pin === "swallow"
        ? route.getPoint(progress * 0.5)
        : airway.getPoint(progress);
    x = pt.x;
    y = pt.y;
  } else {
    [x, y] = Array.isArray(pin)
      ? pin
      : typeof pin === "object"
        ? regionPoint(pin.site, false)
        : anchors[pin];
  }
  return [48 + x * 100, 178 - y * 100];
}
