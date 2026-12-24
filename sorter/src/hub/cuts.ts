// The hub's camera views. The frame logic is the hall's.
import type { PerspectiveCamera } from 'three';
import { cut, frame as still, HOLD, recut, SHOTS, type Shot } from '../hall/cuts.ts';
import { fall, falling, holdFall, hurry, SPOT } from './fall.ts';
import { catArea, catEye } from './cat.ts';
import { askWalk, GOALS, holdWalk, walk, walkEye, walking } from './walk.ts';
import { askSneeze, holdSneeze, sneezeArea, sneezeAt, sneezeEye, sneeze, sneezing } from './sneeze.ts';
import { askHouse, holdHouse, HOUSE, house, houseEye, housing } from './house.ts';
import { FEED, LOOP, LOOPS, supplyX } from './flow.ts';

const X = LOOPS[1] + LOOP.r;
// The first views follow a box from its door to its van; keys 1 to 9 pick them.
const HUB: Shot[] = [
  { id: 'wide', name: 'Whole hall', eye: [2, 31, 49], look: [2, 25, -51], drift: [10, 0, 0], lens: 66, fit: 58 },
  { id: 'docks', name: 'Inbound docks', eye: [-56.6, 6.4, -20], look: [-78, 1.5, -44], drift: [0, 0, -12], lens: 50, fit: 10 },
  { id: 'scan', name: 'Scan tunnel', eye: [supplyX(1) + 4.6, 5.5, FEED[1].turn - 0.5], look: [supplyX(1), 3.7, FEED[1].turn - 6.4], drift: [0, 0, -3], lens: 46, fit: 6 },
  { id: 'induct', name: 'Induction', eye: [supplyX(1) + 9, 8, 21], look: [X + 1, 3.2, -6], drift: [-3, -1, -4], lens: 46, fit: 10 },
  { id: 'loop', name: 'Along the loop', eye: [X - 1.1, 5.5, -22], look: [X, 3.2, -70], drift: [0, 0, -24], lens: 50, fit: 6 },
  { id: 'cat', name: 'Cat on a carrier', eye: [0, 0, 0], look: [0, 0, -1], drift: [0, 0, 0], lens: 36, fit: 0.62 },
  { id: 'chute', name: 'Chutes', eye: [X + 8.5, 4.4, -38], look: [X + 2.4, 1.9, -47], drift: [0, 0, -5], lens: 44, fit: 5 },
  { id: 'cages', name: 'Cages', eye: [15.9, 2.5, -36], look: [13.6, 0.8, -50], drift: [0, 0, -6], lens: 42, fit: 6 },
  { id: 'yard', name: 'Staging', eye: [51.2, 3.3, -103], look: [61, 1.7, -117], drift: [0, 0, -4], lens: 48, fit: 14 },
  { id: 'vans', name: 'Van lane', eye: [77, 5.2, -92], look: [65, 0.9, -112], drift: [0, 0, -10], lens: 48, fit: 14 },
  { id: 'drop', name: 'Line-haul drops', eye: [13.5, 5.2, -131], look: [12.9, -1.5, -146], drift: [0, 0, -5], lens: 44, fit: 6 },
  { id: 'lifts', name: 'Spiral lifts', eye: [-45, 17.5, -3], look: [-59.5, 10.5, 12], drift: [0, 0, -2], lens: 52, fit: 9 },
  { id: 'tiers', name: 'Upper tiers', eye: [-22, 26, 30], look: [-50, 11, -24], drift: [0, 0, -8], lens: 56, fit: 24 },
  { id: 'spiral', name: 'Spiral tower', eye: [-37, 21.5, -6], look: [-48, 12, -24], drift: [0, 0, -3], lens: 54, fit: 8 },
  { id: 'bridge', name: 'High bridge', eye: [30, 25, -34], look: [49, 14, -66], drift: [-4, 0, 0], lens: 54, fit: 14 },
  { id: 'abyss', name: 'From deck nine', eye: [-101, 128, -40], look: [20, 20, -190], drift: [0, 0, -30], lens: 58, fit: 90 },
  { id: 'core', name: 'The core', eye: [40, 58, -270], look: [2, 78, -470], drift: [-40, 10, 0], lens: 62, fit: 80 },
  { id: 'top', name: 'From above', eye: [2, 30, -16], look: [2, 0, -22], drift: [0, 0, -30], lens: 62, fit: 70 },
  { id: 'fall', name: 'Falling box', eye: [36, 4.5, -321], look: [SPOT.x, 7.5, SPOT.z + 3], drift: [0, 0, 0], lens: 55, fit: 12 },
  { id: 'walk', name: 'Box with legs', eye: [0, 0, 0], look: [0, 0, -1], drift: [0, 0, 0], lens: 50, fit: 3.4 },
  { id: 'sneeze', name: 'Sneezing box', eye: [0, 0, 0], look: [0, 0, -1], drift: [0, 0, 0], lens: 46, fit: 1.5 },
  { id: 'house', name: 'House-size box', eye: [0, 0, 0], look: [0, 0, -1], drift: [0, 0, 0], lens: 46, fit: 24, area: [-44, 44, HOUSE.z - 40, HOUSE.z + 48] },
];
// The hub and the hall never run on one page, so the hub takes the list.
SHOTS.splice(0, SHOTS.length, ...HUB);
export * from '../hall/cuts.ts';

// The last views belong to the events, in this order.
// near: it runs, or its box is on the way to its start.
const EVENTS = [{ on: falling, near: falling, ask: hurry, hold: holdFall },
  { on: walking, near: () => walking() || walk.phase === 'ride', ask: askWalk, hold: holdWalk },
  { on: sneezing, near: () => sneezing() || sneeze.phase === 'ride', ask: askSneeze, hold: holdSneeze },
  // A new view gets the box at once; a held one waits for the next.
  { on: housing, near: housing, ask: () => askHouse(cut.t < 1), hold: holdHouse }];
const FIRST = HUB.length - EVENTS.length, SHOT = HUB[FIRST], WALK = HUB[FIRST + 1], ACHOO = HUB[FIRST + 2], HOME = HUB[FIRST + 3], FOOT = SHOT.eye[1];
const PET = HUB.find(s => s.id === 'cat')!;
// Seconds: plain cuts after an event, and between two held events.
const REST = 20, APART = 12;
// Keeps the other events away from event i.
// Each gets its own wait, so no two start together.
const alone = (i: number) => EVENTS.forEach((e, j) => { if (j !== i) e.hold(REST + APART * (EVENTS.length - 1 - j)); });
/** Keeps every event away while a ride runs. */
export const holdEvents = () => alone(-1);
// The cut that an event broke into, the walk's chute, and the sneeze's loop.
let back = 0, goal = -1, loop = 0;
// The belt's metres, and the seconds of the cat's sleep.
const ride = { run: 0, t: 0 };
export const setRide = (run: number, t: number) => { ride.run = run; ride.t = t; };
/** True when the house-size box may start and stop the belts.
 * Small events count on a steady belt; clear() ends them. */
export function mayStop(calm: boolean, clear: () => void): boolean {
  const sees = cut.pick === HOME.id || (cut.pick === 'auto' && !calm), idle = house.phase === 'idle';
  // One second early, so no small event starts in the same frame.
  if (housing() || (sees && idle && house.wait <= 1)) alone(EVENTS.length - 1);
  const busy = () => fall.phase !== 'idle' || walk.phase !== 'idle' || sneeze.phase !== 'idle';
  if (cut.pick === HOME.id && idle && busy()) clear();
  return sees && !busy();
}
/** True when the picture changes as the house-size box starts. */
export const freshCut = () => cut.pick === 'auto' || cut.t < 1;
/** Sets the camera. An event takes over the cuts while it lasts, and its view follows the box. */
export function frame(camera: PerspectiveCamera, dt: number, calm: boolean): boolean {
  EVENTS.forEach((e, i) => { if (cut.pick === HUB[FIRST + i].id) e.ask(); });
  if (cut.pick === 'auto' && !calm) {
    EVENTS.forEach((e, i) => { if (e.near()) alone(i); });
    const here = cut.at - FIRST, on = EVENTS[here]?.on() ? here : EVENTS.findIndex(e => e.on());
    if (on >= 0) {
      if (here < 0) back = cut.at;
      cut.at = FIRST + on; cut.t = 0;
    } else if (here >= 0) { cut.at = (back + 1) % FIRST; cut.t = 0; }
    else if (cut.at === FIRST - 1 && cut.t + dt > HOLD) { cut.at = 0; cut.t = 0; }
  }
  const { x, y } = fall.pose, up = calm || fall.phase === 'idle' ? 0 : Math.max(0, y - 1.6);
  // The eye starts above the box, so the drop shows below it.
  SHOT.eye[1] = FOOT + 1.05 * up;
  SHOT.look[0] = !calm && (fall.box || up) ? x : SPOT.x; SHOT.look[1] = 7.5 + 0.957 * up;
  walkEye(calm, WALK.eye, WALK.look);
  // A walk on another loop is a new cut, so its shadows draw again.
  if (goal !== walk.goal) {
    goal = walk.goal;
    const { cx } = GOALS[goal];
    WALK.area = [cx - 34, cx + 34, -345, -225];
    if (SHOTS[cut.at] === WALK) recut();
  }
  sneezeEye(calm, ACHOO.eye, ACHOO.look);
  // A sneeze on the other loop is a new cut too.
  if (loop !== sneezeAt()) {
    loop = sneezeAt();
    ACHOO.area = sneezeArea();
    if (SHOTS[cut.at] === ACHOO) recut();
  }
  houseEye(calm, HOME.eye, HOME.look);
  // The cat's view goes with it, so its shadows draw again when it leaves their floor.
  catEye(calm, ride.run, ride.t, PET.eye, PET.look);
  const on = PET.area, z = PET.look[2], here = SHOTS[cut.at] === PET;
  if (!here || !on || z < on[2] + 20 || z > on[3] - 20) { PET.area = catArea(ride.run); if (here) recut(); }
  return still(camera, dt, calm);
}
