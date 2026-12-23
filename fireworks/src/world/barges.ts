// Mid and big shells and the showpieces leave the barges; small ones leave the beach.
import { ISLE, isleAt, landAt } from './land.ts';
import { rnd, SHORE_Z } from '../util.ts';
import { type Vec } from '../types.ts';
import { game } from '../state.ts';
import { shellDist } from '../shells/fire.ts';
import { BARGE_X, barges } from '../main.ts';
export const BARGE_ONLY = new Set(['supernova', 'galaxy', 'cascade', 'saturn', 'smiley', 'rainbow', 'butterfly', 'star', 'cube', 'jelly', 'swarm', 'heart']);
export const fromBeach = (type: string, cal: number) => cal < 1.35 && !BARGE_ONLY.has(type);

// The line sits 150 m in front of the burst plane, so the hulls read.
export const placeBarges = () => { barges.position.z = -shellDist() + 150; barges.updateMatrixWorld(); };
// The nearest barge's deck, with a little scatter between its racks.
export function bargeBase(x: number, out: Vec) {
  let best = BARGE_X[0];
  for (const bx of BARGE_X) if (Math.abs(bx - x) < Math.abs(best - x)) best = bx;
  return out.set(best + (rnd() - 0.5) * 12, 2, barges.position.z + (rnd() - 0.5) * 3);
}
// A spot on the beach near the waterline, for the small shells.
export const beachBase = (x: number, out: Vec) => out.copy(game.place === 'island' ? isleAt(Math.PI / 2 + (rnd() - 0.5) * 1.8, 0.9 + rnd() * 0.06, 0.5) : landAt(x + (rnd() - 0.5) * 60, 12 + rnd() * 30, 0.5));
// Beach shells burst over the shore, just behind the waterline.
export const beachDist = () => (game.place === 'island' ? -ISLE.z : -SHORE_Z - 40);
