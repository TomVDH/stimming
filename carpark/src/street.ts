// The street side of a fetch: the doors, the turntables, the lanes and the barriers.
// The machine of a garage brings a pallet to a door. This part changes its car.
// The car drives out over the turntable, and the next car turns round and backs in.
import { reduced } from '../../shared/stim.js';
import { ANGLE, DOORS, FAR, IN, lane, OUT, place, REACH, WAIT } from './lane.ts';
import type { Spot } from './lane.ts';
import { carOn } from './lot.ts';
import { site } from './site.ts';

// Door and drive times in seconds, and the turntable's speed in degrees a second.
export const DRIVE = { door: 2, gate: 2.2, leave: 3.5, enter: 5, back: 5, turn: 25 };

// A long way between the pallet and the table takes more time.
const LONG = Math.max(1, REACH / 7.01), leaveTime = () => DRIVE.leave * LONG, backTime = () => DRIVE.back * LONG;

/** A move that a car's body leans in: its name, its length, and the car's place over time. */
export interface Lean { key: string; time: number; street: boolean; pose: (t: number) => { x: number; y: number; z: number; h: number } }
// bring: the machine brings the pallet. leave: the car drives onto the turntable. face: the table turns it to the out lane.
// clear: the car drives off, and the empty table turns to the in lane.
// enter: the next car drives onto the table. round: the table turns it round. back: it backs into the bay.
type Phase = 'idle' | 'bring' | 'leave' | 'face' | 'clear' | 'enter' | 'round' | 'back';
interface Door {
  phase: Phase;
  t: number;
  // The pallet that this door serves, or -1.
  p: number;
  // The car at the turntable, or -1.
  drive: number;
  // The car on the out lane, or -1, and its time there.
  gone: number;
  goneT: number;
  // The next car, or -1, and its time on the in lane. It stands at WAIT when the time is up.
  next: number;
  nextT: number;
  // The shift that this fetch belongs to. Doors of one shift keep in step.
  shift: number;
  // How far the door is open on its clock, 0 to 1.
  open: number;
}
const fresh = (_: unknown, d: number): Door => ({ phase: 'idle', t: 0, p: -1, drive: -1, gone: -1, goneT: 0, next: site.pallets + d, nextT: Infinity, shift: 0, open: 0 });
/** The machine that brings the pallets. */
export interface Host {
  // The seconds until the pallet of door d stands at it.
  left(d: number): number;
  // The new car stands on its pallet at door d.
  stored?(d: number): void;
}
export const street = {
  doors: site.doors.map(fresh),
  // How far each barrier is up on its clock, 0 to 1.
  gates: [...new Set(site.gate)].map(() => 0),
  // The moves that began since the last frame: car c, age seconds ago. loop.ts plays them.
  leans: [] as (Lean & { c: number; age: number })[],
};

/** The pallets that a door serves now. */
export const chosen = () => street.doors.filter(d => d.p >= 0).map(d => d.p);
/** The doors that serve no pallet. */
export const idle = () => [...street.doors.keys()].filter(d => street.doors[d].phase === 'idle');
/** Door d waits for pallet p. Doors of one shift change their cars together. */
export const serve = (d: number, p: number, shift: number) => { Object.assign(street.doors[d], { phase: 'bring', p, shift }); };
/** Stops every door. A spare car waits outside each one. */
export function haltStreet() {
  street.doors = site.doors.map(fresh);
  street.gates.fill(0);
  street.leans = [];
}

const ease = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
// Reduced motion shows each move at its end, with no travel.
export const k = (u: number) => (reduced() ? (u >= 1 ? 1 : 0) : ease(u));

/** How far door d is open now, 0 to 1. */
export const doorAt = (d: number) => k(street.doors[d].open);
// Each door is on its own clock, so it can shut while the next shift starts.
// left: the seconds until its pallet comes.
function stepDoor(d: Door, dt: number, left: number): boolean {
  const open = d.phase === 'bring' ? left <= DRIVE.door : d.phase !== 'idle';
  const was = d.open, by = dt / DRIVE.door;
  d.open = Math.min(1, Math.max(0, was + (open ? by : -by)));
  return d.open !== was;
}

// A car on the street: it speeds up at PULL to TOP, in metres and seconds.
const PULL = 1.5, TOP = 7, RAMP = TOP / PULL;
const rolled = (t: number) => (t < RAMP ? PULL * t * t / 2 : TOP * (t - RAMP / 2));
// The time that s metres take from a stand, for s past the ramp.
const timeFor = (s: number) => s / TOP + RAMP / 2;
// The next car comes in as a leaving car played backwards.
const COMES = timeFor(FAR - WAIT), GOES = timeFor(FAR);
// The tail of a leaving car is off the table here.
const CLEAR = 6;

// The time of a table turn, with a little more for the soft start and stop.
const turnTime = (a: number) => a * 180 / Math.PI / DRIVE.turn + 0.6;

// The street moves. Each place is a function of the time since the move began.
const goneSpot = (d: number, t: number) => place(d, lane(d, OUT, rolled(t)));
const nextSpot = (d: number, t: number) => place(d, lane(d, IN, WAIT + rolled(Math.max(0, COMES - t))));
const leaveSpot = (d: number, t: number) => place(d, { x: DOORS[d].x + REACH * (1 - k(t / leaveTime())), z: DOORS[d].z, h: Math.PI });
const enterSpot = (d: number, t: number) => place(d, lane(d, IN, WAIT * (1 - k(t / DRIVE.enter))));
const backSpot = (d: number, t: number) => place(d, { x: DOORS[d].x + REACH * k(t / backTime()), z: DOORS[d].z, h: Math.PI });
const drives = (c: number, key: string, door: number, time: number, spot: (t: number) => Spot) => {
  street.leans.push({ c, age: 0, key: key + door, time, street: true, pose: t => ({ ...spot(t), y: 0 }) });
};
// Moves the cars on the lanes on. Returns true while one drives.
function stepCars(dt: number, onArrive: (c: number) => void): boolean {
  let busy = false;
  for (const [i, d] of street.doors.entries()) {
    if (d.gone >= 0) {
      d.goneT += dt;
      busy = true;
      // Out of sight, the car that left becomes the next car.
      if (d.goneT >= GOES && d.next < 0) {
        onArrive(d.gone);
        d.next = d.gone;
        d.nextT = 0;
        d.gone = -1;
        drives(d.next, 'next', i, COMES, t => nextSpot(i, t));
      }
    }
    if (d.next >= 0 && d.nextT < COMES) { d.nextT += dt; busy = true; }
  }
  return busy;
}

// The empty table faces the in lane, the car that left is off it, and the next car stands at the barrier.
const clear = (d: Door) => d.phase === 'clear' && d.t >= turnTime(2 * ANGLE) && rolled(d.goneT) >= CLEAR && d.next >= 0 && d.nextT >= COMES;
// Doors of one shift wait for each other.
const ready = (d: Door) => clear(d) && street.doors.every(o => o.phase === 'idle' || o.shift !== d.shift || clear(o));
/** True while door d's next car may drive in. */
export const goAt = (d: number) => street.doors[d].phase === 'enter' || ready(street.doors[d]);
/** How far barrier g is up now, 0 to 1. */
export const gateAt = (g = 0) => k(street.gates[g]);
// A barrier opens for one car or two, and shuts behind them.
function stepGate(g: number, dt: number): boolean {
  const was = street.gates[g], by = dt / DRIVE.gate;
  street.gates[g] = Math.min(1, Math.max(0, was + (site.gate.some((o, d) => o === g && goAt(d)) ? by : -by)));
  return street.gates[g] !== was;
}

// Moves door i on by dt seconds. go: its car may drive in.
function stepFetch(i: number, dt: number, go: boolean, host: Host) {
  const d = street.doors[i];
  if (d.phase === 'idle') return;
  d.t += dt;
  const to = (phase: Phase) => { d.phase = phase; d.t = 0; };
  switch (d.phase) {
    case 'bring':
      if (host.left(i) > 0) return;
      // The car leaves its pallet for the street.
      d.drive = carOn[d.p];
      carOn[d.p] = -1;
      to('leave');
      return drives(d.drive, 'leave', i, leaveTime(), t => leaveSpot(i, t));
    case 'leave':
      if (d.t >= leaveTime()) to('face');
      return;
    case 'face':
      if (d.t < turnTime(ANGLE) || d.gone >= 0) return;
      d.gone = d.drive;
      d.goneT = 0;
      d.drive = -1;
      to('clear');
      return drives(d.gone, 'gone', i, GOES, t => goneSpot(i, t));
    case 'clear':
      if (!go) return;
      d.drive = d.next;
      d.next = -1;
      to('enter');
      return drives(d.drive, 'enter', i, DRIVE.enter, t => enterSpot(i, t));
    case 'enter':
      if (d.t >= DRIVE.enter) to('round');
      return;
    case 'round':
      if (d.t < turnTime(Math.PI - ANGLE)) return;
      to('back');
      return drives(d.drive, 'back', i, backTime(), t => backSpot(i, t));
    case 'back':
      if (d.t < backTime()) return;
      carOn[d.p] = d.drive;
      d.drive = d.p = -1;
      d.phase = 'idle';
      host.stored?.(i);
  }
}

/** Moves the street on by dt seconds, before the machine moves. Returns true while something moves there. */
export function stepStreet(dt: number, host: Host, onArrive: (c: number) => void): boolean {
  let busy = false;
  for (const [i, d] of street.doors.entries()) if (stepDoor(d, dt, d.phase === 'bring' ? host.left(i) : 0)) busy = true;
  for (const g of street.gates.keys()) if (stepGate(g, dt)) busy = true;
  return stepCars(dt, onArrive) || busy;
}
/** Moves each fetch on by dt seconds, after the machine. Returns true while one runs. */
export function stepDoors(dt: number, host: Host): boolean {
  // Every door gets its word before one of them moves on.
  const go = street.doors.map((d, i) => street.gates[site.gate[i]] >= 1 && ready(d));
  let busy = false;
  for (const [i, d] of street.doors.entries()) if (d.phase !== 'idle') { stepFetch(i, dt, go[i], host); busy = true; }
  return busy;
}

/** The angle of door d's turntable. Its tracks lie along the bay at 0 and at half a turn. */
export function tableAt(d: number): number {
  const { phase, t } = street.doors[d], { way } = DOORS[d], u = (a: number) => k(t / turnTime(a));
  switch (phase) {
    case 'face': return way * -ANGLE * u(ANGLE);
    case 'clear': return way * (-ANGLE + 2 * ANGLE * u(2 * ANGLE));
    case 'enter': return way * ANGLE;
    case 'round': return way * (ANGLE + (Math.PI - ANGLE) * u(Math.PI - ANGLE));
    default: return 0;
  }
}

/** The place of the car at door d's turntable. */
export function driveAt(d: number): Spot {
  const { x, z } = DOORS[d], { phase, t } = street.doors[d];
  switch (phase) {
    case 'leave': return leaveSpot(d, t);
    case 'back': return backSpot(d, t);
    case 'enter': return enterSpot(d, t);
    case 'face': return place(d, { x, z, h: Math.PI + tableAt(d) });
    default: return place(d, { x, z, h: tableAt(d) });
  }
}
/** How far the lamps of the car at door d's turntable are on, 0 to 1. */
export function lampsAt(d: number): number {
  const { phase, t } = street.doors[d];
  if (phase === 'leave') return Math.min(1, t / 0.4);
  return phase === 'back' ? Math.min(1, Math.max(0, (backTime() - t) / 0.5)) : 1;
}
/** The place of the car on door d's out lane, or null when no car shows there. */
export function goneAt(d: number): Spot | null {
  const { gone, goneT } = street.doors[d];
  // Reduced motion shows no drive on the street.
  if (gone < 0 || goneT >= GOES || reduced()) return null;
  return goneSpot(d, goneT);
}
/** The place of the next car on door d's in lane, or null when no car shows there. */
export function nextAt(d: number): Spot | null {
  const { next, nextT } = street.doors[d];
  if (next < 0 || (reduced() && nextT < COMES)) return null;
  return nextSpot(d, nextT);
}
