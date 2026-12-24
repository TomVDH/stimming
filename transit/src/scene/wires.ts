// The overhead wires: a contact wire under a carrier that sags between its supports, for the trams and the trains.
import { BoxGeometry } from 'three';
import { FAR, FLOOR, ISLAND, LINE, RING, ROOF, SQUARE, SQUARE_WIRE, STATION, STRIP, TRAIN_WIRE, WIRE } from '../dims.ts';
import { add, box, into } from './grey.ts';

const FINE = 0.018, STEPS = 8;
/** One track's wires at z. at holds the supports along x. */
function catenary(z: number, y: number, rise: number, at: number[]) {
  box('steel', -FAR, FAR, y, y + 2 * FINE, z - FINE, z + FINE);
  const ends = [-FAR, ...at, FAR];
  for (let i = 0; i + 1 < ends.length; i++) {
    const a = ends[i], long = ends[i + 1] - a, sag = rise * 0.75 * Math.min(1, long / 20);
    const high = (t: number) => y + rise - 4 * sag * t * (1 - t);
    for (let k = 0; k < STEPS; k++) {
      const t = k / STEPS, u = (k + 1) / STEPS, dx = long / STEPS, dy = high(u) - high(t);
      add(new BoxGeometry(Math.hypot(dx, dy), 2 * FINE, 2 * FINE).rotateZ(Math.atan2(dy, dx)).translate(a + long * (t + u) / 2, (high(t) + high(u)) / 2, z), 'steel');
      // A dropper joins the two wires.
      if (k % 2) box('steel', a + long * t - FINE / 2, a + long * t + FINE / 2, y, high(t), z - FINE / 2, z + FINE / 2);
    }
  }
}

/** The wires over two tram tracks. They hang from cross wires at the poles. */
function pair(tracks: readonly number[], poles: number[]) {
  const { y, rise, span } = WIRE;
  for (const t of tracks) into('wire', () => {
    catenary(t, y, rise, poles);
    for (const x of poles) box('steel', x - 0.03, x + 0.03, y + rise, span, t - 0.03, t + 0.03);
  });
}
const mast = (x: number, z: number, foot: number) => box('steel', x - 0.09, x + 0.09, foot, WIRE.span + 0.25, z - 0.09, z + 0.09);

/** The first line's cross wires run from a row of poles to the viaduct. */
function street() {
  const { span, z, poles } = WIRE;
  for (const x of poles) {
    const island = x > ISLAND.x0 && x < ISLAND.x1;
    mast(x, z, island ? FLOOR.platform : FLOOR.road);
    if (!island) box('floor', x - 0.4, x + 0.4, FLOOR.road, FLOOR.pavement, z - 0.4, z + 0.4);
    into('wire', () => box('steel', x - FINE, x + FINE, span - FINE, span + FINE, z, STRIP.station[0]));
  }
  pair([LINE.tram1, LINE.tram2], poles);
}
/** On the square a pole stands on each side of the tracks. */
function square() {
  const { poles, rows, island } = SQUARE_WIRE, [x0, x1] = SQUARE.stand;
  for (const x of poles) {
    const [a, b] = x === RING.x ? [RING.z + island, RING.z - island] : rows;
    for (const z of [a, b]) mast(x, z, x > x0 && x < x1 ? FLOOR.platform : FLOOR.pavement);
    into('wire', () => box('steel', x - FINE, x + FINE, WIRE.span - FINE, WIRE.span + FINE, a, b));
  }
  pair(SQUARE.tracks, poles);
}

/** The train wires hang from gantries, and from the ribs of the station's roof. */
function train() {
  const { y, rise, beam, gantries, ribs } = TRAIN_WIRE, foot = FLOOR.station - STATION.rise, [near, far] = STRIP.station;
  for (const x of gantries) {
    for (const z of [near - 0.55, far + 0.55]) box('steel', x - 0.14, x + 0.14, foot - 0.18, beam + 0.3, z - 0.14, z + 0.14);
    box('steel', x - 0.1, x + 0.1, beam, beam + 0.3, near - 0.55, far + 0.55);
  }
  // The rib's lower face over a track.
  const rib = (z: number) => FLOOR.station + (STATION.roof.rise - 0.4) * Math.sqrt(1 - ((z - ROOF.mid) / (ROOF.half - 0.4)) ** 2);
  for (const z of STATION.tracks) {
    into('wire', () => {
      catenary(z, y, rise, [...gantries, ...ribs].sort((a, b) => a - b));
      for (const x of gantries) box('steel', x - 0.04, x + 0.04, y + rise, beam, z - 0.04, z + 0.04);
      for (const x of ribs) box('steel', x - 0.04, x + 0.04, y + rise, rib(z) + 0.1, z - 0.04, z + 0.04);
    });
  }
}
export function wires() {
  street();
  square();
  train();
}
