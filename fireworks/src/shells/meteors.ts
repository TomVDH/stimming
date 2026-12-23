import * as THREE from 'three';
import { beachDist, fromBeach } from '../world/barges.ts';
import { rnd } from '../util.ts';
import { type Vec } from '../types.ts';
import { game } from '../state.ts';
import { boom, bus, dB, filt, has, jit, smp, track } from '../sound/sound.ts';
import { AQUA, COMET, GOLD, MIX, ORANGE, pick, v, WHITE } from './patterns.ts';
import { burstPoint } from './fire.ts';
import { fire } from './bill.ts';
import { camera, kit, opts } from '../main.ts';
import { wake } from '../loop.ts';
import { climb, commitStars, posAt, writeStar } from '../fx/sparks.ts';
import { commitSmoke, writePuff } from '../fx/smoke.ts';
import { addLight, lightK } from '../fx/lights.ts';
export const dirOf = (u: number, h: number, out: Vec) => { const c = Math.sqrt(Math.max(0, 1 - h * h)); return out.set(c * Math.sin(u), h, -c * Math.cos(u)); };
// A point on the burst line, 0 at one end and 1 at the other.
export function lineAt(P: [number, number][], a: number) {
  const x = Math.min(6.999, Math.max(0, a * 7)), i = Math.floor(x), t = x - i;
  return [P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t];
}

export function overcharge(ndc: THREE.Vector2) {
  const pos = burstPoint(ndc, 2);
  fire(pos, game.simT, 'peony', 2.4, 'glitter');
  const { T } = climb(pos.y - 1, 1.2);
  startShower(pos, game.simT + T);
  commitStars(); commitSmoke(); wake();
}
export function startShower(pos: Vec, t0: number) {
  const d = v.copy(pos).sub(camera.position).normalize();
  let u0 = Math.atan2(d.x, -d.z), h0 = d.y;
  // A long diagonal line through the burst; meteors leave from along it.
  const th = (rnd() < 0.5 ? -1 : 1) * (0.35 + rnd() * 0.5), L = 0.8;
  const du = Math.cos(th), dh = Math.sin(th) * 0.8;
  const P: [number, number][] = Array.from({ length: 8 }, (_, i): [number, number] => {
    const s = i / 7 - 0.5, j = i && i < 7 ? (rnd() - 0.5) * 0.05 : 0;
    return [u0 + du * s * L - dh * j, h0 + dh * s * L + du * j];
  });
  // Keep the whole line above the hills.
  const lo = Math.min(...P.map(p => p[1]));
  if (lo < 0.09) P.forEach(p => { p[1] += 0.09 - lo; });
  const mid = lineAt(P, 0.5);
  game.shower = { t0 };
  meteors(P, t0);
  soundShower(dirOf(mid[0], mid[1], new THREE.Vector3()).multiplyScalar(2600).add(camera.position), t0 - game.simT);
}
// Twenty-four meteors fall over five seconds; each ends in a splash and steam.
export function meteors(P: [number, number][], t0: number) {
  const p = new THREE.Vector3(), q = new THREE.Vector3(), w = new THREE.Vector3(), dir = new THREE.Vector3();
  for (let m = 0; m < 24; m++) {
    const ts = t0 + 1.0 + 5.5 * Math.pow(m / 23, 1.3) + rnd() * 0.2;
    const [u, h] = lineAt(P, 0.12 + rnd() * 0.76);
    const H = 650 + rnd() * 450, D = Math.min(6000, (H - camera.position.y) / Math.max(h, 0.06));
    p.copy(camera.position).addScaledVector(dirOf(u, h, dir), D);
    const v0 = new THREE.Vector3((rnd() - 0.5) * 260, -380 - rnd() * 160, 40 + rnd() * 80);
    // Find the splash: step the closed form down to the water.
    let ti = 0;
    while (ti < 20 && posAt(p, v0, 0.03, ti, q).y > 0) ti += 0.02;
    const hit = q.clone().setY(0);
    const ramp = rnd() < 0.6 ? ORANGE : rnd() < 0.5 ? WHITE : GOLD;
    writeStar(p, ts, v0, 0.03, ramp, ti, 0.9, 2.2, COMET, 1.1);
    // A tail of sparks shed along the fall.
    for (let i = 0; i < 16; i++) {
      const tt = ti * (i + rnd()) / 16;
      posAt(p, v0, 0.03, tt, q);
      writeStar(q, ts + tt, w.set((rnd() - 0.5) * 6, -2 - rnd() * 4, (rnd() - 0.5) * 6), 1.5, ramp, 0.5 + rnd() * 0.6, 0.1, 1.2, 0, 0.5);
    }
    const tHit = ts + ti;
    addLight(hit.clone().setY(8), ORANGE, tHit, 0.6 * lightK(1.4));
    // The splash: white water thrown up, then falling back.
    for (let i = 0; i < 22; i++) writeStar(hit, tHit, w.set((rnd() - 0.5) * 30, 25 + rnd() * 45, (rnd() - 0.5) * 30), 0.6, rnd() < 0.5 ? WHITE : AQUA, 1.4 + rnd() * 0.8, 0.12, 1.5, 0, 0.8);
    // Steam rises from the strike.
    for (let i = 0; i < 6; i++) writePuff(q.copy(hit).add(w.set((rnd() - 0.5) * 20, 4 + rnd() * 10, (rnd() - 0.5) * 20)), tHit + 0.1 + rnd() * 0.4, w.set((rnd() - 0.5) * 4, 8 + rnd() * 8, (rnd() - 0.5) * 4), 14 + rnd() * 12, 1.4, 12 + rnd() * 6, 0.4);
    soundImpact(hit, tHit - game.simT);
  }
}
// The shower ends after the last splash.
export function showerTick() {
  if (game.shower && game.simT - game.shower.t0 > 10.6) game.shower = null;
}
// The cake take rattles under a barrage, timed to its first bursts.
export function soundCake(pos: Vec) {
  const ac = kit.live();
  if (!ac || !kit.out || !game.rvb || !has('cake')) return;
  const d = pos.distanceTo(camera.position), t = ac.currentTime + 0.9 + d / 343;
  const pan = ac.createStereoPanner(), bl = filt(ac, 'lowpass', 6000 * Math.pow(900 / 6000, THREE.MathUtils.clamp((d - 300) / 1200, 0, 1)));
  pan.pan.value = THREE.MathUtils.clamp(pos.x / (d * 0.55), -0.9, 0.9);
  bl.connect(pan).connect(kit.out);
  const [s, g] = smp(ac, 'cake', t, bl, dB(-8));
  const send = ac.createGain(); send.gain.value = 0.25; g.connect(send).connect(game.rvb);
  track(t + 6, 'cake', s, send);
}
export function soundShower(pos: Vec, wait: number) {
  const ac = kit.live();
  if (!ac || !kit.out) return;
  bus(ac);
  const t = ac.currentTime + 0.02 + Math.max(0, wait);
  const pan = ac.createStereoPanner();
  pan.connect(kit.out);
  // A deep double crack, then a long low rumble.
  if (has('report')) track(t + 2.6, 'report', smp(ac, 'report', t, pan, dB(-1), 0.5)[0]);
  boom(ac, t, pan, dB(-2), 500, 2.5);
  boom(ac, t + 0.25, pan, dB(-6), 260, 2.5);
  boom(ac, t + 1.1, pan, dB(-10), 180, 2.5);
}
export function soundImpact(pos: Vec, wait: number) {
  const ac = kit.live();
  if (!ac || !kit.out) return;
  bus(ac);
  const d = pos.distanceTo(camera.position), t = ac.currentTime + 0.02 + Math.max(0, wait) + d / 343;
  const pan = ac.createStereoPanner();
  pan.pan.value = THREE.MathUtils.clamp(pos.x / (d * 0.55), -0.9, 0.9);
  pan.connect(kit.out);
  boom(ac, t, pan, dB(-12) * jit(0.2), 900, 1.4);
}
/* ---------- end meteor shower ---------- */
export function launch(ndc: THREE.Vector2, cal: number) {
  const type = opts.shell === 'mix' ? pick(MIX) : opts.shell;
  // Mortars are not exact: the burst lands a little off the tap.
  const g = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
  ndc = new THREE.Vector2(ndc.x + 0.03 * g(), ndc.y + 0.025 * g());
  if (type === 'barrage') {
    // Sixteen small shells fan out across the sky, 0.11 s apart.
    for (let i = 0; i < 16; i++) {
      const at = new THREE.Vector2(ndc.x + (i / 15 - 0.5) * 0.9, ndc.y - 0.12 + rnd() * 0.24);
      fire(burstPoint(at, 0.7, undefined, beachDist()), game.simT + i * 0.11, pick(['peony', 'ring', 'strobe', 'crackle', 'pistil']), 0.7 * cal, pick(['gold', 'colour', 'glitter']), 'beach');
    }
    soundCake(burstPoint(ndc, 0.7, undefined, beachDist()));
  } else if (fromBeach(type, cal)) fire(burstPoint(ndc, cal, undefined, beachDist()), game.simT, type, cal, undefined, 'beach');
  else fire(burstPoint(ndc, cal), game.simT, type, cal);
  commitStars();
  commitSmoke();
  wake();
}
