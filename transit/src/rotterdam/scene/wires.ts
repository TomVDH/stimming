// The overhead wires: a contact wire under a carrier that sags, on slim beams from column to column.
import { zOf } from '../dims.ts';
import { BEAM, ENDS, HOLDS, LIVE, pieces, WIRE } from '../wires.ts';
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
function arm(x: number, z: number, side: number) {
  const w = z + side * 1.1, y = WIRE.y + 0.42;
  PARTS.box('steel', x - 0.04, x + 0.04, y, BEAM[0], w - 0.04, w + 0.04);
  bar('steel', [x, w], [x, z], y + 0.04, WIRE.y + 0.07, 0.04, 0.04);
  PARTS.box('steel', x - 0.03, x + 0.03, WIRE.y + WIRE.rise - 0.02, BEAM[0], z - 0.03, z + 0.03);
}
/** Builds the beams, the arms and the wires. */
export function wires() {
  const { posts, wall } = ENDS;
  for (const x of HOLDS) {
    // Past the dead end of track 16 no track lies at the back, so the beam ends at the last column.
    const line = x < 97 ? [wall, ...posts] : posts;
    line.slice(1).forEach((z, i) => PARTS.box('steel', x - 0.09, x + 0.09, ...BEAM, line[i], z));
    for (const { line: l, from, to } of LIVE) if (x > from && x < to) { const z = zOf(l, x), near = posts.reduce((p, q) => Math.abs(q - z) < Math.abs(p - z) ? q : p); arm(x, z, Math.sign(near - z)); }
  }
  PARTS.into('wire', () => LIVE.forEach((_, t) => hang(t)));
}
