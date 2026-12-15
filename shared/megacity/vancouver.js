// @ts-check
// Megacity: Vancouver residential towers, finished and lived in.
// A slim point tower stands on a podium of townhouses.
// White slab edges, glass balcony rails, green-blue glass.
// The near model is real boxes; the far model is a few lean boxes.
// Both share one layout, so a tower keeps its rooms at any range.
import { Group, Mesh, BufferGeometry, BufferAttribute, PlaneGeometry, IcosahedronGeometry, MeshStandardMaterial, MeshBasicMaterial, ShaderMaterial, Points, AdditiveBlending, DoubleSide, Vector3, Color } from 'three';
import { rng } from './models.js';
import { GLOW } from '../glow.js';
import { vanUnits } from './vanunits.js';
import { FOLK, FOLK_GLSL } from './near/folk.js';

/** One residential floor, slab to slab, in metres. */
export const FLOOR_H = 3.0;
/** One podium floor: townhouses. */
export const PODIUM_H = 3.4;

/**
 * The tower kinds. Floors above the podium; plate in metres.
 * `upper`: floors on a setback stack. `pair`: two stacks on one podium. `wrap`: balconies round the corners.
 */
// `notch`: depth of the corner notches that hold recessed balconies.
// `notches`: which corners have one, front left, front right, back right, back left.
export const VAN_TOWERS = Object.freeze({
  point: { label: 'Point', floors: 32, w: 25, d: 25, podium: 3, wrap: true, notch: 3.2, notches: [1, 0, 1, 0] },
  slim: { label: 'Slim', floors: 38, w: 21, d: 23, podium: 2, wrap: true, notch: 3.0, notches: [1, 0, 0, 0] },
  corner: { label: 'Corner', floors: 28, w: 27, d: 22, podium: 2, wrap: true },
  pair: { label: 'Pair', floors: 24, w: 22, d: 22, podium: 3, wrap: true, pair: true, notch: 3.0, notches: [1, 0, 0, 1] },
  stepped: { label: 'Stepped', floors: 26, upper: 8, w: 25, d: 25, podium: 3, wrap: true, step: 0.78, notch: 3.2, notches: [0, 1, 1, 0] },
});

/** Glass tint per tower style: low-e green, blue, clear, bronze, grey-green. */
export const VAN_GLASS = Object.freeze({ point: 0x1b3a3d, slim: 0x1a2c42, corner: 0x26302f, pair: 0x2f2a23, stepped: 0x22353a });
/** The colours: glass, slab edge, rail glass, metal, podium stone, roof plant, planting, spandrel, wall. */
export const VAN_PAINT = Object.freeze({
  glass: 0x1b3a3d, slab: 0xe2e0da, rail: 0xa8d0c8, metal: 0x7d868a, stone: 0x6b645c, roof: 0x2a2f33, plant: 0x2e3b2a,
  spandrel: 0x34474a, wall: 0xc4c0b7, mullion: 0x30373a, screen: 0xdfe6e4,
});

/**
 * @typedef {{ at: number, w: number, door: boolean, kind: 'glass' | 'win' | 'wall' }} Col
 * @typedef {{ normal: Vector3, tangent: Vector3, origin: Vector3, rotY: number, width: number, floors: number, floorH: number,
 *   col0: number, cols: Col[], pitch: number, glassW: number, sill: number, podium: boolean, runs: number[][], mesh?: Mesh }} Face
 * @typedef {{ face: number, floor: number, col: number, n: number, at: Vector3, normal: Vector3, width: number }} Balcony
 */

// A face's frame from its turn: x along the face, z out of it.
const frame = rotY => ({ tangent: new Vector3(Math.cos(rotY), 0, -Math.sin(rotY)), normal: new Vector3(Math.sin(rotY), 0, Math.cos(rotY)) });

// The faces of a plan outline, anticlockwise from above: one face per edge.
function outline(pts, y0) {
  return pts.map((a, i) => {
    const b = pts[(i + 1) % pts.length], tx = b[0] - a[0], tz = b[1] - a[1], width = Math.hypot(tx, tz);
    return { rotY: Math.atan2(-tz / width, tx / width), origin: new Vector3(a[0], y0, a[1]), width };
  });
}
// A box plan, its corners cut by square notches where `cut` says so.
// Corners in order: front left, front right, back right, back left.
function plan(cx, cz, w, d, n = 0, cut = [0, 0, 0, 0]) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const pts = [];
  const corner = (k, x, z, sx, sz, first) => {
    // A notched corner turns twice inward; a plain one is one point.
    if (!cut[k] || !n) { pts.push([x, z]); return; }
    const a = first === 'x' ? [x, z + sz * n] : [x + sx * n, z], c = first === 'x' ? [x + sx * n, z] : [x, z + sz * n];
    pts.push(a, [x + sx * n, z + sz * n], c);
  };
  corner(0, x0, z1, 1, -1, 'x');
  corner(1, x1, z1, -1, -1, 'z');
  corner(2, x1, z0, -1, 1, 'x');
  corner(3, x0, z0, 1, 1, 'z');
  return pts;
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
  const addFace = (f, floors, floorH, isPodium, nook = false, back = false) => {
    const want = isPodium ? 5 : 3.2, n = nook ? 1 : Math.max(isPodium ? 3 : 2, Math.round(f.width / want)), pitch = f.width / n;
    const glassW = isPodium ? Math.min(2.8, pitch - 0.6) : pitch - 0.28;
    // Balcony runs: on plain corners, and one in the middle of a wide face.
    const runs = [];
    if (!isPodium && !nook) {
      if (f.plainA) runs.push([0, 2]);
      if (f.plainB && n >= 4) runs.push([n - 2, n]);
      // A face with no corner balcony always gets one in the middle.
      if (n >= 7 || (!runs.length && n >= 4)) { const m = Math.floor(n / 2) - 1; runs.push([m, m + 2]); }
    }
    // The bay rhythm: living rooms in full glass, bedrooms in punched windows,
    // the core behind a solid wall on the back face.
    const rhythm = nook ? 'glass' : back ? 'core' : ['bands', 'pairs', 'pairs', 'ends'][Math.floor(r() * 4)];
    const cols = Array.from({ length: n }, (_, i) => {
      const door = runs.some(([a, b]) => i >= a && i < b);
      let kind = 'win';
      if (rhythm === 'glass' || door) kind = 'glass';
      else if (rhythm === 'pairs') kind = Math.floor(i / 2) % 2 ? 'glass' : 'win';
      else if (rhythm === 'ends') kind = i === 0 || i === n - 1 ? 'wall' : 'glass';
      else if (rhythm === 'core') kind = Math.abs(i - (n - 1) / 2) < 1 ? 'wall' : 'win';
      return { at: (i + 0.5) * pitch, w: glassW, door, kind: isPodium ? 'glass' : kind };
    });
    faces.push({ ...f, ...frame(f.rotY), floors, floorH, col0, cols, pitch, glassW, sill: isPodium ? 0.4 : 0.1, podium: isPodium, runs, nook, pent: isPodium ? 0 : 2 });
    col0 += n;
  };
  /** Notches that hold recessed balconies: inner corner, the two ways out, the floors. */
  const nooks = [];
  for (const st of stacks) {
    const n = st.f0 ? 0 : s.notch ?? 0, cut = n ? s.notches : [0, 0, 0, 0];
    const pts = plan(st.cx, st.cz, st.w, st.d, n, cut), fs = outline(pts, podiumH + st.f0 * FLOOR_H);
    // A face is a nook face when it is as short as the notch.
    const isNook = f => n > 0 && Math.abs(f.width - n) < 0.01;
    fs.forEach((f, i) => {
      f.plainA = !isNook(fs[(i + fs.length - 1) % fs.length]) && !isNook(f);
      f.plainB = !isNook(fs[(i + 1) % fs.length]) && !isNook(f);
      addFace(f, st.floors, FLOOR_H, false, isNook(f), Math.abs(Math.abs(f.rotY) - Math.PI) < 0.01 && !isNook(f));
    });
    const sx = [1, -1, -1, 1], sz = [-1, -1, 1, 1], X = [st.cx - st.w / 2, st.cx + st.w / 2, st.cx + st.w / 2, st.cx - st.w / 2], Z = [st.cz + st.d / 2, st.cz + st.d / 2, st.cz - st.d / 2, st.cz - st.d / 2];
    cut.forEach((c, k) => { if (c && n) nooks.push({ x: X[k] + sx[k] * n, z: Z[k] + sz[k] * n, sx: -sx[k], sz: -sz[k], n, y0: podiumH + st.f0 * FLOOR_H, floors: st.floors }); });
  }
  for (const f of outline(plan(podium.cx, podium.cz, podium.w, podium.d), 0)) addFace(f, s.podium, PODIUM_H, true);
  const floors = Math.max(...stacks.map(st => st.floors), s.podium);
  const height = podiumH + Math.max(...stacks.map(st => st.f0 + st.floors)) * FLOOR_H;
  return { spec: s, stacks, podium, podiumH, faces, nooks, cols: col0, floors, height, wrap: !!s.wrap };
}

/** A room's use, as the room shader reads it: 0 is a shop, 6 a lobby, 7 an office. */
const USE = { LIV: 1, BED: 2, KIT: 3, DIN: 4, DEN: 5 };

/**
 * Floor plans: the rooms of real apartments, walls moved to the mullions.
 * A room seen through two faces is one box in both.
 * Returns, per column and floor of the tower: the room's left and right
 * edge and its depth in the face's metres, and the column that owns it.
 * @param {ReturnType<typeof vanLayout>} L
 * @param {number} seed
 * @param {number} [variants] Plans per stack; each floor takes one.
 */
export function vanPlans(L, seed, variants = 4) {
  const out = new Float32Array(L.cols * L.floors * 4).fill(-1);
  // Real apartments: one set of plans per variant.
  const units = Array.from({ length: variants }, (_, v) => vanUnits(L, seed + v * 101));
  // The plans as rooms, for a plan sheet: stack, penthouse or not, the boxes.
  /** @type {{ stack: number, pent: boolean, rects: number[][] }[]} */
  const layouts = [];
  // Assigns each window of a floor's faces to the room that holds its glass.
  // The owner is the room's first window that is no wall bay.
  const assign = (faces, rooms, group, f) => {
    const rows = [], owners = {};
    for (const face of faces) if (f < face.floors) face.cols.forEach((col, i) => {
      const g = face.col0 + i, k = (f * L.cols + g) * 4;
      const px = face.origin.x + face.tangent.x * col.at - face.normal.x * 0.05;
      const pz = face.origin.z + face.tangent.z * col.at - face.normal.z * 0.05;
      const j = rooms.findIndex(({ rect: q }) => px > q[0] && px < q[2] && pz > q[1] && pz < q[3]);
      if (j < 0) { out.set([col.at - face.pitch / 2, col.at + face.pitch / 2, 4, g], k); return; }
      const q = rooms[j].rect, o = group[j];
      let u0 = Infinity, u1 = -Infinity, v0 = 0;
      for (const [x, z] of [[q[0], q[1]], [q[2], q[1]], [q[0], q[3]], [q[2], q[3]]]) {
        const u = (x - face.origin.x) * face.tangent.x + (z - face.origin.z) * face.tangent.z;
        const v = (x - face.origin.x) * face.normal.x + (z - face.origin.z) * face.normal.z;
        u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v);
      }
      const wall = col.kind === 'wall';
      if (!(o in owners) || (owners[o].wall && !wall) || (owners[o].wall === wall && g < owners[o].g)) owners[o] = { g, wall };
      // The depth packs with the room's use, and 1 for a window over a spandrel.
      const code = 32 * (USE[rooms[j].name] ?? 5) + (col.kind === 'win' && f < face.floors - face.pent ? 256 : 0);
      rows.push([k, u0, u1, -v0, o, code, glassOn(faces, face, f, u0, -v0, -1), glassOn(faces, face, f, u1, -v0, 1)]);
    });
    // The owner packs with how far glass runs along each side wall, in quarter metres.
    for (const [k, u0, u1, d, j, code, gl, gr] of rows) out.set([u0, u1, d + code, owners[j].g + 1024 * Math.round(gl * 4) + 65536 * Math.round(gr * 4)], k);
  };
  // How deep the glass of a side face runs along a room's side wall at u.
  // sg: -1 for the left side, 1 for the right.
  const glassOn = (faces, face, f, u, depth, sg) => {
    const px = face.origin.x + face.tangent.x * u, pz = face.origin.z + face.tangent.z * u;
    let run = 0;
    for (const o of faces) {
      if (o === face || f >= o.floors) continue;
      if ((o.normal.x * face.tangent.x + o.normal.z * face.tangent.z) * sg < 0.99) continue;
      if (Math.abs((o.origin.x - px) * face.tangent.x + (o.origin.z - pz) * face.tangent.z) > 0.02) continue;
      const va = (o.origin.x - face.origin.x) * face.normal.x + (o.origin.z - face.origin.z) * face.normal.z;
      const vb = va + (o.tangent.x * face.normal.x + o.tangent.z * face.normal.z) * o.width;
      const near = Math.max(va, vb), far = Math.min(va, vb);
      // Glass counts when it starts at the front of the room.
      if (near > -0.05 && far < 0) run = Math.max(run, Math.min(depth, -far));
    }
    return Math.min(run, 15.75);
  };
  L.stacks.forEach((st, si) => {
    const y0 = L.podiumH + st.f0 * FLOOR_H;
    const X0 = st.cx - st.w / 2, X1 = st.cx + st.w / 2, Z0 = st.cz - st.d / 2, Z1 = st.cz + st.d / 2;
    const on = (f, x, z) => Math.abs(f.origin.y - y0) < 0.01 && !f.podium && f.origin.x > X0 - 0.01 && f.origin.x < X1 + 0.01 && f.origin.z > Z0 - 0.01 && f.origin.z < Z1 + 0.01;
    const faces = L.faces.filter(f => on(f));
    // Window edges along one side: x for front and back, z for the sides.
    const edges = (axis, line) => {
      const f = faces.find(q => !q.nook && Math.abs((axis === 'x' ? q.origin.z : q.origin.x) - line) < 0.01 && Math.abs(axis === 'x' ? q.tangent.x : q.tangent.z) > 0.99);
      if (!f) return [];
      const e = [];
      for (let k = 0; k <= f.cols.length; k++) e.push(axis === 'x' ? f.origin.x + f.tangent.x * k * f.pitch : f.origin.z + f.tangent.z * k * f.pitch);
      return e.sort((a, b) => a - b);
    };
    const front = edges('x', Z1), back = edges('x', Z0), left = edges('z', X0), right = edges('z', X1);
    // A room wall that meets the glass moves to the nearest mullion.
    const snap = (v, list) => !list.length || v < list[0] - 0.01 || v > list[list.length - 1] + 0.01 ? v : list.reduce((p, q) => Math.abs(q - v) < Math.abs(p - v) ? q : p);
    for (let v = 0; v <= variants; v++) {
      const pent = v === variants, unit = units[pent ? 0 : v].find(u => u.stack === si && u.pent === pent);
      const rooms = [], group = [];
      for (const suite of unit.suites) for (const q of suite.rooms) {
        let [x0, z0, x1, z1] = q.rect;
        const at = (a, c) => Math.abs(a - c) < 0.01;
        if (at(z1, Z1)) { x0 = snap(x0, front); x1 = snap(x1, front); } else if (at(z0, Z0)) { x0 = snap(x0, back); x1 = snap(x1, back); }
        if (at(x0, X0)) { z0 = snap(z0, left); z1 = snap(z1, left); } else if (at(x1, X1)) { z0 = snap(z0, right); z1 = snap(z1, right); }
        // The tail of a room that wraps a notch shares that room's light.
        const main = q.cont ? rooms.findIndex((o, i) => o.suite === suite && o.name === q.name && !o.cont && i >= 0) : -1;
        group.push(main < 0 ? rooms.length : main);
        rooms.push({ suite, name: q.name, cont: q.cont, rect: [x0, z0, x1, z1] });
      }
      layouts.push({ stack: si, pent, rects: rooms.map(q => q.rect.slice()) });
      // Floors take this plan by a hash of their number.
      for (let f = 0; f < st.floors; f++) {
        const top = f >= st.floors - 2 && !L.stacks.some(o => o !== st && o.f0 >= st.f0 + st.floors);
        if (top !== pent || !pent && Math.floor(rng(seed * 977 + si * 131 + f * 17)() * variants) !== v) continue;
        assign(faces, rooms, group, f);
      }
    }
  });
  // The podium: a lobby at the front, shops and offices round it, offices above.
  for (const face of L.faces) if (face.podium) for (let f = 0; f < face.floors; f++) {
    const n = face.cols.length, r = rng(seed * 61 + face.col0 * 7 + f), front = face.normal.z > 0.5;
    const isLobby = i => front && f === 0 && Math.abs(face.origin.x + face.tangent.x * face.cols[i].at - L.podium.cx) < Math.max(7.5, face.pitch * 1.6);
    for (let i = 0; i < n;) {
      const lobby = isLobby(i);
      let j = i + 1;
      // A unit takes two to four windows; the lobby takes all of its own.
      for (const most = lobby ? n : i + 2 + Math.floor(r() * 2); j < Math.min(n, most) && isLobby(j) === lobby; j++);
      // One window left over joins the unit.
      if (!lobby && n - j === 1) j++;
      const use = lobby ? 6 : f === 0 && r() < 0.7 ? 0 : 7;
      for (let c = i; c < j; c++) out.set([i * face.pitch + 0.1, j * face.pitch - 0.1, (lobby ? 13 : 6) + 32 * use, face.col0 + i], (f * L.cols + face.col0 + c) * 4);
      i = j;
    }
  }
  return Object.assign(out, { layouts });
}

// Collects boxes into one indexed geometry.
// Each box may carry its room: the column and floor of the slab line it belongs to.
function boxes() {
  const pos = [], nor = [], idx = [], room = [];
  let cur = [-1, -1];
  const quad = (a, b, c, d, n) => {
    const i = pos.length / 3;
    // A slab piece maps each corner to a smooth column place along its face.
    for (const p of [a, b, c, d]) pos.push(p[0], p[1], p[2]), nor.push(n[0], n[1], n[2]), room.push(cur[2] ? cur[2](p[0], p[2]) : cur[0], cur[1]);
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
// Faces at right angles sit 4 mm apart, so corner overlaps never share a plane.
function slabRun(b, f, fl, u0, u1, y, o0, o1) {
  // The column place of a point, kept inside the face's columns.
  const along = (x, z) => f.col0 + Math.min(f.cols.length, Math.max(0, ((x - f.origin.x) * f.tangent.x + (z - f.origin.z) * f.tangent.z) / f.pitch));
  y += (Math.round(f.rotY / (Math.PI / 2)) & 1) * 0.004;
  for (let c = 0; c < f.cols.length; c++) {
    const a = Math.max(u0, c === 0 ? -9 : c * f.pitch), z = Math.min(u1, c === f.cols.length - 1 ? f.width + 9 : (c + 1) * f.pitch);
    if (z > a) faceBox(b, f, a, z, y - 0.12, y + 0.13, o0, o1, [f.col0 + c, fl, along]);
  }
}

// Prop colours: terracotta, leaf, dark leaf, wood, black metal, white, fabrics.
const DECOR = { pot: 0x8a4a32, pot2: 0xc9c4ba, leaf: 0x35502c, leaf2: 0x24391f, leaf3: 0x4a6a30, bark: 0x4a3a2a, teak: 0x8a6440, wood: 0x6b4a30, iron: 0x1c1e20, white: 0xd8d6d0, bin: 0x3b4a5a, cloth: [0xb84a3a, 0x3a5a8a, 0xd8c48a, 0x6a8a5a, 0xe0e0dc] };
// String-light colours: warm white most, now and then coloured.
const BULBS = [0xffc27a, 0xffc27a, 0xffd9a0, 0xff9a5a, 0x9ad0ff, 0xff7ab0];
// Party strings cycle through these.
const PARTY = [0xff4a3a, 0x4aff6a, 0x4a7aff, 0xffd84a, 0xff6ad0];
// The halo round each bulb: a soft disc, added to the light behind it.
const HALO_VS = /* glsl */`
attribute vec3 aColor;
attribute float aSize, aPhase;
uniform float uRoomT, uPx;
varying vec3 vC;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  // The halo sits in front of its own bulb, so the bulb never hides it.
  mv.z += aSize * 0.15;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(aSize * uPx / -mv.z, 2.0, 96.0);
  // A twinkling string breathes, each bulb at its own pace.
  float tw = aPhase < 0.0 ? 1.0 : 0.55 + 0.45 * sin(uRoomT * (1.2 + aPhase) + aPhase * 17.0);
  vC = aColor * tw;
}`;
// The halo is the shared glow orb (glow.js), drawn round on a point.
const HALO_FS = /* glsl */`
varying vec3 vC;
${GLOW}
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float a = gwOrb(gl_PointCoord, vec2(0.5), 1.0 / 0.6, 4.0) * (1.0 - smoothstep(0.8, 1.0, r));
  gl_FragColor = vec4(vC * a, 1.0);
}`;

// A figure's card turns about its feet to face the eye.
const FOLK_VS = /* glsl */`
attribute vec2 aOff;
attribute vec3 aCell;
varying vec2 vOff;
varying vec3 vFc;
varying float vPx;
void main() {
  vec3 w = (modelMatrix * vec4(position, 1.0)).xyz, to = cameraPosition - w;
  vec3 right = normalize(vec3(to.z, 0.0, -to.x));
  vOff = aOff;
  vFc = aCell;
  vPx = length(to) * 0.0007 + 0.002;
  gl_Position = projectionMatrix * viewMatrix * vec4(w + right * aOff.x + vec3(0.0, aOff.y, 0.0), 1.0);
}`;
// Dark against the lit room, with its light caught along the edge.
const FOLK_FS = /* glsl */`
varying vec2 vOff;
varying vec3 vFc;
varying float vPx;
${FOLK_GLSL}
void main() {
  vec2 f = rmFolk(floor(vFc.x + 0.5), vec2(vOff.x * vFc.y, vOff.y), vPx);
  if (f.x > 0.0 && f.y < 0.15) discard;
  vec3 cloth = mix(vec3(0.02, 0.022, 0.03), vec3(0.05, 0.035, 0.028), vFc.z);
  vec3 c = cloth + vec3(0.04, 0.026, 0.015) * smoothstep(-0.12, 0.0, f.x) + vec3(2.4, 1.5, 0.7) * f.y;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/**
 * Props on the balconies, chosen per balcony by seed.
 * Two meshes: props in one draw, string lights in one more.
 * @param {(o: any) => any} keep
 * @param {any[]} balconies From the tower: at (slab top, mid-depth), normal, width.
 * @param {number} seed
 */
export function balconyDecor(keep, balconies, seed) {
  const r = rng(seed * 13 + 5);
  const P = { pos: [], nor: [], col: [], idx: [] }, B = { pos: [], nor: [], col: [], idx: [] };
  const C = new Color();
  // One box in a balcony's frame: u along it, o out from the glass, y up.
  const box = (T, bal, u0, u1, o0, o1, y0, y1, hex, k = 1) => {
    const n = bal.normal, t = new Vector3(n.z, 0, -n.x), at = bal.at;
    const corner = (u, o, y) => at.clone().addScaledVector(t, u).addScaledVector(n, o).setY(at.y + y);
    const a = corner(u0, o0, y0), b = corner(u1, o1, y1);
    const lo = a.clone().min(b), hi = a.clone().max(b);
    C.set(hex).multiplyScalar(k);
    const quad = (q, nn) => {
      const i = T.pos.length / 3;
      for (const v of q) T.pos.push(v[0], v[1], v[2]), T.nor.push(nn[0], nn[1], nn[2]), T.col.push(C.r, C.g, C.b);
      T.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    };
    const [x0, y0_, z0] = [lo.x, lo.y, lo.z], [x1, y1_, z1] = [hi.x, hi.y, hi.z];
    quad([[x1, y0_, z1], [x1, y0_, z0], [x1, y1_, z0], [x1, y1_, z1]], [1, 0, 0]);
    quad([[x0, y0_, z0], [x0, y0_, z1], [x0, y1_, z1], [x0, y1_, z0]], [-1, 0, 0]);
    quad([[x0, y1_, z1], [x1, y1_, z1], [x1, y1_, z0], [x0, y1_, z0]], [0, 1, 0]);
    quad([[x0, y0_, z1], [x1, y0_, z1], [x1, y1_, z1], [x0, y1_, z1]], [0, 0, 1]);
    quad([[x1, y0_, z0], [x0, y0_, z0], [x0, y1_, z0], [x1, y1_, z0]], [0, 0, -1]);
  };
  // Foliage: a faceted ball, each face a slightly different green.
  const ICO = new IcosahedronGeometry(1, 1).toNonIndexed().attributes.position;
  const ball = (bal, u, o, y, rad, hex) => {
    const n = bal.normal, t = new Vector3(n.z, 0, -n.x), at = bal.at.clone().addScaledVector(t, u).addScaledVector(n, o).setY(bal.at.y + y);
    const sq = 0.75 + r() * 0.3, A = new Vector3(), B2 = new Vector3(), Cc = new Vector3(), nn = new Vector3();
    for (let i = 0; i < ICO.count; i += 3) {
      const v = k => new Vector3(ICO.getX(k) * rad, ICO.getY(k) * rad * sq, ICO.getZ(k) * rad).add(at);
      A.copy(v(i)); B2.copy(v(i + 1)); Cc.copy(v(i + 2));
      nn.subVectors(B2, A).cross(Cc.clone().sub(A)).normalize();
      C.set(hex).multiplyScalar(0.7 + r() * 0.6 + Math.max(0, nn.y) * 0.3);
      const j = P.pos.length / 3;
      for (const q of [A, B2, Cc]) P.pos.push(q.x, q.y, q.z), P.nor.push(nn.x, nn.y, nn.z), P.col.push(C.r, C.g, C.b);
      P.idx.push(j, j + 1, j + 2);
    }
  };
  // A round bar between two points (u, o, y), with five sides.
  const rod = (b, p, q, rad, hex, k = 1) => {
    const n = b.normal, t = new Vector3(n.z, 0, -n.x), at = v => b.at.clone().addScaledVector(t, v[0]).addScaledVector(n, v[1]).setY(b.at.y + v[2]);
    const A = at(p), Z = at(q), d = Z.clone().sub(A).normalize(), e = new Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(), g = d.clone().cross(e);
    C.set(hex).multiplyScalar(k);
    const i = P.pos.length / 3;
    for (let s = 0; s < 5; s++) {
      const a = s / 5 * Math.PI * 2, w = e.clone().multiplyScalar(Math.cos(a)).addScaledVector(g, Math.sin(a));
      for (const c of [A, Z]) P.pos.push(c.x + w.x * rad, c.y + w.y * rad, c.z + w.z * rad), P.nor.push(w.x, w.y, w.z), P.col.push(C.r, C.g, C.b);
      const a0 = i + s * 2, b0 = i + (s + 1) % 5 * 2;
      P.idx.push(a0, b0, b0 + 1, a0, b0 + 1, a0 + 1);
    }
  };
  // A ring that stands along the balcony: a wheel, or the rim of a chair.
  const ring = (b, u, o, y, R, rad, hex, n = 14) => {
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, z = (i + 1) / n * Math.PI * 2;
      rod(b, [u + Math.cos(a) * R, o, y + Math.sin(a) * R], [u + Math.cos(z) * R, o, y + Math.sin(z) * R], rad, hex);
    }
  };
  // One silhouette from the shared figures, on a card that turns to the eye.
  const F = { pos: [], off: [], cell: [], idx: [] };
  const folk = (b, name, u, o, y = 0) => {
    const n = b.normal, t = new Vector3(n.z, 0, -n.x), at = b.at.clone().addScaledVector(t, u).addScaledVector(n, o).setY(b.at.y + y);
    const i = F.pos.length / 3, side = r() < 0.5 ? 1 : -1, tone = r();
    for (const [x, v] of [[-1.15, -0.1], [1.15, -0.1], [1.15, 2.2], [-1.15, 2.2]]) F.pos.push(at.x, at.y, at.z), F.off.push(x, v), F.cell.push(FOLK[name], side, tone);
    F.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  const leaf = () => pick([DECOR.leaf, DECOR.leaf2, DECOR.leaf3]);
  // A chair: four legs, a seat, a back; o0 is its back edge.
  const chair = (b, u, o0, hex) => {
    for (const du of [-0.2, 0.2]) for (const dd of [0.02, 0.4]) box(P, b, u + du - 0.02, u + du + 0.02, o0 + dd - 0.02, o0 + dd + 0.02, 0, 0.44, hex);
    box(P, b, u - 0.23, u + 0.23, o0, o0 + 0.44, 0.42, 0.46, hex);
    box(P, b, u - 0.23, u + 0.23, o0 - 0.02, o0 + 0.02, 0.46, 0.9, hex);
    for (let y = 0.55; y < 0.88; y += 0.11) box(P, b, u - 0.23, u + 0.23, o0 - 0.025, o0 + 0.025, y, y + 0.05, hex, 1.1);
  };
  // A lantern on a table or the floor: its flame lights the bulbs mesh.
  const lantern = (b, u, o, y) => {
    box(P, b, u - 0.06, u + 0.06, o - 0.06, o + 0.06, y, y + 0.03, DECOR.iron);
    box(P, b, u - 0.06, u + 0.06, o - 0.06, o + 0.06, y + 0.2, y + 0.23, DECOR.iron);
    box(B, b, u - 0.035, u + 0.035, o - 0.035, o + 0.035, y + 0.04, y + 0.17, pick([0xffb060, 0xffc27a]), 2.2);
  };
  const pick = a => a[Math.floor(r() * a.length)];
  // A bulb: a small lit box, and a halo point that blooms.
  const G = { pos: [], col: [], size: [], phase: [] };
  const bulb = (b, u, o, y, hex, rad, phase = -1) => {
    box(B, b, u - rad * 0.6, u + rad * 0.6, o - rad * 0.6, o + rad * 0.6, y - rad * 0.6, y + rad * 0.6, hex, 3);
    const n = b.normal, t = new Vector3(n.z, 0, -n.x), at = b.at.clone().addScaledVector(t, u).addScaledVector(n, o).setY(b.at.y + y);
    C.set(hex).multiplyScalar(1.4);
    G.pos.push(at.x, at.y, at.z); G.col.push(C.r, C.g, C.b); G.size.push(rad * 14); G.phase.push(phase);
  };
  // A string between two points of a balcony, sagging, with bulbs every step.
  const swag = (b, a, z, sag, step, rad, colour, twinkle) => {
    const len = Math.hypot(z[0] - a[0], z[1] - a[1]), n = Math.max(2, Math.round(len / step));
    for (let i = 0; i <= n; i++) {
      const t = i / n, dip = sag * 4 * t * (1 - t);
      bulb(b, a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t, a[2] + (z[2] - a[2]) * t - dip, colour(i), rad, twinkle ? r() * 2 : -1);
    }
  };
  // String-light styles, all along the rail top: fairy, cool fairy, festoon, party, globe, double.
  const strand = (b, w) => {
    const u0 = -w / 2 + 0.1, u1 = w / 2 - 0.1, A = [u0, 0.68, 1.16], Z = [u1, 0.68, 1.16];
    const style = pick(['fairy', 'cool', 'festoon', 'festoon', 'party', 'globe', 'double']);
    const warm = pick(BULBS), one = () => warm;
    if (style === 'fairy') swag(b, A, Z, 0.05, 0.13, 0.012, one, true);
    else if (style === 'cool') swag(b, A, Z, 0.05, 0.13, 0.012, () => 0xbfe0ff, true);
    else if (style === 'festoon') swag(b, A, Z, 0.18, 0.36, 0.035, one, false);
    else if (style === 'party') swag(b, A, Z, 0.16, 0.32, 0.03, i => PARTY[i % PARTY.length], false);
    else if (style === 'globe') swag(b, A, Z, 0.1, 0.55, 0.055, () => 0xfff0d0, false);
    else {
      // Two strands: one taut on the rail, one in a looser swag below it.
      swag(b, A, Z, 0.03, 0.16, 0.012, one, true);
      swag(b, A, Z, 0.22, 0.16, 0.012, one, true);
    }
  };
  // Each prop sits at a place u along the balcony; o runs -0.7 (glass) to 0.7 (rail).
  const PROPS = {
    plant(b, u) {
      const h = 0.3 + r() * 0.5, pot = pick([DECOR.pot, DECOR.pot2]);
      box(P, b, u - 0.2, u + 0.2, 0.25, 0.6, 0, 0.4, pot);
      ball(b, u, 0.42, 0.4 + h, 0.3 + h * 0.3, leaf());
      ball(b, u + 0.15, 0.35, 0.55 + h * 1.4, 0.22, leaf());
    },
    tree(b, u) {
      // A potted tree: a trunk and a high crown.
      box(P, b, u - 0.25, u + 0.25, 0.2, 0.65, 0, 0.5, pick([DECOR.pot, DECOR.pot2]));
      box(P, b, u - 0.03, u + 0.03, 0.4, 0.46, 0.5, 1.4, DECOR.bark);
      ball(b, u, 0.43, 1.55, 0.42, leaf());
      ball(b, u - 0.2, 0.4, 1.35, 0.28, leaf());
      ball(b, u + 0.22, 0.45, 1.4, 0.26, leaf());
    },
    planters(b, u, w) {
      box(P, b, u - w / 2, u + w / 2, 0.4, 0.65, 0, 0.45, DECOR.wood);
      for (let x = u - w / 2 + 0.2; x < u + w / 2 - 0.1; x += 0.32) ball(b, x, 0.52, 0.55 + r() * 0.15, 0.17 + r() * 0.08, leaf());
    },
    chairs(b, u) {
      const hex = pick([DECOR.iron, DECOR.teak, DECOR.white]);
      chair(b, u - 0.5, -0.15, hex);
      chair(b, u + 0.5, -0.15, hex);
      // A bistro table between them, often with a lantern.
      box(P, b, u - 0.22, u + 0.22, 0.0, 0.44, 0.7, 0.73, hex);
      box(P, b, u - 0.03, u + 0.03, 0.19, 0.25, 0, 0.7, hex);
      if (r() < 0.6) lantern(b, u, 0.22, 0.73);
    },
    lounge(b, u) {
      // An outdoor sofa with cushions, a low table and a lantern.
      box(P, b, u - 0.8, u + 0.8, -0.65, -0.05, 0, 0.38, DECOR.teak);
      box(P, b, u - 0.78, u + 0.78, -0.62, -0.08, 0.38, 0.48, pick(DECOR.cloth), 0.8);
      box(P, b, u - 0.8, u + 0.8, -0.68, -0.55, 0.38, 0.8, DECOR.teak);
      box(P, b, u - 0.4, u + 0.4, 0.15, 0.55, 0, 0.32, DECOR.teak);
      lantern(b, u + 0.2, 0.35, 0.32);
      if (r() < 0.5) ball(b, u + 0.95, 0.4, 0.5, 0.3, leaf());
    },
    bike(b, u) {
      // A bicycle against the rail: wheels, frame, bars, saddle, cranks.
      const o = 0.5, hex = pick(DECOR.cloth), k = DECOR.iron, R = [u - 0.52, o, 0.34], W = [u + 0.52, o, 0.34], S = [u - 0.17, o, 0.82], H = [u + 0.36, o, 0.84], Q = [u - 0.05, o, 0.3];
      ring(b, R[0], o, 0.34, 0.32, 0.018, k); ring(b, W[0], o, 0.34, 0.32, 0.018, k);
      for (const [p, q] of [[R, S], [R, Q], [Q, S], [Q, [u + 0.39, o, 0.74]], [S, H], [H, W]]) rod(b, p, q, 0.016, hex);
      rod(b, H, [u + 0.34, o, 0.97], 0.013, k); rod(b, [u + 0.36, o - 0.24, 0.98], [u + 0.36, o + 0.2, 0.98], 0.014, k);
      rod(b, [u - 0.3, o, 0.9], [u - 0.06, o, 0.9], 0.035, k); rod(b, S, [u - 0.18, o, 0.9], 0.013, k);
      rod(b, [u - 0.05, o - 0.08, 0.16], [u - 0.05, o + 0.08, 0.44], 0.013, k);
    },
    egg(b, u) {
      // A hanging chair: a stand, a wicker shell, a cushion.
      const k = DECOR.iron, w = DECOR.teak;
      rod(b, [u + 0.5, -0.4, 0.03], [u - 0.3, -0.4, 0.03], 0.03, k); rod(b, [u + 0.5, -0.4, 0.03], [u + 0.5, -0.4, 1.7], 0.03, k);
      rod(b, [u + 0.5, -0.4, 1.7], [u, -0.2, 1.95], 0.03, k); rod(b, [u, -0.2, 1.95], [u, -0.2, 1.65], 0.01, k);
      for (let i = 0; i < 6; i++) { const c = Math.cos(i / 6 * Math.PI) * 0.44; rod(b, [u + c, -0.2, 1.0], [u, -0.2, 1.65], 0.012, w); rod(b, [u + c, -0.2, 1.0], [u + c * 0.4, -0.2, 0.48], 0.012, w); }
      ring(b, u, -0.2, 1.05, 0.45, 0.02, w);
      box(P, b, u - 0.32, u + 0.32, -0.38, 0.05, 0.5, 0.66, pick(DECOR.cloth));
    },
    parasol(b, u) {
      // A parasol, folded or open, over a small table with a bottle and two glasses.
      box(P, b, u - 0.22, u + 0.22, -0.12, 0.32, 0, 0.07, DECOR.iron);
      rod(b, [u, 0.1, 0.05], [u, 0.1, 2.15], 0.022, DECOR.teak);
      const hex = pick(DECOR.cloth);
      if (r() < 0.5) for (let i = 0; i < 4; i++) box(P, b, u - 0.95 + i * 0.23, u + 0.95 - i * 0.23, -0.55 + i * 0.16, 0.7 - i * 0.16, 1.86 + i * 0.08, 1.95 + i * 0.08, hex);
      else rod(b, [u, 0.1, 1.15], [u, 0.1, 2.05], 0.07, hex);
      box(P, b, u - 0.32, u + 0.32, -0.2, 0.42, 0.68, 0.72, DECOR.teak);
      rod(b, [u + 0.12, 0.2, 0.72], [u + 0.12, 0.2, 0.98], 0.035, 0x1d3a24);
      for (const d of [-0.2, -0.06]) rod(b, [u + d, 0.3, 0.72], [u + d, 0.3, 0.86], 0.022, 0xb8c4c8);
      chair(b, u + 0.72, -0.2, DECOR.teak);
    },
    hanging(b, u) {
      // Plants that hang from the slab above, and trail.
      for (const d of [-0.45, 0, 0.45]) {
        const y = 1.75 + r() * 0.45;
        rod(b, [u + d, 0.35, y], [u + d, 0.35, 2.74], 0.006, DECOR.iron);
        box(P, b, u + d - 0.11, u + d + 0.11, 0.24, 0.46, y - 0.18, y, pick([DECOR.pot, DECOR.pot2]));
        ball(b, u + d, 0.35, y + 0.05, 0.2, leaf());
        for (let k = 0; k < 3; k++) rod(b, [u + d + (k - 1) * 0.1, 0.42, y], [u + d + (k - 1) * 0.15, 0.47, y - 0.3 - r() * 0.35], 0.018, leaf());
      }
    },
    board(b, u) {
      // A surfboard, or a pair of skis, stood by the wall.
      if (r() < 0.5) for (let i = 0; i < 6; i++) { const w = 0.27 * Math.sin((i + 0.7) / 6.8 * Math.PI); box(P, b, u - w, u + w, -0.6, -0.55, i * 0.34, (i + 1) * 0.34, i === 2 ? 0xb84a3a : 0xd8d0bc); }
      else for (const d of [-0.08, 0.06]) box(P, b, u + d, u + d + 0.08, -0.6, -0.57, 0, 1.75, pick(DECOR.cloth));
    },
    laundry(b, u) { box(P, b, u - 0.6, u + 0.6, -0.3, 0.3, 1.05, 1.08, DECOR.white); for (let x = u - 0.55; x < u + 0.55; x += 0.22) box(P, b, x, x + 0.18, -0.02, 0.02, 0.55 + r() * 0.25, 1.05, pick(DECOR.cloth)); for (const s of [-0.58, 0.58]) box(P, b, u + s - 0.02, u + s + 0.02, -0.3, 0.3, 0, 1.05, DECOR.white, 0.8); },
    grill(b, u) { box(P, b, u - 0.3, u + 0.3, 0.1, 0.5, 0.2, 0.95, DECOR.iron); box(P, b, u - 0.3, u + 0.3, 0.1, 0.5, 0, 0.2, DECOR.iron, 0.5); },
    bins(b, u) { box(P, b, u - 0.3, u + 0.3, -0.6, -0.15, 0, 0.7, DECOR.bin); box(P, b, u + 0.35, u + 0.75, -0.6, -0.25, 0, 0.5, pick(DECOR.cloth), 0.5); },
    herbs(b, u) {
      // Boxes of herbs hung on the rail.
      box(P, b, u - 0.5, u + 0.5, 0.58, 0.72, 0.85, 1.0, DECOR.wood);
      for (let x = u - 0.4; x <= u + 0.4; x += 0.2) ball(b, x, 0.65, 1.05, 0.1, leaf());
    },
  };
  const KINDS = ['plant', 'plant', 'tree', 'planters', 'chairs', 'chairs', 'lounge', 'herbs', 'bike', 'bike', 'laundry', 'grill', 'bins', 'egg', 'parasol', 'hanging', 'hanging', 'board'];
  // Who stands out here: most look at the city; the sad and the glad too.
  const WHO = ['stand', 'phone', 'brood', 'brood', 'brood', 'brood', 'drink', 'drink', 'drink', 'smoke', 'smoke', 'smoke', 'smoke', 'old', 'embrace', 'kiss', 'fries', 'parent', 'baby', 'guitar', 'scroll', 'grief', 'dance', 'propose', 'read', 'argue'];
  const PETS = ['catSit', 'catWalk', 'catLoaf', 'catLoaf', 'dog'];
  const NOOK = ['plant', 'tree', 'chairs', 'lounge', 'grill', 'bins', 'bike'];
  for (let b of balconies) {
    // A wall lamp by the door, on about one in three.
    if (b.face >= 0 && r() < 0.34) {
      const u = b.width / 2 - 0.5, warm = pick([0xffb060, 0xffc27a, 0xffd9a0]);
      box(P, b, u - 0.06, u + 0.06, -0.69, -0.6, 1.8, 2.06, DECOR.iron);
      bulb(b, u, -0.56, 1.93, warm, 0.05);
    }
    // Figures pick from their own numbers, so the props keep their places.
    const v = rng(Math.round(b.at.x * 31 + b.at.y * 57 + b.at.z * 91) + seed * 1009), many = b.face < 0 ? 1.6 : b.width - 1.2;
    if (v() < 0.16) { const who = WHO[Math.floor(v() * WHO.length)]; folk(b, who, (v() - 0.5) * many, who === 'brood' ? 0.6 : 0.3); }
    if (v() < 0.06) folk(b, PETS[Math.floor(v() * PETS.length)], (v() - 0.5) * many, 0.45);
    // About one balcony in five stands bare.
    if (r() < 0.2) continue;
    // A corner nook takes a square frame, square to the tower.
    if (b.face < 0) b = { ...b, normal: new Vector3(Math.sign(b.normal.x) || 1, 0, 0) };
    const w = b.face < 0 ? 2.2 : b.width - 0.5, n = Math.min(3, Math.max(1, Math.floor(w / 1.8)));
    for (let i = 0; i < n; i++) {
      const u = -w / 2 + (i + 0.5) * w / n + (r() - 0.5) * 0.3;
      const k = pick(b.face < 0 ? NOOK : KINDS);
      if (k === 'planters') PROPS.planters(b, u, Math.min(1.6, w / n - 0.2));
      else PROPS[k](b, u);
    }
    // String lights on about a third of balconies, in one of six styles.
    if (b.face >= 0 && r() < 0.32) strand(b, b.width);
  }
  const make = (T, mat, name) => {
    const g = keep(new BufferGeometry());
    g.setAttribute('position', new BufferAttribute(new Float32Array(T.pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(T.nor), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(T.col), 3));
    g.setIndex(T.idx);
    g.computeBoundingSphere();
    const m = new Mesh(g, mat);
    m.name = name;
    return m;
  };
  const out = [];
  if (P.idx.length) out.push(make(P, keep(new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })), 'decor'));
  if (B.idx.length) out.push(make(B, keep(new MeshBasicMaterial({ vertexColors: true, toneMapped: false })), 'bulbs'));
  if (G.pos.length) {
    const g = keep(new BufferGeometry());
    g.setAttribute('position', new BufferAttribute(new Float32Array(G.pos), 3));
    g.setAttribute('aColor', new BufferAttribute(new Float32Array(G.col), 3));
    g.setAttribute('aSize', new BufferAttribute(new Float32Array(G.size), 1));
    g.setAttribute('aPhase', new BufferAttribute(new Float32Array(G.phase), 1));
    g.computeBoundingSphere();
    // uRoomT drives the twinkle; a toy may share its own clock here.
    const halo = new Points(g, keep(new ShaderMaterial({
      vertexShader: HALO_VS, fragmentShader: HALO_FS, uniforms: { uRoomT: { value: 0 }, uPx: { value: 2400 } },
      transparent: true, depthWrite: false, blending: AdditiveBlending,
    })));
    halo.name = 'halos';
    out.push(halo);
  }
  if (F.idx.length) {
    const g = keep(new BufferGeometry());
    g.setAttribute('position', new BufferAttribute(new Float32Array(F.pos), 3));
    g.setAttribute('aOff', new BufferAttribute(new Float32Array(F.off), 2));
    g.setAttribute('aCell', new BufferAttribute(new Float32Array(F.cell), 3));
    g.setIndex(F.idx);
    g.computeBoundingSphere();
    // The toy gives the figures' texture; without it the cards stay empty.
    const m = new Mesh(g, keep(new ShaderMaterial({ vertexShader: FOLK_VS, fragmentShader: FOLK_FS, uniforms: { tFolk: { value: null } }, side: DoubleSide })));
    m.name = 'folk';
    out.push(m);
  }
  return out;
}

// Surface detail for concrete and metal, from world position: no UVs.
const SURF_VS = /* glsl */`
varying vec3 vSfP;
varying vec3 vSfO;
varying vec3 vSfN;`;
const SURF_FS = /* glsl */`
uniform float uSfY;
varying vec3 vSfP;
varying vec3 vSfO;
varying vec3 vSfN;
float sfHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float sfNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(sfHash(i), sfHash(i + vec3(1, 0, 0)), f.x), mix(sfHash(i + vec3(0, 1, 0)), sfHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(sfHash(i + vec3(0, 0, 1)), sfHash(i + vec3(1, 0, 1)), f.x), mix(sfHash(i + vec3(0, 1, 1)), sfHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}`;
/**
 * Adds surface detail to a tower material: concrete or brushed metal.
 * Concrete gets blotches, pits and a few long soft rain marks.
 * A wall also gets cast panels: joints, tie holes, a tone for each panel.
 * It keeps any patch the material already has.
 * @param {import('three').MeshStandardMaterial} m
 * @param {'concrete' | 'metal' | 'wall'} kind
 * @param {number} [y0] The height of the first floor line, for the panel joints.
 */
export function surfacePatch(m, kind, y0 = 0) {
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey.bind(m), metal = kind === 'metal', wall = kind === 'wall';
  m.onBeforeCompile = (shader, renderer) => {
    prev.call(m, shader, renderer);
    shader.uniforms.uSfY = { value: y0 };
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', `${SURF_VS}\nvoid main() {`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vSfP = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vSfO = transformed;
        vSfN = objectNormal;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${SURF_FS}\nvoid main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 sfA = abs(vSfN);
        // Fine detail fades out where a pixel spans more than it.
        float sfFine = clamp(1.5 - length(fwidth(vSfP)) * 6.0, 0.0, 1.0);
        float sfBlot = sfNoise(vSfP * 0.6) * 0.6 + sfNoise(vSfP * 2.3) * 0.4;
        // The place along the face, in the tower's own frame.
        float sfU = sfA.x > sfA.z ? vSfO.z : vSfO.x;
        float sfRun = sfNoise(vec3(sfU * ${metal ? '40.0' : '3.1'} + 31.0 * sfA.x, vSfP.y * ${metal ? '0.4' : '0.11'}, vSfP.x * 0.02));
        // Rain marks: long, soft, few; they ignore the floors, so none repeat.
        float sfWet = ${metal ? '0.0' : `(1.0 - sfA.y) * smoothstep(0.62, 0.9, sfRun) * smoothstep(0.3, 0.75, sfNoise(vec3(sfU * 0.45, vSfP.y * 0.17, 9.0 + sfA.x * 5.0)))
          * (0.6 + 0.4 * sfNoise(vec3(sfU * 13.0, vSfP.y * 0.5, 3.0)))`};
        float sfJoint = 0.0, sfTone = 0.5, sfTie = 0.0;
        ${wall ? `{
          // Cast panels, 1.2 m wide and half a floor high.
          vec2 pc = vec2(sfU / 1.2, (vSfO.y - uSfY) / ${(FLOOR_H / 2).toFixed(2)}), pf = fract(pc), pe = min(pf, 1.0 - pf) * vec2(1.2, ${(FLOOR_H / 2).toFixed(2)}), pw = fwidth(vec2(sfU, vSfO.y));
          float near = clamp(1.6 - max(pw.x, pw.y) * 14.0, 0.0, 1.0);
          sfJoint = (1.0 - min(smoothstep(0.008, 0.02 + pw.x, pe.x), smoothstep(0.008, 0.02 + pw.y, pe.y))) * near * (1.0 - sfA.y);
          sfTone = sfHash(vec3(floor(pc), floor(sfA.x + 0.5) + 2.0));
          sfTie = (1.0 - smoothstep(0.018, 0.03 + pw.x, length(pe - vec2(0.24, 0.3)))) * near * (1.0 - sfA.y);
          // Dirt gathers along the lower edge of a joint.
          sfWet = max(sfWet, 0.5 * smoothstep(0.82, 1.0, pf.y) * sfNoise(vec3(sfU * 5.0, floor(pc.y) * 3.7, 1.0)));
        }` : ''}
        diffuseColor.rgb *= ${metal ? '0.9 + 0.2 * sfBlot' : '(0.78 + 0.38 * sfBlot) * (0.9 + 0.2 * sfTone) * (1.0 - 0.22 * sfWet) * (1.0 - 0.55 * max(sfJoint, sfTie))'};
        ${metal ? '' : 'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.02, 0.95, 0.86), sfWet * 0.7);'}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + ${metal ? '(sfRun - 0.5) * 0.3 * sfFine' : '(sfBlot - 0.5) * 0.3 + (sfTone - 0.5) * 0.16 - 0.22 * sfWet'}, 0.04, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          // Pits and grain bend the normal: a bump from a height, by screen derivatives.
          float sfH = (${metal ? 'sfNoise(vec3((vSfP.x + vSfP.z) * 90.0, vSfP.y * 2.0, 0.0)) * 0.3' : 'sfNoise(vSfP * 9.0) + 0.5 * sfNoise(vSfP * 23.0)'}) * sfFine * ${metal ? '0.002' : '0.006'} - 0.012 * max(sfJoint, sfTie);
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1);
          normal = normalize(abs(det) * normal - sign(det) * (dFdx(sfH) * r1 + dFdy(sfH) * r2));
        }`);
  };
  m.customProgramCacheKey = () => `${prevKey()}|sf2-${kind}`;
  return m;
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
    slab: surfacePatch(mat(VAN_PAINT.slab, { roughness: 0.7 }), 'concrete'),
    rail: mat(VAN_PAINT.rail, { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false }),
    metal: surfacePatch(mat(VAN_PAINT.metal, { roughness: 0.4, metalness: 0.7 }), 'metal'),
    stone: surfacePatch(mat(VAN_PAINT.stone, { roughness: 0.85 }), 'concrete'),
    roof: surfacePatch(mat(VAN_PAINT.roof, { roughness: 0.8 }), 'concrete'),
    plant: mat(VAN_PAINT.plant, { roughness: 0.95 }),
    spandrel: surfacePatch(mat(VAN_PAINT.spandrel, { roughness: 0.3, metalness: 0.3 }), 'metal'),
    wall: surfacePatch(mat(VAN_PAINT.wall, { roughness: 0.8 }), 'wall', L.podiumH),
    mullion: surfacePatch(mat(VAN_PAINT.mullion, { roughness: 0.35, metalness: 0.8 }), 'metal'),
    lamp: mat(0x201a12, { emissive: new Color(0xffc98a), emissiveIntensity: 2.2 }),
    awning: mat([0x5a2a24, 0x2c4436, 0x2a3550, 0x6a5a3c][Math.floor(r() * 4)], { roughness: 0.9 }),
    screen: mat(VAN_PAINT.screen, { roughness: 0.4, transparent: true, opacity: 0.55, depthWrite: false }),
  };
  const slabs = boxes(), rails = boxes(), metal = boxes(), stone = boxes(), roof = boxes(), plant = boxes(), span = boxes(), walls = boxes(), mull = boxes(), screens = boxes(), lamps = boxes(), awn = boxes();
  /** @type {Balcony[]} */
  const balconies = [];
  L.faces.forEach((f, fi) => {
    // The glass: one plane, its frame at the face's lower left.
    const h = f.floors * f.floorH, geo = keep(new PlaneGeometry(f.width, h));
    geo.translate(f.width / 2, h / 2, 0);
    const glass = mat(f.podium ? VAN_PAINT.stone : VAN_GLASS[kind] ?? VAN_PAINT.glass, f.podium ? { roughness: 0.85 } : { roughness: 0.18, metalness: 0.35 });
    const mesh = new Mesh(geo, glass);
    mesh.name = `face${fi}`;
    mesh.position.copy(f.origin).addScaledVector(f.normal, f.podium ? 0.02 : 0);
    mesh.rotation.y = f.rotY;
    mesh.userData.face = fi;
    group.add(mesh);
    f.mesh = mesh;
    if (f.podium) return;
    // Window wall frames: a mullion at each bay edge, a transom where a door meets its fixed light.
    for (let fl = 0; fl < f.floors; fl++) {
      const y = f.origin.y + fl * FLOOR_H;
      for (let ci = 0; ci <= f.cols.length; ci++) faceBox(mull, f, ci * f.pitch - 0.05, ci * f.pitch + 0.05, y + 0.13, y + FLOOR_H - 0.12, 0, 0.14);
      f.cols.forEach((c, ci) => {
        if (c.kind === 'glass') faceBox(mull, f, ci * f.pitch, (ci + 1) * f.pitch, y + 2.34, y + 2.42, 0, 0.1);
      });
    }
    // Opaque parts in front of the glass: spandrels under punched windows, solid wall bays.
    f.cols.forEach((c, ci) => {
      const u0 = ci * f.pitch + 0.03, u1 = (ci + 1) * f.pitch - 0.03;
      for (let fl = 0; fl < f.floors; fl++) {
        const y = f.origin.y + fl * FLOOR_H;
        if (c.kind === 'wall') faceBox(walls, f, u0 - 0.03, u1 + 0.03, y + 0.13, y + FLOOR_H - 0.12, 0.02, 0.22);
        else if (c.kind === 'win' && fl < f.floors - f.pent) {
          faceBox(span, f, u0, u1, y + 0.13, y + 0.95, 0.02, 0.07);
          faceBox(span, f, u0, u1, y + 2.6, y + FLOOR_H - 0.12, 0.02, 0.07);
        }
      }
    });
    for (let fl = 0; fl <= f.floors; fl++) {
      const y = f.origin.y + fl * FLOOR_H;
      // The slab edge runs the whole face, round the corners.
      // The ends stop 2 mm inside the next face's edge: no shared plane.
      slabRun(slabs, f, fl, -0.398, f.width + 0.398, y, 0, 0.4);
      if (fl === 0 || fl === f.floors) continue;
      for (const [a, b] of f.runs) {
        // A corner run wraps past the corner when the kind asks.
        const u0 = a === 0 && L.wrap ? -1.795 : a * f.pitch + 0.1, u1 = b === f.cols.length && L.wrap ? f.width + 1.795 : b * f.pitch - 0.1;
        slabRun(slabs, f, fl, u0, u1, y, 0.4, 1.8);
        faceBox(rails, f, u0, u1, y + 0.13, y + 1.07, 1.76, 1.8);
        faceBox(metal, f, u0, u1, y + 1.05, y + 1.1, 1.74, 1.82);
        // Frosted privacy screens close each end; posts carry the rail.
        for (const u of [u0, u1]) faceBox(screens, f, u - 0.02, u + 0.02, y + 0.13, y + 2.2, 0.4, 1.8);
        for (let u = u0 + 0.05; u <= u1 - 0.04; u += Math.max(0.9, (u1 - u0 - 0.1) / Math.ceil((u1 - u0) / 1.4))) faceBox(metal, f, u - 0.025, u + 0.025, y + 0.13, y + 1.08, 1.72, 1.8);
        const mid = (u0 + u1) / 2;
        balconies.push({
          face: fi, floor: fl, col: a, n: b - a, width: u1 - u0, normal: f.normal.clone(),
          at: f.origin.clone().addScaledVector(f.tangent, mid).addScaledVector(f.normal, 1.1).setY(y + 0.13),
        });
      }
    }
  });
  // Recessed balconies: a slab across each notch, glass rails on its two open sides.
  for (const k of L.nooks) {
    const ox = k.x - k.sx * k.n, oz = k.z - k.sz * k.n;
    for (let fl = 1; fl < k.floors; fl++) {
      const y = k.y0 + fl * FLOOR_H;
      slabs.box(k.x, y - 0.12, k.z, ox, y + 0.13, oz);
      rails.box(ox - 0.01, y + 0.13, k.z, ox + 0.01, y + 1.07, oz);
      rails.box(k.x, y + 0.13, oz - 0.01, ox, y + 1.07, oz + 0.01);
      metal.box(ox - 0.03, y + 1.05, k.z, ox + 0.03, y + 1.1, oz);
      metal.box(k.x, y + 1.05, oz - 0.03, ox, y + 1.1, oz + 0.03);
      metal.box(ox - 0.04, y + 0.13, oz - 0.04, ox + 0.04, y + 1.08, oz + 0.04);
      balconies.push({ face: -1, floor: fl, col: -1, n: 1, width: k.n, normal: new Vector3(-k.sx, 0, -k.sz).normalize(), at: new Vector3((k.x + ox) / 2, y + 0.13, (k.z + oz) / 2) });
    }
  }
  // The roofs: a parapet slab, a plant room, a white frame on top.
  for (const st of L.stacks) {
    const top = L.podiumH + (st.f0 + st.floors) * FLOOR_H;
    roof.box(st.cx - st.w / 2, top, st.cz - st.d / 2, st.cx + st.w / 2, top + 0.9, st.cz + st.d / 2);
    const pw = st.w * (0.4 + 0.2 * r()), pd = st.d * (0.35 + 0.15 * r());
    roof.box(st.cx - pw / 2, top + 0.9, st.cz - pd / 2, st.cx + pw / 2, top + 4.4, st.cz + pd / 2);
    // Louvres round the plant room, and a glass parapet round the roof.
    for (let y = top + 1.4; y < top + 4.2; y += 0.35) metal.box(st.cx - pw / 2 - 0.08, y, st.cz - pd / 2 - 0.08, st.cx + pw / 2 + 0.08, y + 0.12, st.cz + pd / 2 + 0.08);
    for (const [x0, z0, x1, z1] of [[-1, 1, 1, 1], [-1, -1, 1, -1], [-1, -1, -1, 1], [1, -1, 1, 1]]) rails.box(st.cx + x0 * st.w / 2 - 0.02, top + 0.9, st.cz + z0 * st.d / 2 - 0.02, st.cx + x1 * st.w / 2 + 0.02, top + 2.0, st.cz + z1 * st.d / 2 + 0.02);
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
  // The street front: a lobby canopy, townhouse stoops, and planters between them.
  slabs.box(P.cx - 5, 3.1, pz1, P.cx + 5, 3.35, pz1 + 3.2);
  for (const sx of [-4.6, 4.6]) metal.box(P.cx + sx - 0.06, 0, pz1 + 3.0, P.cx + sx + 0.06, 3.1, pz1 + 3.12);
  // The lobby's sliding doors: a frame, two leaves' stiles, a lit strip over them.
  for (const x of [-1.5, -0.03, 1.5]) metal.box(P.cx + x - 0.04, 0, pz1 + 0.02, P.cx + x + 0.04, 2.5, pz1 + 0.14);
  metal.box(P.cx - 1.6, 2.5, pz1 + 0.02, P.cx + 1.6, 2.62, pz1 + 0.2);
  for (const x of [-0.16, 0.1]) metal.box(P.cx + x, 0.9, pz1 + 0.14, P.cx + x + 0.03, 1.5, pz1 + 0.2);
  stone.box(P.cx - 2.2, 0, pz1, P.cx + 2.2, 0.06, pz1 + 3.0);
  lamps.box(P.cx - 4.4, 3.06, pz1 + 0.5, P.cx + 4.4, 3.1, pz1 + 0.6);
  for (const x of [-3.4, 3.4]) plant.box(P.cx + x - 0.5, 0, pz1 + 0.4, P.cx + x + 0.5, 1.1, pz1 + 1.2);
  // Shop fronts: awnings, a lit sign band, a door frame; planters between them.
  for (let x = px0 + 2.5; x < px1 - 2.5; x += 5) {
    if (Math.abs(x - P.cx) < 6) continue;
    const a = r();
    if (a < 0.5) for (let k = 0; k < 4; k++) awn.box(x - 1.7, 2.75 - k * 0.09, pz1 + k * 0.3, x + 1.7, 2.81 - k * 0.09, pz1 + (k + 1) * 0.3 + 0.02);
    else lamps.box(x - 1.3, 2.95, pz1 + 0.06, x + 1.3, 3.05, pz1 + 0.12);
    for (const dx of [0.5, 1.4]) metal.box(x + dx - 0.03, 0, pz1 + 0.02, x + dx + 0.03, 2.4, pz1 + 0.1);
    if (a > 0.25) plant.box(x - 1.6, 0, pz1 + 0.2, x - 0.2, 0.7, pz1 + 0.8);
  }
  // The back: a roller shutter, a service door, its lamp, bollards and bins.
  const bx = P.cx - P.w * 0.22;
  stone.box(bx - 3.6, 0, pz0 - 0.14, bx + 3.6, 3.22, pz0);
  for (let y = 0; y < 2.75; y += 0.11) metal.box(bx - 3.2, y, pz0 - 0.2, bx + 0.6, y + 0.095, pz0 - 0.14);
  metal.box(bx - 3.3, 2.75, pz0 - 0.34, bx + 0.7, 3.05, pz0 - 0.14);
  metal.box(bx + 1.45, 0, pz0 - 0.2, bx + 2.4, 2.08, pz0 - 0.14);
  metal.box(bx + 1.55, 1.0, pz0 - 0.25, bx + 2.3, 1.05, pz0 - 0.2);
  lamps.box(bx + 1.7, 2.3, pz0 - 0.3, bx + 2.15, 2.4, pz0 - 0.14);
  lamps.box(bx - 1.6, 3.07, pz0 - 0.36, bx - 1.0, 3.13, pz0 - 0.14);
  for (const x of [-3.45, 0.85]) metal.box(bx + x - 0.08, 0, pz0 - 0.9, bx + x + 0.08, 1.0, pz0 - 0.74);
  for (const x of [2.7, 3.5]) { roof.box(bx + x, 0.1, pz0 - 1.1, bx + x + 0.65, 1.1, pz0 - 0.3); metal.box(bx + x - 0.02, 1.1, pz0 - 1.13, bx + x + 0.67, 1.17, pz0 - 0.28); }
  for (const [b, m, name] of /** @type {[any, MeshStandardMaterial, string][]} */ ([[slabs, M.slab, 'slabs'], [span, M.spandrel, 'spandrel'], [walls, M.wall, 'walls'], [mull, M.mullion, 'mullions'], [screens, M.screen, 'screens'], [metal, M.metal, 'metal'], [stone, M.stone, 'podium'], [roof, M.roof, 'roof'], [plant, M.plant, 'plant'], [rails, M.rail, 'rails'], [lamps, M.lamp, 'lamps'], [awn, M.awning, 'awnings']])) {
    const mesh = new Mesh(keep(b.finish()), m);
    mesh.name = name;
    // Rails draw after the glass behind them.
    if (name === 'rails' || name === 'screens') mesh.renderOrder = 2;
    group.add(mesh);
  }
  // Life on the balconies: plants, chairs, bikes, laundry, string lights.
  for (const m of balconyDecor(keep, balconies, seed)) group.add(m);
  return { group, faces: L.faces, balconies, height: L.height, top: L.height + 5.6, podiumH: L.podiumH, cols: L.cols, floors: L.floors, materials: M, kind, plans: vanPlans(L, seed) };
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
  const L = vanLayout(kind, seed), pos = [], nor = [], cell = [], kindA = [], bayA = [], idx = [];
  const quad = (pts, n, cells, k, bay = 0) => {
    const i = pos.length / 3;
    pts.forEach((p, j) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); cell.push(cells[j][0], cells[j][1]); kindA.push(k); bayA.push(bay); });
    idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  // One quad per run of columns of one kind: the shader draws each bay type.
  const BAY = { glass: 0, win: 1, wall: 2 };
  for (const f of L.faces) {
    const h = f.floors * f.floorH, up = new Vector3(0, h, 0), n = f.cols.length;
    for (let c0 = 0; c0 < n;) {
      const k = f.cols[c0].kind ?? 'glass';
      let c1 = c0 + 1;
      while (c1 < n && (f.cols[c1].kind ?? 'glass') === k) c1++;
      const a = f.origin.clone().addScaledVector(f.tangent, c0 * f.pitch), b = f.origin.clone().addScaledVector(f.tangent, c1 * f.pitch);
      quad([a, b, b.clone().add(up), a.clone().add(up)], f.normal, [[f.col0 + c0, 0], [f.col0 + c1, 0], [f.col0 + c1, f.floors], [f.col0 + c0, f.floors]], f.podium ? 0.5 : 1, f.podium ? 1 : BAY[k] ?? 0);
      c0 = c1;
    }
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
  geometry.setAttribute('aBay', new BufferAttribute(new Float32Array(bayA), 1));
  geometry.setIndex(idx);
  geometry.computeBoundingSphere();
  return { geometry, faces: L.faces, cols: L.cols, floors: L.floors, height: L.height, podium: P };
}
