// The keeper's pieces: logs, boulders and gravel written into the bed.
// Pure logic with no three.js, so node tests can run it.
// Grid metres: xs across the creek, ys along it.
import { DX, LENGTH, NX, NY, STEPS, WIDTH, valley } from '../sim/bed.ts';
import type { Bed } from '../sim/bed.ts';

export interface Rect { i0: number; j0: number; i1: number; j1: number }
export type Kind = 'log' | 'boulder' | 'gravel';
// angle 0 lies along the flow; angle pi/2 lies across it.
export interface Piece { id: number; kind: Kind; xs: number; ys: number; angle?: number; len?: number; r?: number }

// What one year allows, and what the creek can hold in all.
export const BUDGET = { log: 3, boulder: 6, gravel: 20 };
const CAP = { log: 9, boulder: 18 };
// A boulder's height and radius in metres.
const BOULDER_H = 0.45, BOULDER_R = 0.6;
// A log's radius, and its length limits.
const LOG_R = 0.36, LOG_MIN = 2, LOG_MAX = 6;
// Gravel paints a disc this wide and lifts it this much.
const GRAVEL_R = 0.5, GRAVEL_LIFT = 0.03;
// Pieces keep this far from the grid edge and from the step logs.
const EDGE = 1, STEP_CLEAR = 1;

// before and after: each cell's height either side of the piece, for an exact undo.
interface Placed { piece: Piece; cells: number[]; dz: number[]; painted: number[]; year: number; before: number[]; after: number[] }

export function makeKeeper(bed: Bed) {
  let nextId = 1, year = 0;
  const left = { ...BUDGET };
  const placed = new Map<number, Placed>();
  const count = (k: Kind): number => [...placed.values()].filter(p => p.piece.kind === k).length;

  const inside = (xs: number, ys: number): boolean => xs >= EDGE && xs <= WIDTH - EDGE && ys >= EDGE && ys <= LENGTH - EDGE;
  const nearStep = (ys: number): boolean => STEPS.some(s => Math.abs(ys - (s - 0.45)) < STEP_CLEAR);
  const at = (xs: number, ys: number): number => Math.min(NY - 1, Math.max(0, Math.floor(ys / DX))) * NX + Math.min(NX - 1, Math.max(0, Math.floor(xs / DX)));
  // Dry bank: no first water and more than 30 cm above the creek.
  const dryBank = (xs: number, ys: number): boolean => {
    const k = at(xs, ys);
    return bed.h0[k] === 0 && bed.z[k] - (valley(ys) - 0.14) > 0.3;
  };
  // Every cell centre within r of a point, with its distance.
  function cellsNear(xs: number, ys: number, r: number, fn: (k: number, d: number) => void): void {
    const i0 = Math.max(0, Math.floor((xs - r) / DX)), i1 = Math.min(NX - 1, Math.floor((xs + r) / DX));
    const j0 = Math.max(0, Math.floor((ys - r) / DX)), j1 = Math.min(NY - 1, Math.floor((ys + r) / DX));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = Math.hypot((i + 0.5) * DX - xs, (j + 0.5) * DX - ys);
      if (d <= r) fn(j * NX + i, d);
    }
  }
  const rectOf = (cells: number[]): Rect => {
    let i0 = NX, j0 = NY, i1 = 0, j1 = 0;
    for (const k of cells) {
      const i = k % NX, j = (k - i) / NX;
      i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j);
    }
    return { i0, j0, i1, j1 };
  };

  // The height each piece adds, by cell; null when the piece is not allowed.
  function shape(p: Omit<Piece, 'id'>): { cells: number[]; dz: number[]; painted: number[] } | null {
    const cells: number[] = [], dz: number[] = [], painted: number[] = [];
    if (p.kind === 'boulder') {
      if (!inside(p.xs, p.ys) || nearStep(p.ys) || dryBank(p.xs, p.ys)) return null;
      const r = p.r ?? BOULDER_R;
      cellsNear(p.xs, p.ys, r * 2.45, (k, d) => { cells.push(k); dz.push(BOULDER_H * Math.exp(-1.6 * (d * d) / (r * r))); });
    } else if (p.kind === 'gravel') {
      if (!inside(p.xs, p.ys) || nearStep(p.ys) || dryBank(p.xs, p.ys)) return null;
      cellsNear(p.xs, p.ys, GRAVEL_R, k => {
        if (bed.gravel[k] > 0) return;
        cells.push(k); dz.push(GRAVEL_LIFT); painted.push(k);
      });
    } else {
      const len = Math.min(LOG_MAX, Math.max(LOG_MIN, p.len ?? 4));
      const a = p.angle ?? 0;
      const dx = Math.sin(a), dy = Math.cos(a);
      const r = p.r ?? LOG_R;
      // Every point along the log must clear the edge and the steps.
      for (let s = -len / 2; s <= len / 2 + 1e-6; s += 0.25) {
        const x = p.xs + dx * s, y = p.ys + dy * s;
        if (!inside(x, y) || nearStep(y)) return null;
      }
      const seen = new Map<number, number>();
      for (let s = -len / 2; s <= len / 2 + 1e-6; s += DX / 2) {
        cellsNear(p.xs + dx * s, p.ys + dy * s, 0.3, (k, d) => {
          const h = r * Math.max(0, 1 - (d / 0.3) ** 2);
          seen.set(k, Math.max(seen.get(k) ?? 0, h));
        });
      }
      for (const [k, h] of seen) { cells.push(k); dz.push(h); }
    }
    return cells.length ? { cells, dz, painted } : null;
  }

  const spend = (kind: Kind, painted: number): number => (kind === 'gravel' ? painted * DX * DX : 1);

  return {
    budget: () => ({ ...left }),
    // Places a piece; returns the touched cells, or null when refused.
    place(p: Omit<Piece, 'id'>): Rect | null {
      if (p.kind !== 'gravel' && (left[p.kind] < 1 || count(p.kind) >= CAP[p.kind])) return null;
      const s = shape(p);
      if (!s) return null;
      const cost = spend(p.kind, s.painted.length);
      if (cost > left[p.kind] + 1e-9) return null;
      left[p.kind] -= cost;
      const before = s.cells.map(k => bed.z[k]);
      s.cells.forEach((k, n) => { bed.z[k] += s.dz[n]; });
      const after = s.cells.map(k => bed.z[k]);
      for (const k of s.painted) bed.gravel[k] = 1;
      const piece: Piece = { ...p, id: nextId++ };
      placed.set(piece.id, { piece, ...s, year, before, after });
      return rectOf(s.cells);
    },
    // Picks up a piece placed this summer; returns the touched cells.
    remove(id: number): Rect | null {
      const p = placed.get(id);
      if (!p || p.year !== year) return null;
      // A cell no other piece changed gets its old height back exactly.
      p.cells.forEach((k, n) => { bed.z[k] = bed.z[k] === p.after[n] ? p.before[n] : bed.z[k] - p.dz[n]; });
      for (const k of p.painted) bed.gravel[k] = 0;
      left[p.piece.kind] += spend(p.piece.kind, p.painted.length);
      placed.delete(id);
      return rectOf(p.cells);
    },
    // A flood scours painted gravel from these cells and takes its lift back.
    wash(cells: number[]): Rect | null {
      // Only painted gravel (1) washes; the creek's own (0.75) stays.
      const hit = cells.filter(k => bed.gravel[k] === 1);
      if (!hit.length) return null;
      for (const k of hit) { bed.gravel[k] = 0; bed.z[k] -= GRAVEL_LIFT; }
      // Other pieces over washed cells now see a changed height and undo by subtraction.
      // Washed cells leave their pieces, so a later pick-up cannot undo them twice.
      for (const p of placed.values()) {
        if (p.piece.kind !== 'gravel') continue;
        const gone = new Set(hit);
        const keep = p.cells.map((k, n) => (gone.has(k) ? -1 : n)).filter(n => n >= 0);
        p.cells = keep.map(n => p.cells[n]); p.dz = keep.map(n => p.dz[n]);
        p.before = keep.map(n => p.before[n]); p.after = keep.map(n => p.after[n]);
        p.painted = p.painted.filter(k => !gone.has(k));
      }
      return rectOf(hit);
    },
    pieces: (): Piece[] => [...placed.values()].map(p => p.piece),
    // The piece at a point, if any; for picking up.
    pieceAt(xs: number, ys: number, r = 0.6): Piece | null {
      let best: Piece | null = null, bestD = r;
      for (const p of placed.values()) {
        const d = Math.hypot(p.piece.xs - xs, p.piece.ys - ys);
        if (d < bestD) { bestD = d; best = p.piece; }
      }
      return best;
    },
    newYear(): void { year++; Object.assign(left, BUDGET); },
  };
}

export type Keeper = ReturnType<typeof makeKeeper>;
