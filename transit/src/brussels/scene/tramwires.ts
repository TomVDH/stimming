// The wires over the trams: grey poles with arms in the open, short holders under the ceilings, and one wire over each track.
import { STREET } from '../dims.ts';
import { HANGERS, HOLDERS, POLE, STRANDS, TRAM_WIRE } from '../tramwires.ts';
import { bar, PARTS } from './grey.ts';
import { LAMPS } from './lamps.ts';

/** The thickness of a wire. It is thicker than a real one, so that it shows. */
const FINE = 0.03, { tube } = LAMPS;
/** Builds the poles, the arms, the holders and the wires. */
export function tramWires() {
  for (const { poles, wires } of HOLDERS) {
    for (const [x, z] of poles) tube('steel', [x, STREET.walk, z], [x, POLE, z], 0.13, 0.09);
    // One pole has an arm over all tracks, with a stay to its end. Two poles have a wire between them.
    const [[x, z]] = poles, far = wires.reduce((a, b) => Math.hypot(b[0] - x, b[1] - z) > Math.hypot(a[0] - x, a[1] - z) ? b : a), y = TRAM_WIRE + 0.55;
    if (poles.length > 1) bar('black', poles[0], poles[1], y, y, FINE, FINE);
    else {
      tube('steel', [x, y, z], [far[0], y, far[1]], 0.04, 0.03);
      tube('steel', [x, POLE - 0.3, z], [x + (far[0] - x) * 0.8, y, z + (far[1] - z) * 0.8], 0.016, 0.016);
    }
    for (const [u, w] of wires) PARTS.box('black', u - 0.02, u + 0.02, TRAM_WIRE, y, w - 0.02, w + 0.02);
  }
  PARTS.into('wire', () => {
    for (const { a, b, y } of STRANDS) bar('black', a, b, y + FINE, y + FINE, FINE, FINE);
    for (const { at: [x, z], y, top } of HANGERS) if (top > y + 0.08) PARTS.box('black', x - 0.03, x + 0.03, y + FINE, top, z - 0.03, z + 0.03);
  });
}
