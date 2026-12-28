// The switches' blades, and the shunter that takes the IC's third coach off and puts it on. Pure: no three.js here.
import { TRAINS } from '../../shared/vehicles/sizes.js';
import { pen, poseOn } from '../../shared/trafficsim.js';
import type { Pose } from '../../shared/trafficsim.js';
import { FAR, STATION } from './dims.ts';
import { PARK, ROUTES, swerve } from './switches.ts';

const { gap: GAP, cars } = TRAINS.ic, COACH = cars[2].long, HALF = TRAINS.shunter.cars[0].long / 2;
/** What the third coach adds to the IC. */
export const THIRD = COACH + GAP;
/** Where the IC with three coaches ends in x. The shunter meets it here, short of the switch. */
export const REAR = STATION.ends[1] - 2;
// The shunter's way: along track 3, over the switch and into the siding. LEAD is its part before the switch.
const LEAD = 60, WAY = (() => {
  const { x0, z0, z1 } = ROUTES.siding, p = pen(x0 - LEAD, z0, 1, 0);
  p.to(x0);
  swerve(p, z1 - z0);
  p.to(FAR);
  return p.chain();
})();
/** The point and heading at s metres past the switch, on the shunter's way. */
export const onSiding = (s: number, out: Pose): Pose => poseOn(WAY, s + LEAD, out);
// The seconds that the blades take from one side to the other.
const THROW = 2.5;

/** The blades of one route: at runs from 0, straight on, to 1, turned off. to is where they go.
 * Each user holds them for its way. */
export interface Blades { at: number; to: 0 | 1; users: Map<object, 0 | 1> }
export const blades = (): Blades => ({ at: 0, to: 0, users: new Map() });
/** Asks for a way. True when the blades lie right, and nobody can move them. */
export function ask(b: Blades, who: object, way: 0 | 1): boolean {
  for (const [u, w] of b.users) if (u !== who && w !== way) return false;
  b.users.set(who, way);
  b.to = way;
  return b.at === way;
}
export function throwOver(b: Blades, dt: number) { b.at = b.to ? Math.min(1, b.at + dt / THROW) : Math.max(0, b.at - dt / THROW); }

/** The IC, as the shunter sees it. third is true while it has three coaches. */
export interface Patient { state: string; door: number; wait: number; long: number; third: boolean }
// The shunter's middle along the siding: at the IC's rear, and in the siding behind the coach.
const MEET = REAR - ROUTES.siding.x0 + GAP + HALF, HOLD = PARK + THIRD;
/** From the shunter's middle to the middle of its coach. */
export const BEHIND = HALF + GAP + COACH / 2;
// Top speeds, alone and with the coach, and the speed at the last touch. PULL is its pull and its brakes.
const ALONE = 2.5, LOADED = 1.5, TOUCH = 0.35, PULL = 0.3;
// The seconds to couple, and the least seconds that the IC still stands after that.
const COUPLE = 7, STAY = 14;
// The IC may go when the shunter is this far off.
const OFF = 4;

type Task = { blades: 0 | 1 } | { to: number; top: number } | { rest: number; then: () => void };
/** The shunter. s is its middle along the siding's way, from the switch, and v its speed. coach is true while it holds the third coach. */
export function makeShunter(line: Blades, ic: Patient) {
  const me = { s: ic.third ? PARK : HOLD, v: 0, coach: !ic.third, busy: false, out: false };
  let tasks: Task[] = [], served = false, free = true, from = me.s;
  const swap = () => { ic.third = !ic.third; ic.long += ic.third ? THIRD : -THIRD; me.coach = !ic.third; };
  function begin() {
    const home = ic.third ? HOLD : PARK;
    served = me.busy = true;
    free = false;
    from = me.s;
    tasks = [{ blades: 1 }, { rest: 2, then: () => {} }, { to: MEET, top: me.coach ? LOADED : ALONE }, { rest: COUPLE, then: swap }, { to: home, top: ic.third ? LOADED : ALONE }, { blades: 0 }];
  }
  /** Goes on to a place. True when it is there. */
  function drive(to: number, top: number, dt: number): boolean {
    const d = Math.abs(to - me.s), stop = to === MEET ? TOUCH : 0.05;
    me.v = Math.min(me.v + PULL * dt, top, Math.sqrt(stop * stop + 2 * PULL * Math.max(0, d - (to === MEET ? 1 : 0))));
    if (me.v * dt < d) { me.s += Math.sign(to - me.s) * me.v * dt; return false; }
    me.s = to;
    me.v = 0;
    return true;
  }
  function step(dt: number) {
    // The signal lets it out, and turns red behind its front.
    me.out = tasks.length === 5 || tasks.length === 4 && me.s > from - 1.5;
    if (ic.state !== 'stand') served = false;
    else if (!served && !tasks.length && ic.door === 1) begin();
    const t = tasks[0];
    if (!t) return;
    if ('blades' in t) {
      if (!ask(line, me, t.blades)) return hold();
      if (!t.blades) { line.users.delete(me); me.busy = false; }
      tasks.shift();
    } else if ('to' in t) {
      if (drive(t.to, t.top, dt)) tasks.shift();
      if (tasks.length < 3 && me.s > MEET + OFF) free = true;
    } else if ((t.rest -= dt) <= 0) { t.then(); tasks.shift(); }
    hold();
  }
  // The IC waits with open doors while the shunter works on it.
  function hold() { if (!free) ic.wait = Math.max(ic.wait, STAY); }
  return Object.assign(me, { step });
}
export type Shunter = ReturnType<typeof makeShunter>;
