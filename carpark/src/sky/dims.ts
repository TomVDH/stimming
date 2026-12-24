// The Sky garage's sizes, in metres. No three.js here.
// One tower of flats. On each floor there is a flat on the left and one on the right, and each has a glass room for its car.
// From the middle to the side: the lift for people, the living room, the car's room, and the lift for cars.
export { DECK, STREET } from '../scene/dims.ts';

export const FLOORS = 11, FLATS = 2 * FLOORS;
/** The height of the lowest flat over the street, and of one floor. */
export const BASE = 4.7, HIGH = 3.2;
/** The height of the floor of storey l. Floor -1 is the street. */
export const levelY = (l: number) => (l < 0 ? 0 : BASE + l * HIGH);
/** Flat i is on floor l, side 0 (left) or 1 (right): i = l * 2 + side. The pallet of a flat has the same number. */
export const levelOf = (i: number) => Math.floor(i / 2), sideOf = (i: number) => i % 2, signOf = (side: number) => (side ? 1 : -1);
/** The distances from the middle: the walls between the rooms, and the outer edge. */
export const WALL = { core: 1.9, living: 8.1, room: 13.9, side: 20.2 };
/** The middle of the lift for people, of the living room, of the car's room and of the lift for cars. */
export const CORE = 0.95, LIVING = 5, ROOM = 11, LIFT = 17.05;
/** Half the depth of the tower, and its roof. */
export const FACE = 3.4, ROOF = levelY(FLOORS) + 0.15;
/** A car looks out of the front on the street. In its room it looks at the living room. */
export const AHEAD = 1.5 * Math.PI, turnOf = (side: number) => (side ? Math.PI : 2 * Math.PI);
