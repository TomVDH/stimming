import { clamp, lerp } from '../util.ts';
import { CH_LIGHT, SNOW } from '../lib.ts';
import { sets } from '../world/sets.ts';
import { sway, wob } from '../world/physics.ts';
import { bgU, treeU } from '../world/scenery.ts';
import { party } from '../screens/party.ts';
import { chClock, fxClock } from '../loop.ts';
import { atlasRT, atlasU } from './atlas.ts';
import { ndcOf, view } from './camera.ts';
import { gaze } from './gaze.ts';
import { renderer } from './render.ts';

/* ---------- upload: the frame's state into the shader uniforms ---------- */
// Eased backdrop light: the ambient tint and four spots; upload owns them.
const amb = [0, 0, 0], spotS = [0, 0, 0, 0], spotX = [0, 0, 0, 0], spotY = [0, 0, 0, 0], spotC = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
const ndcs: { x: number; y: number }[] = [];
const spotCh = [-1, -1, -1, -1];
export function upload() {
  const U = atlasU, A = view.A, hS = view.hS, TU = treeU, dbH = renderer.domElement.height;
  U.uTime.value = fxClock;
  const big = (x: number, y: number) => [((x - view.cx) * A * 0.5) / hS, ((y - view.cy) * 0.5) / hS];
  sets.forEach((s, i) => {
    const m = s.group.matrixWorld;
    U.uA.value[i].set(s.ch, s.seed, s.stat, s.roll - Math.round(s.roll));
    const c = ndcOf(s.sx, s.sy, s.sz, m), cx = c.x, cy = c.y;
    ndcs[i] = c;
    const lx = clamp((gaze.x - cx) * A * 1.6, -1, 1), ly = clamp((gaze.y - cy) * 1.6, -1, 1);
    // A programme party keeps each screen on its programme.
    U.uB.value[i].set(party.ch >= 0 ? 0 : s.sync, lx, ly, s.interf);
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
  BU.tAtlas.value = atlasRT.texture;
  const pi = party.ch >= 0 ? sets.findIndex(s => s.power && s.ch === party.ch) : -1;
  if (pi >= 0) BU.uProg.value.set((pi % 4) / 4, Math.floor(pi / 4) / 4, 1, 0);
  else BU.uProg.value.z = 0;
  // Ambient: the lit channels tint the night, eased so it never jumps.
  const live = sets.filter(s => s.power && s.lost === 0 && s.ch !== SNOW);
  for (let k = 0; k < 3; k++) {
    const t = live.length ? (live.reduce((a, s) => a + CH_LIGHT[s.ch][k] ** 2, 0) / live.length) * (live.length / sets.length) : 0;
    amb[k] += (t - amb[k]) * 0.06;
  }
  BU.uAmb.value.set(amb[0], amb[1], amb[2]);
  // Spots: two or three idle sets on one channel glow where they hang.
  const groups = new Map<number, number[]>();
  sets.forEach((s, i) => {
    if (!s.power || s.lost !== 0 || s.ch === SNOW || s.next >= 0 || s.syncOn || s.sync > 0.05) return;
    const g = groups.get(s.ch);
    if (g) g.push(i); else groups.set(s.ch, [i]);
  });
  const found = [...groups.entries()].filter(([, g]) => g.length >= 2 && g.length <= 3);
  // Each slot keeps its channel, so a spot never jumps to another group.
  const slot: ([number, number[]] | undefined)[] = [];
  for (const f of found) { const k = spotCh.indexOf(f[0]); if (k >= 0) slot[k] = f; }
  for (const f of found) {
    if (slot.includes(f)) continue;
    const k = [0, 1, 2, 3].find(j => !slot[j] && spotS[j] < 0.02);
    if (k !== undefined) { slot[k] = f; spotCh[k] = f[0]; }
  }
  // A slot with no group keeps its last colour while it fades.
  for (let k = 0; k < 4; k++) {
    const f = slot[k];
    if (f) {
      const [ch, g] = f, L = CH_LIGHT[ch];
      spotX[k] = g.reduce((a, i) => a + ndcs[i].x, 0) / g.length;
      spotY[k] = g.reduce((a, i) => a + ndcs[i].y, 0) / g.length;
      spotC[k] = [L[0] * L[0], L[1] * L[1], L[2] * L[2]];
    }
    spotS[k] += ((f ? (f[1].length - 1) / 3 : 0) - spotS[k]) * 0.08;
    BU.uSpot.value[k].set(spotX[k], spotY[k], spotS[k], 0);
    BU.uSpotC.value[k].set(spotC[k][0], spotC[k][1], spotC[k][2]);
  }
  TU.uSway.value.set(sway.p[0], sway.p[1]);
  wob.forEach((W, i) => TU.uWob.value[i].set(W.p[0], W.p[1], W.p[2]));
}
