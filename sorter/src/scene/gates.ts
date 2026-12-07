// The two gate arms. A turned arm lies across the belt.
import { CylinderGeometry, Group, Mesh } from 'three';
import { GATE_SIDE, GATE_Z } from '../belts.ts';
import type { GateState } from '../belts.ts';
import { BELT_Y, block, mat, scene } from './world.ts';
import { BELT_W } from './belt.ts';

const ARM = BELT_W * Math.SQRT2;
const SWING = Math.PI / 4;
// Spring rate and damping of the arm; reduced motion damps it fully.
export const SPRING = { rate: 28, damp: 0.45 };

export const GATES = ([0, 1] as const).map(g => {
  const side = GATE_SIDE[g];
  const paint = mat(0xe8e4da, 0.5, 0.1);
  const stripe = mat(0x1d1e22, 0.6, 0.2);
  const arm = new Group();
  // The pivot stands on the far rail, level with the gate.
  arm.position.set(-side * (BELT_W / 2), BELT_Y, GATE_Z[g]);
  arm.add(block(0.14, 0.34, ARM, paint, 0, 0.2, ARM / 2));
  // A dark band and a dark tip mark the free end.
  arm.add(block(0.15, 0.35, 0.1, stripe, 0, 0.2, ARM - 0.22), block(0.15, 0.35, 0.08, stripe, 0, 0.2, ARM - 0.04));
  const post = new Mesh(new CylinderGeometry(0.15, 0.17, 0.5, 20), stripe);
  post.position.y = 0.2;
  post.castShadow = true;
  const cap = new Mesh(new CylinderGeometry(0.09, 0.09, 0.06, 20), paint);
  cap.position.y = 0.48;
  arm.add(post, cap);
  scene.add(arm);
  // The point a tap aims at: the middle of the junction.
  return { arm, paint, side, angle: 0, vel: 0, goal: 0, at: { x: 0, z: GATE_Z[g] + BELT_W / 2 } };
});

export function setGates(states: readonly GateState[], now = false) {
  GATES.forEach((g, i) => {
    g.goal = states[i] === 'turn' ? SWING : 0;
    if (now) { g.angle = g.goal; g.vel = 0; g.arm.rotation.y = g.side * g.angle; }
  });
}
// Swings the arms and says if one still moves.
export function stepGates(dt: number, calm: boolean): boolean {
  let moving = false;
  const damp = calm ? 1 : SPRING.damp;
  const w = calm ? SPRING.rate * 0.6 : SPRING.rate;
  for (const g of GATES) {
    // Small substeps keep a stiff spring stable on slow frames.
    for (let i = 0; i < 4; i++) {
      g.vel += (w * w * (g.goal - g.angle) - 2 * damp * w * g.vel) * (dt / 4);
      g.angle += g.vel * (dt / 4);
    }
    if (Math.abs(g.goal - g.angle) < 1e-3 && Math.abs(g.vel) < 1e-2) { g.angle = g.goal; g.vel = 0; } else moving = true;
    g.arm.rotation.y = g.side * g.angle;
  }
  return moving;
}
export function lightGate(i: number) {
  GATES.forEach((g, k) => g.paint.emissive.setHex(k === i ? 0x332c1c : 0));
}
