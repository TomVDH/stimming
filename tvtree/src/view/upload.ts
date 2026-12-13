import { clamp, lerp } from '../util.ts';
import { CH_LIGHT } from '../lib.ts';
import { sets } from '../world/sets.ts';
import { sway, wob } from '../world/physics.ts';
import { bgU, treeU } from '../world/scenery.ts';
import { party } from '../screens/party.ts';
import { chClock, fxClock } from '../loop.ts';
import { atlasU } from './atlas.ts';
import { ndcOf, view } from './camera.ts';
import { gaze } from './gaze.ts';
import { renderer } from './render.ts';

/* ---------- upload: the frame's state into the shader uniforms ---------- */
export function upload() {
  const U = atlasU, A = view.A, hS = view.hS, TU = treeU, dbH = renderer.domElement.height;
  U.uTime.value = fxClock;
  const big = (x: number, y: number) => [((x - view.cx) * A * 0.5) / hS, ((y - view.cy) * 0.5) / hS];
  sets.forEach((s, i) => {
    const m = s.group.matrixWorld;
    U.uA.value[i].set(s.ch, s.seed, s.stat, s.roll - Math.round(s.roll));
    const c = ndcOf(s.sx, s.sy, s.sz, m), cx = c.x, cy = c.y;
    const lx = clamp((gaze.x - cx) * A * 1.6, -1, 1), ly = clamp((gaze.y - cy) * 1.6, -1, 1);
    U.uB.value[i].set(s.sync, lx, ly, s.interf);
    const bl = ndcOf(s.sx - s.sw / 2, s.sy - s.sh / 2, s.sz, m), [b0, b1] = big(bl.x, bl.y);
    const br = ndcOf(s.sx + s.sw / 2, s.sy - s.sh / 2, s.sz, m), [r0, r1] = big(br.x, br.y);
    const tl = ndcOf(s.sx - s.sw / 2, s.sy + s.sh / 2, s.sz, m), [t0, t1] = big(tl.x, tl.y);
    U.uC.value[i].set(b0, b1, r0, r1);
    U.uD.value[i].set(t0, t1, chClock + s.tOff - fxClock, 0);
    const u = s.su;
    // Holding squeezes the picture a touch, a hint of what comes.
    u.uOff.value = s.power ? Math.max(s.off, s.pre * 0.07) : s.off;
    u.uFlash.value = Math.max(s.flash, s.power ? 0 : s.pre * 0.12);
    u.uTime.value = fxClock;
    u.uJolt.value = s.jolt * 0.35;
    // A hovered set brightens a little.
    u.uBright.value = 1.9 + 0.3 * s.hov;
    // A hovered case catches a very faint rim light.
    s.rim.value = 0.35 * s.hov;
    // Scanlines stay about three device pixels apart.
    u.uLines.value = clamp((Math.abs(tl.y - bl.y) * 0.5 * dbH) / 3, 22, 90);
    // Each lit screen throws its channel's colour onto the wood.
    const L = CH_LIGHT[s.ch], lit = (1 - s.off) * (1 - 0.4 * s.stat) * 0.5, sy = s.sync;
    const w = TU.uTvC.value[i], P = TU.uTvP.value[i];
    w.set(lerp(L[0] * L[0], 0.7, sy) * lit + s.flash * 0.6, lerp(L[1] * L[1], 0.55, sy) * lit + s.flash * 0.6, lerp(L[2] * L[2], 0.4, sy) * lit + s.flash * 0.7);
    P.set(s.sx, s.sy, s.sz + 0.12).applyMatrix4(m);
  });
  const gx = clamp((gaze.x - view.cx) * A * 0.5 / hS * 0.8, -1, 1), gy = clamp(((gaze.y - view.cy) * 0.5) / hS * 0.8, -1, 1);
  U.uBig.value.set(party.kind, party.clock, gx, gy);
  const BU = bgU;
  BU.uGhost.value = sets.reduce((m, s) => Math.max(m, s.sync), 0);
  BU.uBig.value.copy(U.uBig.value);
  BU.uView.value.set(view.cx, view.cy, hS, A);
  TU.uSway.value.set(sway.p[0], sway.p[1]);
  wob.forEach((W, i) => TU.uWob.value[i].set(W.p[0], W.p[1], W.p[2]));
}
