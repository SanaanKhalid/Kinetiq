import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  Box,
  ScanLine,
  UserRound,
  Maximize,
  Minimize,
  Plus,
  Minus,
  Scan,
  Rotate3D,
  Tags,
  Orbit,
  Focus,
  Route,
  X,
} from "lucide-react";
import { type Profile, type Location } from "./science.ts";

const modes = ["Anatomy", "X-ray", "Surface"] as const;
export type Mode = (typeof modes)[number];
type Options = {
  directory?: import("./atlas.ts").RouteView;
  profile: Profile;
  mode: Mode;
  sites: Location[];
  focus: Location | null;
  level: number;
  active: boolean;
  oral: boolean;
  elapsed: number;
  tour: number | null;
};
const colors: Record<string, number> = {
  Brain: 0xea949b,
  Heart: 0xcc4056,
  Stomach: 0xf59083,
  Intestines: 0xce786d,
  Pancreas: 0xffbd50,
  Arteries: 0xe65566,
  Veins: 0x458dd9,
  Liver: 0xa83e4e,
  Kidneys: 0xc35261,
  Lungs: 0xc67e94,
  Airways: 0x82bcd9,
  Esophagus: 0xd88688,
};
const anchors: Record<Location, number[]> = {
  Brain: [0.038, 1.635, 0.02],
  Heart: [0.038, 1.293, 0.07],
  Pancreas: [-0.015, 1.114, 0.075],
  Stomach: [0.06, 1.18, 0.075],
  Liver: [-0.08, 1.194, 0.045],
  Kidneys: [-0.079, 1.091, -0.04],
  Arteries: [-0.048, 1.36, 0.02],
  Intestines: [0.065, 0.988, 0.07],
};
const vertexShader = `
 varying vec3 n;
 varying vec3 pos;
 void main(){
  n=normalize(normalMatrix*normal);
  pos=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const fragmentShader = `
 varying vec3 n;
 varying vec3 pos;
 uniform vec3 tone;
 uniform float age;
 uniform bool solid;
 uniform bool bones;
 void main(){
  vec3 N=normalize(n);
  float rim=pow(1.-abs(N.z),2.0);
  float light=clamp(dot(N,normalize(vec3(-.55,.6,.65))),0.,1.);
  float spec=pow(max(dot(N,normalize(vec3(-.6,.4,1.))),0.),22.);
  if(solid){
    float y=pos.y;
    float sleeve=1.-smoothstep(.194,.224,abs(pos.x));
    bool suit=(y>.64 && y<1.435 && (sleeve>.1 || y>1.28)) || (y>.58 && y<.93 && abs(pos.x)<.2);
    vec3 color=suit?vec3(.026,.10,.18):tone;
    if(!suit && y>1.635 && pos.z<.045+(.055*sin(pos.y*7.))) color=mix(vec3(.045,.03,.024),vec3(.38),age);
    color=color*(.42+light*.8)+.09*spec+vec3(.14,.26,.34)*rim;
    gl_FragColor=vec4(color,1.);
  }else{
    vec3 tint=mix(vec3(.025,.19,.38),vec3(.18,.64,.94),light);
    vec3 color=tint+vec3(.42,.78,1.)*rim+vec3(.26,.69,1.)*spec;
    float opacity=.056+.15*light+.65*rim+.17*spec;
    gl_FragColor=vec4(color,opacity*(bones?.63:1.));
  }
  #include <colorspace_fragment>
 }`;

function createScene(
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
  const camera = new T.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.01, 10);
  camera.position.z = 3;
  scene.add(anatomy, new T.HemisphereLight(0xe2f5ff, 0x61485a, 1.75));
  const light = new T.DirectionalLight(0xfff9f1, 2.1);
  light.position.set(-2, 3, 3);
  const edge = new T.DirectionalLight(0x81dfff, 2.4);
  edge.position.set(2, 1, -3);
  scene.add(light, edge);
  const loader = new GLTFLoader();
  const parts: Record<
    string,
    T.Mesh<T.BufferGeometry, T.MeshPhongMaterial>
  > = {};
  const uniforms = {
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
  let isDead = false;
  const groups: Record<string, T.Group> = {};
  const geometries = new Set<T.BufferGeometry>();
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
      node.geometry.computeVertexNormals();
      if (node.name === "Surface") {
        node.material = shell;
        node.renderOrder = 12;
      } else if (node.name === "Skeleton") {
        node.material = skeleton;
        node.renderOrder = 2;
      } else {
        node.material = new T.MeshPhongMaterial({
          color: colors[node.name],
          shininess: 28,
          specular: 0x38272d,
          transparent: true,
          depthWrite: true,
          side: T.DoubleSide,
        });
        node.material.forceSinglePass = true;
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
    fragmentShader: `uniform float power;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.12,1.,.88,(1.-smoothstep(.0,1.,d))*power);}`,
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
  let yaw = -0.14,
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
  function prepare() {
    const { mode, profile, sites, focus } = options;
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
    shell.depthWrite = mode === "Surface";
    skeleton.opacity = mode === "X-ray" ? 0.88 : focus ? 0.055 : 0.145;
    for (const [name, obj] of Object.entries(parts)) {
      const target = sites.includes(name as Location);
      const vessel = name === "Arteries" || name === "Veins";
      const opacity =
        focus && focus !== name
          ? 0.085
          : target
            ? 1
            : vessel
              ? 0.53
              : name === "Lungs"
                ? 0.43
                : name === "Airways"
                  ? 0.49
                  : 0.74;
      obj.material.opacity = opacity;
      obj.material.depthWrite = opacity > 0.5;
      obj.renderOrder = opacity > 0.9 ? 9 : vessel ? 7 : opacity > 0.5 ? 5 : 3;
      obj.material.emissive.set(target ? colors[name] : 0);
      obj.material.emissiveIntensity = 0.16 + 0.22 * Math.min(1, options.level);
    }
    const height = profile.height / 175;
    const width = T.MathUtils.clamp(
      Math.pow(profile.weight / 75, 0.42) / Math.pow(height, 0.36),
      0.72,
      1.53,
    );
    anatomy.scale.set(width, height, width);
    anatomy.rotation.x = pitch;
    anatomy.rotation.y = yaw;
    const round = Math.max(0, profile.age - 35) / 55;
    anatomy.rotation.x += round * 0.095;
    const ratio = w / h;
    const view =
      (focus
        ? 0.48 * Math.max(width, height)
        : full
          ? Math.max(2.22, 2.22 * height, (1.14 * width) / ratio)
          : Math.max(1.33, 1.29 * height, (0.82 * width) / ratio)) / zoom;
    camera.left = (-view * ratio) / 2;
    camera.right = -camera.left;
    camera.top = view / 2;
    camera.bottom = -view / 2;
    camera.updateProjectionMatrix();
    head.set(0, full ? 0.86 : 1.22, 0);
    if (focus) head.fromArray(anchors[focus]);
    head.multiply(anatomy.scale).applyEuler(anatomy.rotation);
    anatomy.position.set(-head.x, -head.y + pan, 0);
    anatomy.updateMatrixWorld();
    camera.updateMatrixWorld();
    labels.clear();
    markers();
    for (const [name, el] of labels) {
      const p = new T.Vector3()
        .fromArray(anchors[name as Location])
        .applyMatrix4(anatomy.matrixWorld)
        .project(camera);
      const left = (w * (1 + p.x)) / 2,
        top = (h * (1 - p.y)) / 2;
      const side = anchors[name as Location][0] > 0 ? 1 : -1;
      const length = Math.max(
        20,
        Math.min(w * 0.235, side === 1 ? w - left - 104 : left - 104),
      );
      el.style.left = left + "px";
      el.style.top = top + "px";
      el.style.setProperty("--line", length + "px");
      el.classList.toggle("left", side < 0);
      el.style.visibility =
        top < 62 || top > h - 40 || left < 35 || left > w - 35
          ? "hidden"
          : "visible";
    }
  }
  const route = new T.CatmullRomCurve3([
    new T.Vector3(0, 1.537, 0.092),
    new T.Vector3(0, 1.49, -0.005),
    new T.Vector3(0, 1.33, -0.012),
    new T.Vector3(0.008, 1.21, 0.01),
    new T.Vector3(0.063, 1.16, 0.057),
    new T.Vector3(0.018, 1.04, 0.053),
  ]);
  // Only a route marker is drawn for directory products. No tissue targets or
  // uptake are inferred from an ingredient name or an injection device.
  const airway = new T.CatmullRomCurve3([
    new T.Vector3(0, 1.537, 0.092),
    new T.Vector3(0, 1.49, 0.0),
    new T.Vector3(0, 1.37, 0.02),
    new T.Vector3(0.055, 1.32, 0.02),
  ]);
  const markersByRoute: Partial<
    Record<import("./atlas.ts").RouteView, number[]>
  > = {
    Mouth: [0, 1.537, 0.092],
    Skin: [-0.166, 1.33, 0.045],
    Nose: [0, 1.572, 0.102],
    Eye: [0.029, 1.6, 0.077],
    Ear: [0.084, 1.57, -0.006],
    "Pelvic region": [0, 0.879, 0.02],
    Abdomen: [0, 1.05, 0.07],
    "Kidney region": [-0.079, 1.091, -0.04],
  };
  function animate(now: number) {
    if (isDead) return;
    frame = requestAnimationFrame(animate);
    if (!options || !host.clientWidth || !host.clientHeight) return;
    if (!dirty && ((!auto && !options.active) || now - last < 33)) return;
    if (w !== host.clientWidth || h !== host.clientHeight) {
      w = host.clientWidth;
      h = host.clientHeight;
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
      renderer.setSize(w, h, false);
      sparkle.uniforms.resolution.value = renderer.getPixelRatio();
    }
    if (auto) yaw += Math.min(60, now - last) * 0.00033;
    last = now;
    prepare();
    flow.visible =
      options.mode === "Anatomy" &&
      (options.elapsed >= 0 || options.tour !== null);
    if (flow.visible) {
      // The guided route is a separate schematic animation on a paused timeline.
      const { tour, oral } = options;
      const t = tour === null ? options.elapsed : tour * (oral ? 1.25 : 2.5);
      const journey = options.oral ? 0.5 : 1;
      const path = options.focus ? [options.focus] : options.sites;
      const clock =
        tour !== null ? tour * 1.3 : options.active ? now * 0.00025 : t * 0.04;
      for (let i = 0; i < seeds.length / 3; i++) {
        const a = (i * 0.618 + clock) % 1;
        let p = new T.Vector3();
        if (options.directory) {
          const kind = options.directory;
          const prog =
            tour === null
              ? a
              : Math.min(1, Math.max(0, tour * 1.35 - (i % 21) / 55));
          if (kind === "Digestive tract" || kind === "Airways") {
            p = (kind === "Digestive tract" ? route : airway).getPoint(prog);
            if (kind === "Airways" && i % 2) p.x *= -1;
          } else if (markersByRoute[kind]) {
            p.fromArray(markersByRoute[kind]!);
            const radius = (tour === null ? 0.65 : 1 - prog) * 0.047;
            p.x += Math.cos(i * 2.4) * radius;
            p.y += Math.sin(i * 2.4) * radius;
          } else {
            // A surrounding pulse signals a scheduled event with unspecified site.
            const r = 0.32 + 0.025 * Math.sin(clock * 6);
            p.set(Math.cos(i * 2.4) * r, 1.19 + 0.38 * Math.sin(i * 2.4), 0);
          }
        } else if (t < journey && options.oral)
          p = route.getPoint(Math.min(1, (t / journey) * 0.93 + 0.07 * a));
        else {
          const dest = new T.Vector3().fromArray(
            anchors[path[i % path.length]],
          );
          const start = options.oral
            ? new T.Vector3(0.018, 1.04, 0.053)
            : new T.Vector3(-0.09, 1.014, 0.11);
          const phase =
            tour !== null
              ? Math.min(
                  1,
                  Math.max(
                    0,
                    ((tour - (oral ? 0.4 : 0)) / (oral ? 0.6 : 1)) * 1.38 -
                      a * 0.37,
                  ),
                )
              : t < journey
                ? (a * t) / journey
                : a;
          p.lerpVectors(start, dest, phase);
          p.x += Math.sin(phase * Math.PI * 2) * 0.024;
          p.z += Math.sin(phase * Math.PI) * 0.04;
        }
        p.x += Math.sin(i * 32.66) * 0.009;
        p.y += Math.cos(i * 7.93) * 0.008;
        p.toArray(seeds, i * 3);
      }
      sparkle.uniforms.power.value =
        tour !== null || t < journey ? 0.96 : Math.min(1, options.level) * 1.2;
      points.attributes.position.needsUpdate = true;
    }
    renderer.render(scene, camera);
    dirty = false;
  }
  function portraits() {
    const captures: Record<string, string> = {};
    const stage = new T.Scene();
    stage.add(light.clone(), edge.clone(), new T.AmbientLight(0xffeeee, 1.6));
    renderer.setSize(136, 136, false);
    for (const name of Object.keys(anchors)) {
      const mesh = parts[name].clone();
      mesh.rotation.set(0.16, -0.28, 0.06);
      const box = new T.Box3().setFromObject(mesh);
      const size = box.getSize(new T.Vector3());
      const radius = Math.max(size.x, size.y) * 0.57;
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
      stage.add(mesh);
      renderer.render(stage, view);
      captures[name] = canvas.toDataURL();
      stage.remove(mesh);
    }
    w = 0;
    thumbs(captures);
  }
  const ensureBody = async () => {
    const sex = options.profile.sex.toLowerCase();
    try {
      await Promise.all([load(sex), load(sex + "-bones")]);
      if (!isDead) {
        dirty = true;
        onLoad();
      }
    } catch {
      if (!isDead)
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
    yaw = -0.14;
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
    e.preventDefault();
    magnify(Math.exp(-e.deltaY * 0.001));
  };
  return {
    update(next: Options) {
      const previous = options;
      options = next;
      if (previous && previous.focus !== next.focus) reset();
      if (
        previous &&
        previous.profile.sex !== next.profile.sex &&
        !groups[next.profile.sex.toLowerCase()]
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
      renderer.dispose();
      canvas.remove();
    },
  };
}

type Props = Omit<Options, "tour"> & {
  pause: () => void;
  drugName: string;
  setMode: (m: Mode) => void;
  select: (s: Location | null) => void;
  thumbs: (data: Record<string, string>) => void;
};
export function Body(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<ReturnType<typeof createScene> | null>(null);
  const [expanded, expand] = useState(false);
  const [spin, rotate] = useState(false);
  const [tags, toggle] = useState(true);
  const [tour, follow] = useState<number | null>(null);
  const touring = tour !== null;
  useEffect(() => {
    follow(null);
  }, [props.drugName, props.mode, props.focus, props.elapsed]);
  useEffect(() => {
    if (!touring) return;
    const start = performance.now();
    const id = setInterval(() => {
      const progress = (performance.now() - start) / 8100;
      follow(progress < 1 ? progress : null);
    }, 40);
    return () => clearInterval(id);
  }, [touring]);
  const [status, message] = useState("Loading anatomy…");
  useEffect(() => {
    try {
      view.current = createScene(
        host.current!,
        (error) => message(error ?? ""),
        props.thumbs,
      );
    } catch {
      message("Enable WebGL 2 to view the 3D atlas.");
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") expand(false);
    };
    window.addEventListener("keydown", esc);
    return () => {
      view.current?.dispose();
      window.removeEventListener("keydown", esc);
    };
  }, []);
  useEffect(() => {
    view.current?.update({ ...props, tour });
  });
  useEffect(() => {
    view.current?.rotate(spin);
  }, [spin]);
  const { mode, focus } = props;
  return (
    <section
      className={"stage" + (expanded ? " expanded" : "")}
      aria-label="Anatomy viewer"
    >
      <div className="scene" ref={host}>
        {status ? (
          <div className="status">{status}</div>
        ) : (
          mode === "Anatomy" &&
          tags &&
          !focus &&
          props.sites.map((s) => (
            <button key={s} data-point={s} onClick={() => props.select(s)}>
              <i />
              <span>{s}</span>
            </button>
          ))
        )}
      </div>
      <div className="modebar">
        {modes.map((m, i) => {
          const Icon = [Box, ScanLine, UserRound][i];
          return (
            <button
              key={m}
              aria-pressed={m === mode}
              onClick={() => {
                props.select(null);
                props.setMode(m);
              }}
            >
              <Icon size={16} />
              {m}
            </button>
          );
        })}
      </div>
      <button
        className="expand tool"
        aria-label={expanded ? "Exit full screen" : "Full screen"}
        onClick={() => expand(!expanded)}
      >
        {expanded ? <Minimize /> : <Maximize />}
      </button>
      <div className="tools">
        <button title="Zoom in" onClick={() => view.current?.magnify(1.18)}>
          <Plus />
        </button>
        <button
          title="Zoom out"
          onClick={() => view.current?.magnify(1 / 1.18)}
        >
          <Minus />
        </button>
        <button
          title="Fit whole body"
          onClick={() => {
            if (focus) props.select(null);
            requestAnimationFrame(() => view.current?.fit());
          }}
        >
          <Scan />
        </button>
        <button
          title="Reset view"
          onClick={() => {
            rotate(false);
            props.select(null);
            view.current?.reset();
          }}
        >
          <Focus />
        </button>
        <button
          title="Auto-rotate"
          aria-pressed={spin}
          onClick={() => rotate(!spin)}
        >
          <Orbit />
        </button>
        {mode === "Anatomy" && (
          <button
            title="Toggle labels"
            aria-pressed={tags}
            onClick={() => toggle(!tags)}
          >
            <Tags />
          </button>
        )}
      </div>
      {props.directory && mode === "Anatomy" && !status && (
        <div className="routeLegend">
          <Route size={14} />
          {props.directory} ·{" "}
          {props.directory === "Injection" ||
          props.directory === "Pack contents" ||
          props.directory === "Product specific"
            ? "site unspecified"
            : "route only"}
        </div>
      )}
      {!focus && mode === "Anatomy" && !status && (
        <button
          className="route"
          aria-label={tour === null ? "Follow dose" : "Close route"}
          onClick={() => {
            if (touring) follow(null);
            else {
              props.pause();
              rotate(false);
              view.current?.reset();
              follow(0);
            }
          }}
        >
          {tour === null ? (
            <>
              <Route size={16} />
              Follow dose
            </>
          ) : (
            <>
              <span>
                {props.directory ??
                  (tour < 0.4
                    ? props.oral
                      ? tour < 0.21
                        ? "Swallowing"
                        : "Digestive tract"
                      : "Injection site"
                    : tour < 0.78
                      ? "Distribution"
                      : "Selected organs")}
                <small>Illustrative route · time paused</small>
              </span>
              <X size={16} />
              <i style={{ width: tour * 100 + "%" }} />
            </>
          )}
        </button>
      )}
      {focus ? (
        <button className="unfocus tool" onClick={() => props.select(null)}>
          Back to body
        </button>
      ) : (
        <div className="moveHint" hidden={touring}>
          <Rotate3D size={17} /> Drag to rotate
        </div>
      )}
    </section>
  );
}
