// @ts-check
// Our own condo tower: its walls, slabs and balconies come from the floor plan.
// The flats are in van-build-plan.js; shared/megacity/vancouver.js draws the shape.
import { flatRooms, CORE, CORRIDOR, CROWN_CORRIDOR, SERVICE } from './van-build-plan.js';

/** @typedef {[number, number]} P2 */
// How far a slab edge stands out of the wall.
const LIP = 0.35;
// Floors of each plan: typical, stepped back, the last floor.
const FLOORS = [30, 4, 1];
const KIND = { LIV: 'glass', BED: 'win', DEN: 'win' };

/**
 * The outer walls of a set of rooms, in order round the building.
 * Each wall lies in front of one room; its `a` is the left end from outside.
 * @param {{ rect: number[] }[]} rooms @param {number[][]} more Rects with no window.
 */
export function wallsOf(rooms, more) {
  const rects = [...rooms.map(r => r.rect), ...more], uniq = k => [...new Set(rects.flatMap(q => [q[k], q[k + 2]]).map(v => +v.toFixed(3)))].sort((a, b) => a - b);
  const X = uniq(0), Z = uniq(1), nx = X.length - 1, nz = Z.length - 1;
  // Each cell of the cross grid: the rect that covers it, or -1.
  const cell = Array.from({ length: nx * nz }, (_, k) => {
    const i = k % nx, j = (k / nx) | 0, x = (X[i] + X[i + 1]) / 2, z = (Z[j] + Z[j + 1]) / 2;
    return rects.findIndex(q => x > q[0] && x < q[2] && z > q[1] && z < q[3]);
  });
  // Air is what the outside reaches; a gap inside belongs to the building.
  const air = new Uint8Array(nx * nz), todo = [];
  const reach = (i, j) => { const k = j * nx + i; if (i >= 0 && j >= 0 && i < nx && j < nz && cell[k] < 0 && !air[k]) { air[k] = 1; todo.push([i, j]); } };
  for (let i = 0; i < nx; i++) { reach(i, 0); reach(i, nz - 1); }
  for (let j = 0; j < nz; j++) { reach(0, j); reach(nx - 1, j); }
  for (let t; (t = todo.pop());) { const [i, j] = t; reach(i + 1, j); reach(i - 1, j); reach(i, j + 1); reach(i, j - 1); }
  const open = (i, j) => i < 0 || j < 0 || i >= nx || j >= nz || !!air[j * nx + i];
  /** @type {{ turn: number, a: P2, b: P2, room: number }[]} */
  const edges = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (!open(i, j)) {
    const room = cell[j * nx + i] < rooms.length ? cell[j * nx + i] : -1, [x0, x1, z0, z1] = [X[i], X[i + 1], Z[j], Z[j + 1]];
    if (open(i, j + 1)) edges.push({ turn: 0, a: [x0, z1], b: [x1, z1], room });
    if (open(i + 1, j)) edges.push({ turn: 1, a: [x1, z1], b: [x1, z0], room });
    if (open(i, j - 1)) edges.push({ turn: 2, a: [x1, z0], b: [x0, z0], room });
    if (open(i - 1, j)) edges.push({ turn: 3, a: [x0, z0], b: [x0, z1], room });
  }
  // Walk round once, and join the pieces in front of one room.
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-3, walls = [];
  let at = edges.splice(edges.findIndex(e => e.turn === 2), 1)[0];
  for (; at; at = edges.splice(edges.findIndex(e => near(e.a, at.b)), 1)[0]) {
    const last = walls.at(-1);
    if (last && last.turn === at.turn && last.room === at.room) last.b = at.b; else walls.push({ ...at });
    if (!edges.some(e => near(e.a, at.b))) break;
  }
  const first = walls[0], end = walls.at(-1);
  if (walls.length > 1 && end.turn === first.turn && end.room === first.room) { first.a = end.a; walls.pop(); }
  // The solid floor as strips, for a roof.
  const solid = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (!open(i, j)) {
    const q = solid.at(-1);
    if (q && q[3] === Z[j + 1] && q[2] === X[i]) q[2] = X[i + 1]; else solid.push([X[i], Z[j], X[i + 1], Z[j + 1]]);
  }
  return { walls, solid, left: edges.length };
}

const OUT = [[0, 1], [1, 0], [0, -1], [-1, 0]];

/** One band of floors with one plan. @param {number} high */
function band(high) {
  const { rooms, group } = flatRooms(high), { walls, solid } = wallsOf(rooms, [CORE, ...(high > 1 ? CROWN_CORRIDOR : [...CORRIDOR, SERVICE])]);
  const suiteOf = w => w.room < 0 ? null : rooms[w.room].suite;
  const faces = walls.map((w, i) => {
    const width = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), n = Math.max(1, Math.round(width / 1.45)), pitch = width / n;
    // A short return is a solid corner.
    const kind = width < 0.8 ? 'wall' : KIND[rooms[w.room]?.name] ?? 'wall';
    const before = walls[(i + walls.length - 1) % walls.length], after = walls[(i + 1) % walls.length];
    const piers = [];
    if (before.turn === w.turn && suiteOf(before) !== suiteOf(w)) piers.push(0);
    if (after.turn === w.turn && suiteOf(after) !== suiteOf(w)) piers.push(n);
    return { rotY: w.turn === 3 ? -Math.PI / 2 : w.turn * Math.PI / 2, a: w.a, width, pitch, piers, room: w.room, turn: w.turn, cols: Array.from({ length: n }, (_, c) => ({ at: (c + 0.5) * pitch, w: pitch - 0.28, door: false, kind })) };
  });
  // The way out takes the window nearest to the plan's door.
  const doors = [];
  rooms.forEach((r, j) => {
    const out = r.fit?.out;
    if (!out) return;
    const mid = (out[0] + out[2]) / 2, t = OUT.findIndex(o => o[1] === (r.rect[3] === out[1] ? 1 : -1));
    const fi = faces.findIndex(f => f.room === j && f.turn === t && mid > Math.min(f.a[0], walls[faces.indexOf(f)].b[0]) && mid < Math.max(f.a[0], walls[faces.indexOf(f)].b[0]));
    if (fi < 0) return;
    const f = faces[fi], s = t ? -1 : 1, c = Math.min(f.cols.length - 1, Math.floor((mid - f.a[0]) * s / f.pitch)), x = f.a[0] + s * (c + 0.5) * f.pitch;
    f.cols[c] = { ...f.cols[c], door: true, kind: 'glass' };
    r.fit = { ...r.fit, out: [x - f.pitch / 2, out[1], x + f.pitch / 2, out[1]] };
    doors.push({ face: fi, col: c, turn: t });
  });

  // The slab edge: the wall line and a lip, with two long curves over the balconies.
  /** @type {{ p: P2, q: P2 }[]} `p` is the edge; `q` lies under the floor behind it. */
  const ring = [];
  const wallZ = (x, s) => { let z = -Infinity; for (const w of walls) if (w.turn === (s > 0 ? 0 : 2) && x > Math.min(w.a[0], w.b[0]) && x < Math.max(w.a[0], w.b[0])) z = Math.max(z, w.a[1] * s); return z * s; };
  const arc = (xa, za, xb, zb, s) => {
    const pts = [], d = Math.sign(xb - xa), steps = [...new Set(walls.filter(w => w.turn % 2).map(w => w.a[0]))].filter(x => (x - xa) * d > 0.4 && (xb - x) * d > 0.4);
    const xs = [...steps.flatMap(x => [x - 1e-3 * d, x + 1e-3 * d]), ...Array.from({ length: 33 }, (_, i) => xa + (xb - xa) * i / 32).filter(x => !steps.some(k => Math.abs(k - x) < 0.2))].sort((a, b) => (a - b) * d);
    for (const x of xs) {
      const z = za + (zb - za) * Math.pow((x - xa) / (xb - xa), 3), w = wallZ(Math.min(Math.max(x, Math.min(xa, xb) + LIP + 0.01), Math.max(xa, xb) - LIP - 0.01), s);
      pts.push({ p: /** @type {P2} */ ([x, z]), q: /** @type {P2} */ ([x, (Number.isFinite(w) ? w : z) - 0.2 * s]) });
    }
    return pts;
  };
  const south = walls.map((w, i) => ({ w, i })).filter(o => o.w.turn === 0);
  const s0 = south.reduce((m, o) => o.w.a[1] > m.w.a[1] + 0.01 ? o : m), s1 = south.reduce((m, o) => o.w.b[0] > m.w.b[0] ? o : m);
  const front = arc(s0.w.a[0] - LIP, s0.w.a[1] + LIP, s1.w.b[0] + LIP, s1.w.b[1] + LIP, 1);
  // The north balcony runs from the bay to the corner.
  const nd = doors.find(d => d.turn === 2), n1 = nd?.face ?? -1, n0 = n1 < 0 ? -1 : (n1 + walls.length - 2) % walls.length;
  const back = nd ? arc(walls[n0].b[0], walls[n0].b[1] - LIP, walls[n1].b[0] - LIP, walls[n1].b[1] - LIP, -1) : [];
  const corner = i => {
    const w = walls[i], v = walls[(i + walls.length - 1) % walls.length], a = OUT[w.turn], b = OUT[v.turn], same = w.turn === v.turn;
    const mx = same ? a[0] : a[0] + b[0], mz = same ? a[1] : a[1] + b[1];
    return { p: /** @type {P2} */ ([w.a[0] + mx * LIP, w.a[1] + mz * LIP]), q: /** @type {P2} */ ([w.a[0] - mx * 0.2, w.a[1] - mz * 0.2]) };
  };
  const skip = (i, from, to) => from <= to ? i > from && i <= to : i > from || i <= to;
  for (let i = 0; i < walls.length; i++) {
    if (i === s0.i) ring.push(...front);
    else if (skip(i, s0.i, s1.i) || i === (s1.i + 1) % walls.length) continue;
    else if (nd && i === (n0 + 1) % walls.length) ring.push(...back);
    else if (nd && (i === n1 || i === (n1 + 1) % walls.length)) continue;
    else ring.push(corner(i));
  }

  // Each balcony: its rail line, and the stretch of wall that its things stand by.
  const rails = [], screens = [], balconies = [];
  const railOf = (list, x0, x1, s, ends) => {
    const lo = Math.min(x0, x1), hi = Math.max(x0, x1), on = list.filter(o => o.p[0] > lo && o.p[0] < hi && (o.p[1] - o.q[1]) * s > 0.75).map(o => [o.p[0], o.p[1] - 0.1 * s]);
    if (on.length < 2) return;
    // Past the corner the rail turns back to the wall's own end.
    const a = on[0], b = on.at(-1), foot = p => [p[0], wallZ(Math.min(Math.max(p[0], ends[0] + 0.01), ends[1] - 0.01), s)];
    rails.push([foot(a), ...on, foot(b)]);
  };
  for (const d of doors) {
    const f = faces[d.face], w = walls[d.face], suite = rooms[w.room].suite;
    if (d.turn === 2) { railOf(back, w.a[0], w.b[0] - 0.2, -1, [w.b[0], w.a[0]]); balconies.push({ face: d.face, u0: 0.15, u1: f.width - 0.5 }); continue; }
    // The living room's own front, with its second part.
    const mine = walls.filter(o => o.turn === 0 && o.room >= 0 && rooms[o.room].suite === suite && rooms[o.room].name === 'LIV'), x0 = Math.min(...mine.map(o => o.a[0])), x1 = Math.max(...mine.map(o => o.b[0]));
    railOf(front, x0, x1 + LIP, 1, [x0, x1]);
    // A frosted screen parts two homes on one slab.
    const edge = front.find(o => Math.abs(o.p[0] - x1) < 0.01);
    if (edge) screens.push([[x1, wallZ(x1 - 0.01, 1)], [x1, edge.p[1] - 0.12]]);
    balconies.push({ face: d.face, u0: 0.15, u1: Math.min(f.width - 0.15, 6.2) });
  }
  return { f0: FLOORS.slice(0, high).reduce((a, b) => a + b, 0), floors: FLOORS[high], rooms, group, faces, ring, solid, rails, screens, balconies, doors };
}

/**
 * The tower as vanLayout reads it.
 * `cx`, `cz`, `w` and `d` are the part of the top roof that takes gear.
 */
export function bayShape() {
  const stacks = [0, 1, 2].map(band).map(b => ({ ...b, cx: 2.1, cz: -1, w: 20, d: 11 }));
  return { kind: 'bay', podium: 2, w: 27, d: 24, at: [1.6, -2], stacks };
}
