// @ts-check
// Megacity near kit: one furniture layout per room, worked out before drawing.
// Each piece claims its space in turn; what does not fit stays out.
// The room shader reads the result from one texture and picks nothing itself.
import { DataTexture, FloatType, NearestFilter, RGBAFormat } from 'three';
import { LAMPS, LAMP_FROM, lampBox } from './lamps.js';
import { BEDROOM, FINDS, HOBBY, KITCHENS, MAIN, PICKS, RACK, SETS } from './sets.js';

/**
 * A room in its own frame: x from its left wall, z 0 at its front glass, back to -depth.
 * @typedef {object} RoomPlan
 * @property {number} f The floor.
 * @property {number} col The column that owns the room.
 * @property {number} use 1 living, 2 bed, 3 kitchen, 4 dining, 5 study.
 * @property {any} [suite] The flat; rooms of one flat on a floor share it.
 * @property {number} width Wall to wall, with the 0.12 m walls.
 * @property {number} depth Glass to back wall.
 * @property {number} pitch The front's window pitch.
 * @property {number[]} gL Glass on the left wall: from and to, metres from the front.
 * @property {number[]} gR The same on the right wall.
 * @property {number[]} gF Glass along the front: from and to, metres from the left wall.
 * @property {number} sills One bit per front window over a spandrel.
 * @property {boolean} open A living room with its kitchen on the back wall.
 * @property {number[]} behind What a doorway at the left and right end shows; 0 is no doorway.
 * @property {number[] | null} wing The room's other part: x0, x1, z0, z1.
 * @property {boolean} ahead The owner window looks in through the front.
 * @property {number} at0 The room's left wall in the owner face's metres.
 * @property {{ frame: number[], out?: { side: string, from: number, to: number } | null, kit: Wall | null, ways: (Wall & { open: boolean, behind: number })[] }} [fit] A drawn plan's kitchen wall, doorways and place: its turn, left wall and front. `out` is the balcony door.
 * @property {number} ownerAt The owner window's middle, metres from that wall.
 *
 * @typedef {{ side: Side, from: number, to: number }} Wall A stretch of wall: x on the back wall, z on a side wall.
 * @typedef {number[]} Box x0, x1, y0, y1, z0, z1
 * @typedef {'l' | 'r' | 'b'} Side The left, right or back wall.
 * @typedef {[Side, number]} Place A wall, and how far along it.
 * @typedef {{ row: number, x: number, y: number, z: number, span: number, mir: boolean, turn: boolean }} Item
 * @typedef {object} Layout
 * @property {Item[]} items
 * @property {number[]} door Left, right, state (0 none, 1 shut, 2 open), the room behind.
 * @property {number[]} [ways] The other doorways, each as one number.
 * @property {number[]} tv The screen's centre, its foot, its side (-1, 1, 0 the back wall), 1 when present.
 * @property {number[]} lamp The fixture and its place.
 * @property {number[]} [spot] A large room's second light on the ceiling: x, z, strength.
 * @property {number[]} [rug] The rug's middle and half its size: x, z, half width, half depth.
 * @property {number[]} art The hang and its centre; -1 is bare.
 * @property {number[]} who The figure, its place and the way it faces; -1 is nobody.
 * @property {number[]} sill One code per front window.
 * @property {number} cat 0 none, 1 to 3.
 * @property {number} counter Half the kitchen's width.
 * @property {boolean} disco
 * @property {string} rare The rare find's name, or empty.
 * @property {{ name: string, boxes: Box[], on?: string }[]} claims What each thing takes; `on` is what it stands on or sits in.
 */

/** The room shader's limits. */
export const MAX_ITEMS = 8, MAX_BOXES = 40, MAX_BALLS = 6;
/** Texels per room, and rooms per row of the texture. */
export const REC = 16, REC_ROW = 64;
const WALL = 0.12, CEIL = 2.75, GAP = 0.02;

/** The same numbers always give the same choice, 0 to 1. */
const hash = (/** @type {number[]} */ ...n) => {
  let a = 0x9E3779B9;
  for (const v of n) { a = Math.imul(a ^ (v | 0), 0x85EBCA6B); a ^= a >>> 13; a = Math.imul(a, 0xC2B2AE35); a ^= a >>> 16; }
  return (a >>> 0) / 4294967296;
};
const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v));
/** True when two boxes share space. */
export const meets = (/** @type {Box} */ a, /** @type {Box} */ b, tol = GAP) => Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > tol && Math.min(a[3], b[3]) - Math.max(a[2], b[2]) > tol && Math.min(a[5], b[5]) - Math.max(a[4], b[4]) > tol;

/**
 * One set's boxes in the room, as the shader builds them.
 * @param {Item} it @param {number} depth
 * @returns {Box[]}
 */
export function itemBoxes(it, depth) {
  const k = it.mir ? -1 : 1;
  return SETS[it.row].map(b => {
    const ball = b[6] >= 100, anchor = b[7] ?? 0, s0 = (b[8] ?? 0) * it.span, s1 = ball ? s0 : (b[9] ?? 0) * it.span;
    const u0 = k * ((ball ? b[0] - b[1] : b[0]) + s0), u1 = k * ((ball ? b[0] + b[1] : b[1]) + s1);
    const y0 = ball ? b[2] - b[1] : b[2], y1 = ball ? b[2] + b[1] : b[3], v0 = ball ? b[4] - b[1] : b[4], v1 = ball ? b[4] + b[1] : b[5];
    const lo = Math.min(u0, u1), hi = Math.max(u0, u1), z = anchor < 0.5 ? it.z : anchor < 1.5 ? -depth : 0;
    return it.turn ? [it.x + v0, it.x + v1, it.y + y0, it.y + y1, z + lo, z + hi] : [it.x + lo, it.x + hi, it.y + y0, it.y + y1, z + v0, z + v1];
  });
}
const hull = (/** @type {Box[]} */ bs) => [0, 1, 2, 3, 4, 5].map(i => bs.reduce((a, b) => (i % 2 ? Math.max : Math.min)(a, b[i]), i % 2 ? -Infinity : Infinity));

// Half the width a figure takes, by scene.
const WIDE = [0.3, 0.3, 0.6, 0.4, 0.35, 0.25, 0.5, 0.35, 0.4, 0.4, 0.55, 0.95, 1.05, 0.45, 0.4, 0.95, 0.8, 0.4, 0.85, 0.4, 0.3, 0.3, 0.3, 0.4, 0.95, 0.4, 0.95, 0.45, 0.45, 0.7, 1.05, 1, 0.6, 0.85, 1, 0.75, 0.55, 0.95, 0.75, 0.8, 0.7];
// Who is home, by the room's use: everyday scenes, then uncommon, then rare.
/** @type {Record<number, number[][]>} */
const HOME = {
  1: [[0, 1, 28, 3, 26, 27, 36, 18, 4, 5, 10, 28], [6, 8, 9, 11, 12, 13, 14, 17, 19, 30, 32, 38], [16, 24, 31, 33, 34, 35, 37, 39]],
  2: [[28, 27, 1, 17, 14, 28, 27, 0], [9, 8, 13, 39], [35, 33, 32, 16]],
  4: [[15, 15, 15, 15, 15, 15, 15, 11, 11, 31]],
  5: [[3, 1, 25, 8, 10, 27, 0, 11]],
};
/** These sit, so they take a seat when the room has one. */
const SITS = new Set([13, 18, 27, 28, 36]);
// Ways to hang: the shader's number, half the width, the lower and upper edge.
const HANGS = [[0.1, 0.71, 1.23, 1.87], [0.28, 0.55, 1.4, 2.1], [0.42, 0.72, 1.07, 2.03], [0.53, 0.15, 1.15, 1.95], [0.62, 0.85, 1.38, 1.72], [0.95, 0.36, 1.19, 1.91]];
// Each pendant: its drop from the ceiling, its half width, its depth under its centre.
const DROP = [0.45, 0.6, 0.55, 0.5, 0.7, 0.6, 0.5], SHADE = [0.17, 0.28, 0.29, 0.42, 0.24, 0.3, 0.06], UNDER = [0.17, 0.15, 0.29, 0.06, 0.32, 0.3, 0.06];

// The fixtures of `lamps.js`: each one's number and the box it fills round its mount.
const FIXED = LAMPS.map((l, i) => ({ ...l, fx: LAMP_FROM + i, box: lampBox(l), neon: l.name.startsWith('Neon') }));
/** A list in strides, so the next in line is another sort of lamp. @param {number[]} list */
const stride = list => { const step = [7, 11, 13, 17].find(s => list.length % s) ?? 1; return list.map((_, i) => list[i * step % list.length]); };
const numbers = (/** @type {(l: typeof FIXED[number]) => boolean} */ keep) => FIXED.filter(keep).map(l => l.fx);
// What a room may take, by its light. A neon sign belongs in a dim room.
const LIGHTS = {
  warm: stride([...Array.from({ length: 19 }, (_, i) => i), ...numbers(l => !l.hue)]),
  cool: stride([7, 7, 7, 8, 8, 9, 11, 11, 2, 2, ...numbers(l => l.on === 'ceiling' && !l.name.includes('lantern'))]),
  dim: stride([12, 12, 14, 14, 10, 16, 18, 13, ...numbers(l => l.on !== 'ceiling')]),
};
// Where a wall light hangs, and the lowest a lamp may hang where people walk.
const SCONCE = 1.6, HEAD = 1.9;

/**
 * Lays out one room.
 * @param {RoomPlan} room
 * @param {number} kind The room's light: 1 warm, 2 cool, 3 a TV.
 * @param {number} seed The tower's seed.
 * @returns {Layout}
 */
export function layRoom(room, kind, seed) {
  const { width, depth, use, open } = room;
  // Neighbours sit far apart on this lattice, so they seldom pick the same thing.
  const spread = (room.col * 0.7548776662 + room.f * 0.569840291) % 1;
  const h = (/** @type {number} */ salt) => hash(seed, room.f, room.col, salt);
  const key = (/** @type {number} */ salt) => (spread + hash(seed, salt)) % 1;
  // The room's own kind of each main piece.
  const own = (/** @type {number[]} */ rows, /** @type {number} */ salt) => rows[Math.floor(h(salt) * rows.length)];
  const SOFA = own(MAIN.sofa, 71), ARM = own(MAIN.armchair, 72), LOW = own(MAIN.low, 74), DINE = own(MAIN.dining, 75), TV = own(MAIN.tv, 76), DESK = own(MAIN.desk, 77);
  const pick = (/** @type {any[]} */ list, /** @type {number} */ v) => list[Math.min(list.length - 1, Math.floor(v * list.length))];
  const X0 = WALL, X1 = width - WALL, W = X1 - X0, cx = width / 2, Z0 = -depth;
  // Each room pulls its pieces a little along its walls, so stacked plans differ.
  const sway = (h(66) - 0.5) * 1.4, pull = (h(67) - 0.5) * 1.4;

  /** @type {Layout} */
  const out = { items: [], door: [0, 0, 0, 0], tv: [0, 0, 0, 0], lamp: [9, cx, CEIL, Z0 / 2], art: [-1, cx], who: [-1, 0, 0, 1], sill: [], cat: 0, counter: W / 2, disco: false, rare: '', claims: [] };
  /** Ways through: they stay free. @type {Box[]} */
  const clear = [];
  let boxes = 0, balls = 0;

  /** Stretches with no wall: glass, and the mouth of the wing. @type {Record<Side, number[][]>} */
  const gaps = { l: [], r: [], b: [] };
  if (room.gL[1] > room.gL[0]) gaps.l.push([-room.gL[1], -room.gL[0]]);
  if (room.gR[1] > room.gR[0]) gaps.r.push([-room.gR[1], -room.gR[0]]);
  if (room.wing) {
    const [a, b, c, d] = room.wing;
    if (b < 0.1) { gaps.l.push([c, d]); clear.push([X0, X0 + 0.8, 0, 2, c, d]); }
    else if (a > width - 0.1) { gaps.r.push([c, d]); clear.push([X1 - 0.8, X1, 0, 2, c, d]); }
    else if (d < Z0 + 0.1) { gaps.b.push([a, b]); clear.push([a, b, 0, 2, Z0, Z0 + 0.8]); }
  }
  /** A drawn plan's doorways: nothing stands before them. @type {Record<Side, number[][]>} */
  const ways = { l: [], r: [], b: [] };
  const solid = (/** @type {Side} */ side, /** @type {number} */ a, /** @type {number} */ b) => !gaps[side].some(g => Math.min(b, g[1]) - Math.max(a, g[0]) > 0.05);

  // The floor a piece may stand on: the main part, or the wing.
  const areas = [[X0, X1, Z0, -0.03], ...(room.wing ? [[room.wing[0] + WALL, room.wing[1] - WALL, room.wing[2] + WALL, room.wing[3] - WALL]] : [])];
  const inside = (/** @type {Box} */ b) => b[3] < CEIL && areas.some(a => b[0] > a[0] - GAP && b[1] < a[1] + GAP && b[4] > a[2] - GAP && b[5] < a[3] + 0.001);
  const free = (/** @type {Box[]} */ bs, /** @type {string[]} */ skip = [], way = true) => bs.every(b => inside(b) && !out.claims.some(c => !skip.includes(c.name) && c.boxes.some(q => meets(b, q))) && !(way && clear.some(q => meets(b, q))));
  const claim = (/** @type {string} */ name, /** @type {Box[]} */ bs, on = '') => { out.claims.push(on ? { name, boxes: bs, on } : { name, boxes: bs }); };
  /**
   * Puts one set in the room when every box of it fits.
   * @param {string} name @param {Partial<Item> & { row: number }} o @param {{ lane?: Box | null, on?: string, way?: boolean }} [how] lane: floor that must be free too.
   */
  const put = (name, o, how = {}) => {
    const it = { x: cx, y: 0, z: 0, span: W, mir: false, turn: false, ...o }, bs = itemBoxes(it, depth);
    const nBall = SETS[it.row].filter(b => b[6] >= 100).length, nBox = bs.length - nBall;
    if (out.items.length >= MAX_ITEMS || boxes + nBox > MAX_BOXES || balls + nBall > MAX_BALLS) return false;
    if (!free(bs, [], how.way) || (how.lane && !free([how.lane], [], !room.fit))) return false;
    out.items.push(it);
    boxes += nBox; balls += nBall;
    claim(name, bs, how.on);
    return true;
  };
  /**
   * Stands a set with its back to a wall, at the first place that fits.
   * The set's own x runs out from the wall. `walk` is the free floor before it; `off` is how far out it stands.
   * @param {string} name @param {number} row @param {Place[]} places
   */
  const against = (name, row, places, walk = 0, off = 0, glass = false) => {
    const b = hull(SETS[row]), front = b[1] + off;
    for (const [side, at] of places) {
      if (glass ? ways[side].some(g => Math.min(at + b[5], g[1]) - Math.max(at + b[4], g[0]) > 0.05) : !solid(side, at + b[4], at + b[5])) continue;
      const o = side === 'b' ? { row, x: at, z: Z0 + off, turn: true } : { row, x: side === 'l' ? X0 + off : X1 - off, z: at, mir: side === 'r' };
      const a0 = at + b[4] * 0.6, a1 = at + b[5] * 0.6;
      const lane = !walk ? null : side === 'b' ? [a0, a1, 0, 1, Z0 + front, Z0 + front + walk] : side === 'l' ? [X0 + front, X0 + front + walk, 0, 1, a0, a1] : [X1 - front - walk, X1 - front, 0, 1, a0, a1];
      if (put(name, o, { lane })) return { side, at };
    }
    return null;
  };
  // Places along some walls for a piece len long, from the best one out.
  const along = (/** @type {Side[]} */ walls, /** @type {number} */ len, /** @type {number} */ best, from = Z0, front = -0.35) => {
    /** @type {Place[]} */
    const list = [];
    for (const side of walls) {
      const lo = (side === 'b' ? X0 : from) + len / 2 + 0.03, hi = (side === 'b' ? X1 - 0.03 : front) - len / 2;
      if (hi < lo) continue;
      const mid = clamp(side === 'b' ? cx + sway : best + pull, lo, hi);
      list.push([side, mid]);
      for (let k = 1; k < 24; k++) for (const v of [mid - k * 0.25, mid + k * 0.25]) if (v >= lo && v <= hi) list.push([side, v]);
    }
    return list;
  };

  // The doorway comes first: the plan fixed it.
  const ends = [0, 1].filter(e => room.behind[e]);
  const fit = room.fit;
  if (fit) {
    out.ways = [];
    // The way to the balcony stays free.
    if (fit.out) {
      const { side, from, to } = fit.out;
      if (side !== 'f') ways[/** @type {Side} */ (side)].push([from, to]);
      clear.push(side === 'f' ? [from, to, 0, 2.05, -0.9, 0] : side === 'b' ? [from, to, 0, 2.05, Z0, Z0 + 0.9] : side === 'l' ? [X0, X0 + 0.9, 0, 2.05, from, to] : [X1 - 0.9, X1, 0, 2.05, from, to]);
    }
    for (const w of fit.ways) {
      // A bedroom door stands open as often as shut; a bath door stays shut.
      const state = w.open ? 1 : w.behind === 2 || w.behind === 3 ? 0 : h(80 + out.ways.length) < 0.5 ? 1 : 0, back = w.side === 'b';
      gaps[w.side].push([w.from, w.to]);
      ways[w.side].push([w.from, w.to]);
      clear.push(back ? [w.from, w.to, 0, 2.05, Z0, Z0 + 0.9] : w.side === 'l' ? [X0, X0 + 0.9, 0, 2.05, w.from, w.to] : [X1 - 0.9, X1, 0, 2.05, w.from, w.to]);
      if (back && !out.door[2]) out.door = [w.from, w.to, state + 1, w.behind];
      else if (out.ways.length < 4) out.ways.push(1 + (back ? 2 : w.side === 'l' ? 0 : 1) + 3 * state + 6 * w.behind + 48 * Math.round((back ? w.from : -w.to) / 0.05) + 24576 * Math.round((w.to - w.from) / 0.15));
    }
  } else if (!open && use !== 3 && W > 2.6 && ends.length) {
    const end = pick(ends, h(2)), dw = use === 1 ? clamp(W - 2.6, 0.9, 2) : 0.9, x0 = end ? X1 - 0.3 - dw : X0 + 0.3;
    out.door = [x0, x0 + dw, dw > 1 || h(80) < 0.62 ? 2 : 1, room.behind[end]];
    clear.push([x0, x0 + dw, 0, 2.05, Z0, Z0 + (use === 2 ? 0.7 : 0.9)]);
    // An open leaf stands square to the wall, on the jamb nearest the corner.
    if (dw <= 1 && out.door[2] > 1.5) { const x = end ? x0 + dw : x0 - 0.04; claim('door leaf', [[x, x + 0.04, 0, 2.03, Z0, Z0 + 0.85]]); boxes++; }
  }
  /** @type {Side} */
  const first = out.door[2] ? (out.door[0] > cx ? 'l' : 'r') : h(3) < 0.5 ? 'l' : 'r';
  /** @type {Side} */
  const other = first === 'l' ? 'r' : 'l';

  // A kitchen keeps the back wall, on its longest solid stretch, no wider than a real one.
  let back = Z0, aside = false;
  if (fit?.kit) {
    const { side } = fit.kit, from = side === 'b' ? Math.max(fit.kit.from, X0 + 0.02) : Math.max(fit.kit.from, Z0 + 0.02), to = side === 'b' ? Math.min(fit.kit.to, X1 - 0.02) : Math.min(fit.kit.to, -0.05), at = (from + to) / 2, span = to - from, body = Math.floor(h(61) * 4), left = side === 'l';
    if (side === 'b' ? put('kitchen', { row: KITCHENS.b[body], x: at, span }, { way: false }) : put('kitchen', { row: KITCHENS[left ? 'l' : 'r'][body], x: left ? X0 : X1, z: at, span, turn: true, mir: true }, { way: false })) {
      out.counter = span / 2;
      if (side === 'b') { out.lamp[1] = at; back = Z0 + 1.5; } else aside = true;
      // In a shallow room the cook's lane gives way to the table.
      clear.push(side === 'b' ? [from, to, 0, 2, Z0 + 0.72, Z0 + (depth < 3 ? 1.33 : 1.5)] : left ? [X0 + 0.72, X0 + 1.5, 0, 2, from, to] : [X1 - 1.5, X1 - 0.72, 0, 2, from, to]);
    }
  } else if (open || use === 3) {
    const cuts = [X0, ...gaps.b.flat().map(v => clamp(v, X0, X1)).sort((a, b) => a - b), X1];
    let run = [X0, X0];
    for (let i = 0; i < cuts.length; i += 2) if (cuts[i + 1] - cuts[i] > run[1] - run[0]) run = [cuts[i], cuts[i + 1]];
    const wide = Math.min(run[1] - run[0], 4.4), x = h(4) < 0.5 ? run[0] + wide / 2 : run[1] - wide / 2, body = Math.floor(h(61) * 4);
    if (wide > 1.8 && put('kitchen', { row: KITCHENS.b[body], x, span: wide }, { way: false })) {
      out.counter = wide / 2;
      out.lamp[1] = x;
      back = Z0 + 1.5;
      if (depth > (open ? 5.4 : 4.2) && W > 3 && put('island', { row: 81 + body % 2, x: clamp(x, X0 + 1.3, X1 - 1.3) })) back = Z0 + 3.2;
      clear.push([x - wide / 2, x + wide / 2, 0, 2, Z0 + 0.72, Z0 + 1.5]);
    }
  }
  const kitchen = back > Z0 || aside, dep = -back;
  // The sofa takes the part of the room the kitchen leaves.
  const kz = aside && fit?.kit ? (fit.kit.from + fit.kit.to) / 2 : 0, mid = !aside || !fit?.kit ? back * (fit?.kit ? 0.35 : 0.55) : kz < Z0 * 0.5 ? fit.kit.to / 2 : (Z0 + fit.kit.from) / 2;
  /** @type {Side[]} */
  const walls = kitchen ? [first, other] : [first, other, 'b'];

  /** Seats: the place, the way a sitter faces, the piece. @type {{ x: number, z: number, way: number, on: string }[]} */
  const seats = [];
  /** @type {{ x: number, y: number, z: number, on: string } | null} */
  let table = null;
  /** @type {{ side: Side, at: number } | null} */
  let desk = null;
  /** @type {number[] | null} */
  let rug = null;
  const lowTable = (/** @type {number} */ x, /** @type {number} */ z, turn = false) => {
    // It stands a little off the middle, or square to it when there is no place.
    for (const k of [0.36, 0]) if (put('low table', { row: LOW, x: turn ? x + (h(68) - 0.5) * k : x, z: turn ? z : z + (h(68) - 0.5) * k, turn })) { table = { x: turn ? x + (h(68) - 0.5) * k : x, y: 0.4, z: turn ? z : z + (h(68) - 0.5) * k, on: 'low table' }; return; }
  };
  const lounge = () => {
    // In a drawn plan the sofa may stand before tall glass.
    const s = against('sofa', SOFA, along(walls, 2, mid, back), 0.35) ?? (fit ? against('sofa', SOFA, along([first, other], 2, mid, back), 0.35, 0, true) ?? against('sofa', SOFA, along(['b'], 2, 0), 0.35) : null);
    if (!s) return false;
    if (s.side === 'b') {
      lowTable(s.at, Z0 + 1.6, true);
      return true;
    }
    const left = s.side === 'l', way = left ? 1 : -1, wall = left ? X0 : X1;
    for (const dz of [0.4, -0.4]) seats.push({ x: wall + way * 0.42, z: s.at + dz, way, on: 'sofa' });
    // The table stands within reach of the sofa, not in the middle of the room.
    lowTable(wall + way * 1.6, s.at);
    // An armchair faces the sofa over the table; in a narrow room its back is to the wall.
    const far = left ? Math.min(wall + 3.4, X1) : Math.max(wall - 3.4, X0);
    // Some rooms have no armchair, and some have two.
    const chairs = h(69) < 0.15 ? 0 : h(69) < 0.72 ? 1 : 2, from = Math.floor(h(70) * 5), steps = [0, 0.45, 0.9, -0.5, -0.95];
    let sat = 0;
    if (W > 3.2) for (let i = 0; i < 5 && sat < chairs; i++) {
      const dz = steps[(from + i) % 5];
      if (!put('armchair', { row: ARM, x: far, z: s.at + dz, mir: left })) continue;
      seats.push({ x: far - way * 0.42, z: s.at + dz, way: -way, on: 'armchair' });
      sat++;
    }
    return true;
  };
  const dining = () => {
    for (const z of [mid, mid + 0.4, mid - 0.4, -1.5]) for (const x of [cx + sway * 0.4, cx, cx - 0.5, cx + 0.5]) for (const turn of h(78) < 0.5 ? [true, false] : [false, true]) if (put('dining table', { row: DINE, x, z, turn })) { table = { x, y: 0.76, z, on: 'dining table' }; return true; }
    return false;
  };
  const deskAt = (/** @type {number} */ row) => {
    desk = against('desk', row, along(walls, row === 91 ? 2.62 : 1.62, mid, back));
    if (desk && desk.side !== 'b') seats.push({ x: desk.side === 'l' ? X0 + 1.08 : X1 - 1.08, z: desk.at, way: desk.side === 'l' ? -1 : 1, on: 'desk' });
    return !!desk;
  };
  // With a drawn kitchen the table stands between it and the sofa.
  const meal = () => {
    if (!fit?.kit) return;
    const { side, from, to } = fit.kit, at = (from + to) / 2, w = room.wing;
    /** @type {number[][]} */
    const spots = side === 'b' ? [...(w ? [[(w[0] + w[1]) / 2, (w[2] + w[3]) / 2]] : []), [at, Z0 + 2.5], [at, Z0 + 2.9], [at, -0.74], [at - 0.4, -0.74], [at + 0.4, -0.74]] : [0, 0.4, -0.4, 0.8, -0.8].flatMap(dz => [2.3, 2.6].map(dx => [side === 'l' ? X0 + dx : X1 - dx, at + dz]));
    for (const [x, z] of spots) for (const turn of [false, true]) if (put('dining table', { row: DINE, x, z, turn })) { table = { x, y: 0.76, z, on: 'dining table' }; return; }
  };
  const living = () => { if (!lounge() && !dining()) against('armchair', ARM, along(walls, 0.82, mid, back)); };

  // A bedroom: who sleeps there picks the bed, and each other piece finds its own wall.
  const bedroom = () => {
    const who = h(63), area = W * depth, kind = who < 0.13 ? 'kids' : who < (area < 9.5 ? 0.45 : 0.22) ? 'single' : 'double';
    const turnTo = (/** @type {number[]} */ rows, /** @type {number} */ salt) => { const k = Math.floor(h(salt) * rows.length); return [...rows.slice(k), ...rows.slice(0, k)]; };
    const order = /** @type {Side[]} */ (h(5) < 0.3 ? ['b', first, other] : h(5) < 0.65 ? [first, other, 'b'] : [other, first, 'b']), best = Math.max(mid, Z0 + 1.3);
    /** @type {{ side: Side, at: number } | null} */
    let bed = null;
    let row = 0;
    for (const r of [...turnTo(BEDROOM[kind], 73), ...turnTo(BEDROOM.single, 74), BEDROOM.double[0]]) {
      const b = hull(SETS[r]), len = b[5] - b[4];
      row = r;
      // The first choice leaves room for a table on each side.
      bed = against('bed', r, along(order, len + 1, best), 0.45) ?? against('bed', r, along(order, len + 0.02, best), 0.45) ?? against('bed', r, along(order, len + 0.02, mid, Z0, -0.06));
      if (bed) break;
    }
    if (!bed) return;
    const b = hull(SETS[row]), { side, at } = bed, long = b[1] > 1.5, foot = BEDROOM.foot[Math.floor(h(82) * 2)];
    // The rug reaches out from under the bed.
    const out1 = long ? 1.35 : 1.3;
    rug = side === 'b' ? [at, Z0 + out1, b[5] + 0.5, 0.9] : [side === 'l' ? X0 + out1 : X1 - out1, at, 0.9, b[5] + 0.5];
    // Two alike, two that differ, one, or none.
    const pair = h(83), a = Math.floor(h(84) * BEDROOM.bedside.length), c = pair < 0.45 ? a : (a + 1 + Math.floor(h(85) * (BEDROOM.bedside.length - 1))) % BEDROOM.bedside.length, way = h(86) < 0.5 ? 1 : -1;
    const beside = (/** @type {number} */ n, /** @type {number} */ k) => against('bedside', BEDROOM.bedside[n], [[side, at + k * (b[5] + 0.26)]]);
    if (pair < 0.92) { const one = beside(a, way); if (pair < 0.68 || !one) beside(c, -way); }
    if (long && kind === 'double' && h(87) < 0.35) against('foot', foot, [[side, at]], 0.4, b[1] + 0.03);
    // Clothes first, then things that tell who lives there. No kind comes twice.
    const young = kind === 'kids', W2 = BEDROOM.wall, deal = [
      turnTo(young ? [24, 25, ...BEDROOM.wardrobe.slice(0, 2)] : [...BEDROOM.wardrobe, 24, 25, ...BEDROOM.wardrobe], 88)[0],
      ...turnTo(young ? [W2[3], W2[4], W2[5], W2[6], W2[7], 30] : kind === 'single' ? [W2[1], W2[2], W2[5], 27, 29, 30, 31] : [W2[0], W2[1], W2[2], 24, 26, 27, 28, 30, 31, 25], 89),
    ], want = 1 + (h(90) < 0.75 ? 1 : 0) + (area > 11 && h(99) < 0.6 ? 1 : 0);
    const walls2 = /** @type {Side[]} */ ((h(101) < 0.5 ? ['l', 'r', 'b'] : ['b', 'r', 'l']).sort((p, q) => Number(p === side) - Number(q === side)));
    let got = 0;
    for (const r of deal) {
      if (got >= want) break;
      const q = hull(SETS[r]);
      if (against('wall piece', r, along(walls2, q[5] - q[4] + 0.04, Z0 * (0.2 + 0.6 * h(104 + got))), 0.4, 0.02 - Math.min(0.02, q[0]))) got++;
    }
  };

  /* ---------- the main pieces ---------- */
  const luck = h(92);
  meal();
  if (use === 1 && kind !== 3 && W > 2.4 && depth > 3.2 && luck < 0.0375) {
    // One unicorn in 800 rooms, then 33 odd finds, a wall of monitors, dust sheets.
    const row = luck < 0.0012 ? 89 : luck < 0.0262 ? FINDS[Math.floor(h(93) * FINDS.length)] : luck < 0.032 ? 91 : 92;
    const name = row === 89 ? 'unicorn' : row === 91 ? 'monitors' : row === 92 ? 'dust sheets' : 'find';
    let ok = false;
    if (row === 91) ok = deskAt(91);
    else if (row === 46 || row === 54) ok = !kitchen && !gaps.b.length && !out.door[2] && put(name, { row });
    // It stands by the glass, where it shows.
    else for (const z of [-1.5, -1.9, -2.3, -1.2]) for (const x of [cx, cx - 0.6, cx + 0.6, cx - 1.2, cx + 1.2]) if (!ok) ok = put(name, { row, x, z });
    if (ok) out.rare = name;
    if (ok && row === 89) living();
  }
  if (out.rare) { /* The find has the room. */ } else if (use === 1 && kind === 3) {
    // The screen stands on one wall; the sofa faces it from a fair distance.
    let seen = false;
    for (const [side, at] of along(walls, 1.8, mid, back)) {
      const was = [out.items.length, out.claims.length, boxes, balls];
      if (!against('TV', TV, [[side, at]], 0.5)) continue;
      const left = side === 'l', way = left ? -1 : 1, wall = left ? X0 : X1, x = left ? Math.min(wall + 3.9, X1) : Math.max(wall - 3.9, X0);
      const seat = side === 'b' ? { row: SOFA, x: at, z: Math.min(Z0 + 3.6, -0.5), mir: true, turn: true } : { row: SOFA, x, z: at, mir: left };
      seen = (side === 'b' || Math.abs(x - wall) < 3.8 && solid(left ? 'r' : 'l', at - 1, at + 1) || Math.abs(x - wall) >= 3.8) && put('sofa', seat);
      if (seen) {
        out.tv = [at, 0.75, side === 'b' ? 0 : left ? -1 : 1, 1];
        if (side !== 'b') {
          for (const dz of [0.4, -0.4]) seats.push({ x: x + way * 0.42, z: at + dz, way, on: 'sofa' });
          if (Math.abs(x - wall) > 2.7) lowTable(x + way * 1.5, at);
        }
        break;
      }
      // No place for the sofa: the screen moves on too.
      out.items.length = was[0]; out.claims.length = was[1]; boxes = was[2]; balls = was[3];
    }
    if (!seen) living();
  } else if (use === 1) {
    const way = h(62);
    if (fit) living();
    else if (!(way < 0.12 ? deskAt(DESK) : way < 0.24 && !fit && dining())) living();
  } else if (use === 2) {
    bedroom();
  } else if (use === 4) dining();
  else if (use === 5) deskAt(DESK);
  // A great room holds a second group: seats or a table out on the floor, in the wing first.
  if (use === 1 && !out.rare && (room.wing || W * dep > 20)) {
    const had = out.claims.some(c => c.name === 'sofa'), ate = out.claims.some(c => c.name === 'dining table');
    const spots = areas.slice().reverse().flatMap(([a, b, c, d]) => {
      const list = [];
      for (let x = a + 0.6; x < b - 0.5; x += 0.4) for (let z = Math.max(c, back) + 0.6; z < d - 0.5; z += 0.4) list.push([x, z]);
      const mx = (a + b) / 2, mz = (Math.max(c, back) + d) / 2;
      return list.sort((p, q) => Math.hypot(p[0] - mx, p[1] - mz) - Math.hypot(q[0] - mx, q[1] - mz));
    });
    const sofaOut = () => {
      // A seat out on the floor faces its table, with 0.35 m to walk behind it.
      for (const [x, z] of spots) for (const way of h(9) < 0.5 ? [1, -1] : [-1, 1]) {
        const bx = x - way * 0.9, lane = [Math.min(bx - way * 0.35, bx + way * 1.95), Math.max(bx - way * 0.35, bx + way * 1.95), 0, 1, z - 1, z + 1];
        if (!put('sofa', { row: SOFA, x: bx, z, mir: way < 0 }, { lane })) continue;
        for (const dz of [0.4, -0.4]) seats.push({ x: bx + way * 0.42, z: z + dz, way, on: 'sofa' });
        if (put('low table', { row: LOW, x: bx + way * 1.6, z }) && !table) table = { x: bx + way * 1.6, y: 0.4, z, on: 'low table' };
        return;
      }
    };
    if (!had) sofaOut();
    if (!ate) for (const [x, z] of spots) {
      if (!put('dining table', { row: DINE, x, z }, { lane: [x - 0.9, x + 0.9, 0, 1, z - 1.2, z + 1.2] })) continue;
      table = { x, y: 0.76, z, on: 'dining table' };
      break;
    }
  }
  // Something small stands on the table.
  const t = /** @type {{ x: number, y: number, z: number, on: string } | null} */ (table), dk = /** @type {{ side: Side, at: number } | null} */ (desk);
  if (t && key(102) < 0.85) put('table top', { row: PICKS[2][Math.floor(h(8) * PICKS[2].length)], x: t.x, y: t.y, z: t.z }, { on: t.on });
  // A living room has one more piece on a free wall: records, plants, a trunk, a chest.
  if (use === 1 && !out.rare && h(105) < 0.5) {
    const r = [24, 27, 28, 30, 31][Math.floor(h(106) * 5)], q = hull(SETS[r]);
    against('side piece', r, along(/** @type {Side[]} */ ([other, first, ...(kitchen ? [] : ['b'])]), q[5] - q[4] + 0.04, back * h(107), back), 0.45, 0.02 - q[0]);
  }
  // The rug lies under the table, or under the middle of the room.
  if (use !== 3 && h(108) < 0.87) {
    const [x, z, a, b] = rug ?? (t ? [t.x, t.z, 1 + 0.5 * h(109), 0.9 + 0.5 * h(110)] : [cx + sway * 0.3, back * 0.5, W * 0.3, -back * 0.22]), hw = clamp(a, 0.5, Math.min(2, W / 2 - 0.15)), hd = clamp(b, 0.5, Math.min(2, depth / 2 - 0.15));
    out.rug = [clamp(x, X0 + hw + 0.05, X1 - hw - 0.05), clamp(z, Z0 + hd + 0.05, -hd - 0.1), hw, hd];
  }
  // Books take a free stretch of the back wall.
  if (!kitchen && !out.rare && (use === 5 || use === 1 && h(64) < 0.6)) for (const [, x] of along(['b'], 1, 0)) if (solid('b', x - 0.5, x + 0.5) && put('bookcase', { row: 85, x: x - 0.7 })) break;

  /* ---------- the light ---------- */
  /** @param {number} fx @returns {number[] | null} */
  const lamp = fx => {
    const own = FIXED[fx - LAMP_FROM];
    if (own) {
      const [lo, hi] = own.box, at = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => [x + lo[0], x + hi[0], y + lo[1], Math.min(y + hi[1], CEIL - 0.01), z + lo[2], z + hi[2]];
      const light = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => [fx, x + own.at[0], y + own.at[1], z + own.at[2]];
      if (own.on === 'ceiling') {
        // A long one hangs over a table only.
        for (const [x, z] of [...(t ? [[t.x, t.z]] : []), ...(CEIL + lo[1] < HEAD ? [] : [[cx, back * 0.6], [cx - W / 5, back * 0.5], [cx + W / 5, back * 0.5], [cx, Z0 / 2]])]) {
          const b = at(x, CEIL, z);
          if (!free([b], [], false)) continue;
          claim('pendant', [b]);
          return light(x, CEIL, z);
        }
        return null;
      }
      if (own.on === 'wall') {
        for (const [, x] of along(['b'], hi[0] - lo[0] + 0.1, 0)) {
          const b = at(x, SCONCE, Z0);
          if (!solid('b', b[0], b[1]) || out.door[2] && b[1] > out.door[0] - 0.1 && b[0] < out.door[1] + 0.1 || !free([b])) continue;
          claim(own.neon ? 'neon' : 'wall light', [b]);
          return light(x, SCONCE, Z0);
        }
        return null;
      }
      // A standing lamp takes a corner, or a place beside the seats.
      for (const z of [back - lo[2] + 0.06, mid - 1.3, mid + 1.3, -1]) for (const x of [X1 - hi[0] - 0.05, X0 - lo[0] + 0.05]) {
        const b = at(x, 0, z);
        if (!free([b])) continue;
        claim('lamp', [b]);
        return light(x, 0, z);
      }
      return null;
    }
    if (fx < 7) {
      // A pendant hangs over the table, or over the middle of the room.
      for (const [x, z] of [...(t ? [[t.x, t.z]] : []), [cx, back * 0.6], [cx - W / 5, back * 0.5], [cx + W / 5, back * 0.5]]) {
        const y = CEIL - DROP[fx], r = SHADE[fx], b = [x - r, x + r, y - UNDER[fx], CEIL - 0.01, z - r, z + r];
        if (!free([b], [], false)) continue;
        claim('pendant', [b]);
        return [fx, x, y, z];
      }
      return null;
    }
    // The cabinet strip shines on the counter.
    if (fx === 11) return kitchen && !aside ? [fx, out.lamp[1], 1.42, Z0 + 0.3] : null;
    if (fx < 10) return [fx, cx, CEIL, Z0 / 2];
    if (fx === 10 || fx === 16) return [fx, cx, CEIL - 0.4, Z0 + 0.25];
    if (fx === 15) {
      // A desk lamp needs a desk.
      if (!dk || dk.side === 'b') return null;
      const x = dk.side === 'l' ? X0 + 0.42 : X1 - 0.42, z = dk.at - 0.6, b = [x - 0.1, x + 0.14, 0.77, 1.11, z - 0.06, z + 0.06];
      if (!free([b])) return null;
      claim('desk lamp', [b], 'desk');
      return [fx, x, 1.06, z];
    }
    if (fx > 16) {
      // The grow light brings its plant rack; the neon ring needs bare wall.
      const rack = fx === 17, half = rack ? 0.62 : 0.3;
      for (const [, x] of along(['b'], half * 2, 0)) {
        const b = rack ? [x - half, x + half, 1.62, 1.9, Z0 + 0.15, Z0 + 0.6] : [x - half, x + half, 1.2, 1.8, Z0, Z0 + 0.05];
        if (!solid('b', x - half, x + half) || !free([b]) || rack && !put('grow rack', { row: RACK, x, z: Z0, turn: true })) continue;
        claim(rack ? 'grow light' : 'neon', [b]);
        return [fx, x, rack ? 1.85 : 1.5, Z0 + (rack ? 0.4 : 0.1)];
      }
      return null;
    }
    // A standing lamp takes a corner, or a place beside the seats.
    const r = fx === 14 ? 0.31 : fx === 12 ? 0.22 : 0.36, y = fx === 12 ? 1.85 : fx === 13 ? 1.45 : 1.05;
    for (const z of [back + r + 0.06, mid - 1.3, mid + 1.3, -1]) for (const x of [X1 - r - 0.05, X0 + r + 0.05, cx]) {
      const b = [x - r, x + r, 0, y + 0.16, z - r, z + r];
      if (!free([b])) continue;
      if (fx === 12) {
        // An arc lamp's base takes the corner; its shade reaches into the room.
        const sx = x + (x > cx ? -0.85 : 0.85), s = [sx - r, sx + r, y - 0.16, y + 0.2, z - r, z + r];
        if (x === cx || x > cx !== sx > cx || !free([s], [], false)) continue;
        claim('lamp', [b]);
        claim('lamp shade', [s]);
        return [fx, sx, y, z];
      }
      claim('lamp', [b]);
      return [fx, x, y, z];
    }
    return null;
  };
  const ball = [cx - 0.18, cx + 0.18, CEIL - 0.6, CEIL - 0.01, Z0 / 2 - 0.18, Z0 / 2 + 0.18];
  if (!out.rare && kind !== 2 && h(91) < 0.014 && balls < MAX_BALLS && free([ball], [], false)) { claim('disco ball', [ball]); balls++; out.disco = true; out.rare = 'disco'; }
  const order = kind === 3 ? LIGHTS.dim : kind === 2 ? LIGHTS.cool : LIGHTS.warm, start = Math.floor(key(41) * order.length);
  for (const fx of out.disco ? [7] : out.rare === 'dust sheets' ? [6, 9] : [...order.slice(start), ...order.slice(0, start)]) { const l = lamp(fx); if (l) { out.lamp = l; break; } }

  /* ---------- who is home ---------- */
  const cast = (/** @type {number} */ who) => {
    // A sitter takes the free seat nearest the glass.
    if (SITS.has(who)) for (const s of [...seats].sort((a, b) => b.z - a.z)) {
      const b = [s.x - 0.2, s.x + 0.2, 0.65, 1.35, s.z - 0.2, s.z + 0.2];
      if (!free([b], [s.on], false)) continue;
      claim('figure', [b], s.on);
      return [who, s.x, s.z, s.way];
    }
    // A card turns to the eye, so it needs depth too.
    const w = WIDE[who], d = Math.max(0.22, w * 0.6), from = h(98), zs = who === 35 ? [Z0 + 0.5] : who > 32 && who < 35 ? [-1.4, -1.8] : [-0.95, -1.3, -0.75, -1.7, -2.2];
    for (const z of zs) for (let k = 0; k < 9; k++) {
      const x = X0 + w + ((from + k / 9) % 1) * Math.max(W - 2 * w, 0), b = [x - w, x + w, 0, 2, z - d, z + d];
      if (!free([b])) continue;
      claim('figure', [b]);
      return [who, x, z, h(97) < 0.5 ? -1 : 1];
    }
    return null;
  };
  if (!out.disco && use !== 3) {
    const set = HOME[use] ?? HOME[5], tier = h(94), list = set[Math.min(set.length - 1, tier < 0.78 ? 0 : tier < 0.97 ? 1 : 2)];
    // One living room in fifteen has a lit fir. Who does not fit gives way to one person alone.
    const wants = [...(use === 1 && h(945) < 0.066 ? [40] : []), ...(h(95) < 0.44 ? [pick(list, h(96)), pick([28, 27, 0, 1, 3], h(961)), 0, 1] : [])];
    for (const who of wants) { const p = cast(who); if (p) { out.who = p; break; } }
  }

  /* ---------- small pieces in what is left ---------- */
  const corner = (/** @type {string} */ name, /** @type {number} */ shelf) => {
    const n = key(100 + shelf), row = h(141 + shelf) < 0.12 ? 90 : n < 0.82 ? PICKS[shelf][Math.floor(n / 0.82 * PICKS[shelf].length)] : -1;
    if (row < 0) return;
    const b = hull(itemBoxes({ row, x: 0, y: 0, z: 0, span: W, mir: false, turn: false }, depth));
    for (const side of h(111 + shelf) < 0.5 ? [other, first] : [first, other]) if (put(name, { row, x: side === 'l' ? X0 - b[0] + 0.03 : X1 - b[1] - 0.03, z: shelf ? Z0 - b[4] + 0.03 : Math.min(-0.5 - 0.5 * h(114), -b[5] - 0.06) })) return;
  };
  if (!out.rare) {
    corner('window corner', 0);
    if (!kitchen && W > 2.6) corner('back corner', 1);
  }
  // A hobby stands against a free stretch of the back wall; a bedroom takes the quieter ones.
  if (!kitchen && !out.rare && use !== 4 && out.lamp[0] !== 17 && h(19) < (use === 5 ? 0.6 : 0.42)) {
    const list = use === 2 ? HOBBY.slice(0, 6) : HOBBY, from = Math.floor(key(191) * list.length);
    for (const row of [...list.slice(from), ...list.slice(0, from)].slice(0, 5)) { const q = hull(SETS[row]); if (against('hobby', row, along(['b'], q[5] - q[4] + 0.04, 0), 0.25)) break; }
  }
  // Art takes bare back wall that nothing hides.
  if (h(113) >= 0.25) {
    const k = h(117), all = [...HANGS, [0.66 + 0.24 * k, 0.22 + 0.3 * k, 1.35 - 0.16 * k, 1.75 + 0.16 * k]], n = Math.floor(key(119) * all.length), [d0, d1] = out.door;
    for (const [hang, half, y0, y1] of [...all.slice(n), ...all.slice(0, n)]) {
      const at = along(['b'], half * 2 + 0.2, 0).find(([, x]) => {
        // The door's frame and its light switch stay bare.
        if (!solid('b', x - half, x + half) || out.door[2] && x + half > d0 - 0.3 && x - half < d1 + 0.3) return false;
        const b = [x - half - 0.05, x + half + 0.05, y0, y1, Z0, Z0 + 0.6];
        return !out.claims.some(c => c.boxes.some(q => meets(b, q)));
      });
      if (!at) continue;
      claim('art', [[at[1] - half, at[1] + half, y0, y1, Z0, Z0 + 0.03]]);
      out.art = [hang, at[1]];
      break;
    }
  }
  // One lamp cannot light a large room: the part farthest from it gets a ceiling light.
  const floorArea = areas.reduce((a, [x0, x1, z0, z1]) => a + (x1 - x0) * (z1 - z0), 0);
  if (floorArea > 20 && !out.disco) {
    const [, lx, , lz] = out.lamp, far = (/** @type {number[]} */ p) => Math.hypot(p[0] - lx, p[1] - lz);
    const spots = areas.flatMap(([x0, x1, z0, z1]) => [0.25, 0.5, 0.75].flatMap(u => [0.25, 0.5, 0.75].map(v => [x0 + (x1 - x0) * u, z0 + (z1 - z0) * v])));
    const [x, z] = spots.reduce((a, b) => far(b) > far(a) ? b : a);
    out.spot = [x, z, 0.45 + 0.3 * h(133)];
  }
  // Each window may have a small thing, one that stays lit, or a paper star.
  const panes = Math.min(8, Math.ceil(width / room.pitch - 0.01));
  if (h(611) < 0.06 && room.ahead) out.cat = 1 + Math.floor(h(612) * 3);
  for (let i = 0; i < 8; i++) {
    let code = 0;
    if (i < panes) {
      // Only a pane of real glass has a sill: the wing may stand where the front would be.
      const glass = i * room.pitch > room.gF[0] - 0.1 && (i + 1) * room.pitch < room.gF[1] + 0.1;
      const own = h(220 + i) < 0.11, side = h(240 + i) < 0.5 ? 0 : 1, at = (i + (side ? 0.71 : 0.29)) * room.pitch, sill = room.sills >> i & 1, y = sill ? 0.83 : 0.44;
      // The cat has its window to itself.
      const b = [at - 0.33, at + 0.33, sill ? y : 0, y + (own ? 0.95 : 0.42), -0.32, -0.06], cat = out.cat && i === Math.floor(room.ownerAt / room.pitch);
      if ((own || h(200 + i) < 0.55) && glass && !cat && free([b])) { claim('window thing', [b]); code = own ? 11 + Math.floor(3.999 - Math.sqrt(h(280 + i)) * 3.999) : 1 + Math.floor(h(280 + i) * 10); }
      const sx = (i + (side ? 0.28 : 0.72)) * room.pitch, s = [sx - 0.21, sx + 0.21, CEIL - 0.84, CEIL - 0.4, -0.22, -0.18];
      code += 16 * side;
      if (glass && h(260 + i) < 0.035 && free([s])) { claim('paper star', [s]); code += 32; }
    }
    out.sill.push(code);
  }
  return out;
}

/** A set's place as one number: row, mirror, quarter turn, height in centimetres. @param {Item} it */
const codeOf = it => it.row + (it.mir ? 200 : 0) + (it.turn ? 400 : 0) + 800 * Math.round(it.y * 100);

/**
 * Writes one layout as the room shader reads it.
 * 0 doorway, 1 TV, 2 lamp, 3 art, 4 figure, 5 windows, flags and kitchen, 6 on the sets, 14 other doorways, 15 second light.
 * @param {Layout} l @param {Float32Array} data @param {number} at The first number of the record.
 */
export function packRoom(l, data, at) {
  const four = (/** @type {number} */ i) => l.sill.slice(i, i + 4).reduce((a, v, k) => a + v * 64 ** k, 0);
  data.set([...l.door, ...l.tv, ...l.lamp, ...l.art, 0, 0, ...l.who, four(0), four(4), (l.disco ? 1 : 0) + 2 * l.cat, l.counter], at);
  for (let i = 0; i < REC - 6; i++) { const it = l.items[i]; data.set(it ? [it.x, it.span, it.z, codeOf(it)] : [0, 0, 0, -1], at + (6 + i) * 4); }
  data.set([0, 1, 2, 3].map(i => l.ways?.[i] ?? 0), at + (REC - 2) * 4);
  // The rug as one number: its middle and half its size, in 0.1 m steps.
  const step = (/** @type {number} */ v, /** @type {number} */ top) => clamp(Math.round(v * 10), 0, top), g = l.rug;
  data.set([...(l.spot ?? [0, 0, 0]), g ? 1 + step(g[0], 127) + 128 * step(-g[1], 127) + 16384 * step(g[2] - 0.5, 15) + 262144 * step(g[3] - 0.5, 15) : 0], at + (REC - 1) * 4);
}

/** The texture that holds every near room's layout. @param {number} [rooms] The most rooms it holds. */
export function makeLayouts(rooms = 4096) {
  const w = REC * REC_ROW, rows = Math.ceil(rooms / REC_ROW), data = new Float32Array(w * rows * 4), texture = new DataTexture(data, w, rows, RGBAFormat, FloatType);
  texture.magFilter = texture.minFilter = NearestFilter;
  let n = 0;
  const all = {
    texture, data,
    /** Adds one room. @param {Layout} l @returns {number} Its number. */
    add(l) {
      if (n >= rows * REC_ROW) throw new Error('rooms: the layouts are full');
      packRoom(l, data, n * REC * 4);
      texture.needsUpdate = true;
      return n++;
    },
  };
  // Room 0 is bare: shops and lobbies furnish themselves.
  all.add({ items: [], door: [0, 0, 0, 0], tv: [0, 0, 0, 0], lamp: [9, 0, 0, 0], art: [-1, 0], who: [-1, 0, 0, 1], sill: [], cat: 0, counter: 0, disco: false, rare: '', claims: [] });
  return all;
}
