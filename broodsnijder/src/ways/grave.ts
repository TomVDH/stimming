/* ---------- the grave ---------- */
// Where the grave lies on the counter: front left, clear of the loaf's mark.
import * as THREE from 'three';
import { vars } from '../state.ts';
import { SOIL } from '../main.ts';
import { spawnCrumb } from '../fx/crumbs.ts';
export const GRAVE = new THREE.Vector3(-0.42, 0, 1.25);

export function puffAt(x: number, y: number, z: number, count: number, kick: number, tint: THREE.Color | null, spread = 0.4, big = 1) {
  const c = vars.crumbs;
  vars.puffTint = tint; vars.puffBig = big;
  for (let k = 0; k < count; k++) {
    const i = c.head;
    spawnCrumb(0, 1);
    c.p.set([x + (Math.random() - 0.5) * spread, y + Math.random() * 0.05, z + (Math.random() - 0.5) * spread], i * 3);
    c.v.set([(Math.random() - 0.5) * 0.7 * kick, (0.5 + Math.random()) * kick, (Math.random() - 0.5) * 0.7 * kick], i * 3);
  }
  vars.puffTint = null; vars.puffBig = 1;
}
// Throws earth up from the mound.
export const puffSoil = (count: number, kick: number) => puffAt(GRAVE.x, 0.07, GRAVE.z, count, kick, SOIL, 0.45);
