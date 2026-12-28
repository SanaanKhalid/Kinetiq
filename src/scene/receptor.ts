import * as T from "three";
import type { JourneyShapes } from "./journeyAssets";

// An illustrative seven-helix receptor, not a molecular docking model.
// Coordinate all animation from the chapter clock so scrubbing is reversible.
export function bindingScene(compact: boolean, shapes: JourneyShapes) {
  const scene = new T.Scene();
  scene.background = new T.Color(0x021120);
  scene.fog = new T.FogExp2(0x021120, 0.14);
  const temp = new T.Object3D();
  const color = new T.Color();
  let seed = 137;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // Only the upper leaflet is visible above the opaque membrane core.
  // The signal travels through the actual lipids, so its highlights follow
  // the corrugated surface and remain occluded by the receptor.
  const signal = { value: new T.Vector2() };
  const capacity = 61 * 58;
  const heads = new T.InstancedMesh(
    new T.SphereGeometry(0.128, compact ? 6 : 8, compact ? 5 : 6),
    new T.MeshPhongMaterial({
      color: 0x61829b,
      specular: 0x8bbfd2,
      shininess: 29,
    }),
    capacity,
  );
  heads.material.onBeforeCompile = (shader) => {
    shader.uniforms.signal = signal;
    shader.vertexShader =
      "uniform vec2 signal; varying float charge;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
        #include <begin_vertex>
        float arrival=length(instanceMatrix[3].xz)-signal.x;
        charge=signal.y*exp(-arrival*arrival*4.8);
        transformed.y+=charge*.035;`,
      );
    shader.fragmentShader =
      "varying float charge;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        float rim=1.-max(0.,dot(normal,normalize(vViewPosition)));
        outgoingLight+=vec3(.016,.39,.65)*charge*(.55+rim*rim);
        outgoingLight+=vec3(.025,.13,.28)*rim*rim;
        #include <opaque_fragment>`,
      );
  };
  const tails = new T.InstancedMesh(
    new T.CylinderGeometry(0.034, 0.022, 0.59, 5),
    new T.MeshPhongMaterial({ color: 0x2d6882, specular: 0x6a98b4 }),
    capacity * 2,
  );
  let n = 0;
  for (let i = -30; i <= 30; i++)
    for (let j = -29; j < 29; j++) {
      const x =
          (i + (j % 2) * 0.5) * 0.279 +
          0.055 * (rand() - 0.5) +
          0.13 * Math.sin(j * 0.37 + i * 0.09),
        z =
          j * 0.253 +
          0.055 * (rand() - 0.5) +
          0.14 * Math.cos(i * 0.36 - j * 0.097);
      const r = Math.hypot(x, z);
      if (r < 1.08) continue;
      const dy = 0.095 * Math.sin(x * 2 + z) + 0.06 * Math.sin(z * 2 - x * 0.6);
      temp.position.set(
        x + 0.04 * rand(),
        dy + 0.625 + rand() * 0.063,
        z + 0.03 * rand(),
      );
      temp.rotation.set(0, rand() * 5, 0);
      temp.scale.setScalar(0.84 + rand() * 0.26);
      temp.updateMatrix();
      heads.setMatrixAt(n, temp.matrix);
      const fade = 1 - T.MathUtils.smoothstep(r, 5.5, 7.1);
      heads.setColorAt(
        n,
        color
          .setHSL(0.53 + rand() * 0.12, 0.67, 0.35 + rand() * 0.29)
          .multiplyScalar(fade),
      );
      temp.position.y -= 0.36;
      for (let k = 0; k < 2; k++) {
        temp.position.x = x + (k - 0.5) * 0.084;
        temp.rotation.z = (rand() - 0.5) * 0.26;
        temp.updateMatrix();
        tails.setMatrixAt(n * 2 + k, temp.matrix);
      }
      n++;
    }
  heads.count = n;
  tails.count = n * 2;
  scene.add(heads, tails);

  const binding = new T.Group(),
    ligand = new T.Group();
  const helicesMesh = shapes.get("Helices");
  if (helicesMesh) {
    binding.add(
      new T.Mesh(
        helicesMesh.clone(),
        new T.MeshPhongMaterial({
          color: 0x16bccf,
          specular: 0xa7fdff,
          shininess: 46,
          emissive: 0x012938,
        }),
      ),
    );
  }
  const beads = new T.InstancedMesh(
    new T.SphereGeometry(1, compact ? 8 : 10, compact ? 6 : 7),
    new T.MeshPhongMaterial({ specular: 0xbcf8ff, shininess: 37 }),
    2600,
  );
  let atoms = 0;
  function strand(
    parent: T.Group,
    points: T.Vector3[],
    hue: number,
    thickness: number,
    crown = false,
  ) {
    if (!helicesMesh || crown) {
      const spline = new T.CatmullRomCurve3(points);
      const material = new T.MeshPhongMaterial({
        color: new T.Color().setHSL(hue, 0.85, 0.56),
        shininess: 46,
        specular: 0xffffea,
      });
      const tube = new T.Mesh(
        new T.TubeGeometry(
          spline,
          Math.min(160, points.length * 3),
          thickness,
          10,
          false,
        ),
        material,
      );
      parent.add(tube);
    }
    for (let i = 0; i < points.length * 3; i++) {
      const point = points[Math.floor(i / 3)];
      temp.position
        .copy(point)
        .add(
          new T.Vector3(
            rand() - 0.5,
            rand() - 0.5,
            rand() - 0.5,
          ).multiplyScalar(thickness * 3.4),
        );
      temp.rotation.set(rand() * 6, rand() * 6, rand() * 6);
      temp.scale.setScalar(
        thickness * (0.48 + 0.82 * rand()) * (helicesMesh ? 0.78 : 1),
      );
      temp.updateMatrix();
      beads.setMatrixAt(atoms, temp.matrix);
      beads.setColorAt(
        atoms++,
        color.setHSL(hue + 0.075 * (rand() - 0.5), 0.7, 0.38 + rand() * 0.32),
      );
    }
  }
  const helices: T.Vector3[] = [];
  for (let k = 0; k < 7; k++) {
    const a = (k * 2 * Math.PI) / 7 - 0.2;
    const points = [];
    for (let i = 0; i < 72; i++) {
      const f = i / 71,
        turn = f * 43,
        radius = 0.64 + 0.12 * f;
      points.push(
        new T.Vector3(
          radius * Math.cos(a + 0.19 * f) + 0.148 * Math.cos(turn),
          -1.03 + f * (2.22 + 0.24 * Math.sin(a * 3)),
          radius * Math.sin(a + 0.19 * f) + 0.148 * Math.sin(turn),
        ),
      );
    }
    if (k % 2) points.reverse();
    if (k) {
      const start = helices.at(-1)!,
        end = points[0];
      const mid = start.clone().lerp(end, 0.5);
      mid.y += (k % 2 ? 1 : -1) * (0.31 + rand() * 0.35);
      strand(binding, [start, mid, end], 0.53, 0.065);
    }
    helices.push(...points);
    strand(binding, points, 0.45 + k * 0.029, 0.081);
  }
  // Folded extracellular domain at the back of the binding pocket.
  const crown = Array.from({ length: 96 }, (_, i) => {
    const a = i * 0.163;
    return new T.Vector3(
      0.79 * Math.cos(a),
      1.38 + 0.56 * Math.sin(a * 1.5) + i * 0.005,
      -0.57 + 0.36 * Math.sin(a * 2.5),
    );
  });
  strand(binding, crown, 0.51, 0.094, true);
  beads.count = atoms;
  binding.add(beads);
  scene.add(binding, ligand);

  const coil = new T.CatmullRomCurve3(
    Array.from({ length: 65 }, (_, i) => {
      const a = i * 0.52,
        u = i / 64;
      return new T.Vector3(
        0.195 * Math.cos(a) + u * u * 0.56,
        u * 1.84,
        0.195 * Math.sin(a) + u * u * 0.21,
      );
    }),
  );
  ligand.add(
    new T.Mesh(
      shapes.get("Ligand")?.clone() ??
        new T.TubeGeometry(coil, 185, 0.085, 12, false),
      new T.MeshPhongMaterial({
        color: 0xffad1d,
        emissive: 0x933300,
        specular: 0xffffbb,
        shininess: 30,
      }),
    ),
  );
  const residues = new T.InstancedMesh(
    new T.SphereGeometry(0.086, 14, 10),
    new T.MeshPhongMaterial({
      color: 0xffc94f,
      specular: 0xffffac,
      emissive: 0x782100,
    }),
    170,
  );
  for (let i = 0; i < residues.count; i++) {
    coil.getPoint(i / residues.count, temp.position);
    temp.position.x += 0.22 * (rand() - 0.5);
    temp.position.z += 0.22 * (rand() - 0.5);
    temp.scale.setScalar(0.62 + rand() * 0.8);
    temp.updateMatrix();
    residues.setMatrixAt(i, temp.matrix);
  }
  ligand.add(residues);

  // A second, low-detail surface continues the membrane beyond the focal
  // plane, so the travelling camera never reveals a straight mesh edge.
  const horizon = new T.Mesh(
    new T.PlaneGeometry(72, 72),
    new T.MeshPhongMaterial({ color: 0x08293d }),
  );
  horizon.rotation.x = -Math.PI / 2;
  horizon.position.y = 0.14;
  scene.add(horizon);
  const motes = new T.BufferGeometry();
  const coords = Array.from({ length: 620 }, () => [
    (rand() - 0.5) * 18,
    rand() * 8 - 1,
    (rand() - 0.5) * 14,
  ]).flat();
  motes.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  const dust = new T.Points(
    motes,
    new T.PointsMaterial({
      color: 0xafffee,
      transparent: true,
      opacity: 0.46,
      size: 0.026,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  dust.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "diffuseColor.a *= 1. - smoothstep(.18,.5,length(gl_PointCoord-.5));\n#include <opaque_fragment>",
    );
  };
  const key = new T.PointLight(0xbceaff, 37, 12),
    light = new T.PointLight(0xff932d, 9, 4),
    rim = new T.PointLight(0x10d9ff, 23, 10);
  key.position.set(-3, 5, 3);
  rim.position.set(1.5, 2.7, -2.25);
  scene.add(
    dust,
    key,
    rim,
    light,
    new T.HemisphereLight(0xbdecff, 0x122478, 0.84),
  );

  const target = new T.Vector3();
  function tick(
    camera: T.PerspectiveCamera,
    t: number,
    look: T.Vector2,
    firstPerson: boolean,
    steady: boolean,
  ) {
    const bind = T.MathUtils.smootherstep(t, 0.05, 0.65);
    const pulse = T.MathUtils.clamp((t - 0.58) / 0.42, 0, 1);
    ligand.position.set(
      0.75 * (1 - bind),
      3.05 - bind * 2.4,
      0.43 * (1 - bind),
    );
    ligand.rotation.set(0.3 * (1 - bind), t * 3.7, 0.67 * (1 - bind) - 0.15);
    light.position.copy(ligand.position);
    light.position.y += 0.41;
    light.intensity = 2.6 + Math.sin(pulse * Math.PI) * 6.2;
    binding.scale.setScalar(1 - 0.052 * Math.sin(pulse * Math.PI));
    signal.value.set(1 + pulse * 5, Math.sin(pulse * Math.PI));
    dust.rotation.y = t * 0.32;
    if (firstPerson) {
      // Descend beside the ligand, then level out over the membrane as
      // the binding pocket closes. The gold ligand remains just ahead.
      const distance = (2.74 - 0.64 * bind) * (camera.aspect < 0.8 ? 1.37 : 1);
      target.copy(ligand.position);
      target.y += 0.74 * bind;
      const side = steady ? -0.5 : -0.92 + t * 0.83;
      camera.position.set(
        target.x + Math.sin(side) * distance,
        target.y + 0.75 + 2.3 * (1 - bind),
        target.z + Math.cos(side) * distance,
      );
      camera.lookAt(target);
      camera.rotateY((camera.aspect > 1.1 ? 0.27 : 0) + look.x * 0.45);
      camera.rotateX((camera.aspect <= 1.1 ? -0.26 : -0.08) + look.y * 0.58);
      return camera.position.distanceTo(target) - 0.22;
    }
    const a = (steady ? 0 : -0.76 + 1.46 * t) + look.x;
    const d = (6.1 - 2.46 * bind) * (camera.aspect < 0.8 ? 1.23 : 1);
    const y = 1.44 + (1 - bind) * 1.04;
    camera.position.set(
      Math.sin(a) * d,
      y + 1.8 + (steady ? 0 : 0.45 * Math.cos(t * 7)) + look.y * d,
      Math.cos(a) * d,
    );
    target.set(0, y, 0);
    camera.lookAt(target);
    camera.rotateY(camera.aspect > 1.1 ? 0.21 : 0);
    camera.rotateX(
      (camera.aspect <= 1.1 ? -0.25 : -0.076) * (0.64 + 0.36 * bind),
    );
    if (!steady) camera.rotateZ(0.07 * Math.sin(6 * t));
    // Keep both the approaching ligand and its binding pocket sharp.
    return camera.position.distanceTo(target) - 0.58 * (1 - bind);
  }
  return { scene, tick };
}
