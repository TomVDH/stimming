// @ts-check
// The floor plan of the borrowed tower: seven flats round a lift core.
// Every wall that meets the glass stands between two windows of the model.
import { Vector3 } from 'three';
import { planRooms } from '../shared/megacity/vancouver.js';

/** Floor height of the model, and the first floor line over the street. */
export const FLOOR = 2.8341, BASE = 3.63, FLOORS = 34, SETBACK = 30;

// Rooms are [name, x0, z0, x1, z1] in metres, x east and z south.
// 'cont' is a second part of the room before it.
export const CORE = [-1.2, -4.2, 4.8, 1.0];
export const CORRIDOR = [[-2.6, -5.6, 6.2, -4.2], [-2.6, 1.0, 6.2, 2.4], [-2.6, -4.2, -1.2, 1.0], [4.8, -4.2, 6.2, 1.0]];
export const FLATS = [
  // South west: the corner living room, two bedrooms.
  { name: 'A', rooms: [
    ['LIV', -9.54, 5.5, -4.22, 9.87], ['cont', -6.92, 9.87, -4.22, 11.16],
    ['BED', -11.62, -0.5, -8.2, 5.5], ['BA', -8.2, -0.5, -6.0, 2.4], ['W/D', -6.0, -0.5, -4.4, 2.4], ['ENT', -4.4, -0.5, -2.6, 2.4],
    ['KIT', -8.2, 2.4, -4.22, 5.5], ['HAL', -4.22, 2.4, -1.24, 4.2], ['BA', -4.22, 4.2, -1.24, 6.4], ['BED', -4.22, 6.4, -1.24, 10.95],
  ] },
  // South: the living room opens on the recessed balcony.
  { name: 'B', rooms: [
    ['LIV', -1.24, 4.3, 3.82, 9.5], ['ENT', -1.24, 2.4, 0.6, 4.3], ['BA', 0.6, 2.4, 3.0, 4.3], ['W/D', 3.0, 2.4, 3.82, 4.3],
    ['BED', 3.82, 4.5, 6.29, 8.85], ['CL', 3.82, 2.4, 6.29, 4.5],
  ] },
  // South east: the corner living room and its balcony.
  { name: 'C', rooms: [
    ['LIV', 9.06, 2.3, 14.82, 5.67], ['cont', 11.42, 5.67, 14.82, 6.77],
    ['ENT', 6.2, 1.0, 9.06, 2.4], ['BA', 6.29, 2.4, 9.06, 4.2], ['BED', 6.29, 4.2, 9.06, 7.6],
  ] },
  // East: a studio.
  { name: 'D', rooms: [['LIV', 9.06, -4.0, 13.05, 2.0], ['ENT', 6.2, -4.0, 9.06, -2.2], ['BA', 6.2, -2.2, 9.06, 0.0], ['W/D', 6.2, 0.0, 9.06, 1.0]] },
  // North east: the corner living room between two bedrooms.
  { name: 'E', rooms: [
    ['LIV', 7.06, -10.6, 13.53, -7.24], ['BED', 3.9, -10.6, 7.06, -7.24], ['BED', 9.9, -7.24, 13.53, -4.0],
    ['ENT', 6.2, -7.24, 8.0, -4.0], ['BA', 8.0, -7.24, 9.9, -4.0], ['BA', 3.9, -7.24, 6.2, -5.6],
  ] },
  // North: the living room fills the bay.
  { name: 'F', rooms: [
    ['LIV', -5.0, -12.62, 1.22, -7.6], ['BED', 1.22, -10.8, 3.9, -7.24], ['ENT', -0.4, -7.6, 1.22, -5.6], ['BA', -2.9, -7.6, -0.4, -5.6],
    ['W/D', -5.0, -7.6, -2.9, -5.6], ['CL', 1.22, -7.24, 3.9, -5.6],
  ] },
  // North west: the corner living room and its balcony.
  { name: 'G', rooms: [
    ['LIV', -9.32, -10.66, -5.0, -4.1], ['BED', -9.32, -4.1, -5.6, -0.5], ['ENT', -5.0, -5.6, -2.6, -4.1],
    ['BA', -5.6, -4.1, -2.6, -2.2], ['W/D', -5.6, -2.2, -2.6, -0.5],
  ] },
];

/** The flats as the planner reads them. @param {boolean} high The top floors step back on the south side. */
export function flatRooms(high) {
  const rooms = [], group = [];
  for (const flat of FLATS) {
    const suite = { name: flat.name };
    for (const [name, x0, z0, x1, z1] of /** @type {any[]} */ (flat.rooms)) {
      const cont = name === 'cont', south = z1 > 7.5;
      // The step takes the south bay of flat A and 1.29 m of the curved front.
      if (high && cont && z0 > 9) continue;
      const own = flat.name === 'A' && name === 'LIV';
      const back = high && south && !own ? z1 - 1.29 : z1;
      group.push(cont ? rooms.length - 1 : rooms.length);
      rooms.push({ suite, name: cont ? rooms[rooms.length - 1].name : name, cont, open: name === 'LIV', rect: [x0, z0, x1, back] });
    }
  }
  return { rooms, group };
}

const AXES = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const inside = (q, x, z) => x > q[0] - 0.06 && x < q[2] + 0.06 && z > q[1] - 0.06 && z < q[3] + 0.06;

/**
 * Puts the model's windows into the flats.
 * @param {{ o: number[], r: number, w: number, h: number }[]} panes
 * @returns {{ columns: any[], screens: number[], rest: number[], plan: any, cols: number }}
 */
export function planTower(panes) {
  const zones = [flatRooms(false), flatRooms(true)];
  /** @type {Map<string, any>} */
  const columns = new Map();
  const screens = [], rest = [];
  panes.forEach((p, i) => {
    const f = Math.floor((p.o[1] - BASE + 0.1) / FLOOR);
    if (f < 0 || f >= FLOORS) { rest.push(i); return; }
    const high = f >= SETBACK, { rooms, group } = zones[+high];
    const tx = Math.cos(p.r), tz = -Math.sin(p.r), mx = p.o[0] + tx * p.w / 2, mz = p.o[2] + tz * p.w / 2;
    // The room lies behind the pane; a pane that looks in turns round.
    // Curved panes stand up to 0.8 m off their room's front, so the test steps in.
    const find = (nx, nz) => { for (const s of [0.1, 0.45, 0.8]) { const j = rooms.findIndex(r => inside(r.rect, mx - nx * s, mz - nz * s)); if (j >= 0) return j; } return -1; };
    let r = p.r, nx = Math.sin(r), nz = Math.cos(r), j = find(nx, nz);
    const other = find(-nx, -nz);
    // A pane with one room on both sides screens the balcony.
    const main = k => k < 0 ? -1 : group[k];
    if (j >= 0 && main(other) === main(j) && Math.abs(Math.sin(p.r)) > 0.9 && Math.abs(Math.sin(2 * p.r)) > 0.3) { screens.push(i); return; }
    const gap = (k, s) => { const q = rooms[k].rect; return Math.abs(nx * s) > 0.7 ? Math.abs((nx * s > 0 ? q[2] : q[0]) - mx) : Math.abs((nz * s > 0 ? q[3] : q[1]) - mz); };
    if (other >= 0 && (j < 0 || gap(other, -1) < gap(j, 1) - 0.3)) { j = other; r += Math.PI; nx = -nx; nz = -nz; }
    if (j < 0) { rest.push(i); return; }
    const turn = ((Math.round(r / (Math.PI / 2)) % 4) + 4) % 4, [ax, az] = AXES[turn], q = rooms[j].rect;
    // The pane in the frame of its room's wall: u along it, n out of it.
    const ux = az, uz = -ax, ends = [[p.o[0], p.o[2]], [p.o[0] + tx * p.w, p.o[2] + tz * p.w]].map(([x, z]) => ({ u: x * ux + z * uz, n: x * ax + z * az })).sort((a, b) => a.u - b.u);
    const front = Math.max(q[0] * ax + q[1] * az, q[2] * ax + q[3] * az), u0 = ends[0].u, span = ends[1].u - u0;
    const key = [turn, u0.toFixed(1), front.toFixed(1), +high].join();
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
    const { rooms, group } = zones[+(f >= SETBACK)];
    planRooms({ out, shell, homes, cols }, /** @type {any} */ (faces), rooms, group, f);
  }
  return { columns: list, screens, rest, plan: Object.assign(out, { shell, homes, seed: 5 }), cols };
}
