// The lamps: an arm over the road and a bell over the pavement on each pole of the Drive, plain poles beside it, and low round lamps in the park.
import { CylinderGeometry, SphereGeometry } from 'three';
import { makeLamps } from '../../../../shared/diorama/lamps.js';
import type { Tone } from '../../../../shared/diorama/parts.js';
import { ground } from '../dims.ts';
import { BELLS, BESIDE, LOW, ROAD } from '../lamps.ts';
import type { Arm } from '../lamps.ts';
import { PARTS } from './grey.ts';
import { scene } from './world.ts';

/** The lamps, all with the warm light of the street. */
export const LAMPS = makeLamps({ scene, parts: PARTS });
const foot = ({ x, z }: Arm) => ground(x, z);
/** An arm on a pole. It rises a little, then reaches out to its head. */
function arm(l: Arm, tone: Tone) {
  const { x, z, dx, dz, reach, power } = l, y = foot(l) + l.high, k = Math.min(0.5, reach / 2);
  LAMPS.tube(tone, [x, y - 0.5, z], [x + dx * k, y + 0.02, z + dz * k], 0.05, 0.045);
  LAMPS.tube(tone, [x + dx * k, y + 0.02, z + dz * k], [x + dx * (reach - 0.3), y + 0.06, z + dz * (reach - 0.3)], 0.045, 0.035);
  LAMPS.head(x + dx * reach, y, z + dz * reach, dx, dz, tone, power);
}
/** A pole of its own, r metres thick at its foot. */
function pole(l: Arm, tone: Tone, r: number) {
  const { x, z, high } = l, y = foot(l);
  LAMPS.tube(tone, [x, y - 0.2, z], [x, y + high, z], r, r * 0.6);
  PARTS.add(new CylinderGeometry(r * 1.7, r * 1.8, 0.4, 10).translate(x, y + 0.2, z), tone);
}
/** A bell on a bent bracket: a dark hood over a bowl of pale glass. */
function bell(l: Arm) {
  const { x, z, dz, high, reach, power } = l, y = foot(l) + high, u = z + dz * reach, at = (g: CylinderGeometry | SphereGeometry, up: number, tone: Tone) => PARTS.add(g.translate(x, y + up, u), tone);
  LAMPS.tube('black', [x, y + 0.45, z], [x, y + 0.85, z + dz * reach * 0.45], 0.03, 0.025);
  LAMPS.tube('black', [x, y + 0.85, z + dz * reach * 0.45], [x, y + 0.8, u], 0.025, 0.02);
  LAMPS.tube('black', [x, y + 0.8, u], [x, y + 0.55, u], 0.03, 0.03);
  at(new CylinderGeometry(0.07, 0.16, 0.2, 14), 0.5, 'black');
  at(new CylinderGeometry(0.16, 0.31, 0.22, 14), 0.29, 'black');
  at(new SphereGeometry(0.25, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.75, 1), 0.18, 'glow');
  // The light hangs under the bowl, so that the glass throws no shadow.
  LAMPS.light(x, y, u, 0, power);
}
/** A round flat head on a low post. */
function round(l: Arm) {
  const { x, z, high, power } = l, y = foot(l) + high;
  pole(l, 'black', 0.07);
  PARTS.add(new CylinderGeometry(0.34, 0.38, 0.07, 20).translate(x, y + 0.035, z), 'black');
  PARTS.add(new CylinderGeometry(0.05, 0.34, 0.06, 20).translate(x, y + 0.1, z), 'black');
  LAMPS.light(x, y - 0.02, z, 0, power);
}
/** Adds the arms, the heads and the faces. scene/signals.ts builds the poles of the Drive and the masts. */
export function lamps() {
  for (const l of ROAD) arm(l, 'black');
  for (const l of BELLS) bell(l);
  for (const l of BESIDE) {
    // The lanes have old wooden poles.
    const lane = l.high < 8;
    if (l.own) pole(l, lane ? 'bark' : 'steel', lane ? 0.13 : 0.11);
    arm(l, 'steel');
  }
  for (const l of LOW) round(l);
  LAMPS.build();
}
