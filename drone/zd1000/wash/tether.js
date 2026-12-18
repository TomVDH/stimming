// The tether: water hose and power line from a reel cart on the pavement to the drone.
// A sagging curve that sways a little with the drone's moves. It never pulls the drone.
import {
  Group, Mesh, BoxGeometry, CylinderGeometry, MeshStandardMaterial, BufferGeometry, BufferAttribute
} from 'three';

const N = 64, SIDES = 8, R = 0.028;
// The cart stands on the pavement, 5 m out from the wall's middle.
const CART = [15, 0, 5];
// The hose leaves the reel's top.
const REEL = [15, 1.05, 5];

/**
 * Points along the hose: a parabola sag under the chord, swayed sideways at the middle.
 * @param {number[]} a start
 * @param {number[]} b end
 * @param {number} sag metres down at the middle
 * @param {number} sway metres along x at the middle
 * @param {number} n points
 * @returns {[number, number, number][]}
 */
export function hoseCurve(a, b, sag, sway, n) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const s = i / (n - 1), k = 4 * s * (1 - s);
    const p = [a[0] + (b[0] - a[0]) * s + sway * k, a[1] + (b[1] - a[1]) * s - sag * k, a[2] + (b[2] - a[2]) * s];
    // The hose lies on the pavement rather than through it.
    if (i > 0 && i < n - 1) p[1] = Math.max(0.03, p[1]);
    pts.push(p);
  }
  return pts;
}

/** @param {import('three').Scene} scene */
export function createTether(scene) {
  const group = new Group();
  const body = new MeshStandardMaterial({ color: 0x3b4450, roughness: 0.6, metalness: 0.3 });
  const cart = new Mesh(new BoxGeometry(1.1, 0.7, 0.7), body);
  cart.position.set(CART[0], 0.45, CART[2]);
  const reel = new Mesh(new CylinderGeometry(0.32, 0.32, 0.6, 24), new MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.5, metalness: 0.4 }));
  reel.rotation.z = Math.PI / 2;
  reel.position.set(REEL[0], 1.05 - 0.32 + 0.1, REEL[2]);
  const wheels = new Mesh(new CylinderGeometry(0.12, 0.12, 0.9, 12), body);
  wheels.rotation.z = Math.PI / 2;
  wheels.position.set(CART[0], 0.12, CART[2]);
  for (const m of [cart, reel, wheels]) { m.castShadow = m.receiveShadow = true; group.add(m); }

  // The hose: rings of SIDES vertices, rewritten in place each frame.
  const pos = new BufferAttribute(new Float32Array(N * SIDES * 3), 3);
  const idx = [];
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < SIDES; j++) {
    const a = i * SIDES + j, b = i * SIDES + (j + 1) % SIDES, c = a + SIDES, d = b + SIDES;
    idx.push(a, c, b, b, c, d);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', pos);
  geo.setIndex(idx);
  // Safety-yellow rubber hose.
  const hose = new Mesh(geo, new MeshStandardMaterial({ color: 0xf2c200, roughness: 0.5, metalness: 0 }));
  hose.castShadow = true;
  hose.frustumCulled = false;
  group.add(hose);
  scene.add(group);

  // The sway lags the drone's sideways speed.
  let sway = 0;
  return {
    /** @param {{ x: number, y: number, z: number, vx: number }} d the hose's end at the drone's belly fitting */
    update(dt, d) {
      // A loose hose: deep sag, and a slow, wide swing behind the craft.
      sway += (-0.6 * d.vx - sway) * (1 - Math.exp(-1.2 * dt));
      const b = [d.x, d.y, d.z];
      const chord = Math.hypot(b[0] - REEL[0], b[1] - REEL[1], b[2] - REEL[2]);
      const pts = hoseCurve(REEL, b, 0.9 + 0.22 * chord, sway, N);
      for (let i = 0; i < N; i++) {
        const p = pts[i], q = pts[Math.min(N - 1, i + 1)], o = pts[Math.max(0, i - 1)];
        // A ring square to the hose: two axes from the tangent.
        let tx = q[0] - o[0], ty = q[1] - o[1], tz = q[2] - o[2];
        const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
        // First axis: tangent × up, or × x when the hose is near vertical.
        let ux = -tz, uy = 0, uz = tx;
        if (Math.hypot(ux, uz) < 1e-3) { ux = 0; uy = tz; uz = -ty; }
        const ul = Math.hypot(ux, uy, uz); ux /= ul; uy /= ul; uz /= ul;
        const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux;
        for (let j = 0; j < SIDES; j++) {
          const a = j / SIDES * Math.PI * 2, c = Math.cos(a) * R, s = Math.sin(a) * R;
          pos.setXYZ(i * SIDES + j, p[0] + ux * c + vx * s, p[1] + uy * c + vy * s, p[2] + uz * c + vz * s);
        }
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    }
  };
}
