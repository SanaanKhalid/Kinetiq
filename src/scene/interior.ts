import * as T from "three";
import { oralForm, type Interior } from "../journey";
import type { Drug } from "../science";
import { disposeTree, erythrocyte, tablet } from "./objects";
import { bindingScene } from "./receptor";
import { peptideName } from "../delivery";
import { noise } from "./materials";

import { bend, rise, rail, bubbles, gastricFluid } from "./fluids";
import { JourneyAssets, type JourneyShapes } from "./journeyAssets";
import { JourneyQuality } from "./quality";

const wallVertex = `
  varying vec3 p,v,wallNormal;
  varying float sky;
  attribute vec4 _visibility;
  uniform float t;
  ${rail}
  void main(){
    vec3 q=position;
    float k=q.z*1.7+t*23.;
    float bulge=.035*sin(k);
    float change=.0595*cos(k);
    #ifdef PASSAGE
      // A travelling constriction follows just behind the tablet.
      float x=q.z+15.*t-1.65;
      float contraction=exp(-x*x*.38);
      bulge-=.33*contraction;
      change+=.2508*x*contraction;
    #endif
    q.xy*=1.+bulge;
    vec2 offset=centre(q.z), shear=slope(q.z);
    #ifdef GASTRIC
      // Keep the gastric chamber level relative to the free surface.
      offset.y*=.15;
      shear.y*=.15;
    #endif
    q.xy+=offset;
    shear+=position.xy*change;
    wallNormal=normalMatrix*vec3(normal.xy,normal.z*(1.+bulge)-dot(shear,normal.xy));
    sky=_visibility.x;
    p=position;
    vec4 mv=modelViewMatrix*vec4(q,1.);
    v=-mv.xyz;
    gl_Position=projectionMatrix*mv;
  }`;
const wallFragment = `
  varying vec3 p,v,wallNormal;
  varying float sky;
  uniform vec3 hue;
  uniform float t;
  ${noise}
  void main(){
    float d=length(v);
    vec3 V=normalize(v);
    vec3 N=normalize(wallNormal);
    if(dot(N,V)<0.) N=-N;
    // Vessels sit under the mucosa. Stretch the fine relief along the
    // passage, and fade it below pixel size to avoid specular shimmer.
    float cloud=noise3(p*1.9);
    float detail=noise3(p*vec3(11.,11.,5.)+cloud);
    float branches=abs(noise3(p*vec3(1.,1.,.58)+cloud*.42)-.52);
    float veins=1.-smoothstep(.003,.035,branches);
    float small=1.-smoothstep(.24,1.2,length(fwidth(p))*26.);
    float micro=mix(.5,noise3(p*31.+detail),small);
    float relief=detail*.026+micro*.007+cloud*.052-veins*.003;
    vec3 dx=dFdx(v),dy=dFdy(v);
    vec3 a=cross(dy,N),b=cross(N,dx);
    float det=dot(dx,a);
    N=normalize(N+(dFdx(relief)*a+dFdy(relief)*b)*sign(det)/max(abs(det),.000001));
    vec3 L=normalize(v+vec3(-1.65,2.43,-3.7));
    vec3 B=normalize(v+vec3(1.4,-.75,-10.));
    float spec=max(0.,dot(N,normalize(L+V)));
    float wet=pow(spec,86.)*(.19+micro);
    // Subsurface fill and a second, cooler strip reflected in the film.
    float edge=1.-max(0.,dot(N,V));
    float film=pow(max(0.,dot(N,normalize(V+normalize(v+vec3(2.4,3.6,-6.8))))),53.);
    float direct=clamp(dot(N,L)*.63+.37,0.,1.);
    float diffuse=direct*direct;
    float rim=pow(max(0.,dot(N,normalize(B+V))),28.);
    float glow=exp(-.24*abs(10.-v.z));
    float flecks=.42+.38*cloud+.2*detail;
    float folds=clamp(1.65-.165*length(p.xy),.38,1.);
    vec3 scatter=mix(vec3(.31,.063,.036),vec3(1.),sky);
    vec3 c=hue*flecks*(.055+diffuse*1.42+glow*.49)*(.38+folds*.69)*scatter;
    c+=vec3(.12,.018,.011)*glow*(.5+edge*edge)*sky;
    c*=mix(vec3(1.),vec3(.53,.33,.56),veins);
    c+=vec3(.44,.047,.008)*glow*glow*clamp(.45+.55*dot(N,B),0.,1.);
    c+=(vec3(.97,.82,.76)*wet+vec3(.36,.13,.052)*rim*glow+vec3(.4,.62,.8)*film*.49)*(.15+.85*sky);
    c+=vec3(.11,.078,.061)*edge*edge*sky;
    #ifdef INTESTINE
      // Shade the mucosa under the canopy of villi.
      c*=vec3(.34,.14,.18);
    #endif
    c*=.12+.93*exp(-.042*d);
    c=mix(c,hue*vec3(.15,.04,.08),smoothstep(11.,24.,d));
    gl_FragColor=vec4(c,1.);
  }`;

// Filter leaky highlights with a mip pyramid. Two soft scales give a
// continuous halo even on small screens, without a separate bloom chain.
const lensFragment = `
  uniform sampler2D frame,depth;
  uniform vec2 px;
  uniform float subject;
  uniform bool economy;
  varying vec2 st;
  void main(){
    float z=texture2D(depth,st).x;
    float distanceToLens=.12/(1.-z*(1.-.12/60.));
    float blur=clamp((abs(1.-subject/distanceToLens)-.07)*4.3,.32,10.);
    float lod=max(0.,log2(blur*.53));
    vec3 color=textureLod(frame,st,lod).rgb;
    vec2 offset=vec2(1.,0.);
    int samples=economy?3:8;
    for(int i=0;i<samples;i++){
      offset=mat2(-.737,-.676,.676,-.737)*offset;
      vec2 r=offset*px*sqrt((float(i)+.5)/float(samples));
      color+=textureLod(frame,st+r*blur,lod).rgb;
    }
    color/=float(samples+1);
    vec3 halo=textureLod(frame,st,3.3).rgb*.65+textureLod(frame,st,4.6).rgb*.35;
    color+=max(halo-.32,vec3(0.))*.22;
    float vignette=smoothstep(.11,.73,length(st-.5));
    color*=1.09-.88*vignette;
    // Soft cool shadows keep the gold marker distinct in deep red tissue.
    color+=vec3(.001,.004,.012)*(1.-smoothstep(.0,.28,color.r));
    // Filmic shoulder on the brightest wet surfaces.
    color=clamp((color*(2.51*color+.03))/(color*(2.43*color+.59)+.14),0.,1.);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }`;

// Three duplicates the vertices at the join of each rolled surface.
// Share their normals so a wet highlight can cross the join cleanly.
function smoothSeam(
  geometry: T.BufferGeometry,
  pairs: number,
  stride: number,
  offset: number,
) {
  geometry.computeVertexNormals();
  const normals = geometry.attributes.normal;
  const n = new T.Vector3(),
    other = new T.Vector3();
  for (let i = 0; i < pairs; i++) {
    const left = i * stride,
      right = left + offset;
    n.fromBufferAttribute(normals, left)
      .add(other.fromBufferAttribute(normals, right))
      .normalize();
    normals.setXYZ(left, n.x, n.y, n.z);
    normals.setXYZ(right, n.x, n.y, n.z);
  }
}
function fallbackWall(kind: Interior) {
  const gastric = kind === "gastric",
    passage = kind === "passage";
  const geometry = new T.PlaneGeometry(1, 1, 164, 260);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) * Math.PI * 2,
      z = p.getY(i) * 54 - 16;
    const ruffle =
      Math.sin(a * 9 + Math.sin(z * 0.94) * 1.1) +
      0.54 * Math.sin(a * 17 - z * 0.68) +
      0.22 * Math.cos(29 * a + z * 2.1);
    const folds = Math.cos(z * 3 + a * 2 + Math.sin(4 * a + z)) * 0.14;
    const r = gastric
      ? 5.6 + 1.08 * ruffle + folds + 0.72 * Math.sin(z * 0.85)
      : passage
        ? 3.36 + 0.49 * ruffle + folds
        : 4 + 0.15 * ruffle + folds;
    p.setXYZ(i, r * Math.cos(a), r * Math.sin(a), z);
  }
  smoothSeam(geometry, 261, 165, 164);
  geometry.setAttribute(
    "_visibility",
    new T.BufferAttribute(new Uint8Array(p.count * 4).fill(255), 4, true),
  );
  return geometry;
}

function lining(kind: Interior, shapes: JourneyShapes) {
  const gastric = kind === "gastric",
    passage = kind === "passage";
  const geometry = shapes.get("Lining")?.clone() ?? fallbackWall(kind);
  return new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      defines: passage
        ? { PASSAGE: 1 }
        : gastric
          ? { GASTRIC: 1 }
          : kind === "villi"
            ? { INTESTINE: 1 }
            : {},
      uniforms: {
        hue: {
          value: new T.Color(
            gastric
              ? 0xc93a34
              : passage
                ? 0xcb646c
                : kind === "vessel"
                  ? 0x90132e
                  : 0xc95147,
          ),
        },
        t: { value: 0 },
      },
      vertexShader: wallVertex,
      fragmentShader: wallFragment,
      side: T.DoubleSide,
    }),
  );
}

// The erosion front stays in tablet coordinates as it tumbles. Driving it
// from the same clock as the crumbs keeps the fracture reversible on seeks.
function erodeTablet(
  material: T.MeshPhongMaterial,
  erosion: { value: number },
) {
  material.side = T.DoubleSide;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.erosion = erosion;
    shader.vertexShader =
      "varying vec3 crumbPosition;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n crumbPosition=position;",
      );
    shader.fragmentShader =
      "varying vec3 crumbPosition;\nuniform float erosion;\n" +
      noise +
      "\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      if(erosion>0.){
        vec3 c=crumbPosition;
        float fissure=.51*noise3(c*5.)+.32*noise3(c*17.)+.17*noise3(c*54.);
        float crust=1.-erosion-.31*abs(c.x)-.09*abs(c.y)-.4*fissure;
        if(crust<0.)discard;
        float rim=1.-smoothstep(0.,.085,crust);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.98,.76,.5)*(.37+fissure),rim);
      }`,
      );
  };
}

// Skin detail is evaluated in object space so it stays attached to each
// rolling cell, even when the camera passes through the field.
function membrane(
  material: T.MeshPhongMaterial,
  variant: "ERYTHROCYTE" | "VILLUS" | "SPHERE" | "ADIPOSE",
  wave?: { value: number },
) {
  material.customProgramCacheKey = () => "membrane-" + variant;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 localPos;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n localPos=position;",
      );
    if (variant === "VILLUS" && wave) {
      shader.uniforms.wave = wave;
      shader.vertexShader =
        "uniform float wave;\n" +
        shader.vertexShader.replace(
          "localPos=position;",
          `localPos=position;
          float tip=smoothstep(-.51,.71,position.y);
          float phase=wave*9.+instanceMatrix[3].z*1.92+instanceMatrix[3].x;
          transformed.xz+=.095*tip*vec2(sin(phase),cos(phase*1.31));`,
        );
    }
    shader.fragmentShader =
      "#define " +
      variant +
      "\n" +
      "varying vec3 localPos;\n" +
      noise +
      "\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
      #include <color_fragment>
      float patches=noise3(localPos*6.);
      float fine=1.-smoothstep(.28,1.35,length(fwidth(localPos))*31.);
      float pores=mix(.5,noise3(localPos*39.+patches),fine);
      diffuseColor.rgb*=.67+.35*patches+.25*pores;
      #ifdef ERYTHROCYTE
        // The thin middle of a biconcave disc transmits more light.
        float thin=1.-smoothstep(.02,.68,dot(localPos.xz,localPos.xz));
        diffuseColor.rgb+=vec3(.086,.016,.011)*thin;
      #elif defined(VILLUS)
        // Draw out the folds on the sides of each villus. The recessed
        // base receives much less light than its exposed tip.
        float ridges=noise3(localPos*vec3(18.,2.5,18.)+.7*patches);
        float cap=smoothstep(-.32,.68,localPos.y);
        diffuseColor.rgb*=mix(vec3(.27,.045,.09),vec3(1.1,1.04,.82),cap)*(.35+.8*ridges+.21*pores);
        diffuseColor.rgb+=vec3(.13,.029,.018)*pow(cap,4.);
      #elif defined(ADIPOSE)
        float membrane=abs(noise3(localPos*2.4+patches*.45)-.5);
        diffuseColor.rgb*=vec3(.85,.87,.78)*(.78+.35*patches+.24*pores);
        diffuseColor.rgb*=mix(vec3(.88,.41,.29),vec3(1.),smoothstep(0.,.036,membrane));
      #endif
    `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
      #include <normal_fragment_maps>
      normal=normalize(normal+vec3(.068*(pores-.5),.098*(patches-.5),0.));
    `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
      vec3 viewDir=normalize(vViewPosition);
      float fresnel=1.-clamp(dot(normal,viewDir),0.,1.);
      float sheen=fresnel*fresnel;
      #ifdef ERYTHROCYTE
        float side=dot(normal,vec3(-.71,.63,.24));
        float rim=smoothstep(-.64,.86,side);
        // A soft wrap around the edge makes the thin cell membrane
        // look translucent without sorting overlapping transparent cells.
        outgoingLight=outgoingLight*.76+vec3(.087,.004,.007)*(.25+thin);
        outgoingLight+=sheen*mix(vec3(.31,.014,.019),vec3(1.2,.26,.092),rim);
        outgoingLight+=vec3(.30,.10,.12)*pow(max(side,0.),8.);
      #else
        outgoingLight+=vec3(.13,.072,.058)*sheen;
      #endif
      #include <opaque_fragment>
    `,
        );
  };
  return material;
}

// Build a tapered, softly curved villus once and instance it along the wall.
function villusGeometry() {
  const profile = [
    [0.285, -0.94],
    [0.234, -0.61],
    [0.205, -0.34],
    [0.182, -0.06],
    [0.17, 0.15],
    [0.166, 0.36],
    [0.164, 0.5],
    [0.151, 0.58],
    [0.122, 0.65],
    [0.067, 0.69],
    [0, 0.704],
  ].map(([x, y]) => new T.Vector2(x, y));
  const geometry = new T.LatheGeometry(profile, 12);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setX(i, p.getX(i) + 0.07 * Math.sin(4 * y));
    p.setZ(i, 0.81 * p.getZ(i) + 0.08 * y * y);
  }
  smoothSeam(geometry, profile.length, 1, 12 * profile.length);
  return geometry;
}
function sequence() {
  let state = 13579;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

export function createInterior(
  renderer: T.WebGLRenderer,
  assets: JourneyAssets,
) {
  const quality = new JourneyQuality(renderer.domElement.clientWidth <= 760);
  let activeShapes: JourneyShapes | undefined;
  let pool: ReturnType<typeof gastricFluid> | undefined;
  let foam: ReturnType<typeof bubbles> | undefined;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(64, 1, 0.12, 60);
  const target = new T.WebGLRenderTarget(1, 1, {
    type: renderer.extensions.has("EXT_color_buffer_float")
      ? T.HalfFloatType
      : T.UnsignedByteType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    depthTexture: new T.DepthTexture(1, 1),
  });
  const lens = new T.ShaderMaterial({
    uniforms: {
      frame: { value: target.texture },
      depth: { value: target.depthTexture },
      px: { value: new T.Vector2() },
      subject: { value: 5 },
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
  const chamber = new T.Group();
  const source = new T.PointLight(0xffb569, 24, 12);
  const key = new T.PointLight(0xffe8de, 48, 14);
  const back = new T.PointLight(0xff6034, 85, 16);
  scene.add(
    chamber,
    key,
    source,
    back,
    new T.HemisphereLight(0xffdcd4, 0xc64545, 0.72),
  );
  const wave = { value: 0 };
  const cellCount = 108;
  const cells = new T.InstancedMesh<T.BufferGeometry, T.MeshPhongMaterial>(
    erythrocyte(),
    membrane(
      new T.MeshPhongMaterial({
        color: 0xa50615,
        specular: 0x632433,
        shininess: 25,
        emissive: 0x200009,
      }),
      "ERYTHROCYTE",
    ),
    cellCount,
  );
  cells.frustumCulled = false;
  const whites = new T.InstancedMesh<T.BufferGeometry, T.MeshPhongMaterial>(
    new T.SphereGeometry(1, 16, 12),
    membrane(
      new T.MeshPhongMaterial({
        color: 0x987280,
        specular: 0x524055,
        shininess: 18,
      }),
      "SPHERE",
    ),
    3,
  );
  whites.frustumCulled = false;
  scene.add(whites);
  const fragments = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshPhongMaterial({ color: 0xfff6d8, shininess: 8 }),
    390,
  );
  fragments.frustumCulled = false;
  scene.add(fragments);
  const dummy = new T.Object3D();
  const count = 720;
  const points = new T.BufferGeometry();
  const particles = new T.BufferAttribute(new Float32Array(count * 3), 3);
  points.setAttribute("position", particles);
  const sparkle = new T.ShaderMaterial({
    uniforms: {
      resolution: { value: 1 },
      amount: { value: 1 },
      cool: { value: 0 },
    },
    vertexShader: `
      uniform float resolution,amount;
      varying float alpha;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        float k=fract(float(gl_VertexID)*.618);
        alpha=(.22+.78*k)*smoothstep(0.,.36,-mv.z)*(1.-smoothstep(10.,24.,-mv.z));
        if(gl_VertexID<420) alpha*=amount;
        else alpha*=.43;
        gl_PointSize=clamp(resolution*(.014+.045*k*k)/max(.2,-mv.z),1.25,85.);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying float alpha;
      uniform float cool;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        vec3 c=mix(vec3(1.,.38,.034),vec3(.08,.78,1.),cool);
        float core=1.-smoothstep(.08,.42,d);
        gl_FragColor=vec4(c*(.63+core*1.24)+vec3(1.,.82,.45)*core,alpha*(1.-smoothstep(.12,1.,d)));
      }`,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const sparks = new T.Points(points, sparkle);
  sparks.frustumCulled = false;
  scene.add(sparks, cells);
  let binding: ReturnType<typeof bindingScene> | undefined;
  let bindingShapes: JourneyShapes | undefined;
  const erosion = { value: 0 };
  let kind: Interior | undefined;
  let wall: ReturnType<typeof lining> | undefined;
  let pill: T.Object3D | undefined;
  let currentForm = "";
  let currentImprint = "";
  function setup(
    next: Interior,
    drug: Drug,
    imprint: string,
    shapes: JourneyShapes,
  ) {
    activeShapes = shapes;
    kind = next;
    currentForm = oralForm(drug);
    currentImprint = imprint;
    disposeTree(chamber);
    chamber.clear();
    pill = undefined;
    wall = undefined;
    pool = undefined;
    foam = undefined;
    if (next === "receptor") {
      if (binding && bindingShapes !== shapes) {
        disposeTree(binding.scene);
        binding = undefined;
      }
      bindingShapes = shapes;
      binding ??= bindingScene(
        renderer.domElement.clientWidth <= 760 || quality.economy,
        shapes,
      );
      return;
    }
    const fluid = kind === "suspension",
      depot = kind === "depot";
    wall = fluid || depot ? undefined : lining(kind, shapes);
    if (wall) chamber.add(wall);
    if (next === "passage" || next === "gastric") {
      foam = bubbles(next === "gastric");
      chamber.add(foam.mesh);
      if (next === "gastric") {
        pool = gastricFluid();
        chamber.add(pool);
      }
    }
    if (depot) {
      for (const [name, color] of [
        ["Collagen", 0xffcb95],
        ["Capillary", 0xa81429],
        ["Venule", 0x593568],
      ] as const) {
        const geo = shapes.get(name)?.clone();
        if (!geo) continue;
        const p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          p.setXY(i, p.getX(i) + bend(p.getZ(i)), p.getY(i) + rise(p.getZ(i)));
        }
        geo.deleteAttribute("normal");
        geo.computeVertexNormals();
        const fibre = new T.Mesh(
          geo,
          new T.MeshPhongMaterial({ color, shininess: 29, specular: 0x86635a }),
        );
        chamber.add(fibre);
      }
    }
    const background = fluid ? 0x03172a : depot ? 0x813820 : 0x460719;
    scene.background = new T.Color(background);
    scene.fog = new T.FogExp2(background, fluid ? 0.09 : 0.069);
    cells.visible = whites.visible = kind === "vessel";
    if (cells.visible && shapes.has("Disc") && shapes.has("Leukocyte")) {
      cells.geometry.dispose();
      cells.geometry = shapes.get("Disc")!.clone();
      whites.geometry.dispose();
      whites.geometry = shapes.get("Leukocyte")!.clone();
    }
    if (
      (kind === "passage" || kind === "gastric") &&
      currentForm !== "particles"
    ) {
      pill = tablet(currentForm === "capsule", imprint);
      if (kind === "gastric" && pill instanceof T.Mesh)
        erodeTablet(pill.material, erosion);
      chamber.add(pill);
    }
    const rand = sequence();
    if (kind === "villi" || depot || fluid) {
      const cluster = new T.InstancedMesh(
        kind === "villi"
          ? (shapes.get("Villus")?.clone() ?? villusGeometry())
          : ((depot ? shapes.get("Lobule")?.clone() : undefined) ??
              new T.SphereGeometry(1, 16, 12)),
        membrane(
          new T.MeshPhongMaterial({
            color: fluid ? 0x4081aa : depot ? 0xe39b53 : 0xe17765,
            specular: fluid ? 0xb8faff : 0xaa645b,
            shininess: 31,
            transparent: fluid,
            opacity: fluid ? 0.28 : 1,
          }),
          kind === "villi" ? "VILLUS" : depot ? "ADIPOSE" : "SPHERE",
          wave,
        ),
        kind === "villi" ? (quality.economy ? 1200 : 2020) : fluid ? 190 : 355,
      );
      for (let i = 0; i < cluster.count; i++) {
        const villi = kind === "villi";
        const columns = quality.economy ? 31 : 41;
        const row = Math.floor(i / columns);
        const z = villi
          ? 5 - ((row + 0.6 * rand()) * columns * 33) / cluster.count
          : 6 - rand() * 38;
        const a =
          (villi
            ? ((i % columns) + 0.5 * (row % 2) + 0.44 * rand()) / columns
            : rand()) *
          Math.PI *
          2;
        const r = fluid
          ? 1 + rand() * 5
          : depot
            ? 3.85 + rand() * 0.87
            : 4.23 + Math.cos(2.35 * z + Math.sin(a * 4 + 0.37 * z)) * 0.39;
        dummy.position.set(
          bend(z) + r * Math.cos(a),
          rise(z) + r * Math.sin(a),
          z,
        );
        dummy.rotation.set(
          (rand() - 0.5) * 0.35,
          0,
          a + Math.PI / 2 + 0.3 * (rand() - 0.5),
        );
        const size = rand();
        if (kind === "villi") {
          dummy.rotateY(rand() * Math.PI * 2);
          dummy.scale.set(
            1.08 + rand() * 0.79,
            1.14 + size * 1.18,
            1.11 + rand() * 0.56,
          );
        } else
          dummy.scale.setScalar(
            fluid ? 0.02 + size ** 4 * 0.53 : 0.68 + size * 0.76,
          );
        dummy.updateMatrix();
        cluster.setMatrixAt(i, dummy.matrix);
        cluster.setColorAt(i, new T.Color().setScalar(0.44 + rand() * 0.68));
      }
      chamber.add(cluster);
    }
  }
  const size = new T.Vector2(),
    focus = new T.Vector3();
  function render(
    next: Interior,
    t: number,
    drug: Drug,
    imprint: string,
    look: T.Vector2,
  ) {
    const shapes = assets.get(next);
    quality.sample(performance.now(), t);
    lens.uniforms.economy.value = quality.economy;
    // Two tracks can share a chapter while showing different specimens.
    const oral = next === "passage" || next === "gastric";
    if (
      kind !== next ||
      activeShapes !== shapes ||
      (oral && (currentForm !== oralForm(drug) || currentImprint !== imprint))
    )
      setup(next, drug, imprint, shapes);
    renderer.getDrawingBufferSize(size);
    const scale = Math.min(1, Math.sqrt(quality.pixels / (size.x * size.y)));
    const w = Math.max(1, Math.floor(size.x * scale)),
      h = Math.max(1, Math.floor(size.y * scale));
    target.setSize(w, h);
    lens.uniforms.px.value.set(1 / w, 1 / h);
    const z = 5 - t * 15;
    const fluid = next === "suspension";
    camera.aspect = w / h;
    camera.fov = 60 + Math.max(0, 1 - camera.aspect) * 30;
    camera.updateProjectionMatrix();
    if (next === "receptor" && binding) {
      lens.uniforms.subject.value = binding.tick(camera, t, look);
      renderer.setRenderTarget(target);
      renderer.render(binding.scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(screen, camera);
      return;
    }
    wave.value = t;
    const gastric = next === "gastric";
    const brush =
      next === "villi" ? T.MathUtils.smootherstep(t, 0.18, 0.83) : 0;
    const chase = gastric ? T.MathUtils.smootherstep(t, 0.2, 0.74) : 0;
    camera.position.set(
      bend(z) + brush * 0.64,
      gastric
        ? 0.46 + 0.24 * Math.sin(5 * t)
        : rise(z) + 0.17 * Math.sin(t * 9) - brush * 1.41,
      z,
    );
    const front = z - 5 + 1.3 * chase + brush * 1.9;
    const x = bend(front) + brush * 0.42,
      y = gastric ? -0.28 - 0.45 * chase : rise(front) - brush * 2.26;
    camera.lookAt(
      x - (w > h * 1.3 ? 0.65 : 0),
      y - (w < h ? 0.78 : 0.3),
      front,
    );
    camera.rotateZ((0.09 + brush * 0.13) * Math.sin(t * 6));
    camera.rotateY(look.x * 0.45);
    camera.rotateX(look.y * 0.58);
    if (wall) wall.material.uniforms.t.value = t;
    if (pool) pool.material.uniforms.t.value = t;
    foam?.tick(t);
    const breaking =
      next === "gastric" &&
      (!drug.selection || peptideName(drug) === "Semaglutide") &&
      oralForm(drug) === "tablet";
    const release = breaking ? T.MathUtils.smoothstep(t, 0.17, 0.91) : 0;
    erosion.value = release;
    const tabletY = y + Math.sin(t * 6) * (gastric ? 0.085 : 0.26);
    if (pill) {
      pill.position.set(x, tabletY, front);
      pill.quaternion.copy(camera.quaternion);
      pill.rotateZ(0.43 + Math.sin(t * 5) * (gastric ? 0.29 : 0.51));
      pill.rotateY(0.54 * Math.cos(t * 6));
      pill.rotateX(-0.24 + Math.sin(t * 5) * 0.59);
      pill.scale.setScalar(
        Math.min(1.14, 0.93 * camera.aspect + 0.22) *
          (1 - 0.32 * release - 0.68 * T.MathUtils.smoothstep(release, 0.7, 1)),
      );
      pill.visible = release < 0.996;
    }
    source.position.set(x + 1, y - 1.4, front + 1.3);
    source.color.set(fluid ? 0x1bcfff : 0xffb05a);
    source.intensity = pill
      ? 3
      : next === "vessel"
        ? 6
        : next === "villi"
          ? 5
          : 11;
    key.position.set(x - 1.45, y + 1.8, front + 3);
    key.intensity = pill
      ? 22
      : next === "villi"
        ? 27
        : next === "depot"
          ? 33
          : 42;
    back.position.set(bend(z - 9), rise(z - 9), z - 9);
    back.color.set(fluid ? 0x22eeff : next === "vessel" ? 0xff9956 : 0xff743e);
    lens.uniforms.subject.value = camera.position.distanceTo(
      focus.set(x, y, front),
    );
    const rand = sequence();
    fragments.visible = release > 0 && release < 1;
    if (fragments.visible) {
      for (let i = 0; i < fragments.count; i++) {
        const start = rand() * 0.72;
        const u = T.MathUtils.clamp((release - start) / 0.28, 0, 1);
        const angle = rand() * Math.PI * 2;
        const r = 0.22 + rand() * 0.32 + u * 1.36;
        const edge = T.MathUtils.clamp((0.77 - start) / 0.53, 0, 1);
        dummy.position.set(
          (rand() < 0.5 ? -1 : 1) * edge * (1.25 + 0.41 * rand()) +
            (rand() - 0.5) * u * 2.7,
          r * Math.cos(angle),
          r * Math.sin(angle),
        );
        dummy.position
          .multiplyScalar(Math.min(1, pill!.scale.x) + 0.3 * u)
          .applyQuaternion(pill!.quaternion)
          .add(pill!.position);
        dummy.rotation.set(i + u * 4, angle + u * 7, i * 3);
        const size = 0.049 * Math.sin(Math.PI * u) * (0.25 + rand());
        dummy.scale.set(size * 1.45, size * 0.74, size);
        dummy.updateMatrix();
        fragments.setMatrixAt(i, dummy.matrix);
      }
      fragments.instanceMatrix.needsUpdate = true;
    }
    if (cells.visible) {
      // The camera overtakes the cells; two streams move at different
      // speeds and leave the centre open for the gold suspension. Wrap
      // cells only behind the lens, where the loop can't pop into view.
      for (let i = 0; i < cellCount; i++) {
        const inner = i < 42;
        const a = i * 2.39996 + rand() * 0.52 + t * (inner ? 0.82 : 0.54);
        const r = (inner ? 1.3 : 2.56) + 0.16 * Math.sin(i * 4 + t * 2.6);
        const u = inner ? i / 42 : (i - 42) / (cellCount - 42);
        const travel =
          (u * 27 + rand() * 0.25 + 27 - t * (inner ? 6 : 10)) % 27;
        const depth = z - travel + 1;
        dummy.position.set(
          bend(depth) + r * Math.cos(a),
          rise(depth) + r * Math.sin(a),
          depth,
        );
        dummy.rotation.set(
          rand() * 4 + t * (inner ? 2.1 : 3.7),
          rand() * 3 + t,
          rand() * 5 - t * 2,
        );
        const size = 0.41 + rand() * 0.16;
        const squeeze = 1 + 0.045 * Math.sin(7 * i + t * 13);
        dummy.scale.set(size * squeeze, size, size / squeeze);
        dummy.updateMatrix();
        cells.setMatrixAt(i, dummy.matrix);
      }
      cells.instanceMatrix.needsUpdate = true;
      // The larger, textured white cells drift in the peripheral stream.
      for (let i = 0; i < whites.count; i++) {
        const a = i * 2.64 + t * 0.38 + 0.25;
        const depth = z - ((3.4 + i * 9.3 + 27 - t * 9) % 27) + 1;
        dummy.position.set(
          bend(depth) + 2.88 * Math.cos(a),
          rise(depth) + 2.88 * Math.sin(a),
          depth,
        );
        dummy.rotation.set(t + i, a, t * 1.7);
        dummy.scale.setScalar(0.61 + 0.095 * Math.sin(i * 5.5));
        dummy.updateMatrix();
        whites.setMatrixAt(i, dummy.matrix);
      }
      whites.instanceMatrix.needsUpdate = true;
    }
    const scatterRandom = sequence();
    for (let i = 0; i < count; i++) {
      const a = scatterRandom() * Math.PI * 2 + t * (2 + 0.65 * Math.sin(i));
      let r = scatterRandom() * 3.8;
      let depth = z - ((scatterRandom() * 24 + t * 17) % 24);
      if (i < 420) {
        if (
          pill ||
          fluid ||
          next === "depot" ||
          next === "passage" ||
          next === "gastric"
        ) {
          const scatter = pill ? release : 0.45 + 0.4 * t;
          r = (0.08 + scatterRandom() * 2.5) * scatter;
          depth = front + scatter * (scatterRandom() - 0.52) * 7;
          particles.setXYZ(
            i,
            x + r * Math.cos(a) + (scatterRandom() - 0.5) * 1.7 * (1 - scatter),
            tabletY + r * Math.sin(a),
            depth,
          );
          continue;
        }
        r =
          next === "villi" && !drug.selection
            ? ((t * 1.2 + scatterRandom()) % 1) * 3.35
            : scatterRandom() * 1.3;
        if (next === "villi" && !drug.selection) {
          const u = (t * 0.97 + i * 0.61803) % 1;
          const angle = -Math.PI * 0.5 + (scatterRandom() - 0.5) * 1.86;
          r = 0.29 + 3.68 * u;
          depth = front + (scatterRandom() - 0.5) * 6.1;
          particles.setXYZ(
            i,
            bend(depth) + r * Math.cos(angle),
            rise(depth) + r * Math.sin(angle),
            depth,
          );
          continue;
        }
        if (next === "vessel") {
          depth =
            front +
            (scatterRandom() - 0.5) * 6.4 +
            0.36 * Math.sin(t * 5 + 1.7 * i);
          r *= 0.46 + 0.4 * Math.abs(front - depth);
        }
      }
      particles.setXYZ(
        i,
        bend(depth) + r * Math.cos(a),
        rise(depth) + r * Math.sin(a),
        depth,
      );
    }
    particles.needsUpdate = true;
    sparkle.uniforms.resolution.value = h;
    sparkle.uniforms.amount.value = pill ? Math.min(1, release * 2) : 1;
    points.setDrawRange(
      0,
      fluid && peptideName(drug) ? Math.round(count * (1 - 0.88 * t)) : count,
    );
    sparkle.uniforms.cool.value = fluid ? 0.35 : 0;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(screen, camera);
  }
  return {
    render,
    dispose() {
      if (binding) disposeTree(binding.scene);
      target.dispose();
      disposeTree(screen);
      disposeTree(scene);
    },
  };
}
