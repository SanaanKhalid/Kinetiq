import * as T from "three";
import { disposeTree } from "./objects";
import type { Diagram } from "../targetSites";

// Illustrative scale models, never inferred molecular coordinates. Keep just
// one specimen in memory. Reuse the same two instance buffers across cuts.
export function createDiagrams() {
  const scene = new T.Scene(),
    root = new T.Group(),
    specimen = new T.Group();
  const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.01, 28);
  camera.position.z = 8;
  const key = new T.DirectionalLight(0xffefe3, 2.5),
    rim = new T.DirectionalLight(0x64e6ff, 3.7),
    light = new T.PointLight(0xffa239, 1.8, 2.2);
  key.position.set(-3, 4, 4);
  rim.position.set(2, 3, -2);
  scene.add(root, key, rim, new T.HemisphereLight(0xc7eaff, 0x485282, 1.36));
  root.add(specimen, light);
  const particles = new T.InstancedMesh(
    new T.SphereGeometry(1, 12, 8),
    new T.MeshPhongMaterial({ specular: 0x5fa6b6, shininess: 39 }),
    2600,
  );
  const glints = new T.InstancedMesh(
    new T.SphereGeometry(1, 12, 8),
    new T.MeshPhongMaterial({
      color: 0xffb22c,
      emissive: 0xeb6e04,
      specular: 0xffffae,
      shininess: 24,
    }),
    80,
  );
  particles.frustumCulled = glints.frustumCulled = false;
  glints.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(particles, glints);
  const cursor = new T.Object3D(),
    color = new T.Color();
  const tau = Math.PI * 2;
  let kind: Diagram | undefined,
    n = 0,
    seed = 1;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function bead(
    x: number,
    y: number,
    z: number,
    c: number,
    r: number,
    ry = r,
    rz = r,
    roll = 0,
    pitch = 0,
  ) {
    cursor.position.set(x, y, z);
    cursor.scale.set(r, ry, rz);
    cursor.rotation.set(pitch, 0, roll);
    cursor.updateMatrix();
    particles.setMatrixAt(n, cursor.matrix);
    particles.setColorAt(
      n++,
      color.setHex(c).multiplyScalar(0.65 + rand() * 0.48),
    );
  }
  function solid(
    shape: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
  ) {
    const mesh = new T.Mesh(
      shape,
      new T.MeshPhongMaterial({ color: c, specular: 0x527491, shininess: 36 }),
    );
    mesh.position.set(x, y, z);
    specimen.add(mesh);
    return mesh;
  }
  // Rounded masses built on a low-discrepancy spiral, with a smaller cluster
  // of contrasting residues around the binding pocket.
  function globule(
    x: number,
    y: number,
    z: number,
    r: number,
    c: number,
    count = 88,
  ) {
    for (let i = 0; i < count; i++) {
      const h = (2 * i) / count - 1,
        a = i * 2.39996,
        d = Math.sqrt(1 - h * h) * (rand() * 0.16 + 0.78);
      bead(
        x + r * d * Math.cos(a),
        y + r * h * 0.87,
        z + r * d * Math.sin(a),
        i % 7 ? c : 0x7ce9ec,
        r * (0.13 + rand() * 0.16),
      );
    }
  }
  function protein(plasma: boolean) {
    for (let j = 0; j < 7; j++) {
      const a = 0.35 + j * 0.88;
      globule(
        0.79 * Math.cos(a),
        0.7 * Math.sin(a),
        0.18 * Math.cos(3 * a) - 0.25,
        0.53 + rand() * 0.23,
        [0x1579a4, 0x248ac7, 0x3d52ac, 0x1076a4, 0x22bdd0, 0x2187d0, 0x11629b][
          j
        ],
      );
    }
    for (let j = 0; j < 5; j++)
      globule(
        0.37 * Math.cos(j * 1.26),
        0.39 * Math.sin(j * 1.26),
        0.24,
        0.235,
        j % 2 ? 0x2bdeb8 : 0x25aed7,
        32,
      );
    globule(0, 0, -0.45, 0.56, 0x2774aa);
    if (plasma)
      for (let j = 0; j < 13; j++) {
        const a = j * 2.4,
          d = 2.25 + rand() * 2;
        const cell = solid(
          new T.TorusGeometry(0.42, 0.24, 10, 28),
          0xaa2246,
          d * Math.cos(a),
          d * Math.sin(a),
          -1.2 - rand() * 2,
        );
        cell.rotation.set(rand() * 1.4, 0.35, j);
        cell.scale.z = 0.5;
      }
  }
  function membrane(pore: boolean) {
    // Oblique slice through two leaflets, open in the middle.
    for (let x = -18; x <= 18; x++)
      for (let z = -6; z <= 5; z++) {
        const a = x * 0.228,
          b = z * 0.232;
        if (a * a + b * b < 0.84) continue;
        const y = 0.09 * Math.sin(a * 2 + b) - 0.17;
        for (const side of [1, -1]) {
          bead(a, y + side * 0.36, b, side === 1 ? 0x20799d : 0x134871, 0.11);
          bead(a, y + side * 0.15, b, 0x244972, 0.043, 0.19, 0.043, 0.09);
        }
      }
    for (let j = 0; j < 7; j++) {
      const a = (tau * j) / 7,
        x = 0.57 * Math.cos(a),
        z = 0.57 * Math.sin(a),
        h = pore ? 0.68 : 0.62 + 0.12 * Math.sin(2 * a);
      bead(
        x,
        -0.1,
        z,
        0x1677a3,
        0.25,
        h + 0.13,
        0.24,
        Math.cos(a) * -0.18,
        Math.sin(a) * 0.18,
      );
      globule(
        x * 1.17,
        h - 0.1,
        z * 1.17,
        0.36,
        j % 2 ? 0x25d4d1 : 0x1fafd9,
        49,
      );
      globule(x * 0.93, -0.87, z, 0.31, 0x2393c4, 35);
      if (pore) bead(x * 0.82, 0.1, z * 0.82, 0x8552c9, 0.133, 0.66, 0.134);
      else bead(x * 0.72, 0.81, z * 0.72, 0x68e4d0, 0.2);
    }
  }
  function bacterium(cutaway: boolean) {
    const shell = solid(
      new T.CapsuleGeometry(0.72, 1.56, 18, 40),
      0x159b9a,
      0,
      0,
      0,
    );
    shell.rotation.z = Math.PI / 2;
    if (cutaway) {
      shell.material.onBeforeCompile = (s) => {
        s.vertexShader =
          "varying vec3 cell;\n" +
          s.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\ncell=position;",
          );
        s.fragmentShader =
          "varying vec3 cell;\n" +
          s.fragmentShader.replace(
            "#include <clipping_planes_fragment>",
            "#include <clipping_planes_fragment>\nif(cell.z>0. && dot(cell.xy,cell.xy)<0.42)discard;",
          );
      };
      solid(
        new T.TorusGeometry(0.65, 0.038, 8, 48),
        0x9dffe6,
        0,
        0,
        0.42,
      ).scale.x = 1.14;
      globule(0.04, -0.12, 0.36, 0.35, 0x9067c7, 74);
      globule(-0.08, 0.19, 0.37, 0.24, 0xd897ce, 46);
      for (let i = 0; i < 40; i++)
        bead(
          -0.64 + i * 0.033,
          0.042 * Math.sin(i * 0.22),
          0.59,
          0xe98889,
          0.032,
        );
      for (let i = 0; i < 18; i++)
        bead(
          0.48 * Math.cos(i * 2.4),
          0.49 * Math.sin(i * 2.4),
          0.1,
          0x1e5f87,
          0.102,
        );
    }
    for (let i = 0; i < 920; i++) {
      const a = i * 2.39996,
        x = rand() * 2.96 - 1.48,
        r = Math.sqrt(0.53 - Math.max(0, Math.abs(x) - 0.78) ** 2);
      if (cutaway && Math.sin(a) > 0 && x * x + (r * Math.cos(a)) ** 2 < 0.48)
        continue;
      bead(
        x,
        r * Math.cos(a),
        r * Math.sin(a),
        i % 3 ? 0x27c8b9 : 0x1193a8,
        0.06,
        0.047,
        0.045,
      );
    }
    for (let j = 0; j < 6; j++) {
      const points = Array.from(
        { length: 42 },
        (_, k) =>
          new T.Vector3(
            -1.2 - k * 0.093,
            0.23 * Math.sin(k * 0.27 + j) + 0.07 * j - 0.18,
            0.27 * Math.cos(k * 0.23 + j),
          ),
      );
      solid(
        new T.TubeGeometry(new T.CatmullRomCurve3(points), 48, 0.017, 6, false),
        0x64decf,
        0,
        0,
        0,
      );
    }
  }
  function layers(skin: boolean) {
    for (let k = 0; k < 5; k++)
      for (let j = -4; j <= 4; j++)
        for (let i = -9; i <= 9; i++) {
          const x = 0.38 * i + 0.19 * (k % 2),
            z = 0.39 * j,
            h = Math.sin(1.9 * x + z) * 0.08;
          const y = h - 0.26 * k;
          bead(
            x,
            y,
            z,
            [0xffb086, 0xe67669, 0xb1475e, 0x823858, 0x673562][k],
            0.265,
            skin ? 0.17 : 0.26,
            0.26,
          );
          if (k === 0 && !skin)
            for (let u = -1; u <= 1; u++)
              bead(
                x + u * 0.12,
                h + 0.32,
                z,
                0xffb99c,
                0.043,
                0.2 + rand() * 0.11,
                0.048,
                0.25,
              );
        }
  }
  function eye() {
    solid(new T.SphereGeometry(1.44, 64, 36), 0xb1d6e5, 0, 0, 0);
    const iris = solid(
      new T.SphereGeometry(0.76, 64, 32),
      0x0c4061,
      0,
      0,
      1.23,
    );
    iris.scale.z = 0.34;
    for (let i = 0; i < 540; i++) {
      const a = i * 2.4,
        d = 0.38 + rand() * 0.22;
      bead(
        d * Math.cos(a),
        d * Math.sin(a),
        1.23 + 0.267 * Math.sqrt(1 - (d / 0.76) ** 2),
        [0x55c8be, 0x11629a, 0x53add8, 0x64ac9f][i % 4],
        0.087 + rand() * 0.051,
        0.012,
        0.018,
        a,
      );
    }
    solid(new T.SphereGeometry(0.32, 42, 24), 0x03102d, 0, 0, 1.48).scale.z =
      0.2;
    const cornea = solid(
      new T.SphereGeometry(0.866, 48, 24),
      0x72c5dd,
      0,
      0,
      1.09,
    );
    cornea.scale.z = 0.66;
    cornea.material.transparent = true;
    cornea.material.opacity = 0.14;
    cornea.material.depthWrite = false;
    bead(-0.24, 0.34, 1.61, 0xe4fbff, 0.115, 0.055, 0.035, 0.38);
  }
  function cell() {
    const membrane = solid(
      new T.SphereGeometry(1.52, 56, 38),
      0x2177ac,
      0,
      0,
      0,
    );
    membrane.material.transparent = true;
    membrane.material.opacity = 0.22;
    membrane.material.depthWrite = false;
    solid(new T.SphereGeometry(1.48, 42, 28), 0x103464, 0, 0, 0).material.side =
      T.BackSide;
    for (let i = 0; i < 580; i++) {
      const a = i * 2.4,
        r = 1.48 + rand() * 0.045;
      bead(
        r * Math.cos(a),
        r * Math.sin(a),
        rand() * 0.21 - 0.1,
        0x489db3,
        0.039,
      );
    }
    solid(new T.SphereGeometry(0.59, 48, 36), 0x6d51a7, 0, 0, 0.15);
    for (let i = 0; i < 132; i++) {
      const a = i * 2.4;
      bead(
        0.52 * Math.cos(a),
        0.52 * Math.sin(a),
        0.29 + rand() * 0.14,
        0xb188d9,
        0.069,
      );
    }
    for (let j = 0; j < 7; j++) {
      const a = (j * tau) / 7,
        d = 0.94 + rand() * 0.16;
      bead(d * Math.cos(a), d * Math.sin(a), 0, 0xc34570, 0.16, 0.36, 0.14, a);
      for (let i = -5; i <= 5; i++)
        bead(
          (d + 0.07 * Math.sin(i * 2)) * Math.cos(a) - 0.05 * i * Math.sin(a),
          (d + 0.07 * Math.sin(i * 2)) * Math.sin(a) + 0.05 * i * Math.cos(a),
          0.12,
          0xff906b,
          0.038,
        );
    }
    for (let i = 0; i < 330; i++) {
      const a = i * 2.4,
        d = 0.66 + 0.68 * rand();
      bead(
        d * Math.cos(a),
        d * Math.sin(a),
        rand() * 0.52 - 0.42,
        0x53cbbc,
        0.022,
      );
    }
  }
  // All small structures share the existing particle buffer. Larger anatomy
  // uses smooth silhouettes so the scale change stays clear on phone screens.
  function joint() {
    for (const sign of [-1, 1]) {
      // A cut through the rounded femoral condyles and tibial plateau.
      if (sign === -1) {
        solid(new T.SphereGeometry(1, 48, 24), 0xe4bc9b, 0, -1.32, 0).scale.set(
          1.64,
          1.03,
          0.76,
        );
        solid(
          new T.SphereGeometry(1, 48, 20, 0, tau, 0, Math.PI / 2),
          0x69b7c2,
          0,
          -0.84,
          0,
        ).scale.set(1.55, 0.58, 0.81);
      } else
        for (const x of [-0.69, 0.69]) {
          const y = sign * 1.22;
          solid(new T.SphereGeometry(1, 36, 24), 0xe4bc9b, x, y, 0).scale.set(
            0.891,
            0.911,
            0.77,
          );
          // The cartilage cap ends at the equator of the condyle.
          const cap = solid(
            new T.SphereGeometry(1, 36, 16, 0, tau, Math.PI / 2, Math.PI / 2),
            0x77cbce,
            x,
            y,
            0,
          );
          cap.scale.set(0.92, 0.98, 0.81);
        }
      for (let i = 0; i < 270; i++) {
        const v = rand() * 2 - 1;
        bead(
          sign * (1.61 - 0.21 * Math.cos(v * 2.75) + 0.06 * rand()),
          v,
          0.37 * (rand() - 0.5),
          i % 3 ? 0xd4516e : 0xf88685,
          0.08,
          0.084,
          0.09,
        );
      }
    }
    for (let i = 0; i < 88; i++) {
      bead(
        rand() * 2.7 - 1.35,
        0.28 * rand() - 0.14,
        0.64 * rand() - 0.15,
        0x44cfc4,
        0.021 + 0.016 * rand(),
      );
    }
  }
  function marrow(bone: boolean) {
    // Branching trabeculae surround red marrow spaces.
    const tone = bone ? 0xffd4a1 : 0xdf9c71;
    // Offset the rings and join adjacent junctions with curved struts.
    // Sampling the same endpoints keeps the lattice continuous as it turns.
    const rings = Array.from({ length: 3 }, (_, ring) =>
      Array.from({ length: 11 }, (_, i) => {
        const a = ((i + 0.36 * ring + 0.28 * rand()) * tau) / 11,
          d = 0.92 + 0.64 * ring + 0.36 * rand();
        return new T.Vector3(
          d * Math.cos(a),
          d * Math.sin(a) * 0.83,
          0.37 - 0.32 * ring + 0.28 * rand(),
        );
      }),
    );
    const middle = new T.Vector3(),
      point = new T.Vector3();
    function bridge(a: T.Vector3, b: T.Vector3) {
      middle
        .lerpVectors(a, b, 0.5)
        .add(
          new T.Vector3(
            rand() - 0.5,
            rand() - 0.5,
            rand() - 0.5,
          ).multiplyScalar(0.58),
        );
      const path = new T.QuadraticBezierCurve3(a, middle, b);
      const count = Math.ceil(a.distanceTo(b) * 17);
      for (let i = 0; i < count; i++) {
        const v = i / count,
          r = 0.058 + 0.066 * (1 - 4 * v * (1 - v)) + 0.022 * rand();
        path.getPoint(v, point);
        bead(point.x, point.y, point.z, tone, r, r * 1.1, r);
      }
    }
    rings.forEach((ring, k) =>
      ring.forEach((at, i) => {
        bridge(at, ring[(i + 1) % ring.length]);
        if (k > 0) bridge(at, rings[k - 1][(i + ((k + i) % 2)) % ring.length]);
      }),
    );
    for (let i = 0; i < 172; i++) {
      const a = i * 2.4,
        r = Math.sqrt(rand()) * 1.72,
        z = rand() * 0.53 - 0.22;
      const x = r * Math.cos(a),
        y = r * Math.sin(a) * 0.78,
        c = i % 4 === 0;
      bead(
        x,
        y,
        z,
        c ? 0xba94d4 : 0xcb3056,
        0.126,
        c ? 0.127 : 0.064,
        0.112,
        a,
      );
      if (c) bead(x, y, z + 0.085, 0x6e4794, 0.061);
    }
    if (bone)
      for (let i = 0; i < 16; i++) {
        bead(
          0.102 * (i - 7),
          0.18 * Math.cos(i * 0.4),
          0.53,
          0xffdda0,
          0.129,
          0.135,
          0.14,
        );
        bead(
          0.102 * (i - 7),
          0.2 * Math.cos(i * 0.4) + 0.17,
          0.53,
          0x34b6bb,
          0.075,
        );
      }
  }
  function nerve() {
    for (const s of [-1, 1]) {
      // A nerve terminal and the opposing membrane, separated by a cleft.
      solid(
        new T.SphereGeometry(1, 48, 30),
        s > 0 ? 0x18789d : 0x6f5191,
        0,
        s * 1.22,
        -0.1,
      ).scale.set(s > 0 ? 1.28 : 2.1, 1.01, 0.88);
      for (let i = 0; i < 110; i++) {
        const a = rand() * 2.52 - 1.26,
          r = s > 0 ? 1.28 : 2.1;
        bead(
          Math.sin(a) * r,
          s * (1.22 - Math.cos(a)),
          0.38 * rand() - 0.08,
          s > 0 ? 0x34d7da : 0xe6abe2,
          0.05,
        );
      }
    }
    for (let i = 0; i < 31; i++) {
      const a = 2.4 * i,
        r = Math.sqrt(i / 31) * 0.85;
      globule(
        r * Math.cos(a) * 1.2,
        1.13 + 0.83 * r * Math.sin(a),
        0.82 - 0.43 * r * r,
        0.114,
        0x81d5ec,
        24,
      );
    }
    for (let i = -4; i <= 4; i++)
      for (const s of [-1, 1])
        bead(
          i * 0.32 + 0.048 * s,
          -0.23 - i * i * 0.019,
          0.26,
          0x34ead1,
          0.053,
          0.141,
          0.075,
          -s * 0.32,
        );
    for (let i = 0; i < 70; i++)
      bead(
        (rand() - 0.5) * 1.85,
        (rand() - 0.5) * 0.32,
        rand() * 0.4,
        0xff9773,
        0.026,
      );
  }
  function node() {
    solid(new T.SphereGeometry(1, 40, 32), 0x176879, 0, 0, -0.48).scale.set(
      1.6,
      1.15,
      0.52,
    );
    for (let i = 0; i < 160; i++) {
      const a = i * 2.4,
        r = Math.sqrt(rand());
      const x = r * 1.47 * Math.cos(a),
        y = r * Math.sin(a),
        z = 0.37 - 0.56 * r * r;
      bead(x, y, z, i % 4 === 0 ? 0xaaafff : 0x44c9be, 0.145);
      bead(x, y, z + 0.113, 0x4354a5, 0.064);
    }
    for (let i = 0; i < 200; i++) {
      const a = (i * tau) / 200;
      bead(1.61 * Math.cos(a), 1.16 * Math.sin(a), -0.08, 0x1d949b, 0.056);
    }
  }
  function rebuild(next: Diagram) {
    disposeTree(specimen);
    specimen.clear();
    kind = next;
    seed = 23;
    n = 0;
    switch (kind) {
      case "joint":
        joint();
        break;
      case "bone":
      case "marrow":
        marrow(kind === "bone");
        break;
      case "nerve":
        nerve();
        break;
      case "node":
        node();
        break;
      case "nucleus":
      case "surface":
        cell();
        break;
      case "channel":
      case "membrane":
        membrane(kind === "channel");
        break;
      case "skin":
      case "lining":
        layers(kind === "skin");
        break;
      case "eye":
        eye();
        break;
      case "wall":
      case "bacterium":
        bacterium(kind === "bacterium");
        break;
      case "muscle":
        for (let i = -5; i <= 5; i++)
          for (let j = -22; j <= 22; j++)
            bead(
              j * 0.17,
              i * 0.35,
              -0.17,
              j % 3 ? 0xc53a53 : 0x832d47,
              0.16,
              0.195,
              0.22,
            );
        break;
      case "dna":
        for (let i = 0; i < 80; i++) {
          const x = i * 0.056 - 2.22,
            a = x * 3.75;
          for (const s of [-1, 1])
            bead(
              x,
              s * 0.63 * Math.sin(a),
              s * 0.63 * Math.cos(a),
              s === 1 ? 0x22ccc9 : 0x307bd9,
              0.107,
            );
          if (i % 4 === 0)
            bead(
              x,
              0,
              0,
              i % 8 ? 0xff7764 : 0xebba6a,
              0.054,
              0.63,
              0.054,
              0,
              Math.PI * 0.5 - a,
            );
        }
        break;
      default:
        protein(kind === "plasma");
    }
    for (let i = 0; i < 225; i++)
      bead(
        rand() * 12 - 6,
        rand() * 8 - 4,
        -3 - rand() * 5,
        0x136092,
        rand() * 0.024 + 0.004,
      );
    particles.count = n;
    particles.instanceMatrix.needsUpdate = true;
    particles.instanceColor!.needsUpdate = true;
  }
  return {
    render(
      renderer: T.WebGLRenderer,
      next: Diagram,
      aspect: number,
      progress: number,
      look: T.Vector2,
      reduced: boolean,
      firstPerson: boolean,
    ) {
      if (kind !== next) rebuild(next);
      const t = reduced ? 0.5 : progress,
        wide = aspect > 1.05,
        view =
          (wide ? Math.max(4.5, 6.5 / aspect) : Math.max(7.6, 4.35 / aspect)) *
          (firstPerson ? 0.86 : 1);
      camera.left = -view * aspect * 0.5;
      camera.right = -camera.left;
      camera.top = view * 0.5;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      const layer = next === "skin" || next === "lining",
        membrane = next === "membrane" || next === "channel";
      root.position.set(
        wide ? 0.129 * view * aspect : 0,
        wide ? 0.047 * view : (membrane ? 0.145 : 0.184) * view,
        0,
      );
      root.rotation.set(
        (membrane ? 0.31 : layer ? 0.38 : -0.16) + look.y,
        look.x + (t - 0.45) * (firstPerson ? 1.55 : 0.77),
        next === "bacterium" ||
          next === "wall" ||
          next === "muscle" ||
          next === "dna"
          ? 0.45
          : -0.1,
      );
      root.scale.setScalar(0.97 + 0.08 * Math.sin(Math.PI * t));
      const tip = layer ? 0.63 : membrane ? 1.09 : 0,
        front =
          next === "surface"
            ? 0.15
            : next === "eye"
              ? 1.51
              : next === "wall"
                ? 0.92
                : layer || membrane
                  ? 0
                  : 0.66;
      const side =
        next === "eye"
          ? 0.69
          : next === "surface"
            ? 1.44
            : next === "joint"
              ? 1.38
              : 0;
      light.position.set(side, tip + 0.1, front + 0.22);
      light.intensity = 1.2 + 1.1 * Math.sin(t * 6) ** 2;
      for (let i = 0; i < glints.count; i++) {
        const a = i * 2.4 + t * 2 + 0.38 * Math.sin(3.12 * i),
          u = (t * 1.3 + i * 0.618) % 1;
        const d = i < 12 ? 0.115 : 2.3 * (1 - u) + 0.15;
        cursor.rotation.set(0, 0, 0);
        cursor.position.set(
          side + d * Math.cos(a),
          tip + (layer || membrane ? d * 0.66 : d * Math.sin(a)),
          front +
            (layer || membrane ? d * Math.sin(a) : d * 0.42) +
            0.065 * Math.sin(i + t * 9),
        );
        cursor.scale.setScalar(i < 12 ? 0.062 : 0.055 * Math.sin(Math.PI * u));
        cursor.updateMatrix();
        glints.setMatrixAt(i, cursor.matrix);
      }
      glints.instanceMatrix.needsUpdate = true;
      renderer.render(scene, camera);
    },
    dispose() {
      disposeTree(scene);
    },
  };
}
