import * as T from "three";
import type { Shot } from "../journey.ts";

// Elapsed simulation time is the only clock. Approaches and dives aren't
// separate chapters, so switching views and seeking never change the route.
export function cameraCut(
  shot: Shot,
  microscopic: boolean,
  firstPerson: boolean,
) {
  const { stage, progress } = shot;
  const entry =
    stage.interior === "passage"
      ? 0.25
      : stage.site
        ? 0.4
        : microscopic
          ? 0.33
          : 0;
  const cut = firstPerson ? 0 : entry;
  const outside = progress < cut;
  return {
    outside,
    progress: outside ? progress / cut : (progress - cut) / (1 - cut),
    remaining: (outside ? cut - progress : 1 - progress) * stage.seconds,
  };
}

// Capture just one frame approaching a cut. The incoming world renders
// normally under this veil. No double scene, readback or extra context.
export function createContinuity(renderer: T.WebGLRenderer) {
  const size = new T.Vector2();
  const scene = new T.Scene();
  const camera = new T.Camera();
  const surface = new T.PlaneGeometry(2, 2);
  const uniforms = {
    source: { value: null as T.FramebufferTexture | null },
    origin: { value: new T.Vector2() },
    phase: { value: 0 },
    aspect: { value: 1 },
  };
  const material = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    transparent: true,
    uniforms,
    vertexShader: `
      varying vec2 st;
      void main(){ st=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: `
      varying vec2 st;
      uniform vec2 origin;
      uniform sampler2D source;
      uniform float phase, aspect;
      void main(){
        vec2 ray = st-origin;
        vec2 pos = ray*vec2(aspect,1.);
        float radius = length(pos)/length(vec2(aspect,1.));
        float turn = smoothstep(0.,1.,phase);
        // Follow a warm tracer into the next environment. Stretch the
        // edges of the outgoing image along the direction of travel.
        vec2 uv = origin + ray * (1.-.59*turn);
        vec2 streak = ray * (.046 * turn);
        vec3 rgb = texture2D(source,uv).rgb*.4;
        rgb += (texture2D(source,uv+streak).rgb+texture2D(source,uv-streak).rgb)*.2;
        rgb += (texture2D(source,uv+2.*streak).rgb+texture2D(source,uv-2.*streak).rgb)*.1;
        float wave = smoothstep(.26,1.,phase);
        float front = radius - (wave*1.03-.16);
        float cover = smoothstep(-.16,.16,front);
        float light = sin(phase*3.141593);
        float lens = exp(-radius*radius*36.)*.29 + exp(-abs(pos.y)*110.-abs(pos.x)*4.)*.22;
        float halo = exp(-abs(front)*17.)*.13;
        gl_FragColor=vec4(rgb+vec3(1.,.67,.27)*(lens+halo)*light,cover);
      }`,
  });
  const screen = new T.Mesh(surface, material);
  screen.frustumCulled = false;
  scene.add(screen);
  let boundary: number | undefined,
    last = -1;
  function reset() {
    boundary = undefined;
    last = -1;
  }
  function release() {
    reset();
    uniforms.source.value?.dispose();
    uniforms.source.value = null;
  }
  return {
    reset,
    release,
    draw(time: number, remaining: number) {
      if (time < last || time - last > 0.4) reset();
      last = time;
      if (boundary === undefined && remaining > 0.24) return;
      renderer.getDrawingBufferSize(size);
      let frame = uniforms.source.value;
      if (
        frame &&
        (frame.image.width !== size.x || frame.image.height !== size.y)
      ) {
        release();
        frame = null;
      }
      if (boundary === undefined) {
        if (remaining > 0.24 || remaining <= 0) return;
        if (!frame) {
          frame = new T.FramebufferTexture(size.x, size.y);
          frame.minFilter = frame.magFilter = T.LinearFilter;
          uniforms.source.value = frame;
        }
        renderer.copyFramebufferToTexture(frame);
        boundary = time + remaining;
        uniforms.aspect.value = size.x / size.y;
        if (size.x > size.y * 1.05) uniforms.origin.value.set(0.618, 0.515);
        else uniforms.origin.value.set(0.5, 0.647);
      }
      const phase = (time - boundary + 0.24) / 0.72;
      if (phase >= 1 || phase < 0) {
        boundary = undefined;
        return;
      }
      uniforms.phase.value = phase;
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      renderer.render(scene, camera);
      renderer.autoClear = auto;
    },
    dispose() {
      release();
      material.dispose();
      surface.dispose();
    },
  };
}

// Effect chapters can revisit an environment, with its entry props removed.
// In particular, a stomach effect must never show a swallowed injection.
export function tissueSet(organ: Shot["stage"]["organ"]) {
  switch (organ) {
    case "Stomach":
      return "gastric";
    case "Intestines":
      return "villi";
    case "Arteries":
      return "vessel";
  }
}
