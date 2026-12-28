// The strip in grey: the soil, the Drive with its pavements, the cross streets, the lanes and the houses.
import { boxesIn } from '../../../../shared/diorama/field.js';
import { BASE, BLOCK, kerbs, MORE, ROAD, STREET } from '../dims.ts';
import { CROSS, HOUSES, LANES } from '../map.ts';
import { band, body, PARTS } from './grey.ts';

const { x0, x1, back, front } = BLOCK, { half, pave, kerb } = STREET;
/** Builds the ground and all roads. */
export function streets() {
  PARTS.box('soil', x0, x1, BASE, -0.6, back, front);
  PARTS.box('slab', x0, x1, -0.6, 0, back, front);
  PARTS.box('road', x0 - MORE, x1 + MORE, -0.3, ROAD, -half, half);
  for (const { west, east, wide } of CROSS) {
    if (west !== null) PARTS.box('road', Math.max(x0, west - wide / 2), Math.min(x1, west + wide / 2), -0.3, ROAD - 0.01, back, -half);
    if (east !== null) PARTS.box('road', Math.max(x0, east - wide / 2), Math.min(x1, east + wide / 2), -0.3, ROAD - 0.01, half, front);
  }
  for (const line of LANES) band('road', line.map(([x, z]) => [Math.min(x1, Math.max(x0, x)), z]), -2.6, 2.6, -0.2, ROAD - 0.03, false);
  for (const side of ['west', 'east'] as const) for (const [a, b] of kerbs(side)) { const s = side === 'east' ? 1 : -1; PARTS.box('floor', a, b, -0.3, kerb, s * half, s * pave); }
}
/** Builds the houses. Each row sinks when it stands between the camera and the street. Its foot lies over the ground, so the cut shows one flat face. */
export function houses() {
  for (const { line, high } of HOUSES) {
    const mid = line.reduce((sum, p) => sum + p[1], 0) / line.length;
    PARTS.into(mid > 0 ? 'front' : 'back', () => body(mid > 0 ? 'pale' : 'wall', line, 0.24, high, boxesIn(line, -0.3, high).blocks.map(({ lo, hi, turn }) => ({ lo, hi, turn }))));
  }
}
