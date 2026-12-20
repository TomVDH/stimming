// @ts-check
// Megacity: Vancouver residential towers, finished and lived in.
// A slim point tower stands on a podium of townhouses.
// White slab edges, glass balcony rails, green-blue glass.
// The near model is real boxes; the far model is a few lean boxes.
// Both share one layout, so a tower keeps its rooms at any range.
import { Group, Mesh, BufferGeometry, BufferAttribute, PlaneGeometry, IcosahedronGeometry, MeshStandardMaterial, MeshBasicMaterial, ShaderMaterial, Points, DataTexture, LinearFilter, AdditiveBlending, DoubleSide, Vector3, Color } from 'three';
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
// `strip`: the lifts and stairs show as a concrete strip up the back face.
// `follow`: the shell takes its windows, solid bays and balconies from the rooms behind it.
export const VAN_TOWERS = Object.freeze({
  point: { label: 'Point', floors: 32, w: 29, d: 28, podium: 3, wrap: true, notch: 3.2, notches: [1, 0, 1, 0], follow: true },
  slim: { label: 'Slim', floors: 38, w: 26, d: 26, podium: 2, wrap: true, notch: 3.0, notches: [1, 0, 0, 0], follow: true },
  corner: { label: 'Corner', floors: 28, w: 31, d: 27, podium: 2, wrap: true, follow: true, strip: true },
  pair: { label: 'Pair', floors: 24, w: 26, d: 26, podium: 3, wrap: true, pair: true, notch: 3.0, notches: [1, 0, 0, 1], follow: true },
  stepped: { label: 'Stepped', floors: 26, upper: 8, w: 29, d: 28, podium: 3, wrap: true, step: 0.78, notch: 3.2, notches: [0, 1, 1, 0], follow: true },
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
 *   col0: number, cols: Col[], pitch: number, glassW: number, sill: number, podium: boolean, runs: any[][], zones?: { from: number, to: number, cols: Col[], runs: any[][], piers: number[] }[], mesh?: Mesh }} Face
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
 * @param {number} [extra] Floors on top of the kind's own.
 * @param {any} [shape] A tower drawn from its own flats: stacks with walls, rooms, a slab edge and balconies (sonder/van-bay-shape.js).
 */
export function vanLayout(kind, seed, extra = 0, shape = null) {
  const base = shape ?? VAN_TOWERS[kind] ?? VAN_TOWERS.point, s = { ...base, floors: (base.floors ?? 0) + extra }, r = rng(seed * 7 + 3);
  const podiumH = s.podium * PODIUM_H;
  // Stacks: x, z, plate, first floor, floors.
  const stacks = shape ? shape.stacks.map(st => ({ ...st })) : s.pair
    ? [-1, 1].map(k => ({ cx: k * (s.w / 2 + 8), cz: 0, w: s.w, d: s.d, f0: 0, floors: s.floors + (k > 0 ? 3 : 0) }))
    : [{ cx: 0, cz: 0, w: s.w, d: s.d, f0: 0, floors: s.floors }];
  if (s.upper) stacks.push({ cx: 0, cz: -s.d * (1 - s.step) / 2, w: s.w * s.step, d: s.d * s.step, f0: s.floors, floors: s.upper });
  const span = s.pair ? 2 * s.w + 16 : s.w;
  const podium = { cx: shape?.at[0] ?? 0, cz: 3 + (shape?.at[1] ?? 0), w: span + 10, d: s.d + 12, h: podiumH };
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
    // Between balconies a wide face closes: columns, lifts and stairs stand there.
    if (!isPodium && !nook && n >= 6 && !cols.some(c => c.kind === 'wall')) {
      const free = cols.map((_, i) => i).filter(i => !cols[i].door && i > 0 && i < n - 1), k = (seed * 5 + col0) % 5;
      if (free.length) for (const i of k < 2 && free.length < 4 ? free : [free[k % free.length]]) cols[i].kind = 'wall';
    }
    faces.push({ ...f, ...frame(f.rotY), floors, floorH, col0, cols, pitch, glassW, sill: isPodium ? 0.4 : 0.1, podium: isPodium, runs, nook, pent: isPodium ? 0 : 2 });
    col0 += n;
  };
  /** Notches that hold recessed balconies: inner corner, the two ways out, the floors. */
  const nooks = [];
  if (shape) for (const st of stacks) st.faces = st.faces.map((w, k) => {
    const f = { ...w, ...frame(w.rotY), origin: new Vector3(w.a[0], podiumH + st.f0 * FLOOR_H, w.a[1]), floors: st.floors, floorH: FLOOR_H, col0, glassW: w.pitch - 0.28, sill: 0.1, podium: false, runs: [], nook: false, pent: 0, zones: Array.from({ length: st.floors }, (_, fl) => ({ from: fl, to: fl + 1, cols: w.cols.map(c => c.door ? c : { ...c, kind: st.plans?.[fl].kinds[k] ?? c.kind }), runs: [], piers: w.piers })) };
    col0 += w.cols.length;
    faces.push(f);
    // The stair shaft's wall takes the lift and stair strip.
    if (k === st.stair) Object.assign(st, { shaftFace: f, shaft: [0, f.cols.length] });
    return f;
  });
  else for (const st of stacks) {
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
  const L = { shape, spec: s, stacks, podium, podiumH, faces, nooks, cols: col0, floors, height, wrap: !!s.wrap };
  // The strip takes the middle bays of the back face: two, or one of an odd count.
  if (s.strip) for (const st of stacks) {
    const face = facesOf(L, st).find(f => !f.nook && f.normal.z < -0.5), n = face.cols.length, wide = n % 2 ? 1 : 2;
    Object.assign(st, { strip: [(n - wide) / 2, (n + wide) / 2], stripFace: face });
  }
  if (s.follow) followRooms(L, seed);
  return L;
}

/** The bays of a face on one floor. @param {Face} face @param {number} f @returns {Col[]} */
export const baysAt = (face, f) => face.zones?.find(z => f < z.to)?.cols ?? face.cols;

/** The plan variant of a stack's floor. @param {any} L @param {number} si @param {number} f @param {number} seed @param {number} [variants] @returns {{ pent: boolean, v: number }} */
export function planAt(L, si, f, seed, variants = 4) {
  const st = L.stacks[si], pent = f >= st.floors - 2 && !L.stacks.some(o => o !== st && o.f0 >= st.f0 + st.floors);
  // Three bands of floors, each with one plan: dense low, spacious high.
  if (L.spec.follow) {
    // A setback stack counts on from the floors under it.
    const top = Math.max(...L.stacks.filter(o => o === st || o.f0 >= st.f0 + st.floors || st.f0 >= o.f0 + o.floors).map(o => o.f0 + o.floors)), u = (st.f0 + f) / Math.max(1, top - 2);
    return { pent, v: pent ? 0 : u < 0.38 ? 0 : u < 0.72 ? Math.round((variants - 1) / 2) : variants - 1 };
  }
  const h = (st.f0 + f) / Math.max(1, L.floors - 1);
  return { pent, v: Math.round(Math.min(1, Math.max(0, h + (rng(seed * 977 + si * 131 + f * 17)() - 0.5) * 0.6)) * (variants - 1)) };
}
/** One set of plans per variant. @param {any} L @param {number} seed @param {number} variants */
const unitsOf = (L, seed, variants) => Array.from({ length: variants }, (_, v) => vanUnits(L, seed + v * 101, VAN_DENSE[Math.round(v * (VAN_DENSE.length - 1) / Math.max(1, variants - 1))]));
/** The faces of a stack. @param {any} L @param {any} st @returns {Face[]} */
const facesOf = (L, st) => st.faces ?? L.faces.filter(f => !f.podium && Math.abs(f.origin.y - L.podiumH - st.f0 * FLOOR_H) < 0.01 && Math.abs(f.origin.x - st.cx) < st.w / 2 + 0.01 && Math.abs(f.origin.z - st.cz) < st.d / 2 + 0.01);

// Draws the shell from the plans, one zone of floors at a time.
// A living room gets full glass and the home's balcony; a bedroom gets a window over a panel.
// A bay with no room behind it is solid; a pier stands where two homes meet.
function followRooms(L, seed) {
  const units = unitsOf(L, seed, 4);
  L.stacks.forEach((st, si) => {
    const all = facesOf(L, st), faces = all.filter(f => !f.nook);
    for (let from = 0; from < st.floors;) {
      const { pent, v } = planAt(L, si, from, seed);
      let to = from + 1;
      while (to < st.floors) { const p = planAt(L, si, to, seed); if (p.pent !== pent || p.v !== v) break; to++; }
      const unit = units[pent ? 0 : v].find(u => u.stack === si && u.pent === pent);
      const rooms = unit.suites.flatMap((suite, s) => suite.rooms.map(q => ({ s, name: q.name, rect: q.rect })));
      const roomAt = (face, col) => {
        const x = face.origin.x + face.tangent.x * col.at - face.normal.x * 0.05, z = face.origin.z + face.tangent.z * col.at - face.normal.z * 0.05;
        return rooms.find(({ rect: q }) => x > q[0] && x < q[2] && z > q[1] && z < q[3]) ?? null;
      };
      // The notch is the balcony of the living room that opens on it.
      const notched = new Set(all.filter(f => f.nook).map(f => roomAt(f, f.cols[0])).filter(q => q?.name === 'LIV').map(q => q.s));
      const zones = faces.map(face => {
        const behind = face.cols.map(col => roomAt(face, col));
        const cols = /** @type {Col[]} */ (face.cols.map((col, i) => ({ ...col, door: false, kind: !behind[i] ? 'wall' : behind[i].name === 'LIV' || behind[i].name === 'DIN' ? 'glass' : behind[i].name === 'BED' || behind[i].name === 'DEN' ? 'win' : 'wall' })));
        const piers = [];
        for (let i = 1; i < cols.length; i++) if (behind[i - 1]?.s !== behind[i]?.s) piers.push(i);
        return { from, to, cols, piers, behind, runs: /** @type {any[]} */ ([]) };
      });
      const living = (z, i, s) => z.behind[i]?.s === s && z.behind[i].name === 'LIV';
      unit.suites.forEach((_, s) => {
        if (notched.has(s)) return;
        // A corner living room: its balcony wraps the corner.
        for (let a = 0; a < faces.length; a++) {
          const A = faces[a], za = zones[a], n = za.cols.length, end = A.origin.clone().addScaledVector(A.tangent, A.width), b = faces.findIndex(f => f.origin.distanceTo(end) < 0.05), zb = zones[b];
          if (!zb || !living(za, n - 1, s) || !living(zb, 0, s)) continue;
          const ka = n > 1 && living(za, n - 2, s) ? 2 : 1, kb = zb.cols.length > 1 && living(zb, 1, s) ? 2 : 1;
          za.runs.push([n - ka, n, false, L.wrap]);
          zb.runs.push([0, kb, L.wrap, false]);
          return;
        }
        // Another living room: one balcony in front of its longest run of glass.
        let best = null;
        for (const z of zones) for (let i = 0; i < z.cols.length; i++) if (living(z, i, s) && !living(z, i - 1, s)) {
          let j = i + 1;
          while (j < z.cols.length && living(z, j, s)) j++;
          if (!best || j - i > best.j - best.i) best = { z, i, j };
        }
        if (!best) return;
        const k = Math.min(3, best.j - best.i), m = best.i + Math.floor((best.j - best.i - k) / 2);
        best.z.runs.push([m, m + k, false, false]);
      });
      faces.forEach((face, i) => {
        const z = zones[i];
        for (const [a, b] of z.runs) for (let c = a; c < b; c++) z.cols[c].door = true;
        (face.zones ??= []).push({ from, to, cols: z.cols, runs: z.runs, piers: z.piers });
      });
      from = to;
    }
    // A reader that asks for no floor gets the middle of the tower.
    for (const face of faces) { const z = face.zones.find(q => st.floors / 2 < q.to); face.cols = z.cols; face.runs = z.runs; }
  });
}

/** A room's use, as the room shader reads it: 0 is a shop, 6 a lobby, 7 an office. */
const USE = { LIV: 1, BED: 2, KIT: 3, DIN: 4, DEN: 5 };
/** What a doorway shows behind it: 1 the entry, 2 a bathroom, 3 a closet, 4 a hall. */
const BEHIND = { ENT: 1, BA: 2, CL: 3, 'W/D': 3, HAL: 4 };
// A face's turn to its axis.
const ZC = [[0, 1], [1, 0], [0, -1], [-1, 0]];
// Assigns each window of a floor's faces to the room that holds its glass.
// The owner is the room's first window that is no wall bay.
// A tower from elsewhere brings its own faces and rooms.
/**
 * @param {{ out: Float32Array, shell: Float32Array, homes: any[], cols: number }} to
 * @param {Face[]} faces @param {any[]} rooms @param {number[]} group The main room of each part. @param {number} f
 */
export function planRooms({ out, shell, homes, cols }, faces, rooms, group, f) {
  /** @type {Record<number, { g: number, wall: boolean }>} */
  const owners = {};
  /** @type {Set<number>} */
  const glazed = new Set();
  const rows = [];
  for (const face of faces) if (f < face.floors) {
    const turn = ((Math.round(face.rotY / (Math.PI / 2)) % 4) + 4) % 4;
    baysAt(face, f).forEach((col, i) => {
      const g = face.col0 + i, k = (f * cols + g) * 4;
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
      glazed.add(j);
      // The depth packs with the room's use, and 1 for a window over a spandrel.
      const code = 32 * (USE[rooms[j].name] ?? 5) + (col.kind === 'win' && f < face.floors - face.pent ? 256 : 0);
      rows.push({ k, u0, u1, d: -v0, o, code, j, face, col, turn });
    });
  }
  // The room without glass that holds a point, well inside its walls.
  const innerAt = (wx, wz) => {
    for (let m = 0; m < rooms.length; m++) if (!glazed.has(m)) {
      const r = rooms[m].rect;
      if (wx > r[0] + 0.05 && wx < r[2] - 0.05 && wz > r[1] + 0.05 && wz < r[3] - 0.05) return m;
    }
    return -1;
  };
  // Each room has one front and one set of glass runs, whatever the window.
  /** @type {Map<number, { F: number, door: number, pitch: number, packA: number, packB: number, sills: number, flags: number, main: number, wing: number }>} */
  const frames = new Map();
  for (const o of new Set(rows.map(w => w.o))) {
    // The main part sets the frame; a wing on its own stands for itself.
    const j = rows.some(w => w.j === o) ? o : rows.find(w => w.o === o).j;
    const mine = rows.filter(w => w.j === j);
    // The front has the most glass; a tie goes to the lowest turn.
    const score = [0, 0, 0, 0];
    for (const { turn, col, face, j: part } of mine) if (part === j) score[turn] += col.kind === 'wall' ? 0.001 : face.pitch;
    const F = score.reduce((p, v, t) => v > score[p] + 0.01 ? t : p, score.findIndex(v => v > 0));
    const q = rooms[j].rect, zc = ZC[F], xc = [zc[1], -zc[0]];
    const ua = q[0] * xc[0] + q[1] * xc[1], ub = q[2] * xc[0] + q[3] * xc[1];
    const va = q[0] * zc[0] + q[1] * zc[1], vb = q[2] * zc[0] + q[3] * zc[1];
    const uMin = Math.min(ua, ub), uMax = Math.max(ua, ub), vMin = Math.min(va, vb), vMax = Math.max(va, vb);
    const use = USE[rooms[j].name] ?? 5, w = uMax - uMin - 0.24, dw = use === 1 ? Math.min(2, Math.max(0.9, w - 2.6)) : 0.9;
    // A doorway opens into one room of the same home: a hall, a bath or a closet.
    const span = (a, b) => {
      let hit = -2;
      for (let s = 0; s <= 8; s++) {
        const u = a + (b - a) * s / 8;
        for (const dv of [0.15, 0.55, 1.05]) {
          const m = innerAt(xc[0] * u + zc[0] * (vMin - dv), xc[1] * u + zc[1] * (vMin - dv));
          if (m < 0 || (hit !== -2 && m !== hit)) return 0;
          hit = m;
        }
      }
      return rooms[hit].suite === rooms[j].suite ? BEHIND[rooms[hit].name] ?? 0 : 0;
    };
    // An open living room keeps its back wall for the kitchen.
    const open = rooms[j].open ? 1 : 0;
    let bL = 0, bR = 0;
    // The shader's doorway runs from 0.42 m off the corner; the span adds 0.1 each side.
    if (!open && !rooms[j].fit && use !== 3 && w > 2.6) { bL = span(uMin + 0.3, uMin + 0.52 + dw); bR = span(uMax - 0.52 - dw, uMax - 0.3); }
    let dr = (bL ? 1 : 0) | (bR ? 2 : 0);
    // The longest unbroken glass of one side, in eighths of a metre.
    const run = side => {
      const len = side ? vMax - vMin : uMax - uMin, bits = [];
      for (const { face, col, turn } of mine) if (col.kind !== 'wall' && turn === (F + side) % 4) {
        const [a, b] = [-0.5, 0.5].map(h => {
          const x = face.origin.x + face.tangent.x * (col.at + h * face.pitch), z = face.origin.z + face.tangent.z * (col.at + h * face.pitch);
          return side ? vMax - x * zc[0] - z * zc[1] : x * xc[0] + z * xc[1] - uMin;
        }).sort((p, q) => p - q);
        bits.push([Math.max(a, 0), Math.min(b, len)]);
      }
      bits.sort((p, q) => p[0] - q[0]);
      let best = [0, 0], cur = null;
      for (const b of bits) {
        if (cur && b[0] < cur[1] + 0.05) cur[1] = Math.max(cur[1], b[1]); else cur = b.slice();
        if (cur[1] - cur[0] > best[1] - best[0]) best = cur.slice();
      }
      return best.map(v => Math.min(127, Math.round(v * 8)));
    };
    const front = run(0), right = run(1), left = run(3);
    if (right[1] && !left[1]) dr &= 2;
    if (left[1] && !right[1]) dr &= 1;
    if (!(dr & 1)) bL = 0;
    if (!(dr & 2)) bR = 0;
    // One bit per front window that stands over a spandrel.
    const ahead = mine.find(w => w.turn === F);
    let sills = 0;
    for (const { turn, col, face, code } of mine) if (turn === F && code > 255) {
      const n = Math.floor(((face.origin.x + face.tangent.x * col.at) * xc[0] + (face.origin.z + face.tangent.z * col.at) * xc[1] - uMin) / face.pitch);
      if (n >= 0 && n < 8) sills |= 1 << n;
    }
    const wing = rooms.findIndex((r, i) => i !== j && group[i] === o);
    frames.set(o, { F, main: j, wing, door: dr, pitch: ahead.face.pitch, sills, flags: 32768 * open + 65536 * bL + 524288 * bR, packA: left[0] + 128 * left[1] + 16384 * right[0], packB: right[1] + 128 * front[0] + 16384 * front[1] });
    // The wing in the room's frame: x from the left wall, z from the front glass.
    let tail = null;
    if (wing >= 0) {
      const b = rooms[wing].rect, ends = [[b[0], b[1]], [b[2], b[3]]], xs = ends.map(([x, z]) => x * xc[0] + z * xc[1] - uMin), zs = ends.map(([x, z]) => x * zc[0] + z * zc[1] - vMax);
      tail = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    }
    const own = mine.find(w => w.k === (f * cols + owners[o].g) * 4);
    // A drawn plan fixes the kitchen's wall and each doorway, in the room's frame.
    const onWall = seg => {
      const us = [0, 2].map(i => seg[i] * xc[0] + seg[i + 1] * xc[1] - uMin).sort((a, b) => a - b), vs = [0, 2].map(i => seg[i] * zc[0] + seg[i + 1] * zc[1] - vMax).sort((a, b) => a - b);
      if (us[1] - us[0] > 0.1) return { side: Math.abs(vs[0] - vMin + vMax) < 0.05 ? 'b' : 'f', from: us[0], to: us[1] };
      return us[0] < 0.05 ? { side: 'l', from: vs[0], to: vs[1] } : us[0] > uMax - uMin - 0.05 ? { side: 'r', from: vs[0], to: vs[1] } : null;
    };
    const drawn = rooms[j].fit, fit = drawn ? { frame: [F, uMin, vMax], out: drawn.out ? onWall(drawn.out) : null, kit: drawn.kit ? onWall(drawn.kit) : null, ways: drawn.ways.flatMap(w => { const at = onWall(w.seg); return at && at.side !== 'f' ? [{ ...at, open: w.open, behind: BEHIND[w.behind] ?? (w.behind === 'LIV' ? 4 : 5) }] : []; }) } : undefined;
    homes.push({
      f, col: owners[o].g, use, suite: rooms[j].suite, width: uMax - uMin, depth: vMax - vMin - 0.12, pitch: ahead.face.pitch, sills, open: !!open, behind: [bL, bR], wing: tail, ...(fit ? { fit } : {}),
      gL: left.map(v => v / 8), gR: right.map(v => v / 8), gF: [front[0] / 8, front[1] > 126 ? 999 : front[1] / 8], ahead: own?.turn === F, at0: own?.u0 ?? 0, ownerAt: own ? own.col.at - own.u0 : 0,
    });
  }
  for (const { k, u0, u1, d, o, code, j, face, turn } of rows) {
    const m = frames.get(o), rel = (m.F - turn + 4) % 4, part = j === m.main ? m.wing : m.main;
    // The owner packs with the blind doorway ends.
    out.set([u0, u1, d + code, owners[o].g + 4194304 * m.door], k);
    let other = [0, 0, 0, 0], glass = 0;
    if (part >= 0) {
      const q = rooms[part].rect, us = [], vs = [];
      for (const [x, z] of [[q[0], q[1]], [q[2], q[3]]]) {
        us.push((x - face.origin.x) * face.tangent.x + (z - face.origin.z) * face.tangent.z);
        vs.push(-(x - face.origin.x) * face.normal.x - (z - face.origin.z) * face.normal.z);
      }
      other = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
      // The wing's glass: one bit per side, by turn from the front.
      for (const w of rows) if (w.j === m.wing && w.col.kind !== 'wall') glass |= 1 << (w.turn - m.F + 4) % 4;
    }
    shell.set([...other, m.pitch, m.packA, m.packB, rel + 4 * (j === m.wing ? 1 : 0) + 8 * glass + 128 * m.sills + m.flags], k * 2);
  }
}
/** How dense each plan variant is: lower floors take the dense ones. */
export const VAN_DENSE = Object.freeze([0.9, 0.6, 0.35, 0.1]);

/**
 * Floor plans: the rooms of real apartments, walls on the mullions.
 * A room seen through two faces is one box in both.
 * Returns, per column and floor of the tower: the room's left and right
 * edge and its depth in the face's metres, and the column that owns it.
 * `shell` adds what every window of a room must agree on, 8 numbers each:
 * the room's other part (left, right, near, far; empty when it has none),
 * the front's window pitch, two packs of glass runs, and a pack of flags.
 * The flags hold the open-kitchen bit and what each doorway shows behind it.
 * A room that wraps a notch has two parts: the main one and its wing.
 * @param {ReturnType<typeof vanLayout>} L
 * @param {number} seed
 * @param {number} [variants] Plans per stack; each floor takes one.
 */
/** The sky garden is parked: its floor reads as a normal floor until it is redone. */
export const SKY_GARDEN = false;
/** The floor of a tall tower that holds its sky garden. @param {number} floors */
export const gardenFloor = floors => Math.round(floors * 0.46);
export function vanPlans(L, seed, variants = 4) {
  const out = new Float32Array(L.cols * L.floors * 4).fill(-1);
  // A plain window: no wing, and glass along the whole front.
  const shell = new Float32Array(L.cols * L.floors * 8);
  for (const face of L.faces) for (let f = 0; f < face.floors; f++) face.cols.forEach((_, i) => shell.set([0, 0, 0, 0, face.pitch, 0, 127 * 16384, 0], (f * L.cols + face.col0 + i) * 8));
  // Real apartments: one set of plans per variant.
  const units = L.shape ? [] : unitsOf(L, seed, variants);
  // The plans as rooms, for a plan sheet: stack, penthouse or not, the boxes.
  /** @type {{ stack: number, pent: boolean, rects: number[][] }[]} */
  const layouts = [];
  // Every room with glass, once a floor, in its own frame: its furniture starts from here.
  /** @type {import('./near/layout.js').RoomPlan[]} */
  const homes = [];
  L.stacks.forEach((st, si) => {
    const faces = facesOf(L, st);
    // A drawn tower brings the rooms of each stack.
    if (st.rooms) {
      layouts.push({ stack: si, pent: false, rects: st.rooms.map(q => q.rect.slice()) });
      for (let f = 0; f < st.floors; f++) { const p = st.plans?.[f] ?? st; planRooms({ out, shell, homes, cols: L.cols }, faces, p.rooms, p.group, f); }
      return;
    }
    // The plans put every wall that meets the glass on a mullion.
    for (let v = 0; v <= variants; v++) {
      const pent = v === variants, unit = units[pent ? 0 : v].find(u => u.stack === si && u.pent === pent);
      const rooms = [], group = [];
      for (const suite of unit.suites) for (const q of suite.rooms) {
        // The tail of a room that wraps a notch shares that room's light.
        // It follows that room in the list.
        const main = q.cont ? rooms.length - 1 : -1;
        group.push(main < 0 ? rooms.length : main);
        rooms.push({ suite, name: q.name, cont: q.cont, open: q.open, rect: q.rect.slice() });
      }
      layouts.push({ stack: si, pent, rects: rooms.map(q => q.rect.slice()) });
      // Floors take a plan by height and a hash: dense low, spacious high.
      for (let f = 0; f < st.floors; f++) {
        const at = planAt(L, si, f, seed, variants);
        if (at.pent !== pent || !pent && at.v !== v) continue;
        planRooms({ out, shell, homes, cols: L.cols }, faces, rooms, group, f);
      }
    }
  });
  // The sky garden: one shared floor, open from wall to wall on every face.
  L.stacks.forEach((st, si) => {
    if (!SKY_GARDEN || si || st.floors < 30) return;
    const y0 = L.podiumH + st.f0 * FLOOR_H, f = gardenFloor(st.floors);
    for (const face of L.faces) {
      if (face.podium || Math.abs(face.origin.y - y0) > 0.01 || f >= face.floors || Math.abs(face.origin.x - st.cx) > st.w / 2 + 0.01) continue;
      const n = face.cols.length;
      for (let c = 0; c < n; c++) out.set([0.1, n * face.pitch - 0.1, 7 + 32 * 7 + 256 * 8, face.col0], (f * L.cols + face.col0 + c) * 4);
    }
  });
  // The podium: a lobby at the front, shops round it, offices above.
  /** @type {{ at: Vector3, normal: Vector3, type: number }[]} */
  const shops = [];
  for (const face of L.faces) if (face.podium) for (let f = 0; f < face.floors; f++) {
    const n = face.cols.length, r = rng(seed * 61 + face.col0 * 7 + f), front = face.normal.z > 0.5;
    if (f > 0) {
      // An upper floor is one open office, wall to wall.
      for (let c = 0; c < n; c++) out.set([0.1, n * face.pitch - 0.1, 12 + 32 * 7, face.col0], (f * L.cols + face.col0 + c) * 4);
      continue;
    }
    const isLobby = i => front && Math.abs(face.origin.x + face.tangent.x * face.cols[i].at - L.podium.cx) < Math.max(7.5, face.pitch * 1.6);
    for (let i = 0; i < n;) {
      const lobby = isLobby(i);
      let j = i + 1;
      // A shop takes two or three windows; the lobby takes all of its own.
      for (const most = lobby ? n : i + 2 + Math.floor(r() * 2); j < Math.min(n, most) && isLobby(j) === lobby; j++);
      // One window left over joins the shop.
      if (!lobby && n - j === 1) j++;
      // Coffee and donuts are the most common shops.
      const v = r(), type = lobby ? 0 : v < 0.32 ? 1 : v < 0.54 ? 4 : v < 0.7 ? 0 : v < 0.85 ? 2 : 3;
      if (!lobby) shops.push({ at: face.origin.clone().addScaledVector(face.tangent, (i + j) / 2 * face.pitch), normal: face.normal.clone(), type });
      for (let c = i; c < j; c++) out.set([i * face.pitch + 0.1, j * face.pitch - 0.1, (lobby ? 13 + 32 * 6 : 7) + 256 * type, face.col0 + i], (face.col0 + c) * 4);
      i = j;
    }
  }
  return Object.assign(out, { layouts, shops, shell, homes, seed });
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
    /**
     * A box whose four edges along one axis are rounded; its ends stay flat.
     * The normals blend across each round, so light softens there.
     * @param {number} axis 0, 1 or 2: the axis the long edges run along.
     * @param {number} bv The round's size in metres.
     */
    bevelBox(x0, y0, z0, x1, y1, z1, at = [-1, -1], axis = 0, bv = 0.03) {
      cur = at;
      const lo = [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], hi = [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)];
      const A = axis === 0 ? 1 : 0, C = axis === 2 ? 1 : 2;
      const b = Math.min(bv, (hi[A] - lo[A]) * 0.45, (hi[C] - lo[C]) * 0.45);
      // The section, counter-clockwise: place and normal in the two other axes.
      const a0 = lo[A], a1 = hi[A], c0 = lo[C], c1 = hi[C];
      const ring = [[a0 + b, c0, 0, -1], [a1 - b, c0, 0, -1], [a1, c0 + b, 1, 0], [a1, c1 - b, 1, 0], [a1 - b, c1, 0, 1], [a0 + b, c1, 0, 1], [a0, c1 - b, -1, 0], [a0, c0 + b, -1, 0]];
      const vert = (r, e) => { const p = [0, 0, 0], n = [0, 0, 0]; p[A] = r[0]; p[C] = r[1]; p[axis] = e; n[A] = r[2]; n[C] = r[3]; return [p, n]; };
      const tri = (u, v, w) => {
        const e1 = [v[0][0] - u[0][0], v[0][1] - u[0][1], v[0][2] - u[0][2]], e2 = [w[0][0] - u[0][0], w[0][1] - u[0][1], w[0][2] - u[0][2]];
        const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
        const sum = [0, 1, 2].map(k => u[1][k] + v[1][k] + w[1][k]);
        const t = cr[0] * sum[0] + cr[1] * sum[1] + cr[2] * sum[2] < 0 ? [u, w, v] : [u, v, w];
        const i = pos.length / 3;
        for (const q of t) pos.push(q[0][0], q[0][1], q[0][2]), nor.push(q[1][0], q[1][1], q[1][2]), room.push(cur[2] ? cur[2](q[0][0], q[0][2]) : cur[0], cur[1]);
        idx.push(i, i + 1, i + 2);
      };
      const e0 = lo[axis], e1 = hi[axis];
      for (let i = 0; i < 8; i++) {
        const r = ring[i], q = ring[(i + 1) % 8];
        tri(vert(r, e0), vert(q, e0), vert(q, e1));
        tri(vert(r, e0), vert(q, e1), vert(r, e1));
      }
      // Flat ends: a fan across the section.
      for (const [e, s] of [[e0, -1], [e1, 1]]) {
        const mid = [0, 0, 0], n = [0, 0, 0];
        mid[A] = (a0 + a1) / 2; mid[C] = (c0 + c1) / 2; mid[axis] = e; n[axis] = s;
        for (let i = 0; i < 8; i++) {
          const r = vert(ring[i], e), q = vert(ring[(i + 1) % 8], e);
          tri([r[0], n], [q[0], n], [mid, n]);
        }
      }
    },
    /** An upright slab between two points, `half` thick each side. */
    beam(ax, az, bx, bz, y0, y1, half) {
      cur = [-1, -1];
      const l = Math.hypot(bx - ax, bz - az) || 1, tx = (bx - ax) / l, tz = (bz - az) / l, nx = -tz * half, nz = tx * half;
      const p = (e, s, y) => [(e ? bx : ax) + nx * s, y, (e ? bz : az) + nz * s];
      quad(p(0, 1, y0), p(1, 1, y0), p(1, 1, y1), p(0, 1, y1), [-tz, 0, tx]);
      quad(p(1, -1, y0), p(0, -1, y0), p(0, -1, y1), p(1, -1, y1), [tz, 0, -tx]);
      quad(p(1, 1, y0), p(1, -1, y0), p(1, -1, y1), p(1, 1, y1), [tx, 0, tz]);
      quad(p(0, -1, y0), p(0, 1, y0), p(0, 1, y1), p(0, -1, y1), [-tx, 0, -tz]);
      quad(p(0, 1, y1), p(1, 1, y1), p(1, -1, y1), p(0, -1, y1), [0, 1, 0]);
      quad(p(0, -1, y0), p(1, -1, y0), p(1, 1, y0), p(0, 1, y0), [0, -1, 0]);
    },
    /**
     * A slab edge round a building: the band, its top and its underside.
     * @param {{ p: number[], q: number[] }[]} ring `p` runs along the edge, `q` along the wall.
     * @param {(x: number, z: number) => number} col The column place of a point on the wall.
     * @param {(depth: number) => boolean} [skip] True leaves out the piece that `col` just placed; `depth` is its reach.
     */
    plate(ring, y0, y1, fl, col, skip) {
      ring.forEach((a, i) => {
        const b = ring[(i + 1) % ring.length], dx = b.p[0] - a.p[0], dz = b.p[1] - a.p[1], len = Math.hypot(dx, dz);
        // Short steps keep each piece with the room beside it.
        const n = Math.max(1, Math.ceil(len / 1.2)), m = (e, k, s) => a[e][k] + (b[e][k] - a[e][k]) * s / n;
        for (let s = 0; s < n; s++) {
          const [P, R, Q, S] = [['p', s], ['p', s + 1], ['q', s], ['q', s + 1]].map(([e, t]) => [m(e, 0, t), m(e, 1, t)]);
          cur = [col((Q[0] + S[0]) / 2, (Q[1] + S[1]) / 2), fl];
          if (skip?.(Math.hypot(P[0] - Q[0], P[1] - Q[1]))) continue;
          if (len > 0.01) quad([P[0], y0, P[1]], [R[0], y0, R[1]], [R[0], y1, R[1]], [P[0], y1, P[1]], [-dz / len, 0, dx / len]);
          quad([P[0], y1, P[1]], [R[0], y1, R[1]], [S[0], y1, S[1]], [Q[0], y1, Q[1]], [0, 1, 0]);
          quad([Q[0], y0, Q[1]], [S[0], y0, S[1]], [R[0], y0, R[1]], [P[0], y0, P[1]], [0, -1, 0]);
        }
      });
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

/**
 * A face of curved glass: how far the glass stands off the flat wall line.
 * `bow` is the swell at the middle; `ra` and `rb` round the two ends by an eighth turn.
 * `at` gives any other curve; `lo` starts the glass late.
 * @param {{ width: number, bend?: { bow?: number, ra?: number, rb?: number, lo?: number, at?: (u: number) => number } }} f @param {number} u
 */
export function bendAt(f, u) {
  const { bow = 0, ra = 0, rb = 0 } = f.bend ?? {}, t = u / f.width, v = f.width - u;
  const round = (r, d) => d < r ? Math.sqrt(Math.max(0, r * r - (r - d) ** 2)) - r : 0;
  return (f.bend?.at?.(u) ?? 0) + bow * 4 * t * (1 - t) + round(ra, u) + round(rb, v);
}
/** The stretch of a face that has glass: a rounded end stops where the next face takes over. */
export const bendSpan = f => [f.bend?.lo ?? (f.bend?.ra ?? 0) * (1 - Math.SQRT1_2), f.width - (f.bend?.rb ?? 0) * (1 - Math.SQRT1_2)];

// A box in a face's frame: u along it, y up, o out of it.
function faceBox(b, f, u0, u1, y0, y1, o0, o1, at, round = 0) {
  if (f.bend && !at) {
    const [lo, hi] = bendSpan(f), wide = u1 - u0;
    // A part at a rounded end moves in to where the glass stops.
    const a = Math.min(Math.max(u0, lo), hi - Math.min(wide, 0.1)), z = Math.max(Math.min(u1, hi), a + Math.min(wide, 0.1));
    if (u1 < lo - 0.2 || u0 > hi + 0.2 || z - a < 0.02) return;
    const n = Math.max(1, Math.ceil((z - a) / 0.25)), mid = (o0 + o1) / 2, half = Math.abs(o1 - o0) / 2;
    const p = u => {
      const k = (bendAt(f, u + 0.01) - bendAt(f, u - 0.01)) / 0.02, l = Math.hypot(1, k), o = bendAt(f, u) + mid / l, s = u - mid * k / l;
      return [f.origin.x + f.tangent.x * s + f.normal.x * o, f.origin.z + f.tangent.z * s + f.normal.z * o];
    };
    for (let i = 0; i < n; i++) { const q = p(a + (z - a) * i / n), r = p(a + (z - a) * (i + 1) / n); b.beam(q[0], q[1], r[0], r[1], y0, y1, half); }
    return;
  }
  const p = (u, o) => f.origin.clone().addScaledVector(f.tangent, u).addScaledVector(f.normal, o);
  const a = p(u0, o0), c = p(u1, o1);
  // A rounded box keeps its long edges along the face, so column joints show no groove.
  if (round > 0) b.bevelBox(a.x, y0, a.z, c.x, y1, c.z, at, Math.abs(f.tangent.x) > 0.5 ? 0 : 2, round);
  else b.box(a.x, y0, a.z, c.x, y1, c.z, at);
}
// The slab line split by column, so each piece knows the rooms by it.
// Faces at right angles sit 4 mm apart, so corner overlaps never share a plane.
function slabRun(b, f, fl, u0, u1, y, o0, o1) {
  // The column place of a point, kept inside the face's columns.
  const along = (x, z) => f.col0 + Math.min(f.cols.length, Math.max(0, ((x - f.origin.x) * f.tangent.x + (z - f.origin.z) * f.tangent.z) / f.pitch));
  y += (Math.round(f.rotY / (Math.PI / 2)) & 1) * 0.004;
  for (let c = 0; c < f.cols.length; c++) {
    const a = Math.max(u0, c === 0 ? -9 : c * f.pitch), z = Math.min(u1, c === f.cols.length - 1 ? f.width + 9 : (c + 1) * f.pitch);
    if (z > a) faceBox(b, f, a, z, y - 0.12, y + 0.13, o0, o1, [f.col0 + c, fl, along], 0.035);
  }
}

// Prop colours: terracotta, leaf, dark leaf, wood, black metal, white, fabrics.
const DECOR = { pot: 0x8a4a32, pot2: 0xc9c4ba, leaf: 0x35502c, leaf2: 0x24391f, leaf3: 0x4a6a30, bark: 0x4a3a2a, teak: 0x8a6440, wood: 0x6b4a30, iron: 0x1c1e20, white: 0xd8d6d0, bin: 0x3b4a5a, cloth: [0xb84a3a, 0x3a5a8a, 0xd8c48a, 0x6a8a5a, 0xe0e0dc] };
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
  float tw = aPhase < 0.0 ? 1.0 : 0.68 + 0.32 * sin(uRoomT * 0.9 + aPhase * 17.0);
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
void main() {
  vec3 w = (modelMatrix * vec4(position, 1.0)).xyz, to = cameraPosition - w;
  vec3 right = normalize(vec3(to.z, 0.0, -to.x));
  vOff = aOff;
  vFc = aCell;
  gl_Position = projectionMatrix * viewMatrix * vec4(w + right * aOff.x + vec3(0.0, aOff.y, 0.0), 1.0);
}`;
// Dark against the lit room, with its light caught along the edge.
const FOLK_FS = /* glsl */`
varying vec2 vOff;
varying vec3 vFc;
${FOLK_GLSL}
void main() {
  float px = max(length(fwidth(vOff)) * 0.5, 0.0015);
  vec2 f = rmFolk(floor(vFc.x + 0.5), vec2(vOff.x * vFc.y, vOff.y), px);
  float a = max(smoothstep(px, -px, f.x), smoothstep(0.1, 0.4, f.y));
  if (a < 0.02) discard;
  // Near black, with one thin lit edge, stronger at the head and shoulders.
  vec3 c = mix(vec3(0.004, 0.0045, 0.006), vec3(0.01, 0.007, 0.006), vFc.z);
  c += vec3(0.075, 0.045, 0.022) * smoothstep(-0.02, -0.006, f.x) * smoothstep(0.5, 1.7, vOff.y) + vec3(2.4, 1.5, 0.7) * f.y;
  gl_FragColor = vec4(c, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/**
 * Props on the balconies, chosen per balcony by seed.
 * Two meshes: props in one draw, string lights in one more.
 * @param {(o: any) => any} keep
 * @param {any[]} balconies From the tower: at (slab top, mid-depth), normal, width.
 * @param {number} seed
 * @param {any[]} [shops] @param {any[]} [roofs] @param {any[]} [gear]
 * @param {{ cols: number, floors: number, lamps: Float32Array } | null} [grid] Takes each balcony's lamp light, a cell a window.
 */
export function balconyDecor(keep, balconies, seed, shops = [], roofs = [], gear = [], grid = null) {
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
  // A cloth canopy: ten panels that sag between their ribs, with a short valance.
  const canopy = (b, u, o, y, R, rise, hexA, hexB) => {
    const n = b.normal, t = new Vector3(n.z, 0, -n.x), N = 10;
    const at = (a, k, dy) => b.at.clone().addScaledVector(t, u + Math.cos(a) * R * k).addScaledVector(n, o + Math.sin(a) * R * k).setY(b.at.y + y + dy);
    const tri = (p, q, w, hex, k) => {
      const nn = q.clone().sub(p).cross(w.clone().sub(p)).normalize();
      if (nn.y < 0) nn.negate();
      C.set(hex).multiplyScalar(k);
      const i = P.pos.length / 3;
      for (const v of [p, q, w]) P.pos.push(v.x, v.y, v.z), P.nor.push(nn.x, nn.y, nn.z), P.col.push(C.r, C.g, C.b);
      P.idx.push(i, i + 1, i + 2, i, i + 2, i + 1);
    };
    const tone = Math.PI / N;
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2, z = (i + 1) / N * Math.PI * 2, m = a + tone, hex = i & 1 ? hexA : hexB, k = 0.82 + 0.18 * Math.sin(m);
      const top = at(0, 0, rise), a1 = at(a, 0.55, rise * 0.52), z1 = at(z, 0.55, rise * 0.52), a2 = at(a, 1, 0), z2 = at(z, 1, 0), m2 = at(m, 0.93, 0.035);
      tri(top, a1, z1, hex, k); tri(a1, a2, m2, hex, k); tri(a1, m2, z1, hex, k); tri(z1, m2, z2, hex, k);
      // The valance hangs from the rim.
      const a3 = at(a, 0.99, -0.1), z3 = at(z, 0.99, -0.1), m3 = at(m, 0.92, -0.08);
      tri(a2, a3, m2, hex, k * 0.8); tri(a3, m3, m2, hex, k * 0.8); tri(m2, m3, z3, hex, k * 0.8); tri(m2, z3, z2, hex, k * 0.8);
      rod(b, [u, o, y + rise * 0.55], [u + Math.cos(a) * R * 0.97, o + Math.sin(a) * R * 0.97, y - 0.01], 0.007, DECOR.teak);
    }
    rod(b, [u, o, y + rise - 0.02], [u, o, y + rise + 0.08], 0.018, DECOR.teak);
  };
  // A turned shape on an upright axis: [radius, height] from foot to top.
  // pleat folds its wall into ridges.
  const lathe = (T, b, u, o, y, profile, hex, k = 1, N = 8, pleat = 0) => {
    const n = b.normal, t = new Vector3(n.z, 0, -n.x), at = b.at.clone().addScaledVector(t, u).addScaledVector(n, o).setY(b.at.y + y), i = T.pos.length / 3, M = profile.length;
    profile.forEach(([R, h], j) => {
      const [r0, h0] = profile[Math.max(0, j - 1)], [r1, h1] = profile[Math.min(M - 1, j + 1)], len = Math.hypot(r1 - r0, h1 - h0) || 1;
      for (let s = 0; s < N; s++) {
        const a = s / N * Math.PI * 2, out = s & 1 ? 1 - pleat : 1, x = Math.cos(a), z = Math.sin(a);
        C.set(hex).multiplyScalar(k * (s & 1 ? 1 - pleat * 0.9 : 1));
        T.pos.push(at.x + x * R * out, at.y + h, at.z + z * R * out); T.nor.push(x * (h1 - h0) / len, (r0 - r1) / len, z * (h1 - h0) / len); T.col.push(C.r, C.g, C.b);
        if (j) { const p = i + (j - 1) * N + s, q = i + (j - 1) * N + (s + 1) % N; T.idx.push(p, p + N, q + N, p, q + N, q); }
      }
    });
  };
  // A furled canopy: soft folds that hang slim from the top, tied low, loose at the hem.
  const furl = (b, u, o, hex) => {
    const n = b.normal, t = new Vector3(n.z, 0, -n.x), at = b.at.clone().addScaledVector(t, u).addScaledVector(n, o), N = 32, i0 = P.pos.length / 3, turn = r() * 6.28;
    // Height, radius, depth of the folds.
    const rows = [[0.98, 0.085, 0.34], [1.0, 0.1, 0.32], [1.14, 0.098, 0.26], [1.27, 0.082, 0.16], [1.33, 0.062, 0.06], [1.37, 0.062, 0.06], [1.44, 0.08, 0.14], [1.6, 0.08, 0.2], [1.8, 0.066, 0.18], [2.0, 0.047, 0.12], [2.13, 0.031, 0.05], [2.17, 0.02, 0]];
    const R = (j, a) => { const [h, q, k] = rows[j], s = a * 8 + turn + h * 1.3; return q * (1 + k * (0.75 * Math.cos(s) + 0.25 * Math.cos(a * 3 + turn * 2))); };
    const put = (j, a) => [Math.cos(a) * R(j, a), rows[j][0] - (j ? 0 : 0.045 * Math.cos(a * 8 + turn)), Math.sin(a) * R(j, a)];
    rows.forEach((row, j) => {
      for (let s = 0; s < N; s++) {
        const a = s / N * Math.PI * 2, e = 0.05, p = put(j, a), q = put(j, a + e), m = put(j, a - e), hi = put(Math.min(rows.length - 1, j + 1), a), lo = put(Math.max(0, j - 1), a);
        const nn = new Vector3(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]).cross(new Vector3(q[0] - m[0], q[1] - m[1], q[2] - m[2])).normalize();
        // The valleys between the folds lie in their own shade.
        const dark = 1 - row[2] * 1.5 * (0.5 - 0.5 * Math.cos(a * 8 + turn + row[0] * 1.3));
        C.set(hex).multiplyScalar(dark);
        P.pos.push(at.x + p[0], at.y + p[1], at.z + p[2]); P.nor.push(nn.x, nn.y, nn.z); P.col.push(C.r, C.g, C.b);
        if (j) { const c = i0 + (j - 1) * N + s, d = i0 + (j - 1) * N + (s + 1) % N; P.idx.push(c, c + N, d + N, c, d + N, d); }
      }
    });
    // The tie, the crown, the finial.
    lathe(P, b, u, o, 1.335, [[0.066, 0], [0.069, 0.015], [0.066, 0.03]], 0xe8e2d4, 0.8, 16);
    lathe(P, b, u, o, 2.15, [[0.032, 0], [0.026, 0.03], [0.012, 0.045], [0.022, 0.065], [0.018, 0.09], [0.003, 0.105]], DECOR.teak, 1, 10);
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
    // Four thin posts, a peaked lid, a candle with its flame.
    for (const a of [-0.052, 0.052]) for (const d of [-0.052, 0.052]) rod(b, [u + a, o + d, y + 0.03], [u + a, o + d, y + 0.2], 0.005, DECOR.iron);
    lathe(P, b, u, o, y + 0.23, [[0.062, 0], [0.03, 0.035], [0.012, 0.05]], DECOR.iron, 1, 8);
    lathe(P, b, u, o, y + 0.03, [[0.026, 0], [0.026, 0.07], [0.002, 0.072]], 0xe8dcc4, 0.9, 8);
    const hex = pick([0xffb060, 0xffc27a]);
    lathe(B, b, u, o, y + 0.1, [[0.003, 0], [0.013, 0.016], [0.009, 0.036], [0.001, 0.06]], hex, 4, 6);
    glint(b, u, o, y + 0.13, hex, 0.3);
  };
  const pick = a => a[Math.floor(r() * a.length)];
  // A bulb: a small lit box, and a halo point that blooms.
  const G = { pos: [], col: [], size: [], phase: [] };
  const bulb = (b, u, o, y, hex, rad, phase = -1) => {
    // A round lamp with a neck; the smallest are plain beads.
    if (rad < 0.015) lathe(B, b, u, o, y, [[0.001, -rad * 0.7], [rad * 0.7, 0], [0.001, rad * 0.7]], hex, 3, 5);
    else lathe(B, b, u, o, y, [[0.001, -rad * 0.75], [rad * 0.52, -rad * 0.52], [rad * 0.74, 0], [rad * 0.5, rad * 0.55], [rad * 0.2, rad * 0.85]], hex, 3, 8);
    glint(b, u, o, y, hex, rad * 9, phase);
  };
  // The soft light round a lamp.
  const glint = (b, u, o, y, hex, size, phase = -1) => {
    const n = b.normal, t = new Vector3(n.z, 0, -n.x), at = b.at.clone().addScaledVector(t, u).addScaledVector(n, o).setY(b.at.y + y);
    C.set(hex).multiplyScalar(1.4);
    G.pos.push(at.x, at.y, at.z); G.col.push(C.r, C.g, C.b); G.size.push(size); G.phase.push(phase);
  };
  // A wire between two points, hanging by its own weight, with a lamp every step.
  // sag is its drop at the middle; phase(i) lets lamps breathe.
  const swag = (b, a, z, sag, step, rad, colour, phase = () => -1, wire = true) => {
    const len = Math.hypot(z[0] - a[0], z[1] - a[1], z[2] - a[2]) + sag * sag * 2, n = Math.max(3, Math.round(len / step));
    // A slack wire hangs steeper near its ends.
    const c = 1 + sag * 2, dip = t => sag * (Math.cosh(c) - Math.cosh(c * (2 * t - 1))) / (Math.cosh(c) - 1);
    const at = t => [a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t, a[2] + (z[2] - a[2]) * t - dip(t)];
    for (let i = 0; i <= n; i++) { const q = at(i / n); bulb(b, q[0], q[1], q[2] - rad, colour(i), rad, phase(i)); }
    if (wire) for (let i = 0; i < 8; i++) rod(b, at(i / 8), at((i + 1) / 8), 0.004, DECOR.iron);
  };
  // What a home hangs out: its colours, then its way of breathing.
  const hues = () => {
    const pickHue = hueOf();
    return i => pickHue(Math.abs(i));
  };
  const hueOf = () => {
    const v = r(), one = h => () => h;
    if (v < 0.58) return one(pick([0xffc27a, 0xffb060, 0xffd9a0, 0xffa050]));
    if (v < 0.7) return one(pick([0xe8f0ff, 0xbfe0ff]));
    if (v < 0.8) return one(pick([0xff5a6a, 0xff7ab0, 0x5ad0ff, 0x7aff9a, 0xb07aff]));
    if (v < 0.9) return i => PARTY[i % PARTY.length];
    const two = pick([[0xff4a3a, 0x3adf6a], [0xffc27a, 0xff7ab0], [0x5ad0ff, 0xe8f0ff]]);
    return i => two[i % 2];
  };
  const breath = () => { const v = r(), p = r() * 2; return v < 0.5 ? () => -1 : v < 0.75 ? () => r() * 2 : i => p + i * 0.02; };
  const LIGHTS = {
    // One to four spans between hooks, each with its own slack, over part of the width.
    swags(b, w) {
      const part = 0.45 + r() * 0.55, u0 = -w / 2 + 0.1 + r() * (1 - part) * w, u1 = Math.min(w / 2 - 0.1, u0 + part * w);
      const high = r() < 0.6 ? 2.5 : 1.12, spans = 1 + Math.floor(r() * Math.min(4, (u1 - u0) / 0.9)), big = r() < 0.55, c = hues(), ph = breath(), tight = r();
      const o = 0.55 + r() * 0.13, step = big ? 0.3 + r() * 0.3 : 0.1 + r() * 0.08, rad = big ? 0.026 + r() * 0.03 : 0.011;
      for (let k = 0; k < spans; k++) {
        const a = u0 + (u1 - u0) * k / spans, z = u0 + (u1 - u0) * (k + 1) / spans;
        swag(b, [a, o, high], [z, o, high], (0.03 + tight * 0.42) * (0.6 + r() * 0.8) * Math.min(1, (z - a) / 1.6), step, rad, c, ph);
      }
    },
    // From the ceiling by the door down to the rail.
    cross(b, w) {
      const c = hues(), ph = breath(), s = r() < 0.5 ? -1 : 1, n = 1 + Math.floor(r() * 3);
      for (let k = 0; k < n; k++) swag(b, [s * (w / 2 - 0.15 - k * 0.5), -0.6, 2.5], [-s * (w / 2 - 0.2) * (1 - k * 0.45), 0.68, 1.12 + k * 0.1], 0.08 + r() * 0.3, 0.26 + r() * 0.15, 0.022 + r() * 0.02, c, ph);
    },
    // Wound round the rail, loop after loop.
    wound(b, w) {
      const c = hues(), ph = breath(), part = 0.4 + r() * 0.6, s = r() < 0.5 ? -1 : 1, n = Math.round(part * w / 0.07);
      for (let i = 0; i < n; i++) bulb(b, s * (w / 2 - 0.1 - i * 0.07), 0.7 + 0.045 * Math.cos(i * 0.75), 1.1 + 0.05 * Math.sin(i * 0.75), c(i), 0.01, ph(i));
    },
    // Threads of different length down from the slab above.
    icicles(b, w) {
      const c = hues(), ph = breath(), part = 0.35 + r() * 0.6, u0 = -w / 2 + 0.1 + r() * (1 - part) * w;
      for (let u = u0; u < u0 + part * w - 0.15; u += 0.16 + r() * 0.1) { const len = 0.12 + r() * r() * 1.1; for (let y = 0; y < len; y += 0.09) bulb(b, u, 0.66, 2.5 - y, c(Math.round(u * 9)), 0.01, ph(Math.round(u * 7 + y * 9))); }
    },
    // An LED strip: under the rail, along the slab above, or up one side.
    strip(b, w) {
      const hex = pick([0xffb060, 0xffd9a0, 0xe8f0ff, 0xff3ac0, 0x3a6aff, 0x9a4aff, 0x2affd0, 0xff3a2a]), v = r(), p = r() < 0.4 ? r() * 2 : -1;
      const part = 0.5 + r() * 0.5, u0 = -w / 2 + 0.08, u1 = u0 + (w - 0.16) * part;
      if (v < 0.4) box(B, b, u0, u1, 0.66, 0.68, 1.0, 1.02, hex, 1.6);
      else if (v < 0.8) box(B, b, u0, u1, 0.6, 0.63, 2.5, 2.52, hex, 1.6);
      else box(B, b, u0, u0 + 0.02, 0.5, 0.52, 0.1, 2.4, hex, 1.6);
      // Its soft light on the edge it runs along.
      if (v < 0.8) for (let u = u0 + 0.2; u < u1; u += 0.4) { const n = G.size.length; bulb(b, u, 0.66, v < 0.4 ? 1.01 : 2.51, hex, 0.008, p); G.size[n] = 0.55; for (let k = 0; k < 3; k++) G.col[n * 3 + k] *= 0.12; }
    },
    // Fixtures the building fitted: bowls under the slab, or a bulkhead by the door.
    fixture(b, w) {
      const hex = pick([0xffc27a, 0xffd9a0, 0xfff0d8]), n = Math.max(1, Math.round(w / 2.4));
      for (let k = 0; k < n; k++) { const u = -w / 2 + (k + 0.5) * w / n; lathe(P, b, u, 0, 2.47, [[0.115, 0], [0.12, 0.03], [0.1, 0.06]], DECOR.iron, 1, 14); lathe(B, b, u, 0, 2.43, [[0.001, 0], [0.05, 0.008], [0.085, 0.025], [0.1, 0.045]], hex, 2.2, 14); glint(b, u, 0, 2.43, hex, 0.5); }
    },
  };
  // How often each kind hangs out there.
  const HANG = ['swags', 'swags', 'swags', 'swags', 'cross', 'cross', 'wound', 'icicles', 'strip', 'strip', 'fixture', 'fixture', 'fixture'];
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
      lathe(P, b, u, 0, 0, [[0.25, 0], [0.25, 0.05], [0.06, 0.075], [0.035, 0.3]], DECOR.iron, 1, 14);
      rod(b, [u, 0, 0.05], [u, 0, 2.2], 0.022, DECOR.teak);
      const hex = pick(DECOR.cloth);
      if (r() < 0.7) canopy(b, u, 0, 1.95, 0.76, 0.34, hex, r() < 0.6 ? 0xe8e2d4 : hex);
      else furl(b, u, 0, hex);
      box(P, b, u - 0.32, u + 0.32, -0.2, 0.42, 0.68, 0.72, DECOR.teak);
      rod(b, [u + 0.12, 0.2, 0.72], [u + 0.12, 0.2, 0.98], 0.035, 0x1d3a24);
      for (const d of [-0.2, -0.06]) rod(b, [u + d, 0.3, 0.72], [u + d, 0.3, 0.86], 0.022, 0xb8c4c8);
      chair(b, u + 0.72, -0.2, DECOR.teak);
    },
    hanging(b, u) {
      // Plants that hang from the slab above, and trail.
      // One to three pots, at uneven places and drops, each with its own trail.
      const n = 1 + (r() < 0.6 ? 1 : 0) + (r() < 0.3 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const d = (i - (n - 1) / 2) * 0.5 + (r() - 0.5) * 0.18, y = 1.45 + r() * 0.85, s = 0.8 + r() * 0.5, o = 0.3 + r() * 0.2;
        // Two ropes hold a pot; one rope holds a small one.
        rod(b, [u + d - 0.08 * s, o, y - 0.02], [u + d, o, 2.74], 0.006, DECOR.iron);
        if (s > 1) rod(b, [u + d + 0.08 * s, o, y - 0.02], [u + d, o, 2.74], 0.006, DECOR.iron);
        box(P, b, u + d - 0.1 * s, u + d + 0.1 * s, o - 0.11, o + 0.11, y - 0.17 * s, y, pick([DECOR.pot, DECOR.pot2]));
        ball(b, u + d, o, y + 0.05, 0.14 + r() * 0.1, leaf());
        // Some trail long, some barely.
        const tr = 2 + Math.floor(r() * 4), len = 0.2 + r() * r() * 1.1;
        for (let k = 0; k < tr; k++) rod(b, [u + d + (k - tr / 2) * 0.05, o + 0.07, y], [u + d + (k - tr / 2) * 0.09, o + 0.12, y - len * (0.5 + r() * 0.5)], 0.016, leaf());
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
  // The room each kind takes to its left and right, in metres.
  const SIZE = { plant: [0.46, 0.5], tree: [0.5, 0.52], planters: [0.55, 0.55], chairs: [0.75, 0.75], lounge: [0.82, 0.82], bike: [0.88, 0.88], egg: [0.48, 0.55], parasol: [0.78, 0.97], hanging: [0.62, 0.62], board: [0.3, 0.3], laundry: [0.62, 0.62], grill: [0.32, 0.32], bins: [0.32, 0.77], herbs: [0.52, 0.52] };
  // Places along a balcony: each thing gets its own width, and the rest is left as gaps.
  const places = (kinds, lo, hi, avoid = new Set()) => {
    const want = Math.min(3, Math.max(1, Math.floor((hi - lo) / 1.8))), got = [];
    let left = hi - lo;
    for (let k = 0; k < want * 4 && got.length < want; k++) {
      const name = pick(kinds), [a, z] = SIZE[name];
      if (a + z > left || name !== 'hanging' && got.includes(name) && r() < 0.8 || avoid.has(name) && r() < 0.85) continue;
      got.push(name);
      left -= a + z;
    }
    const gaps = got.map(() => 0.2 + r()), sum = gaps.reduce((a, g) => a + g, 0.2 + r());
    let x = lo;
    return got.map((name, i) => {
      const gap = gaps[i] / sum * left, [a, z] = SIZE[name], u = x + gap + a;
      x = u + z;
      return { name, u };
    });
  };
  // Light on what stands here: from the glass behind it, and from the lamps beside it.
  const aRoom = [], aLamp = [];
  // What each balcony took, so the next ones differ.
  const mem = [];
  const shine = (b, p0, g0) => {
    for (let i = aRoom.length / 3; i < p0; i++) aRoom.push(-1, 0, 0), aLamp.push(0, 0, 0);
    const n = b.normal, t = new Vector3(n.z, 0, -n.x), all = G.size.length - g0, step = Math.max(1, Math.ceil(all / 10)), lamps = [];
    // A long string counts as ten lamps at most.
    // Wall and overhead lamps light the balcony; lamps lower down barely do.
    for (let j = g0 + (step >> 1); j < G.size.length; j += step) { const k = Math.min(1.2, G.size[j] * 1.6) * Math.min(step, 8) * 0.12 * (G.pos[j * 3 + 1] - b.at.y > 1.85 ? 1 : 0.1); lamps.push([G.pos[j * 3], G.pos[j * 3 + 1], G.pos[j * 3 + 2], G.col[j * 3] * k, G.col[j * 3 + 1] * k, G.col[j * 3 + 2] * k]); }
    for (let i = p0; i < P.pos.length / 3; i++) {
      const x = P.pos[i * 3], y = P.pos[i * 3 + 1], z = P.pos[i * 3 + 2], nx = P.nor[i * 3], ny = P.nor[i * 3 + 1], nz = P.nor[i * 3 + 2];
      if (b.face >= 0) {
        const u = (x - b.at.x) * t.x + (z - b.at.z) * t.z, o = (x - b.at.x) * n.x + (z - b.at.z) * n.z, w = Math.max(0, 0.42 - 0.58 * (nx * n.x + nz * n.z));
        aRoom.push(b.col0 + Math.min(b.cols - 0.5, Math.max(0.5, (b.mid + u) / b.pitch)), b.floor, 0.5 * w * Math.exp(-Math.max(0, o + 0.7) * 0.45));
      } else aRoom.push(-1, 0, 0);
      let R = 0, g = 0, B2 = 0;
      for (const l of lamps) {
        const dx = l[0] - x, dy = l[1] - y, dz = l[2] - z, d2 = dx * dx + dy * dy + dz * dz, k = Math.max(0, 0.35 + 0.65 * (dx * nx + dy * ny + dz * nz) / Math.sqrt(d2 + 1e-4)) / (d2 + 0.12);
        R += l[3] * k; g += l[4] * k; B2 += l[5] * k;
      }
      const m = 1 / (1 + Math.max(R, g, B2) * 0.6);
      aLamp.push(R * m, g * m, B2 * m);
    }
    // The slabs take the same lamps, a cell a window.
    if (grid && b.face >= 0) for (const l of lamps) {
      const c = b.col0 + Math.min(b.cols - 1, Math.max(0, Math.floor((b.mid + (l[0] - b.at.x) * t.x + (l[2] - b.at.z) * t.z) / b.pitch)));
      for (let k = 0; k < 3; k++) grid.lamps[(b.floor * grid.cols + c) * 4 + k] += l[3 + k];
    }
  };
  const KINDS = ['plant', 'plant', 'tree', 'planters', 'chairs', 'chairs', 'lounge', 'herbs', 'bike', 'bike', 'laundry', 'grill', 'bins', 'egg', 'parasol', 'hanging', 'hanging', 'board'];
  // Who stands out here: most look at the city; the sad and the glad too.
  const WHO = ['stand', 'phone', 'brood', 'brood', 'brood', 'brood', 'drink', 'drink', 'drink', 'smoke', 'smoke', 'smoke', 'smoke', 'old', 'embrace', 'kiss', 'fries', 'parent', 'baby', 'guitar', 'scroll', 'grief', 'dance', 'propose', 'read', 'argue'];
  const PETS = ['catSit', 'catWalk', 'catLoaf', 'catLoaf', 'dog'];
  const NOOK = ['plant', 'tree', 'chairs', 'lounge', 'grill', 'bins', 'bike'];
  // Shop signs in small tubes of light: a cup, or a ring with sprinkles.
  for (const b of shops) {
    if (b.type === 4) {
      for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; bulb(b, Math.cos(a) * 0.4, 0.3, 2.95 + Math.sin(a) * 0.4, 0xff6aa8, 0.035); }
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; bulb(b, Math.cos(a) * 0.19, 0.3, 2.95 + Math.sin(a) * 0.19, 0xffd0a0, 0.028); }
    } else if (b.type === 1) {
      const line = (x0, y0, x1, y1) => { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 0.07)); for (let i = 0; i <= n; i++) bulb(b, x0 + (x1 - x0) * i / n, 0.3, y0 + (y1 - y0) * i / n, 0xffc27a, 0.03); };
      line(-0.3, 3.05, 0.3, 3.05); line(-0.3, 3.05, -0.22, 2.62); line(0.3, 3.05, 0.22, 2.62); line(-0.22, 2.62, 0.22, 2.62);
      line(0.3, 2.98, 0.44, 2.92); line(0.44, 2.92, 0.42, 2.8); line(0.42, 2.8, 0.27, 2.76);
      for (const x of [-0.13, 0.1]) line(x, 3.15, x + 0.04, 3.32);
    }
  }
  // Wall lamps draw from their own numbers.
  const lr = rng(seed * 29 + 3), lamped = new Set();
  for (let b of balconies) {
    const p0 = P.pos.length / 3, g0 = G.size.length;
    // A wall lamp by the door, on about one in eight.
    // No lamp hangs within three floors of another in its column.
    const post = f => `${b.face}/${b.col}/${f}`, close = [-3, -2, -1, 1, 2, 3].some(d => lamped.has(post(b.floor + d)));
    if (b.face >= 0 && lr() < 0.15 && !close) {
      lamped.add(post(b.floor));
      const u = (b.width / 2 - 0.5 - lr() * 0.25) * (lr() < 0.5 ? -1 : 1), y = 1.88 + lr() * 0.16, kind = Math.floor(lr() * 3);
      const warm = [0xffb060, 0xffc27a, 0xffd9a0][Math.floor(lr() * 3)], lit = lr() < 0.6;
      if (kind === 0) {
        // An iron arm, a bell shade, and the lamp under it.
        box(P, b, u - 0.035, u + 0.035, -0.69, -0.675, y + 0.04, y + 0.18, DECOR.iron);
        rod(b, [u, -0.68, y + 0.13], [u, -0.53, y + 0.15], 0.01, DECOR.iron);
        lathe(P, b, u, -0.53, y, [[0.1, 0], [0.085, 0.04], [0.045, 0.1], [0.018, 0.15]], DECOR.iron, 1, 12);
        if (lit) bulb(b, u, -0.53, y, warm, 0.05);
      } else if (kind === 1) {
        // A slim tube that shines up and down the wall.
        lathe(P, b, u, -0.62, y - 0.1, [[0.045, 0], [0.045, 0.24]], DECOR.iron, 1, 12);
        if (lit) { bulb(b, u, -0.62, y - 0.1, warm, 0.035); bulb(b, u, -0.62, y + 0.14, warm, 0.035); }
      } else {
        // A small box lamp flat on the wall.
        box(P, b, u - 0.11, u + 0.11, -0.69, -0.62, y - 0.05, y + 0.05, DECOR.iron);
        if (lit) for (const d of [-0.05, 0.05]) bulb(b, u + d, -0.61, y - 0.02, warm, 0.03);
      }
    }
    // Figures pick from their own numbers, so the props keep their places.
    const v = rng(Math.round(b.at.x * 31 + b.at.y * 57 + b.at.z * 91) + seed * 1009), gift = b.free ?? 0, many = b.face < 0 ? 1.6 : b.width - 1.2 - gift;
    if (v() < 0.16) { const who = WHO[Math.floor(v() * WHO.length)]; folk(b, who, (v() - 0.5) * many + gift / 2, who === 'brood' ? 0.6 : 0.3); }
    if (v() < 0.06) folk(b, PETS[Math.floor(v() * PETS.length)], (v() - 0.5) * many + gift / 2, 0.45);
    // About one balcony in five stands bare.
    if (r() < 0.2) { shine(b, p0, g0); continue; }
    // A corner nook takes a square frame, square to the tower.
    if (b.face < 0) b = { ...b, normal: new Vector3(Math.sign(b.normal.x) || 1, 0, 0) };
    const half = b.width / 2 - 0.2;
    // Neighbours beside and below keep their things to themselves.
    const near = new Set(mem.filter(m => m.face === b.face && (m.floor === b.floor && Math.abs(m.mid - b.mid) < b.width / 2 + 3 || m.floor === b.floor - 1 && Math.abs(m.mid - b.mid) < 2.5)).flatMap(m => m.names));
    const set = places(b.face < 0 ? NOOK : KINDS, -half + (b.free ?? 0), half, near);
    mem.push({ face: b.face, floor: b.floor, mid: b.mid ?? 0, names: set.map(x => x.name) });
    for (const { name, u } of set) {
      if (name === 'planters') PROPS.planters(b, u, 1.1);
      else PROPS[name](b, u);
    }
    // Lights on about two balconies in five.
    if (b.face >= 0 && r() < 0.4) LIGHTS[pick(HANG)](b, b.width);
    shine(b, p0, g0);
  }
  // The roofs: every lamp goes on this list, and lights the deck, the walls and the gear.
  const pRoof = P.pos.length / 3, roofLamps = [];
  for (let i = aRoom.length / 3; i < pRoof; i++) aRoom.push(-1, 0, 0), aLamp.push(0, 0, 0);
  // up: the share of light that leaves the lamp upward.
  const roofLamp = (b, u, o, y, hex, k, up = 0.25) => {
    const n = b.normal, c = new Color(hex);
    roofLamps.push({ x: b.at.x + n.z * u + n.x * o, y: b.at.y + y, z: b.at.z - n.x * u + n.z * o, r: c.r * k, g: c.g * k, b: c.b * k, up });
  };
  // The roof terrace: trees, seats, a canopy of lights, and people at the rail.
  for (const b of roofs) {
    const gT = G.size.length, w = b.width, tree = (u, o, k) => {
      box(P, b, u - 0.45 * k, u + 0.45 * k, o - 0.45 * k, o + 0.45 * k, 0, 0.7 * k, pick([DECOR.pot2, DECOR.wood]));
      rod(b, [u, o, 0.6 * k], [u + 0.1, o, 2.3 * k], 0.05 * k, DECOR.bark);
      for (let i = 0; i < 6; i++) { const a = i * 2.4, q = i ? 0.5 * k : 0; ball(b, u + 0.1 + Math.cos(a) * q, o + Math.sin(a) * q, (2.5 + (i % 3) * 0.28) * k, (0.5 + r() * 0.2) * k, leaf()); }
      // Small lights up the crown of some.
      if (r() < 0.6) { const c = hues(); for (let i = 0; i < 26; i++) { const a = r() * 6.28, q = 0.85 * k * Math.sqrt(r()); bulb(b, u + 0.1 + Math.cos(a) * q, o + 0.5 * k + r() * 0.4, (2.1 + r() * 1.1) * k, c(i), 0.012, r() * 2); } }
    };
    for (let u = -w / 2 + 1; u < w / 2 - 0.5; u += 2.6 + r() * 2) tree(u, 0.1 - r() * 0.5, 0.85 + r() * 0.45);
    for (const u of [-w * 0.3, w * 0.05, w * 0.33]) PROPS[pick(['lounge', 'chairs', 'parasol', 'parasol', 'grill'])]({ ...b, at: b.at.clone().addScaledVector(b.normal, -1.6) }, u + r() - 0.5);
    for (let u = -w / 2 + 0.8; u < w / 2 - 1.6; u += 2.2) if (r() < 0.6) PROPS.planters(b, u + 0.6, 1.5);
    // A timber screen behind them, lit from its top: people stand dark on it.
    const teak = new Color(0xc98a4c);
    for (let u = -b.wall / 2; u < b.wall / 2 - 0.1; u += 0.2) {
      const near_ = 0.75 + 0.25 * Math.cos(u * 1.9), v = near_ * (0.85 + r() * 0.3);
      for (let k = 0; k < 8; k++) box(B, b, u, u + 0.15, -b.back + 0.1, -b.back + 0.16, k * 0.39, (k + 1) * 0.39, teak, v * (0.05 + 0.3 * Math.pow((k + 1) / 8, 2.2)));
    }
    // Poles at the rail carry the strings to the plant room.
    const n = Math.max(3, Math.round(w / 3.2)), c = hues(), ph = breath(), top = i => 2.9 + (i % 2) * 0.35;
    for (let i = 0; i <= n; i++) {
      const u = -w / 2 + 0.4 + (w - 0.8) * i / n;
      rod(b, [u, 0.5, 0], [u, 0.5, top(i)], 0.03, DECOR.iron);
      if (i < n) swag(b, [u, 0.5, top(i)], [-w / 2 + 0.4 + (w - 0.8) * (i + 1) / n, 0.5, top(i + 1)], 0.25 + r() * 0.45, 0.34, 0.035, c, ph);
      swag(b, [u, 0.5, top(i)], [u * 0.6, -b.back, 3.3], 0.3 + r() * 0.4, 0.42, 0.035, c, ph);
    }
    // One string lamp in eight lights the deck for its neighbours.
    for (let j = gT + 4; j < G.size.length; j += 8) roofLamps.push({ x: G.pos[j * 3], y: G.pos[j * 3 + 1], z: G.pos[j * 3 + 2], r: G.col[j * 3] * 0.35, g: G.col[j * 3 + 1] * 0.35, b: G.col[j * 3 + 2] * 0.35, up: 1 });
    const crowd = ['drink', 'drink', 'brood', 'embrace', 'phone', 'smoke', 'party', 'stand', 'argue', 'guitar', 'dance', 'kiss', 'stargazer', 'sax'];
    for (let i = 0, m = 5 + Math.floor(r() * 5); i < m; i++) folk(b, pick(crowd), (i + 0.5) / m * (w - 2) - w / 2 + 1 + (r() - 0.5), 0.35 - r() * 0.5);
  }
  // The service roof: an exit with its lamp, air units, ducts, and a window cleaner's crane.
  for (const b of gear) {
    const w = b.width, wall = -b.back, STEEL = 0x8b9396, warm = 0xffbe78;
    // A caged lamp on the wall, and the light it throws below.
    const lampAt = (u, y, hex, k) => {
      lathe(P, b, u, wall + 0.16, y + 0.07, [[0.1, 0], [0.09, 0.04], [0.03, 0.07]], DECOR.iron, 1, 10);
      bulb(b, u, wall + 0.16, y, hex, 0.07);
      glint(b, u, wall + 0.2, y, hex, 0.8 * k);
      roofLamp(b, u, wall + 0.34, y - 0.05, hex, 2.6 * k);
    };
    // Low path lights stand inside the rail.
    for (let u = -w / 2 + 1.2, i = 0; u < w / 2 - 0.8; u += 3.6, i++) {
      box(P, b, u - 0.045, u + 0.045, 0.36, 0.45, 0, 0.62, DECOR.iron);
      if (r() < 0.12) continue;
      box(B, b, u - 0.035, u + 0.035, 0.35, 0.36, 0.5, 0.57, new Color(warm), 1.5);
      glint(b, u, 0.33, 0.53, warm, 0.3);
      roofLamp(b, u, 0.2, 0.54, warm, 0.42, 0.05);
    }
    if (b.main) {
      // The exit: a frame, a door ajar with light behind it, a step, a rail.
      const u = (r() - 0.5) * b.wall * 0.4;
      box(P, b, u - 0.62, u + 0.62, wall, wall + 0.1, 0, 2.3, STEEL);
      box(B, b, u - 0.5, u + 0.5, wall + 0.1, wall + 0.11, 0.05, 2.15, new Color(0xffd9a0), 0.75);
      box(P, b, u - 0.5, u + 0.22, wall + 0.11, wall + 0.17, 0.05, 2.15, 0x6d3a2c);
      box(P, b, u - 0.8, u + 0.8, wall + 0.1, wall + 1.1, -0.02, 0.1, STEEL);
      for (const s of [-0.8, 0.8]) { rod(b, [u + s, wall + 1.05, 0], [u + s, wall + 1.05, 1.1], 0.025, STEEL); rod(b, [u + s, wall + 0.1, 1.1], [u + s, wall + 1.05, 1.1], 0.025, STEEL); }
      lampAt(u, 2.65, warm, 1.3);
      // Light from the stair falls out of the open door.
      roofLamp(b, u + 0.35, wall + 0.6, 1.3, 0xffd9a0, 0.9, 0.6);
      if (r() < 0.75) folk(b, pick(['smoke', 'phone', 'stand', 'brood']), u + 1.5, wall + 1.6);
      for (const s of [-1, 1]) if (Math.abs(u + s * b.wall * 0.36) < b.wall / 2) lampAt(u + s * b.wall * 0.36, 2.5, 0xdfe8ff, 0.7);
    } else lampAt(0, 2.5, warm, 0.9);
    // Air units: a case, dark grilles, a round fan on top.
    for (let u = -w / 2 + 1.4; u < w / 2 - 1.2; u += 2.5 + r() * 1.6) {
      if (b.back < 2 || r() < 0.2) continue;
      const o = -0.5 - r() * 0.4, h = 1 + r() * 0.5;
      box(P, b, u - 0.8, u + 0.8, o - 0.5, o + 0.5, 0.15, 0.15 + h, STEEL, 0.8 + r() * 0.3);
      for (let i = 0; i < 5; i++) box(P, b, u - 0.7, u + 0.7, o + 0.5, o + 0.52, 0.3 + i * h * 0.16, 0.36 + i * h * 0.16, DECOR.iron);
      lathe(P, b, u, o, 0.15 + h, [[0.42, 0], [0.44, 0.14], [0.36, 0.14], [0.34, 0.04], [0.001, 0.04]], DECOR.iron, 1, 16);
      for (const s of [-0.6, 0.6]) box(P, b, u + s - 0.06, u + s + 0.06, o - 0.45, o + 0.45, 0, 0.15, DECOR.iron);
      if (r() < 0.35) bulb(b, u + 0.7, o + 0.53, 0.1 + h, 0x58ff90, 0.012, r() * 2);
    }
    // A duct runs along the wall and turns up.
    const du = b.wall * 0.42;
    box(P, b, -du, du, wall + 0.12, wall + 0.5, 2.95, 3.3, STEEL, 0.9);
    box(P, b, du - 0.4, du, wall + 0.12, wall + 0.5, 0, 2.95, STEEL, 0.9);
    if (b.main && b.normal.z > 0) {
      // On the plant room: two big fans, a ladder, a mast with a slow red lamp.
      const mid = wall - b.deep / 2;
      for (const s of [-1, 1]) {
        lathe(P, b, s * b.wall * 0.24, mid, 3.5, [[1.15, 0], [1.15, 0.5], [1.3, 0.95], [1.16, 0.95], [1.0, 0.5], [0.001, 0.45]], STEEL, 1, 24);
        for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; rod(b, [s * b.wall * 0.24 - Math.cos(a) * 1.15, mid - Math.sin(a) * 1.15, 4.42], [s * b.wall * 0.24 + Math.cos(a) * 1.15, mid + Math.sin(a) * 1.15, 4.42], 0.025, DECOR.iron); }
      }
      rod(b, [0, mid, 3.5], [0, mid, 8.6], 0.05, STEEL);
      for (const [y, l] of [[6.2, 0.7], [7, 0.5], [7.7, 0.35]]) rod(b, [-l, mid, y], [l, mid, y], 0.018, STEEL);
      bulb(b, 0, mid, 8.7, 0xff2a1a, 0.09);
      glint(b, 0, mid, 8.7, 0xff2a1a, 1.8, 0.2);
      const lu = -b.wall * 0.44;
      // A work lamp on a short pole lights the fans.
      rod(b, [lu + 0.9, wall - 0.4, 3.5], [lu + 0.9, wall - 0.4, 5.6], 0.03, STEEL);
      bulb(b, lu + 0.9, wall - 0.5, 5.55, 0xdfe8ff, 0.05);
      roofLamp(b, lu + 0.9, wall - 0.7, 5.5, 0xdfe8ff, 2.2, 0.1);
      for (const s of [0, 0.42]) rod(b, [lu + s, wall + 0.2, 0], [lu + s, wall + 0.2, 4.4], 0.022, STEEL);
      for (let y = 0.3; y < 4.3; y += 0.32) rod(b, [lu, wall + 0.2, y], [lu + 0.42, wall + 0.2, y], 0.014, STEEL);
      // The cleaner's crane: a carriage on two tracks, an arm over the edge, a cradle below.
      const cu = w * (0.22 + r() * 0.14), PAINT = 0xd8a13a;
      for (const o of [-0.15, -1.15]) box(P, b, -w / 2 + 0.6, w / 2 - 0.6, o - 0.04, o + 0.04, 0, 0.08, STEEL);
      box(P, b, cu - 0.9, cu + 0.9, -1.35, 0.05, 0.12, 0.9, PAINT);
      box(P, b, cu - 0.3, cu + 0.3, -0.95, -0.35, 0.9, 2.5, PAINT, 0.85);
      rod(b, [cu, -1.9, 2.35], [cu, 2.1, 3.1], 0.11, PAINT);
      rod(b, [cu - 1.1, 2.1, 3.1], [cu + 1.1, 2.1, 3.1], 0.06, PAINT);
      for (const s of [-1.1, 1.1]) rod(b, [cu + s, 2.1, 3.1], [cu + s, 2.1, 0.4], 0.012, DECOR.iron);
      box(P, b, cu - 1.35, cu + 1.35, 1.8, 2.4, -0.6, -0.5, STEEL);
      for (const o of [1.8, 2.4]) for (const y of [0, 0.45]) rod(b, [cu - 1.35, o, y], [cu + 1.35, o, y], 0.02, STEEL);
      for (const s of [-1.35, 1.35]) for (const o of [1.8, 2.4]) rod(b, [cu + s, o, -0.55], [cu + s, o, 0.45], 0.02, STEEL);
      bulb(b, cu, -0.65, 2.58, 0xffa030, 0.05);
      glint(b, cu, -0.65, 2.6, 0xffa030, 0.9, 0.7);
    }
  }
  // The roof's own surfaces, in small tiles, so lamplight falls off softly over them.
  const tile = (q, nn, hex, k) => {
    const i = P.pos.length / 3;
    C.set(hex).multiplyScalar(k);
    for (const v of q) P.pos.push(v[0], v[1], v[2]), P.nor.push(nn[0], nn[1], nn[2]), P.col.push(C.r, C.g, C.b);
    P.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  for (const { cx, cz, w, d, pw, pd, y, high } of new Set([...roofs, ...gear].map(b => b.deck).filter(Boolean))) {
    if (high && r() < 0.6) {
      // A thin line of light runs inside the white crown.
      const f = { at: new Vector3(cx, y, cz), normal: new Vector3(0, 0, 1) }, led = new Color(r() < 0.6 ? 0xffc890 : 0xe8eeff), a = w * 0.46 - 0.17, c = d * 0.46 - 0.17;
      for (const q of [-1, 1]) {
        box(B, f, q * a - 0.015, q * a + 0.015, -c, c, 4.43, 4.48, led, 0.8);
        box(B, f, -a, a, q * c - 0.015, q * c + 0.015, 4.43, 4.48, led, 0.8);
        for (const v of [-0.66, 0, 0.66]) roofLamp(f, q * (a - 0.1), v * c, 4.4, led, 0.8, 0.4), roofLamp(f, v * a, q * (c - 0.1), 4.4, led, 0.8, 0.4);
      }
    }
    // Pavers on the deck and on the plant room.
    const floor = (x0, z0, x1, z1, h, skip) => {
      const nx = Math.round((x1 - x0) / 0.6), nz = Math.round((z1 - z0) / 0.6), sx = (x1 - x0) / nx, sz = (z1 - z0) / nz;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const x = x0 + i * sx, z = z0 + j * sz;
        if (skip && Math.abs(x + sx / 2 - cx) < pw / 2 - sx / 2 && Math.abs(z + sz / 2 - cz) < pd / 2 - sz / 2) continue;
        const g = 0.012;
        tile([[x + g, h, z + sz - g], [x + sx - g, h, z + sz - g], [x + sx - g, h, z + g], [x + g, h, z + g]], [0, 1, 0], 0x66686a, 0.75 + r() * 0.4);
      }
    };
    floor(cx - w / 2 + 0.1, cz - d / 2 + 0.1, cx + w / 2 - 0.1, cz + d / 2 - 0.1, y + 0.012, true);
    floor(cx - pw / 2, cz - pd / 2, cx + pw / 2, cz + pd / 2, y + 3.512, false);
    // Ribbed metal round the plant room.
    for (const [nx, nz, half, len] of [[0, 1, pd / 2, pw], [0, -1, pd / 2, pw], [1, 0, pw / 2, pd], [-1, 0, pw / 2, pd]]) {
      const n = Math.max(2, Math.round(len / 0.5)), e = half + 0.1;
      for (let i = 0; i < n; i++) for (let j = 0; j < 20; j++) {
        const u0 = -len / 2 - 0.1 + (len + 0.2) * i / n, u1 = -len / 2 - 0.1 + (len + 0.2) * (i + 1) / n, h0 = y + j * 0.175, at = (u, h) => [cx + nz * u + nx * e, h, cz - nx * u + nz * e];
        tile([at(u0, h0), at(u1, h0), at(u1, h0 + 0.175), at(u0, h0 + 0.175)], [nx, 0, nz], 0x7a8184, j & 1 ? 0.95 : 0.5);
      }
    }
  }
  for (let i = pRoof; i < P.pos.length / 3; i++) {
    const x = P.pos[i * 3], y = P.pos[i * 3 + 1], z = P.pos[i * 3 + 2], nx = P.nor[i * 3], ny = P.nor[i * 3 + 1], nz = P.nor[i * 3 + 2];
    let R = 0, g = 0, B2 = 0;
    for (const l of roofLamps) {
      const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > 144) continue;
      // The light reaches zero at twelve metres.
      const fade = 1 - d2 / 144, k = Math.max(0, 0.06 + 0.94 * (dx * nx + dy * ny + dz * nz) / Math.sqrt(d2 + 1e-4)) / (d2 + 0.3) * fade * fade * (dy < 0 ? l.up : 1);
      R += l.r * k; g += l.g * k; B2 += l.b * k;
    }
    const m = 1 / (1 + Math.max(R, g, B2) * 0.6);
    aRoom.push(-1, 0, 0);
    aLamp.push(R * m, g * m, B2 * m);
  }
  const make = (T, mat, name) => {
    const g = keep(new BufferGeometry());
    if (T === P) {
      for (let i = aRoom.length / 3; i < P.pos.length / 3; i++) aRoom.push(-1, 0, 0), aLamp.push(0, 0, 0);
      g.setAttribute('aRoom', new BufferAttribute(new Float32Array(aRoom), 3));
      g.setAttribute('aLamp', new BufferAttribute(new Float32Array(aLamp), 3));
    }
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
    const m = new Mesh(g, keep(new ShaderMaterial({ vertexShader: FOLK_VS, fragmentShader: FOLK_FS, uniforms: { tFolk: { value: null } }, side: DoubleSide, transparent: true })));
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
        diffuseColor.rgb *= ${metal ? '0.9 + 0.2 * sfBlot' : '(0.91 + 0.16 * sfBlot) * (0.97 + 0.06 * sfTone) * (1.0 - 0.1 * sfWet) * (1.0 - 0.26 * sfJoint - 0.2 * sfTie)'};
        ${metal ? '' : 'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.01, 0.98, 0.94), sfWet * 0.6);'}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + ${metal ? '(sfRun - 0.5) * 0.3 * sfFine' : '(sfBlot - 0.5) * 0.34 + (sfTone - 0.5) * 0.1 + (sfNoise(vSfP * 0.17) - 0.5) * 0.3 - 0.14 * sfWet'}, 0.04, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          // Pits and grain bend the normal: a bump from a height, by screen derivatives.
          float sfH = (${metal ? 'sfNoise(vec3((vSfP.x + vSfP.z) * 90.0, vSfP.y * 2.0, 0.0)) * 0.3' : 'sfNoise(vSfP * 9.0) + 0.5 * sfNoise(vSfP * 23.0) + 1.6 * sfNoise(vSfP * 2.6)'}) * sfFine * ${metal ? '0.001' : '0.0045'} - 0.004 * max(sfJoint, sfTie);
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1);
          normal = normalize(abs(det) * normal - sign(det) * (dFdx(sfH) * r1 + dFdy(sfH) * r2));
        }`);
  };
  m.customProgramCacheKey = () => `${prevKey()}|sf4-${kind}`;
  return m;
}

/**
 * A Vancouver tower at full detail. Its base sits at y 0; its stacks centre on x 0.
 * Each face's glass is its own mesh (`face.mesh`), ready for `roomPatch`.
 * @param {(o: any) => any} keep Marks a geometry or material for disposal.
 * @param {string} kind A key of `VAN_TOWERS`.
 * @param {number} seed
 * @param {{ extra?: number, terrace?: boolean }} [o] Floors to add; a furnished roof.
 */
// Turns a face's flat glass into a curved sheet; the texture place stays on the wall line.
function bendGlass(geo, f, h) {
  const [lo, hi] = bendSpan(f), n = Math.max(8, Math.ceil((hi - lo) / 0.2)), pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const u = lo + (hi - lo) * i / n, k = (bendAt(f, Math.min(hi, u + 0.01)) - bendAt(f, Math.max(lo, u - 0.01))) / (Math.min(hi, u + 0.01) - Math.max(lo, u - 0.01)), l = Math.hypot(1, k);
    for (const y of [0, h]) { pos.push(u, y, bendAt(f, u)); nor.push(-k / l, 0, 1 / l); uv.push(u / f.width, y / h); }
    if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 1);
  }
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  geo.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  geo.setIndex(idx);
}

export function makeVanTower(keep, kind, seed, { extra = 0, terrace = false, shape = null } = {}) {
  const L = vanLayout(kind, seed, extra, shape), r = rng(seed * 13 + 1), group = new Group(), plans = vanPlans(L, seed);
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
    // A stair burns low all night, whatever the homes do.
    stair: mat(0x14150f, { roughness: 0.5, emissive: new Color(0xffe2b0), emissiveIntensity: 0.1 }),
    lamp: mat(0x201a12, { emissive: new Color(0xffc98a), emissiveIntensity: 2.2 }),
    awning: mat([0x5a2a24, 0x2c4436, 0x2a3550, 0x6a5a3c][Math.floor(r() * 4)], { roughness: 0.9 }),
    screen: mat(VAN_PAINT.screen, { roughness: 0.4, transparent: true, opacity: 0.55, depthWrite: false }),
  };
  const slabs = boxes(), rails = boxes(), metal = boxes(), stone = boxes(), roof = boxes(), plant = boxes(), span = boxes(), walls = boxes(), mull = boxes(), screens = boxes(), lamps = boxes(), awn = boxes(), stair = boxes();
  /** @type {Balcony[]} */
  const balconies = [];
  L.faces.forEach((f, fi) => {
    // The glass: one plane, its frame at the face's lower left.
    const h = f.floors * f.floorH, geo = keep(new PlaneGeometry(f.width, h));
    geo.translate(f.width / 2, h / 2, 0);
    if (f.bend) bendGlass(geo, f, h);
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
    // A home two floors high has one tall bay.
    const H = f.floorH;
    for (let fl = 0; fl < f.floors; fl++) {
      const y = f.origin.y + fl * H;
      const piers = f.zones?.find(z => fl < z.to)?.piers;
      for (let ci = 0; ci <= f.cols.length; ci++) {
        // The wall between two homes shows as a pier.
        const pier = piers?.includes(ci), w = pier ? 0.17 : 0.05;
        faceBox(pier ? walls : mull, f, ci * f.pitch - w, ci * f.pitch + w, y + 0.13, y + H - 0.12, 0, pier ? 0.2 : 0.14);
      }
      // A rounded end takes one more mullion, halfway along its curved pane.
      const [lo, hi] = bendSpan(f);
      for (const u of [f.bend?.ra && (lo + Math.min(f.pitch, hi)) / 2, f.bend?.rb && (hi + Math.max(f.width - f.pitch, lo)) / 2]) if (u) faceBox(mull, f, u - 0.05, u + 0.05, y + 0.13, y + H - 0.12, 0, 0.14);
      baysAt(f, fl).forEach((c, ci) => {
        if (c.kind === 'glass') faceBox(mull, f, ci * f.pitch, (ci + 1) * f.pitch, y + 2.34, y + 2.42, 0, 0.1);
        // A bar where the upper floor would be.
        if (H > FLOOR_H + 0.1) faceBox(mull, f, ci * f.pitch, (ci + 1) * f.pitch, y + FLOOR_H - 0.06, y + FLOOR_H + 0.06, 0, 0.12);
      });
    }
    // Opaque parts in front of the glass: spandrels under punched windows, solid wall bays.
    f.cols.forEach((_, ci) => {
      const u0 = ci * f.pitch + 0.03, u1 = (ci + 1) * f.pitch - 0.03;
      for (let fl = 0; fl < f.floors; fl++) {
        const y = f.origin.y + fl * H, c = baysAt(f, fl)[ci];
        // The strip brings its own concrete, with the stair slot open.
        if (c.kind === 'wall' && L.stacks.some(st => (st.stripFace ?? st.shaftFace) === f && ci >= (st.strip ?? st.shaft)[0] && ci < (st.strip ?? st.shaft)[1])) continue;
        if (c.kind === 'wall') faceBox(walls, f, u0 - 0.03, u1 + 0.03, y + 0.13, y + H - 0.12, 0.02, 0.22);
        else if (c.kind === 'win' && fl < f.floors - f.pent) {
          faceBox(span, f, u0, u1, y + 0.13, y + 0.95, 0.02, 0.07);
          faceBox(span, f, u0, u1, y + 2.6, y + FLOOR_H - 0.12, 0.02, 0.07);
        }
      }
    });
    // A drawn tower has one slab edge round the whole floor.
    if (L.shape) return;
    for (let fl = 0; fl <= f.floors; fl++) {
      const y = f.origin.y + fl * FLOOR_H;
      // The slab edge runs the whole face, round the corners.
      // The ends stop 2 mm inside the next face's edge: no shared plane.
      slabRun(slabs, f, fl, -0.398, f.width + 0.398, y, 0, 0.4);
      if (fl === 0 || fl === f.floors) continue;
      for (const [a, b, wrapA = a === 0 && L.wrap, wrapB = b === f.cols.length && L.wrap] of f.zones?.find(z => fl < z.to)?.runs ?? f.runs) {
        // A corner run wraps past the corner when the kind asks.
        const u0 = wrapA ? -1.795 : a * f.pitch + 0.1, u1 = wrapB ? f.width + 1.795 : b * f.pitch - 0.1;
        slabRun(slabs, f, fl, u0, u1, y, 0.4, 1.8);
        faceBox(rails, f, u0, u1, y + 0.14, y + 1.04, 1.76, 1.8);
        faceBox(metal, f, u0 - 0.01, u1 + 0.01, y + 1.05, y + 1.1, 1.73, 1.83);
        // Posts carry the rail; the ends stay open.
        for (let u = u0 + 0.05; u <= u1 - 0.04; u += Math.max(0.9, (u1 - u0 - 0.1) / Math.ceil((u1 - u0) / 1.4))) faceBox(metal, f, u - 0.025, u + 0.025, y + 0.13, y + 1.06, 1.68, 1.745);
        const mid = (u0 + u1) / 2;
        balconies.push({
          face: fi, floor: fl, col: a, n: b - a, width: u1 - u0, normal: f.normal.clone(),
          // Where its middle lies on the face, and the face's columns in the slot.
          mid, pitch: f.pitch, col0: f.col0, cols: f.cols.length,
          // Two faces share a wrapped corner: the face on its right leaves it free.
          free: wrapA ? 1.9 : 0,
          at: f.origin.clone().addScaledVector(f.tangent, mid).addScaledVector(f.normal, 1.1).setY(y + 0.13),
        });
      }
    }
  });
  if (L.shape) L.stacks.forEach((st, si) => {
    const y0 = L.podiumH + st.f0 * FLOOR_H;
    // The column in front of a point: the nearest bay of this stack.
    let near = null;
    const col = (x, z) => {
      let best = Infinity, c = 0;
      near = null;
      for (const f of st.faces) {
        const u = Math.min(f.width - 0.01, Math.max(0.01, (x - f.origin.x) * f.tangent.x + (z - f.origin.z) * f.tangent.z)), d = Math.hypot(x - f.origin.x - f.tangent.x * u, z - f.origin.z - f.tangent.z * u);
        if (d < best) { best = d; c = f.col0 + u / f.pitch; near = f; }
      }
      return c;
    };
    // Concrete strips run the whole height, in front of the slab edges.
    for (const f of st.faces) for (const [a, b] of f.fins ?? []) faceBox(walls, f, a, b, y0 - (si ? 0.12 : 0), y0 + st.floors * FLOOR_H + 0.5, 0.02, 0.54);
    // A punched wall: flush concrete over the slab edges, one window hole a bay.
    for (const f of st.faces) if (f.punched) {
      // The concrete stands past the slab's corner, which reaches 0.5 m out.
      const PROUD = 0.54, top = y0 + st.floors * FLOOR_H + 0.5, half = Math.min(1.2, Math.max(0.8, f.pitch / 2 - 0.4), f.pitch / 2 - 0.2), SILL = 0.5, HEAD = 0.22;
      // A short return between two such walls is solid.
      if (f.width < 2 || f.blank) { faceBox(walls, f, -PROUD, f.width + PROUD, y0 - (si ? 0.12 : 0), top, 0.02, PROUD); continue; }
      f.cols.forEach((c, ci) => {
        const mid = (ci + 0.5) * f.pitch;
        faceBox(walls, f, ci ? ci * f.pitch - 0.02 : -PROUD, mid - half, y0 - (si ? 0.12 : 0), top, 0.02, PROUD);
        faceBox(walls, f, mid + half, ci === f.cols.length - 1 ? f.width + PROUD : (ci + 1) * f.pitch + 0.02, y0 - (si ? 0.12 : 0), top, 0.02, PROUD);
        // The concrete between two windows, one above the other.
        for (let fl = 0; fl <= st.floors; fl++) faceBox(walls, f, mid - half, mid + half, fl ? y0 + fl * FLOOR_H - HEAD : y0 - (si ? 0.12 : 0), fl === st.floors ? top : y0 + fl * FLOOR_H + SILL, 0.02, PROUD);
        // The window's frame: a side light and a low transom.
        for (let fl = 0; fl < st.floors; fl++) {
          const b = y0 + fl * FLOOR_H + SILL, h = y0 + (fl + 1) * FLOOR_H - HEAD;
          faceBox(mull, f, mid - half + half * 0.62, mid - half + half * 0.62 + 0.05, b, h, 0.02, 0.2);
          faceBox(mull, f, mid - half, mid + half, b + 0.5, b + 0.55, 0.02, 0.2);
        }
      });
    }
    for (let fl = 0; fl <= st.floors; fl++) {
      // Each stack draws its own first floor; only the top stack draws a roof.
      if (fl === st.floors && si < L.stacks.length - 1) continue;
      const y = y0 + fl * FLOOR_H, last = fl === st.floors;
      // No slab edge crosses a room two floors high.
      slabs.plate(st.ring, y - 0.12, y + (last ? 0.5 : 0.13), Math.min(fl, st.floors - 1), col, depth => fl === 1 && !last && st.faces.some(f => f.tall) && (!!near?.tall || depth > 0.75));
      if (last) for (const [x0, z0, x1, z1] of st.solid) roof.box(x0, y - 0.1, z0, x1, y + 0.12, z1);
      if ((!fl && !si) || last) continue;
      // The upper floor of a two-floor home has no balcony of its own.
      if (fl === 1 && st.faces.some(f => f.tall)) continue;
      for (const line of st.rails) for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1], line[i]];
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.05) continue;
        rails.beam(a[0], a[1], b[0], b[1], y + 0.16, y + 1.03, 0.012);
        metal.beam(a[0], a[1], b[0], b[1], y + 1.03, y + 1.09, 0.035);
        metal.beam(a[0], a[1], b[0], b[1], y + 0.13, y + 0.17, 0.03);
        if (i % 2 || i === line.length - 1) metal.box(b[0] - 0.025, y + 0.13, b[1] - 0.025, b[0] + 0.025, y + 1.03, b[1] + 0.025);
      }
      for (const [a, b] of st.screens) screens.beam(a[0], a[1], b[0], b[1], y + 0.13, y + 2.3, 0.025);
      for (const { face, u0, u1 } of st.balconies) {
        const f = st.faces[face], mid = (u0 + u1) / 2;
        balconies.push({ face: L.faces.indexOf(f), floor: fl, col: 0, n: f.cols.length, width: u1 - u0, normal: f.normal.clone(), mid, pitch: f.pitch, col0: f.col0, cols: f.cols.length, free: 0, at: f.origin.clone().addScaledVector(f.tangent, mid).addScaledVector(f.normal, 1.1 + bendAt(f, mid) * 0.6).setY(y + 0.13) });
      }
      // A sliding door: two stiles, a head, a track and a pull.
      for (const { face, col: c } of st.doors) {
        const f = st.faces[face], a = c * f.pitch + 0.06, b = a + f.pitch - 0.12;
        for (const u of [a, b - 0.07]) faceBox(metal, f, u, u + 0.07, y + 0.18, y + 2.32, 0.11, 0.17);
        faceBox(metal, f, a, b, y + 2.25, y + 2.34, 0.11, 0.17);
        faceBox(metal, f, a, b, y + 0.13, y + 0.26, 0.11, 0.17);
        faceBox(metal, f, b - 0.05, b - 0.02, y + 0.95, y + 1.35, 0.17, 0.22);
      }
    }
  });
  // The lifts and stairs: one concrete strip over the slab edges, past the roof.
  for (const st of L.stacks) if (st.strip ?? st.shaft) {
    const f = st.stripFace ?? st.shaftFace, [u0, u1] = (st.strip ?? st.shaft).map(k => k * f.pitch), y1 = f.origin.y + f.floors * FLOOR_H + 2.2, out = 0.52;
    // The stair slot stands off the middle; the lift shaft beside it is blank.
    const s0 = u0 + (u1 - u0) * 0.24 - 0.3, s1 = s0 + 0.6;
    faceBox(walls, f, u0 - 0.1, s0, f.origin.y, y1, 0.02, out);
    faceBox(walls, f, s1, u1 + 0.1, f.origin.y, y1, 0.02, out);
    for (let fl = 0; fl <= f.floors; fl++) {
      const y = f.origin.y + fl * FLOOR_H;
      // Concrete between two windows, at the floor line.
      faceBox(walls, f, s0, s1, fl ? y - 0.45 : y, fl === f.floors ? y1 : y + 0.35, 0.02, out - 0.04);
      if (fl === f.floors) continue;
      // A lamp is out on one landing in six.
      faceBox(rng(seed * 41 + fl * 13)() < 0.17 ? mull : stair, f, s0, s1, y + 0.35, y + FLOOR_H - 0.45, 0.02, 0.2);
      // The half landing and its rail cross the window.
      faceBox(metal, f, s0, s1, y + 1.5, y + 1.62, 0.2, 0.24);
      faceBox(metal, f, s0, s1, y + 2.45, y + 2.49, 0.2, 0.23);
    }
  }
  // Recessed balconies: a slab across each notch, glass rails on its two open sides.
  for (const k of L.nooks) {
    // The notch runs from the inner corner the two ways out.
    const ox = k.x + k.sx * k.n, oz = k.z + k.sz * k.n;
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
  const roofs = [], gear = [];
  for (const st of L.stacks) {
    // Only the top floor of a drawn tower carries gear.
    if (L.shape && st !== L.stacks.at(-1)) continue;
    const top = L.podiumH + (st.f0 + st.floors) * FLOOR_H;
    roof.box(st.cx - st.w / 2, top, st.cz - st.d / 2, st.cx + st.w / 2, top + 0.9, st.cz + st.d / 2);
    const pw = st.w * (0.4 + 0.2 * r()), pd = st.d * (0.35 + 0.15 * r());
    roof.box(st.cx - pw / 2, top + 0.9, st.cz - pd / 2, st.cx + pw / 2, top + 4.4, st.cz + pd / 2);
    const high = !L.stacks.some(o => o !== st && o.f0 + o.floors > st.f0 + st.floors);
    const deck = { cx: st.cx, cz: st.cz, w: st.w, d: st.d, pw, pd, y: top + 0.9, high };
    // The terrace lies in front of the plant room, on the highest roof.
    if (!L.stacks.some(o => o !== st && o.f0 + o.floors > st.f0 + st.floors || o !== st && o.f0 + o.floors === st.f0 + st.floors && o.cz > st.cz)) roofs.push({ at: new Vector3(st.cx, top + 0.9, st.cz + st.d / 2 - 0.95), normal: new Vector3(0, 0, 1), width: st.w - 0.6, back: (st.d - pd) / 2 - 1, wall: pw, face: 0, deck });
    // The service roof: gear on all four sides of each plant room.
    for (const [nx, nz, half, wide, deep, wall] of [[0, 1, st.d / 2, st.w - 1, (st.d - pd) / 2 - 1, pw], [0, -1, st.d / 2, st.w - 1, (st.d - pd) / 2 - 1, pw], [1, 0, st.w / 2, pd, (st.w - pw) / 2 - 1, pd], [-1, 0, st.w / 2, pd, (st.w - pw) / 2 - 1, pd]])
      gear.push({ at: new Vector3(st.cx + nx * (half - 0.95), top + 0.9, st.cz + nz * (half - 0.95)), normal: new Vector3(nx, 0, nz), width: wide, back: deep, wall, face: 0, deep: nz ? pd : pw, main: nz !== 0, deck });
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
    if (Math.abs(x - P.cx) < 8.5) continue;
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
  for (const [b, m, name] of /** @type {[any, MeshStandardMaterial, string][]} */ ([[slabs, M.slab, 'slabs'], [span, M.spandrel, 'spandrel'], [walls, M.wall, 'walls'], [stair, M.stair, 'stair'], [mull, M.mullion, 'mullions'], [screens, M.screen, 'screens'], [metal, M.metal, 'metal'], [stone, M.stone, 'podium'], [roof, M.roof, 'roof'], [plant, M.plant, 'plant'], [rails, M.rail, 'rails'], [lamps, M.lamp, 'lamps'], [awn, M.awning, 'awnings']])) {
    const mesh = new Mesh(keep(b.finish()), m);
    mesh.name = name;
    // Rails draw after the glass behind them.
    if (name === 'rails' || name === 'screens') mesh.renderOrder = 2;
    group.add(mesh);
  }
  // The sky garden's balconies stay clear.
  const garden = !SKY_GARDEN || L.stacks[0].floors < 30 ? -1 : gardenFloor(L.stacks[0].floors);
  const glow = new Float32Array(L.cols * L.floors * 4);
  // Life on the balconies: plants, chairs, bikes, laundry, string lights.
  for (const m of balconyDecor(keep, balconies.filter(b => b.floor !== garden), seed, plans.shops, terrace ? roofs : [], terrace ? [] : gear, { cols: L.cols, floors: L.floors, lamps: glow })) group.add(m);
  // Each balcony's lamp light, for the slabs: a texel a window.
  const porch = keep(new DataTexture(Uint8Array.from(glow, v => Math.min(255, v / (1 + v * 0.5) * 128)), L.cols, L.floors));
  porch.magFilter = porch.minFilter = LinearFilter;
  porch.needsUpdate = true;
  return { group, porch, faces: L.faces, balconies, height: L.height, top: L.height + 5.6, podiumH: L.podiumH, podium: L.podium, cols: L.cols, floors: L.floors, materials: M, kind, plans, cx: L.stacks[0].cx };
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
  const L = vanLayout(kind, seed), pos = [], nor = [], cell = [], kindA = [], bayA = [], idx = [], r = rng(seed * 13 + 5);
  const vert = (p, n, c, k, bay) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); cell.push(c[0], c[1]); kindA.push(k); bayA.push(bay); return pos.length / 3 - 1; };
  const quad = (pts, n, cells, k, bay = 0) => {
    const i = pts.map((p, j) => vert(p, n, cells[j], k, bay));
    idx.push(i[0], i[1], i[2], i[0], i[2], i[3]);
  };
  const BAY = { glass: 0, win: 1, wall: 2 };
  // One wide face per tower bows out: a curved glass front.
  const wide = L.faces.filter(f => !f.podium && !f.nook && f.cols.length >= 6);
  const bowF = wide.length ? wide[Math.floor(r() * wide.length)] : null, bowD = bowF ? bowF.width * (0.09 + 0.05 * r()) : 0;
  const bow = (f, u) => f === bowF ? bowD * Math.sin(Math.PI * Math.min(1, Math.max(0, u / f.width))) : 0;
  const at = (f, u, y) => f.origin.clone().addScaledVector(f.tangent, u).addScaledVector(f.normal, bow(f, u)).setY(f.origin.y + y);
  for (const f of L.faces) {
    const n = f.cols.length, k = f.podium ? 0.5 : 1;
    for (const { from, to, cols } of f.zones ?? [{ from: 0, to: f.floors, cols: f.cols }]) for (let c0 = 0; c0 < n;) {
      const kk = cols[c0].kind ?? 'glass', y0 = from * f.floorH, y1 = to * f.floorH, bay = f.podium ? 1 : BAY[kk] ?? 0;
      let c1 = c0 + 1;
      // A bowed face keeps one quad per column, so it curves.
      if (f !== bowF) while (c1 < n && (cols[c1].kind ?? 'glass') === kk) c1++;
      const u0 = c0 * f.pitch, u1 = c1 * f.pitch;
      const t0 = f.tangent.clone().addScaledVector(f.normal, -(bow(f, u0 + 0.01) - bow(f, u0)) / 0.01).normalize();
      const t1 = f.tangent.clone().addScaledVector(f.normal, -(bow(f, u1) - bow(f, u1 - 0.01)) / 0.01).normalize();
      const n0 = f === bowF ? new Vector3(-t0.z, 0, t0.x).multiplyScalar(Math.sign(f.normal.dot(new Vector3(-f.tangent.z, 0, f.tangent.x))) || 1) : f.normal;
      const n1 = f === bowF ? new Vector3(-t1.z, 0, t1.x).multiplyScalar(Math.sign(f.normal.dot(new Vector3(-f.tangent.z, 0, f.tangent.x))) || 1) : f.normal;
      const a = vert(at(f, u0, y0), n0, [f.col0 + c0, from], k, bay), b = vert(at(f, u1, y0), n1, [f.col0 + c1, from], k, bay);
      const c = vert(at(f, u1, y1), n1, [f.col0 + c1, to], k, bay), d = vert(at(f, u0, y1), n0, [f.col0 + c0, to], k, bay);
      idx.push(a, b, c, a, c, d);
      c0 = c1;
    }
  }
  const UP = new Vector3(0, 1, 0), none = [[-1, -1], [-1, -1], [-1, -1], [-1, -1]];
  // A roof follows its stack's faces: a fan from the middle, then a low parapet.
  for (const st of L.stacks) {
    const top = L.podiumH + (st.f0 + st.floors) * FLOOR_H, fs = L.faces.filter(f => !f.podium && Math.abs(f.origin.y - (L.podiumH + st.f0 * FLOOR_H)) < 0.01 && st.faces ? st.faces.includes(f) : !f.podium && Math.abs(f.origin.y - (L.podiumH + st.f0 * FLOOR_H)) < 0.01 && Math.abs(f.origin.x - st.cx) <= st.w / 2 + 0.01 && Math.abs(f.origin.z - st.cz) <= st.d / 2 + 0.01);
    const ring = [];
    for (const f of fs) { const m = f === bowF ? f.cols.length : 1; for (let j = 0; j < m; j++) ring.push(at(f, j * f.width / m, top - f.origin.y)); }
    const mid = vert(new Vector3(st.cx, top, st.cz), UP, [-1, -1], 0, 0), rim = ring.map(p => vert(p, UP, [-1, -1], 0, 0));
    // Faces run anticlockwise from above.
    rim.forEach((v, j) => idx.push(mid, v, rim[(j + 1) % rim.length]));
    const PAR = 1.1;
    ring.forEach((p, j) => {
      const q = ring[(j + 1) % ring.length], t = q.clone().sub(p), nn = new Vector3(t.z, 0, -t.x).normalize();
      quad([p, q, q.clone().setY(top + PAR), p.clone().setY(top + PAR)], nn, none, 0.15);
    });
  }
  const P = L.podium;
  quad([new Vector3(P.cx - P.w / 2, P.h, P.cz + P.d / 2), new Vector3(P.cx + P.w / 2, P.h, P.cz + P.d / 2), new Vector3(P.cx + P.w / 2, P.h, P.cz - P.d / 2), new Vector3(P.cx - P.w / 2, P.h, P.cz - P.d / 2)], UP, none, 0);
  const geometry = keep(new BufferGeometry());
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  geometry.setAttribute('aCell', new BufferAttribute(new Float32Array(cell), 2));
  geometry.setAttribute('aGlass', new BufferAttribute(new Float32Array(kindA), 1));
  geometry.setAttribute('aBay', new BufferAttribute(new Float32Array(bayA), 1));
  geometry.setIndex(idx);
  geometry.computeBoundingSphere();
  // The most floors an instance may drop and keep its shape.
  const cut = Math.floor(Math.min(...L.stacks.filter(st => !st.f0).map(st => st.floors)) * 0.4);
  return { geometry, faces: L.faces, cols: L.cols, floors: L.floors, height: L.height, podium: P, podiumH: L.podiumH, cut };
}
