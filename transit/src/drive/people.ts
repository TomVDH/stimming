// Who walks on the pavements of the whole street. Each walks up and down one piece of kerb. Pure: no three.js here.
import type { Person } from '../../../shared/diorama/crowd.js';
import { clear, kerbs, STREET, street } from './dims.ts';
import { aside, past } from './green.ts';

const part = (i: number, k: number) => { const s = Math.sin(i * 12.99 + k * 78.23) * 43758.5; return s - Math.floor(s); };
// The pavement is round at each end of a piece.
const ROUND = 4;
// The stride's phase for a metre, as the kit's crowd has it.
const STRIDE = 4.2;
/** lane is the walker's own way along the pavement. */
interface Walker extends Person { from: number; to: number; lane: number }
/** Makes the walkers, about one for each so many metres of pavement. */
export function makeWalkers(each: number) {
  const pieces = (['west', 'east'] as const).flatMap(side => kerbs(side).filter(([a, b]) => b - a > 12).map(([a, b]) => ({ side, a: a + ROUND, b: b - ROUND, room: Math.min(STREET.pave, clear(side, a, b)) - STREET.half - 1.2 })));
  const all = pieces.flatMap(({ side, a, b, room }, p) => Array.from({ length: Math.round((b - a) / each) }, (_, n): Walker => {
    const i = p * 100 + n, dx = part(i, 1) > 0.5 ? 1 : -1, still = part(i, 2) > 0.86, out = STREET.half + 0.7 + part(i, 3) * room;
    const x = a + (b - a) * part(i, 4);
    return { x, y: street(x) + STREET.kerb, z: side === 'east' ? out : -out, dx: still ? 0 : dx, dz: still ? (side === 'east' ? -1 : 1) : 0, size: 0.92 + 0.12 * part(i, 5), build: i % 3, pose: still ? [0, 1, 2][i % 3] : 0,
      seed: part(i, 6), ph: part(i, 7) * 6, gait: still ? 0 : 1, pace: still ? 0 : 1.1 + 0.5 * part(i, 8), state: 'away', seen: 1, from: a, to: b, lane: side === 'east' ? out : -out } as Walker;
  }));
  const crowd = { all, t: 0 };
  /** Moves all on by dt seconds, and shows those within half metres of x. */
  function step(dt: number, x: number, half: number) {
    crowd.t += dt;
    for (const p of all) {
      p.x += p.dx * p.pace * dt;
      p.ph += p.pace * dt * STRIDE;
      if (p.x > p.to) { p.x = p.to; p.dx = -1; } else if (p.x < p.from) { p.x = p.from; p.dx = 1; }
      p.y = street(p.x) + STREET.kerb;
      const z = past(p.x, p.lane);
      p.z = z + aside(p.x, z);
      p.state = Math.abs(p.x - x) < half ? p.pace ? 'walk' : 'wait' : 'away';
    }
  }
  return { crowd, step };
}
