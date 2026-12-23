import * as THREE from 'three';
import { game } from '../state.ts';
import { camera, ndcV, opts, ray } from '../main.ts';
export const VIEWS: Record<string, { label: string; y: number; z: number; hf: number }> = {
  bay: { label: 'Across the bay', y: 12, z: 0, hf: 0.64 },
  low: { label: 'On the water', y: 2.5, z: -420, hf: 0.7 },
  high: { label: 'Up high', y: 60, z: -150, hf: 0.5 },
};
// Comet styles; dark comets climb unseen and carry bigger shells.
export const COMETS = ['gold', 'gold', 'glitter', 'colour', 'dark', 'spin', 'crackle'];

// The slider maps 0 to 1 onto 300 to 1,500 m; far shells are larger.
export const shellDist = () => 300 + 1200 * opts.dist;
export const shellScale = () => 0.6 + 0.6 * opts.dist;
// Map a screen point onto the altitude band that keeps the burst in view.
export function burstPoint(ndc: THREE.Vector2, cal: number, out = new THREE.Vector3(), dist = shellDist()) {
  const d = dist, R = 50 * cal * shellScale();
  const at = (y: number) => {
    ray.setFromCamera(ndcV.set(ndc.x, y), camera);
    const t = (-d - camera.position.z) / ray.ray.direction.z;
    return ray.ray.origin.clone().addScaledVector(ray.ray.direction, t);
  };
  const top = at(0.92).y, lo = Math.max(R * 0.9, 50), hi = Math.max(lo, top - R * 1.1);
  const u = THREE.MathUtils.clamp((ndc.y - game.horizonNdc) / (0.92 - game.horizonNdc), 0, 1);
  const pt = at(Math.max(ndc.y, game.horizonNdc + 0.02));
  return out.set(pt.x, lo + (hi - lo) * u, -d);
}
