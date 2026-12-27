// The overhead wires over the twelve tracks: a contact wire under a carrier that sags, on beams under the roof and on lattice beams outside it.
import { RAILS } from '../dims.ts';
import { BEAM, footAt, HOLDS, mastsAt, pieces, trackZ, WIRE } from '../wires.ts';
import { bar, PARTS } from './grey.ts';

/** The thickness of a wire. It is thicker than a real one, so that it shows. */
const FINE = 0.035;
/** Hangs the wires of one track. */
function hang(track: number) {
  for (const { a, b, ya, yb, drop } of pieces(track)) {
    bar('black', a, b, WIRE.y + FINE, WIRE.y + FINE, FINE, FINE);
    bar('black', a, b, WIRE.y + ya, WIRE.y + yb, FINE, FINE);
    if (drop) PARTS.box('black', a[0] - 0.01, a[0] + 0.01, WIRE.y, WIRE.y + ya, a[1] - 0.01, a[1] + 0.01);
  }
}
/** The arm that holds a wire under a beam: a tube down beside the track, and a slim arm to the wire. */
function arm(x: number, z: number, low: number, side: number) {
  const w = z + side * 1.1, y = WIRE.y + 0.42;
  PARTS.box('steel', x - 0.04, x + 0.04, y, low, w - 0.04, w + 0.04);
  bar('steel', [x, w], [x, z], y + 0.04, WIRE.y + 0.07, 0.04, 0.04);
  PARTS.box('steel', x - 0.03, x + 0.03, WIRE.y + WIRE.rise - 0.02, low, z - 0.03, z + 0.03);
}
/** Builds the masts, the beams, the arms and the wires. */
export function wires() {
  for (const { x, roof } of HOLDS) {
    const mids = mastsAt(x), [low, high] = roof ? BEAM.roof : BEAM.open;
    mids.forEach((z, i) => {
      if (!roof) {
        PARTS.box('steel', x - 0.16, x + 0.16, footAt(i, x), high + 0.15, z - 0.16, z + 0.16);
        PARTS.box('pale', x - 0.32, x + 0.32, footAt(i, x) - 0.1, footAt(i, x) + 0.12, z - 0.32, z + 0.32);
      }
      if (!i) return;
      const a = mids[i - 1], n = Math.max(2, Math.round((z - a) / 1.5));
      if (roof) return PARTS.box('white', x - 0.1, x + 0.1, low, high, a + 1.2, z - 1.2);
      // Two chords, and bars between them that go up and down.
      for (const y of [low, high - 0.1]) for (const u of [-0.16, 0.16]) PARTS.box('steel', x + u - 0.04, x + u + 0.04, y, y + 0.1, a, z);
      for (const u of [-0.16, 0.16]) for (let k = 0; k < n; k++) bar('steel', [x + u, a + (z - a) * k / n], [x + u, a + (z - a) * (k + 1) / n], k % 2 ? high - 0.03 : low + 0.07, k % 2 ? low + 0.07 : high - 0.03, 0.05, 0.05);
    });
    RAILS.forEach((_, t) => {
      const z = trackZ(t, x), near = mids.reduce((p, q) => Math.abs(q - z) < Math.abs(p - z) ? q : p);
      arm(x, z, low + 0.02, Math.sign(near - z));
    });
  }
  PARTS.into('wire', () => RAILS.forEach((_, t) => hang(t)));
}
