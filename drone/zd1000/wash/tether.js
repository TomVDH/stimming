// The tether: water hose and power line from a pump far below to the drone.
// A hanging curve that sways a little with the drone's moves. It never pulls the drone.
import { Group, Mesh, BufferGeometry, BufferAttribute } from 'three';

const N = 64, SIDES = 10, R = 0.016;
// The hose hangs this far below the drone, into the haze.
const DROP = 28;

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
    pts.push(p);
  }
  return pts;
}

/**
 * @param {import('three').Scene} scene
 * @param {import('three').Material} material the hose's skin; uv has u round it, v along it in metres
 */
export function createTether(scene, material) {
  const group = new Group();
  const pos = new BufferAttribute(new Float32Array(N * SIDES * 3), 3);
  const idx = [];
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < SIDES; j++) {
    const a = i * SIDES + j, b = i * SIDES + (j + 1) % SIDES, c = a + SIDES, d = b + SIDES;
    idx.push(a, c, b, b, c, d);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', pos);
  // u runs round the hose, v along it in metres.
  const uvs = new Float32Array(N * SIDES * 2);
  for (let i = 0; i < N; i++) for (let j = 0; j < SIDES; j++) {
    uvs[(i * SIDES + j) * 2] = j / SIDES;
    uvs[(i * SIDES + j) * 2 + 1] = i / (N - 1) * DROP;
  }
  geo.setAttribute('uv', new BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  const hose = new Mesh(geo, material);
  hose.castShadow = true;
  hose.frustumCulled = false;
  group.add(hose);
  scene.add(group);

  // The sway lags the drone's sideways speed.
  let sway = 0, t = 0;
  return {
    /** @param {{ x: number, y: number, z: number, vx: number }} d the hose's end at the drone's belly fitting */
    update(dt, d) {
      // A loose hose: deep sag, and a slow, wide swing behind the craft.
      sway += (-0.6 * d.vx - sway) * (1 - Math.exp(-1.2 * dt));
      t += dt;
      const b = [d.x, d.y, d.z];
      // The hose trails its swing: the low end lags the drone's moves.
      const pts = hoseCurve([d.x - 3 * sway, d.y - DROP, d.z + 1.6], b, 0, sway, N);
      // The wind moves the line: slow waves run down it, zero at the drone.
      for (let i = 0; i < N; i++) {
        const s = i / (N - 1), e = Math.sin(Math.PI * s) * (0.35 + 0.65 * (1 - s));
        pts[i][0] += e * (0.32 * Math.sin(5.1 * s - 1.3 * t) + 0.12 * Math.sin(13 * s - 2.9 * t + 1));
        pts[i][2] += e * (0.22 * Math.sin(4.3 * s - 1.1 * t + 2) + 0.08 * Math.sin(11 * s - 2.3 * t));
      }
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
