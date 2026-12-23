/* ---------- press: a scored grid pops its cubes loose ---------- */
// A tile is one scored cube in the bar's top two layers.
// Scores close it on every side; whole soap holds it below.
// A press sinks the tile; holding spreads the crack ring by ring.
// Letting go pops each sunk cube up and out, in a wave.
import { rnd } from './util.ts';
import { type LaunchField, type PressState, type Vec2 } from './types.ts';
import { game } from './state.ts';
import { creak, crunch, hardness } from './sound.ts';
import { arm, place, PMAX, PX, PY, PZ, rebuild, spawn, VX, VY, VZ, wakePiece } from './pieces.ts';
import { nowS, reduce } from './main.ts';
import { wake } from './loop.ts';
import { bond, box, colTop, COORD, DIM, groups, measure, owner, STRIDE } from './bar.ts';
import { NC, NX, NY, NZ, type Piece, SCORE, SY, SZ, TAU, type Vec3 } from './values.ts';
export const TILE_MAX = 96, TILES_MAX = 64, SINK = 0.45, HOLD = 0.16, RING_DT = 0.22;
export const tMark = new Int32Array(NC), tHas = new Int32Array(NC), inTile = new Uint8Array(NC);
export const ZERO: LaunchField = { nx: 0, ny: 0, nz: 0, push: 0, wx: 0, wy: 0, wz: 0, fx: 0, fy: 0, fz: 0 };
// How far a bar cell sits under its column's top.
export const depthOf = (id: number) => colTop[COORD[0][id] + NX * COORD[2][id]] - 1 - COORD[1][id];
// The bond from a cell to its neighbour at step s along axis a.
export const bondTo = (id: number, a: number, s: number) => (s > 0 ? bond[a][id] : bond[a][id - STRIDE[a]]);

// Floods the cells of one tile from a seed.
// tileOk tells if they make a closed, scored cube.
export function floodTile(seed: number, tag: number) {
  game.tileOk = false;
  if (owner[seed] !== game.bar.id || depthOf(seed) >= SCORE || COORD[1][seed] === 0) return [];
  const tile = [seed];
  tMark[seed] = tag;
  for (let h = 0; h < tile.length; h++) {
    const c = tile[h];
    // A tile on the mat has nothing to crack free from.
    if (COORD[1][c] === 0) return tile;
    for (let a = 0; a < 3; a++) for (let s = -1; s <= 1; s += 2) {
      const k = COORD[a][c] + s;
      if (k < 0 || k >= DIM[a]) continue;
      const n = c + s * STRIDE[a];
      if (tMark[n] === tag || owner[n] !== game.bar.id || bondTo(c, a, s) || depthOf(n) >= SCORE) continue;
      tMark[n] = tag;
      tile.push(n);
      if (tile.length > TILE_MAX) return tile;
    }
  }
  // Each side neighbour must lie across a score.
  let scored = false;
  for (const c of tile) for (let a = 0; a < 3; a += 2) for (let s = -1; s <= 1; s += 2) {
    const k = COORD[a][c] + s;
    if (k < 0 || k >= DIM[a]) continue;
    const n = c + s * STRIDE[a];
    if (owner[n] !== game.bar.id || tMark[n] === tag) continue;
    if (!bondTo(c, a, s)) return tile;
    scored = true;
  }
  game.tileOk = scored;
  return tile;
}
// The pressed tile, then rings of scored tiles around it.
// Null when the press lands on no closed cube.
export function pressPlan(seed: number): number[][][] | null {
  const plan = ++game.tStamp, first = floodTile(seed, ++game.tStamp);
  if (!game.tileOk) return null;
  for (const id of first) tHas[id] = plan;
  const rings: number[][][] = [[first]];
  let count = 1;
  for (let r = 0; r < rings.length && count < TILES_MAX; r++) {
    const next: number[][] = [];
    for (const tile of rings[r]) for (const c of tile) for (let a = 0; a < 3; a += 2) for (let s = -1; s <= 1; s += 2) {
      const k = COORD[a][c] + s;
      if (k < 0 || k >= DIM[a] || count >= TILES_MAX) continue;
      const n = c + s * STRIDE[a];
      if (owner[n] !== game.bar.id || Math.abs(tHas[n]) === plan || !bondTo(c, a, s) || depthOf(n) >= SCORE) continue;
      const t = floodTile(n, ++game.tStamp);
      // A failed flood marks its cells, so no seed retries them.
      for (const id of t) tHas[id] = game.tileOk ? plan : -plan;
      if (game.tileOk) { next.push(t); count++; }
    }
    if (next.length) rings.push(next);
  }
  return rings;
}
// The bar's top cell under a point on its top face.
export function seedAt(q: Vec3, F: number) {
  const i = Math.floor(q[0]), k = Math.floor(q[2]);
  if (i < 0 || i >= NX || k < 0 || k >= NZ || F < 1 || F > NY) return -1;
  const id = i + SY * (F - 1) + SZ * k;
  return owner[id] === game.bar.id ? id : -1;
}
// For keys: the pressable cube nearest the bar's middle.
export function gridPlan() {
  if (!game.bar?.cells.length) return null;
  const cx = (box.lo[0] + box.hi[0] + 1) / 2, cz = (box.lo[2] + box.hi[2] + 1) / 2, cols: Vec2[] = [];
  for (let i = box.lo[0]; i <= box.hi[0]; i++) for (let k = box.lo[2]; k <= box.hi[2]; k++) {
    if (colTop[i + NX * k]) cols.push([(i + 0.5 - cx) ** 2 + (k + 0.5 - cz) ** 2, i + SY * (colTop[i + NX * k] - 1) + SZ * k]);
  }
  cols.sort((x, y) => x[0] - y[0]);
  for (const [, id] of cols) {
    const rings = owner[id] === game.bar.id ? pressPlan(id) : null;
    if (rings) return rings;
  }
  return null;
}
// Frees tiles from the bar and holds each where it sat.
export function carve(tiles: number[][], ring: number, now: number) {
  const hd = hardness(), held: Piece[] = [];
  for (const t of tiles) for (const id of t) inTile[id] = 1;
  // Hard soaps chip a corner crumb off some cubes.
  for (const t of tiles) {
    if (t.length < 8 || Math.random() > hd * 0.55) continue;
    const sx = Math.random() < 0.5 ? -1 : 1, sz = Math.random() < 0.5 ? -1 : 1;
    let c = -1, best = -1e9;
    for (const id of t) {
      if (depthOf(id)) continue;
      const v = sx * COORD[0][id] + sz * COORD[2][id];
      if (v > best) { best = v; c = id; }
    }
    if (c < 0) continue;
    for (let a = 0; a < 3; a++) for (let s = -1; s <= 1; s += 2) {
      const k = COORD[a][c] + s;
      if (k >= 0 && k < DIM[a] && inTile[c + s * STRIDE[a]]) bond[a][s > 0 ? c : c - STRIDE[a]] = 3;
    }
  }
  // The soap under each cube lets go.
  for (const t of tiles) for (const id of t) {
    const n = id - SY;
    if (owner[n] === game.bar.id && !inTile[n]) bond[1][n] = 2;
  }
  const comps = groups(game.bar.cells), isTile = comps.map(cs => inTile[cs[0]]);
  for (const t of tiles) for (const id of t) inTile[id] = 0;
  // The part standing widest stays the bar.
  let keep = -1, best = -1;
  comps.forEach((cs, k) => {
    if (isTile[k]) return;
    let foot = 0;
    for (const id of cs) if (COORD[1][id] === 0) foot++;
    const sc = foot * 65536 + cs.length;
    if (sc > best) { best = sc; keep = k; }
  });
  if (keep < 0) return held;
  game.bar.cells = comps[keep];
  const made: Piece[] = [];
  comps.forEach((cs, k) => {
    if (k === keep) return;
    const pc = spawn(cs);
    if (isTile[k]) pc.held = { ring, base: null, sink: 0, to: SINK * (ring ? 0.7 : 1) * (reduce ? 0.5 : 1), t: now, at: 0, chip: cs.length < 4 };
    made.push(pc);
  });
  measure();
  for (const pc of made) {
    arm(pc, ZERO, false);
    if (pc.held) { pc.held.base = pc.c.slice() as Vec3; held.push(pc); }
  }
  rebuild(game.bar);
  return held;
}
// The next ring of tiles sinks under the press.
export function sinkRing(now: number) {
  const pr = game.press!, r = pr.ring + 1;
  if (r >= pr.rings.length) return;
  const tiles = pr.rings[r].filter(t => t.every(id => owner[id] === game.bar.id));
  let need = 0;
  for (const t of tiles) need += t.length + 30;
  if (!tiles.length || game.pN + need > PMAX) { pr.rings.length = r; return; }
  pr.ring = r;
  const got = carve(tiles, r, now);
  pr.held.push(...got);
  if (!pr.center) {
    const c: Vec3 = [0, 0, 0];
    for (const pc of got) for (let i = 0; i < 3; i++) c[i] += pc.held!.base![i] / got.length;
    pr.center = c;
  }
  creak(Math.min(9, 2 + tiles.length * 2));
}
// mode: tap pops one cube, hold spreads until release, auto spreads it all.
export function startPress(rings: number[][][], mode: 'tap' | 'hold' | 'auto') {
  const now = nowS();
  game.press = { rings, mode, ring: -1, next: now, go: mode === 'tap', goAt: now + 0.07, sched: false, held: [], center: null, rung: -1 };
  sinkRing(now);
  if (game.press.ring < 0) { game.press = null; return; }
  game.press.next = now + (mode === 'auto' ? 0.09 : RING_DT);
  game.hover = null;
  wake();
}
// One cube jumps free: up, out from the press, tumbling outward.
export function pop(pc: Piece, pr: PressState) {
  const h = pc.held!, c = pc.c, k = reduce ? 0.3 : 1;
  pc.held = null;
  c[0] = h.base![0]; c[1] = h.base![1]; c[2] = h.base![2];
  let rx = c[0] - pr.center![0], rz = c[2] - pr.center![2];
  const rl = Math.hypot(rx, rz);
  if (rl < 0.5) { const a = rnd(0, TAU); rx = Math.cos(a); rz = Math.sin(a); } else { rx /= rl; rz /= rl; }
  // Speeds are cells per physics second; 85 lifts about five cells.
  const up = k * (h.chip ? rnd(70, 100) : h.ring ? rnd(55, 72) * Math.max(0.7, 1 - 0.07 * h.ring) : rnd(80, 94));
  const out = k * (h.chip ? rnd(18, 34) : h.ring ? rnd(13, 26) : rnd(3, 8));
  const spin = k * (h.chip ? rnd(18, 34) : rnd(9, 18));
  const wx = rz * spin + rnd(-2, 2) * k, wy = rnd(-3, 3) * k, wz = -rx * spin + rnd(-2, 2) * k;
  for (let p = pc.start, e = p + pc.n; p < e; p++) {
    const sx = PX[p] - c[0], sy = PY[p] - c[1], sz = PZ[p] - c[2];
    VX[p] = rx * out + (wy * sz - wz * sy);
    VY[p] = up + (wz * sx - wx * sz);
    VZ[p] = rz * out + (wx * sy - wy * sx);
  }
  pc.pops = 2;
  place(pc);
  wakePiece(pc);
  // Each ring cracks with one crunch, louder for more cubes.
  if (h.ring > pr.rung) {
    pr.rung = h.ring;
    const n = pr.rings[h.ring].length;
    crunch(Math.min(1, 0.62 + 0.08 * n));
    if (n > 3) crunch(0.45, rnd(0.015, 0.03));
  }
}
export function updatePress(now: number, dt: number) {
  const pr = game.press;
  if (!pr) return false;
  if (!pr.go) {
    // The crack spreads one ring at a time.
    if (now >= pr.next && pr.ring < pr.rings.length - 1) {
      sinkRing(now);
      pr.next = now + (pr.mode === 'auto' ? 0.09 : RING_DT);
    }
    if (pr.mode === 'auto' && pr.ring >= pr.rings.length - 1 && now >= pr.next) { pr.go = true; pr.goAt = now; }
  }
  // Release starts the pops from the middle out.
  if (pr.go && !pr.sched && now >= pr.goAt) {
    pr.sched = true;
    for (const pc of pr.held) if (pc.held) pc.held.at = now + pc.held.ring * (reduce ? 0.02 : 0.045) + rnd(0, 0.02);
  }
  const e = 1 - Math.exp(-dt * 30);
  let left = 0;
  for (const pc of pr.held) {
    const h = pc.held;
    if (!h || pc.dead || pc.frozen) continue;
    if (pr.sched && now >= h.at) { pop(pc, pr); continue; }
    left++;
    h.sink += (h.to - h.sink) * e;
    // Held cubes shiver, more the longer they wait.
    const amp = reduce || pr.sched ? 0 : Math.min(0.05, 0.012 + 0.03 * (now - h.t));
    pc.c[0] = h.base![0] + rnd(-amp, amp);
    pc.c[1] = h.base![1] - h.sink;
    pc.c[2] = h.base![2] + rnd(-amp, amp);
    place(pc);
  }
  if (pr.sched && !left) {
    game.press = null;
    // Shavings on the bar may now fall into the holes.
    for (const sh of game.shavings) if (!sh.growing) sh.rest = false;
  }
  return true;
}
