import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Profile, Location, Drug } from "../science";
import type { RouteView } from "../atlas";
import { peptideName, type Region } from "../delivery";
import type { Shot } from "../journey";
import { illustrations, disposeTree } from "./objects";
import { vertexShader, fragmentShader, tissue, creases } from "./materials";
import { createInterior } from "./interior";
import { fitFemalePose } from "./pose";

export const modes = ["Anatomy", "X-ray", "Surface"] as const;
export type Mode = (typeof modes)[number];
export type Options = {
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
  focus: Location | null;
  level: number;
  active: boolean;
  oral: boolean;
  elapsed: number;
  shot: Shot | null;
};
const anchors: Record<Location | "Esophagus", number[]> = {
  Brain: [0.026, 1.644, 0.005],
  Esophagus: [0, 1.406, -0.025],
  Heart: [0.038, 1.293, 0.07],
  Pancreas: [-0.015, 1.114, 0.075],
  Stomach: [0.06, 1.18, 0.075],
  Liver: [-0.08, 1.194, 0.045],
  Kidneys: [-0.079, 1.091, -0.04],
  Arteries: [-0.048, 1.36, 0.02],
  Intestines: [0.065, 0.988, 0.07],
};
export function createScene(
  host: HTMLDivElement,
  onLoad: (error?: string) => void,
  thumbs: (data: Record<string, string>) => void,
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
  const loader = new GLTFLoader();
  const parts: Record<string, T.Mesh<T.BufferGeometry, T.ShaderMaterial>> = {};
  const uniforms = {
    strength: { value: 1 },
    tone: { value: new T.Color() },
    age: { value: 0 },
    solid: { value: false },
    bones: { value: false },
  };
  const shell = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
  });
  const skeleton = new T.MeshPhongMaterial({
    color: 0xbce5ff,
    emissive: 0x142c45,
    transparent: true,
    depthWrite: false,
    side: T.FrontSide,
  });
  let interior: ReturnType<typeof createInterior> | undefined;
  let isDead = false;
  const groups: Record<string, T.Group> = {};
  const geometries = new Set<T.BufferGeometry>();
  const vesselPoses = new Map<
    string,
    Record<Profile["sex"], T.BufferGeometry>
  >();
  const load = async (name: string) => {
    const { scene: model } = await loader.loadAsync("/models/" + name + ".glb");
    model.traverse((node) => {
      if (!(node instanceof T.Mesh)) return;
      node.material.dispose();
      if (isDead) {
        node.geometry.dispose();
        return;
      }
      geometries.add(node.geometry);
      if (name === "female" || name === "female-bones") {
        fitFemalePose(
          node.geometry,
          name === "female" ? "surface" : "skeleton",
        );
      } else node.geometry.computeVertexNormals();
      if (node.name === "Surface") {
        node.material = shell;
        node.renderOrder = 12;
      } else if (node.name === "Skeleton") {
        node.material = skeleton;
        node.renderOrder = 2;
      } else {
        creases(node.geometry);
        if (node.name === "Arteries" || node.name === "Veins") {
          const fitted = node.geometry.clone();
          fitFemalePose(fitted, "vessels");
          geometries.add(fitted);
          vesselPoses.set(node.name, { Male: node.geometry, Female: fitted });
        }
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
    vertexShader: `uniform float resolution;void main(){gl_PointSize=7.*resolution;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float power;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.69,.19,(1.-smoothstep(.0,1.,d))*power);}`,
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
  let yaw = -0.42,
    pitch = 0,
    zoom = 1,
    pan = 0,
    full = false,
    auto = false;
  let w = 0,
    h = 0,
    frame = 0,
    dirty = true,
    last = 0;
  const resize = new ResizeObserver(() => {
    dirty = true;
  });
  resize.observe(host);
  const head = new T.Vector3();
  const labels = new Map<string, HTMLElement>();
  const markers = () =>
    host
      .querySelectorAll<HTMLElement>("[data-point]")
      .forEach((el) => labels.set(el.dataset.point!, el));

  function approach(shot: Shot | null) {
    return shot?.stage.interior === "passage" && shot.progress < 0.25;
  }
  const siteAnchor = (region: Region): [number, number, number] => {
    const female = options.profile.sex === "Female";
    switch (region) {
      case "Upper arm":
        return female ? [0.256, 1.264, -0.015] : [0.225, 1.264, -0.024];
      case "Abdomen":
        return [-0.067, 1.052, female ? 0.105 : 0.088];
      case "Thigh":
        return [female ? 0.132 : 0.105, 0.657, 0.067];
    }
  };
  const pulse = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { phase: { value: 0 } },
      vertexShader: `varying vec2 xy;
      void main(){xy=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 xy;
      uniform float phase;
      void main(){
        float d=length(xy), a=atan(xy.y,xy.x);
        float sweep=fract(phase*3.);
        float wave=exp(-abs(d-.14-.27*sweep)*120.)*(1.-sweep);
        float tick=smoothstep(.84,.94,cos(36.*a-3.*phase));
        float ring=exp(-abs(d-.145)*280.)+tick*exp(-abs(d-.19)*63.);
        float glow=exp(-d*d*48.)+.86*exp(-d*d*1400.);
        vec3 c=vec3(1.,.43,.068)*glow+vec3(1.,.9,.54)*ring+vec3(.09,.78,1.)*wave;
        gl_FragColor=vec4(c,(1.-smoothstep(.33,.5,d))*(1.-smoothstep(.78,1.,phase))*smoothstep(.01,.19,max(c.r,c.b)));
      }`,
    }),
  );
  pulse.renderOrder = 20;
  scene.add(pulse);
  function prepare() {
    const { mode, profile, sites, shot } = options;
    const focus = shot ? shot.stage.organ : options.focus;
    const targetRoute = shot?.stage.route;
    const overview = options.simple && !shot;
    const compact = overview && w < 740;
    const wideOverview = overview && !compact && !options.preview;
    const frameX = wideOverview ? 0.563 : shot && w / h > 1.05 ? 0.612 : 0.5;
    const progress = shot?.progress ?? 0;
    const key = profile.sex.toLowerCase();
    for (const [name, group] of Object.entries(groups)) {
      group.visible =
        name === key ||
        (name === key + "-bones" && mode !== "Surface") ||
        (name === "organs" && mode === "Anatomy");
    }
    uniforms.tone.value.set(profile.tone);
    uniforms.age.value = Math.max(0, (profile.age - 40) / 50);
    uniforms.solid.value = mode === "Surface";
    uniforms.bones.value = mode === "X-ray";
    uniforms.strength.value = focus ? 0.22 : 1;
    shell.depthWrite = mode === "Surface";
    skeleton.opacity = mode === "X-ray" ? 0.91 : focus ? 0.032 : 0.127;
    for (const [name, obj] of Object.entries(parts)) {
      const target = focus
        ? name === focus
        : !options.preview && sites.includes(name as Location);
      const vessel = vesselPoses.get(name);
      if (vessel) obj.geometry = vessel[profile.sex];
      const opacity = focus
        ? target
          ? 1
          : vessel
            ? 0.115
            : 0.046
        : name === "Liver"
          ? 0.81
          : name === "Lungs"
            ? 0.235
            : name === "Airways"
              ? 0.36
              : vessel
                ? 0.75
                : target
                  ? 1
                  : 0.91;
      obj.material.uniforms.opacity.value = opacity;
      obj.material.depthWrite = opacity > 0.5;
      obj.renderOrder =
        name === "Liver" ? 10 : target ? 9 : vessel ? 7 : opacity > 0.5 ? 5 : 3;
      obj.material.uniforms.emission.value = vessel
        ? 0.48
        : target
          ? 0.092 + 0.08 * Math.min(1, options.level)
          : 0.028;
    }
    const height = profile.height / 175;
    const width = T.MathUtils.clamp(
      Math.pow(profile.weight / 75, 0.42) / Math.pow(height, 0.36),
      0.72,
      1.53,
    );
    anatomy.scale.set(width, height, width);
    const sweep = T.MathUtils.smoothstep(progress, 0, 1);
    anatomy.rotation.x = shot ? 0.11 * Math.sin(progress * 4) : pitch;
    anatomy.rotation.y = shot
      ? (focus === "Kidneys" ? Math.PI : targetRoute === "Ear" ? -1.53 : 0) -
        0.64 +
        1.28 * sweep
      : yaw;
    if (shot) {
      anatomy.rotation.y += look.x;
      anatomy.rotation.x += look.y;
    }
    const round = Math.max(0, profile.age - 35) / 55;
    anatomy.rotation.x += round * 0.095;
    const ratio = w / h;
    const marker = targetRoute && markersByRoute[targetRoute];
    const targetSize =
      focus === "Arteries"
        ? 1.38
        : focus === "Brain" || focus === "Stomach" || focus === "Pancreas"
          ? 0.28
          : 0.415;
    let view =
      (focus || marker || targetRoute === "Airways"
        ? Math.max(
            (focus ? targetSize : targetRoute === "Airways" ? 0.67 : 0.4) *
              Math.max(width, height),
            (0.37 * width) / ratio,
          ) * (shot ? 1.34 - 0.36 * sweep : 1.13)
        : full
          ? Math.max(2.07 * height, (1.14 * width) / ratio)
          : overview
            ? Math.max(
                options.preview
                  ? 1.12 * (0.35 + 0.65 * height)
                  : (compact ? 1.13 : 1.038) * height,
                (0.69 * width) / ratio,
              )
            : Math.max(1.28 * height, (0.76 * width) / ratio)) /
      (shot ? 1 : zoom);
    const selecting = options.planning && options.site && !shot;
    const region = shot?.stage.site;
    if (selecting)
      view = Math.max(
        1.51 * height,
        ((profile.sex === "Female" ? 1.13 : 0.92) * width) / ratio,
      );
    const entering = approach(shot);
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
    camera.left = (-view * ratio) / 2;
    camera.right = -camera.left;
    camera.top = view / 2;
    camera.bottom = -view / 2;
    camera.updateProjectionMatrix();
    head.set(0, full ? 0.86 : overview ? 1.255 : 1.22, 0);
    if (selecting) head.y = 1.064;
    if (region) {
      const push = T.MathUtils.smootherstep(progress / 0.4, 0, 0.74);
      head
        .set(0, 1.045, 0)
        .lerp(p.fromArray(siteAnchor(region)), 0.25 + 0.75 * push);
    }
    if (focus) head.fromArray(anchors[focus]);
    if (focus === "Arteries") head.set(0, 1.1, 0);
    if (focus === "Kidneys" || focus === "Liver" || focus === "Intestines")
      head.x = 0;
    if (marker) head.fromArray(marker);
    if (targetRoute === "Airways") head.set(0, 1.408, 0);
    if (entering) route.getPoint(progress * 1.2, head);
    head.multiply(anatomy.scale).applyEuler(anatomy.rotation);
    const offsetY = shot && ratio < 1.05 ? 0.145 * view : 0;
    anatomy.position.set(
      -head.x + (frameX - 0.5) * ratio * view,
      -head.y + (shot ? 0 : pan) + offsetY,
      0,
    );
    anatomy.updateMatrixWorld();
    camera.updateMatrixWorld();
    pulse.visible = !!region;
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
    labels.clear();
    markers();
    const edges = [-100, -100];
    for (const [name, el] of [...labels].sort(
      ([a], [b]) => anchors[b as Location][1] - anchors[a as Location][1],
    )) {
      const p = new T.Vector3()
        .fromArray(anchors[name as Location])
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
            ? 46
            : 84
          : wideOverview
            ? w * 0.26
            : 12;
      const room = (side === 1 ? w - left : left) - reserve - el.offsetWidth;
      const len = Math.min(
        room,
        wideOverview ? Math.min(h * 0.28, w * 0.153) : w * 0.204,
      );
      const dy = Math.round(
        Math.max(
          20 - top,
          edges[edge] + 36 - top,
          (name === "Stomach" ? 1 : -1) * Math.min(len * 0.23, 35),
        ),
      );
      const x = left + side * len - (side === 1 ? 0 : el.offsetWidth);
      el.style.left = x + "px";
      el.style.top = top + dy + "px";
      el.classList.toggle("left", side < 0);
      const hidden =
        top < 20 ||
        top + dy < 18 ||
        top + dy > h - 51 ||
        len < 13 ||
        Math.abs(dy) > 75;
      el.style.visibility = hidden ? "hidden" : "visible";
      if (hidden) continue;
      edges[edge] = top + dy;
      const start = side === 1 ? 0 : el.offsetWidth;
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
  const route = new T.CatmullRomCurve3([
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
  // A route marker locates directory products without inferring an injection site.
  const airway = new T.CatmullRomCurve3([
    new T.Vector3(0, 1.537, 0.092),
    new T.Vector3(0, 1.49, 0.0),
    new T.Vector3(0, 1.37, 0.02),
    new T.Vector3(0.055, 1.32, 0.02),
  ]);
  const markersByRoute: Partial<Record<RouteView, number[]>> = {
    Mouth: [0, 1.537, 0.092],
    Skin: [-0.166, 1.33, 0.045],
    Nose: [0, 1.572, 0.102],
    Eye: [0.029, 1.6, 0.077],
    Ear: [0.084, 1.57, -0.006],
    "Pelvic region": [0, 0.879, 0.02],
    Abdomen: [0, 1.05, 0.07],
    "Kidney region": [-0.079, 1.091, -0.04],
  };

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
  function animate(now: number) {
    if (isDead) return;
    frame = requestAnimationFrame(animate);
    if (!options || !host.clientWidth || !host.clientHeight) return;
    if (!dirty && ((!auto && !options.active) || now - last < 30)) return;
    if (w !== host.clientWidth || h !== host.clientHeight) {
      w = host.clientWidth;
      h = host.clientHeight;
      renderer.setPixelRatio(
        Math.min(2, window.devicePixelRatio, Math.sqrt(3350000 / (w * h))),
      );
      renderer.setSize(w, h, false);
      sparkle.uniforms.resolution.value = renderer.getPixelRatio();
    }
    if (auto) yaw += Math.min(60, now - last) * 0.00033;
    last = now;
    dirty = false;
    const shot = options.shot;
    const entering = approach(shot);
    const dive = shot?.stage.site && shot.progress < 0.4;
    if (shot?.stage.interior && !entering && !dive) {
      interior ??= createInterior(renderer);
      interior.render(
        shot.stage.interior,
        shot.stage.interior === "passage"
          ? (shot.progress - 0.25) / 0.75
          : shot.stage.site
            ? (shot.progress - 0.4) / 0.6
            : shot.progress,
        options.drug,
        options.imprint,
        look,
      );
      return;
    }
    prepare();
    const kind = shot?.stage.route ?? options.directory;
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
    if (track.visible || entering)
      for (const line of track.children) {
        const geo = (line as T.Mesh).geometry;
        geo.setDrawRange(0, gastricOnly ? 86 * 8 * 6 : Infinity);
      }
    bead.visible = entering;
    if (entering) {
      route.getPoint(shot!.progress * 1.2, bead.position);
      track.visible = true;
    }
    flow.visible =
      !options.preview &&
      options.mode === "Anatomy" &&
      (options.simple || options.elapsed >= 0 || !!shot);
    if (flow.visible) {
      const clock = shot ? shot.progress : options.active ? now * 0.00014 : 0;
      const focus = shot ? shot.stage.organ : options.focus;
      const mesh = focus ? parts[focus].geometry.attributes.position : null;
      for (let i = 0; i < seeds.length / 3; i++) {
        const a = (i * 0.61803 + clock) % 1;
        if (entering) {
          route.getPoint(Math.max(0, shot!.progress * 1.2 - a * 0.09), p);
          p.x += 0.005 * Math.sin(i * 7);
          p.y += 0.004 * Math.cos(i * 5);
        } else if (shot?.stage.site) {
          p.fromArray(siteAnchor(shot.stage.site));
          const spread = 0.009 + 0.065 * clock;
          const angle = i * 2.4 + clock * 7;
          p.x += Math.cos(angle) * Math.sqrt(a) * spread;
          p.y += Math.sin(angle) * Math.sqrt(a) * spread;
          p.z += 0.051 * Math.cos(i * 16) * (1 - clock);
        } else if (mesh) {
          const idx = Math.floor(((i * 0.3231) % 1) * mesh.count);
          p.fromBufferAttribute(mesh, idx);
          p.y += 0.007 * Math.sin(clock * 8 + i);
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
          const part =
            parts[options.sites[i % options.sites.length]].geometry.attributes
              .position;
          p.fromBufferAttribute(
            part,
            Math.floor(((i * 0.3231) % 1) * part.count),
          );
          p.y += 0.007 * Math.sin(clock * 8 + i);
        } else {
          const r = 0.32 + 0.025 * Math.sin(clock * 6);
          p.set(Math.cos(i * 2.4) * r, 1.19 + 0.38 * Math.sin(i * 2.4), 0);
        }
        p.toArray(seeds, i * 3);
      }
      sparkle.uniforms.power.value = shot?.stage.organ
        ? 0.76
        : shot || kind
          ? 0.98
          : options.simple
            ? 0.32
            : Math.min(1, options.level + 0.2);
      points.attributes.position.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }
  function portraits() {
    const captures = illustrations(renderer);
    const stage = new T.Scene();
    stage.add(light.clone(), edge.clone(), new T.AmbientLight(0xffeeee, 1.6));
    renderer.setSize(176, 176, false);
    for (const name of Object.keys(anchors)) {
      const mesh = parts[name].clone();
      mesh.rotation.set(0.16, -0.28, 0.06);
      const box = new T.Box3().setFromObject(mesh);
      const size = box.getSize(new T.Vector3());
      const radius = Math.max(size.x, size.y) * 0.57;
      let view = new T.OrthographicCamera(
        -radius,
        radius,
        radius,
        -radius,
        0.01,
        5,
      );
      view.position.z = 3;
      mesh.position.sub(box.getCenter(new T.Vector3()));
      stage.add(mesh);
      renderer.render(stage, view);
      captures[name] = canvas.toDataURL();
      stage.remove(mesh);
    }
    w = 0;
    thumbs(captures);
  }
  // A user can change body model again while its assets are in flight.
  // Only the currently selected model can mark the scene ready.
  const loading = new Map<string, Promise<unknown>>();
  const ensureBody = async () => {
    const sex = options.profile.sex.toLowerCase();
    try {
      if (!loading.has(sex)) {
        loading.set(sex, Promise.all([load(sex), load(sex + "-bones")]));
      }
      if (!groups[sex] || !groups[sex + "-bones"]) onLoad("Loading anatomy…");
      await loading.get(sex);
      if (!isDead && sex === options.profile.sex.toLowerCase()) {
        dirty = true;
        onLoad();
      }
    } catch {
      if (!isDead && sex === options.profile.sex.toLowerCase())
        onLoad("Anatomy files could not be loaded. Reload to try again.");
    }
  };
  load("organs")
    .then(() => {
      if (isDead) return;
      portraits();
      ensureBody();
      frame = requestAnimationFrame(animate);
    })
    .catch(() => onLoad("The 3D atlas could not load. Reload to try again."));
  function reset() {
    yaw = -0.42;
    pitch = pan = 0;
    zoom = 1;
    full = false;
    dirty = true;
  }
  function magnify(scale: number) {
    zoom = T.MathUtils.clamp(zoom * scale, 0.55, 3);
    dirty = true;
  }
  let startX = 0,
    startY = 0;
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    startX = e.clientX;
    startY = e.clientY;
  };
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    if (options.shot) {
      look.x = T.MathUtils.clamp(
        look.x + (e.clientX - startX) * 0.003,
        -0.75,
        0.75,
      );
      look.y = T.MathUtils.clamp(
        look.y + (e.clientY - startY) * 0.002,
        -0.4,
        0.4,
      );
      startX = e.clientX;
      startY = e.clientY;
      dirty = true;
      return;
    }
    yaw += (e.clientX - startX) * 0.009;
    if (e.shiftKey || zoom > 1.15)
      pan = T.MathUtils.clamp(
        pan - ((e.clientY - startY) * 1.4) / h / zoom,
        -1.5,
        1.5,
      );
    else
      pitch = T.MathUtils.clamp(
        pitch + (e.clientY - startY) * 0.004,
        -0.65,
        0.65,
      );
    startX = e.clientX;
    startY = e.clientY;
    dirty = true;
  };
  canvas.onwheel = (e) => {
    if (options.shot || options.preview) return;
    e.preventDefault();
    magnify(Math.exp(-e.deltaY * 0.001));
  };
  return {
    update(next: Options) {
      const previous = options;
      options = next;
      if (previous?.shot?.stage !== next.shot?.stage) look.set(0, 0);
      if (
        previous &&
        (previous.focus !== next.focus ||
          previous.drug !== next.drug ||
          previous.preview !== next.preview)
      )
        reset();
      if (previous?.shot && !next.shot) {
        interior?.dispose();
        interior = undefined;
      }
      if (
        previous &&
        previous.profile.sex !== next.profile.sex &&
        groups.organs
      )
        ensureBody();
      dirty = true;
    },
    magnify,
    reset,
    fit() {
      reset();
      full = true;
    },
    rotate(turn: boolean) {
      auto = turn;
      dirty = true;
    },
    dispose() {
      isDead = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      geometries.forEach((g) => g.dispose());
      Object.values(parts).forEach((m) => m.material.dispose());
      shell.dispose();
      skeleton.dispose();
      sparkle.dispose();
      points.dispose();
      disposeTree(pulse);
      disposeTree(bead);
      disposeTree(track);
      interior?.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
