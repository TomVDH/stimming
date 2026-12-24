// The two rails of a track, straight or in a bend.
import { GAUGE } from '../dims.ts';
import { poseOn } from '../../../shared/trafficsim.js';
import type { Chain } from '../../../shared/trafficsim.js';
import { box, plate } from './grey.ts';

/** A rail stands this high over its bed. */
export const RAIL = 0.18;
/** Two rails; top is their upper face. */
export function rails(z: number, top: number, x0: number, x1: number, h = RAIL) {
  for (const s of [-1, 1]) box('steel', x0, x1, top - h, top, z + s * GAUGE / 2 - 0.035, z + s * GAUGE / 2 + 0.035);
}
/** A track in the road: a paler bed that shows the tram's way, and two dark grooved rails in it. */
export function streetRails(way: Chain) {
  const W = 0.05, BED = 1.2, p = { x: 0, z: 0, dx: 1, dz: 0 };
  for (const g of way.segs) {
    // A bend has a step every half metre.
    const n = g.r ? Math.ceil(g.long / 0.5) : 1;
    const edge = (o: number) => Array.from({ length: n + 1 }, (_, i): [number, number] => {
      poseOn(way, g.s + Math.min(g.long * i / n, g.long - 1e-6), p);
      return [p.x - o * p.dz, p.z + o * p.dx];
    });
    const strip = (tone: 'bed' | 'glass', a: number, b: number, top: number) => plate(tone, [...edge(a), ...edge(b).reverse()], -0.01, top);
    strip('bed', -BED, BED, 0.008);
    for (const s of [-1, 1]) strip('glass', s * GAUGE / 2 - W, s * GAUGE / 2 + W, 0.024);
  }
}
