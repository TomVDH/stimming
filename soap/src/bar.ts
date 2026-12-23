// Physics time runs TS times faster, so falls keep their real pace.
// Speeds in cells grow by TS for the same reason.
import { type Box3I } from './types.ts';
import { game } from './state.ts';
import { K, NC, NX, NY, NZ, SCORE, SY, SZ } from './values.ts';
export const TS = 1 / Math.sqrt(K);
export const DIM = [NX, NY, NZ], STRIDE = [1, SY, SZ];
export const COORD = [new Uint8Array(NC), new Uint8Array(NC), new Uint8Array(NC)];
// Each cell belongs to one piece.
// Piece 0 is the bar on the board.
export const owner = new Int16Array(NC);
// Each cell's bond to its +x, +y and +z neighbour.
// Bond values: 0 whole, 1 scored, 2 cut, 3 crumbled.
export const bond = [new Uint8Array(NC), new Uint8Array(NC), new Uint8Array(NC)];
// The face each score came in from.
export const scoredFrom = [new Uint8Array(NC), new Uint8Array(NC), new Uint8Array(NC)];
export const scorePlanes: Set<number>[] = [new Set(), new Set(), new Set()];
// The stroke axis that cut each bond, plus one; 0 means no blade.
export const chatAx = [new Uint8Array(NC), new Uint8Array(NC), new Uint8Array(NC)];
// Chatter ridge spacing in cells for each cut plane; 0 means unset.
export const chatPitch = [new Float32Array(NX + 1), new Float32Array(NY + 1), new Float32Array(NZ + 1)];
export const co = [0, 0, 0];
export const at3 = () => co[0] + SY * co[1] + SZ * co[2];
// Bounds of the bar on the board, and each column's height.
export const box: Box3I = { lo: [0, 0, 0], hi: [NX - 1, NY - 1, NZ - 1] };
export const colTop = new Int8Array(NX * NZ);
// Face d lies across axis d >> 1.
// Even faces point up their axis.
// Returns 0 hidden, 1 original skin, 2 cut face.
export function exposure(id: number, d: number, ch: number) {
  const a = d >> 1, c = COORD[a][id];
  if (d & 1) {
    if (c === 0) return 1;
    const n = id - STRIDE[a];
    return owner[n] !== ch || bond[a][n] ? 2 : 0;
  }
  if (c === DIM[a] - 1) return 1;
  const n = id + STRIDE[a];
  return owner[n] !== ch || bond[a][id] ? 2 : 0;
}
// Connected groups of cells, joined by whole bonds.
export const mark = new Int32Array(NC), seen = new Int32Array(NC);

export function measure() {
  box.lo = [99, 99, 99];
  box.hi = [-1, -1, -1];
  colTop.fill(0);
  for (const id of game.bar.cells) {
    for (let a = 0; a < 3; a++) {
      const c = COORD[a][id];
      if (c < box.lo[a]) box.lo[a] = c;
      if (c > box.hi[a]) box.hi[a] = c;
    }
    const k = COORD[0][id] + NX * COORD[2][id], j = COORD[1][id] + 1;
    if (j > colTop[k]) colTop[k] = j;
  }
}
export function groups(cells: number[]) {
  const tag = ++game.stampN;
  for (const id of cells) mark[id] = tag;
  const outG: number[][] = [];
  for (const id of cells) {
    if (seen[id] === tag) continue;
    const g = [id];
    seen[id] = tag;
    for (let h = 0; h < g.length; h++) {
      const c = g[h];
      for (let a = 0; a < 3; a++) {
        const k = COORD[a][c];
        if (k < DIM[a] - 1 && !bond[a][c]) {
          const n = c + STRIDE[a];
          if (mark[n] === tag && seen[n] !== tag) { seen[n] = tag; g.push(n); }
        }
        if (k > 0) {
          const n = c - STRIDE[a];
          if (!bond[a][n] && mark[n] === tag && seen[n] !== tag) { seen[n] = tag; g.push(n); }
        }
      }
    }
    outG.push(g);
  }
  return outG;
}
// A scored piece breaking free sheds its scored layer as crumbs.
export function crumbleCells(cells: number[]) {
  const tag = ++game.stampN;
  for (const id of cells) mark[id] = tag;
  let dirs = 0;
  for (const id of cells) for (let a = 0; a < 3; a++) {
    if (bond[a][id] !== 1 || COORD[a][id] >= DIM[a] - 1) continue;
    if (mark[id + STRIDE[a]] === tag) dirs |= 1 << scoredFrom[a][id];
  }
  if (!dirs) return [cells];
  const lo = [99, 99, 99], hi = [-1, -1, -1];
  for (const id of cells) for (let a = 0; a < 3; a++) {
    const c = COORD[a][id];
    if (c < lo[a]) lo[a] = c;
    if (c > hi[a]) hi[a] = c;
  }
  for (let d = 0; d < 6; d++) {
    if (!(dirs & (1 << d))) continue;
    const a = d >> 1, edge = d & 1 ? lo[a] + SCORE : hi[a] - SCORE + 1;
    if (edge <= lo[a] || edge > hi[a]) continue;
    for (const id of cells) {
      if (COORD[a][id] === edge - 1 && mark[id + STRIDE[a]] === tag && !bond[a][id]) bond[a][id] = 3;
    }
  }
  return groups(cells);
}
