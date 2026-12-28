import * as T from "three";
import { disposeTree } from "./objects";

// Schematic transverse section. Paired corpora with a central artery in
// each, and a single, smaller ventral body surrounding the urethral lumen.
// Instanced lacunae keep this view inexpensive even on a phone.
export function createSection() {
  const scene = new T.Scene(),
    root = new T.Group(),
    camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.01, 15);
  camera.position.z = 6;
  const key = new T.DirectionalLight(0xffe2cf, 2.6),
    rim = new T.DirectionalLight(0x5ce5ff, 3.3);
  key.position.set(-2, 4, 5);
  rim.position.set(4, 3, -2);
  scene.add(root, key, rim, new T.HemisphereLight(0xffe9dd, 0x2465a5, 1.4));
  const disc = new T.CylinderGeometry(1, 1, 1, 80).rotateX(Math.PI / 2);
  const ring = new T.TorusGeometry(1, 0.052, 12, 72);
  const mat = (color: number) =>
    new T.MeshPhongMaterial({ color, specular: 0x493444, shininess: 24 });
  function layer(
    x: number,
    y: number,
    z: number,
    r: number,
    depth: number,
    color: number,
    aspect = 1,
    edge = false,
  ) {
    const mesh = new T.Mesh(edge ? ring : disc, mat(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(r, r * aspect, depth);
    root.add(mesh);
    return mesh;
  }
  layer(0, 0, -0.36, 1.56, 0.7, 0x265276, 0.865);
  layer(0, 0, 0, 1.49, 0.059, 0x823c5c, 0.87);
  layer(0, 0, 0.02, 1.51, 0.83, 0x62aabd, 0.865, true);
  const cells = new T.InstancedMesh(
    new T.SphereGeometry(1, 12, 8),
    mat(0xffffff),
    420,
  );
  const tracker = new T.Object3D(),
    shade = new T.Color();
  let count = 0;
  for (const side of [-1, 1, 0]) {
    const x = side * 0.67,
      y = side ? 0.23 : -0.74,
      r = side ? 0.628 : 0.38;
    layer(x, y, 0.05, r, 0.06, 0x461838);
    layer(x, y, 0.1, r, r, side ? 0xffad87 : 0xffabac, 1, true);
    const n = side ? 172 : 64;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996,
        d = r * Math.sqrt(0.088 + (0.8 * (i + 0.5)) / n);
      tracker.position.set(
        x + d * Math.cos(a),
        y + d * Math.sin(a),
        0.091 + 0.02 * Math.sin(25 * i),
      );
      const q = r / Math.sqrt(n);
      tracker.scale.set(
        q * (1.22 + 0.39 * Math.sin(9 * i)),
        q * (0.8 + 0.18 * Math.cos(26 * i)),
        q * 1.02,
      );
      tracker.rotation.z = a + 0.32 * Math.sin(5 * i);
      tracker.updateMatrix();
      cells.setMatrixAt(count, tracker.matrix);
      cells.setColorAt(
        count++,
        shade
          .setHex(side ? 0xf34254 : 0xb8759e)
          .multiplyScalar(0.5 + 0.43 * Math.cos(i * 7)),
      );
    }
    layer(x, y, 0.105, r * 0.273, 0.09, side ? 0xff9074 : 0xffc0b3);
    layer(
      x,
      y,
      0.157,
      r * 0.17,
      0.026,
      side ? 0x840e2a : 0x421c41,
      side ? 1 : 0.55,
    );
  }
  cells.count = count;
  root.add(cells);
  // Illustrate blood filling the spaces, without an exposure estimate.
  const flow = new T.InstancedMesh(
    new T.SphereGeometry(1, 9, 6),
    new T.MeshBasicMaterial({ color: 0xffc17b }),
    72,
  );
  root.add(flow);
  return {
    render(
      renderer: T.WebGLRenderer,
      aspect: number,
      progress: number,
      look: T.Vector2,
      reduced: boolean,
    ) {
      const wide = aspect > 1.05;
      const view = wide
        ? Math.max(4.6, 6.75 / aspect)
        : Math.max(6.6, 3.99 / aspect);
      camera.left = (-view * aspect) / 2;
      camera.right = -camera.left;
      camera.top = view / 2;
      camera.bottom = -view / 2;
      camera.updateProjectionMatrix();
      const time = reduced ? 0.4 : progress;
      root.position.set(
        wide ? 0.126 * view * aspect : 0,
        wide ? 0.06 * view : 0.156 * view,
        0,
      );
      root.rotation.set(
        -0.28 + look.y,
        -0.31 + time * 0.5 + look.x,
        -0.12 + 0.08 * time,
      );
      for (let i = 0; i < flow.count; i++) {
        const t = (i * 0.618 + time * 2.8) % 1,
          a = i * 2.4;
        const d = 0.035 + t * 0.54;
        tracker.position.set(
          (i % 2 ? 0.67 : -0.67) + d * Math.cos(a),
          0.23 + d * Math.sin(a),
          0.185,
        );
        tracker.scale.setScalar(0.024 * Math.sin(t * Math.PI));
        tracker.updateMatrix();
        flow.setMatrixAt(i, tracker.matrix);
      }
      flow.instanceMatrix.needsUpdate = true;
      renderer.render(scene, camera);
    },
    dispose: () => disposeTree(scene),
  };
}
