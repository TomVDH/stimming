import { type HoverState, type PreviewCfg } from './types.ts';
import { skin } from './surface.ts';
import { makeStroke, snapPlane, span, surfAt } from './strokes.ts';
import { game } from './state.ts';
import { onPlane, rayAt } from './scene.ts';
import { floodTile, seedAt } from './press.ts';
import { kbFocus } from './main.ts';
import { wake } from './loop.ts';
import { bounds, hitAny } from './frames.ts';
import { OX, OZ, type Piece, SCORE, type Vec3 } from './values.ts';
import { planNext } from './autocut.ts';
export const INK: Vec3 = [0, 0, 0];
export const previewKey = (want: PreviewCfg[] | null) => (want ? want.map(w => [w.pc.id, w.pc.cells.length, w.a, w.sg, w.t, w.p, w.c, w.thru, w.faint].join(':')).join('|') : '');
// Flat ink strips laid on the skin, hugging its rounded edges.
export const PV_W = 0.26, PV_DASH = 0.8, PV_GAP = 0.5, PV_STEP = 0.3, PV_LIFT = 0.07;

// What to show now: a stroke's line or a hover cross.
// With keyboard focus, it shows the next Space cut.
export function previewWant(): PreviewCfg[] | null {
  if (!game.ready || game.sweep || game.press) return null;
  const st = game.stroke;
  if (st) {
    if (st.dead || st.done || st.a < 0 || st.kind === 'peek') return null;
    if (st.t < 0) return st.pts.length ? crossAt(st.pc, st.a, st.sg, st.F, st.pts[0]) : null;
    return [{ pc: st.pc, a: st.a, sg: st.sg, F: st.F, t: st.t, p: st.p, c: st.c, thru: st.kind === 'auto' ? st.mode === 'through' : st.outside, faint: false }];
  }
  if (game.hover) return crossAt(game.hover.pc, game.hover.a, game.hover.sg, game.hover.F, game.hover.q);
  if (kbFocus) {
    const n = planNext(false);
    if (n && !n.press) return [{ pc: n.pc, a: n.a, sg: n.sg, F: n.F, t: n.t, p: n.p, c: n.c, thru: n.mode === 'through', faint: true }];
  }
  return null;
}
// Both lines a press here could cut, one per drag direction.
export function crossAt(pc: Piece, a: number, sg: number, F: number, q: Vec3): PreviewCfg[] | null {
  const bx = bounds(pc), out: PreviewCfg[] = [];
  for (const p of [(a + 1) % 3, (a + 2) % 3]) {
    const c = snapPlane(bx, p, q[p]);
    if (c >= 0) out.push({ pc, a, sg, F, t: 3 - a - p, p, c, thru: false, faint: true });
  }
  return out.length ? out : null;
}
// The line's segments in grid coordinates, each with its outward axis.
export function cutPath(cfg: PreviewCfg) {
  const st = makeStroke('peek'), segs: [Vec3, Vec3, Vec3][] = [];
  Object.assign(st, { pc: cfg.pc, box: bounds(cfg.pc), a: cfg.a, sg: cfg.sg, F: cfg.F, t: cfg.t, p: cfg.p, c: cfg.c });
  span(st);
  if (st.lo > st.hi) return segs;
  const { a, t, sg, box: bx } = st;
  const pt = (tv: number, av: number): Vec3 => { const P: Vec3 = [0, 0, 0]; P[t] = tv; P[a] = av; P[st.p] = st.c; return P; };
  const up: Vec3 = [0, 0, 0], lo: Vec3 = [0, 0, 0], hi: Vec3 = [0, 0, 0];
  up[a] = sg; lo[t] = -1; hi[t] = 1;
  let prev: number | null = null;
  for (let i = st.lo; i <= st.hi; i++) {
    const f = surfAt(st, i);
    if (prev !== null && prev !== f) segs.push([pt(i, prev), pt(i, f), up]);
    segs.push([pt(i, f), pt(i + 1, f), up]);
    prev = f;
  }
  const f0 = surfAt(st, st.lo), f1 = surfAt(st, st.hi), far = sg > 0 ? bx.lo[a] : bx.hi[a] + 1;
  const d0 = cfg.thru ? far : f0 - sg * SCORE, d1 = cfg.thru ? far : f1 - sg * SCORE;
  segs.unshift([pt(st.lo, d0), pt(st.lo, f0), lo]);
  segs.push([pt(st.hi + 1, f1), pt(st.hi + 1, d1), hi]);
  return segs;
}
export function previewGeometry(list: PreviewCfg[]) {
  const pos: number[] = [], col: number[] = [], idx: number[] = [], P: Vec3 = [0, 0, 0], n: Vec3 = [0, 0, 0];
  const corner = (A: Vec3, B: Vec3, f: number, side: number, cfg: PreviewCfg, out: Vec3, alpha: number) => {
    for (let i = 0; i < 3; i++) P[i] = A[i] + (B[i] - A[i]) * f;
    P[cfg.p] += side;
    P[0] -= OX; P[2] -= OZ;
    n[0] = out[0]; n[1] = out[1]; n[2] = out[2];
    skin(P, 1 << cfg.p, n);
    pos.push(P[0] + n[0] * PV_LIFT, P[1] + n[1] * PV_LIFT, P[2] + n[2] * PV_LIFT);
    col.push(INK[0], INK[1], INK[2], alpha);
  };
  for (const cfg of list) {
    const w = (cfg.faint ? 0.6 : 1) * PV_W * 0.5, alpha = cfg.faint ? 0.6 : 0.95, period = PV_DASH + PV_GAP;
    let run = 0;
    for (const [A, B, out] of cutPath(cfg)) {
      const len = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
      let s = 0;
      while (s < len - 1e-6) {
        // Each step ends at a dash edge or a short stride.
        // A minimum step stops a stall on tiny slivers.
        const ph = run % period, dash = cfg.thru || ph < PV_DASH - 1e-4;
        const room = cfg.thru ? PV_STEP : dash ? Math.min(PV_STEP, PV_DASH - ph) : period - ph;
        const e = Math.min(len, s + Math.max(room, 1e-3));
        if (dash) {
          const b = pos.length / 3;
          corner(A, B, s / len, -w, cfg, out, alpha);
          corner(A, B, s / len, w, cfg, out, alpha);
          corner(A, B, e / len, -w, cfg, out, alpha);
          corner(A, B, e / len, w, cfg, out, alpha);
          idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        }
        run += e - s;
        s = e;
      }
    }
  }
  const g = new game.THREE.BufferGeometry();
  g.setAttribute('position', new game.THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new game.THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  return g;
}
export function updatePreview() {
  const want = previewWant(), key = previewKey(want);
  if (key !== game.pvKey) {
    game.pvKey = key;
    game.pv.geometry.dispose();
    game.pv.geometry = want ? previewGeometry(want) : new game.THREE.BufferGeometry();
  }
  game.pv.visible = !!want;
  if (!want) return;
  // The ink rides on its piece, inside the stage.
  game.stage.updateMatrix();
  const pc = want[0].pc;
  if (pc === game.bar) game.pv.matrix.copy(game.stage.matrix);
  else game.pv.matrix.multiplyMatrices(game.stage.matrix, pc.mesh!.matrix);
  game.pv.matrixWorldNeedsUpdate = true;
}
// The pointer's hover shows a cross; it repaints only on change.
export function setHover(x: number | null, y: number | null) {
  let h: HoverState | null = null;
  if (game.ready && !game.sweep && x !== null) {
    const hit = hitAny(rayAt(x, y!));
    const q = hit && onPlane(hit.r, hit.hit.a, hit.hit.F);
    if (q) h = { pc: hit.pc, a: hit.hit.a, sg: hit.hit.sg, F: hit.hit.F, q };
  }
  game.hover = h;
  // A pressable cube shows a hand.
  let can = false;
  if (h && !game.press && h.pc === game.bar && h.a === 1 && h.sg > 0) {
    const id = seedAt(h.q, h.F);
    if (id >= 0) { floodTile(id, ++game.tStamp); can = game.tileOk; }
  }
  if (game.renderer) game.renderer.domElement.style.cursor = can ? 'pointer' : '';
  if (previewKey(previewWant()) !== game.pvKey) wake();
}
