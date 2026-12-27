import { BufferGeometry, Mesh } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { Profile } from "../science";
import { isVessel } from "./anatomy";
import { ensureAtlasLighting } from "./materials";
import { fitFemalePose } from "./pose";

// The two bodies share organs. Only their limb vessels need a separate fit.
export class AtlasShape {
  private fitted?: BufferGeometry;
  private vessels: boolean;
  constructor(
    readonly geometry: BufferGeometry,
    name: string,
    file: string,
  ) {
    this.vessels = isVessel(name);
    if (file.startsWith("female")) {
      fitFemalePose(geometry, name === "Surface" ? "surface" : "skeleton");
    }
    ensureAtlasLighting(geometry);
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  }
  pose(sex: Profile["sex"]) {
    if (!this.vessels || sex === "Male") return this.geometry;
    if (!this.fitted) {
      const copy = this.geometry.clone();
      fitFemalePose(copy, "vessels");
      copy.computeBoundingBox();
      this.fitted = copy;
    }
    return this.fitted;
  }
  dispose() {
    this.geometry.dispose();
    this.fitted?.dispose();
  }
}

const models = import.meta.glob<string>("../atlas-models/*.glb", {
  eager: true,
  query: "?url",
  import: "default",
});

// Overview meshes remain available throughout. Only the most recent close-ups
// are retained. A late decode never replaces the user's current selection.
export class AtlasAssets {
  private loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private details = new Map<string, AtlasShape>();
  private requested = new Set<string>();
  private disposed = false;

  constructor(private redraw: () => void) {}

  async overview(name: string) {
    const file = models[`../atlas-models/${name}.glb`];
    if (file) {
      try {
        return (await this.loader.loadAsync(file)).scene;
      } catch {
        /* A partial deployment can still show the previous atlas. */
      }
    }
    const url = new URL(`../models/${name}.glb`, import.meta.url);
    return (await this.loader.loadAsync(url.href)).scene;
  }

  warm(file: string) {
    if (this.disposed || this.requested.has(file)) return;
    const url = models[`../atlas-models/${file}.glb`];
    if (!url) return;
    this.requested.add(file);
    void this.loader
      .loadAsync(url)
      .then(({ scene }) => {
        const name = file.endsWith("-bones-detail")
          ? "Skeleton"
          : file.endsWith("-detail")
            ? "Surface"
            : file;
        const node = scene.getObjectByName(name);
        if (!(node instanceof Mesh)) return;
        node.material.dispose();
        if (this.disposed) {
          node.geometry.dispose();
          return;
        }
        const entry = new AtlasShape(node.geometry, name, file);
        this.details.set(file, entry);
        if (this.details.size > 4) {
          const oldest = this.details.keys().next().value!;
          this.details.get(oldest)!.dispose();
          this.details.delete(oldest);
          this.requested.delete(oldest);
        }
        this.redraw();
      })
      .catch(() => {
        /* Keep drawing the overview geometry on this visit. */
      });
  }

  detail(file: string, sex: Profile["sex"]) {
    const item = this.details.get(file);
    if (!item) {
      this.warm(file);
      return;
    }
    if (this.details.keys().next().value === file) {
      this.details.delete(file);
      this.details.set(file, item);
    }
    return item.pose(sex);
  }

  dispose() {
    this.disposed = true;
    for (const shape of this.details.values()) shape.dispose();
    this.details.clear();
    this.requested.clear();
  }
}
