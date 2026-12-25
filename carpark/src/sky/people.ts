// The owners. Each one lives in a flat, and goes down to the car while the car comes down in its own lift.
// An owner who comes home walks through the lobby and rides up, while the car rides up too. Who is there first?
// Pure: no three.js, no DOM.
import { goneAt } from '../pace.ts';
import { CORE, FLATS, LIFT, levelOf, levelY, LIVING, sideOf, signOf } from './dims.ts';
import { cabinTime, PACE } from './lift.ts';

/** A person: the flat, the way (out or home), the leg of the way, and the place. walk: the metres gone, for the legs. face: the turn about y. */
export interface Person { p: number; out: boolean; leg: 'lift' | 'wait' | 'ride' | 'last' | 'there'; x: number; y: number; z: number; walk: number; face: number }
/** The lift for people on one side: its height, and its ride. */
export interface Cabin { y: number; from: number; to: number; t: number; time: number }
export interface Side { cabin: Cabin; people: Person[] }

/** True while the owner of a flat is at home. */
export const home = new Uint8Array(FLATS);
/** The place where the owner of flat p stands at home. */
export const spotOf = (p: number) => { const u = (p * 0.618034 + 0.21) % 1, v = (p * 0.754878 + 0.4) % 1; return { x: signOf(sideOf(p)) * (LIVING - 1.7 + 3.2 * u), z: 0.4 + 1.5 * v }; };
/** The place beside the car on the street, on the side of the lobby. */
export const besideCar = (side: number) => ({ x: signOf(side) * (LIFT - 1.75), z: 0.5 });
const doorOf = (side: number) => ({ x: signOf(side) * CORE, z: 0.5 });
export const freshSide = (l: number): Side => ({ cabin: { y: levelY(l), from: 0, to: 0, t: 0, time: 0 }, people: [] });

const call = (c: Cabin, y: number) => { if (!c.time && Math.abs(c.y - y) > 1e-6) Object.assign(c, { from: c.y, to: y, t: 0, time: cabinTime(Math.abs(y - c.y)) }); };
/** Sends the owner of flat p on the way: out to the car, or home. */
export function send(side: Side, p: number, out: boolean) {
  const at = out ? spotOf(p) : besideCar(sideOf(p));
  if (out) home[p] = 0;
  side.people.push({ p, out, leg: 'lift', x: at.x, y: levelY(out ? levelOf(p) : -1), z: at.z, walk: 0, face: 0 });
}
// Walks to a place. Returns true at its end.
function walk(o: Person, to: { x: number; z: number }, dt: number, jump: boolean): boolean {
  const dx = to.x - o.x, dz = to.z - o.z, d = Math.hypot(dx, dz), s = Math.min(d, PACE.walk * dt);
  if (d > 1e-4) o.face = Math.atan2(dx, dz);
  if (jump || s >= d) { o.x = to.x; o.z = to.z; return true; }
  o.x += dx / d * s;
  o.z += dz / d * s;
  o.walk += s;
  return false;
}
/** Moves the people of one side and their lift on by dt seconds. jump: every walk and ride ends at once. Returns true while someone is on the way. */
export function stepSide(side: Side, dt: number, jump = false): boolean {
  const { cabin: c, people } = side;
  if (c.time) {
    c.t += dt;
    const far = Math.abs(c.to - c.from);
    if (jump || c.t >= c.time) { c.y = c.to; c.time = 0; } else c.y = c.from + Math.sign(c.to - c.from) * goneAt(far, PACE.cabin, PACE.tug, c.t);
  }
  // The first one uses the lift, and the others wait in front of it.
  const first = people.find(o => o.leg === 'lift' || o.leg === 'wait' || o.leg === 'ride');
  for (const o of [...people]) {
    const s = sideOf(o.p), y = levelY(o.out ? levelOf(o.p) : -1), end = levelY(o.out ? -1 : levelOf(o.p)), door = doorOf(s);
    switch (o.leg) {
      case 'lift':
        if (o === first) call(c, y);
        // The walk ends in front of the lift, and then goes in.
        if (walk(o, { x: door.x + signOf(s) * 1.5, z: door.z }, dt, jump)) o.leg = 'wait';
        break;
      case 'wait':
        if (o !== first) break;
        call(c, y);
        if (!c.time && Math.abs(c.y - y) < 1e-6 && walk(o, door, dt, jump)) { o.leg = 'ride'; call(c, end); }
        break;
      case 'ride':
        o.y = c.y;
        if (!c.time && Math.abs(c.y - end) < 1e-6) o.leg = 'last';
        break;
      case 'last':
        if (!walk(o, o.out ? besideCar(s) : spotOf(o.p), dt, jump)) break;
        o.leg = 'there';
        if (!o.out) { home[o.p] = 1; side.people = side.people.filter(q => q !== o); }
        break;
      case 'there':
    }
  }
  return !!c.time || side.people.some(o => o.leg !== 'there');
}
/** The seconds until the owner of flat p stands beside the car: 0 when there, and 99 while the lift is not down yet. */
export function waitFor(side: Side, p: number): number {
  const o = side.people.find(q => q.p === p && q.out);
  if (!o || o.leg === 'there') return 0;
  if (o.leg !== 'last') return 99;
  const to = besideCar(sideOf(p));
  return Math.hypot(to.x - o.x, to.z - o.z) / PACE.walk;
}
/** The owner gets into the car, or nobody was there. */
export const getIn = (side: Side, p: number) => { side.people = side.people.filter(o => !(o.p === p && o.out)); };
