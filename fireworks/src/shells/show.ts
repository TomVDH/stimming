// Cues fire about 0.6 s before they are due, so the ring buffer holds one act, not the show.
// A cue marks the burst; the shell leaves early by its climb time.
import * as THREE from 'three';
import { beachDist, fromBeach } from '../world/barges.ts';
import { drawOrder } from '../ui/yourshow.ts';
import { type Cue } from '../types.ts';
import { game } from '../state.ts';
import { MIX, pick } from './patterns.ts';
import { burstPoint } from './fire.ts';
import { crown } from './finale.ts';
import { fire, ULTRA } from './bill.ts';
import { wake } from '../loop.ts';
import { commitStars } from '../fx/sparks.ts';
import { commitSmoke } from '../fx/smoke.ts';
export const climbLead = ([, , , type, cal, , site]: Cue) => (site === 'beach' ? 2.6 : ULTRA.has(type) || cal >= 1.95 ? 5.6 : 3.3);

/* ---------- showtime ---------- */
// The show as cues: [burst time, x, y, shell, calibre, comet, site], x and y as for a tap.
// About a minute: five acts with quiet breaths between, a hush, then a finale that rattles.
// Each run jitters a little, so no two shows match.
export function buildShow() {
  const S: Cue[] = [], j = () => (Math.random() - 0.5) * 0.04, R = Math.random;
  // Only the salutes ride dark comets; their white flash would wash out a pattern.
  const lit = () => pick(['gold', 'glitter', 'colour', 'spin', 'crackle']);
  const add = (t: number, x: number, y: number, type: string, cal: number, style = lit(), site = 'barge') => S.push([t, x + j(), y + j(), type, cal, style, site]);
  // 0 to 5 s, the opening: three salutes, then a cake sweeps the beach.
  [-0.5, 0, 0.5].forEach((x, i) => add(i * 0.3, x, 0.58, 'strobe', 1.3, 'dark'));
  for (let i = 0; i < 14; i++) add(1.2 + i * 0.14, -0.85 + (1.7 * i) / 13, 0.26 + 0.06 * (i % 2), i % 2 ? 'ring' : 'peony', 0.85, 'gold', 'beach');
  // 5 to 7.5 s, a breath: one gold willow hangs alone.
  add(5.2, 0, 0.72, 'willow', 1.7, 'gold');
  // 8 to 17 s, the classics: mirrored pairs that climb, then three showpieces.
  ['peony', 'chrysanthemum', 'ring', 'pistil', 'saturn', 'crossette'].forEach((type, k) => {
    for (const sd of [-1, 1]) add(8 + k * 1.1 + (sd > 0 ? 0.14 : 0), sd * (0.22 + 0.08 * k), 0.42 + 0.05 * k, type, 1.4);
  });
  add(15.0, 0, 0.74, 'galaxy', 1.7); add(15.9, -0.45, 0.55, 'cascade', 1.5); add(16.1, 0.45, 0.55, 'palm', 1.5);
  // 19 to 21 s, a breath: two low kamuro crowns drift down.
  add(19.0, -0.3, 0.42, 'kamuro', 1.3, 'gold'); add(19.6, 0.3, 0.4, 'kamuro', 1.3, 'gold');
  // 22 to 32 s, the colour act: classics, with one shape shell as a rare surprise.
  // Each slot is a classic; one show in three gives one slot a shape.
  const shapeAt = R() < 0.34 ? Math.floor(R() * 4) : -1;
  const shape = pick(['smiley', 'butterfly', 'star', 'rainbow', 'jelly', 'cube', 'heart']);
  const slot = (k: number, classic: string) => (k === shapeAt ? shape : classic);
  add(22.0, 0, 0.6, slot(0, 'peony'), 1.6);
  add(23.6, -0.5, 0.58, 'chrysanthemum', 1.5); add(23.8, 0.5, 0.58, 'chrysanthemum', 1.5);
  add(25.4, 0, 0.8, slot(1, 'willow'), 1.8, 'gold');
  add(27.0, -0.4, 0.6, slot(2, 'saturn'), 1.5); add(27.2, 0.4, 0.55, 'ring', 1.5);
  add(28.7, 0, 0.48, slot(3, 'pistil'), 1.5);
  add(30.0, -0.6, 0.42, 'palm', 1.3); add(30.2, 0.6, 0.42, 'palm', 1.3); add(30.6, 0, 0.32, 'fish', 1.0, 'spin', 'beach');
  // 32 to 35 s, a breath: a lone white strobe, then nothing.
  add(32.8, 0.1, 0.65, 'strobe', 1.2, 'glitter');
  // 35 to 45 s, the build: comets left and right, faster and higher, a crown, a wall.
  for (let i = 0; i < 26; i++) {
    const t = 35 + 7.2 * Math.pow(i / 25, 0.8);
    add(t, (i % 2 ? -1 : 1) * (0.12 + 0.03 * i), 0.32 + 0.016 * i, ['strobe', 'crackle', 'peony', 'chrysanthemum'][i % 4], 1.05 + 0.02 * i, i % 4 === 1 ? 'crackle' : 'gold', i % 2 ? 'beach' : 'barge');
  }
  add(40.5, 0, 0.8, 'kamuro', 1.9, 'gold'); add(41.2, -0.55, 0.55, 'crossette', 1.5); add(41.3, 0.55, 0.55, 'crossette', 1.5);
  for (let i = 0; i < 11; i++) add(43.0 + i * 0.06, -0.85 + (1.7 * i) / 10, 0.5 + 0.05 * (i % 2), i % 2 ? 'crackle' : 'strobe', 1.35, i % 2 ? 'crackle' : 'glitter');
  // 44.5 to 46 s: the hush. Nothing launches; the smoke hangs.
  // 46 to 58 s, the finale.
  for (let i = 0; i < 13; i++) add(46.0 + i * 0.055, -0.88 + (1.76 * i) / 12, 0.5 + 0.16 * Math.abs(Math.sin(i * 1.3)), 'chrysanthemum', 1.55);
  for (let i = 0; i < 44; i++) add(46.6 + i * 0.085, (R() - 0.5) * 1.7, 0.22 + R() * 0.14, i % 3 ? 'crackle' : 'strobe', 0.8, i % 3 ? 'crackle' : 'glitter', 'beach');
  for (let i = 0; i < 34; i++) add(47.2 + i * 0.15, (R() - 0.5) * 1.6, 0.4 + 0.012 * i + R() * 0.12, pick(['peony', 'crackle', 'strobe', 'chrysanthemum', 'pistil', 'ring']), 1.3 + 0.012 * i);
  [-0.6, -0.2, 0.2, 0.6].forEach((x, i) => add(51.0 + i * 0.08, x, 0.84, i % 2 ? 'kamuro' : 'willow', 2.0, 'gold'));
  add(52.6, -0.5, 0.7, 'galaxy', 1.8); add(52.7, 0.5, 0.7, 'galaxy', 1.8); add(52.9, 0, 0.76, 'supernova', 2.2);
  // The rattle: a chain of salutes, faster and faster, then everything at once.
  // One salute in three flashes white; a whole chain of them blows the frame out.
  for (let i = 0; i < 16; i++) add(55.4 + 2.6 * Math.pow(i / 15, 0.7), (R() - 0.5) * 1.5, 0.5 + R() * 0.25, i % 3 ? 'crackle' : 'strobe', 1.4, i % 3 ? 'crackle' : 'dark');
  for (let i = 0; i < 9; i++) add(58.2 + i * 0.03, -0.8 + (1.6 * i) / 8, 0.62 + 0.1 * (i % 2), i === 4 ? 'supernova' : 'strobe', i === 4 ? 2.3 : 1.5, i === 4 ? 'gold' : 'dark');
  return S.sort((p, q) => p[0] - q[0]);
}
// Your show: one cue per shell in the order, 1.2 s apart, spread left to right.
export function buildOrderShow(): Cue[] {
  return game.order.map((id, i): Cue => {
    const type = id === 'mix' ? pick(MIX) : id, cal = 1.2;
    const x = game.order.length > 1 ? -0.7 + (1.4 * i) / (game.order.length - 1) : 0;
    return [0.6 + 1.2 * i, x + (Math.random() - 0.5) * 0.16, 0.45 + Math.random() * 0.25, type, cal, undefined as unknown as string, fromBeach(type, cal) ? 'beach' : 'barge'];
  });
}
export function showtime() {
  if (game.show) return;
  // Launch times sorted; the show's clock starts after the longest climb.
  const mine = game.order.length > 0;
  const cues = (mine ? buildOrderShow() : buildShow()).map((c): Cue => [c[0] - climbLead(c), ...c.slice(1)] as Cue).sort((p, q) => p[0] - q[0]);
  game.show = { t0: game.simT + 5.6, cues, i: 0 };
  // The crown launches 1.6 s after the last burst, with its own climb.
  if (mine) game.show.crown = 0.6 + 1.2 * (game.order.length - 1) + 1.6 - 5.6;
  drawOrder();
  wake();
}
export function showTick() {
  if (!game.show) return;
  let n = 0;
  while (game.show.i < game.show.cues.length && game.show.t0 + game.show.cues[game.show.i][0] <= game.simT + 0.6) {
    const [t, x, y, type, cal, style, site] = game.show.cues[game.show.i++];
    const ndc = new THREE.Vector2(x, game.horizonNdc + y * (0.92 - game.horizonNdc));
    const pos = site === 'beach' ? burstPoint(ndc, cal, undefined, beachDist()) : burstPoint(ndc, cal);
    fire(pos, Math.max(game.simT, game.show.t0 + t), type, cal, style, site);
    n++;
  }
  if (n) { commitStars(); commitSmoke(); }
  if (game.show.crown != null && game.show.t0 + game.show.crown <= game.simT + 0.6) {
    crown(0.8, Math.max(game.simT, game.show.t0 + game.show.crown));
    commitStars(); commitSmoke();
    game.show.end = game.show.crown; game.show.crown = undefined;
  }
  if (game.show.i >= game.show.cues.length && game.show.crown == null && game.simT > game.show.t0 + (game.show.end ?? game.show.cues[game.show.cues.length - 1][0]) + 1) { game.show = null; drawOrder(); }
}
