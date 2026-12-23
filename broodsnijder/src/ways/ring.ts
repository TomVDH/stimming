/* ---------- the ring ---------- */
import * as THREE from 'three';
import { vars } from '../state.ts';
import { TOP } from '../values.ts';
import { showCard } from '../scene/cards.ts';
import { spawnSparks } from '../fx/sparks.ts';
export const AIM = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);
// The loaf's mark for the walk-on, and its perch on the top bar. It stands on end at both.
export const RING_MARK = new THREE.Vector3(1.3 + 0.117, 0.33, 0.9), RING_PERCH = new THREE.Vector3(0.117, TOP + 0.71 + 0.33, 0);

// A pyro jet: sparks shoot straight up from one spot.
export function jet(x: number, y: number, z: number, count: number) {
  const k = vars.sparks;
  for (let c = 0; c < count; c++) {
    const i = k.head;
    spawnSparks(1);
    k.life[i] = 0.5 + Math.random() * 0.7;
    k.p.set([x + (Math.random() - 0.5) * 0.04, y, z + (Math.random() - 0.5) * 0.04], i * 3);
    k.v.set([(Math.random() - 0.5) * 0.5, 1.8 + Math.random() * 1.6, (Math.random() - 0.5) * 0.5], i * 3);
  }
}
// Both corners of the deck fire.
export const pyro = (count: number) => { jet(-0.46, TOP, 0.42, count); jet(0.46, TOP, 0.42, count); };
// The count card: one huge numeral, with no freeze.
export function countCard(n: number) {
  showCard([String(n), ''], 'count');
}
