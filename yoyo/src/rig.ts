// Joins the physics to the scene: the hand, the string and the yo-yo.
import { Vector3 } from 'three';
import { reduced } from '../../shared/stim.js';
import { body, turn } from './scene/body.ts';
import { hand, LOOP, stretch } from './scene/hand.ts';
import { atRest, GRIP, kick, makeYoyo, reset, step } from './yoyo.ts';

// The hand stays in this band, so a full string stays in view.
const REST = { x: 0, y: 0.36 };
const BAND = { lo: 0.27, hi: 0.42 };
// Fixed physics steps for each second.
const HZ = 240;

export const rig = { yoyo: makeYoyo(), target: { ...REST }, halfWidth: 0.8 };
const at = { ...REST };
let vx = 0;
const from = new Vector3();
const to = new Vector3();

export function setTarget(x: number, y: number) {
  const side = Math.max(0, rig.halfWidth - 0.1);
  rig.target.x = Math.max(-side, Math.min(side, x));
  rig.target.y = Math.max(BAND.lo, Math.min(BAND.hi, y));
}

export function stepRig(dt: number) {
  const k = 1 - Math.exp(-dt * 35);
  const x0 = at.x;
  at.x += (rig.target.x - at.x) * k;
  at.y += (rig.target.y - at.y) * k;
  const v = (at.x - x0) / Math.max(dt, 1e-3);
  // Reduced motion softens the swing and settles it sooner.
  kick(rig.yoyo, (v - vx) * (reduced() ? 0.35 : 1));
  vx = v;
  const damp = reduced() ? 2.5 : 0.7;
  const n = Math.max(1, Math.ceil(dt * HZ));
  for (let i = 0; i < n; i++) step(rig.yoyo, dt / n, damp);
  turn(rig.yoyo.spin, dt);
}

// Places the parts from the current numbers.
export function pose() {
  const y = rig.yoyo;
  const len = GRIP + y.s;
  hand.position.set(at.x, at.y, 0);
  from.set(at.x + LOOP.x, at.y + LOOP.y, LOOP.z);
  to.set(at.x + Math.sin(y.swing) * len, at.y - Math.cos(y.swing) * len, 0);
  body.position.copy(to);
  stretch(from, to);
}

export const moving = () => !atRest(rig.yoyo) || Math.abs(rig.target.x - at.x) > 5e-4 || Math.abs(rig.target.y - at.y) > 5e-4 || Math.abs(vx) > 0.005;

export function resetRig() {
  reset(rig.yoyo);
  Object.assign(rig.target, REST);
  Object.assign(at, REST);
  vx = 0;
}
