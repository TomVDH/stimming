// @ts-check
// Our own condo tower: its walls, slabs and balconies come from the floor plan.
// The flats are in van-build-plan.js; shared/megacity/vancouver.js draws the shape.
import { bendAt, bendSpan } from '../shared/megacity/vancouver.js';
import { flatRooms, LEVELS, CORE, CORRIDOR, CROWN_CORRIDOR, SERVICE } from './van-build-plan.js';

/** @typedef {[number, number]} P2 */
// How far a slab edge stands out of the wall.
const LIP = 0.35;
// Floors of each plan: typical, stepped back, the last floor.
// The bands of floors, from the street up: the plan level, the floors, and whether a home takes two.
// Every band has the same outline: the tower does not step back (Tom).
const BANDS = [{ high: 0, floors: 30 }, { high: 0, floors: 2, tall: true }, { high: 0, floors: 2, tall: true }, { high: 0, floors: 1 }];
// The plan is 2.4 m wider than it is drawn: a stair shaft stands in the north wall.
// Everything east of the cut moves out; a room across it grows.
const CUT = 4.05, WIDE = 2.4, sx = x => x > CUT ? x + WIDE : x;
const wider = q => [q[0] >= CUT ? q[0] + WIDE : q[0], q[1], sx(q[2]), q[3]];
export const STAIR = [CUT, -10.6, CUT + WIDE, -5.9];
// How far the balcony slabs swell past their first line, in metres (Tom: 'more generous balconies').
const SWELL = { north: 1.5, south: 0.9 };
// The corner balcony's depth and the length of its west leg, in metres.
const WRAP = 1.7, LEG = 4.6;
const KIND = { LIV: 'glass', BED: 'win', DEN: 'win', DIN: 'win' };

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

const OUT = [[0, 1], [1, 0], [0, -1], [-1, 0]], ALONG = [[1, 0], [0, -1], [-1, 0], [0, 1]];
// Curved glass: a round corner's radius, and the swell of a wide front.
const ROUND = 2.2, BOW = 0.85;

// The south front, three ways (the viewer shows all):
// 'sweep': the glass on one long curve, a wider slab crescent before it.
// 'turn': a flat wall, one smooth turn inward, flat again.
// 'steps': the plan's own stepped walls behind one long slab arc.
// 'facet': the steps drawn as slanted flat panes, on the line that the borrowed tower's front takes.
const EAST = sx(14.82), WEST = -9.54, MID = sx(6.29), NOOK = sx(9.06), TURN = [3.5, NOOK];
const tipOf = front => front === 'turn' ? 7.9 : front === 'facet' ? 6.8 : 7.6;
// Flat, then each pane turns five degrees more, then flat again: metres east, metres south.
const FACET = [[-4.22, 11.16], [-3.19, 11.07], [-2.16, 10.89], [-1.16, 10.63], [1.22, 9.96], [3.82, 9.29], [6.29, 8.4], [7.23, 7.97], [8.13, 7.45], [9.06, 6.8]].map(([x, z]) => [sx(x), z]);
const facetAt = x => { if (x <= FACET[0][0]) return FACET[0][1]; for (let i = 1; i < FACET.length; i++) if (x <= FACET[i][0]) { const [a, b] = [FACET[i - 1], FACET[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return FACET.at(-1)[1]; };
const startOf = high => high ? 9.87 : 11.16;
const cubic = (z0, z1) => x => z0 - (z0 - z1) * Math.pow(Math.min(1, Math.max(0, (x - WEST) / (EAST - WEST))), 3);
const curveOf = (high, front) => {
  const z0 = startOf(high), TIP = tipOf(front);
  // Over the step the same line is drawn flatter.
  if (front === 'facet') return x => TIP + (facetAt(x) - TIP) * (z0 - TIP) / (11.16 - TIP);
  if (front !== 'turn') return cubic(z0, TIP);
  return x => { const t = Math.min(1, Math.max(0, (x - TURN[0]) / (TURN[1] - TURN[0]))); return z0 - (z0 - TIP) * t * t * (3 - 2 * t); };
};
const edgeOf = (high, front) => {
  const G = curveOf(high, front), arc = cubic(startOf(high) + LIP, tipOf(front) + LIP);
  if (front === 'turn') return x => Math.max(G(x) + LIP, arc(x));
  // The first version's arc starts at the south west bay.
  if (front === 'facet') { const z0 = startOf(high) + LIP, x0 = (high ? WEST : -6.92) - LIP; return x => { const t = Math.min(1, Math.max(0, (x - x0) / (EAST + LIP - x0))); return Math.max(G(x) + LIP, z0 - (z0 - tipOf(front) - LIP) * t * t * t) + SWELL.south * Math.pow(Math.sin(Math.PI * t), 0.7); }; }
  return x => G(x) + LIP + 1.5 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, (x + 1.24) / (EAST + 1.24)))), 0.7);
};

// A flat's other plans. A studio joins the living room and a bedroom.
// An office or a dining room takes a bedroom; a home with two bedrooms draws for each.
const hashOf = (a, b) => { let h = Math.imul(a + 1, 0x9E3779B1) ^ Math.imul(b + 7, 0x85EBCA77); h = Math.imul(h ^ (h >>> 15), 0x2C1B3C6D); h = Math.imul(h ^ (h >>> 12), 0x297A2D39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const CHANCE = { A: [0, 0.2], B: [0, 0.25], C: [0, 0.3], D: [0.22, 0.3], E: [0.28, 0.15], F: [0.28, 0.15] };
/** @param {any} flat @param {number} f The floor, counted from the street. */
function variantOf(flat, f) {
  const [studio, office] = CHANCE[flat.name] ?? [0, 0], v = hashOf(f + 1, flat.name.charCodeAt(0)), rooms = flat.rooms.map(r => r.slice());
  const liv = rooms.findIndex(r => r[0] === 'LIV'), free = rooms[liv + 1]?.[0] !== 'cont', L = rooms[liv];
  const beds = rooms.map((r, i) => r[0] === 'BED' ? i : -1).filter(i => i >= 0);
  if (v < studio && free) {
    // The bedroom that shares the most wall with the living room.
    const wall = i => { const r = rooms[i]; return Math.max(0, Math.min(r[3], L[3]) - Math.max(r[1], L[1])) * (Math.abs(r[1] - L[3]) < 0.02 || Math.abs(r[3] - L[1]) < 0.02 ? 1 : 0) + Math.max(0, Math.min(r[4], L[4]) - Math.max(r[2], L[2])) * (Math.abs(r[1] - L[3]) < 0.02 || Math.abs(r[3] - L[1]) < 0.02 ? 1 : 0) + Math.max(0, Math.min(r[3], L[3]) - Math.max(r[1], L[1])) * (Math.abs(r[2] - L[4]) < 0.02 || Math.abs(r[4] - L[2]) < 0.02 ? 1 : 0); };
    const b = beds.filter(i => wall(i) > 1.5).sort((p, q) => wall(q) - wall(p))[0];
    if (b !== undefined) {
      const B = rooms[b], rest = rooms.filter((_, i) => i !== b && i !== liv);
      // Side by side at one depth, the two make one wide room, and the kitchen moves to its end.
      if (B[2] === L[2] && B[4] === L[4]) {
        const k = flat.kit, x = B[1] < L[1] ? B[1] : B[3];
        return { ...flat, kit: k && k[0] === k[2] && (k[0] === L[1] || k[0] === L[3]) ? [x, k[1], x, k[3]] : k, rooms: [['LIV', Math.min(B[1], L[1]), L[2], Math.max(B[3], L[3]), L[4]], ...rest], plan: 'studio' };
      }
      return { ...flat, rooms: [L, ['cont', ...B.slice(1)], ...rest], plan: 'studio' };
    }
  }
  // One bedroom always stays.
  let used = false;
  beds.forEach((b, k) => {
    const w = hashOf(f * 7 + k + 3, flat.name.charCodeAt(0));
    if (w > office * (beds.length > 1 ? 1.4 : 1) || (k === beds.length - 1 && beds.length > 1 && used && beds.length === 2)) return;
    if (beds.length === 1 || !used || k < beds.length - 1) { rooms[b][0] = w < office * 0.4 ? 'DIN' : 'DEN'; used = true; }
  });
  if (beds.length > 1 && beds.every(b => rooms[b][0] !== 'BED')) rooms[beds[0]][0] = 'BED';
  return { ...flat, rooms, plan: used ? 'office' : 'plain' };
}

// The plan's rooms, with the south rooms drawn out to the curve.
function roomsOf(high, flats, front) {
  const drawn = flatRooms(high, flats), seg = k => k && [sx(k[0]), k[1], sx(k[2]), k[3]];
  const from = { group: drawn.group, rooms: drawn.rooms.map(r => ({ ...r, rect: wider(r.rect), ...(r.fit ? { fit: { ...r.fit, kit: seg(r.fit.kit), out: seg(r.fit.out), ways: r.fit.ways.map(w => ({ ...w, seg: seg(w.seg) })) } } : {}) })) };
  const G = curveOf(high, front), TIP = tipOf(front), facet = front === 'facet', turn = front === 'turn' || facet, mid = (a, b) => +((G(a) + G(b)) / 2).toFixed(3), rooms = [], group = [], at = new Map();
  // The stepped front keeps the plan as it is drawn.
  if (front === 'steps') return { ...from, G, edge: G, TIP };
  from.rooms.forEach((r, i) => {
    const name = r.suite.name, q = r.rect.slice(), long = r.name === 'LIV' && name === 'C' && r.cont;
    // Flat A's corner is one room now.
    if (name === 'A' && r.cont && !facet) return;
    if (long) q[0] = NOOK;
    const south = q[3] > 6.5 && (r.name === 'LIV' || r.name === 'BED' || r.name === 'DEN' || r.name === 'DIN') && !(name === 'C' && !r.cont) && !(facet && name === 'A');
    // The flat wall line lies inside the sweep, or halfway where it runs steep.
    if (south) q[3] = long || (turn && name === 'B' && r.name === 'LIV') || (facet && name === 'B' && r.cont) ? mid(q[0], q[2]) : facet ? +G(q[2]).toFixed(3) : name === 'A' || turn ? G(q[0]) : +G(q[2]).toFixed(3);
    at.set(i, rooms.length);
    group.push(at.get(from.group[i]));
    // Both south homes step out where the slab is deep.
    const z = name === 'C' ? mid(NOOK, EAST) : turn ? mid(MID, NOOK) : +G(MID).toFixed(3), x = name === 'C' ? sx(10.2) : turn ? sx(7.2) : 2.6;
    const out = r.fit?.out?.[1] > 0 ? [x, z, x + 1.1, z] : r.fit?.out;
    rooms.push({ ...r, rect: q, ...(r.fit ? { fit: { ...r.fit, out } } : {}) });
  });
  return { rooms, group, G, edge: edgeOf(high, front), TIP };
}

/** One band of floors with one plan. @param {{ high: number, floors: number, tall?: boolean }} spec @param {number} f0 Its first floor. @param {string} front */
function band({ high, floors, tall = false }, f0, front) {
  const steps = front === 'steps', facet = front === 'facet', { rooms, group, G, edge, TIP } = roomsOf(high, LEVELS[high], front), deep = x => edge(x) - G(x), { walls, solid } = wallsOf(rooms, [STAIR, ...[CORE, ...(high > 1 ? CROWN_CORRIDOR : [...CORRIDOR, SERVICE])].map(wider)]);
  const suiteOf = w => w.room < 0 ? null : rooms[w.room].suite;
  const faces = walls.map((w, i) => {
    const width = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), n = Math.max(1, Math.round(width / (KIND[rooms[w.room]?.name] === 'glass' ? 2.4 : w.turn === 0 && w.a[1] > 6.5 ? 1.9 : 3.1))), pitch = width / n;
    // A short return is a solid corner.
    const kind = width < 0.8 ? 'wall' : KIND[rooms[w.room]?.name] ?? 'wall';
    const before = walls[(i + walls.length - 1) % walls.length], after = walls[(i + 1) % walls.length];
    const piers = [];
    if (before.turn === w.turn && suiteOf(before) !== suiteOf(w)) piers.push(0);
    if (after.turn === w.turn && suiteOf(after) !== suiteOf(w)) piers.push(n);
    // Concrete runs up the tower between rooms and at sharp corners, as on the real towers.
    // The south sweep stays all glass. Each is [from, to] along the wall.
    const fins = [], glassy = w.turn === 0 && w.a[1] > 6.5, sharp = (p, q) => (p.turn + 1) % 4 === q.turn;
    if (!glassy && width > 1.6) {
      if (before.turn === w.turn && before.room !== w.room && before.room >= 0 && w.room >= 0) { const half = Math.min(suiteOf(before) !== suiteOf(w) ? 1.3 : 0.75, width * 0.3); fins.push([-half, half]); }
      // A corner between two homes takes more concrete.
      const part = (p, q) => p.room >= 0 && q.room >= 0 && suiteOf(p) !== suiteOf(q);
      if (sharp(before, w) && Math.hypot(before.b[0] - before.a[0], before.b[1] - before.a[1]) > 1.6) fins.push([-0.4, part(before, w) ? 1.1 : 0.5]);
      if (sharp(w, after) && Math.hypot(after.b[0] - after.a[0], after.b[1] - after.a[1]) > 1.6) fins.push([width - (part(w, after) ? 1.1 : 0.5), width + 0.4]);
    }
    // Bedroom walls are flush concrete with one window hole a bay, as on the borrowed tower.
    const punched = w.room >= 0 && rooms[w.room].name === 'BED' && !glassy;
    return { rotY: w.turn === 3 ? -Math.PI / 2 : w.turn * Math.PI / 2, a: w.a, width, pitch, piers, fins, punched, tall: tall && kind === 'glass', room: w.room, turn: w.turn, cols: Array.from({ length: n }, (_, c) => ({ at: (c + 0.5) * pitch, w: pitch - 0.28, door: false, kind })) };
  });
  // A concrete wall one window wide is solid when its bedroom has a wider wall with windows (Tom).
  // `living` reads `walls`, so this runs on the full list.
  faces.forEach((f, i) => {
    if (!f.punched || f.cols.length !== 1) return;
    if (faces.some((g, j) => j !== i && g.punched && g.room === f.room && g.cols.length > 1)) f.blank = true;
  });
  // Two living room walls that meet at an outer corner share one round of glass.
  const living = i => rooms[walls[i].room]?.name === 'LIV', next = i => (i + 1) % walls.length;
  faces.forEach((f, i) => {
    const g = faces[next(i)];
    if (f.fins.length) f.fins = f.fins.filter(([a]) => a < 0 || !(living(i) && f.room === g.room && (f.turn + 1) % 4 === g.turn && Math.min(f.width, g.width) >= ROUND));
    if (!living(i) || f.room !== g.room || (f.turn + 1) % 4 !== g.turn || Math.min(f.width, g.width) < ROUND) return;
    f.bend = { ...f.bend, rb: ROUND };
    g.bend = { ...g.bend, ra: ROUND };
    g.fins = g.fins.filter(([a, b]) => b > 1);
  });
  // The widest living room fronts swell out.
  faces.forEach((f, i) => { if (living(i) && !f.bend && f.width > 6 && f.turn === 2) f.bend = { bow: BOW }; });
  // South fronts follow the curve; the returns between them vanish.
  const south = walls.map((w, i) => ({ w, i })).filter(o => o.w.turn === 0 && o.w.a[1] > 6.5);
  // The stepped front starts its arc at the wall that stands out most.
  const s0 = steps || facet ? south.reduce((m, o) => o.w.a[1] > m.w.a[1] + 0.01 ? o : m) : south[0], s1 = south.at(-1);
  const gone = new Set();
  faces.forEach((f, i) => {
    if (steps || i < s0.i || i > s1.i) return;
    if (f.turn) { gone.add(i); return; }
    const { ra = 0 } = f.bend ?? {}, x = f.a[0], z = f.a[1];
    // A facet front has one flat pane a window; the others curve.
    const line = u => G(x + u) - z, n = f.cols.length;
    f.bend = { ra, at: facet ? u => { const c = Math.min(n - 1, Math.max(0, Math.floor(u / f.pitch))), a = c * f.pitch; return line(a) + (line(a + f.pitch) - line(a)) * (u - a) / f.pitch; } : line };
  });
  // A concrete blade stands between two homes on the south front.
  let last = null;
  faces.forEach((f, i) => {
    if (steps || i < s0.i || i > s1.i || gone.has(i) || walls[i].room < 0) return;
    const suite = rooms[walls[i].room].suite.name;
    if (last && last !== suite) f.fins.push([0, 0.8]);
    last = suite;
  });
  // The south east corner stays sharp; the east wall starts where the sweep ends.
  if (!steps) faces[s1.i + 1].bend = walls[s1.i + 1].a[1] > TIP + 0.01 ? { lo: walls[s1.i + 1].a[1] - TIP } : undefined;
  // The way out takes the window nearest to the plan's door.
  const doors = [];
  rooms.forEach((r, j) => {
    const out = r.fit?.out;
    if (!out) return;
    const mid = (out[0] + out[2]) / 2, t = OUT.findIndex(o => o[1] === (out[1] > 0 ? 1 : -1));
    const fi = faces.findIndex(f => group[f.room] === j && f.turn === t && Math.abs(f.a[1] - out[1]) < 0.01 && mid > Math.min(f.a[0], walls[faces.indexOf(f)].b[0]) && mid < Math.max(f.a[0], walls[faces.indexOf(f)].b[0]));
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
  const arc = (xa, za, xb, zb, s, out = 0) => {
    const pts = [], d = Math.sign(xb - xa), steps = [...new Set(walls.filter(w => w.turn % 2).map(w => w.a[0]))].filter(x => (x - xa) * d > 0.4 && (xb - x) * d > 0.4);
    const xs = [...steps.flatMap(x => [x - 1e-3 * d, x + 1e-3 * d]), ...Array.from({ length: 33 }, (_, i) => xa + (xb - xa) * i / 32).filter(x => !steps.some(k => Math.abs(k - x) < 0.2))].sort((a, b) => (a - b) * d);
    for (const x of xs) {
      const t = (x - xa) / (xb - xa), z = za + (zb - za) * t * t * t + s * out * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), 0.7), w = wallZ(Math.min(Math.max(x, Math.min(xa, xb) + LIP + 0.01), Math.max(xa, xb) - LIP - 0.01), s);
      pts.push({ p: /** @type {P2} */ ([x, z]), q: /** @type {P2} */ ([x, (Number.isFinite(w) ? w : z) - 0.2 * s]) });
    }
    return pts;
  };
  const X0 = facet ? s0.w.a[0] - LIP : WEST, sweep = Array.from({ length: 49 }, (_, i) => X0 + (EAST - X0) * i / 48).map(x => ({ p: /** @type {P2} */ ([x, edge(x)]), q: /** @type {P2} */ ([x, G(x) - 0.25]) }));
  sweep.push({ p: [EAST + LIP, TIP + LIP], q: [EAST - 0.25, TIP - 0.25] });
  const stepped = steps ? arc(s0.w.a[0] - LIP, s0.w.a[1] + LIP, s1.w.b[0] + LIP, s1.w.b[1] + LIP, 1) : [];
  // The north balcony runs from the bay to the corner.
  const nd = doors.find(d => d.turn === 2), n1 = nd?.face ?? -1, n0 = n1 < 0 ? -1 : (n1 + walls.length - 2) % walls.length;
  const back = nd ? arc(walls[n0].b[0], walls[n0].b[1] - LIP, walls[n1].b[0], walls[n1].b[1] - WRAP, -1, SWELL.north) : [];
  // The north west balcony turns the corner and runs down the west side: an L.
  const wrap = [];
  if (nd) {
    const [xw, zn] = walls[n1].b, q = /** @type {P2} */ ([xw + 0.2, zn + 0.2]);
    for (let k = 1; k <= 8; k++) { const a = k / 8 * Math.PI / 2; wrap.push({ p: /** @type {P2} */ ([xw - WRAP * Math.sin(a), zn - WRAP * Math.cos(a)]), q }); }
    wrap.push({ p: [xw - WRAP, zn + LEG - 0.9], q: [xw + 0.2, zn + LEG - 0.9] }, { p: [xw - LIP, zn + LEG], q: [xw + 0.2, zn + LEG] });
    back.push(...wrap);
  }
  const corner = i => {
    const w = walls[i], v = walls[(i + walls.length - 1) % walls.length], a = OUT[w.turn], b = OUT[v.turn], same = w.turn === v.turn;
    const mx = same ? a[0] : a[0] + b[0], mz = same ? a[1] : a[1] + b[1];
    return { p: /** @type {P2} */ ([w.a[0] + mx * LIP, w.a[1] + mz * LIP]), q: /** @type {P2} */ ([w.a[0] - mx * 0.2, w.a[1] - mz * 0.2]) };
  };
  // The slab follows curved glass at the same distance.
  const bent = (i, from = 0, to = Infinity) => {
    const f = faces[i], [lo, hi] = bendSpan(f), a = Math.max(lo, from), b = Math.min(hi, to), [tx, tz] = ALONG[f.turn], [nx, nz] = OUT[f.turn];
    return Array.from({ length: 13 }, (_, k) => {
      const u = a + (b - a) * k / 12, o = bendAt(f, u), s = (bendAt(f, Math.min(hi, u + 0.01)) - bendAt(f, Math.max(lo, u - 0.01))) / (Math.min(hi, u + 0.01) - Math.max(lo, u - 0.01)), l = Math.hypot(1, s);
      const at = d => /** @type {P2} */ ([f.a[0] + tx * (u - d * s / l) + nx * (o + d / l), f.a[1] + tz * (u - d * s / l) + nz * (o + d / l)]);
      return { p: at(LIP), q: at(-0.25) };
    });
  };
  const skip = (i, from, to) => from <= to ? i > from && i <= to : i > from || i <= to;
  /** An S curve from the ring's end to `to`; `next` gives the heading there. @param {P2} to @param {P2} next */
  const ease = (to, next) => {
    while (ring.length > 2 && ring.at(-1).p[0] > to[0] - 0.9) ring.pop();
    const from = ring.at(-1), a = from.p, b = ring.at(-2).p, unit = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
    const k = 0.4 * Math.hypot(to[0] - a[0], to[1] - a[1]), d0 = unit(a[0] - b[0], a[1] - b[1]), d1 = unit(next[0] - to[0], next[1] - to[1]);
    const c = [a, [a[0] + d0[0] * k, a[1] + d0[1] * k], [to[0] - d1[0] * k, to[1] - d1[1] * k], to];
    return Array.from({ length: 10 }, (_, j) => {
      const u = (j + 1) / 10, v = 1 - u, w = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u];
      return { p: /** @type {P2} */ ([0, 1].map(e => c.reduce((m, q, n) => m + q[e] * w[n], 0))), q: from.q };
    });
  };
  for (let i = 0; i < walls.length; i++) {
    if (i === s0.i) {
      // The slab swings out to the sweep in one curve, with no square step.
      if (facet && ring.length > 2) ring.push(...ease(sweep[0].p, sweep[1].p));
      ring.push(...(steps ? stepped : facet ? sweep : [...bent(i, 0, ROUND), ...sweep.filter(o => o.p[0] > WEST + ROUND + 0.1)]));
    }
    else if (skip(i, s0.i, s1.i) || i === (s1.i + 1) % walls.length) continue;
    else if (nd && i === (n0 + 1) % walls.length) ring.push(...back);
    else if (nd && (i === n1 || i === (n1 + 1) % walls.length)) continue;
    else if (faces[i].bend) ring.push(...(faces[i].bend.ra ? [] : [corner(i)]), ...bent(i));
    else if (!faces[(i + walls.length - 1) % walls.length].bend?.rb) ring.push(corner(i));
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
    if (d.turn === 2) {
      railOf(back, w.a[0], w.b[0] + 0.05, -1, [w.b[0], w.a[0]]);
      // The rail goes on round the corner to the end of the west leg.
      const r = rails.at(-1), [xw, zn] = w.b;
      if (r && wrap.length) { r.pop(); r.push(...wrap.slice(0, -1).map(o => { const dx = o.p[0] - xw, dz = Math.min(0, o.p[1] - zn), l = Math.hypot(dx, dz) || 1; return dz < -0.01 ? [o.p[0] - dx / l * 0.1, o.p[1] - dz / l * 0.1] : [o.p[0] + 0.1, o.p[1]]; }), [xw - WRAP + 0.1, zn + LEG - 0.15], [xw, zn + LEG - 0.15]); }
      balconies.push({ face: d.face, u0: 0.15, u1: f.width - 0.5 });
      continue;
    }
    const mine = walls.filter(o => o.turn === 0 && o.room >= 0 && rooms[o.room].suite === suite && rooms[o.room].name === 'LIV' && o.a[1] > 6.5 - (steps ? 2 : 0)), x0 = Math.min(...mine.map(o => o.a[0])), x1 = Math.max(...mine.map(o => o.b[0]));
    if (steps) {
      railOf(stepped, x0, x1 + LIP, 1, [x0, x1]);
      const end = stepped.find(o => Math.abs(o.p[0] - x1) < 0.01);
      if (end) screens.push([[x1, wallZ(x1 - 0.01, 1)], [x1, end.p[1] - 0.12]]);
      balconies.push({ face: d.face, u0: 0.15, u1: Math.min(f.width - 0.15, 6.2) });
      continue;
    }
    const on = sweep.filter(o => o.p[0] > x0 && o.p[0] < x1 && deep(o.p[0]) > 0.75).map(o => [o.p[0], o.p[1] - 0.1]), a = on[0], b = on.at(-1);
    rails.push([[a[0], G(a[0])], ...on, [b[0], G(b[0])]]);
    // A frosted screen parts two homes on one slab.
    if (x1 < EAST - 1) screens.push([[x1, G(x1)], [x1, G(x1) + deep(x1) - 0.12]]);
    const half = Math.min(2, f.width / 2 - 0.15);
    balconies.push({ face: d.face, u0: f.width / 2 - half, u1: f.width / 2 + half });
  }
  // The top roof ends on the curve too.
  // A round glass corner cuts the roof's square corner off.
  const rounds = faces.flatMap((f, i) => {
    const g = faces[next(i)];
    if (!f.bend?.rb || !g.bend?.ra) return [];
    const sx = -(OUT[f.turn][0] + OUT[g.turn][0]), sz = -(OUT[f.turn][1] + OUT[g.turn][1]);
    return [{ x: g.a[0], z: g.a[1], sx, sz, r: ROUND }];
  });
  const trim = (list, c) => list.flatMap(q => {
    const lo = Math.min(c.x, c.x + c.sx * c.r), hi = lo + c.r, x0 = Math.max(q[0], lo), x1 = Math.min(q[2], hi);
    if (x1 - x0 < 0.02 || (c.sz > 0 ? q[1] > c.z + c.r - 0.02 || q[3] < c.z : q[3] < c.z - c.r + 0.02 || q[1] > c.z)) return [q];
    const out = [], n = Math.max(1, Math.ceil((x1 - x0) / 0.25));
    // The parts beside the corner stay whole.
    if (q[0] < x0 - 0.02) out.push([q[0], q[1], x0, q[3]]);
    if (q[2] > x1 + 0.02) out.push([x1, q[1], q[2], q[3]]);
    for (let k = 0; k < n; k++) {
      const a = x0 + (x1 - x0) * k / n, b = x0 + (x1 - x0) * (k + 1) / n, d = Math.abs((a + b) / 2 - (c.x + c.sx * c.r)), z = c.z + c.sz * (c.r - Math.sqrt(Math.max(0, c.r * c.r - d * d)));
      const piece = c.sz > 0 ? [a, Math.max(q[1], z), b, q[3]] : [a, q[1], b, Math.min(q[3], z)];
      if (piece[3] - piece[1] > 0.02) out.push(piece);
    }
    return out;
  });
  const top = rounds.reduce(trim, solid).flatMap(q => {
    if (steps || !south.some(o => Math.abs(o.w.a[1] - q[3]) < 0.01)) return [q];
    const n = Math.ceil((q[2] - q[0]) / 0.5);
    return Array.from({ length: n }, (_, k) => { const x = q[0] + (q[2] - q[0]) * k / n, x1 = q[0] + (q[2] - q[0]) * (k + 1) / n; return [x, q[1], x1, Math.max(q[1] + 0.01, G((x + x1) / 2))]; });
  });
  // Each floor has its own mix of flats behind the same walls.
  const at = (f, u) => [f.a[0] + ALONG[f.turn][0] * u - OUT[f.turn][0] * 0.05, f.a[1] + ALONG[f.turn][1] * u - OUT[f.turn][1] * 0.05];
  const plans = Array.from({ length: floors }, (_, fl) => {
    const P = roomsOf(high, LEVELS[high].map(flat => variantOf(flat, f0 + fl)), front);
    // The way out stays at the door that the walls have.
    for (const r of P.rooms) { const base = r.fit?.out && rooms.find(o => o.suite.name === r.suite.name && o.fit?.out); if (base) r.fit = { ...r.fit, out: base.fit.out }; }
    const kinds = faces.map(f => {
      const [x, z] = at(f, f.width / 2), j = P.rooms.findIndex(({ rect: q }) => x > q[0] && x < q[2] && z > q[1] && z < q[3]);
      return f.width < 0.8 ? 'wall' : KIND[P.rooms[j]?.name] ?? 'wall';
    });
    return { rooms: P.rooms, group: P.group, kinds };
  });
  // Doors and balconies keep their faces when the returns go.
  const kept = faces.map((_, i) => i).filter(i => !gone.has(i)), to = o => ({ ...o, face: kept.indexOf(o.face) });
  return { f0, floors, stair: kept.findIndex(i => walls[i].turn === 2 && walls[i].room < 0 && Math.abs(walls[i].b[0] - CUT) < 0.01 && Math.abs(walls[i].a[0] - CUT - WIDE) < 0.01), rooms, group, plans: plans.map(p => ({ ...p, kinds: kept.map(i => p.kinds[i]) })), faces: kept.map(i => faces[i]), ring, solid: top, rails, screens, balconies: balconies.map(to), doors: doors.map(to) };
}

/**
 * The tower as vanLayout reads it.
 * `cx`, `cz`, `w` and `d` are the part of the top roof that takes gear.
 * @param {{ front?: 'facet' | 'sweep' | 'turn' | 'steps', floors?: number }} [o]
 */
export function bayShape({ front = 'facet', floors = BANDS[0].floors } = {}) {
  let f0 = 0;
  // `floors` is the count of plain floors under the penthouses.
  const stacks = BANDS.map((b, i) => (i ? b : { ...b, floors })).map(b => { const st = band(b, f0, front); f0 += b.floors; return { ...st, cx: 3.3, cz: -1, w: 22, d: 11 }; });
  return { kind: 'bay', podium: 4, w: 27 + WIDE, d: 24, at: [1.6 + WIDE / 2, -2], stacks };
}
