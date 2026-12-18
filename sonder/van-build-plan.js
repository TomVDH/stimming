// @ts-check
// The floor plan of the borrowed tower: six flats round a lift core.
// Every wall that meets the glass stands between two windows of the model.
import { Vector3 } from 'three';
import { planRooms } from '../shared/megacity/vancouver.js';

/** Floor height of the model, and the first floor line over the street. */
export const FLOOR = 2.8341, BASE = 3.63, FLOORS = 35, SETBACK = 30, CROWN_AT = 34;

// Rooms are [name, x0, z0, x1, z1] in metres, x east and z south.
// 'cont' is a second part of the room before it.
export const CORE = [-1.6, -4.4, 6.29, 0];
export const CORRIDOR = [[-3.1, -5.9, -1.6, 1.5], [-1.6, -5.9, 6.29, -4.4], [-1.6, 0, 6.29, 1.5]];
// Garbage, power and water, with a door on the corridor.
export const SERVICE = [3.82, 1.5, 6.29, 4.9];
// The rules come from a real floor of the same shape: Ethos, Burnaby, floors 11 to 33.
// The kitchen keeps a wall at the inner end; then the table, the sofa, the glass.
// Bedrooms open off the living room or a short hall; baths stand by the entry.
// `out` is the way to the balcony: the wall, and the leaf that opens, from x to x.
// `kit` is the kitchen's wall. ENS is a bath that opens from its bedroom.
export const FLATS = [
  // South west: the corner living room, the bedroom in the west bay, a den.
  { name: 'A', kit: [-4.22, 5.65, -4.22, 8.65], rooms: [
    ['LIV', -9.54, 5.5, -4.22, 9.87], ['cont', -6.92, 9.87, -4.22, 11.16],
    ['ENT', -5.2, -0.5, -3.1, 1.6], ['HAL', -5.6, 1.6, -4.22, 5.5], ['BA', -8.2, -0.5, -5.2, 1.6],
    ['BED', -11.62, -0.5, -8.2, 5.5], ['CL', -8.2, 1.6, -6.6, 3.2], ['ENS', -8.2, 3.2, -5.6, 5.5], ['W/D', -6.6, 1.6, -5.6, 3.2],
    ['DEN', -4.22, 1.6, -1.24, 3.5],
  ] },
  // South: one living room and kitchen takes the whole curve and its balcony (Tom, 2026-12-17).
  { name: 'B', out: ['s', -0.2, 0.81], kit: [3.05, 4.9, 6.2, 4.9], rooms: [
    ['LIV', -1.24, 4.9, 6.29, 9.1], ['cont', 6.29, 5.67, 9.06, 7.9],
    ['ENT', -1.24, 1.5, 0.6, 4.9], ['BA', 0.6, 1.5, 3.82, 3.3], ['W/D', 0.6, 3.3, 1.7, 4.9], ['DEN', 1.7, 3.3, 3.82, 4.9],
    ['BED', -4.22, 5.6, -1.24, 10.95], ['ENS', -4.22, 3.5, -2.4, 5.6], ['CL', -2.4, 3.5, -1.24, 5.6],
  ] },
  // South east: one long living room out to the corner and its balcony, two bedrooms to the east.
  { name: 'C', out: ['s', 10.2, 11.31], kit: [6.29, 2.4, 6.29, 5.6], rooms: [
    ['LIV', 6.29, 2.3, 14.82, 5.67], ['cont', 11.42, 5.67, 14.82, 6.77],
    ['ENT', 6.29, 0, 9.06, 2.3], ['HAL', 7.96, -4.0, 9.06, 0], ['BA', 6.29, -2.0, 7.96, 0], ['W/D', 6.29, -4.0, 7.96, -2.0],
    ['BED', 9.06, -0.71, 13.05, 2.3], ['BED', 9.06, -4.0, 13.05, -0.71],
  ] },
  // North east: the corner living room between two bedrooms.
  { name: 'D', kit: [7.06, -10.5, 7.06, -7.5], rooms: [
    ['LIV', 7.06, -10.6, 13.53, -7.2], ['ENT', 6.29, -7.2, 8.0, -4.0], ['BED', 4.05, -10.6, 7.06, -7.2], ['BA', 4.05, -7.2, 6.29, -5.9],
    ['BED', 9.9, -7.2, 13.53, -4.0], ['ENS', 8.0, -7.2, 9.9, -4.0],
  ] },
  // North: the living room fills the bay.
  { name: 'E', kit: [-3.5, -8.0, -0.6, -8.0], rooms: [
    ['LIV', -5.0, -12.62, 1.22, -8.0], ['ENT', -0.5, -8.0, 1.22, -5.9], ['BA', -2.9, -8.0, -0.5, -5.9], ['DEN', -5.0, -8.0, -2.9, -5.9],
    ['BED', 1.22, -10.8, 4.05, -7.2], ['W/D', 1.22, -7.2, 2.2, -5.9], ['CL', 2.2, -7.2, 4.05, -5.9],
  ] },
  // North west: the corner living room and its balcony.
  { name: 'F', out: ['n', -6.3, -5.33], kit: [-5.0, -9.3, -5.0, -6.1], rooms: [
    ['LIV', -9.32, -10.66, -5.0, -4.1], ['ENT', -5.0, -5.9, -3.1, -4.1], ['BED', -9.32, -4.1, -5.6, -0.5],
    ['BA', -5.6, -4.1, -4.1, -1.7], ['W/D', -4.1, -4.1, -3.1, -1.7], ['CL', -5.6, -1.7, -3.1, -0.5],
  ] },
];
// The top floors step back on the south side, and flat B loses 1.29 m.
// Its den becomes storage, so the sofa takes the back wall and faces the view.
export const TOP = FLATS.map(f => f.name !== 'B' ? f : { ...f, rooms: f.rooms.filter(r => r[0] !== 'DEN').map(r => r[0] === 'W/D' ? ['W/D', 0.6, 3.3, 3.82, 4.9] : r) });
// The last floor also steps in by 3 m on the north side.
// Flat C takes the north east; a lounge for the house stands before the lifts.
export const CROWN = [...TOP.filter(f => f.name === 'A' || f.name === 'B'),
  { ...FLATS[2], rooms: [
    ...FLATS[2].rooms.map(r => r[0] === 'HAL' ? ['HAL', 7.96, -5.0, 9.06, 0] : r),
    ['BED', 9.06, -7.55, 13.53, -4.0], ['DEN', 6.29, -7.55, 9.06, -5.0], ['CL', 6.29, -5.0, 7.96, -4.0],
  ] },
  { name: 'F', kit: [-3.1, -7.4, -3.1, -4.4], rooms: [
    ['LIV', -9.32, -7.55, -3.1, -4.1], ['ENT', -4.6, -4.1, -3.1, -2.7], ['W/D', -5.6, -4.1, -4.6, -2.7], ['BA', -5.6, -2.7, -3.1, -1.3],
    ['BED', -9.32, -4.1, -5.6, -0.5], ['CL', -5.6, -1.3, -3.1, -0.5],
  ] },
];
export const CROWN_CORRIDOR = [[-3.1, -4.4, -1.6, 1.5], [-1.6, 0, 6.29, 1.5]];
export const LOUNGE = [-3.1, -7.55, 6.29, -4.4];
// Some wide panes pass a wall: they part there.
const PARTS = [{ x: 13.03, z: -0.71 }, { x: -3.1, z: -7.64 }, { x: 6.29, z: -7.64 }, { x: 9.06, z: -7.64 }];

/** The wall that two rooms share, as a segment. */
export function sharedWall(a, b) {
  const x0 = Math.max(a[0], b[0]), x1 = Math.min(a[2], b[2]), z0 = Math.max(a[1], b[1]), z1 = Math.min(a[3], b[3]), u = x1 - x0, v = z1 - z0;
  if (Math.min(u, v) < -0.02 || Math.min(u, v) > 0.02) return { length: 0, seg: [0, 0, 0, 0], along: 'x' };
  return u > v ? { length: u, seg: [x0, z0, x1, z0], along: 'x' } : { length: v, seg: [x0, z0, x0, z1], along: 'z' };
}

// What a room may open from, best first. No main room opens from a bedroom or a bath.
const FROM = {
  LIV: ['ENT', 'HAL'], HAL: ['ENT', 'LIV'], BED: ['HAL', 'ENT', 'LIV'], DEN: ['HAL', 'LIV', 'ENT'], DIN: ['LIV', 'HAL', 'ENT'],
  BA: ['ENT', 'HAL'], ENS: ['BED'], 'W/D': ['ENT', 'HAL'], CL: ['BED', 'ENT', 'HAL'],
};
/**
 * The way through a flat from its front door: one door for each room.
 * @param {{ rooms: any[], kit?: number[] }} flat
 * @returns {{ room: number, from: number, seg: number[], along: string, open: boolean }[]} `from` is -1 for the corridor; `seg` is the doorway.
 */
export function doorsOf(flat, corridor = CORRIDOR) {
  const list = flat.rooms.map((r, i) => ({ i, name: r[0], q: r.slice(1) })), doors = [], done = new Set();
  const entry = list.find(r => r.name === 'ENT'), k = flat.kit;
  let home = [0, 0];
  // The doorway takes the end of the wall nearest the front door, clear of the kitchen.
  const place = (w, open) => {
    const i = w.along === 'x' ? 0 : 1, cross = w.seg[1 - i];
    let lo = w.seg[i] + 0.1, hi = w.seg[i + 2] - 0.1;
    if (k && Math.abs(k[1 - i] - cross) < 0.02 && Math.abs(k[3 - i] - cross) < 0.02) { if (k[i] - lo > hi - k[i + 2]) hi = Math.min(hi, k[i] - 0.1); else lo = Math.max(lo, k[i + 2] + 0.1); }
    const size = Math.min(hi - lo, open ? 1.8 : 0.85), a = Math.abs(lo - home[i]) < Math.abs(hi - home[i]) ? lo : hi - size;
    return i ? [cross, a, cross, a + size] : [a, cross, a + size, cross];
  };
  const front = corridor.map(c => sharedWall(entry.q, c)).sort((a, b) => b.length - a.length)[0];
  if (front.length >= 0.9) {
    const m = front.seg, c = [(m[0] + m[2]) / 2, (m[1] + m[3]) / 2], x = front.along === 'x';
    doors.push({ room: entry.i, from: -1, seg: x ? [c[0] - 0.45, c[1], c[0] + 0.45, c[1]] : [c[0], c[1] - 0.45, c[0], c[1] + 0.45], along: front.along, open: false });
    home = c;
    done.add(entry.i);
  }
  for (let more = true; more;) {
    more = false;
    for (const r of list) if (!done.has(r.i) && r.name !== 'cont') {
      const ways = list.filter(o => done.has(o.i) && FROM[r.name].includes(o.name)).map(o => ({ o, w: sharedWall(r.q, o.q) })).filter(x => x.w.length >= 0.75)
        .sort((a, b) => FROM[r.name].indexOf(a.o.name) - FROM[r.name].indexOf(b.o.name));
      if (!ways.length) continue;
      const { o, w } = ways[0], open = ['LIV', 'HAL'].includes(r.name), seg = place(w, open);
      if (Math.max(seg[2] - seg[0], seg[3] - seg[1]) < 0.55) continue;
      doors.push({ room: r.i, from: o.i, seg, along: w.along, open });
      done.add(r.i);
      more = true;
    }
  }
  return doors;
}

/** The plans of the three levels. */
export const LEVELS = [FLATS, TOP, CROWN];
/**
 * The flats as the planner reads them.
 * @param {number} high 0 a typical floor, 1 a floor over the step, 2 the last floor.
 * @param {any[]} [flats] Other flats for this level.
 */
export function flatRooms(high, flats = LEVELS[high]) {
  const rooms = [], group = [];
  if (high > 1) {
    // Three lift doors stand on the lounge's back wall.
    group.push(0);
    rooms.push({ suite: { name: 'lounge' }, name: 'LIV', cont: false, open: false, rect: LOUNGE, fit: { out: null, kit: null, ways: [-0.3, 2.25, 4.8].map(x => ({ seg: [x, -4.4, x + 1.05, -4.4], open: false, behind: 'CL' })) } });
  }
  for (const flat of flats) {
    const suite = { name: flat.name }, doors = doorsOf(flat, high > 1 ? CROWN_CORRIDOR : CORRIDOR);
    let at = -1;
    for (const [name, x0, z0, x1, z1] of /** @type {any[]} */ (flat.rooms)) {
      at++;
      const cont = name === 'cont', south = z1 > 7.3;
      // The step takes the south bay of flat A and 1.29 m of the curved front.
      if (high && cont && z0 > 9) continue;
      const own = flat.name === 'A' && name === 'LIV';
      const back = high && south && !own ? z1 - 1.29 : z1;
      group.push(cont ? rooms.length - 1 : rooms.length);
      // The planner knows an ensuite as a bath.
      const ways = doors.filter(d => d.from >= 0 && (d.room === at || d.from === at)).map(d => ({ seg: d.seg, open: d.open, behind: flat.rooms[d.room === at ? d.from : d.room][0].replace('ENS', 'BA') }));
      const z = flat.out?.[0] === 's' ? back : z0, out = flat.out && name === 'LIV' ? [flat.out[1], z, flat.out[2], z] : null;
      rooms.push({ suite, name: cont ? 'LIV' : name === 'ENS' ? 'BA' : name, cont, open: false, rect: [x0, z0, x1, back], ...(cont ? {} : { fit: { ways, out, kit: name === 'LIV' ? flat.kit : null } }) });
    }
  }
  return { rooms, group };
}

// The glass between each living room and its balcony: where its middle is, the way out, the leaf that opens.
const SLIDERS = [
  { x: -0.22, z: [7.5, 9.5], out: 1, leaf: [1.0, 2.14] },
  { x: 10.24, z: [5.4, 5.9], out: 1, leaf: [1.0, 2.14] },
  { x: -6.35, z: [-10.9, -10.4], out: -1, leaf: [0, 1.0] },
];
/**
 * The balcony doors among the model's windows.
 * @param {{ o: number[], r: number, w: number, h: number }[]} panes
 * @returns {{ pane: any, f: number, out: number, leaf: number[], id: number }[]} `out` is 1 when the pane's normal points outside.
 */
export function slidersOf(panes) {
  return panes.flatMap(p => {
    const f = Math.floor((p.o[1] - BASE + 0.1) / FLOOR), x = p.o[0] + Math.cos(p.r) * p.w / 2, z = p.o[2] - Math.sin(p.r) * p.w / 2;
    const id = SLIDERS.findIndex(s => p.w > 1.9 && Math.abs(x - s.x) < 0.3 && z > s.z[0] && z < s.z[1]);
    if (f < 0 || f >= FLOORS || id < 0) return [];
    const s = SLIDERS[id];
    return [{ pane: p, f, id, leaf: s.leaf, out: Math.sign(Math.cos(p.r) * s.out) }];
  });
}

const AXES = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const inside = (q, x, z) => x > q[0] - 0.06 && x < q[2] + 0.06 && z > q[1] - 0.06 && z < q[3] + 0.06;

/** @param {number} f */
const levelOf = f => f >= CROWN_AT ? 2 : f >= SETBACK ? 1 : 0;

/**
 * Puts the model's windows into the flats.
 * @param {{ o: number[], r: number, w: number, h: number }[]} panes
 * @returns {{ columns: any[], screens: number[], rest: number[], plan: any, cols: number }}
 */
export function planTower(panes) {
  const zones = [0, 1, 2].map(h => flatRooms(h));
  /** @type {Map<string, any>} */
  const columns = new Map();
  const screens = [], rest = [];
  const parts = panes.flatMap((p, i) => {
    const tx = Math.cos(p.r), tz = -Math.sin(p.r), far = c => (c.x - p.o[0]) * tx + (c.z - p.o[2]) * tz;
    const cut = PARTS.find(c => Math.hypot(p.o[0] + tx * far(c) - c.x, p.o[2] + tz * far(c) - c.z) < 0.1 && far(c) > 0.5 && far(c) < p.w - 0.5);
    if (!cut) return [{ p, i }];
    const a = far(cut);
    return [{ p: { ...p, w: a }, i }, { p: { ...p, o: [p.o[0] + tx * a, p.o[1], p.o[2] + tz * a], w: p.w - a }, i }];
  });
  parts.forEach(({ p, i }) => {
    const f = Math.floor((p.o[1] - BASE + 0.1) / FLOOR);
    if (f < 0 || f >= FLOORS) { rest.push(i); return; }
    const high = levelOf(f), { rooms, group } = zones[high];
    const tx = Math.cos(p.r), tz = -Math.sin(p.r), mx = p.o[0] + tx * p.w / 2, mz = p.o[2] + tz * p.w / 2;
    // Over the step this pane stands outside the curve: it screens the balcony.
    if (high && Math.abs(mx - 9.06) < 0.1 && mz > 5.6 && mz < 6.8) { screens.push(i); return; }
    // The room lies behind the pane; a pane that looks in turns round.
    // Curved panes stand up to 0.8 m off their room's front, so the test steps in.
    const find = (nx, nz) => { for (const s of [0.1, 0.45, 0.8]) { const j = rooms.findIndex(r => inside(r.rect, mx - nx * s, mz - nz * s)); if (j >= 0) return j; } return -1; };
    let r = p.r, nx = Math.sin(r), nz = Math.cos(r), j = find(nx, nz);
    const other = find(-nx, -nz);
    // A slanted pane with the same on both sides screens the balcony.
    const main = k => k < 0 ? -1 : group[k];
    if (main(other) === main(j) && Math.abs(Math.sin(p.r)) > 0.9 && Math.abs(Math.sin(2 * p.r)) > 0.3) { screens.push(i); return; }
    const gap = (k, s) => { const q = rooms[k].rect; return Math.abs(nx * s) > 0.7 ? Math.abs((nx * s > 0 ? q[2] : q[0]) - mx) : Math.abs((nz * s > 0 ? q[3] : q[1]) - mz); };
    // A slanted pane with a room behind it already faces out.
    if (other >= 0 && (j < 0 || Math.abs(Math.sin(2 * r)) < 0.3 && gap(other, -1) < gap(j, 1) - 0.3)) { j = other; r += Math.PI; nx = -nx; nz = -nz; }
    if (j < 0) { rest.push(i); return; }
    const turn = ((Math.round(r / (Math.PI / 2)) % 4) + 4) % 4, [ax, az] = AXES[turn], q = rooms[j].rect;
    // The pane in the frame of its room's wall: u along it, n out of it.
    const ux = az, uz = -ax, ends = [[p.o[0], p.o[2]], [p.o[0] + tx * p.w, p.o[2] + tz * p.w]].map(([x, z]) => ({ u: x * ux + z * uz, n: x * ax + z * az })).sort((a, b) => a.u - b.u);
    const front = Math.max(q[0] * ax + q[1] * az, q[2] * ax + q[3] * az), u0 = ends[0].u, span = ends[1].u - u0;
    const key = [turn, u0.toFixed(1), front.toFixed(1), high].join();
    let c = columns.get(key);
    if (!c) columns.set(key, c = { col0: columns.size, turn, high, span, offs: ends.map(e => e.n - front), x: ux * u0 + ax * front, z: uz * u0 + az * front, quads: [] });
    c.quads.push({ f, y: p.o[1] - BASE, h: p.h, pane: i });
  });
  const list = [...columns.values()], cols = list.length;
  const out = new Float32Array(cols * FLOORS * 4).fill(-1), shell = new Float32Array(cols * FLOORS * 8), homes = [];
  for (let f = 0; f < FLOORS; f++) {
    const faces = list.filter(c => c.quads.some(q => q.f === f)).map(c => {
      const [ax, az] = AXES[c.turn];
      return { rotY: c.turn * Math.PI / 2, origin: new Vector3(c.x, 0, c.z), normal: new Vector3(ax, 0, az), tangent: new Vector3(az, 0, -ax), floors: FLOORS, pent: 0, pitch: c.span, col0: c.col0, cols: [{ at: c.span / 2, w: c.span, door: false, kind: 'glass' }] };
    });
    const { rooms, group } = zones[levelOf(f)];
    planRooms({ out, shell, homes, cols }, /** @type {any} */ (faces), rooms, group, f);
  }
  return { columns: list, screens, rest, plan: Object.assign(out, { shell, homes, seed: 5 }), cols };
}
