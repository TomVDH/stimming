/* ---------- the preset path for Space ---------- */
// Face, stroke axis, line, and whether it cuts through.
import { clamp, lerp } from './util.ts';
import { type AutoStroke, type PlanStep } from './types.ts';
import { endStroke, makeStroke, push, span } from './strokes.ts';
import { game } from './state.ts';
import { gridPlan, startPress } from './press.ts';
import { newBar } from './newbar.ts';
import { nowS, reduce } from './main.ts';
import { wake } from './loop.ts';
import { bounds, cuttable, upAxis } from './frames.ts';
import { box } from './bar.ts';
import { type Piece } from './values.ts';
export const PLAN: PlanStep[] = [
  ['top', 0, 3, 0], ['top', 0, 6, 0], ['top', 0, 9, 0], ['top', 0, 12, 0],
  ['top', 2, 21, 1], ['top', 2, 18, 1], ['top', 2, 15, 1],
  ['top', 2, 12, 0], ['top', 2, 9, 0], ['top', 2, 6, 0], ['top', 2, 3, 0],
  ['press'],
  ['front', 0, 9, 1],
  ['top', 2, 12, 1], ['top', 2, 8, 1], ['top', 2, 3, 1],
];

// An auto stroke on a piece.
// Null when the line misses the piece.
export function aim(pc: Piece, a: number, sg: number, t: number, p: number, c: number, thru: number): AutoStroke | null {
  const st = makeStroke('auto'), bx = bounds(pc);
  st.pc = pc;
  st.box = bx;
  st.a = a;
  st.sg = sg;
  st.F = sg > 0 ? bx.hi[a] + 1 : bx.lo[a];
  st.t = t;
  st.p = p;
  st.c = c;
  span(st);
  if (st.lo > st.hi) return null;
  st.mode = thru ? 'through' : 'score';
  return st;
}
// The plan on the bar comes first.
// Then Space halves the biggest resting piece.
export function planNext(consume: boolean): AutoStroke | { press: number[][][] } | null {
  for (let i = game.planAt; i < PLAN.length; i++) {
    const [face, t, c, thru] = PLAN[i], a = face === 'top' ? 1 : 2, p = 3 - a - t!;
    if (consume) game.planAt = i + 1;
    // The press step pops the scored grid, if one is there.
    if (face === 'press') {
      const rings = gridPlan();
      if (rings) return { press: rings };
      continue;
    }
    if (c! < box.lo[p] + 1 || c! > box.hi[p]) continue;
    const st = aim(game.bar, a, 1, t!, p, c!, thru!);
    if (st) return st;
  }
  const list = cuttable().sort((x, y) => y.cells.length - x.cells.length);
  for (const pc of list) {
    const up = upAxis(pc);
    if (!up) continue;
    const bx = bounds(pc), [a, sg] = up, u = (a + 1) % 3, v = (a + 2) % 3;
    // The cut crosses the piece's longest side.
    const p = bx.hi[u] - bx.lo[u] >= bx.hi[v] - bx.lo[v] ? u : v;
    if (bx.hi[p] - bx.lo[p] < 3) continue;
    const st = aim(pc, a, sg, 3 - a - p, p, Math.round((bx.lo[p] + bx.hi[p] + 1) / 2), 1);
    if (st) return st;
  }
  return null;
}
export function nextCut() {
  if (!game.ready || game.sweep || game.press) return;
  if (game.stroke) { if (game.stroke.kind === 'auto') game.queued = 1; return; }
  const st = planNext(true);
  if (!st) { newBar(); return; }
  if (st.press) { startPress(st.press, 'auto'); return; }
  st.from = st.s = st.s0 = st.lo - 3.75;
  st.to = st.hi + 5.25;
  st.t0 = nowS();
  st.dur = (reduce ? 0.2 : 0.4) + (st.hi - st.lo + 1) * (reduce ? 0.008 : 0.022);
  game.stroke = st;
  wake();
}
export function updateAuto(now: number) {
  const st = game.stroke;
  if (!st || st.kind !== 'auto') return false;
  const u = clamp((now - st.t0!) / st.dur!), e = u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2;
  push(st, lerp(st.from!, st.to!, e));
  if (u >= 1) {
    endStroke();
    if (game.queued) { game.queued = 0; nextCut(); }
  }
  return true;
}
export function finishAuto() {
  if (game.stroke?.kind !== 'auto') return;
  push(game.stroke, game.stroke.to!);
  endStroke();
  game.queued = 0;
}
