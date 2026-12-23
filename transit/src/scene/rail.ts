// The grey trams, trains, monorail and subway trains at true size.
import { Matrix4 } from 'three';
import { BEAM, FLOOR, STATION } from '../dims.ts';
import { makeRail, STOCK } from '../rail.ts';
import type { Stock } from '../rail.ts';
import { fleet } from './grey.ts';
import { body } from './traffic.ts';

export const rail = makeRail();
/** One car of each kind, with its track's rail top at y 0. */
const CAR: Record<Stock, (half: number) => void> = {
  tram: h => body('tram', h, 0.25, 3.6, 2.65),
  train: h => body('train', h, 0.3, 4.25, 2.82),
  mono: h => {
    body('mono', h, 0.1, 3.7, 2.95);
    // The skirts reach down past the beam top.
    for (const o of [-1, 1]) body('mono', h, -1.4, 0.1, 0.8, o);
  },
  sub: h => body('sub', h, 0.25, 3.6, 2.7),
};
// The rail top of each kind; a subway track has its own height.
const TOP: Record<Stock, number> = { tram: 0, train: FLOOR.station - STATION.rise, mono: BEAM.top, sub: 0 };

const SETS = (Object.keys(STOCK) as Stock[]).map(kind => {
  const own = rail.all.filter(a => a.track.kind === kind), { cars, long } = STOCK[kind];
  return { own, kind, mesh: fleet(own.length * cars, () => CAR[kind](long / 2)) };
});
const m = new Matrix4();
/** Puts each car where the timetable has it. */
export function placeRail() {
  for (const { own, kind, mesh } of SETS) {
    const { cars, long, gap } = STOCK[kind];
    own.forEach(({ track: t, dir, u }, k) => {
      for (let i = 0; i < cars; i++) {
        const s = dir * (u - long / 2 - i * (long + gap));
        m.set(t.dx, 0, -t.dz, t.x + s * t.dx, 0, 1, 0, TOP[kind] + t.y, t.dz, 0, t.dx, t.z + s * t.dz, 0, 0, 0, 1);
        mesh.setMatrixAt(k * cars + i, m);
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
}
placeRail();
