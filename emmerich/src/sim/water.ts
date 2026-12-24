// Shallow water on the FLUID grid (spec 6.4).
// Pipe area = face depth x cell width, so bores move at sqrt(g h).
// qx[iz * (n + 1) + ix] is the face west of cell ix.
// qz[iz * n + ix] is the face north of row iz.
// Positive flux runs east or south.
// Grid-edge faces stay zero, so the edges are walls.
import { FINE, FLUID, HALF, bilinear } from './grid.ts';
import { fpow } from './fmath.ts';
import type { GridSpec, Out, Rect } from './grid.ts';
import type { Terrain } from './terrain.ts';
import type { Hasher } from './hash.ts';

export interface FluidLayer {
  name: string;
  drag: Float64Array;
  d: Float64Array;
  eta: Float64Array;
  qx: Float32Array;
  qz: Float32Array;
}

export interface Fluid {
  spec: GridSpec;
  n: number;
  dx: number;
  bed: Float32Array;
  d: Float64Array;
  qx: Float32Array;
  qz: Float32Array;
  layers: FluidLayer[];
  etaSea: number;
  sponge: boolean;
  tiles: Uint8Array;
  tileN: number;
  run: Uint8Array;
  tileDq: Float64Array;
  tileQ: Float64Array;
  tileDmin: Float64Array;
  tileDmax: Float64Array;
  tileDry: Uint8Array;
  tileU: Float64Array;
  tileSea: Float64Array;
  spongeW: Float32Array;
  surfW: Float32Array;
  tileSponge: Uint8Array;
  umax: number;
  dirtyZ0: number;
  dirtyZ1: number;
}

const G = 9.81;
const TILE = 16;
const WAKE = 30;
const CALM_DQ = 1e-6;
// A tile whose faces all run slower than this is calm: about a 2 cm wave.
const CALM_U = 0.04;
// A sponge tile further than this from the sea level stays awake.
const CALM_SEA = 0.02;
// Films thinner than this drain for ever, so their speed does not keep a tile awake.
const CALM_FILM = 0.1;
const MAX_SUBSTEPS = 4;
const SPONGE = 12;
const SPONGE_RATE = 2;
// Shelf water shallower than this at rest damps waves, as surf would.
const SURF_DEPTH = 8;
// Flux damping per second on the shallowest shelf; it falls to zero at SURF_DEPTH.
const SURF_RATE = 1;
// Surf damping is full below SURF_SMALL off the sea level and gone above SURF_BIG.
// Small ringing dies out; bores and floods pass at full strength.
const SURF_SMALL = 0.3, SURF_BIG = 1;
const MANNING = 0.03;
export const DRY = 1e-3;
// Velocity divides by at least this depth, so thin films stay slow.
const VEL_DEPTH = 0.05;
// Fastest water, in metres per second: about a tsunami bore.
const U_CAP = 30;
// No face runs faster than this Froude number: a strong bore.
// Momentum otherwise outlives the water under it as a trough drains.
const FR_CAP = 2;
// The margin exceeds float32 rounding, so a limited cell never goes negative.
const KEEP = 1 - 1e-6;
// Thinner cells send nothing, because float32 fluxes would overdraw them.
const FILM = 1e-12;
// fpow is too slow per face, so drag comes from a table.
// The nearest entry is within 1% for depths over 0.25 m.
const DRAG_RES = 512;
const DRAG_TOP = 64 * DRAG_RES;

// Manning drag g n^2 / h^(7/3) every 1/512 m up to 64 m.
function dragTable(n: number) {
  const t = new Float64Array(DRAG_TOP + 1);
  for (let k = 0; k < t.length; k++) t[k] = G * n * n / fpow(Math.max(k, 0.5) / DRAG_RES, 7 / 3);
  return t;
}

const WATER_DRAG = dragTable(MANNING);

export function createFluid(spec: GridSpec = FLUID, bed: Float32Array, opts: { sponge?: boolean } = { sponge: true }): Fluid {
  const n = spec.n;
  const tileN = Math.ceil(n / TILE), tiles = tileN * tileN;
  const water = {
    name: 'water',
    drag: WATER_DRAG,
    // Doubles keep a lake at rest exact.
    // Doubles also keep small inflows from rounding away.
    d: new Float64Array(n * n),
    // Each tick rebuilds this surface cache for running tiles.
    eta: new Float64Array(n * n),
    qx: new Float32Array((n + 1) * n),
    qz: new Float32Array(n * (n + 1)),
  };
  return {
    spec,
    n,
    dx: spec.cell,
    bed,
    d: water.d,
    qx: water.qx,
    qz: water.qz,
    // Lava and paint stack on water in W2 and W4.
    layers: [water],
    etaSea: 0,
    sponge: opts.sponge !== false,
    // A tile holds its calm ticks left; zero is asleep.
    tiles: new Uint8Array(tiles).fill(WAKE),
    tileN,
    run: new Uint8Array(tiles),
    tileDq: new Float64Array(tiles),
    tileQ: new Float64Array(tiles),
    tileDmin: new Float64Array(tiles),
    tileDmax: new Float64Array(tiles),
    tileDry: new Uint8Array(tiles),
    // Fastest face speed and largest sponge gap to the sea level, per tile.
    tileU: new Float64Array(tiles),
    tileSea: new Float64Array(tiles),
    // Sponge weight per cell, 0 to 1; fillSea builds it on sea edges.
    spongeW: new Float32Array(n * n),
    // Surf weight per cell, 0 to 1; fillSea builds it on the shelf.
    surfW: new Float32Array(n * n),
    // A tile is 1 when any of its cells has a sponge or surf weight.
    tileSponge: new Uint8Array(tiles),
    umax: 0,
    // Cell rows changed since the view last took them; z1 < z0 is empty.
    dirtyZ0: 0,
    dirtyZ1: n - 1,
  };
}

// Grows the dirty span to cover rows z0 to z1.
function markRows(f: Fluid, z0: number, z1: number) {
  if (z0 < f.dirtyZ0) f.dirtyZ0 = Math.max(0, z0);
  if (z1 > f.dirtyZ1) f.dirtyZ1 = Math.min(f.n - 1, z1);
}

// Returns the rows changed since the last call, or null, and clears the span.
export function takeDirty(f: Fluid) {
  if (f.dirtyZ1 < f.dirtyZ0) return null;
  const span = { z0: f.dirtyZ0, z1: f.dirtyZ1 };
  f.dirtyZ0 = f.n;
  f.dirtyZ1 = -1;
  return span;
}

// Returns zero substeps when every tile sleeps.
export function stepFluid(f: Fluid, dt: number) {
  if (!markRun(f)) return { substeps: 0 };
  const water = f.layers[0];
  const dmax = refresh(f, water, f.bed);
  // The last tick's fastest face bounds |u|.
  const speed = f.umax + Math.sqrt(G * dmax);
  const sub = Math.min(MAX_SUBSTEPS, Math.max(1, Math.ceil(dt * speed / (0.5 * f.dx))));
  const tau = dt / sub;
  f.tileDq.fill(0);
  f.tileU.fill(0);
  f.tileSea.fill(0);
  let umax = 0;
  for (let s = 0; s < sub; s++) {
    markDry(f);
    umax = Math.max(umax, fluxPass(f, water, f.bed, tau));
    limitPass(f, water, tau);
    depthPass(f, water, f.bed, tau);
    if (f.sponge) spongePass(f, water, tau);
  }
  f.umax = umax;
  settleTiles(f);
  return { substeps: sub };
}

// Sleeping neighbours of awake tiles run too, so waves cross tile edges.
// A neighbour stays asleep until its own water moves.
function markRun(f: Fluid) {
  const { tiles, run, tileN } = f;
  let any = 0;
  for (let tz = 0; tz < tileN; tz++) {
    for (let tx = 0; tx < tileN; tx++) {
      const t = tz * tileN + tx;
      const on = tiles[t] > 0
        || (tx > 0 && tiles[t - 1] > 0) || (tx < tileN - 1 && tiles[t + 1] > 0)
        || (tz > 0 && tiles[t - tileN] > 0) || (tz < tileN - 1 && tiles[t + tileN] > 0);
      run[t] = on ? 1 : 0;
      any |= run[t];
    }
  }
  return any;
}

// Edits between ticks can change depth or bed, so the caches restart.
function refresh(f: Fluid, L: FluidLayer, floor: Float32Array) {
  const { n, run, tileN, tileDmin, tileDmax } = f;
  const { d, eta } = L;
  let dmax = 0;
  for (let t = 0; t < run.length; t++) {
    if (!run[t]) continue;
    const ix0 = (t % tileN) * TILE, iz0 = ((t / tileN) | 0) * TILE;
    const ix1 = Math.min(n, ix0 + TILE), iz1 = Math.min(n, iz0 + TILE);
    let lo = Infinity, hi = 0;
    for (let iz = iz0; iz < iz1; iz++) {
      for (let i = iz * n + ix0, e = iz * n + ix1; i < e; i++) {
        const v = d[i];
        eta[i] = floor[i] + v;
        if (v > hi) hi = v;
        if (v < lo) lo = v;
      }
    }
    tileDmin[t] = lo;
    tileDmax[t] = hi;
    if (hi > dmax) dmax = hi;
  }
  return dmax;
}

// A running tile is dry when it and its live neighbours hold no water.
// Every face that touches it then carries zero flux.
function markDry(f: Fluid) {
  const { run, tileN, tileDmax, tileDry } = f;
  const wet = (t: number) => run[t] && tileDmax[t] > 0;
  for (let tz = 0; tz < tileN; tz++) {
    for (let tx = 0; tx < tileN; tx++) {
      const t = tz * tileN + tx;
      tileDry[t] = run[t] && tileDmax[t] === 0
        && !(tx > 0 && wet(t - 1)) && !(tx < tileN - 1 && wet(t + 1))
        && !(tz > 0 && wet(t - tileN)) && !(tz < tileN - 1 && wet(t + tileN)) ? 1 : 0;
    }
  }
}

// Updates every live face; returns the fastest face speed.
function fluxPass(f: Fluid, L: FluidLayer, floor: Float32Array, tau: number) {
  const { n, run, tileDry, tileN, tileDq, tileQ, tileU } = f;
  const { eta, qx, qz, drag } = L;
  const gk = G * tau / f.dx;
  const n1 = n + 1;
  let umax = 0;
  for (let tz = 0; tz < tileN; tz++) {
    const iz0 = tz * TILE, iz1 = Math.min(n, iz0 + TILE);
    for (let tx = 0; tx < tileN; tx++) {
      const t = tz * tileN + tx;
      if (!run[t]) continue;
      const ix0 = tx * TILE, ix1 = Math.min(n, ix0 + TILE);
      // A border face is live only when the tile beyond runs too.
      const xs = tx > 0 && run[t - 1] ? ix0 : ix0 + 1;
      const zs = tz > 0 && run[t - tileN] ? iz0 : iz0 + 1;
      let m = tileDq[t], qm = 0, um = tileU[t];
      if (tileDry[t]) {
        tileDq[t] = Math.max(m, clearFaces(f, L, xs, ix0, ix1, zs, iz0, iz1));
        tileQ[t] = 0;
        continue;
      }
      for (let iz = iz0; iz < iz1; iz++) {
        const row = iz * n, frow = iz * n1 - row;
        // The east cell of one face is the west cell of the next.
        let ea = eta[row + xs - 1], ba = floor[row + xs - 1];
        for (let b = row + xs, e = row + ix1; b < e; b++) {
          const k = frow + b, eb = eta[b], bb = floor[b];
          // Face depth keeps a lake at rest and wet-dry edges clean.
          const hf = (ea > eb ? ea : eb) - (ba > bb ? ba : bb);
          const qo = qx[k];
          let q = 0;
          if (hf > 0) {
            q = qo + gk * hf * (ea - eb);
            // A thin film beside deep water would race; the cap bounds it.
            // Squares first: the root runs only where the cap binds.
            const v2 = hf * (FR_CAP * FR_CAP * G) < U_CAP * U_CAP ? hf * (FR_CAP * FR_CAP * G) : U_CAP * U_CAP;
            if (q * q > hf * hf * v2) q = q > 0 ? hf * Math.sqrt(v2) : -hf * Math.sqrt(v2);
            const aq = Math.abs(q);
            const j = hf < 64 ? (hf * DRAG_RES + 0.5) | 0 : DRAG_TOP;
            // Implicit drag cannot reverse the flow.
            q /= 1 + tau * drag[j] * aq;
            const hv = hf > VEL_DEPTH ? hf : VEL_DEPTH;
            if (aq > umax * hv) umax = aq / hv;
            if (hf > CALM_FILM && aq > um * hf) um = aq / hf;
            if (aq > qm) qm = aq;
          }
          qx[k] = q;
          const dq = Math.abs(q - qo);
          if (dq > m) m = dq;
          ea = eb;
          ba = bb;
        }
      }
      for (let iz = zs; iz < iz1; iz++) {
        for (let ix = ix0; ix < ix1; ix++) {
          const k = iz * n + ix, a = k - n;
          const ea = eta[a], eb = eta[k], ba = floor[a], bb = floor[k];
          const hf = (ea > eb ? ea : eb) - (ba > bb ? ba : bb);
          const qo = qz[k];
          let q = 0;
          if (hf > 0) {
            q = qo + gk * hf * (ea - eb);
            // A thin film beside deep water would race; the cap bounds it.
            // Squares first: the root runs only where the cap binds.
            const v2 = hf * (FR_CAP * FR_CAP * G) < U_CAP * U_CAP ? hf * (FR_CAP * FR_CAP * G) : U_CAP * U_CAP;
            if (q * q > hf * hf * v2) q = q > 0 ? hf * Math.sqrt(v2) : -hf * Math.sqrt(v2);
            const aq = Math.abs(q);
            const j = hf < 64 ? (hf * DRAG_RES + 0.5) | 0 : DRAG_TOP;
            q /= 1 + tau * drag[j] * aq;
            const hv = hf > VEL_DEPTH ? hf : VEL_DEPTH;
            if (aq > umax * hv) umax = aq / hv;
            if (hf > CALM_FILM && aq > um * hf) um = aq / hf;
            if (aq > qm) qm = aq;
          }
          qz[k] = q;
          const dq = Math.abs(q - qo);
          if (dq > m) m = dq;
        }
      }
      tileDq[t] = m;
      tileQ[t] = qm;
      tileU[t] = um;
    }
  }
  return umax;
}

// Dry faces carry no flux, so this only clears old flux.
// It returns the largest flux that it clears.
function clearFaces(f: Fluid, L: FluidLayer, xs: number, ix0: number, ix1: number, zs: number, iz0: number, iz1: number) {
  const { n } = f;
  const { qx, qz } = L;
  let m = 0;
  for (let iz = iz0; iz < iz1; iz++) {
    for (let k = iz * (n + 1) + xs, e = iz * (n + 1) + ix1; k < e; k++) {
      const a = Math.abs(qx[k]);
      if (a > 0) { qx[k] = 0; if (a > m) m = a; }
    }
  }
  for (let iz = zs; iz < iz1; iz++) {
    for (let k = iz * n + ix0, e = iz * n + ix1; k < e; k++) {
      const a = Math.abs(qz[k]);
      if (a > 0) { qz[k] = 0; if (a > m) m = a; }
    }
  }
  return m;
}

// Scales each cell's outflow so it cannot leave more than it holds.
// Each face drains one cell only, so the cell order does not matter.
function limitPass(f: Fluid, L: FluidLayer, tau: number) {
  const { n, run, tileDry, tileN, tileQ, tileDmin } = f;
  const { d, qx, qz } = L;
  const n1 = n + 1;
  const cap = f.dx * KEEP / tau;
  for (let tz = 0; tz < tileN; tz++) {
    const iz0 = tz * TILE, iz1 = Math.min(n, iz0 + TILE);
    for (let tx = 0; tx < tileN; tx++) {
      const t = tz * tileN + tx;
      if (!run[t] || tileDry[t]) continue;
      const wl = tx > 0 && run[t - 1], el = tx < tileN - 1 && run[t + 1];
      const nl = tz > 0 && run[t - tileN], sl = tz < tileN - 1 && run[t + tileN];
      // East and south border faces belong to the next tiles.
      let qm = tileQ[t];
      if (el && tileQ[t + 1] > qm) qm = tileQ[t + 1];
      if (sl && tileQ[t + tileN] > qm) qm = tileQ[t + tileN];
      // Four faces at most qm each cannot empty the shallowest cell.
      if (4 * qm <= tileDmin[t] * cap) continue;
      const ix0 = tx * TILE, ix1 = Math.min(n, ix0 + TILE);
      for (let iz = iz0; iz < iz1; iz++) {
        const nLive = iz > iz0 || nl, sLive = iz < iz1 - 1 || sl;
        for (let ix = ix0; ix < ix1; ix++) {
          const i = iz * n + ix, kw = iz * n1 + ix;
          const qw = ix > ix0 || wl ? qx[kw] : 0;
          const qe = ix < ix1 - 1 || el ? qx[kw + 1] : 0;
          const qn = nLive ? qz[i] : 0;
          const qs = sLive ? qz[i + n] : 0;
          // (|q| - q) / 2 is the outflow through a west or north face.
          const out = 0.5 * ((Math.abs(qw) - qw) + (Math.abs(qe) + qe) + (Math.abs(qn) - qn) + (Math.abs(qs) + qs));
          const room = d[i] * cap;
          if (out <= room) continue;
          const K = d[i] < FILM ? 0 : room / out;
          if (qw < 0) qx[kw] = qw * K;
          if (qe > 0) qx[kw + 1] = qe * K;
          if (qn < 0) qz[i] = qn * K;
          if (qs > 0) qz[i + n] = qs * K;
        }
      }
    }
  }
}

// Every live face moves the same volume out of one cell and into the other.
function depthPass(f: Fluid, L: FluidLayer, floor: Float32Array, tau: number) {
  const { n, run, tileDry, tileN, tileDmin, tileDmax } = f;
  const { d, eta, qx, qz } = L;
  const n1 = n + 1;
  const c = tau / f.dx;
  for (let tz = 0; tz < tileN; tz++) {
    const iz0 = tz * TILE, iz1 = Math.min(n, iz0 + TILE);
    for (let tx = 0; tx < tileN; tx++) {
      const t = tz * tileN + tx;
      if (!run[t] || tileDry[t]) continue;
      const ix0 = tx * TILE, ix1 = Math.min(n, ix0 + TILE);
      const wl = tx > 0 && run[t - 1], el = tx < tileN - 1 && run[t + 1];
      const nl = tz > 0 && run[t - tileN], sl = tz < tileN - 1 && run[t + tileN];
      let lo = Infinity, hi = 0;
      for (let iz = iz0; iz < iz1; iz++) {
        const nLive = iz > iz0 || nl, sLive = iz < iz1 - 1 || sl;
        const row = iz * n, frow = iz * n1 - row;
        // A face that is not live counts as a wall.
        let qw = wl ? qx[frow + row + ix0] : 0;
        for (let i = row + ix0, last = row + ix1 - 1; i <= last; i++) {
          const qe = i < last || el ? qx[frow + i + 1] : 0;
          const qn = nLive ? qz[i] : 0;
          const qs = sLive ? qz[i + n] : 0;
          const v = d[i] + c * ((qw - qe) + (qn - qs));
          d[i] = v;
          eta[i] = floor[i] + v;
          if (v < lo) lo = v;
          if (v > hi) hi = v;
          qw = qe;
        }
      }
      tileDmin[t] = lo;
      tileDmax[t] = hi;
      markRows(f, iz0, iz1 - 1);
    }
  }
}

// Damping of one face from the weights and sea-level gaps of its two cells.
function faceDamp(rate: number, surf: number, sa: number, ua: number, aa: number, sb: number, ub: number, ab: number) {
  const a = aa > ab ? aa : ab;
  const small = a <= SURF_SMALL ? 1 : a >= SURF_BIG ? 0 : (SURF_BIG - a) / (SURF_BIG - SURF_SMALL);
  return rate * (sa > sb ? sa : sb) + surf * small * (ua > ub ? ua : ub);
}

// The sponge feeds the sea level in and soaks up waves on every sea edge.
function spongePass(f: Fluid, L: FluidLayer, tau: number) {
  const { n, bed, etaSea, run, tileN, tileSponge, spongeW, surfW, tileDmin, tileDmax, tileSea } = f;
  const { d, eta, qx, qz } = L;
  const n1 = n + 1;
  const rate = tau * SPONGE_RATE, surf = tau * SURF_RATE;
  for (let t = 0; t < run.length; t++) {
    if (!run[t] || !tileSponge[t]) continue;
    const ix0 = (t % tileN) * TILE, iz0 = ((t / tileN) | 0) * TILE;
    const ix1 = Math.min(n, ix0 + TILE), iz1 = Math.min(n, iz0 + TILE);
    for (let iz = iz0; iz < iz1; iz++) {
      for (let ix = ix0; ix < ix1; ix++) {
        const i = iz * n + ix, sw = spongeW[i], uw = surfW[i];
        if (sw === 0 && uw === 0) continue;
        // A face damps by the larger sponge and surf weights of its two cells.
        const ai = Math.abs(eta[i] - etaSea);
        if (ix > 0) qx[iz * n1 + ix] /= 1 + faceDamp(rate, surf, sw, uw, ai, spongeW[i - 1], surfW[i - 1], Math.abs(eta[i - 1] - etaSea));
        if (iz > 0) qz[i] /= 1 + faceDamp(rate, surf, sw, uw, ai, spongeW[i - n], surfW[i - n], Math.abs(eta[i - n] - etaSea));
        // An unweighted neighbour skips its own pass, so the shared face damps here.
        if (ix < n - 1 && spongeW[i + 1] === 0 && surfW[i + 1] === 0) qx[iz * n1 + ix + 1] /= 1 + faceDamp(rate, surf, sw, uw, ai, 0, 0, Math.abs(eta[i + 1] - etaSea));
        if (iz < n - 1 && spongeW[i + n] === 0 && surfW[i + n] === 0) qz[i + n] /= 1 + faceDamp(rate, surf, sw, uw, ai, 0, 0, Math.abs(eta[i + n] - etaSea));
        if (sw === 0) continue;
        const gap = Math.abs(etaSea - eta[i]);
        // Dry land above the sea level has no gap to close.
        if (d[i] > 0 && gap > tileSea[t]) tileSea[t] = gap;
        const v = d[i] + rate * sw * (etaSea - eta[i]);
        // Land above the sea level stays dry.
        const w = v > 0 ? v : 0;
        d[i] = w;
        eta[i] = bed[i] + w;
        if (w < tileDmin[t]) tileDmin[t] = w;
        if (w > tileDmax[t]) tileDmax[t] = w;
      }
    }
  }
}

// A tile stays awake while its water changes and either runs or misses the sea level.
function settleTiles(f: Fluid) {
  const { tiles, run, tileDq, tileU, tileSea } = f;
  for (let t = 0; t < tiles.length; t++) {
    if (!run[t]) continue;
    if (tileDq[t] >= CALM_DQ && (tileU[t] >= CALM_U || tileSea[t] > CALM_SEA)) tiles[t] = WAKE;
    else if (tiles[t] > 0) tiles[t] -= 1;
  }
}

// Woken cells may change, so their rows go dirty too.
function wakeCells(f: Fluid, ix0: number, iz0: number, ix1: number, iz1: number) {
  markRows(f, iz0, iz1);
  const tx1 = (ix1 / TILE) | 0, tz1 = (iz1 / TILE) | 0;
  for (let tz = (iz0 / TILE) | 0; tz <= tz1; tz++) for (let tx = (ix0 / TILE) | 0; tx <= tx1; tx++) f.tiles[tz * f.tileN + tx] = WAKE;
}

// Fills water that the south edge reaches through cells below eta.
// Reached cells near any slab edge get a sponge weight.
// Reached shelf cells get a surf weight.
export function fillSea(f: Fluid, eta: number) {
  const { n, bed, d, spongeW, surfW, tileSponge, tileN } = f;
  spongeW.fill(0);
  surfW.fill(0);
  tileSponge.fill(0);
  const seen = new Uint8Array(n * n);
  const queue = new Int32Array(n * n);
  let head = 0, tail = 0;
  const visit = (i: number) => {
    if (!seen[i] && bed[i] < eta) { seen[i] = 1; queue[tail++] = i; }
  };
  for (let ix = 0; ix < n; ix++) visit((n - 1) * n + ix);
  while (head < tail) {
    const i = queue[head++];
    const ix = i % n, iz = (i / n) | 0;
    d[i] = eta - bed[i];
    const k = Math.min(ix, iz, n - 1 - ix, n - 1 - iz);
    if (k < SPONGE) spongeW[i] = 1 - k / SPONGE;
    const rest = eta - bed[i];
    if (rest < SURF_DEPTH) surfW[i] = 1 - rest / SURF_DEPTH;
    if (spongeW[i] > 0 || surfW[i] > 0) tileSponge[((iz / TILE) | 0) * tileN + ((ix / TILE) | 0)] = 1;
    wakeCells(f, ix, iz, ix, iz);
    if (ix > 0) visit(i - 1);
    if (ix < n - 1) visit(i + 1);
    if (iz > 0) visit(i - n);
    if (iz < n - 1) visit(i + n);
  }
}

// Eases the water level of the listed cells toward a target.
// rate is the share of the gap closed this call; cells never go below dry.
export function driveLevel(f: Fluid, cells: ArrayLike<number>, target: number, rate: number) {
  const { n, bed, d, tiles, tileN } = f;
  for (let k = 0; k < cells.length; k++) {
    const i = cells[k];
    const v = d[i] + rate * (target - bed[i] - d[i]);
    d[i] = v > 0 ? v : 0;
    tiles[((((i / n) | 0) / TILE) | 0) * tileN + (((i % n) / TILE) | 0)] = WAKE;
    const iz = (i / n) | 0;
    markRows(f, iz, iz);
  }
}

export function setSea(f: Fluid, eta: number) {
  f.etaSea = eta;
  // A sleeping sponge would ignore the new level.
  for (let t = 0; t < f.tiles.length; t++) if (f.tileSponge[t]) f.tiles[t] = WAKE;
}

// The bed is the mean FINE height under each cell.
// Depth stays, so a crater fills with the water around it.
export function syncBed(f: Fluid, terrain: Terrain, rect: Rect) {
  const { n, bed } = f;
  if (n * f.dx !== FINE.n * FINE.cell || FINE.n % n) throw new Error('syncBed needs a fluid grid over the whole slab');
  const r = FINE.n / n, h = terrain.h, inv = 1 / (r * r);
  const x0 = Math.floor(rect.x0 / r), x1 = Math.floor(rect.x1 / r);
  const z0 = Math.floor(rect.z0 / r), z1 = Math.floor(rect.z1 / r);
  for (let iz = z0; iz <= z1; iz++) {
    for (let ix = x0; ix <= x1; ix++) {
      let s = 0;
      for (let a = 0; a < r; a++) for (let b = 0; b < r; b++) s += h[(iz * r + a) * FINE.n + ix * r + b];
      bed[iz * n + ix] = s * inv;
    }
  }
  wakeCells(f, x0, z0, x1, z1);
}

export const surfaceAt = (f: Fluid, x: number, z: number) => bilinear(f.spec, f.bed, x, z) + bilinear(f.spec, f.d, x, z);

export function depthAt(f: Fluid, x: number, z: number) {
  const v = bilinear(f.spec, f.d, x, z);
  return v < DRY ? 0 : v;
}

// Surface from the wet cells around a point only, or NaN where all four are dry.
// surfaceAt blends dry ground in, which tilts the water at a shore.
function wetSurface(f: Fluid, x: number, z: number) {
  const { n, dx, bed, d } = f;
  const gx = Math.min(Math.max((x + HALF) / dx - 0.5, 0), n - 1), gz = Math.min(Math.max((z + HALF) / dx - 0.5, 0), n - 1);
  const ix = Math.min(Math.floor(gx), n - 2), iz = Math.min(Math.floor(gz), n - 2);
  const tx = gx - ix, tz = gz - iz, i = iz * n + ix;
  let sum = 0, wsum = 0;
  const add = (j: number, wt: number) => { if (d[j] > DRY && wt > 0) { sum += wt * (bed[j] + d[j]); wsum += wt; } };
  add(i, (1 - tx) * (1 - tz));
  add(i + 1, tx * (1 - tz));
  add(i + n, (1 - tx) * tz);
  add(i + n + 1, tx * tz);
  return wsum > 0 ? sum / wsum : NaN;
}

// Difference along one axis that skips dry samples; dry ground is not surface.
function wetDiff(f: Fluid, x: number, z: number, ux: number, uz: number, s0: number) {
  const h = f.dx;
  const sp = wetSurface(f, x + ux * h, z + uz * h), sm = wetSurface(f, x - ux * h, z - uz * h);
  const pw = sp === sp, mw = sm === sm;
  const span = (pw ? h : 0) + (mw ? h : 0);
  return span > 0 ? ((pw ? sp : s0) - (mw ? sm : s0)) / span : 0;
}

// Surface gradient one cell either side, from wet water only; zero where dry.
export function slopeAt(f: Fluid, x: number, z: number, out: Out) {
  out[0] = 0;
  out[1] = 0;
  const s0 = wetSurface(f, x, z);
  if (!(s0 === s0) || depthAt(f, x, z) === 0) return out;
  out[0] = wetDiff(f, x, z, 1, 0, s0);
  out[1] = wetDiff(f, x, z, 0, 1, s0);
  return out;
}

const ramp = (v: number, lo: number, hi: number) => (v <= lo ? 0 : v >= hi ? 1 : (v - lo) / (hi - lo));
// Breaking needs this much water; thinner films only wash.
const BREAK_FILM = 0.3;
// Land counts as this rest depth, so a flood front can break.
const BREAK_LAND = 0.2;
// McCowan: a wave breaks near 0.78 of its rest depth.
const BREAK_RISE = [0.4, 0.78];
const BREAK_SLOPE = [0.03, 0.15];
const slopeTmp = [0, 0];

// How hard the water breaks here, 0 to 1: rise over rest depth, times front steepness.
export function breakingAt(f: Fluid, x: number, z: number) {
  if (depthAt(f, x, z) < BREAK_FILM) return 0;
  const bed = bilinear(f.spec, f.bed, x, z);
  const a = wetSurface(f, x, z) - f.etaSea;
  const h = Math.max(f.etaSea - bed, BREAK_LAND);
  slopeAt(f, x, z, slopeTmp);
  return ramp(a / h, BREAK_RISE[0], BREAK_RISE[1]) * ramp(Math.hypot(slopeTmp[0], slopeTmp[1]), BREAK_SLOPE[0], BREAK_SLOPE[1]);
}

// Grid-edge faces carry no flux, so their outside cells are never read.
function faceVelocity(f: Fluid, q: number, a: number, b: number) {
  if (q === 0) return 0;
  const { bed, d } = f;
  const hf = Math.max(bed[a] + d[a], bed[b] + d[b]) - Math.max(bed[a], bed[b]);
  return q / Math.max(hf, VEL_DEPTH);
}

// Interpolates between the faces of the cell that holds the point.
export function velocityAt(f: Fluid, x: number, z: number, out: Out) {
  const { n, dx, d, qx, qz } = f;
  const gx = (x + HALF) / dx, gz = (z + HALF) / dx;
  const ix = Math.min(n - 1, Math.max(0, Math.floor(gx))), iz = Math.min(n - 1, Math.max(0, Math.floor(gz)));
  const i = iz * n + ix;
  out[0] = 0;
  out[1] = 0;
  if (d[i] < DRY) return out;
  const tx = Math.min(1, Math.max(0, gx - ix)), tz = Math.min(1, Math.max(0, gz - iz));
  const kw = iz * (n + 1) + ix;
  const uw = faceVelocity(f, qx[kw], i - 1, i), ue = faceVelocity(f, qx[kw + 1], i, i + 1);
  const vn = faceVelocity(f, qz[i], i - n, i), vs = faceVelocity(f, qz[i + n], i, i + n);
  out[0] = uw + (ue - uw) * tx;
  out[1] = vn + (vs - vn) * tz;
  return out;
}

export function volume(f: Fluid) {
  let s = 0;
  for (let i = 0; i < f.d.length; i++) s += f.d[i];
  return s * f.dx * f.dx;
}

export function awakeTiles(f: Fluid) {
  let c = 0;
  for (let t = 0; t < f.tiles.length; t++) if (f.tiles[t] > 0) c++;
  return c;
}

export function hashFluid(f: Fluid, h: Hasher) {
  h.f32(f.etaSea);
  for (const L of f.layers) {
    h.array(L.d);
    h.array(L.qx);
    h.array(L.qz);
  }
  h.array(f.tiles);
}

// Scoops a bowl of water at (x, z) and heaps the same volume in a ring round it.
// The solver then carries the ring outward as waves. Dry cells stay dry.
export function displace(f: Fluid, x: number, z: number, r: number, depth: number) {
  const { spec, n, d } = f;
  const R = 1.6 * r;
  const ix0 = spec.toIx(x - R), ix1 = spec.toIx(x + R), iz0 = spec.toIz(z - R), iz1 = spec.toIz(z + R);
  const q = (ix: number, iz: number) => Math.sqrt((spec.cx(ix) - x) * (spec.cx(ix) - x) + (spec.cz(iz) - z) * (spec.cz(iz) - z)) / r;
  const ring = (k: number) => (k >= 1 && k < 1.6 ? 1 - Math.abs(k - 1.3) / 0.3 : 0);
  let weight = 0;
  for (let iz = iz0; iz <= iz1; iz++) for (let ix = ix0; ix <= ix1; ix++) if (d[iz * n + ix] > DRY) weight += ring(q(ix, iz));
  // With no wet ring the water has nowhere to go, so nothing moves.
  if (weight <= 0) return 0;
  let taken = 0;
  for (let iz = iz0; iz <= iz1; iz++) {
    for (let ix = ix0; ix <= ix1; ix++) {
      const i = iz * n + ix, k = q(ix, iz);
      if (k >= 1 || d[i] <= DRY) continue;
      const dh = Math.min(d[i], depth * (1 - k * k));
      d[i] -= dh;
      taken += dh;
    }
  }
  for (let iz = iz0; iz <= iz1; iz++) {
    for (let ix = ix0; ix <= ix1; ix++) {
      const i = iz * n + ix;
      if (d[i] > DRY) d[i] += (taken * ring(q(ix, iz))) / weight;
    }
  }
  wakeCells(f, ix0, iz0, ix1, iz1);
  return taken * f.dx * f.dx;
}

// Wet cells in a disc, with weights 1 - (dist / r)^2; out holds index and weight pairs.
function wetDisc(f: Fluid, x: number, z: number, r: number, out: number[]) {
  const { spec, n, d } = f;
  out.length = 0;
  let sum = 0;
  for (let iz = spec.toIz(z - r); iz <= spec.toIz(z + r); iz++) {
    for (let ix = spec.toIx(x - r); ix <= spec.toIx(x + r); ix++) {
      const i = iz * n + ix, ex = spec.cx(ix) - x, ez = spec.cz(iz) - z;
      const w = 1 - (ex * ex + ez * ez) / (r * r);
      if (w > 0 && d[i] > DRY) { out.push(i, w); sum += w; }
    }
  }
  return sum;
}

const discFrom: number[] = [], discTo: number[] = [];

// Moves up to vol cubic metres from behind a hull to ahead of it, for a wake.
// (hx, hz) is a unit heading. Only wet cells give or take, so the total is exact.
// Returns the volume moved.
export function addSource(f: Fluid, x: number, z: number, hx: number, hz: number, r: number, vol: number) {
  const { spec, d } = f;
  const wFrom = wetDisc(f, x - hx * r, z - hz * r, r, discFrom);
  const wTo = wetDisc(f, x + hx * r, z + hz * r, r, discTo);
  if (wFrom <= 0 || wTo <= 0 || vol <= 0) return 0;
  const cell = f.dx * f.dx;
  let taken = 0;
  for (let k = 0; k < discFrom.length; k += 2) {
    const i = discFrom[k];
    const dh = Math.min(d[i] - DRY, (vol * discFrom[k + 1]) / wFrom / cell);
    d[i] -= dh;
    taken += dh;
  }
  for (let k = 0; k < discTo.length; k += 2) d[discTo[k]] += (taken * discTo[k + 1]) / wTo;
  const R = 2 * r;
  wakeCells(f, spec.toIx(x - R), spec.toIz(z - R), spec.toIx(x + R), spec.toIz(z + R));
  return taken * cell;
}
