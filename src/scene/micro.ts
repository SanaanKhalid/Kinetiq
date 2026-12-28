import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { microShot, subjects, supported, type Subject } from "./microShot";
import { lensFragment } from "./interior";
import { JourneyQuality } from "./quality";

// Single material across all six Blender dioramas. The packed bytes are a
// pigment index, local visibility and the phase along a branching structure.
const vertex = `
  attribute vec4 _detail;
  uniform float time;
  uniform int organ;
  varying vec3 N,P,base,eye;
  varying float sky,phase,flash,striated;
  void main(){
    float id=floor(_detail.r*255.+.5);
    sky=_detail.g;
    phase=dot(_detail.ba,vec2(256.,1.))*(255./32767.);
    base=id<.5 ? vec3(.64,.046,.026):
      id<1.5 ? vec3(1.,.39,.082):
      id<2.5 ? vec3(.016,.111,.27):
      id<3.5 ? vec3(.14,.035,.235):
      id<4.5 ? vec3(.79,.014,.034):
      id<5.5 ? vec3(.008,.34,.58):
      id<6.5 ? vec3(.62,.236,.28):
      vec3(.46,.022,.054);
    vec3 p=position;
    flash=0.;
    striated=0.;
    if(organ==0 && id==5.){
      // A traveling light traces the branches of the foreground neuron.
      flash=smoothstep(.25,.66,length(p))*exp(-17.*abs(fract(time*1.76-.82*phase)-.32));
    }
    if(organ==3 && id==4.) flash=.57*exp(-12.*abs(fract(time*2.1-phase)-.37));
    if(organ==1){
      float beat=pow(.5+.5*cos(time*31.416-2.*p.x),4.);
      p.z+=beat*.055;
      p.y*=1.-.03*beat;
      striated=step(6.5,id);
    }
    if(organ==4) p*=1.+.036*sin(time*8.);
    P=p;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    eye=-mv.xyz;
    N=normalMatrix*normal;
    gl_Position=projectionMatrix*mv;
  }`;

const fragment = `
  uniform vec3 beacon;
  uniform sampler2D grain;
  varying vec3 N,P,base,eye;
  varying float sky,phase,flash,striated;
  void main(){
    vec3 view=normalize(eye);
    vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
    // Organic relief tied to the specimen so it remains stable while turning.
    vec2 uv=P.xy+P.z*vec2(.34,.71);
    vec3 pores=texture2D(grain,uv*.52).rgb-.5;
    float stain=texture2D(grain,uv*.073).x;
    n=normalize(n+.095*pores);
    vec3 key=normalize(vec3(-.61,.75,.24));
    vec3 edge=normalize(vec3(.75,.41,-.48));
    vec3 bounce=normalize(vec3(.47,-.63,.42));
    float rim=pow(1.-clamp(dot(view,n),0.,1.),2.7);
    float wrap=clamp(.39+.61*dot(n,key),0.,1.);
    float spec=max(dot(n,normalize(view+key)),0.);
    float caustic=pow(max(dot(n,normalize(view+edge)),0.),23.);
    float gleam=pow(max(dot(n,normalize(view+bounce)),0.),48.);
    float lines=.78+.17*cos(phase*615.)-.26*pow(.5+.5*cos(phase*82.),12.);
    vec3 tint=base*(.66+.58*stain+.17*pores.y)*mix(1.,lines,striated);
    float visibility=.1+.9*sky;
    vec3 col=tint*(.07+1.14*wrap*wrap+.20*max(dot(n,bounce),0.));
    col+=vec3(.058,.48,1.)*(.84*caustic+.36*rim);
    col+=vec3(.86,.93,1.)*(1.45*pow(spec,66.)+.08*pow(spec,12.));
    col+=vec3(1.,.19,.064)*(.56*gleam+.18*rim);
    vec3 delta=beacon-P;
    float spill=.27/(.16+dot(delta,delta));
    col+=vec3(1.,.28,.021)*spill*(.08+.92*max(dot(normalize(delta),n),0.));
    col+=vec3(1.4,.79,.24)*flash;
    col*=visibility*visibility;
    // Limit the wash of key light to the focal plane, with cooler fill at depth.
    col*=.35+.65*smoothstep(-.74,.27,P.z);
    col+=vec3(.0,.12,.22)*rim*visibility;
    float attenuation=1./(1.+.17*dot(P.xy,P.xy)+1.12*pow(max(-P.z,0.),2.));
    col=mix(vec3(.001,.009,.024),col,attenuation);
    gl_FragColor=vec4(col,1.);
  }`;

// A moving optical marker and fine motes provide depth cues. They don't
// represent uptake, organ injury, receptor counts or predicted exposure.
const motesVertex = `
  uniform float size,time;
  uniform vec3 beacon;
  varying float power;
  void main(){
    float i=float(gl_VertexID);
    vec3 p=position;
    p.y+=.22*sin(time*4.+i);
    p.x+=.37*cos(time*3.+i*1.45);
    float lead=1.-step(.5,i);
    p=mix(p,beacon,lead);
    vec4 mv=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=max(1.,size*(.024+.137*fract(i*.37)+lead*.56)/max(.1,-mv.z));
    power=lead+.019+.15*fract(i*.618);
  }`;
const motesFragment = `
  varying float power;
  void main(){
    float r=length(gl_PointCoord-.5)*2.;
    float glow=exp(-r*r*14.)+.29*exp(-r*4.);
    vec3 c=power<.4 ? vec3(.53,.77,1.):vec3(1.,.53,.067);
    gl_FragColor=vec4((glow+2.*(1.-smoothstep(.04,.16,r)))*power*c,1.);
  }`;

function studio(renderer: T.WebGLRenderer) {
  const scene = new T.Scene();
  scene.background = new T.Color(0x030c19);
  const camera = new T.PerspectiveCamera(53, 1, 0.12, 60);
  const compact = renderer.domElement.clientWidth < 760;
  const quality = new JourneyQuality(compact);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const size = new T.Vector2();
  const target = new T.WebGLRenderTarget(1, 1, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    depthTexture: new T.DepthTexture(1, 1),
  });
  const lens = new T.ShaderMaterial({
    uniforms: {
      frame: { value: target.texture },
      depth: { value: target.depthTexture },
      px: { value: new T.Vector2() },
      subject: { value: 4 },
      economy: { value: false },
    },
    vertexShader:
      "varying vec2 st; void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: lensFragment,
    depthWrite: false,
    depthTest: false,
  });
  const screen = new T.Mesh(new T.PlaneGeometry(2, 2), lens);
  screen.frustumCulled = false;

  let state = 272187;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const grain = new T.DataTexture(
    Uint8Array.from({ length: 128 * 128 * 4 }, () => random() * 255),
    128,
    128,
  );
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.generateMipmaps = true;
  grain.minFilter = T.LinearMipmapLinearFilter;
  grain.magFilter = T.LinearFilter;
  grain.needsUpdate = true;
  const uniforms = {
    time: { value: 0 },
    beacon: { value: new T.Vector3() },
    organ: { value: 0 },
    size: { value: 1 },
    grain: { value: grain },
  };
  const tissue = new T.Mesh(
    new T.BufferGeometry(),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      fragmentShader: fragment,
      side: T.DoubleSide,
    }),
  );
  const specks = new T.BufferGeometry();
  specks.setAttribute(
    "position",
    new T.BufferAttribute(
      Float32Array.from(
        { length: 470 * 3 },
        (_, i) => (random() - 0.5) * (i % 3 === 2 ? 4.9 : 8),
      ),
      3,
    ),
  );
  const dust = new T.Points(
    specks,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: motesVertex,
      fragmentShader: motesFragment,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  // Fill the distant field behind the specimen at far depth. Share the
  // full-screen triangle pair with the lens, and skip obscured fragments.
  const backdrop = new T.Mesh(
    screen.geometry,
    new T.ShaderMaterial({
      vertexShader:
        "varying vec2 st; void main(){st=uv; gl_Position=vec4(position.xy,1.,1.);}",
      fragmentShader: `varying vec2 st;
    void main(){
      vec2 d=st-vec2(.57,.71);
      float veil=exp(-dot(d,d)*9.);
      gl_FragColor=vec4(vec3(0.,.016,.049)*veil,1.);
    }`,
      depthWrite: false,
    }),
  );
  backdrop.frustumCulled = false;
  backdrop.renderOrder = 2;
  scene.add(tissue, dust, backdrop);

  function draw(
    kind: Subject,
    geometry: T.BufferGeometry,
    progress: number,
    look: T.Vector2,
    firstPerson: boolean,
    economy: boolean,
  ) {
    quality.sample(performance.now(), progress);
    renderer.getDrawingBufferSize(size);
    const factor = Math.min(
      1,
      Math.sqrt(
        Math.min(
          quality.pixels,
          economy ? 680000 : compact ? 980000 : 1800000,
        ) /
          (size.x * size.y),
      ),
    );
    const w = Math.max(1, Math.floor(size.x * factor)),
      h = Math.max(1, Math.floor(size.y * factor));
    target.setSize(w, h);
    const aspect = w / h;
    const { time, beacon, x, y, z, yaw, pitch, reach } = microShot(
      kind,
      progress,
      firstPerson,
      reduced.matches,
    );
    const theta = T.MathUtils.clamp(yaw + look.x, -1.19, 1.19);
    const phi = T.MathUtils.clamp(pitch + look.y, -0.95, 0.95);
    camera.position.set(
      x + reach * Math.sin(theta) * Math.cos(phi),
      y + reach * Math.sin(phi),
      z + reach * Math.cos(theta) * Math.cos(phi),
    );
    camera.lookAt(x, y, z);
    camera.fov = T.MathUtils.radToDeg(
      2 * Math.atan(0.495 / Math.min(1, aspect)),
    );
    camera.setViewOffset(
      w,
      h,
      aspect > 1.14 ? -0.117 * w : 0,
      aspect < 1 ? 0.17 * h : 0.075 * h,
      w,
      h,
    );
    lens.uniforms.subject.value = reach;
    lens.uniforms.economy.value = economy || quality.economy;
    lens.uniforms.px.value.set(1 / w, 1 / h);
    uniforms.size.value = Math.min(w, h) * (firstPerson ? 0.68 : 1);
    uniforms.organ.value = subjects.indexOf(kind);
    uniforms.time.value = time;
    uniforms.beacon.value.fromArray(beacon);
    tissue.geometry = geometry;
    specks.setDrawRange(0, lens.uniforms.economy.value ? 180 : 470);
    const previous = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(previous);
    renderer.render(screen, camera);
  }
  function dispose() {
    backdrop.material.dispose();
    tissue.material.dispose();
    dust.material.dispose();
    specks.dispose();
    grain.dispose();
    target.dispose();
    screen.geometry.dispose();
    lens.dispose();
  }
  return { draw, dispose, suspend: () => target.setSize(1, 1) };
}

export function createMicro(renderer: T.WebGLRenderer, redraw: () => void) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const requests = new Map<Subject, Promise<void>>();
  const shapes = new Map<Subject, T.BufferGeometry>();
  let live = true;
  let room: ReturnType<typeof studio> | undefined;

  function warm(kind?: string | null) {
    if (!live || !supported(kind)) return;
    const pending = requests.get(kind);
    if (pending) return pending;
    const url = new URL(`../micro-models/${kind}.glb`, import.meta.url);
    const request = loader
      .loadAsync(url.href)
      .then(({ scene }) => {
        scene.traverse((node) => {
          if (!(node instanceof T.Mesh)) return;
          node.material.dispose();
          if (live && node.geometry.hasAttribute("_detail"))
            shapes.set(kind, node.geometry);
          else node.geometry.dispose();
        });
        if (live) redraw();
      })
      .catch(() => {
        // The exterior remains fully interactive even if this chapter fails.
      });
    requests.set(kind, request);
    return request;
  }

  function render(
    kind: string | undefined,
    progress: number,
    look: T.Vector2,
    firstPerson = false,
    economy = false,
  ) {
    if (!live || !supported(kind)) return false;
    const geometry = shapes.get(kind);
    if (!geometry) {
      void warm(kind);
      return false;
    }
    room ??= studio(renderer);
    room.draw(kind, geometry, progress, look, firstPerson, economy);
    return true;
  }
  function dispose() {
    live = false;
    requests.clear();
    shapes.forEach((geometry) => geometry.dispose());
    shapes.clear();
    room?.dispose();
  }
  return { warm, render, dispose, suspend: () => room?.suspend() };
}
