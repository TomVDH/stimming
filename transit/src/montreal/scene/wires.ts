// The overhead wires over the two tracks of the light trains.
import { ROOM } from '../dims.ts';
import { HANGERS, LIVE, PORTALS, posts, WIRE, zAt } from '../wires.ts';
import { BED, BLOCK } from '../dims.ts';
import { bar, PARTS } from './grey.ts';

// The thickness of a wire. It is thicker than a real one, so that it shows.
const FINE = 0.035;
/** Builds the portals with their wires on the viaduct, and the stiff rail in the room. */
export function wires() {
  const { x: xs, beam, tall } = PORTALS;
  for (const x of xs) {
    const [a, b] = posts(x);
    for (const z of [a, b]) PARTS.box('steel', x - 0.12, x + 0.12, BED, tall, z - 0.12, z + 0.12);
    PARTS.box('steel', x - 0.08, x + 0.08, ...beam, a, b);
  }
  PARTS.into('wire', () => {
    const ends = [BLOCK.x0, ...xs, ROOM.x];
    for (const l of LIVE) {
      ends.slice(1).forEach((v, i) => {
        const u = ends[i], N = 4;
        for (let k = 0; k < N; k++) { const p = u + (v - u) * k / N, q = u + (v - u) * (k + 1) / N; bar('black', [p, zAt(l, p)], [q, zAt(l, q)], WIRE.y + FINE, WIRE.y + FINE, FINE, FINE); }
      });
      // The stiff rail under the ceiling.
      const z = zAt(l, 60);
      bar('steel', [ROOM.x, zAt(l, ROOM.x)], [BLOCK.x1, z], WIRE.y + 0.1, WIRE.y + 0.1, 0.07, 0.1);
      for (const x of HANGERS) PARTS.box('steel', x - 0.05, x + 0.05, WIRE.y + 0.1, ROOM.ceiling, zAt(l, x) - 0.05, zAt(l, x) + 0.05);
    }
  });
}
