// A comet climbs from the water and the shell bursts at its apex.
/* ---------- the bill ---------- */
// What each shell would cost at a pro display, in dollars, at calibre 1.
// Size scales it steeply; beach shells cost half; a dark-comet salute costs more.
import * as THREE from 'three';
import { bargeBase, beachBase } from '../world/barges.ts';
import { rnd } from '../util.ts';
import { type Vec } from '../types.ts';
import { game } from '../state.ts';
import { soundShell } from '../sound/sound.ts';
import { AQUA, COLOURS, COMET, FISH, GLITTER, GOLD, ORANGE, p, pick, q, SHELLS, v, WHITE } from './patterns.ts';
import { COMETS, shellScale } from './fire.ts';
import { billEl, save } from '../main.ts';
import { climb, posAt, velAt, writeStar } from '../fx/sparks.ts';
import { smokeBurst, smokeTrail, writePuff } from '../fx/smoke.ts';
import { addLight, lightK } from '../fx/lights.ts';
export const PRICE: Record<string, number> = {
  peony: 28, chrysanthemum: 34, willow: 46, palm: 52, kamuro: 70, crossette: 44, ring: 38, saturn: 64, pistil: 40,
  strobe: 30, crackle: 30, fish: 36, heart: 85, galaxy: 160, cascade: 110, supernova: 480,
  smiley: 140, rainbow: 180, butterfly: 150, star: 120, cube: 160, jelly: 170, swarm: 60,
};
export const priceOf = (type: string, cal: number, style: string, site: string) => Math.round((PRICE[type] || 40) * Math.pow(cal, 2.6) * (site === 'beach' ? 0.5 : 1) * (style === 'dark' ? 1.2 : 1));
export const money = (n: number) => `-$${Math.round(n).toLocaleString('en-US')}`;
/* ---------- end bill ---------- */
// Ultra shells climb slowly on a heavy comet, about 5 to 6 s, to build the wait.
export const ULTRA = new Set(['supernova', 'galaxy', 'cascade', 'kamuro']);

// Each launch adds its price; the figure counts up and kicks.
export function bill(n: number) {
  game.spent += n;
  save('spent', game.spent);
  if (billEl.hidden) { game.shown = game.spent; billEl.textContent = money(game.spent); return; }
  billEl.classList.toggle('ka', false);
  void billEl.offsetWidth;
  billEl.classList.toggle('ka', true);
  const from = game.shown, t0 = performance.now();
  cancelAnimationFrame(game.billAnim);
  const step = (now: number) => {
    const k = Math.min(1, (now - t0) / 420);
    game.shown = from + (game.spent - from) * (1 - Math.pow(1 - k, 3));
    billEl.textContent = money(game.shown);
    if (k < 1) game.billAnim = requestAnimationFrame(step);
  };
  game.billAnim = requestAnimationFrame(step);
}
export function fire(pos: Vec, t0: number, type: string, cal: number, style = pick(COMETS), site = 'barge') {
  bill(priceOf(type, cal, style, site));
  const ultra = site === 'barge' && (ULTRA.has(type) || cal >= 1.95);
  if (ultra && style === 'dark') style = 'gold';
  // Strong drag: the comet leaves fast and slows near the apex, about 3 s up.
  // Ultra shells take light drag: a slower, longer climb.
  const s = shellScale(), k = ultra ? 0.4 : 1.2;
  if (style === 'dark') cal *= 1.3;
  // The shell leaves the nearest barge or the beach; a mortar leans at most about 27 degrees.
  const base = site === 'beach' ? beachBase(pos.x, new THREE.Vector3()) : bargeBase(pos.x, new THREE.Vector3());
  pos.x = base.x + THREE.MathUtils.clamp(pos.x - base.x, -0.5 * pos.y, 0.5 * pos.y);
  const { v0, T } = climb(pos.y - base.y, k), e = (1 - Math.exp(-k * T)) / k;
  const up = new THREE.Vector3((pos.x - base.x) / e, v0, (pos.z - base.z) / e);
  // The mortar's muzzle flash lights the barge and the water.
  addLight(v.copy(base).setY(base.y + 5), ORANGE, t0, (site === 'beach' ? 0.1 : 0.2) * lightK(cal));
  for (let i = 0; i < 3; i++) writePuff(q.copy(base).add(v.set((rnd() - 0.5) * 8, 2 + rnd() * 4, (rnd() - 0.5) * 6)), t0 + rnd() * 0.1, v.set((rnd() - 0.5) * 3, 5 + rnd() * 4, (rnd() - 0.5) * 3), 6 + rnd() * 4, 1.6, 7 + rnd() * 3, 0.35);
  const col = pick(COLOURS);
  // The tail is a stream of embers shed along the climb, not one rigid streak.
  // Each ember cools white, then to its colour, then to red, and fades.
  const pv = new THREE.Vector3();
  const embers = (n: number, ramp: number, kind: number, gain: number, life: number, size: number) => {
    for (let i = 0; i < n; i++) {
      // Most embers come early, where the comet runs fastest.
      const ts = T * Math.pow((i + rnd()) / n, 1.4);
      posAt(base, up, k, ts, p);
      velAt(up, k, ts, pv);
      q.copy(pv).multiplyScalar(0.06).add(v.set((rnd() - 0.5) * 4, -1 - rnd() * 3, (rnd() - 0.5) * 4));
      writeStar(p, t0 + ts, q, 2.0, ramp, life * (0.6 + rnd() * 0.8), 0.14, size * (0.6 + rnd() * 0.6), kind, gain);
    }
  };
  // The head: short, bright, and it dims as the comet slows at the top.
  const head = (ramp: number, kind: number, gain: number, size: number) => writeStar(base, t0, up, k, ramp, T, 0.07, size, kind, gain);
  if (style === 'gold') { head(GOLD, COMET, 1.3, 2.0); embers(130, GOLD, 0, 0.35, 0.9, 1.3); }
  if (style === 'glitter') { head(WHITE, COMET, 1.1, 1.8); embers(140, WHITE, GLITTER, 0.5, 1.0, 1.1); }
  if (style === 'colour') { head(col, COMET, 1.4, 2.2); embers(110, col, 0, 0.4, 0.6, 1.4); }
  if (style === 'dark') { head(ORANGE, COMET, 0.12, 1.0); embers(20, ORANGE, 0, 0.08, 0.4, 1.0); }
  if (style === 'spin') { const c = pick([WHITE, GOLD, AQUA]); head(c, FISH, 1.2, 2.0); embers(90, c, 0, 0.35, 0.6, 1.2); }
  if (style === 'crackle') {
    head(GOLD, COMET, 1.1, 1.8);
    embers(80, GOLD, 0, 0.3, 0.6, 1.2);
    embers(40, WHITE, 0, 1.2, 0.09, 2.0);
  }
  // The ultra comet: a big white-gold head, a thick ember trail, a sputter of glitter.
  if (ultra) {
    writeStar(base, t0, up, k, WHITE, T, 0.3, 3.0, COMET, 1.6);
    embers(170, GOLD, 0, 0.45, 1.1, 1.5);
    embers(70, GOLD, GLITTER, 0.6, 0.7, 1.4);
  }
  smokeTrail(base, up, k, t0, T);
  soundShell(pos, t0 - game.simT, T, type, style, cal);
  const [ramp, gain] = SHELLS[type](pos, t0 + T, cal, s);
  // A dark comet ends in a huge flash.
  addLight(pos, ramp, t0 + T, gain * lightK(cal) * (style === 'dark' ? 1.7 : 1), type === 'strobe' || type === 'crackle');
  smokeBurst(pos, t0 + T, cal, s);
}
