// The houses over the tracks, in their real shape and still in grey: the offices, the hotel, the tower, the house over the viaduct, and the trees.
import { CylinderGeometry, IcosahedronGeometry } from 'three';
import type { Point } from '../../lines.ts';
import { BED, BLOCK, FRONTS, hill, layer, oblong, ROOFS } from '../dims.ts';
import { HOUSES, SHEDS, TREES } from '../map.ts';
import { ribs, windows } from './fronts.ts';
import { blocksIn, body, column, PARTS } from './grey.ts';

/** The lowest ground under an outline, or the level of the tracks where the soil sinks. */
export const foot = (line: readonly Point[]) => Math.min(...line.map(([x, z]) => layer(x, z) === 'lid' ? hill(x, z) : Math.min(hill(x, z), BED))) - 0.2;

/** Builds the offices beside the hall: a wide foot, and a slab with a ribbon of windows on each floor. They sink when the view comes over rue Mansfield. */
export function offices() {
  const slab: Point[] = [[-18.3, -61.5], [64.8, -61.5], [64.7, -28], [-16.9, -28.5], [-18.3, -45.8]], { offices: top, officesTop, officesFoot } = ROOFS;
  PARTS.into('back', () => {
    body('pale', HOUSES.offices, foot(HOUSES.offices), officesFoot);
    windows(HOUSES.offices, { ...FRONTS.podium, from: 20, to: officesFoot - 1 });
    body('pale', slab, officesFoot, top);
    windows(slab, FRONTS.offices);
    // The dark edge of the roof, and the rooms on it.
    body('steel', slab.map(([x, z]): Point => [x + Math.sign(x - 23) * 0.4, z + Math.sign(z + 45) * 0.4]), top, top + 0.9);
    PARTS.box('pale', -14, 47, top, 80, -57, -33);
    PARTS.box('zinc', -2, 48, 80, officesTop, -57, -38);
  });
}
/** Builds the hotel on its foot: a long slab, a wing towards the boulevard, and a higher middle. They sink with the soil under rue Mansfield. */
export function hotel() {
  const { hotel: top, hotelTop, podium } = ROOFS, upper: Point[] = [[104, -58], [165.5, -58], [165.5, -30], [150.5, -30], [150.5, -43], [104, -43]];
  PARTS.into('back', () => {
    body('white', HOUSES.hotel, foot(HOUSES.hotel), top);
    windows(HOUSES.hotel, FRONTS.hotel);
    body('white', upper, top, hotelTop);
    windows(upper, FRONTS.hotelTop);
    PARTS.box('zinc', 137, 147, hotelTop, hotelTop + 3.5, -56, -44);
    PARTS.box('zinc', 154.5, 162.5, top, top + 4, 7, 19);
    body('pale', HOUSES.podium, foot(HOUSES.podium), podium);
    windows(HOUSES.podium, FRONTS.podium);
  });
}
/** Builds the low brick part of the station, and the tower on its foot. The tower stands on the cut, so it opens to the front. */
export function uphill() {
  const { west, westLow, tower, towerTop, towerFoot } = ROOFS, line = HOUSES.tower;
  body('wall', HOUSES.west, 11, westLow, blocksIn(HOUSES.west, 11, westLow));
  PARTS.box('wall', 89.5, 119.5, westLow, west, -20.5, 84);
  windows(oblong(89.5, 119.5, -20.5, 84), { ...FRONTS.brick, from: 28, to: 30 });
  PARTS.into('front', () => {
    body('pale', line, foot(line), towerFoot);
    windows(line, { ...FRONTS.podium, from: 22, to: towerFoot - 1 });
    // Two slabs that touch. Ribbons of windows run round them, between pale fins at the corners.
    for (const [a, b, c, d] of [[142, 163.4, 46, BLOCK.front], [124.4, 142, 49, 88]] as const) {
      PARTS.box('white', a, b, towerFoot, tower, c, d);
      windows(oblong(a, b, c, d), FRONTS.tower);
      ribs(oblong(a, b, c, d), 'white', 100, 1, 0.5, towerFoot, tower);
    }
    PARTS.box('zinc', 138, 151, tower, towerTop, 55, 79);
  });
}
/** Builds the house over the viaduct and rue Saint-Antoine: a blind wall with fine ribs between two smooth bands, on round columns. It opens to the front, so that the trains show. */
export function over() {
  const { underOver, over: top, overEnds } = ROOFS, line = HOUSES.over, main: Point[] = [[-213.8, -3], [-215.2, 76], [-172.4, 76], [-167.4, 4.9], [-172, 4.7], [-172, -3]];
  PARTS.into('front', () => {
    body('pale', line, underOver, overEnds);
    body('pale', main, overEnds, top);
    windows(line, { from: 13, to: 22, storey: 20, high: 8.6, every: 200, share: 0.97 }, 'steel', 8);
    ribs(line, 'zinc', 1.5, 0.35, 0.3, 13, 21.6, 8);
    for (const x of [-212.5, -172.5]) for (let z = 52; z < 84; z += 10) column('pale', x, z, 0.34, hill(x, z) - 0.3, underOver);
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
