// The parked bicycles on the level under the hall: one place in a rack for each, and which model an eye needs. Pure: no three.js here.
// The project plans 5,000 places. Which of them are taken is a guess.
import { BLOCK, DECK, LOW, RACKS, WELL } from './dims.ts';

/** The space from one bicycle to the next, how much the rack lifts every other one, and how many places are taken. */
export const PITCH = 0.5, LIFT = 0.22, FULL = 0.78;
/** A bicycle in a rack: its place, whether it looks to the left, how far it leans, and its paint. */
export interface Parked { x: number; y: number; z: number; back: boolean; lean: number; tone: number }
/** The racks that stand on one line across the level, with their bicycles. a and b are its ends along x. */
export interface Row { a: number; b: number; bikes: Parked[]; places: number }
let seed = 41;
const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
export const ROWS: Row[] = [...new Set(RACKS.map(r => r[0]))].map(a => {
  const racks = RACKS.filter(r => r[0] === a), b = racks[0][1], bikes: Parked[] = [];
  let places = 0;
  // Two bicycles stand front to front in each rack.
  for (const [, , c, d] of racks) for (const back of [false, true]) for (let i = 0; c + 0.25 + i * PITCH < d - 0.2; i++) {
    const dice = next(), lean = (next() - 0.5) * 0.1, tone = Math.floor(next() * 100);
    places++;
    if (dice < FULL) bikes.push({ x: back ? b - 0.92 : a + 0.92, y: LOW.floor + 0.05 + (i % 2) * LIFT, z: c + 0.25 + i * PITCH, back, lean, tone });
  }
  return { a, b, bikes, places };
});
/** The full model shows up to NEAR metres from the eye, and the simple one up to FAR. From outside the left face, the first rows always show. */
const NEAR = 24, FAR = 70, FACE = BLOCK.x0 + 24;
/** An eye over the ground and right of the left face sees the level through the well alone, so only the rows by it show. */
const WELLSIDE = { a: WELL.a - 32, b: WELL.b + 30, high: DECK.platform + 8 };
export function modelFor({ a, b }: Pick<Row, 'a' | 'b'>, eye: { x: number; y: number; z: number }): 'near' | 'far' | null {
  const out = eye.x < BLOCK.x0;
  if (!out && eye.y > 0 && (a < WELLSIDE.a || b > WELLSIDE.b || eye.y > WELLSIDE.high)) return null;
  const dx = Math.max(a - eye.x, eye.x - b, 0), dz = Math.max(-38 - eye.z, eye.z - 31, 0), d = Math.hypot(dx, eye.y - LOW.floor, dz);
  if (d < NEAR) return 'near';
  return d < FAR || out && (a < FACE || d < 2 * FAR) ? 'far' : null;
}
