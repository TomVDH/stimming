// The street side of a fetch: the doors, the turntables, the lanes and the barriers.
// The machine of a garage brings a pallet to a door. This part changes its car.
// The car drives out over the turntable, and the next car turns round and backs in.
// At a drive-through door cars only leave, or only come in, nose first.
import { reduced } from '../../shared/stim.js';
import { ANGLE, bendAt, DOORS, FAR, IN, lane, OUT, place, REACH, SPACE, WAIT } from './lane.ts';
import type { Spot } from './lane.ts';
import { alone, carOn, outside } from './lot.ts';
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
// A way out uses bring and leave. A way in uses bring, clear and enter, and the car drives onto its pallet.
type Phase = 'idle' | 'bring' | 'leave' | 'face' | 'clear' | 'home' | 'enter' | 'round' | 'back';
/** A car on an in lane: it drives between two places, in metres of lane, and then stands. t: its time on the way. */
interface Waiter { c: number; from: number; to: number; t: number; time: number }
interface Door {
  phase: Phase;
  t: number;
  // The pallet that this door serves, or -1.
  p: number;
  // The car at the turntable, or -1.
  drive: number;
  // swap: one car leaves and one comes in. in: a car comes in on an empty pallet. out: a car leaves its pallet empty.
  job: 'swap' | 'in' | 'out';
  // The car on the out lane, or -1, and its time there.
  gone: number;
  goneT: number;
  // The cars on the in lane. The first one drives in next.
  wait: Waiter[];
  // The cars that still come to the line, and the seconds until the next of them shows.
  due: number;
  gap: number;
  // The shift that this fetch belongs to. Doors of one shift keep in step.
  shift: number;
  // How far the door is open on its clock, 0 to 1.
  open: number;
}
const through = (d: number) => site.doors[d].through;
// The street starts empty. The first car of each door drives in within this many seconds, each at its own moment.
const FIRST = 9;
// The seconds between two cars of one line, at least and at most.
const GAP = [0.2, 2.6];
// Every door but a way out calls its next car. The cars outside stay out of sight until then.
const fresh = () => ({
  away: outside(),
  doors: site.doors.map((_, d): Door => ({ phase: 'idle', t: 0, p: -1, drive: -1, job: 'swap', gone: -1, goneT: 0, wait: [], due: through(d) === 'out' ? 0 : 1, gap: FIRST * Math.random(), shift: 0, open: 0 })),
});
// The cars behind each door's next car, when its line is full.
const LINE = site.line ?? 0;
/** The machine that brings the pallets. */
export interface Host {
  // The seconds until the pallet of door d stands at it.
  left(d: number): number;
  // The change at door d is done: its pallet has its new car, or stays empty.
  stored?(d: number): void;
  // The car is off its pallet at a way out.
  emptied?(d: number): void;
}
export const street = {
  ...fresh(),
  // How far each barrier is up on its clock, 0 to 1.
  gates: [...new Set(site.gate.filter(g => g >= 0))].map(() => 0),
  // away holds the cars out of sight. They come back with the next line.
  // The moves that began since the last frame: car c, age seconds ago. loop.ts plays them.
  leans: [] as (Lean & { c: number; age: number })[],
  // True while door d's next car must wait outside. The garage sets this.
  holds: (_: number): boolean => false,
};

/** The pallets that a door serves now. */
export const chosen = () => street.doors.filter(d => d.p >= 0).map(d => d.p);
/** The doors that serve no pallet. */
export const idle = () => [...street.doors.keys()].filter(d => street.doors[d].phase === 'idle');
/** Door d waits for pallet p. An empty pallet only takes a new car. Doors of one shift change their cars together. */
export const serve = (d: number, p: number, shift: number) => { Object.assign(street.doors[d], { phase: 'bring', p, shift, job: carOn[p] < 0 ? 'in' : alone.has(p) ? 'out' : 'swap' }); alone.delete(p); };
/** Stops every door and clears the street. The next cars drive in one by one. Call it after fillLot. */
export function haltStreet() {
  Object.assign(street, fresh());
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
const GOES = timeFor(FAR);
// A car comes in as a leaving car played backwards.
const comeTime = (s: number) => (s > TOP * RAMP / 2 ? timeFor(s) : Math.sqrt(2 * s / PULL));
// The tail of a leaving car is off the table here.
const CLEAR = 6;
// The tail of a car that drives straight out is past the door here. A straight lane starts at the pallet.
const OFF = 2.9 - site.apron;
/** The seconds from the start of a car's way out until its pallet is free, and those for a new car to drive onto its pallet. */
export const offTime = () => Math.sqrt(2 * OFF / PULL), inTime = () => Math.max(DRIVE.door, DRIVE.gate) + DRIVE.enter;

// The time of a table turn, with a little more for the soft start and stop.
const turnTime = (a: number) => a * 180 / Math.PI / DRIVE.turn + 0.6;

// The street moves. Each place is a function of the time since the move began.
const goneSpot = (d: number, t: number) => place(d, lane(d, OUT, rolled(t)));
// A car that moves up in the line starts and stops on the way.
const waitS = ({ from, to, time }: Waiter, t: number) => (from < FAR && t < time / 2 ? from - rolled(t) : to + rolled(Math.max(0, time - t)));
const waitSpot = (d: number, w: Waiter, t: number) => place(d, lane(d, IN, waitS(w, t)));
const leaveSpot = (d: number, t: number) => place(d, { x: DOORS[d].x + REACH * (1 - k(t / leaveTime())), z: DOORS[d].z, h: Math.PI });
const enterSpot = (d: number, t: number) => place(d, lane(d, IN, WAIT * (1 - k(t / DRIVE.enter))));
const backSpot = (d: number, t: number) => place(d, { x: DOORS[d].x + REACH * k(t / backTime()), z: DOORS[d].z, h: Math.PI });
const drives = (c: number, key: string, door: number, time: number, spot: (t: number) => Spot) => {
  street.leans.push({ c, age: 0, key: key + door, time, street: true, pose: t => ({ ...spot(t), y: 0 }) });
};
// Car c comes in and stops behind the line.
function join(i: number, c: number, onArrive: (c: number) => void) {
  const { wait } = street.doors[i], last = wait.at(-1), to = last ? Math.max(WAIT + wait.length * SPACE, last.to + SPACE) : WAIT;
  onArrive(c);
  const w: Waiter = { c, from: FAR, to, t: 0, time: comeTime(FAR - to) };
  wait.push(w);
  drives(c, `come${to}`, i, w.time, t => waitSpot(i, w, t));
}
// A driver needs a moment, and the last car needs room to come in.
const REACT = 1.2, ROLL = 1.5, ROOM = 10;
// Moves the line of door i up. Returns true while a car drives.
function stepLine(i: number, dt: number): boolean {
  const { wait, phase, t } = street.doors[i];
  let busy = false;
  for (const [j, w] of wait.entries()) {
    const to = WAIT + j * SPACE, front = wait[j - 1];
    if (w.t < w.time) w.t += dt;
    else if (w.to > to && (front ? w.to - waitS(front, front.t) >= SPACE + ROLL : phase !== 'enter' || t >= REACT)) {
      const from = w.to, up: Waiter = { c: w.c, from, to, t: 0, time: 2 * Math.sqrt((from - to) / PULL) };
      wait[j] = up;
      drives(w.c, `up${from}-${to}`, i, up.time, v => waitSpot(i, up, v));
    } else if (w.to === to) continue;
    busy = true;
  }
  return busy;
}
// Moves the cars on the lanes on. Returns true while one drives.
function stepCars(dt: number, onArrive: (c: number) => void): boolean {
  let busy = false;
  for (const [i, d] of street.doors.entries()) {
    if (d.gone >= 0) {
      d.goneT += dt;
      busy = true;
      // Out of sight, the car that left becomes the next car. Behind a line it stays away.
      const free = !through(i) && !d.wait.length, stays = !!through(i) || d.wait.length > 1 || d.phase !== 'clear';
      if (d.goneT >= GOES && (free || stays)) {
        if (free) join(i, d.gone, onArrive); else street.away.push(d.gone);
        d.gone = -1;
      }
    }
    // Every way in gets a next car, while there is one.
    if (through(i) !== 'out' && !d.wait.length && !d.due && d.gone < 0 && street.away.length) { d.due = 1; d.gap = 0; }
    if (d.due) {
      busy = true;
      const last = d.wait.at(-1);
      d.gap -= dt;
      if (d.gap <= 0 && d.wait.length <= LINE && street.away.length && (!last || waitS(last, last.t) < FAR - ROOM)) {
        d.due--;
        d.gap = GAP[0] + (GAP[1] - GAP[0]) * Math.random();
        join(i, street.away.shift()!, onArrive);
      }
    }
    if (stepLine(i, dt)) busy = true;
  }
  return busy;
}
/** Calls cars to every door, until each line is full. */
export const callLines = () => { for (const [i, d] of street.doors.entries()) if (through(i) !== 'out') d.due = Math.max(d.due, LINE + 1 - d.wait.length); };
/** The cars that stand or come behind the next car of door d. The car that drives in now does not count. */
export function lineAt(d: number): number {
  const { wait, due, phase } = street.doors[d];
  if (through(d)) return wait.length + due - 1;
  return wait.length + due - (phase === 'bring' || phase === 'leave' || phase === 'face' || phase === 'clear' ? 2 : 1);
}

// The next car stands at the barrier.
const stands = ([w]: Waiter[]) => !!w && w.to === WAIT && w.t >= w.time;
// The empty table faces the in lane, the car that left is off it, and the next car stands at the barrier.
const clear = (d: Door) => d.phase === 'clear' && d.t >= turnTime(d.job === 'in' ? ANGLE : 2 * ANGLE) && (d.job === 'in' || rolled(d.goneT) >= CLEAR) && stands(d.wait);
// Doors of one shift wait for each other. A way in waits for its own door only.
const ready = (d: Door) => !street.holds(street.doors.indexOf(d)) && (through(street.doors.indexOf(d)) ? d.phase === 'clear' && d.open >= 1 && stands(d.wait) : clear(d) && street.doors.every(o => o.phase === 'idle' || o.job === 'out' || o.shift !== d.shift || clear(o)));
/** True while door d's next car may drive in. */
export const goAt = (d: number) => street.doors[d].phase === (through(d) === 'out' ? 'leave' : 'enter') || ready(street.doors[d]);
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
      if (d.job === 'in') return to('clear');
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
      to(d.job === 'out' ? 'home' : 'clear');
      return drives(d.gone, 'gone', i, GOES, t => goneSpot(i, t));
    case 'clear':
      if (!go) return;
      d.drive = d.wait.shift()!.c;
      to('enter');
      return drives(d.drive, 'enter', i, DRIVE.enter, t => enterSpot(i, t));
    case 'enter':
      if (d.t >= DRIVE.enter) to('round');
      return;
    case 'home':
      if (d.t < turnTime(ANGLE)) return;
      d.p = -1;
      d.phase = 'idle';
      host.stored?.(i);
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

// Moves a drive-through door on by dt seconds.
function stepThrough(i: number, dt: number, go: boolean, host: Host) {
  const d = street.doors[i], to = (phase: Phase) => { d.phase = phase; d.t = 0; };
  d.t += dt;
  switch (d.phase) {
    case 'bring':
      if (host.left(i) > 0 || d.gone >= 0) return;
      if (through(i) === 'in') return to('clear');
      d.gone = carOn[d.p];
      d.goneT = 0;
      carOn[d.p] = -1;
      to('leave');
      return drives(d.gone, 'off', i, GOES, t => goneSpot(i, t));
    case 'leave':
      if (d.t < offTime()) return;
      d.p = -1;
      d.phase = 'idle';
      return host.emptied?.(i);
    case 'clear':
      if (!go) return;
      d.drive = d.wait.shift()!.c;
      to('enter');
      return drives(d.drive, 'enter', i, DRIVE.enter, t => enterSpot(i, t));
    case 'enter':
      if (d.t < DRIVE.enter) return;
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
  for (const [i, d] of street.doors.entries()) if (d.phase !== 'idle') { (through(i) ? stepThrough : stepFetch)(i, dt, go[i], host); busy = true; }
  return busy;
}

/** The angle of door d's turntable. Its tracks lie along the bay at 0 and at half a turn. */
export function tableAt(d: number): number {
  const { phase, t, job } = street.doors[d], { way } = DOORS[d], u = (a: number) => k(t / turnTime(a));
  switch (phase) {
    case 'face': return way * -ANGLE * u(ANGLE);
    case 'clear': return way * (job === 'in' ? ANGLE * u(ANGLE) : -ANGLE + 2 * ANGLE * u(2 * ANGLE));
    case 'home': return way * ANGLE * (u(ANGLE) - 1);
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
/** The indicator of the car at door d's turntable: 1 for left, -1 for right, 0 for off. */
export function turnAt(d: number): number {
  const { phase, t } = street.doors[d];
  return phase === 'enter' ? bendAt(d, IN, WAIT * (1 - k(t / DRIVE.enter)), -1) : 0;
}
/** How far the lamps of the car at door d's turntable are on, 0 to 1. */
export function lampsAt(d: number): number {
  const { phase, t } = street.doors[d];
  if (phase === 'leave') return Math.min(1, t / 0.4);
  if (through(d) === 'in') return Math.min(1, Math.max(0, (DRIVE.enter - t) / 0.5));
  return phase === 'back' ? Math.min(1, Math.max(0, (backTime() - t) / 0.5)) : 1;
}
/** How far the lamps of the car on door d's out lane are on, 0 to 1. At a turntable they are on already. */
export const goneLampsAt = (d: number) => (through(d) ? Math.min(1, street.doors[d].goneT / 0.4) : 1);
/** The indicator of the car on door d's out lane: 1 for left, -1 for right, 0 for off. */
export const goneTurnAt = (d: number) => bendAt(d, OUT, rolled(street.doors[d].goneT), 1);
/** The place of the car on door d's out lane, or null when no car shows there. */
export function goneAt(d: number): Spot | null {
  const { gone, goneT } = street.doors[d];
  // Reduced motion shows no drive on the street.
  if (gone < 0 || goneT >= GOES || reduced()) return null;
  return goneSpot(d, goneT);
}
/**
 * The cars on door d's in lane, the next one first. A car that does not show has no spot.
 * beam: how far its lamps light the street. Only the next car does that.
 * turn: its indicator, 1 for left, -1 for right, 0 for off.
 */
export const waitAt = (d: number): { c: number; spot: Spot | null; beam: number; turn: number }[] => street.doors[d].wait.map((w, i) => {
  // Reduced motion shows each car where it stands before and after its move.
  const still = reduced() && w.t < w.time;
  const beam = i ? 0 : w.from === FAR || w.t >= w.time ? 1 : w.t / w.time;
  return { c: w.c, beam, turn: bendAt(d, IN, waitS(w, still ? 0 : w.t), -1), spot: still && w.from === FAR ? null : waitSpot(d, w, still ? 0 : w.t) };
});
