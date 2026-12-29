// The ground: the soil with the rooms cut out of it, the square, the streets, the road tunnel under the Weena, the tram tracks and the trees.
import { CylinderGeometry, IcosahedronGeometry } from 'three';
import { beside, fine } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { BASE, BLOCK, DAM, DAM_LINE, METRO_HALL, METRO_ROOM, METRO_TUBES, METRO_Y, NORTH, PARK, STEPS, STREET, TUBE, TUBE_LINES, tubeY, wellOf, zOf } from '../dims.ts';
import { layer } from '../layer.ts';
import { BIKES, CANOPIES, ENTRY, PAVED, STANDS, TRAMS, TREES, TUBES } from '../map.ts';
import type { Surface } from '../map.ts';
import { BEDS, groundY, LAWNS } from '../streets.ts';
import { band, body, lay, PARTS, post } from './grey.ts';
import type { Tone } from './grey.ts';

const { x0, x1, back, front } = BLOCK, box = (a: number, b: number, c: number, d: number): Point[] => [[a, c], [b, c], [b, d], [a, d]];
/** What lies outside the block. As holes, these cut a shape at its two ends. */
export const OUTSIDE: Point[][] = [box(x0 - 200, x0, -300, 400), box(x1, x1 + 200, -300, 400)];
/** The road tunnel's two open ramps, and its roof. */
const [ROOF0, ROOF1] = TUBE.roof, OPEN = [[x0 - 1, ROOF0], [ROOF1, x1 + 1]].flatMap(([a, b]) => TUBES.map((l): Point[] => { const xs = [a, ...l.map(p => p[0]).filter(x => x > a && x < b), b]; return [...xs.map((x): Point => [x, zOf(l, x) - TUBE.half]), ...xs.reverse().map((x): Point => [x, zOf(l, x) + TUBE.half])]; }));
/** The ramp from the square down into the passage. */
const DIP = box(144, 170, 26.1, 39);
const CITY = box(x0, x1, 26.1, TUBE.from), WEENA = box(x0, x1, TUBE.from, front), ALL = box(x0, x1, back, TUBE.from), YARD = box(x0, x1, back, -100);

/** Builds the soil in layers, from the bottom: the metro's platforms, its hall, the bicycle park, and the ground's slab. */
export function soil() {
  const deep = METRO_Y.bed - METRO_Y.thick, hall = METRO_Y.hall - METRO_Y.thick, wells = STEPS.map(wellOf);
  PARTS.box('soil', x0, x1, BASE, deep, back, front);
  lay('soil', layer([ALL], [METRO_ROOM, ...METRO_TUBES]), deep, hall);
  lay('bed', layer([METRO_ROOM, ...METRO_TUBES], OUTSIDE), deep, METRO_Y.bed);
  lay('soil', layer([ALL], [METRO_HALL]), hall, METRO_Y.hall);
  lay('floor', layer([METRO_HALL], wells), hall, METRO_Y.hall);
  // Under the square and the dam. The ground at the north entrance lies lower.
  lay('soil', layer([CITY, DAM_LINE], [METRO_HALL, BIKES]), METRO_Y.hall, STREET.slab);
  lay('soil', layer([YARD], [DAM_LINE]), METRO_Y.hall, NORTH - 0.2);
  lay('floor', layer([YARD], [DAM_LINE]), NORTH - 0.2, NORTH);
  lay('floor', layer([BIKES]), METRO_Y.hall, PARK.floor);
  lay('floor', layer([CITY], [ENTRY, DIP, ...STEPS.filter(s => s.high === 0).map(wellOf)]), STREET.slab, 0);
  body('floor', DIP, STREET.slab - 0.3, (_x, z) => Math.min(0, DAM.floor * (39 - z) / 12.9));
  // A wall parts the bicycle park from the metro's hall.
  band('wall', [[122.2, 123.9], [124.6, 114], [167.8, 124.7], [170.8, 122.9], [184.3, 126.3], [184.3, 141]], -0.2, 0.2, METRO_Y.hall, STREET.slab, false);
}
/** Builds the road tunnel: two tubes under the Weena, with an open ramp on both sides. */
export function tunnel() {
  const deep = METRO_Y.bed - METRO_Y.thick, bed = TUBE.floor - 0.5;
  PARTS.box('soil', x0, x1, deep, bed, TUBE.from, front);
  lay('soil', layer([WEENA], TUBE_LINES), bed, STREET.slab);
  lay('floor', layer([WEENA], OPEN), STREET.slab, 0);
  for (const l of TUBES) band('road', fine(l, 8), -TUBE.half, TUBE.half, bed, tubeY);
  // A low wall stands along each open ramp and over the mouth of each tube.
  for (const [a, b] of [[x0, ROOF0], [ROOF1, x1]]) for (const l of TUBES) {
    const line = fine([[a, zOf(l, a)], ...l.filter(p => p[0] > a && p[0] < b), [b, zOf(l, b)]], 10);
    for (const s of [-1, 1]) band('pale', line, s * (TUBE.half + 0.2) - 0.18, s * (TUBE.half + 0.2) + 0.18, -0.1, 0.95, false);
    const m = a === x0 ? b : a;
    PARTS.box('pale', m - 0.2, m + 0.2, -0.1, 0.95, zOf(l, m) - TUBE.half, zOf(l, m) + TUBE.half);
  }
}
const LOOK: Record<Surface, [tone: Tone, high: number]> = { road: ['road', STREET.road], cycle: ['cycle', STREET.cycle], island: ['curb', STREET.island], grass: ['grass', STREET.grass] };
/** Lays the roads, the cycle paths, the islands and the grass on the slab. */
export function streets() {
  for (const [i, { kind, line, holes = [] }] of PAVED.entries()) {
    // The beds and the lawns on the slope stand higher.
    if (BEDS.includes(i) || LAWNS.includes(i)) continue;
    const [tone, high] = LOOK[kind], y = line.reduce((s, p) => s + p[1], 0) / line.length < -100 ? NORTH : 0;
    lay(tone, layer([line], [...holes, ...OPEN, ENTRY]), y - 0.02, y + high, false);
  }
}
/** Lays the tram rails, and builds the four platforms with their roofs. */
export function trams() {
  for (const l of TRAMS) for (const s of [-1, 1]) band('rail', l, s * 0.75 - 0.05, s * 0.75 + 0.05, -0.02, STREET.tram + 0.05, false);
  // The platform goes on under each roof.
  for (const l of [...STANDS, ...CANOPIES]) lay('pale', layer([l]), 0, 0.28, false);
  for (const l of CANOPIES) {
    lay('zinc', layer([l]), 3.1, 3.3, false);
    const mid = l.reduce((s, p): Point => [s[0] + p[0] / l.length, s[1] + p[1] / l.length], [0, 0] as Point);
    for (const p of l) if (Math.hypot(p[0] - mid[0], p[1] - mid[1]) > 4) post('steel', p[0] + (mid[0] - p[0]) * 0.15, p[1] + (mid[1] - p[1]) * 0.15, 0, 0.16, 0.16, 0, 3.1);
  }
}
/** Builds the ramp to the bicycle park, its glass roof, the columns and the racks as plain blocks. */
export function park() {
  const { a, b, wide } = PARK.ramp, high = (_x: number, z: number) => 0.9 + 3.3 * (z - 146.8) / 29.6;
  body('cycle', beside([a, b], -wide / 2).concat(beside([a, b], wide / 2).reverse()), PARK.floor, (x, z) => PARK.floor * Math.min(1, Math.max(0, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / Math.hypot(b[0] - a[0], b[1] - a[1]) ** 2)));
  PARTS.into('pane', () => body('glass', ENTRY, (x, z) => high(x, z) - 0.08, high));
  ENTRY.forEach((p, i) => {
    const q = ENTRY[(i + 1) % ENTRY.length];
    // The side to the city is open: people ride in there.
    if (i !== 3) band('pale', [p, q], -0.15, 0.15, -0.6, 0.9, false);
    band('steel', fine([p, q], 5), -0.2, 0.2, (x, z) => high(x, z) - 0.35, high, false);
    post('steel', p[0], p[1], 0, 0.4, 0.4, 0, high(...p));
  });
  const free = layer([BIKES], [beside([a, b], -wide / 2 - 2).concat(beside([a, b], wide / 2 + 2).reverse())]), fits = (x: number, z: number) => free.some(p => x >= p.a && x <= p.b && z > Math.max(...p.lo) && z < Math.min(...p.hi));
  for (let z = 131; z < 192; z += 5) for (let x = 116; x < 200; x += 8) if ([0, 3.5, 7].every(d => fits(x + d, z - 1) && fits(x + d, z + 1))) PARTS.box('steel', x, x + 7, PARK.floor, PARK.floor + 1.9, z - 0.9, z + 0.9);
  for (let z = 133.5; z < 192; z += 10) for (let x = 131.5; x < 200; x += 16) if (fits(x, z)) PARTS.box('pale', x - 0.3, x + 0.3, PARK.floor, STREET.slab, z - 0.3, z + 0.3);
}
/** Plants the trees of the map: a trunk and a round crown each. */
export function trees() {
  for (const [x, z] of TREES) {
    const y = z < -100 ? NORTH : groundY([x, z]), tall = 7 + (x * 7.3 + z * 3.1 + 900) % 2.5;
    PARTS.add(new CylinderGeometry(0.13, 0.18, tall * 0.5, 6).translate(x, y + tall * 0.25, z), 'bark');
    PARTS.add(new IcosahedronGeometry(tall * 0.27, 1).scale(1, 1.2, 1).translate(x, y + tall * 0.66, z), 'leaf');
  }
}
