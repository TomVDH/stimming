// Load order: bear/rig runs first.
import './rig.ts';
import { reduced } from '../../../shared/stim.js';
import { DECOR } from '../setup.ts';
import { DX, LENGTH, WIDTH } from '../sim/bed.ts';
import { bed, field, sample, touch } from '../sim/solve.ts';
import type { YearState } from '../keeper/year.ts';
import { fish, startle } from '../fish/school.ts';
import type { Fish } from '../fish/school.ts';
import { groundAt } from '../world/ground.ts';
import { buildBear, pose } from './rig.ts';
import { setFocusOverride } from '../view/director.ts';

// The bear comes once a fall, after the first carcass, from the forest.
const rig = buildBear();
type Phase = 'away' | 'in' | 'wade' | 'take' | 'out';
let phase: Phase = 'away';
let visited = false;
let x = 0, z = 0, head = 0, stride = 0, timer = 0;
let home: [number, number] = [0, 0];
let prey: Fish | null = null;
// Walking speeds in metres per second; slower in the water.
const WALK = 0.9, WADE = 0.5;
// The bear waits this long after the first carcass before it comes.
const DELAY = 12;
let since = -1;

const ci = (zz: number): number => (zz + WIDTH / 2) / DX;
const cj = (xx: number): number => (xx + LENGTH / 2) / DX;
const depth = (xx: number, zz: number): number => (field.at >= 0 ? sample(field.h, ci(zz), cj(xx)) : 0);
const floor = (xx: number, zz: number): number => {
  const inGrid = Math.abs(zz) < WIDTH / 2 && Math.abs(xx) < LENGTH / 2;
  return inGrid ? sample(bed.z, ci(zz), cj(xx)) : groundAt(xx, zz);
};

// The visit's phase and place, for the Dev test hooks.
export const bearState = (): { phase: string; x: number; z: number } => ({ phase, x, z });

// Where the bear is, for the follow shot; null while it is away.
export const bearAt = (): [number, number] | null => (phase === 'wade' || phase === 'take' ? [x, z] : null);

setFocusOverride(bearAt);

// Walks toward a point; true on arrival.
function walkTo(tx: number, tz: number, speed: number, dt: number): boolean {
  const dx = tx - x, dz = tz - z, d = Math.hypot(dx, dz);
  if (d < 0.15) return true;
  const want = Math.atan2(dz, dx);
  head += Math.atan2(Math.sin(want - head), Math.cos(want - head)) * Math.min(1, dt * 2);
  const step = Math.min(d, speed * dt);
  x += Math.cos(head) * step;
  z += Math.sin(head) * step;
  stride += step * 4.2;
  return false;
}

let lastFoot = 0;
// dt: the simulated seconds since the last call.
export function stepBear(dt: number, s: YearState): void {
  if (dt <= 0) return;
  if (s.season !== 'fall') { visited = false; since = -1; if (phase !== 'away' && phase !== 'out') phase = 'out'; }
  if (phase === 'away') {
    rig.root.visible = false;
    if (!DECOR || visited || reduced() || s.season !== 'fall') return;
    const dead = fish.find(f => f.mode === 'dead');
    if (!dead) return;
    since = since < 0 ? 0 : since + dt;
    if (since < DELAY) return;
    // It comes out of the trees on the side of the carcass.
    prey = dead;
    const side = dead.z > 0 ? 1 : -1;
    home = [dead.x + 3, side * (WIDTH / 2 + 5)];
    x = home[0]; z = home[1];
    head = Math.atan2(dead.z - z, dead.x - x);
    phase = 'in';
    visited = true;
  }
  rig.root.visible = true;
  let amp = 1, headDown = 0;
  if (phase === 'in' || phase === 'wade') {
    if (!prey || prey.mode !== 'dead') {
      // Its carcass washed off: it takes the nearest other one, or leaves.
      prey = fish.find(f => f.mode === 'dead') ?? null;
      if (!prey) phase = 'out';
    }
    if (prey) {
      const wet = depth(x, z) > 0.05;
      phase = wet ? 'wade' : 'in';
      if (walkTo(prey.x, prey.z, wet ? WADE : WALK, dt)) { phase = 'take'; timer = 2.5; }
    }
  } else if (phase === 'take') {
    amp = 0; headDown = 1;
    timer -= dt;
    if (timer <= 0 && prey) {
      // The carcass goes with the bear into the forest.
      prey.mode = 'off';
      prey = null;
      rig.prey.visible = true;
      phase = 'out';
    }
  } else if (phase === 'out') {
    if (walkTo(home[0], home[1], WALK, dt)) {
      phase = 'away';
      rig.prey.visible = false;
      rig.root.visible = false;
      return;
    }
  }
  // Wading feet splash, and fish near it scatter.
  if (depth(x, z) > 0.05 && amp > 0 && Math.floor(stride / Math.PI) !== lastFoot) {
    lastFoot = Math.floor(stride / Math.PI);
    touch(ci(z + Math.sin(head) * 0.45) - 0.5, cj(x + Math.cos(head) * 0.45) - 0.5, 0.025);
    startle(x, z);
  }
  // It stands on the bed in the water, on the ground out of it.
  const y = floor(x, z);
  rig.root.position.set(x, y + 0.02, z);
  rig.root.rotation.y = -head;
  pose(rig, stride, amp, headDown);
}
