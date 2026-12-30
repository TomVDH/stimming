// The lamps of the night: on the tram poles, on posts of their own, along the platforms, and under the viaduct over the avenue.
import { CylinderGeometry } from 'three';
import { makeLamps } from '../../../shared/diorama/lamps.js';
import { AVENUE, FLOOR, SQUARE_WIRE, UNDER, WIRE } from '../dims.ts';
import { LAMP_POSTS, PLATFORM_POSTS } from '../furniture.ts';
import { add, BLOCK_PARTS, box } from './grey.ts';
import { scene } from './world.ts';

/** The lamps: warm on the street, and paler on the platforms. */
export const LAMPS = makeLamps({ scene, parts: BLOCK_PARTS, paleOver: FLOOR.station });
const { tube, light, head } = LAMPS, HIGH = 7.4, ARM = 1.7, POST = 4.4, PARK_HIGH = 5;
// Past the block the street fades out, so no lamp stands there.
const near = (x: number) => Math.abs(x) < 66;

/** An arm on a pole at x, z, with a lamp at its end. out is its way in z. */
function arm(x: number, z: number, out: number) {
  box('steel', x - 0.05, x + 0.05, WIRE.span + 0.2, HIGH + 0.1, z - 0.05, z + 0.05);
  tube('steel', [x, HIGH + 0.06, z], [x, HIGH + 0.06, z + out * ARM], 0.035, 0.03);
  head(x, HIGH, z + out * ARM, 0, out);
}
/** A street lamp on its own grey post: a bent arm over the road, or a flat round head in the park. */
function post({ x, z, dz }: (typeof LAMP_POSTS)[number]) {
  const y = FLOOR.pavement, high = dz ? 7.9 : PARK_HIGH;
  tube('zinc', [x, y, z], [x, y + 1.1, z], 0.085, 0.08);
  tube('zinc', [x, y + 1.1, z], [x, high, z], 0.065, 0.045);
  if (dz) {
    // The arm leaves the post in a bend.
    const at = (t: number): [number, number, number] => [x, high + 0.45 * Math.sin(t), z + dz * 0.45 * (1 - Math.cos(t))];
    for (let i = 0; i < 4; i++) tube('zinc', at(i * Math.PI / 8), at((i + 1) * Math.PI / 8), 0.045 - i * 0.002, 0.043 - i * 0.002);
    tube('zinc', at(Math.PI / 2), [x, high + 0.5, z + dz * 1.65], 0.037, 0.03);
    head(x, high + 0.45, z + dz * 2, 0, dz, 'zinc');
  } else {
    add(new CylinderGeometry(0.3, 0.34, 0.07, 20).translate(x, high + 0.035, z), 'zinc');
    add(new CylinderGeometry(0.05, 0.3, 0.06, 20).translate(x, high + 0.1, z), 'zinc');
    light(x, high - 0.02, z);
  }
}
/** Adds the poles' arms, the posts and the heads. */
export function lamps() {
  for (const x of WIRE.poles.filter(near)) arm(x, WIRE.z, 1);
  const [a, b] = SQUARE_WIRE.rows;
  for (const x of SQUARE_WIRE.poles.filter(near)) { arm(x, a, 1); arm(x, b, -1); }
  for (const z of SQUARE_WIRE.front) for (const s of [-1, 1]) {
    box('steel', AVENUE.mid, AVENUE.mid + s * 2.6, HIGH + 0.02, HIGH + 0.1, z - 0.04, z + 0.04);
    head(AVENUE.mid + s * 2.6, HIGH, z, s, 0);
  }
  for (const z of [-32, -48, -64]) head(AVENUE.mid, UNDER.station - 0.35, z);
  LAMP_POSTS.forEach(post);
  for (const { x, z } of PLATFORM_POSTS) {
    const y = FLOOR.station;
    box('steel', x - 0.06, x + 0.06, y, y + POST + 0.1, z - 0.06, z + 0.06);
    for (const s of [-1, 1]) { box('steel', x - 0.03, x + 0.03, y + POST + 0.04, y + POST + 0.1, z, z + s * 1.5); head(x, y + POST, z + s * 1.5, 0, s); }
  }
  LAMPS.build();
}
