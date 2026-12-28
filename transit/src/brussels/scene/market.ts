// The Sunday market: its stalls as one set of parts that the switch in the Settings shows or hides, and its people.
// It stands apart from the block, so the bounced light and the field do not know it. Its shadows come from the shadow map.
import { BoxGeometry, CylinderGeometry, Group, IcosahedronGeometry } from 'three';
import type { BufferGeometry, Color, Scene } from 'three';
import { makeParts } from '../../../../shared/diorama/parts.js';
import type { Tone } from '../../../../shared/diorama/parts.js';
import type { Put } from '../../../../shared/diorama/people.js';
import { faces } from '../../shapes.ts';
import { BLOCK, MORE, STREET } from '../dims.ts';
import { FRONTS, makeBuyers, SELLERS, STALLS } from '../market.ts';
import type { Stall } from '../market.ts';
import { part, rgb } from './front.ts';
import { COVER, CUT, PARTS, SKIN, TONE } from './grey.ts';
import { scene } from './world.ts';

const all = new Group();
/** The market's own parts, with the surfaces of the block. */
const M = makeParts({ scene: all as unknown as Scene, front: BLOCK.front + MORE, tones: TONE, paint: k => CUT.paint(k, SKIN.dress), depth: CUT.depth });
const FOOT = STREET.walk, EAVES = 2.25;
const WHITE = rgb(1.25, 1.27, 1.32), GREEN = rgb(0.22, 0.42, 0.36), BLUE = rgb(0.25, 0.5, 0.85), SAND = rgb(1.2, 1.1, 0.72), RED = rgb(0.85, 0.2, 0.16), GREY = rgb(0.62, 0.66, 0.74);
const TENTS = [GREEN, WHITE, GREEN, BLUE, WHITE, GREY, RED], STRIPES: [Color, Color][] = [[GREEN, WHITE], [BLUE, SAND], [RED, WHITE], [BLUE, WHITE]];
const FRUIT = [rgb(1.25, 0.42, 0.06), rgb(0.95, 0.12, 0.07), rgb(0.42, 0.62, 0.12), rgb(1.3, 0.95, 0.15), rgb(0.3, 0.1, 0.24), rgb(0.7, 0.85, 0.35)], CLOTHES = [rgb(0.2, 0.25, 0.4), rgb(0.75, 0.2, 0.25), rgb(0.95, 0.92, 0.85), rgb(0.16, 0.16, 0.18), rgb(0.35, 0.5, 0.5), rgb(0.8, 0.6, 0.3), rgb(0.6, 0.35, 0.5)], BLOOMS = [rgb(1.1, 0.25, 0.45), rgb(1.2, 0.95, 0.2), rgb(1.15, 1.1, 1.1), rgb(0.6, 0.3, 0.8), rgb(1, 0.2, 0.15)];
const CRATE = rgb(0.14, 0.32, 0.7), BOX = rgb(0.62, 0.48, 0.34), WOOD = rgb(0.75, 0.62, 0.42);

/** A small round thing: few faces, shaded as a ball. */
const ball = (r: number) => { const g = new IcosahedronGeometry(r, 0), n = g.attributes.normal, p = g.attributes.position; for (let i = 0; i < n.count; i++) n.setXYZ(i, p.getX(i) / r, p.getY(i) / r, p.getZ(i) / r); return g; };
/** Tools for one stall. x runs along its counter, z out to the buyers, and y up from the pavement. */
function kit({ x, z, turn, side }: Stall) {
  const put = (g: BufferGeometry, tone: Tone, tint?: Color) => M.add(g.rotateY(-turn + (side < 0 ? Math.PI : 0)).translate(x, FOOT, z), tone, undefined, tint);
  const box = (tone: Tone, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tint?: Color) => put(new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), tone, tint);
  const pole = (u: number, v: number, high: number) => put(new CylinderGeometry(0.025, 0.025, high, 6).translate(u, high / 2, v), 'zinc');
  /** Cloth: flat faces that show from both sides. */
  const cloth = (quads: number[][][], tint: Color) => put(faces([...quads, ...quads.map(q => [...q].reverse().map(([a, b, c]) => [a, b - 0.02, c]))]), 'cream', tint);
  return { put, box, pole, cloth };
}
type Kit = ReturnType<typeof kit>;
/** A long white tent: a ridge along the stall, and cloth that hangs down a little on all sides. */
function longTent({ pole, cloth }: Kit, { long, deep }: Stall) {
  const a = long / 2, b = deep / 2 + 0.15, y = EAVES, top = 3.15, low = y - 0.28;
  for (const u of [-a + 0.05, 0, a - 0.05]) for (const v of [-deep / 2, deep / 2]) pole(u, v, y);
  cloth([[[-a, y, b], [a, y, b], [a, top, 0], [-a, top, 0]], [[a, y, -b], [-a, y, -b], [-a, top, 0], [a, top, 0]], [[a, y, b], [a, y, -b], [a, top, 0]], [[-a, y, -b], [-a, y, b], [-a, top, 0]],
    [[-a, low, b], [a, low, b], [a, y, b], [-a, y, b]], [[a, low, -b], [-a, low, -b], [-a, y, -b], [a, y, -b]]], WHITE);
}
/** Pointed tents of 3 m side by side. */
function tents({ pole, cloth }: Kit, { long, deep, own }: Stall) {
  const n = Math.round(long / 3), w = long / n, b = deep / 2 + 0.1, y = EAVES, low = y - 0.24, tint = TENTS[Math.floor(own * TENTS.length)];
  for (let i = 0; i < n; i++) {
    const p = -long / 2 + i * w + 0.04, q = p + w - 0.08, m = (p + q) / 2;
    for (const u of [p, q]) for (const v of [-deep / 2, deep / 2]) pole(u, v, y);
    const rim = [[p, b], [q, b], [q, -b], [p, -b]];
    cloth(rim.flatMap(([u, v], k) => { const [s, t] = rim[(k + 1) % 4]; return [[[u, y, v], [s, y, t], [m, 3.2, 0]], [[u, low, v], [s, low, t], [s, y, t], [u, y, v]]]; }), tint);
  }
}
/** A tilted cloth with stripes, high at the back and low over the buyers. */
function tilted({ pole, cloth }: Kit, { long, deep, own }: Stall) {
  const [one, two] = STRIPES[Math.floor(own * STRIPES.length)], n = Math.round(long / 0.37), w = long / n, b = deep / 2, back = 2.9, y = 2.15, out = b + 0.45;
  for (const u of [-long / 2 + 0.05, long / 2 - 0.05]) { pole(u, -b, back); pole(u, b, y + 0.13); }
  for (const [tint, from] of [[one, 0], [two, 1]] as const) cloth(Array.from({ length: Math.ceil((n - from) / 2) }, (_, i) => -long / 2 + (2 * i + from) * w).flatMap(u => [[[u, y, out], [u + w, y, out], [u + w, back, -b], [u, back, -b]], [[u, y - 0.22, out], [u + w, y - 0.22, out], [u + w, y, out], [u, y, out]]]), tint);
}
/** What a stall sells, on its counter and behind it. */
function goods({ put, box }: Kit, { long, deep, goods: sells, own }: Stall, i: number) {
  const a = long / 2 - 0.15, front = deep / 2 - 0.1, own2 = (k: number, j = 0) => part(i * 7.1 + k, j + own * 9), pick = (list: Color[], k: number, j = 0) => list[Math.floor(own2(k, j) * list.length)];
  // Crates and cartons stand behind the counter.
  for (let k = 0; k < long; k++) for (let y = 0; y < 1 + Math.floor(own2(k, 3) * 3); y++) { const u = -a + 0.25 + k * 0.95, blue = own2(k, 5) < 0.6; if (u + 0.6 < a) M.into('wire', () => box('cream', u, u + 0.58, y * 0.27, y * 0.27 + 0.25, -deep / 2 - 0.05, -deep / 2 + 0.33, blue ? CRATE : BOX)); }
  if (sells === 'clothes') {
    // Clothes hang on two rails.
    for (const v of [front - 0.1, front - 1.1]) {
      box('steel', -a, a, 1.68, 1.71, v - 0.015, v + 0.015);
      const n = Math.floor(2 * a / 0.13);
      for (let k = 0; k < n; k++) if (own2(k, v) > 0.12) { const u = -a + (k + 0.5) * 2 * a / n, h = 0.65 + 0.5 * own2(k, 2); box('cream', u - 0.035, u + 0.035, 1.66 - h, 1.66, v - 0.22, v + 0.22, pick(CLOTHES, k, v)); }
    }
    return;
  }
  const slope = sells === 'fruit' ? 0.24 : 0, steps = sells === 'flowers' ? 3 : 2;
  // The counter rises to the back in steps, with a cloth before it.
  for (let s = 0; s < steps; s++) { const v = front - 0.5 * s, y = (sells === 'flowers' ? 0.12 : 0.62) + s * (slope || 0.22); box('wood', -a, a, y - 0.05, y, v - 0.5, v, WOOD); }
  if (sells !== 'flowers') box('cream', -a, a, 0.05, 0.56, front - 0.04, front, sells === 'fruit' ? rgb(0.25, 0.45, 0.22) : GREY);
  M.into('wire', () => {
    const w = sells === 'things' ? 0.34 : 0.46, n = Math.floor(2 * a / w);
    for (let s = 0; s < steps; s++) for (let k = 0; k < n; k++) {
      const u = -a + (k + 0.5) * 2 * a / n, v = front - 0.25 - 0.5 * s, y = (sells === 'flowers' ? 0.12 : 0.62) + s * (slope || 0.22);
      if (sells === 'fruit') {
        // One kind fills a few crates side by side.
        const tint = pick(FRUIT, Math.floor(k / 2), s);
        box('cream', u - 0.21, u + 0.21, y, y + 0.11, v - 0.23, v + 0.23, own2(k, 8 + s) < 0.5 ? CRATE : BOX);
        for (let j = 0; j < 9; j++) put(ball(0.078).rotateY(j).translate(u - 0.13 + 0.13 * (j % 3), y + 0.13 + 0.03 * part(j, k), v - 0.15 + 0.15 * Math.floor(j / 3)), 'cream', tint);
      } else if (sells === 'flowers') {
        const tint = pick(BLOOMS, Math.floor(k / 2), s);
        put(new CylinderGeometry(0.13, 0.1, 0.18, 7).translate(u, y + 0.09, v), 'black');
        put(ball(0.19).rotateY(k).translate(u, y + 0.28, v), 'cream', rgb(0.24, 0.4, 0.14));
        for (let j = 0; j < 6; j++) put(ball(0.06).translate(u + 0.14 * Math.cos(j * 1.05 + k), y + 0.38 + 0.06 * part(j, k + s), v + 0.14 * Math.sin(j * 1.05 + k)), 'cream', tint);
      } else if (own2(k, 11 + s) > 0.15) box('cream', u - 0.07 - 0.07 * own2(k, 12), u + 0.13, y, y + 0.05 + 0.2 * own2(k, 13 + s), v - 0.17, v + 0.15, pick(CLOTHES, k, 14 + s));
    }
  });
}
/** Builds the stalls, hidden. Call it once, before the light. */
export function market() {
  STALLS.forEach((s, i) => { const k = kit(s); ({ long: longTent, tents, cloth: tilted })[s.roof](k, s); goods(k, s, i); });
  M.weld();
  all.visible = false;
  scene.add(all);
}

/** The most people of the market. A phone shows half of the buyers. */
const COUNT = Math.round(170 * (matchMedia('(pointer: coarse)').matches ? 0.5 : 1));
export const BUYERS = Math.min(COUNT, FRONTS.length) + SELLERS.length;
let buyers: ReturnType<typeof makeBuyers> | null = null, on = false, share = 1;
/** Shows or hides the market. The rain's picture from above follows, so call it only when the light stands. */
export function showMarket(show: boolean) {
  on = show;
  all.visible = show;
  if (show) buyers ??= makeBuyers(COUNT);
  COVER.draw(show ? [...PARTS.meshes, ...M.meshes] : PARTS.meshes);
}
/** How much of the market's people are there, 0 to 1. At night nobody is. */
export const busyMarket = (n: number) => { share = n; };
/** Moves the buyers on by dt seconds. */
export const runMarket = (dt: number) => { if (on) buyers?.step(dt); };
/** Gives the sellers and the buyers to the people's cards. */
export function marketPeople(put: Put) {
  if (!on || !buyers || share <= 0) return;
  for (const list of [SELLERS, buyers.all]) for (let i = 0; i < Math.round(list.length * share); i++) put(list[i]);
}
