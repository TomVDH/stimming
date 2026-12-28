// The houses over the tracks as plain blocks: the hall, the offices, the hotel, the tower, the concrete block with its garden, and the house over the viaduct.
import { CylinderGeometry, IcosahedronGeometry } from 'three';
import type { Point } from '../../lines.ts';
import { BED, BLOCK, HALL, hill, layer, ROOFS, ROOM } from '../dims.ts';
import { HOUSES, SHEDS, TREES } from '../map.ts';
import { band, blocksIn, body, column, PARTS, shut } from './grey.ts';
import type { Tone } from './grey.ts';

/** The lowest ground under an outline, or the level of the tracks where the soil sinks. */
const foot = (line: readonly Point[]) => Math.min(...line.map(([x, z]) => layer(x, z) === 'lid' ? hill(x, z) : Math.min(hill(x, z), BED))) - 0.2;
const block = (tone: Tone, line: readonly Point[], low: number, high: number) => body(tone, line, low, high, blocksIn(line, low, high));

/** Builds the station hall: its floor stays, and its walls, the car park over it and the roof open to the front. */
export function hall() {
  const { floor, ceiling, roof } = HALL, line = HOUSES.hall;
  PARTS.into('front', () => {
    band('wall', shut(line), -0.3, 0.3, floor - 1.8, roof + 0.9);
    for (const y of [ceiling, (ceiling + roof) / 2, roof - 0.8]) body(y === roof - 0.8 ? 'zinc' : 'slab', line, y, y + 0.8);
    PARTS.box('wall', -4, 63, roof, ROOFS.hallTop, ROOM.back - 4, -6);
  });
}
/** Builds the offices beside the hall. They sink when the view comes over rue Mansfield. */
export function offices() {
  PARTS.into('back', () => {
    body('pale', HOUSES.offices, foot(HOUSES.offices), ROOFS.offices);
    PARTS.box('pale', 8, 50, ROOFS.offices, ROOFS.officesTop, -56, -32);
  });
}
/** Builds the hotel and its podium. They sink with the soil under rue Mansfield. */
export function hotel() {
  PARTS.into('back', () => {
    body('white', HOUSES.hotel, foot(HOUSES.hotel), ROOFS.hotel);
    PARTS.box('white', 97, 172, ROOFS.hotel, ROOFS.hotelTop, -60.5, -46);
    body('pale', HOUSES.podium, foot(HOUSES.podium), ROOFS.podium);
  });
}
/** Builds the low part of the station and the tower beside the hotel. The tower stands on the cut, so it opens to the front. */
export function uphill() {
  block('wall', HOUSES.west, 11, ROOFS.west);
  const line = HOUSES.tower;
  PARTS.into('front', () => {
    body('pale', line, foot(line), ROOFS.podium);
    PARTS.box('zinc', 142, 163.4, ROOFS.podium, ROOFS.tower, 44, BLOCK.front);
  });
}
/** Builds the big concrete block over the tracks, with the garden on its roof. It opens to the front, down to the tracks. */
export function concrete() {
  const line = HOUSES.bonaventure, { garden, ring, pavilion } = ROOFS, f = BLOCK.front;
  const down = (x: number, z: number) => Math.min(hill(x, z), BED) - 0.2;
  PARTS.into('front', () => {
    body('wall', line, down, garden);
    for (const [a, b, c, d] of [[-166, -44, -23.5, -6], [-165, -42, 88, f], [-165, -149, -6, 88], [-60, -46, -6, 88]] as const) PARTS.box('wall', a, b, garden, ring, c, d);
    PARTS.box('pale', -125, -88, garden, pavilion, 25, 72);
    PARTS.box('grass', -149, -60, garden, garden + 0.3, -6, 88);
  });
  // A low rim shows where it stands when it has sunk.
  band('wall', shut(line).filter(p => p[1] < f - 0.1), -0.3, 0.3, down, (x, z) => Math.min(hill(x, z), BED) + 0.35);
  PARTS.into('back', () => body('pale', HOUSES.annex, foot(HOUSES.annex), 12.4));
}
/** Builds the house over the viaduct and rue Saint-Antoine, on its columns. It opens to the front, so that the trains show. */
export function over() {
  PARTS.into('front', () => {
    body('pale', HOUSES.over, ROOFS.underOver, ROOFS.over);
    for (const x of [-213, -170]) for (let z = 52; z < 84; z += 10) column('pale', x, z, 0.5, hill(x, z) - 0.3, ROOFS.underOver);
  });
  for (const l of SHEDS) { const y = hill(...l[0]); body('steel', l, y + 2.6, y + 2.9); for (const [x, z] of l) column('steel', x, z, 0.08, y - 0.2, y + 2.6); }
}
/** Plants the trees of the map as plain shapes. */
export function trees() {
  for (const [x, z] of TREES) {
    const y = hill(x, z), tall = 7 + Math.abs(x * 7.3 + z * 3.1) % 2.5;
    PARTS.into(layer(x, z) === 'strip' ? 'earth' : 'solid', () => {
      PARTS.add(new CylinderGeometry(0.13, 0.2, tall * 0.5, 6).translate(x, y + tall * 0.25, z), 'bark');
      PARTS.add(new IcosahedronGeometry(tall * 0.3, 2).scale(1, 1.15, 1).translate(x, y + tall * 0.68, z), 'leaf');
    });
  }
}
