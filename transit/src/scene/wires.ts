// The overhead wires: a contact wire under a carrier that sags between its supports, for the trams and the trains.
import { BoxGeometry } from 'three';
import { AVENUE, FAR, FLOOR, ISLAND, LINE, ROOF, SQUARE, SQUARE_WIRE, STATION, STRIP, TRAIN_WIRE, TURN, UNDER, WIRE } from '../dims.ts';
import { pose, TRACK } from '../lanes.ts';
import type { TrackId } from '../lanes.ts';
import { ROUTES, zOn } from '../switches.ts';
import { add, box, into } from './grey.ts';

const FINE = 0.018, STEPS = 8;
type Spot = [number, number, number];
/** A thin wire between two points. */
function strand([x, y, z]: Spot, [x1, y1, z1]: Spot, thick = FINE) {
  const dx = x1 - x, dy = y1 - y, dz = z1 - z, flat = Math.hypot(dx, dz);
  add(new BoxGeometry(Math.hypot(flat, dy), 2 * thick, 2 * thick).rotateZ(Math.atan2(dy, flat)).rotateY(-Math.atan2(dz, dx)).translate((x + x1) / 2, (y + y1) / 2, (z + z1) / 2), 'steel');
}
/** One span between two supports: the contact wire, the carrier over it, and the droppers that join them. */
function span(at: (s: number) => [number, number], a: number, b: number, y: number, rise: number) {
  const long = b - a, sag = rise * 0.75 * Math.min(1, long / 20), high = (t: number) => y + rise - 4 * sag * t * (1 - t);
  for (let k = 0; k < STEPS; k++) {
    const t = k / STEPS, u = (k + 1) / STEPS, [x, z] = at(a + long * t), [x1, z1] = at(a + long * u);
    strand([x, y + FINE, z], [x1, y + FINE, z1]);
    strand([x, high(t), z], [x1, high(u), z1]);
    if (k % 2) box('steel', x - FINE / 2, x + FINE / 2, y, high(t), z - FINE / 2, z + FINE / 2);
  }
}
/** One straight track's wires at z. at holds the supports along x. */
function catenary(z: number, y: number, rise: number, at: number[]) {
  const ends = [-FAR, ...at, FAR];
  for (let i = 0; i + 1 < ends.length; i++) span(x => [x, z], ends[i], ends[i + 1], y, rise);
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
/** The wires over a track that turns off at the ring. Under the station there is no room for a carrier. */
function turns(id: TrackId, dir: 1 | -1) {
  const { y, rise } = WIRE, w = TRACK[id], [near, far] = STRIP.station, bend = w.segs.find(g => g.r)!;
  const at = (s: number): [number, number] => { const p = pose(id, s); return [p.x, p.z]; };
  // The lengths of the supports, as the front reaches them. dir is 1 for a tram that comes from the front.
  const depth = (z: number) => dir > 0 ? w.turn + SQUARE.tracks[0] + TURN.in - z : bend.s + bend.long + z - (SQUARE.tracks[1] + TURN.out);
  const angle = (a: number) => dir > 0 ? bend.s + bend.r * a : bend.s + bend.long - bend.r * a;
  const under = [near, far].map(depth), held = [...SQUARE_WIRE.front.map(depth), ...SQUARE_WIRE.bend.map(b => angle(b.at)), ...SQUARE_WIRE.poles.map(x => w.zero + dir * x)];
  const ends = [0, ...under, ...held, w.long].sort((a, b) => a - b), [u0, u1] = under.sort((a, b) => a - b);
  into('wire', () => {
    for (let i = 0; i + 1 < ends.length; i++) if (ends[i] < u0 || ends[i] >= u1) span(at, ends[i], ends[i + 1], y, rise);
    const n = 5;
    for (let i = 0; i < n; i++) {
      const [x, z] = at(u0 + (u1 - u0) * i / n), [x1, z1] = at(u0 + (u1 - u0) * (i + 1) / n);
      strand([x, y + FINE, z], [x1, y + FINE, z1]);
      if (i) box('steel', x - 0.03, x + 0.03, y, UNDER.station, z - 0.03, z + 0.03);
    }
    for (const s of held) { const [x, z] = at(s); box('steel', x - 0.03, x + 0.03, y + rise, WIRE.span, z - 0.03, z + 0.03); }
  });
  return SQUARE_WIRE.bend.map(b => at(angle(b.at)));
}
/** On the square a pole stands on each side of the tracks. */
function square() {
  const { poles, rows: [a, b], island: [px, pz], bend, front } = SQUARE_WIRE, [x0, x1] = SQUARE.stand, high = WIRE.span;
  for (const x of poles) {
    for (const z of [a, b]) mast(x, z, x > x0 && x < x1 ? FLOOR.platform : FLOOR.pavement);
    into('wire', () => box('steel', x - FINE, x + FINE, high - FINE, high + FINE, a, b));
  }
  const out = turns('tramOut', -1), come = turns('tramIn', 1);
  mast(px, pz, FLOOR.pavement);
  bend.forEach(({ pole: [x, z] }, i) => {
    if (!poles.includes(x as never)) mast(x, z, FLOOR.pavement);
    into('wire', () => {
      const line: Spot[] = ([[px, pz], out[i], come[i], [x, z]] as const).map(([x, z]) => [x, high, z]);
      for (let k = 0; k < 3; k++) strand(line[k], line[k + 1]);
    });
  });
  // One arm on each side of a pole holds the wires over both lanes.
  for (const z of front) {
    mast(AVENUE.mid, z, FLOOR.pavement);
    box('steel', AVENUE.south.inner, AVENUE.north.inner, high - 0.04, high + 0.04, z - 0.04, z + 0.04);
  }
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
  // The wires over a route part from the track's own wire at the first gantry past the tips.
  for (const r of Object.values(ROUTES)) into('wire', () => {
    const at = (x: number): [number, number] => [x, zOn(r, x)], own = [...gantries.filter(x => x >= r.x0), FAR];
    own.slice(1).forEach((x, i) => {
      if (own[i] >= r.end) return;
      span(at, own[i], x, y, rise);
      if (x < r.end) box('steel', x - 0.04, x + 0.04, y + rise, beam, zOn(r, x) - 0.04, zOn(r, x) + 0.04);
    });
  });
}
export function wires() {
  street();
  square();
  train();
}
