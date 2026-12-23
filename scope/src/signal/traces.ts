/* ---------- the beam reads the traces ---------- */
// Exposure per unit of line stays steady across shapes and pitches.
import { TRAIL } from '../view/layout.ts';
import { clamp, TAU } from '../util.ts';
import { type Trace, type Vec2 } from '../types.ts';
import { miniDraw, tapeSample } from '../tape/tape.ts';
import { game } from '../state.ts';
import { GROW, KNOT_AMP, N, pop, project, SR, thetaAt, TILT } from './space.ts';
import { weight } from './beam.ts';
import { now, PHOS } from '../main.ts';
import { clearAcc } from '../crt/targets.ts';
import { inst, MAXSEG } from '../crt/shaders.ts';
import { beamPass, present } from '../crt/passes.ts';
export const IK = 1.2, IDOT = 300;
export const pt: Vec2 = [0, 0];
export const xy: Vec2 = [0, 0];

export function sample(phase: number, t: number) {
  if (game.tape) return tapeSample(t);
  const r = (Math.floor(game.sn++ / 64) * 0.6180339887) % 1;
  let total = 0;
  for (const v of game.traces) total += weight(v, t);
  let pick: Trace | null = null, run = 0;
  for (const v of game.traces) {
    run += weight(v, t) / Math.max(1, total);
    if (r < run) { pick = v; break; }
  }
  let x = 0, y = 0, I;
  if (pick?.kind === 'pen') {
    const S = pick.s, L = S.loop, f = (phase % 1) * N, i = f | 0, q = f - i, j = i + 1 === N ? 0 : i + 1;
    x = L[3 * i] + (L[3 * j] - L[3 * i]) * q; y = L[3 * i + 1] + (L[3 * j + 1] - L[3 * i + 1]) * q;
    if (!S.flat) {
      // A new solid pushes its depth and lean out as it is born.
      const g = pop(clamp((t - S.grow0) / GROW)), z = L[3 * i + 2] + (L[3 * j + 2] - L[3 * i + 2]) * q;
      if (g !== game.lastG) { game.lastG = g; game.ctG = Math.cos(TILT * g); game.stG = Math.sin(TILT * g); }
      project(x, y, z * g, thetaAt(t), game.ctG, game.stG, xy);
      x = xy[0]; y = xy[1];
    }
    x += S.off[0]; y += S.off[1];
    I = IK * game.sigma * Math.max(pick.perim * game.DIV * game.K, 20) * game.pitch;
  } else if (pick) {
    const top = Math.max(pick.a, pick.b), u = TAU * phase / top;
    x = KNOT_AMP * Math.sin(pick.a * u + thetaAt(t)); y = KNOT_AMP * Math.sin(pick.b * u);
    I = IK * game.sigma * Math.max(pick.perim * game.DIV * game.K, 20) * game.pitch / top;
  } else I = IDOT * game.sigma * game.sigma;
  pt[0] = (game.CX + clamp(x, -5, 5) * game.DIV) * game.K;
  pt[1] = (game.CY + clamp(y, -5, 5) * game.DIV) * game.K;
  const blank = pick !== game.shown;
  game.shown = pick;
  return blank ? 0 : I;
}
export function sweep(t: number) {
  if (t - game.tS > 0.1) { game.tS = t - 0.1; sample(game.ph, game.tS); game.last = [pt[0], pt[1]]; }
  const n = Math.min(4000, Math.floor((t - game.tS) * SR)), step = game.pitch / SR, t1 = game.tS;
  for (let k = 0; k < n; k++) {
    game.ph += step;
    if (game.ph >= 3600) game.ph -= 3600;
    const e = sample(game.ph, game.tS + (k + 1) / SR) / SR, o = k * 5;
    inst[o] = game.last[0]; inst[o + 1] = game.last[1]; inst[o + 2] = pt[0]; inst[o + 3] = pt[1]; inst[o + 4] = e;
    game.last[0] = pt[0]; game.last[1] = pt[1];
  }
  game.tS += n / SR;
  return game.tape ? n + miniDraw(t1, n) : n;
}
// At rest the face shows the steady glow of one full lap.
export function settle() {
  clearAcc();
  const P0 = PHOS[game.phos], dtF = 1 / 60, ss = (tau: number) => dtF / (1 - Math.exp(-dtF / tau));
  const v = game.traces.find(x => !x.dieAt), t = now();
  if (v) {
    const top = v.kind === 'knot' ? Math.max(v.a, v.b) : 1, laps = game.pitch / top;
    const n = Math.min(MAXSEG, Math.ceil(SR / laps)), step = top / n;
    let p = game.ph;
    sample(p, t); let a = [pt[0], pt[1]];
    for (let k = 0; k < n; k++) {
      p += step;
      const e = sample(p, t) / SR, o = k * 5;
      inst[o] = a[0]; inst[o + 1] = a[1]; inst[o + 2] = pt[0]; inst[o + 3] = pt[1]; inst[o + 4] = e * (SR / laps) / n;
      a = [pt[0], pt[1]];
    }
    beamPass(n, laps * ss(P0.tf), laps * P0.slow * ss(P0.ts * TRAIL));
  } else {
    const e = sample(game.ph, t);
    inst.set([pt[0], pt[1], pt[0], pt[1], e], 0);
    beamPass(1, ss(P0.tf), P0.slow * ss(P0.ts * TRAIL));
  }
  present(t);
}
