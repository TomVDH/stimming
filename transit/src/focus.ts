// The floors that a close view can look at. No three.js here.
import type { Floor } from '../../shared/diorama/focus.js';
import { BLOCK, FLOOR, SQUARE_BACK, STRIP, SUBWAY } from './dims.ts';

export const ENDS = [BLOCK.x0, BLOCK.x1] as const;
export const FLOORS: Floor[] = [[FLOOR.station, ...STRIP.station], [FLOOR.road, BLOCK.front, SQUARE_BACK], [FLOOR.concourse, BLOCK.front, BLOCK.back], ...(SUBWAY ? [[FLOOR.subB, BLOCK.front, BLOCK.back] as Floor] : [])];
