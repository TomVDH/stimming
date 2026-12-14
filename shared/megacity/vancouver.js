// @ts-check
// Megacity: Vancouver residential towers, finished and lived in.
// A slim point tower stands on a podium of townhouses.
// White slab edges, glass balcony rails, green-blue glass.
// The near model is real boxes; the far model is a few lean boxes.
// Both share one layout, so a tower keeps its rooms at any range.
import { Group, Mesh, BufferGeometry, BufferAttribute, PlaneGeometry, MeshStandardMaterial, Vector3, Color } from 'three';
import { rng } from './models.js';

/** One residential floor, slab to slab, in metres. */
export const FLOOR_H = 3.0;
/** One podium floor: townhouses. */
export const PODIUM_H = 3.4;

/**
 * The tower kinds. Floors above the podium; plate in metres.
 * `upper`: floors on a setback stack. `pair`: two stacks on one podium. `wrap`: balconies round the corners.
 */
export const VAN_TOWERS = Object.freeze({
  point: { label: 'Point', floors: 32, w: 25, d: 25, podium: 3 },
  slim: { label: 'Slim', floors: 38, w: 21, d: 23, podium: 2 },
  corner: { label: 'Corner', floors: 28, w: 27, d: 22, podium: 2, wrap: true },
  pair: { label: 'Pair', floors: 24, w: 22, d: 22, podium: 3, pair: true },
  stepped: { label: 'Stepped', floors: 26, upper: 8, w: 25, d: 25, podium: 3, step: 0.78 },
});

/** The colours: glass, slab edge, rail glass, metal, podium stone, roof plant, planting. */
export const VAN_PAINT = Object.freeze({
  glass: 0x1b3a3d, slab: 0xe2e0da, rail: 0xa8d0c8, metal: 0x7d868a, stone: 0x6b645c, roof: 0x2a2f33, plant: 0x2e3b2a,
});

/**
 * @typedef {{ at: number, w: number, door: boolean }} Col
 * @typedef {{ normal: Vector3, tangent: Vector3, origin: Vector3, rotY: number, width: number, floors: number, floorH: number,
 *   col0: number, cols: Col[], pitch: number, glassW: number, sill: number, podium: boolean, runs: number[][], mesh?: Mesh }} Face
 * @typedef {{ face: number, floor: number, col: number, n: number, at: Vector3, normal: Vector3, width: number }} Balcony
 */

// A face's frame from its turn: x along the face, z out of it.
const frame = rotY => ({ tangent: new Vector3(Math.cos(rotY), 0, -Math.sin(rotY)), normal: new Vector3(Math.sin(rotY), 0, Math.cos(rotY)) });

// The four faces of a box plan, anticlockwise from the front (+z).
function ring(cx, cz, w, d, y0) {
  return [
    { rotY: 0, origin: new Vector3(cx - w / 2, y0, cz + d / 2), width: w },
    { rotY: Math.PI / 2, origin: new Vector3(cx + w / 2, y0, cz + d / 2), width: d },
    { rotY: Math.PI, origin: new Vector3(cx + w / 2, y0, cz - d / 2), width: w },
    { rotY: -Math.PI / 2, origin: new Vector3(cx - w / 2, y0, cz - d / 2), width: d },
  ];
}

/**
 * The layout every model of a kind shares: stacks, podium and faces.
 * @param {string} kind A key of `VAN_TOWERS`.
 * @param {number} seed
 */
export function vanLayout(kind, seed) {
  const s = VAN_TOWERS[kind] ?? VAN_TOWERS.point, r = rng(seed * 7 + 3);
  const podiumH = s.podium * PODIUM_H;
  // Stacks: x, z, plate, first floor, floors.
  const stacks = s.pair
    ? [-1, 1].map(k => ({ cx: k * (s.w / 2 + 8), cz: 0, w: s.w, d: s.d, f0: 0, floors: s.floors + (k > 0 ? 3 : 0) }))
    : [{ cx: 0, cz: 0, w: s.w, d: s.d, f0: 0, floors: s.floors }];
  if (s.upper) stacks.push({ cx: 0, cz: -s.d * (1 - s.step) / 2, w: s.w * s.step, d: s.d * s.step, f0: s.floors, floors: s.upper });
  const span = s.pair ? 2 * s.w + 16 : s.w;
  const podium = { cx: 0, cz: 3, w: span + 10, d: s.d + 12, h: podiumH };
  /** @type {Face[]} */
  const faces = [];
  let col0 = 0;
  const addFace = (f, floors, floorH, isPodium) => {
    const want = isPodium ? 5 : 3.2, n = Math.max(isPodium ? 3 : 4, Math.round(f.width / want)), pitch = f.width / n;
    const glassW = isPodium ? Math.min(2.8, pitch - 0.6) : pitch - 0.28;
    // Balcony runs: two columns at each corner, and one in the middle.
    const runs = [];
    if (!isPodium) {
      if (s.wrap || r() < 0.8) runs.push([0, 2]);
      if (s.wrap || r() < 0.8) runs.push([n - 2, n]);
      if (n >= 7 && r() < 0.6) { const m = Math.floor(n / 2) - 1; runs.push([m, m + 2]); }
    }
    const cols = Array.from({ length: n }, (_, i) => ({ at: (i + 0.5) * pitch, w: glassW, door: runs.some(([a, b]) => i >= a && i < b) }));
    faces.push({ ...f, ...frame(f.rotY), floors, floorH, col0, cols, pitch, glassW, sill: isPodium ? 0.4 : 0.1, podium: isPodium, runs });
    col0 += n;
  };
  for (const st of stacks) for (const f of ring(st.cx, st.cz, st.w, st.d, podiumH + st.f0 * FLOOR_H)) addFace(f, st.floors, FLOOR_H, false);
  for (const f of ring(podium.cx, podium.cz, podium.w, podium.d, 0)) addFace(f, s.podium, PODIUM_H, true);
  const floors = Math.max(...stacks.map(st => st.floors), s.podium);
  const height = podiumH + Math.max(...stacks.map(st => st.f0 + st.floors)) * FLOOR_H;
  return { spec: s, stacks, podium, podiumH, faces, cols: col0, floors, height, wrap: !!s.wrap };
}

// Collects boxes into one indexed geometry.
// Each box may carry its room: the column and floor of the slab line it belongs to.
function boxes() {
  const pos = [], nor = [], idx = [], room = [];
  let cur = [-1, -1];
  const quad = (a, b, c, d, n) => {
    const i = pos.length / 3;
    for (const p of [a, b, c, d]) pos.push(p[0], p[1], p[2]), nor.push(n[0], n[1], n[2]), room.push(cur[0], cur[1]);
    idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  return {
    /** An axis-aligned box from its two corners; `at` is its room. */
    box(x0, y0, z0, x1, y1, z1, at = [-1, -1]) {
      cur = at;
      if (x0 > x1) [x0, x1] = [x1, x0];
      if (y0 > y1) [y0, y1] = [y1, y0];
      if (z0 > z1) [z0, z1] = [z1, z0];
      quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]);
      quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
      quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
      quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
      quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
      quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
    },
    get count() { return idx.length / 36; },
    finish() {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
      g.setAttribute('aRoom', new BufferAttribute(new Float32Array(room), 2));
      g.setIndex(idx);
      g.computeBoundingSphere();
      return g;
    },
  };
}

// A box in a face's frame: u along it, y up, o out of it.
function faceBox(b, f, u0, u1, y0, y1, o0, o1, at) {
  const p = (u, o) => f.origin.clone().addScaledVector(f.tangent, u).addScaledVector(f.normal, o);
  const a = p(u0, o0), c = p(u1, o1);
  b.box(a.x, y0, a.z, c.x, y1, c.z, at);
}
// The slab line split by column, so each piece knows the rooms by it.
function slabRun(b, f, fl, u0, u1, y, o0, o1) {
  for (let c = 0; c < f.cols.length; c++) {
    const a = Math.max(u0, c === 0 ? -9 : c * f.pitch), z = Math.min(u1, c === f.cols.length - 1 ? f.width + 9 : (c + 1) * f.pitch);
    if (z > a) faceBox(b, f, a, z, y - 0.12, y + 0.13, o0, o1, [f.col0 + c, fl]);
  }
}

/**
 * A Vancouver tower at full detail. Its base sits at y 0; its stacks centre on x 0.
 * Each face's glass is its own mesh (`face.mesh`), ready for `roomPatch`.
 * @param {(o: any) => any} keep Marks a geometry or material for disposal.
 * @param {string} kind A key of `VAN_TOWERS`.
 * @param {number} seed
 */
export function makeVanTower(keep, kind, seed) {
  const L = vanLayout(kind, seed), r = rng(seed * 13 + 1), group = new Group();
  const mat = (color, o = {}) => keep(new MeshStandardMaterial({ color: new Color(color), ...o }));
  const M = {
    slab: mat(VAN_PAINT.slab, { roughness: 0.7 }),
    rail: mat(VAN_PAINT.rail, { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false }),
    metal: mat(VAN_PAINT.metal, { roughness: 0.4, metalness: 0.7 }),
    stone: mat(VAN_PAINT.stone, { roughness: 0.85 }),
    roof: mat(VAN_PAINT.roof, { roughness: 0.8 }),
    plant: mat(VAN_PAINT.plant, { roughness: 0.95 }),
  };
  const slabs = boxes(), rails = boxes(), metal = boxes(), stone = boxes(), roof = boxes(), plant = boxes();
  /** @type {Balcony[]} */
  const balconies = [];
  L.faces.forEach((f, fi) => {
    // The glass: one plane, its frame at the face's lower left.
    const h = f.floors * f.floorH, geo = keep(new PlaneGeometry(f.width, h));
    geo.translate(f.width / 2, h / 2, 0);
    const glass = mat(f.podium ? VAN_PAINT.stone : VAN_PAINT.glass, f.podium ? { roughness: 0.85 } : { roughness: 0.18, metalness: 0.35 });
    const mesh = new Mesh(geo, glass);
    mesh.name = `face${fi}`;
    mesh.position.copy(f.origin).addScaledVector(f.normal, f.podium ? 0.02 : 0);
    mesh.rotation.y = f.rotY;
    mesh.userData.face = fi;
    group.add(mesh);
    f.mesh = mesh;
    if (f.podium) return;
    for (let fl = 0; fl <= f.floors; fl++) {
      const y = f.origin.y + fl * FLOOR_H;
      // The slab edge runs the whole face, round the corners.
      slabRun(slabs, f, fl, -0.4, f.width + 0.4, y, 0, 0.4);
      if (fl === 0 || fl === f.floors) continue;
      for (const [a, b] of f.runs) {
        // A corner run wraps past the corner when the kind asks.
        const u0 = a === 0 && L.wrap ? -1.8 : a * f.pitch + 0.1, u1 = b === f.cols.length && L.wrap ? f.width + 1.8 : b * f.pitch - 0.1;
        slabRun(slabs, f, fl, u0, u1, y, 0.4, 1.8);
        faceBox(rails, f, u0, u1, y + 0.13, y + 1.07, 1.76, 1.8);
        faceBox(metal, f, u0, u1, y + 1.05, y + 1.1, 1.74, 1.82);
        for (const u of [u0, u1]) {
          faceBox(rails, f, u - 0.01, u + 0.01, y + 0.13, y + 1.07, 0.4, 1.8);
          faceBox(metal, f, u - 0.025, u + 0.025, y + 1.05, y + 1.1, 0.4, 1.8);
        }
        const mid = (u0 + u1) / 2;
        balconies.push({
          face: fi, floor: fl, col: a, n: b - a, width: u1 - u0, normal: f.normal.clone(),
          at: f.origin.clone().addScaledVector(f.tangent, mid).addScaledVector(f.normal, 1.1).setY(y + 0.13),
        });
      }
    }
  });
  // The roofs: a parapet slab, a plant room, a white frame on top.
  for (const st of L.stacks) {
    const top = L.podiumH + (st.f0 + st.floors) * FLOOR_H;
    roof.box(st.cx - st.w / 2, top, st.cz - st.d / 2, st.cx + st.w / 2, top + 0.9, st.cz + st.d / 2);
    const pw = st.w * (0.4 + 0.2 * r()), pd = st.d * (0.35 + 0.15 * r());
    roof.box(st.cx - pw / 2, top + 0.9, st.cz - pd / 2, st.cx + pw / 2, top + 4.4, st.cz + pd / 2);
    const fw = st.w * 0.46, fd = st.d * 0.46, fy = top + 5.6;
    for (const sx of [-1, 1]) slabs.box(st.cx + sx * fw - 0.15, fy - 0.3, st.cz - fd, st.cx + sx * fw + 0.15, fy, st.cz + fd);
    for (const sz of [-1, 1]) slabs.box(st.cx - fw, fy - 0.3, st.cz + sz * fd - 0.15, st.cx + fw, fy, st.cz + sz * fd + 0.15);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) metal.box(st.cx + sx * fw - 0.1, top + 0.9, st.cz + sz * fd - 0.1, st.cx + sx * fw + 0.1, fy - 0.3, st.cz + sz * fd + 0.1);
  }
  // The podium: its mass, a slab at each floor, a roof garden.
  const P = L.podium, px0 = P.cx - P.w / 2, px1 = P.cx + P.w / 2, pz0 = P.cz - P.d / 2, pz1 = P.cz + P.d / 2;
  stone.box(px0 + 0.05, 0, pz0 + 0.05, px1 - 0.05, P.h, pz1 - 0.05);
  for (let k = 1; k <= L.spec.podium; k++) slabs.box(px0 - 0.15, k * PODIUM_H - 0.15, pz0 - 0.15, px1 + 0.15, k * PODIUM_H + (k === L.spec.podium ? 0.6 : 0.1), pz1 + 0.15);
  for (let i = 0; i < 9; i++) {
    const x = px0 + 2 + r() * (P.w - 6), z = pz0 + 2 + r() * (P.d - 6), w = 1 + r() * 3, d = 0.8 + r();
    plant.box(x, P.h + 0.6, z, x + w, P.h + 1.1 + r() * 0.5, z + d);
  }
  for (const [b, m, name] of /** @type {[any, MeshStandardMaterial, string][]} */ ([[slabs, M.slab, 'slabs'], [metal, M.metal, 'metal'], [stone, M.stone, 'podium'], [roof, M.roof, 'roof'], [plant, M.plant, 'plant'], [rails, M.rail, 'rails']])) {
    const mesh = new Mesh(keep(b.finish()), m);
    mesh.name = name;
    // Rails draw after the glass behind them.
    if (name === 'rails') mesh.renderOrder = 2;
    group.add(mesh);
  }
  return { group, faces: L.faces, balconies, height: L.height, top: L.height + 5.6, podiumH: L.podiumH, cols: L.cols, floors: L.floors, materials: M, kind };
}

/**
 * A Vancouver tower for the far field: its masses only, a few hundred triangles.
 * `aCell` carries the room cell (column in the slot, floor) at each vertex; -1 on a roof.
 * `aGlass` is 1 on a residential face, 0.5 on the podium, 0 on a roof.
 * @param {(o: any) => any} keep
 * @param {string} kind
 * @param {number} seed
 */
export function vanTowerFar(keep, kind, seed) {
  const L = vanLayout(kind, seed), pos = [], nor = [], cell = [], kindA = [], idx = [];
  const quad = (pts, n, cells, k) => {
    const i = pos.length / 3;
    pts.forEach((p, j) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); cell.push(cells[j][0], cells[j][1]); kindA.push(k); });
    idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  for (const f of L.faces) {
    const h = f.floors * f.floorH, a = f.origin, b = f.origin.clone().addScaledVector(f.tangent, f.width);
    const up = new Vector3(0, h, 0), n = f.cols.length;
    quad([a, b, b.clone().add(up), a.clone().add(up)], f.normal, [[f.col0, 0], [f.col0 + n, 0], [f.col0 + n, f.floors], [f.col0, f.floors]], f.podium ? 0.5 : 1);
  }
  const UP = new Vector3(0, 1, 0), none = [[-1, -1], [-1, -1], [-1, -1], [-1, -1]];
  const lid = (x0, z0, x1, z1, y) => quad([new Vector3(x0, y, z1), new Vector3(x1, y, z1), new Vector3(x1, y, z0), new Vector3(x0, y, z0)], UP, none, 0);
  for (const st of L.stacks) {
    const top = L.podiumH + (st.f0 + st.floors) * FLOOR_H;
    lid(st.cx - st.w / 2, st.cz - st.d / 2, st.cx + st.w / 2, st.cz + st.d / 2, top);
  }
  const P = L.podium;
  lid(P.cx - P.w / 2, P.cz - P.d / 2, P.cx + P.w / 2, P.cz + P.d / 2, P.h);
  const geometry = keep(new BufferGeometry());
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  geometry.setAttribute('aCell', new BufferAttribute(new Float32Array(cell), 2));
  geometry.setAttribute('aGlass', new BufferAttribute(new Float32Array(kindA), 1));
  geometry.setIndex(idx);
  geometry.computeBoundingSphere();
  return { geometry, faces: L.faces, cols: L.cols, floors: L.floors, height: L.height, podium: P };
}
