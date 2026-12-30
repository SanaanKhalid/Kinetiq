import { createDiagrams } from "./targetDiagrams";
import { createSection } from "./erectile";
import { profileFit } from "./profileFit";
import * as T from "three";
import { AtlasAssets, AtlasShape } from "./atlasAssets";
import { AtlasQuality } from "./quality";
import {
  anchors,
  atlasParts,
  companion,
  isVessel,
  type AtlasPart,
} from "./anatomy";
import type { Profile, Location, Drug } from "../science";
import type { RouteView } from "../atlas";
import { peptideName, type Region } from "../delivery";
import type { Shot } from "../journey";
import { illustrations, disposeTree } from "./objects";
import {
  vertexShader,
  fragmentShader,
  tissue,
  boneMaterial,
} from "./materials";
import { cameraCut, createContinuity, tissueSet } from "./continuity";
import { createMicro } from "./micro";
import { microKind, type Subject } from "./microShot";
import { createInterior } from "./interior";
import { JourneyAssets } from "./journeyAssets";
import { visor } from "./visor";
import { AtlasOrbit, AtlasOutline, livingMotion } from "./motion";
import { route, airway, regionPoint } from "./routes";
import { markersByRoute, type BodyCue } from "./bodyJourney";

export const modes = ["Anatomy", "X-ray", "Surface"] as const;
export type Mode = (typeof modes)[number];
export type Options = {
  warningOrgans?: AtlasPart[];
  simple: boolean;
  preview: boolean;
  site?: Region;
  planning: boolean;
  drug: Drug;
  imprint: string;
  directory?: RouteView;
  profile: Profile;
  mode: Mode;
  sites: Location[];
  focus: AtlasPart | null;
  movingOrgan: boolean;
  select: (part: AtlasPart | null) => void;
  nextStage?: Shot["stage"];
  firstPerson: boolean;
  journeyTime: number;
  playing: boolean;
  level: number;
  active: boolean;
  oral: boolean;
  elapsed: number;
  shot: Shot | null;
  body: BodyCue | null;
  upcoming?: Shot["stage"]["interior"];
};
export function createScene(
  host: HTMLDivElement,
  onLoad: (error?: string) => void,
  thumbs: (data: Record<string, string>) => void,
  onTissue: (subject?: Subject) => void,
) {
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-label", "Rotatable human anatomy");
  host.prepend(canvas);
  const scene = new T.Scene();
  const anatomy = new T.Group();
  const look = new T.Vector2();
  const camera = new T.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.01, 10);
  camera.position.z = 3;
  scene.add(anatomy, new T.HemisphereLight(0xe2f5ff, 0x61485a, 1.75));
  const light = new T.DirectionalLight(0xfff9f1, 2.1);
  light.position.set(-2, 3, 3);
  const edge = new T.DirectionalLight(0x81dfff, 2.4);
  edge.position.set(2, 1, -3);
  scene.add(light, edge);
  const atlas = new AtlasAssets(redraw);
  const quality = new AtlasQuality();
  const parts: Record<string, T.Mesh<T.BufferGeometry, T.ShaderMaterial>> = {};
  const uniforms = {
    strength: { value: 1 },
    soft: { value: 0 },
    tone: { value: new T.Color() },
    age: { value: 0 },
    solid: { value: false },
    female: { value: false },
    bones: { value: false },
  };
  const shell = new T.ShaderMaterial({
    defines: { BODY_SHELL: 1 },
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
  });
  const skeleton = boneMaterial();
  const lenses = { Male: visor(false), Female: visor(true) };
  anatomy.add(lenses.Male, lenses.Female);
  let diagrams: ReturnType<typeof createDiagrams> | undefined;
  let section: ReturnType<typeof createSection> | undefined;
  let interior: ReturnType<typeof createInterior> | undefined;
  let isDead = false;
  const groups: Record<string, T.Group> = {};
  const shapes = new Map<T.Mesh, AtlasShape>();
  const bodies: Record<string, T.Mesh> = {};
  const load = async (name: string) => {
    const model = await atlas.overview(name);
    model.traverse((node) => {
      if (!(node instanceof T.Mesh)) return;
      node.material.dispose();
      if (isDead) {
        node.geometry.dispose();
        return;
      }
      shapes.set(node, new AtlasShape(node.geometry, node.name, name));
      if (node.name === "Surface") {
        bodies[name] = node;
        node.material = shell;
        node.renderOrder = 12;
      } else if (node.name === "Skeleton") {
        bodies[name] = node;
        node.material = skeleton;
        node.renderOrder = 2;
      } else {
        node.material = tissue(node.name);
        node.renderOrder = 4;
        parts[node.name] = node;
      }
    });
    if (isDead) return;
    model.visible = false;
    groups[name] = model;
    anatomy.add(model);
  };
  const points = new T.BufferGeometry();
  const seeds = new Float32Array(78 * 3);
  points.setAttribute("position", new T.BufferAttribute(seeds, 3));
  const sparkle = new T.ShaderMaterial({
    uniforms: { power: { value: 0 }, resolution: { value: 1 } },
    vertexShader: `uniform float resolution;
    void main(){
      gl_PointSize=(14.+12.*fract(float(gl_VertexID)*.618))*resolution;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `uniform float power;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      float r=dot(p,p);
      float core=exp(-r*71.);
      float glow=exp(-r*5.5);
      gl_FragColor=vec4(vec3(1.,.38,.04)+vec3(.05,.46,.44)*core,(core+.29*glow)*power);
    }`,
    blending: T.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    transparent: true,
  });
  const flow = new T.Points(points, sparkle);
  flow.frustumCulled = false;
  flow.renderOrder = 14;
  anatomy.add(flow);
  let options: Options;
  const orbit = new AtlasOrbit();
  // Keep manual navigation independent of both the close-up camera and
  // the atlas the viewer returns to when they exit the journey.
  let bodyOrbit = new AtlasOrbit();
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let full = false,
    auto = false;
  let w = 0,
    h = 0,
    frame = 0,
    ready = false,
    last = 0;
  // Coalesce React updates and high-frequency input. An idle atlas has
  // neither a pending frame nor a background loop doing layout reads.
  function redraw() {
    if (ready && !isDead && !frame) frame = requestAnimationFrame(animate);
  }
  const resize = new ResizeObserver(redraw);
  const assets = new JourneyAssets(redraw);
  const continuity = createContinuity(renderer);
  const micro = createMicro(renderer, redraw);
  resize.observe(host);
  const head = new T.Vector3();
  const outline = new AtlasOutline();
  const extent = new T.Vector3();

  function approach(shot: Shot | null) {
    return shot?.stage.interior === "passage" && shot.progress < 0.25;
  }
  const siteAnchor = (region: Region) => {
    const v = regionPoint(region, options.profile.sex === "Female");
    if (region === "Abdomen") {
      v[2] *= 1 + uniforms.soft.value;
      v[0] *= 1 + uniforms.soft.value * 0.47;
    }
    return v;
  };
  const pulse = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { phase: { value: 0 }, intensity: { value: 1 } },
      vertexShader: `varying vec2 xy;
      void main(){xy=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 xy;
      uniform float phase, intensity;
      void main(){
        float d=length(xy), a=atan(xy.y,xy.x);
        float sweep=fract(phase*3.);
        float wave=exp(-abs(d-.14-.27*sweep)*120.)*(1.-sweep);
        float tick=smoothstep(.84,.94,cos(36.*a-3.*phase));
        float ring=exp(-abs(d-.145)*280.)+tick*exp(-abs(d-.19)*63.);
        float glow=exp(-d*d*48.)+.86*exp(-d*d*1400.);
        vec3 c=vec3(1.,.43,.068)*glow+vec3(1.,.9,.54)*ring+vec3(.09,.78,1.)*wave;
        gl_FragColor=vec4(c*intensity,(1.-smoothstep(.33,.5,d))*(1.-smoothstep(.78,1.,phase))*smoothstep(.01,.19,max(c.r,c.b)));
      }`,
    }),
  );
  pulse.renderOrder = 20;
  scene.add(pulse);
  let isolated = 0,
    fromIsolation = 0;
  function prepare(approachProgress?: number) {
    const { mode, profile, sites, body } = options;
    const shot = body ? null : options.shot;
    const focus = body
      ? null
      : shot
        ? (shot.stage.target?.organ ?? shot.stage.organ)
        : options.focus;
    // Let the surrounding anatomy recede as the camera moves in. After
    // the transition, fully hidden layers cost no vertex or shading work.
    isolated = body
      ? 0
      : shot
        ? focus
          ? 1
          : 0
        : T.MathUtils.lerp(fromIsolation, focus ? 1 : 0, orbit.transition);
    const targetRoute = shot?.stage.route;
    const overview = options.simple && !options.shot;
    const compact = overview && w < 740;
    const wideOverview = overview && !compact && !options.preview;
    const frameX = wideOverview
      ? 0.563 + isolated * 0.055
      : shot && w / h > 1.05
        ? focus
          ? 0.645
          : 0.612
        : shot?.stage
          ? 0.5
          : 0.5 - 0.03 * isolated;
    const progress = options.shot?.progress ?? 0;
    const key = profile.sex.toLowerCase();
    for (const [name, group] of Object.entries(groups)) {
      group.visible =
        name === key ||
        (name === key + "-bones" &&
          mode !== "Surface" &&
          (isolated < 1 || (focus && isVessel(focus)))) ||
        (name === "organs" && mode === "Anatomy");
    }
    for (const file of [key, key + "-bones"]) {
      if (!groups[file].visible) continue;
      const mesh = bodies[file];
      const detailed =
        !quality.economy &&
        (file === key
          ? mode === "Surface" || !!shot?.stage.site || approach(shot)
          : mode === "X-ray");
      mesh.geometry =
        (detailed ? atlas.detail(file + "-detail", profile.sex) : undefined) ??
        shapes.get(mesh)!.geometry;
    }
    uniforms.tone.value.set(profile.tone);
    uniforms.age.value = Math.max(0, (profile.age - 40) / 50);
    uniforms.solid.value = mode === "Surface";
    uniforms.female.value = profile.sex === "Female";
    lenses.Male.visible = mode === "Surface" && profile.sex === "Male";
    lenses.Female.visible = mode === "Surface" && profile.sex === "Female";
    uniforms.bones.value = mode === "X-ray";
    uniforms.strength.value = 1 - 0.78 * isolated;
    shell.depthWrite = mode === "Surface";
    skeleton.uniforms.alpha.value =
      mode === "X-ray"
        ? 0.96
        : 0.108 * (1 - isolated * (focus && isVessel(focus) ? 0.76 : 1));
    skeleton.depthWrite = mode === "X-ray";
    for (const [name, obj] of Object.entries(parts)) {
      const target = body
        ? body.targets.includes(name as AtlasPart)
        : focus
          ? name === focus
          : !options.preview && sites.includes(name as Location);
      const vessel = isVessel(name);
      const neighbor = focus && companion(focus, name);
      obj.visible = isolated < 1 || target || !!neighbor;
      const detail =
        focus && target && !(quality.economy && vessel)
          ? atlas.detail(name, profile.sex)
          : undefined;
      obj.geometry = detail ?? shapes.get(obj)!.pose(profile.sex);
      if (!obj.visible) continue;
      const contextAlpha =
        name === "Liver"
          ? 0.92
          : name === "Lungs"
            ? 0.36
            : name === "Airways"
              ? 0.38
              : vessel
                ? 0.86
                : 0.99;
      const nearAlpha = neighbor
        ? focus === "Lungs"
          ? 0.23
          : focus === "Airways"
            ? 0.115
            : 0.052
        : 0;
      const caution = !!options.warningOrgans?.includes(name as AtlasPart);
      const opacity =
        body && body.targets.length && !target && !caution
          ? contextAlpha * 0.48
          : target
            ? 1
            : T.MathUtils.lerp(contextAlpha, nearAlpha, isolated);
      obj.material.uniforms.opacity.value = opacity;
      obj.material.uniforms.caution.value = caution;
      obj.material.uniforms.warningPulse.value = warningPulse;
      obj.material.uniforms.closeUp.value =
        !!focus && target && !quality.economy;
      obj.material.depthWrite = opacity > 0.5;
      obj.renderOrder =
        target && (focus || body)
          ? 10
          : name === "Lungs"
            ? 9
            : vessel
              ? 7
              : opacity > 0.5
                ? 5
                : 3;
      obj.material.uniforms.emission.value =
        body && target
          ? 0.52 + 0.18 * Math.sin(progress * 6 * Math.PI)
          : vessel
            ? focus === name
              ? 0.42
              : 0.14
            : target
              ? 0.092 + 0.08 * Math.min(1, options.level)
              : 0.028;
      obj.material.uniforms.wave.value = body && target ? progress : -1;
    }
    const boundsBody = shapes.get(bodies[key])!.geometry.boundingBox!;
    const { width, height, soft } = profileFit(
      profile,
      boundsBody.max.y - boundsBody.min.y,
    );
    uniforms.soft.value = soft;
    anatomy.scale.set(width, height, width);
    const sweep = T.MathUtils.smoothstep(progress, 0, 1);
    const controls = body ? bodyOrbit : orbit;
    anatomy.rotation.x = shot ? 0.11 * Math.sin(progress * 4) : controls.pitch;
    anatomy.rotation.y = shot
      ? (focus === "Kidneys" ? Math.PI : targetRoute === "Ear" ? -1.53 : 0) -
        0.64 +
        1.28 * sweep
      : controls.yaw;
    if (shot) {
      anatomy.rotation.y += look.x;
      anatomy.rotation.x += look.y;
    }
    const round = Math.max(0, profile.age - 35) / 55;
    anatomy.rotation.x += round * 0.095;
    const ratio = w / h;
    const marker = targetRoute && markersByRoute[targetRoute];
    // Frame the actual mesh, including both kidneys and the full vascular
    // network. A switch to higher detail must never move the camera pivot.
    const bounds = focus
      ? shapes.get(parts[focus])!.pose(profile.sex).boundingBox
      : null;
    if (bounds) bounds.getSize(extent);
    const focusWidth = wideOverview || (shot && ratio > 1.05) ? 2.04 : 1.46;
    const targetSize = Math.max(
      0.08,
      extent.y * height * (focus && isVessel(focus) ? 1.36 : 1.54),
      extent.z * width * 1.4,
      (Math.max(extent.x, extent.z) * width * focusWidth) / ratio,
    );
    // Reserve the bottom of the canvas for the mode switch and fade.
    const margin = Math.min(0.26, (w <= 760 ? 60 : 98) / h);
    // The female reference poses its forearms farther from the torso.
    // Leave room for them beside the Follow button on portrait tablets.
    const armSpan =
      profile.sex === "Female" ? (wideOverview ? 1.17 : 1.09) : 0.735;
    let view = focus
      ? targetSize * (shot ? 1.24 - 0.28 * sweep : 1)
      : marker || targetRoute === "Airways"
        ? Math.max(
            (targetRoute === "Airways" ? 0.67 : 0.4) * Math.max(width, height),
            (0.37 * width) / ratio,
          ) * (shot ? 1.34 - 0.36 * sweep : 1.13)
        : full
          ? Math.max((1.86 * height) / (1 - margin), (1.14 * width) / ratio)
          : overview
            ? Math.max(
                options.preview
                  ? 1.12 * (0.35 + 0.65 * height)
                  : (compact ? 1.13 : 1.038) * height,
                (armSpan * width) / ratio,
              )
            : Math.max(1.28 * height, (0.76 * width) / ratio);
    const selecting = options.planning && options.site && !options.shot;
    const region = shot?.stage.site;
    if (selecting)
      view = Math.max(
        1.51 * height,
        ((profile.sex === "Female" ? 1.13 : 0.92) * width) / ratio,
      );
    const entering = approach(shot);
    if (
      shot &&
      !shot.stage.target &&
      !region &&
      !entering &&
      !reduced.matches
    ) {
      if (approachProgress !== undefined) {
        const push = T.MathUtils.smootherstep(approachProgress, 0.18, 1);
        view *= 1 - 0.43 * push;
        anatomy.rotation.y += 0.32 * push;
      } else if (options.firstPerson) {
        // Route-only landmarks keep their real location. Steer toward
        // the marker without inventing an interior for that product.
        view *= 0.54 - 0.23 * sweep;
        anatomy.rotation.y += 0.3 - 0.29 * sweep;
      }
    }
    if (region) {
      const t = progress / 0.4;
      const push = T.MathUtils.smootherstep(t, 0.08, 1);
      view = T.MathUtils.lerp(1.48, 0.074, push) * Math.max(width, height);
      anatomy.rotation.y =
        -0.47 + (region === "Upper arm" ? -0.98 : 0.42) * push + look.x;
    }
    if (entering) {
      const push = T.MathUtils.smootherstep(progress * 4, 0, 1);
      view = T.MathUtils.lerp(0.68, 0.088, push) * Math.max(width, height);
      anatomy.rotation.y = -0.63 - 0.73 * push;
    }
    head.set(0, full ? 0.86 : overview ? 1.255 : 1.22, 0);
    // When framing for width, keep the extra space below the torso.
    if (overview && !full)
      head.y = T.MathUtils.clamp(1.74 - (0.43 * view) / height, 0.86, 1.255);
    if (full && !shot) head.y -= (margin * view) / (2 * height);
    if (selecting) head.y = 1.064;
    if (region) {
      const push = T.MathUtils.smootherstep(progress / 0.4, 0, 0.74);
      head
        .set(0, 1.045, 0)
        .lerp(p.fromArray(siteAnchor(region)), 0.25 + 0.75 * push);
    }
    if (bounds) bounds.getCenter(head);
    if (marker) head.fromArray(marker);
    if (targetRoute === "Airways") head.set(0, 1.408, 0);
    if (entering) route.getPoint(progress * 1.2, head);
    // Journey shots are pure functions of their timeline, even after a
    // resize or a seek. Only manual atlas navigation has a settling time.
    if (body) {
      view = Math.max(1.83 * height, (1.14 * width) / ratio);
      // At higher zoom, bring the active region into frame. The user's
      // orientation survives scrubbing, stage transitions and view changes.
      head.set(0, 0.865, 0);
      if (body.pin)
        head.lerp(pinPoint, T.MathUtils.smoothstep(controls.zoom, 1, 2.1));
    }
    if (!shot) view = controls.frame(head, view);
    camera.left = (-view * ratio) / 2;
    camera.right = -camera.left;
    camera.top = view / 2;
    camera.bottom = -view / 2;
    camera.updateProjectionMatrix();
    head.multiply(anatomy.scale).applyEuler(anatomy.rotation);
    const offsetY =
      shot && ratio < 1.05 ? 0.145 * view : !shot ? 0.032 * isolated * view : 0;
    anatomy.position.set(
      -head.x + (frameX - 0.5) * ratio * view,
      -head.y + (shot ? 0 : controls.pan) + offsetY,
      0,
    );
    anatomy.updateMatrixWorld();
    camera.updateMatrixWorld();
    // Project even posterior risk areas through surrounding tissue.
    // CSS animates the cue when the WebGL renderer is idle.
    if (options.warningOrgans?.length && (!options.shot || body)) {
      host.querySelectorAll<HTMLElement>("[data-risk]").forEach((el) => {
        const part = el.dataset.risk as AtlasPart;
        const anchor = anchors[part as keyof typeof anchors];
        if (anchor) p.fromArray(anchor);
        else parts[part].geometry.boundingBox!.getCenter(p);
        if (part === "Lungs") p.x = 0.089;
        if (el.dataset.side === "other") p.x *= -1;
        p.applyMatrix4(anatomy.matrixWorld).project(camera);
        el.style.transform =
          "translate3d(" +
          ((1 + p.x) * w) / 2 +
          "px," +
          ((1 - p.y) * h) / 2 +
          "px,0)";
        el.style.visibility =
          Math.abs(p.x) > 1 || Math.abs(p.y) > 1 ? "hidden" : "visible";
      });
    }
    pulse.visible = !!region || !!body?.pin;
    pulse.material.uniforms.intensity.value = body ? 0.55 : 1;
    if (body) {
      if (body.pin) {
        pulse.position.copy(pinPoint).applyMatrix4(anatomy.matrixWorld);
        pulse.material.uniforms.phase.value = progress * 0.72;
        pulse.scale.setScalar(
          (T.MathUtils.clamp(h * 0.14, 40, 106) * view) / h,
        );
        positionPin();
      }
      return;
    }
    if (region) {
      pulse.position
        .fromArray(siteAnchor(region))
        .applyMatrix4(anatomy.matrixWorld);
      pulse.material.uniforms.phase.value = progress / 0.4;
      pulse.scale.setScalar(0.35 * Math.max(width, height));
    }
    if (selecting) {
      host.querySelectorAll<HTMLElement>("[data-region]").forEach((el) => {
        const center = p
          .fromArray(siteAnchor(el.dataset.region as Region))
          .applyMatrix4(anatomy.matrixWorld)
          .project(camera);
        el.style.left = ((1 + center.x) * w) / 2 + "px";
        el.style.top = ((1 - center.y) * h) / 2 + "px";
        const space = (w * (1 - Math.abs(center.x))) / 2;
        el.classList.toggle(
          "toLeft",
          space > 172 ? center.x < 0 : center.x > 0,
        );
      });
    }
    // Measure all labels before writing positions to avoid one forced layout
    // per marker during rotation. Do no projection work during a journey.
    const labels = Array.from(
      host.querySelectorAll<HTMLElement>("[data-point]"),
      (el) => ({
        el,
        name: el.dataset.point as keyof typeof anchors,
        width: el.offsetWidth,
      }),
    );
    if (!labels.length) return;
    const surface = groups[key]?.getObjectByName("Surface");
    if (surface instanceof T.Mesh) outline.project(surface, h / view, w, h);
    const edges = [-100, -100];
    for (const { name, el, width } of labels.sort(
      (a, b) => anchors[b.name][1] - anchors[a.name][1],
    )) {
      p.fromArray(anchors[name])
        .applyMatrix4(anatomy.matrixWorld)
        .project(camera);
      const left = (w * (1 + p.x)) / 2,
        top = (h * (1 - p.y)) / 2;
      const side = [
        "Liver",
        "Kidneys",
        "Arteries",
        "Pancreas",
        "Esophagus",
      ].includes(name)
        ? -1
        : 1;
      const edge = side === 1 ? 1 : 0;
      const reserve = options.preview
        ? 16
        : side === 1
          ? w < 530
            ? 52
            : 84
          : wideOverview
            ? w * 0.26
            : 12;
      const room = (side === 1 ? w - left : left) - reserve - width;
      const base = Math.min(
        room,
        wideOverview ? Math.min(h * 0.28, w * 0.153) : w * 0.204,
      );
      const dy = Math.round(
        Math.max(
          (options.preview
            ? 20
            : side === 1 || !overview
              ? compact
                ? 57
                : 72
              : 20) - top,
          edges[edge] + 36 - top,
          (name === "Stomach" ? 1 : -1) * Math.min(base * 0.23, 35),
        ),
      );
      const clearance = outline.clearance(left, top + dy, side);
      const len = Math.min(room, Math.max(base, clearance));
      const x = left + side * len - (side === 1 ? 0 : width);
      el.style.left = x + "px";
      el.style.top = top + dy + "px";
      el.classList.toggle("left", side < 0);
      el.classList.toggle("overBody", len < clearance);
      const hidden =
        top < 20 ||
        top + dy < 18 ||
        top + dy > h - 51 ||
        len < (w < 355 ? 8 : 13) ||
        Math.abs(dy) > 75;
      el.style.visibility = hidden ? "hidden" : "visible";
      if (hidden) continue;
      edges[edge] = top + dy;
      const start = side === 1 ? 0 : width;
      const end = start - side * len;
      const path = el.querySelector("path")!;
      path.setAttribute(
        "d",
        "M" +
          start +
          " 0 H" +
          (end + side * Math.min(len * 0.6, Math.abs(dy) + 8)) +
          " L" +
          end +
          " " +
          -dy,
      );
      el.style.setProperty("--x", end + "px");
      el.style.setProperty("--y", -dy + "px");
    }
  }
  const track = new T.Group();
  for (const [radius, opacity] of [
    [0.00165, 0.98],
    [0.004, 0.31],
    [0.009, 0.12],
    [0.016, 0.048],
  ]) {
    const mesh = new T.Mesh(
      new T.TubeGeometry(route, 120, radius, 8, false),
      new T.MeshBasicMaterial({
        color: radius < 0.002 ? 0xffef9a : 0xff810f,
        transparent: true,
        opacity,
        depthTest: false,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    mesh.renderOrder = 13;
    track.add(mesh);
  }
  anatomy.add(track);
  const bead = new T.Mesh(
    new T.SphereGeometry(0.009, 24, 16),
    new T.MeshBasicMaterial({
      color: 0xfffbe0,
      transparent: true,
      depthTest: false,
    }),
  );
  bead.renderOrder = 16;
  anatomy.add(bead);
  const p = new T.Vector3();
  const pinPoint = new T.Vector3();
  function locatePin(shot: Shot, pin: NonNullable<BodyCue["pin"]>) {
    if (Array.isArray(pin)) return pinPoint.fromArray(pin);
    if (typeof pin === "object")
      return pinPoint.fromArray(siteAnchor(pin.site));
    switch (pin) {
      case "swallow":
        route.getPoint(shot.progress * 0.5, pinPoint);
        break;
      case "air":
        airway.getPoint(shot.progress, pinPoint);
        break;
      case "Pancreas":
      case "Brain":
      case "Heart":
        parts[pin].geometry.boundingBox!.getCenter(pinPoint);
        break;
      default:
        pinPoint.fromArray(anchors[pin]);
    }
  }

  function positionPin() {
    const el = host.querySelector<HTMLElement>(".journeyPin");
    if (!el) return;
    p.copy(pulse.position).project(camera);
    const x = ((1 + p.x) * w) / 2;
    const y = ((1 - p.y) * h) / 2;
    const labelWidth = el.firstElementChild!.clientWidth;
    const roomLeft = x - labelWidth - 10;
    const roomRight = w - x - labelWidth - 62;
    const right = roomLeft < 20 || (x > w * 0.54 && roomRight > 34);
    const length = Math.min(
      Math.max(44, h * 0.21),
      Math.max(12, right ? roomRight : roomLeft),
    );
    el.classList.toggle("right", right);
    el.style.visibility =
      x < 0 || x > w || y < 0 || y > h ? "hidden" : "visible";
    el.style.transform = `translate3d(${x}px,${y}px,0)`;
    el.style.setProperty("--leader", length + "px");
  }

  let chestTime = 0,
    warningPulse = 0.65;
  let detail: Subject | undefined;
  function animate(now: number) {
    frame = 0;
    if (isDead || !ready) return;
    if (!options || !host.clientWidth || !host.clientHeight) return;

    const { shot, body } = options;
    const alertVisible =
      options.mode === "Anatomy" &&
      !options.preview &&
      !reduced.matches &&
      !document.hidden &&
      options.warningOrgans?.some((o) => !options.focus || o === options.focus);
    warningPulse =
      alertVisible && (shot || options.movingOrgan || options.active)
        ? 0.5 - 0.5 * Math.cos((shot ? options.journeyTime : now / 1000) * 3.85)
        : 0.65;

    const dt = last ? Math.min(64, Math.max(0, now - last)) : 1000 / 60;
    const spinning = auto && !shot;
    const moving = (body ? bodyOrbit : orbit).step(
      dt,
      reduced.matches || (!!shot && !body),
      spinning,
      pointers.size > 0,
    );
    if (
      moving ||
      (spinning && !pointers.size) ||
      options.active ||
      options.movingOrgan
    )
      redraw();
    last = frame ? now : 0;
    const entering = approach(shot);
    const tissue = tissueSet(shot?.stage.organ);
    const world =
      shot && !body && !shot.stage.diagram ? microKind(shot.stage) : undefined;
    const cut =
      shot && !body
        ? cameraCut(shot, !!world || !!tissue, options.firstPerson)
        : undefined;
    const inside =
      !shot?.stage.diagram &&
      cut &&
      !cut.outside &&
      (shot?.stage.interior ?? tissue);
    function finish(tissue?: Subject) {
      if (detail !== tissue) {
        detail = tissue;
        onTissue(detail);
      }
      if (shot && cut && options.playing && !reduced.matches) {
        const more = cut.outside || options.nextStage;
        continuity.draw(options.journeyTime, more ? cut.remaining : Infinity);
      } else continuity.reset();
    }
    quality.sample(
      now,
      !inside &&
        !document.hidden &&
        !!(
          moving ||
          spinning ||
          options.active ||
          options.movingOrgan ||
          pointers.size ||
          shot
        ),
    );
    const nextW = host.clientWidth,
      nextH = host.clientHeight;
    const ratio = quality.ratio(nextW, nextH, window.devicePixelRatio);
    if (w !== nextW || h !== nextH || renderer.getPixelRatio() !== ratio) {
      w = nextW;
      h = nextH;
      renderer.setDrawingBufferSize(w, h, ratio);
    }
    sparkle.uniforms.resolution.value = ratio * (body ? 0.54 : 1);
    if (!inside) interior?.suspend();
    if (
      world &&
      cut &&
      !cut.outside &&
      micro.render(
        world,
        cut.progress,
        look,
        options.firstPerson,
        quality.economy,
      )
    ) {
      finish(world);
      return;
    }
    micro.suspend();
    if (!body && shot?.stage.diagram) {
      diagrams ??= createDiagrams();
      diagrams.render(
        renderer,
        shot.stage.diagram,
        w / h,
        shot.progress,
        look,
        reduced.matches,
        options.firstPerson,
      );
      finish();
      return;
    }
    if (!body && shot?.stage.target?.penile) {
      section ??= createSection();
      section.render(renderer, w / h, shot.progress, look, reduced.matches);
      finish();
      return;
    }
    if (cut && inside) {
      interior ??= createInterior(renderer, assets);
      interior.render(
        inside,
        cut.progress,
        options.drug,
        options.imprint,
        look,
        options.firstPerson,
        !!tissue,
        !!shot?.stage.binding,
      );
      finish();
      return;
    }
    // No extra animation loop. Freeze with the camera, and make a seek to
    // a given point in a journey reproduce the same posture every time.
    if (
      !shot &&
      (options.movingOrgan ||
        (!options.focus &&
          !reduced.matches &&
          (spinning || options.active || moving)))
    )
      chestTime += dt / 1000;
    livingMotion(
      parts,
      shell,
      skeleton,
      reduced.matches && !options.focus && !options.movingOrgan
        ? 0
        : shot
          ? options.journeyTime
          : chestTime,
    );
    if (body?.pin && shot) locatePin(shot, body.pin);
    prepare(cut?.outside && (tissue || world) ? cut.progress : undefined);
    const kind =
      shot?.stage.target?.region ??
      shot?.stage.region ??
      shot?.stage.route ??
      options.directory;
    const digestive = kind ? kind === "Digestive tract" : options.oral;
    track.visible =
      (!options.preview || options.planning) &&
      options.mode === "Anatomy" &&
      digestive &&
      !options.focus &&
      !shot &&
      (options.simple || options.elapsed >= 0);
    const gastricOnly =
      options.oral && peptideName(options.drug) === "Semaglutide";
    const swallowing = body ? body.pin === "swallow" : entering;
    if (track.visible || swallowing)
      for (const line of track.children) {
        const geo = (line as T.Mesh).geometry;
        geo.setDrawRange(
          0,
          body
            ? Math.round(60 * shot!.progress) * 8 * 6
            : gastricOnly
              ? 86 * 8 * 6
              : Infinity,
        );
      }
    bead.visible = swallowing;
    if (swallowing) {
      if (body) bead.position.copy(pinPoint);
      else route.getPoint(shot!.progress * 1.2, bead.position);
      track.visible = true;
    }
    const distributed = shot?.stage.target?.scope === "multi-tissue";
    flow.visible = shot?.stage.condition
      ? false
      : body
        ? !!body.pin || distributed || !!shot?.stage.declining
        : !options.preview &&
          (!options.focus ||
            !!shot ||
            options.sites.some((site) => site === options.focus)) &&
          options.mode === "Anatomy" &&
          (options.simple || options.elapsed >= 0 || !!shot);
    if (flow.visible) {
      const clock = shot ? shot.progress : options.active ? now * 0.00014 : 0;
      const focus = body
        ? body.targets[0]
        : shot
          ? (shot.stage.target?.organ ?? shot.stage.organ)
          : options.focus;
      const mesh = focus ? parts[focus].geometry.attributes.position : null;
      for (let i = 0; i < seeds.length / 3; i++) {
        const a = (i * 0.61803 + clock) % 1;
        if (swallowing) {
          route.getPoint(
            Math.max(0, shot!.progress * (body ? 0.5 : 1.2) - a * 0.09),
            p,
          );
          p.x += 0.005 * Math.sin(i * 7);
          p.y += 0.004 * Math.cos(i * 5);
        } else if (shot?.stage.site) {
          p.fromArray(siteAnchor(shot.stage.site));
          const spread = 0.009 + 0.065 * clock;
          const angle = i * 2.4 + clock * 7;
          p.x += Math.cos(angle) * Math.sqrt(a) * spread;
          p.y += Math.sin(angle) * Math.sqrt(a) * spread;
          p.z += 0.051 * Math.cos(i * 16) * (1 - clock);
        } else if (
          body &&
          (shot?.stage.interior === "vessel" ||
            kind === "Circulation" ||
            distributed ||
            shot?.stage.declining)
        ) {
          const vessels =
            parts[i % 2 ? "Veins" : "Arteries"].geometry.attributes.position;
          p.fromBufferAttribute(
            vessels,
            Math.floor(((i * 0.3231) % 1) * vessels.count),
          );
        } else if (mesh && body?.pin !== "air") {
          const idx = Math.floor(((i * 0.3231) % 1) * mesh.count);
          p.fromBufferAttribute(mesh, idx).applyMatrix4(parts[focus!].matrix);
          p.y += 0.007 * Math.sin(clock * 8 + i);
        } else if (body && shot?.stage.target?.penile) {
          p.copy(pinPoint);
          p.x += 0.014 * Math.cos(i * 2.4) * a;
          p.y += 0.017 * Math.sin(i * 2.4) * a;
        } else if (kind === "Airways") {
          airway.getPoint(
            T.MathUtils.clamp(shot ? clock * 1.21 - a * 0.16 : a, 0, 1),
            p,
          );
          if (i % 2) p.x *= -1;
        } else if (kind && markersByRoute[kind]) {
          p.fromArray(markersByRoute[kind]!);
          const radius = (0.018 + 0.006 * Math.sin(clock * 10)) * Math.sqrt(a);
          p.x += Math.cos(i * 1.7 + clock * 3) * radius;
          p.y += Math.sin(i * 1.7 + clock * 3) * radius;
        } else if (digestive) {
          route.getPoint(gastricOnly ? a * 0.72 : a, p);
          p.x += 0.003 * Math.sin(i * 32);
          p.y += 0.003 * Math.cos(i * 13);
        } else if (options.sites.length) {
          const organ = parts[options.sites[i % options.sites.length]];
          const part = organ.geometry.attributes.position;
          p.fromBufferAttribute(
            part,
            Math.floor(((i * 0.3231) % 1) * part.count),
          ).applyMatrix4(organ.matrix);
          p.y += 0.007 * Math.sin(clock * 8 + i);
        } else {
          const r = 0.32 + 0.025 * Math.sin(clock * 6);
          p.set(Math.cos(i * 2.4) * r, 1.19 + 0.38 * Math.sin(i * 2.4), 0);
        }
        p.toArray(seeds, i * 3);
      }
      sparkle.uniforms.power.value = body
        ? shot?.stage.declining
          ? 0.84 * (1 - clock)
          : shot?.stage.interior === "vessel"
            ? 0.48
            : 0.14
        : shot?.stage.organ
          ? 0.76
          : shot || kind
            ? 0.98
            : options.simple
              ? 0.32
              : Math.min(1, options.level + 0.2);
      points.attributes.position.needsUpdate = true;
    }
    renderer.render(scene, camera);
    finish();
  }
  function portraits() {
    livingMotion(parts, shell, skeleton, 0);
    const captures = illustrations(renderer);
    const stage = new T.Scene();
    stage.add(light.clone(), edge.clone(), new T.AmbientLight(0xffeeee, 1.6));
    renderer.setSize(176, 176, false);
    for (const name of atlasParts) {
      const mesh = parts[name].clone();
      const vessel = isVessel(name);
      mesh.rotation.set(0.16, -0.28, name === "Esophagus" ? -0.4 : 0.06);
      const box = new T.Box3().setFromObject(mesh);
      const size = box.getSize(new T.Vector3());
      // Frame a close-up of the branching vessels in the chest. At icon
      // size a whole-body vessel network is thinner than a screen pixel.
      const radius = Math.max(size.x, size.y) * (vessel ? 0.21 : 0.57);
      const view = new T.OrthographicCamera(
        -radius,
        radius,
        radius,
        -radius,
        0.01,
        5,
      );
      view.position.z = 3;
      mesh.position.sub(box.getCenter(new T.Vector3()));
      if (vessel) {
        view.position.y = size.y * 0.25;
        mesh.material = mesh.material.clone();
        mesh.material.uniforms.emission.value = 0.85;
      }
      stage.add(mesh);
      renderer.render(stage, view);
      captures[name] = canvas.toDataURL();
      stage.remove(mesh);
      if (vessel) mesh.material.dispose();
    }
    w = 0;
    thumbs(captures);
  }
  // Fetch shared organs and the selected body in parallel. A user can
  // change body model again while its assets are in flight.
  // Only the currently selected model can mark the scene ready.
  const organsReady = load("organs").then(() => {
    if (!isDead) portraits();
  });
  const loading = new Map<string, Promise<unknown>>();
  const ensureBody = async () => {
    const sex = options.profile.sex.toLowerCase();
    try {
      if (!loading.has(sex)) {
        loading.set(
          sex,
          Promise.all([organsReady, load(sex), load(sex + "-bones")]),
        );
      }
      if (!groups[sex] || !groups[sex + "-bones"]) {
        ready = false;
        onLoad("Loading anatomy…");
      }
      await loading.get(sex);
      if (!isDead && sex === options.profile.sex.toLowerCase()) {
        ready = true;
        redraw();
        onLoad();
      }
    } catch {
      if (!isDead && sex === options.profile.sex.toLowerCase())
        onLoad("Anatomy files could not be loaded. Reload to try again.");
    }
  };
  function reset() {
    fromIsolation = isolated;
    orbit.reset();
    full = false;
    redraw();
  }
  function magnify(scale: number) {
    (options.body ? bodyOrbit : orbit).magnify(scale);
    redraw();
  }
  function resetBody() {
    bodyOrbit.reset();
    redraw();
  }
  canvas.onkeydown = (e) => {
    if (!options.body) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight")
      bodyOrbit.drag(e.key === "ArrowLeft" ? -24 : 24, 0, h, false);
    else if (e.key === "+" || e.key === "=") magnify(1.25);
    else if (e.key === "-") magnify(0.8);
    else if (e.key === "Home") resetBody();
    else return;
    e.preventDefault();
    redraw();
  };
  const pointers = new Map<number, T.Vector2>();
  let tap: T.Vector2 | undefined;
  const raycaster = new T.Raycaster();
  canvas.onpointerdown = (e) => {
    if (pointers.size >= 2 || e.button !== 0) return;
    tap =
      !pointers.size &&
      ready &&
      !options.preview &&
      !options.shot &&
      options.mode === "Anatomy" &&
      !options.focus
        ? new T.Vector2(e.clientX, e.clientY)
        : undefined;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, new T.Vector2(e.clientX, e.clientY));
  };
  // Only cast on a completed tap. A drag or pinch should never unexpectedly
  // focus an organ. Prefer solid organs seen through the fine vessel tree.
  canvas.onpointerup = (e) => {
    if (!tap || !pointers.has(e.pointerId) || !ready || pointers.size !== 1)
      return;
    const point = tap;
    tap = undefined;
    if (Math.hypot(point.x - e.clientX, point.y - e.clientY) > 6) return;
    const box = canvas.getBoundingClientRect();
    point.set(
      (2 * (e.clientX - box.left)) / box.width - 1,
      1 - (2 * (e.clientY - box.top)) / box.height,
    );
    raycaster.setFromCamera(point, camera);
    const hits = raycaster.intersectObjects(Object.values(parts), false);
    const hit = hits.find((h) => !isVessel(h.object.name)) ?? hits[0];
    if (hit) options.select(hit.object.name as AtlasPart);
  };
  canvas.onlostpointercapture = (e) => {
    tap = undefined;
    if (pointers.delete(e.pointerId)) redraw();
  };
  canvas.onpointermove = (e) => {
    const point = pointers.get(e.pointerId);
    if (!point) return;
    if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 6)
      tap = undefined;
    const dx = e.clientX - point.x;
    const dy = e.clientY - point.y;
    if (pointers.size === 2) {
      const [a, b] = pointers.values();
      const distance = a.distanceTo(b);
      point.set(e.clientX, e.clientY);
      if ((!options.shot || options.body) && !options.preview && distance > 8)
        magnify(a.distanceTo(b) / distance);
      return;
    }
    point.set(e.clientX, e.clientY);
    if (options.body) {
      bodyOrbit.drag(dx, dy, h, e.shiftKey);
    } else if (options.shot) {
      look.x = T.MathUtils.clamp(look.x + dx * 0.003, -0.75, 0.75);
      look.y = T.MathUtils.clamp(look.y + dy * 0.002, -0.4, 0.4);
    } else {
      orbit.drag(dx, dy, h, e.shiftKey);
    }
    redraw();
  };
  canvas.onwheel = (e) => {
    if ((options.shot && !options.body) || options.preview) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? h : 1;
    magnify(Math.exp(-e.deltaY * unit * 0.001));
  };
  return {
    update(next: Options) {
      const previous = options;
      options = next;
      if (!!previous?.body !== !!next.body) {
        canvas.tabIndex = next.body ? 0 : -1;
        canvas.setAttribute(
          "aria-label",
          next.body
            ? "Whole body. Use left and right arrows to rotate, plus and minus to zoom, Home to reset."
            : "Rotatable human anatomy",
        );
      }
      const chapter = next.shot?.stage.interior;
      if (chapter && chapter !== previous?.shot?.stage.interior)
        void assets.warm(chapter);
      if (next.upcoming && next.upcoming !== previous?.upcoming)
        void assets.warm(next.upcoming);
      if (next.nextStage && previous?.nextStage !== next.nextStage) {
        if (next.nextStage.target?.organ)
          atlas.warm(next.nextStage.target.organ);
        const organ = next.nextStage.organ;
        if (organ) atlas.warm(organ);
        micro.warm(microKind(next.nextStage));
        const set = tissueSet(organ);
        if (set) void assets.warm(set);
      }
      if (
        next.shot &&
        !next.body &&
        (previous?.shot?.stage !== next.shot.stage || previous?.body)
      ) {
        micro.warm(microKind(next.shot.stage));
        const set = tissueSet(next.shot.stage.organ);
        if (set) void assets.warm(set);
      }
      if (
        previous?.firstPerson !== next.firstPerson ||
        previous?.drug !== next.drug ||
        !next.playing
      )
        continuity.reset();
      if (previous?.shot?.stage !== next.shot?.stage) look.set(0, 0);
      if (
        previous &&
        (previous.focus !== next.focus ||
          previous.drug !== next.drug ||
          previous.preview !== next.preview)
      )
        reset();
      if (previous?.shot && !next.shot) {
        continuity.release();
        bodyOrbit = new AtlasOrbit();
        interior?.dispose();
        interior = undefined;
        section?.dispose();
        section = undefined;
        diagrams?.dispose();
        diagrams = undefined;
      }
      if (previous?.profile.sex !== next.profile.sex) ensureBody();
      redraw();
    },
    magnify,
    resetBody,
    reset,
    fit() {
      reset();
      full = true;
    },
    rotate(turn: boolean) {
      auto = turn;
      redraw();
    },
    dispose() {
      isDead = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      assets.dispose();
      atlas.dispose();
      shapes.forEach((shape) => shape.dispose());
      Object.values(parts).forEach((m) => m.material.dispose());
      shell.dispose();
      skeleton.dispose();
      disposeTree(lenses.Male);
      disposeTree(lenses.Female);
      sparkle.dispose();
      points.dispose();
      disposeTree(pulse);
      disposeTree(bead);
      disposeTree(track);
      interior?.dispose();

      diagrams?.dispose();
      section?.dispose();
      micro.dispose();
      continuity.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
