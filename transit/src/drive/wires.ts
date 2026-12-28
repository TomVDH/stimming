// The trolley wires over the outer lanes of the Drive, between the city's own posts. Pure: no three.js here.
import { lineOver, spansOver } from '../trolley.ts';
import { BLOCK, ground, MORE } from './dims.ts';
import { POSTS } from './map.ts';
import { onLane, ROUND } from './turns.ts';

const MIDDLE = [[BLOCK.x0 - MORE, 0], [BLOCK.x1 + MORE, 0]] as [number, number][];
/** The cross wires, each between two posts. */
export const SPANS = spansOver(POSTS, [MIDDLE]);
/** The line over the lane to the north, then the one to the south. */
export const LINES = [1, 3].map(lane => lineOver({ long: ROUND, pose: (s, out) => onLane(lane, s, out), street: ground, spans: SPANS }));
export { POSTS };
