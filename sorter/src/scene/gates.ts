// The two gate arms. A turned arm lies across the belt.
import { CylinderGeometry, Group, Mesh } from 'three';
import { GATE_SIDE, GATE_Z } from '../belts.ts';
import type { GateState } from '../belts.ts';
import { BELT_Y, block, mat, rod, scene } from './world.ts';
import { BELT_W } from './belt.ts';
import { bake } from './merge.ts';

const ARM = BELT_W * Math.SQRT2;
const SWING = Math.PI / 4;
// Spring rate and damping of the arm; reduced motion damps it fully.
export const SPRING = { rate: 28, damp: 0.45 };

const dark = mat(0x1d1f23, 0.55, 0.5);
const steel = mat(0xb9c0c7, 0.3, 0.9);
const rubberFace = mat(0x101113, 0.85);

export const GATES = ([0, 1] as const).map(g => {
  const side = GATE_SIDE[g];
  const paint = mat(0xf1ede2, 0.45, 0.15);
  const arm = new Group();
  // The pivot stands on the far wall, level with the gate.
  arm.position.set(-side * (BELT_W / 2), BELT_Y, GATE_Z[g]);
  const parts = new Group();
  parts.add(
    block(0.11, 0.26, ARM, paint, 0, 0.2, ARM / 2),
    // The pale top is what the high camera sees.
    block(0.15, 0.06, ARM, paint, 0, 0.36, ARM / 2),
    block(0.12, 0.08, ARM, rubberFace, 0, 0.07, ARM / 2),
    block(0.14, 0.37, 0.1, dark, 0, 0.2, ARM - 0.22),
    block(0.14, 0.37, 0.07, dark, 0, 0.2, ARM - 0.035),
    rod([0, -0.05, 0], [0, 0.45, 0], 0.15, dark),
    rod([0, 0.45, 0], [0, 0.5, 0], 0.115, steel),
  );
  for (let k = 0; k < 6; k++) {
    const a = k * Math.PI / 3;
    parts.add(rod([Math.cos(a) * 0.075, 0.5, Math.sin(a) * 0.075], [Math.cos(a) * 0.075, 0.525, Math.sin(a) * 0.075], 0.016, dark));
  }
  bake(parts, arm);
  // The actuator box sits under the pivot, outside the belt.
  const box = new Mesh(new CylinderGeometry(0.19, 0.19, 0.28, 20), dark);
  box.position.set(arm.position.x, BELT_Y - 0.2, GATE_Z[g]);
  box.castShadow = true;
  scene.add(arm, box);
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
  GATES.forEach((g, k) => g.paint.emissive.setHex(k === i ? 0x3a3220 : 0));
}
