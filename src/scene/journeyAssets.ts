import { BufferGeometry, Mesh } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { Interior } from "../journey";

// Keep CPU templates for one simulator only. A chapter owns its clones,
// so leaving it can release every WebGL buffer without poisoning a replay.
type Pack = Exclude<Interior, "suspension"> | "cells";
type Shapes = ReadonlyMap<string, BufferGeometry>;
const empty: Shapes = new Map();
const parts = (kind: Interior): Pack[] =>
  kind === "suspension"
    ? []
    : kind === "vessel" || kind === "villi" || kind === "depot"
      ? ["cells", kind]
      : [kind];

export class JourneyAssets {
  private loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private requests = new Map<Pack, Promise<Shapes>>();
  private sets = new Map<Interior, Shapes>();
  private pending = new Map<Interior, Promise<void>>();
  private disposed = false;

  constructor(private redraw: () => void) {}

  private load(pack: Pack) {
    const url = new URL(`../journey-models/${pack}.glb`, import.meta.url);
    return this.loader
      .loadAsync(url.href)
      .then(({ scene }) => {
        const shapes = new Map<string, BufferGeometry>();
        scene.traverse((node) => {
          if (!(node instanceof Mesh)) return;
          node.material.dispose();
          if (this.disposed) node.geometry.dispose();
          else shapes.set(node.name, node.geometry);
        });
        return shapes;
      })
      .catch(() => {
        // A blocked download can still use the procedural set for this visit.
        return empty;
      });
  }

  warm(kind: Interior) {
    const scheduled = this.pending.get(kind);
    if (scheduled) return scheduled;
    const pending = Promise.all(
      parts(kind).map((pack) => {
        if (!this.requests.has(pack)) this.requests.set(pack, this.load(pack));
        return this.requests.get(pack)!;
      }),
    ).then((results) => {
      if (this.disposed) return;
      const shapes = new Map(results.flatMap((group) => Array.from(group)));
      this.sets.set(kind, shapes);
      this.redraw();
    });
    this.pending.set(kind, pending);
    return pending;
  }

  get(kind: Interior) {
    if (!this.pending.has(kind)) void this.warm(kind);
    return this.sets.get(kind) ?? empty;
  }

  dispose() {
    this.disposed = true;
    this.pending.clear();
    this.requests.clear();
    this.sets.clear();
  }
}
export type JourneyShapes = Shapes;
