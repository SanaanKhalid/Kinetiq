import {
  MathUtils,
  Matrix4,
  Vector3,
  Vector4,
  type BufferGeometry,
  type Mesh,
  type ShaderMaterial,
} from "three";

const heartBase = new Vector3(0.017, 1.335, 0.023);
const home = -0.42;
const turn = 2 * Math.PI;

// Visual animation only. Each mesh uses atlas coordinates with its origin
// at the feet. Compensate for scaling to keep the base of the heart and
// the upper airway anchored, and the bronchial branches inside the lungs.
export function chestMotion(
  heart: Mesh,
  lungs: Mesh,
  airways: Mesh,
  seconds: number,
  signal?: Vector4,
) {
  const phase = (seconds * 1.2) % 1;
  const beat =
    MathUtils.smootherstep(phase, 0.06, 0.31) *
    (1 - MathUtils.smootherstep(phase, 0.33, 0.82));
  const breath = 0.5 - 0.5 * Math.cos((seconds * Math.PI) / 2.2);
  signal?.set(phase, beat, breath, seconds);

  heart.scale.set(1 - 0.078 * beat, 1 - 0.055 * beat, 1 - 0.065 * beat);
  // A small twist follows the initial squeeze. Keep the entire mesh,
  // including the coronary branches, on the same anchored transform.
  heart.rotation.set(0.026 * beat, 0.061 * beat, 0.014 * beat);
  heart.position
    .copy(heartBase)
    .multiply(heart.scale)
    .applyQuaternion(heart.quaternion)
    .negate()
    .add(heartBase);
  lungs.scale.set(1 + 0.014 * breath, 1 + 0.024 * breath, 1 + 0.02 * breath);
  lungs.position.y = 1.43 * (1 - lungs.scale.y);
  airways.scale.copy(lungs.scale);
  airways.position.y = lungs.position.y;
}

// Bind once per atlas before its first draw. Mesh detail may swap, but
// the materials and clock are shared across detail levels and body types.
// Everything derives from the supplied playhead, including after a seek.
export function livingMotion(
  parts: Record<string, Mesh<BufferGeometry, ShaderMaterial>>,
  shell: ShaderMaterial,
  skeleton: ShaderMaterial,
  seconds: number,
) {
  if (!shell.uniforms.life) {
    const life = { value: new Vector4() };
    shell.uniforms.life = skeleton.uniforms.life = life;
    shell.uniforms.activity = skeleton.uniforms.activity = { value: 0 };
    for (const name in parts)
      parts[name].material.uniforms.life.value = life.value;
  }
  chestMotion(
    parts.Heart,
    parts.Lungs,
    parts.Airways,
    seconds,
    shell.uniforms.life.value,
  );
}

// Exact exponential decay keeps an input's response time independent of
// display refresh rate. Snap below a subpixel so a resting view stops drawing.
function follow(value: number, target: number, delta: number, tau: number) {
  const error = (value - target) * Math.exp(-delta / tau);
  return Math.abs(error) < 0.00002 ? target : target + error;
}

export class AtlasOrbit {
  yaw = home;
  pitch = 0;
  pan = 0;
  zoom = 1;
  private goal = { yaw: home, pitch: 0, pan: 0, zoom: 1 };
  private pivot = new Vector3();
  private span = 0;
  private fromPivot = new Vector3();
  private fromSpan = 0;
  private progress = 1;

  get transition() {
    return MathUtils.smootherstep(this.progress, 0, 1);
  }

  reset() {
    // Turning back to the nearest equivalent angle avoids unwinding laps.
    this.yaw -= turn * Math.round((this.yaw - home) / turn);
    this.goal = { yaw: home, pitch: 0, pan: 0, zoom: 1 };
    this.fromPivot.copy(this.pivot);
    this.fromSpan = this.span;
    this.progress = this.span ? 0 : 1;
  }

  magnify(scale: number) {
    this.goal.zoom = MathUtils.clamp(this.goal.zoom * scale, 0.55, 3);
  }

  drag(dx: number, dy: number, height: number, pan: boolean) {
    this.goal.yaw += dx * 0.009;
    if (pan || this.goal.zoom > 1.15) {
      this.goal.pan = MathUtils.clamp(
        this.goal.pan - (dy * this.span) / Math.max(height, 1) / this.goal.zoom,
        -1.5,
        1.5,
      );
    } else {
      this.goal.pitch = MathUtils.clamp(
        this.goal.pitch + dy * 0.004,
        -0.65,
        0.65,
      );
    }
  }

  step(ms: number, immediate: boolean, spinning: boolean, dragging: boolean) {
    if (spinning && !dragging) {
      const step = ms * 0.00033;
      this.goal.yaw += step;
      this.yaw += step;
    }
    // Keep the camera attached to the pointer, then gently settle on release.
    this.progress = immediate ? 1 : Math.min(1, this.progress + ms / 480);
    const dt = immediate ? Infinity : ms;
    const tau = dragging ? 24 : this.progress < 1 ? 78 : 50;
    this.yaw = follow(this.yaw, this.goal.yaw, dt, tau);
    this.pitch = follow(this.pitch, this.goal.pitch, dt, tau);
    this.pan = follow(this.pan, this.goal.pan, dt, tau);
    this.zoom = follow(this.zoom, this.goal.zoom, dt, dragging ? 25 : 64);
    return (
      this.progress < 1 ||
      this.yaw !== this.goal.yaw ||
      this.pitch !== this.goal.pitch ||
      this.pan !== this.goal.pan ||
      this.zoom !== this.goal.zoom
    );
  }

  // Interpolate in body coordinates so the pivot stays attached when the
  // model turns. A logarithmic field of view gives a steady rate of zoom.
  frame(center: Vector3, span: number) {
    const t = this.transition;
    this.pivot.lerpVectors(this.fromPivot, center, t);
    this.span = t === 1 ? span : this.fromSpan * (span / this.fromSpan) ** t;
    center.copy(this.pivot);
    return this.span / this.zoom;
  }
}

// Project the body into horizontal strips the height of one text line.
// The atlas camera is orthographic, facing down -Z. Each world-space unit
// occupies the same number of pixels across the entire depth of the body.
export class AtlasOutline {
  private left = new Float32Array();
  private right = new Float32Array();
  private previous = new Matrix4();
  private surface?: Mesh;
  private scale = 0;
  private width = 0;
  private height = 0;

  project(mesh: Mesh, scale: number, w: number, h: number) {
    if (
      this.surface === mesh &&
      scale === this.scale &&
      this.width === w &&
      this.height === h &&
      mesh.matrixWorld.equals(this.previous)
    )
      return;
    this.surface = mesh;
    this.scale = scale;
    this.width = w;
    this.height = h;
    const rows = Math.ceil(h / 16);
    if (this.left.length !== rows) {
      this.left = new Float32Array(rows);
      this.right = new Float32Array(rows);
    }
    this.left.fill(Infinity);
    this.right.fill(-Infinity);
    const m = this.previous.copy(mesh.matrixWorld).elements;
    const vertices = mesh.geometry.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i),
        y = vertices.getY(i),
        z = vertices.getZ(i);
      const top = h / 2 - (x * m[1] + y * m[5] + z * m[9] + m[13]) * scale;
      if (top < 0 || top >= h) continue;
      const row = Math.floor(top / 16);
      const px = w / 2 + (x * m[0] + y * m[4] + z * m[8] + m[12]) * scale;
      if (px < this.left[row]) this.left[row] = px;
      if (px > this.right[row]) this.right[row] = px;
    }
  }

  clearance(x: number, y: number, side: -1 | 1) {
    const row = Math.floor(y / 16);
    let length = 0;
    for (
      let i = Math.max(0, row - 1);
      i <= row + 1 && i < this.left.length;
      i++
    ) {
      const gap = side === 1 ? this.right[i] - x : x - this.left[i];
      length = Math.max(length, gap + 6);
    }
    return length;
  }
}
