// @ts-check
// Pieces that stand by a home's back wall: music, sport, crafts, plants.
// A wall set: x runs out from the wall, z runs along it, the room is at +x.
// Used by: `sets.js`, and `layout.js` through HOBBY.

import { eggBox, turnedBox as T } from './turned.js';
import { kit } from './shop.js';

const U = 90, WOOD = 92, FRONT = 93, BLACK = 3, WHITE = 4, STEEL = 20, KEYS = kit(13), SHELF = (/** @type {number} */ s) => kit(0, s);
/** An upright piano with its bench and music. @param {number} m The case. */
const piano = m => [
  [0.02, 0.34, 0, 0.62, -0.74, 0.74, m], [0.02, 0.3, 0.62, 1.24, -0.74, 0.74, m], [0, 0.34, 1.24, 1.27, -0.76, 0.76, m], [0.3, 0.6, 0.58, 0.69, -0.74, 0.74, m], [0.36, 0.58, 0.69, 0.715, -0.66, 0.66, KEYS],
  [0.52, 0.58, 0, 0.58, -0.74, -0.68, m], [0.52, 0.58, 0, 0.58, 0.68, 0.74, m], [0.3, 0.32, 0.8, 1.08, -0.23, -0.01, WHITE], [0.3, 0.32, 0.8, 1.08, 0.01, 0.23, WHITE],
  [0.72, 1.06, 0.4, 0.5, -0.4, 0.4, U], [0.76, 1.02, 0, 0.4, -0.36, -0.32, m], [0.76, 1.02, 0, 0.4, 0.32, 0.36, m],
];
/** The pieces, with the half-dozen that suit a bedroom first. @type {{ name: string, set: number[][] }[]} */
export const HOBBIES = [
  { name: 'Guitars on a stand, with an amplifier', set: [eggBox('stand', 1, 0.45, 0, -0.3), [0.1, 0.4, 0, 0.5, 0.3, 0.82, BLACK], [0.4, 0.41, 0.05, 0.38, 0.34, 0.78, 4], T('stool', 0.75, 0, 0.6)] },
  { name: 'Easel, canvas and paints', set: [eggBox('hobby', 1, 0.62, 0, 0), [0.75, 0.78, 0.68, 1.36, -0.3, 0.3, kit(14, 1)], T('stool', 0.8, 0, 0.62), T('worktop jar', 0.8, 0.46, 0.62, 0.8), [0.03, 0.07, 0, 0.8, -0.95, -0.45, kit(14, 1)]] },
  { name: 'Dressmaker\'s form and a sewing table', set: [eggBox('mannequin', 3, 0.35, 0, -0.75), [0.05, 0.6, 0.72, 0.76, -0.4, 0.75, WOOD], [0.1, 0.55, 0, 0.72, -0.38, -0.34, BLACK], [0.1, 0.55, 0, 0.72, 0.69, 0.73, BLACK], [0.24, 0.4, 0.76, 0.81, -0.1, 0.3, WHITE], [0.26, 0.38, 0.81, 1.04, 0.2, 0.3, WHITE], [0.27, 0.37, 0.98, 1.06, -0.1, 0.2, WHITE], [0.27, 0.37, 0.88, 0.98, -0.1, -0.02, WHITE], [0.12, 0.5, 0.76, 0.86, 0.42, 0.68, 98.6], [...T('stool', 0.85, 0, 0.15)]] },
  { name: 'Coat stand and shoe shelf', set: [eggBox('stand', 2, 0.42, 0, -0.5), [0.03, 0.36, 0, 0.5, -0.1, 0.9, SHELF(8)], [0.02, 0.4, 0.5, 0.55, -0.12, 0.92, U]] },
  { name: 'Exercise bike on a mat', set: [[0.1, 0.9, 0, 0.015, -0.7, 0.7, BLACK], eggBox('hobby', 0, 0.5, 0.015, 0)] },
  { name: 'Record player, records and speakers', set: [[0.03, 0.42, 0, 0.72, -0.62, 0.62, SHELF(10)], [0.05, 0.4, 0.72, 0.82, -0.25, 0.25, kit(13, 1)], [0.05, 0.4, 0, 0.95, -0.98, -0.68, WOOD], [0.4, 0.405, 0.1, 0.88, -0.95, -0.71, BLACK], [0.05, 0.4, 0, 0.95, 0.68, 0.98, WOOD], [0.4, 0.405, 0.1, 0.88, 0.71, 0.95, BLACK], T('table lamp', 0.2, 0.72, 0.45)] },
  { name: 'Upright piano, wood', set: piano(WOOD) },
  { name: 'Upright piano, black', set: piano(BLACK) },
  { name: 'Cello, chair and music stand', set: [eggBox('stand', 3, 0.35, 0, -0.5), (b => { b[6] += 0.2; return b; })(T('chair', 0.45, 0, 0.1)), [0.98, 1, 0, 1.0, 0.09, 0.11, BLACK], [0.85, 1.13, 0, 0.02, -0.04, 0.24, BLACK], [0.98, 1.02, 0.98, 1.28, -0.14, 0.34, BLACK], [0.96, 0.98, 1.0, 1.26, -0.12, 0.32, WHITE]] },
  { name: 'Congas, snare and cymbal', set: [[0.1, 1.2, 0, 0.012, -0.85, 0.85, 0], eggBox('hobby', 2, 0.5, 0.012, -0.5), eggBox('hobby', 2, 0.62, 0.012, -0.06, 0.92), eggBox('hobby', 3, 0.55, 0.012, 0.5), T('stool', 0.95, 0.012, 0.16)] },
  { name: 'Aquarium on a cabinet', set: [[0.03, 0.48, 0, 0.72, -0.62, 0.62, FRONT], [0.02, 0.5, 0.72, 0.75, -0.64, 0.64, WOOD], [0.06, 0.46, 0.75, 1.25, -0.58, 0.58, 47]] },
  { name: 'Bar cabinet', set: [[0.03, 0.42, 0, 0.85, -0.55, 0.55, FRONT], [0.02, 0.44, 0.85, 0.89, -0.57, 0.57, WOOD], [0.03, 0.3, 1.25, 1.95, -0.55, 0.55, SHELF(1)], T('bottle', 0.22, 0.89, -0.35), T('bottle', 0.22, 0.89, -0.22, 0.9), T('drinking glass', 0.25, 0.89, 0), T('drinking glass', 0.28, 0.89, 0.12), T('fruit bowl', 0.24, 0.89, 0.36)] },
  // The grow light hangs over this one.
  { name: 'Plant rack under a grow light', set: [[0.12, 0.5, 0, 1.6, -0.6, 0.6, SHELF(12)]] },
];
