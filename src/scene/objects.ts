import * as T from "three";

export function disposeTree(root: T.Object3D) {
  const resources = new Set<{ dispose(): void }>();
  root.traverse((obj) => {
    if (!(
      obj instanceof T.Mesh ||
      obj instanceof T.Points ||
      obj instanceof T.Sprite
    ))
      return;
    if (obj instanceof T.InstancedMesh) resources.add(obj);
    if (!(obj instanceof T.Sprite)) resources.add(obj.geometry);
    for (const mat of [obj.material].flat()) {
      resources.add(mat);
      for (const value of Object.values(mat))
        if (value instanceof T.Texture) resources.add(value);
    }
  });
  resources.forEach((r) => r.dispose());
}

// A bevel and a recessed imprint catch the moving key light independently.
export function tablet(capsule: boolean, imprint = "") {
  if (capsule) {
    const group = new T.Group();
    for (const side of [-1, 1]) {
      const geo = new T.CapsuleGeometry(side === 1 ? 0.7 : 0.68, 1.15, 20, 48);
      const half = new T.Mesh(
        geo,
        new T.MeshPhongMaterial({
          color: side === 1 ? 0x9e182c : 0xfff9ec,
          specular: 0x797474,
          shininess: 55,
        }),
      );
      half.rotation.z = Math.PI / 2;
      half.position.x = side * 0.58;
      group.add(half);
    }
    return group;
  }
  const outline = new T.Shape();
  outline.absarc(1, 0, 0.47, -Math.PI / 2, Math.PI / 2, false);
  outline.absarc(-1, 0, 0.47, Math.PI / 2, Math.PI * 1.5, false);
  outline.closePath();
  const geometry = new T.ExtrudeGeometry(outline, {
    depth: 0.41,
    bevelThickness: 0.255,
    bevelSize: 0.24,
    bevelSegments: 14,
    curveSegments: 44,
  });
  geometry.translate(0, 0, -0.205);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i);
    position.setZ(i, z * (1 - 0.13 * y * y - 0.023 * x * x));
    uv.setXY(i, 0.5 + x / 3.5, 0.5 + y / 1.52);
  }
  geometry.computeVertexNormals();
  const map = document.createElement("canvas");
  map.width = 896;
  map.height = 384;
  const ctx = map.getContext("2d")!;
  ctx.fillStyle = "#ddd";
  ctx.fillRect(0, 0, 896, 384);
  if (imprint) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 124px Arial";
    ctx.fillStyle = "#333";
    ctx.filter = "blur(4px)";
    ctx.fillText(imprint, 448, 201);
  }
  const pixels = ctx.getImageData(0, 0, 896, 384);
  let grain = 52;
  for (let i = 0; i < pixels.data.length; i += 4) {
    grain = (Math.imul(grain, 1664525) + 1013904223) >>> 0;
    const v = pixels.data[i] + (grain / 4294967296 - 0.5) * 26;
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = v;
  }
  ctx.putImageData(pixels, 0, 0);
  const texture = new T.CanvasTexture(map);
  texture.anisotropy = 4;
  const mat = new T.MeshPhongMaterial({
    color: 0xfffdf7,
    bumpMap: texture,
    bumpScale: 1.5,
    shininess: 21,
    specular: 0x383533,
  });
  return new T.Mesh(geometry, mat);
}

// Two rounded halves form the recessed score, so it catches the key light
// at the same angle as the tablet edge. Only used in the cached portraits.
function scoredTablet() {
  const shape = new T.Shape();
  shape.absarc(0, 0, 1.04, 0, Math.PI, false);
  shape.closePath();
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: 0.24,
    bevelSegments: 10,
    bevelSize: 0.054,
    bevelThickness: 0.15,
    curveSegments: 48,
  });
  geometry.translate(0, 0.055, -0.12);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const r = Math.hypot(position.getX(i), position.getY(i));
    position.setZ(i, position.getZ(i) * (1.23 - 0.22 * r * r));
  }
  geometry.computeVertexNormals();
  const material = new T.MeshPhongMaterial({
    color: 0xfff9ee,
    specular: 0x383533,
    shininess: 18,
  });
  const disc = new T.Group();
  const top = new T.Mesh(geometry, material);
  const bottom = top.clone();
  bottom.rotation.z = Math.PI;
  disc.add(top, bottom);
  disc.rotation.set(-0.74, 0.06, 0.48, "ZXY");
  return disc;
}

export function erythrocyte() {
  // Revolve a biconcave profile about the short axis.
  const points = Array.from({ length: 33 }, (_, i) => {
    const a = (Math.PI * i) / 32,
      r = Math.sin(a);
    return new T.Vector2(
      r,
      -Math.cos(a) * (0.15 + 0.69 * r * r - 0.32 * r ** 4),
    );
  });
  return new T.LatheGeometry(points, 36);
}

export function portrait(
  renderer: T.WebGLRenderer,
  object: T.Object3D,
  width: number,
  height: number,
  size: number,
) {
  const scene = new T.Scene();
  const key = new T.DirectionalLight(0xfffbf6, 2.08);
  key.position.set(-1, 3, 1.55);
  const rim = new T.DirectionalLight(0xfff8f0, 3.1);
  rim.position.set(1, 1, -1);
  const fill = new T.HemisphereLight(0xfffaf1, 0x655f5c, 1.2);
  const view = new T.OrthographicCamera(
    -size,
    size,
    (size * height) / width,
    (-size * height) / width,
    0.1,
    16,
  );
  view.position.z = 6;
  scene.add(object, key, rim, fill);
  renderer.setSize(width, height, false);
  renderer.render(scene, view);
  const url = renderer.domElement.toDataURL();
  disposeTree(object);
  return url;
}
export function illustrations(renderer: T.WebGLRenderer) {
  const captures: Record<string, string> = {};
  captures.Tablet = portrait(renderer, scoredTablet(), 480, 360, 2.05);
  for (const shape of ["Caplet", "Capsule"]) {
    const obj = tablet(shape === "Capsule", shape === "Caplet" ? "500" : "");
    obj.rotation.set(-0.35, 0.23, 0.59);
    captures[shape] = portrait(renderer, obj, 640, 480, 2.05);
  }
  captures.Particles = portrait(renderer, particles(), 440, 360, 2.1);
  captures.Injection = portrait(renderer, vial(), 480, 360, 2.21);
  const cluster = new T.Group();
  const geo = erythrocyte();
  const mat = new T.MeshPhongMaterial({
    color: 0xf52639,
    shininess: 20,
    specular: 0x632323,
  });
  for (const [x, y, z, roll] of [
    [-0.42, 0.28, 0, 0.55],
    [0.68, -0.53, 0.7, -0.54],
    [0.56, 0.84, -0.8, 1.6],
  ]) {
    const cell = new T.Mesh(geo, mat);
    cell.rotation.set(0.76, 0.43, roll);
    cell.position.set(x, y, z);
    if (z) cell.scale.setScalar(0.72);
    cluster.add(cell);
  }
  captures.Bloodstream = portrait(renderer, cluster, 164, 164, 1.6);
  return captures;
}

// An unbranded glass vial for injectable examples. No dose markings or needle.
function vial() {
  const group = new T.Group();
  const glass = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 n;
      void main(){n=normalMatrix*normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 n;
      void main(){
        vec3 N=normalize(n);
        float rim=pow(1.-abs(N.z),1.8);
        float light=pow(max(dot(N,normalize(vec3(-.65,.4,.65))),0.),49.);
        float bounce=pow(max(dot(N,normalize(vec3(.73,-.32,.55))),0.),57.);
        gl_FragColor=vec4(vec3(.73,.76,.79)+rim+.45*light,.18+rim*.72+light*.55+bounce*.6);
      }`,
  });
  const profile = [
    [0, -1.24],
    [0.58, -1.24],
    [0.66, -1.23],
    [0.73, -1.15],
    [0.73, 0.51],
    [0.71, 0.59],
    [0.64, 0.66],
    [0.42, 0.76],
    [0.42, 0.99],
  ];
  group.add(
    new T.Mesh(
      new T.LatheGeometry(
        profile.map(([x, y]) => new T.Vector2(x, y)),
        72,
      ),
      glass,
    ),
  );
  const cylinder = (
    radius: number,
    height: number,
    y: number,
    color: number,
  ) => {
    const mesh = new T.Mesh(
      new T.CylinderGeometry(radius, radius, height, 72),
      new T.MeshPhongMaterial({ color, shininess: 34, specular: 0xa19e9b }),
    );
    mesh.position.y = y;
    group.add(mesh);
  };
  cylinder(0.672, 0.82, -0.72, 0xc4acae);
  cylinder(0.676, 0.025, -0.31, 0xf0c5ce);
  cylinder(0.558, 0.31, 1.05, 0x85888b);
  cylinder(0.605, 0.16, 1.25, 0xe6ecf0);
  cylinder(0.56, 0.035, 0.915, 0xbcc2c6);
  group.rotation.set(0.28, -0.18, -0.52);
  return group;
}

// Abstract particles, used when there is no single tablet or injectable
// presentation. No molecular structure is implied by their arrangement.
function particles() {
  const group = new T.Group();
  const sphere = new T.SphereGeometry(1, 32, 20);
  for (let i = 0; i < 31; i++) {
    const scale =
      i === 0
        ? 0.69
        : i < 6
          ? 0.42
          : 0.08 + 0.14 * (0.5 + 0.5 * Math.cos(i * 21));
    const radius = i === 0 ? 0 : i < 6 ? 1.16 : 1.24 + 0.33 * Math.cos(i * 11);
    const angle = 2.4 * i;
    const mat = new T.MeshPhongMaterial({
      color: i % 5 === 4 ? 0xeda241 : i % 3 ? 0x11a5c1 : 0x1193e3,
      shininess: 25,
      specular: 0xe4ffff,
    });
    const mesh = new T.Mesh(sphere, mat);
    mesh.position.set(
      Math.cos(angle) * radius,
      0.74 * Math.sin(angle) * radius,
      0.71 * Math.sin(i * 3.46),
    );
    mesh.scale.setScalar(scale);
    group.add(mesh);
  }
  group.rotation.z = 0.49;
  return group;
}
