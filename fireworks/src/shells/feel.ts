/* ---------- launch feel ---------- */
// A held press hisses like a fuse; the seed light pulses at each calibre step.
// Release buzzes once; only a full charge kicks the view.
import { reduced } from '../../../shared/stim.js';
import * as THREE from 'three';
import { game } from '../state.ts';
import { bus, env, filt } from '../sound/sound.ts';
import { buzz, camera, kit, stage } from '../main.ts';
import { wake } from '../loop.ts';
export const STEPS = [0.26, 0.75, 1.5];

export function chargeStart() {
  if (!game.press) return;
  game.press.step = 0; game.press.pulse = -9;
  // The fuse: noise through a band that climbs as the charge builds.
  const ac = kit.live();
  if (ac && kit.out) {
    bus(ac);
    const n = ac.createBufferSource(), bp = filt(ac, 'bandpass', 900, 2.2), g = ac.createGain();
    n.buffer = kit.noise; n.loop = true; n.start();
    g.gain.setValueAtTime(0.0001, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.05, ac.currentTime + 0.12);
    n.connect(bp).connect(g).connect(kit.out);
    game.fuse = { n, bp, g };
  }
}
export function chargeTick() {
  if (!game.press) return;
  const held = (performance.now() - game.press.at) / 1000, f = Math.min(1, held / 1.5);
  while (game.press.step < STEPS.length && held >= STEPS[game.press.step]) {
    game.press.step++;
    game.press.pulse = game.simT;
    buzz(10);
    const ac = kit.live();
    if (ac && kit.out) {
      const o = ac.createOscillator(), g = env(ac, ac.currentTime, 0.08, 0.002, 0.05);
      o.frequency.value = 900 + 300 * game.press.step;
      o.connect(g).connect(kit.out); o.start(); o.stop(ac.currentTime + 0.08);
    }
  }
  if (game.fuse) game.fuse.bp.frequency.value = 900 + 2600 * f + (held > 4 ? 1500 * Math.random() : 0);
}
// The seed's pulse: a step flares it to about three times, gone in 0.2 s.
export const seedPulse = () => (game.press ? 1 + 2 * Math.exp(-Math.max(0, game.simT - game.press.pulse) / 0.07) : 1);
export function chargeEnd(fired: boolean, cal = 1) {
  if (game.fuse && kit.ac) {
    const ac = kit.ac, t = ac.currentTime;
    game.fuse.g.gain.cancelScheduledValues(t);
    game.fuse.g.gain.setValueAtTime(Math.max(game.fuse.g.gain.value, 0.0002), t);
    game.fuse.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    game.fuse.n.stop(t + 0.1);
    game.fuse = null;
  }
  if (!fired) return;
  buzz(cal > 1.5 ? 28 : 16);
  if (!reduced() && cal >= 1.95) { game.kickAt = game.simT; game.kickK = 0.0025 * cal; }
}
// The recoil: the view dips a hair and settles in about 0.15 s.
export function kickTick() {
  const a = game.simT - game.kickAt;
  camera.rotation.x = game.camRx - (a >= 0 && a < 0.6 ? game.kickK * Math.exp(-a / 0.12) * Math.cos(a * 30) : 0);
}
export const ndcOf = (e: PointerEvent) => {
  const r = stage.getBoundingClientRect();
  return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
};
export const cancel = (e: PointerEvent) => { if (game.press && e.pointerId === game.press.id) { game.press = null; chargeEnd(false); wake(); } };
