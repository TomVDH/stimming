/* ---------- weather ---------- */
// On Drift the sky starts clear and turns cloudy now and then, at random.
// A change takes two and a half to four minutes and eases in and out.
// Weights for the cloudy states: broken, cloudy, overcast.
import { linFit } from '../../../shared/stim.js';
import * as THREE from 'three';
import { reduced } from '../../../shared/stim.js';
import { game } from '../state.ts';
import { cloudD } from './sky.ts';
import { camera, cloud, FX, opts, U, wx } from '../main.ts';
import { snowAmt } from '../fx/lights.ts';
export const WX_CLOUDY = [[0.35, 0.5], [0.8, 0.35], [1, 0.15]];
export const pickCloudy = (not = -1) => {
  const pool = WX_CLOUDY.filter(([w]) => w !== not), sum = pool.reduce((s, [, p]) => s + p, 0);
  let r = Math.random() * sum;
  for (const [w, p] of pool) if ((r -= p) <= 0) return w;
  return pool[0][0];
};
// Clear holds two to seven minutes; cloud holds one to three and a half.
export const holdFor = (w: number) => (w > 0.01 ? 60 + Math.random() * 150 : 120 + Math.random() * 300) * 1000;
/* Heat lightning: silent flickers deep in far cloud, only under a thick deck. */
export const BOLT_COL = linFit(0.9, 0.06, 285);

// Cover from the weather: 0 is clear, 0.8 is the tuned deck, 1 is overcast.
export function applyCover() {
  const w = opts.sky === 'clear' ? 0 : opts.sky === 'cloud' ? 0.8 : wx.w;
  U.uCloud.value.z = 0.36 + ((FX.cloudCover - 0.36) * w) / 0.8;
  // The first wisps fade in, so the deck never pops on or off.
  const t = Math.min(1, w / 0.2);
  U.uCloud.value.w = t * t * (3 - 2 * t);
  cloud.visible = w > 0.002;
  if (game.place === 'island') U.uMoon.value.w = 1 - 0.97 * U.uCloud.value.w;
  snowAmt.value = Math.min(1, Math.max(0, (w - 0.2) / 0.5));
}
// A flash is two to five pulses: each strikes fast and decays in 60 ms.
export function strike() {
  const C = U.uCloud.value, p = new THREE.Vector3();
  // Try a few far spots; the flash needs cloud to live in.
  for (let k = 0; k < 10; k++) {
    const a = (Math.random() - 0.5) * 1.3, d = 4500 + Math.random() * 4500;
    p.set(camera.position.x + Math.sin(a) * d, C.x + 40 + Math.random() * C.y * 0.6, camera.position.z - Math.cos(a) * d);
    if (cloudD(p.x, p.z) > 0.45) break;
    if (k === 9) return;
  }
  const n = 2 + Math.floor(Math.random() * 4), pulses: [number, number][] = [];
  let t = 0;
  for (let i = 0; i < n; i++) { pulses.push([t, (i ? 0.4 + Math.random() * 0.6 : 1) * (0.7 + Math.random() * 0.3)]); t += 0.06 + Math.random() * 0.18; }
  game.bolt = { pos: p, t0: game.simT, pulses, end: t + 0.4 };
}
export function boltI() {
  if (!game.bolt) return 0;
  const a = game.simT - game.bolt.t0;
  if (a > game.bolt.end) { game.bolt = null; return 0; }
  let I = 0;
  for (const [t, amp] of game.bolt.pulses) if (a >= t) I += amp * Math.min(1, (a - t) / 0.012) * Math.exp(-(a - t) / 0.06);
  return I * 14 * FX.bolt;
}
export function weatherTick(now: number) {
  const dt = wx.last ? Math.min(1, (now - wx.last) / 1000) : 0;
  wx.last = now;
  // Lightning needs a heavy deck: cover past 0.5, cloudy or overcast.
  const C = U.uCloud.value;
  if (game.place !== 'island' && C.w > 0.5 && C.z > 0.5 && FX.boltRate > 0 && !reduced()) {
    if (!game.boltNext) game.boltNext = now + 8000 + Math.random() * 15000;
    if (now > game.boltNext && !game.bolt) {
      strike();
      // Heavier cloud flashes more often: every 8 to 30 s when overcast.
      const heavy = Math.min(1, (C.z - 0.5) / 0.06);
      game.boltNext = now + ((8 + Math.random() * 22) * 1000) / (FX.boltRate * (0.5 + 0.5 * heavy));
    }
  } else game.boltNext = 0;
  if (opts.sky !== 'drift') return;
  if (wx.dur) {
    // A change under way eases along a smoothstep.
    wx.p = Math.min(1, wx.p + dt / wx.dur);
    wx.w = wx.from + (wx.to - wx.from) * wx.p * wx.p * (3 - 2 * wx.p);
    applyCover();
    if (wx.p >= 1) { wx.dur = 0; wx.next = now + holdFor(wx.to); }
  } else if (now > wx.next) {
    // Cloud mostly clears; now and then it thickens or thins instead.
    wx.from = wx.w;
    wx.to = wx.w < 0.01 ? pickCloudy() : Math.random() < 0.75 ? 0 : pickCloudy(wx.w);
    wx.p = 0; wx.dur = 150 + Math.random() * 90;
  }
}
export const setSky = (v: string) => { opts.sky = v; applyCover(); };
