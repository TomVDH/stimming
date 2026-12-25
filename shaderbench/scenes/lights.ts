// The scene's lights as Film's lens takes them.
import { MathUtils, Raycaster, Vector3, type PerspectiveCamera } from 'three/webgpu';
import type { LabScene } from './types.js';

export type SeenLight = { at: [number, number]; k: number; col: [number, number, number]; r: number };

/** Gives the lights in or near the frame that nothing hides. */
export function makeLights(lab: LabScene, camera: PerspectiveCamera) {
  const d = new Vector3(), ray = new Raycaster();
  return (): SeenLight[] => Object.values(lab.lights()).flatMap(l => {
    if (l.level <= 0.01) return [];
    d.set(...l.at);
    if (!l.far) d.sub(camera.position);
    const m = d.length(), half = Math.tan(camera.fov * MathUtils.DEG2RAD / 2);
    ray.set(camera.position, d.divideScalar(m));
    const hit = ray.intersectObject(lab.group, true)[0];
    if (hit && (l.far || hit.distance < m - l.radius * 1.5)) return [];
    d.add(camera.position).project(camera);
    // The barrel shades a source as it leaves the frame.
    const cover = 1 - MathUtils.smoothstep(Math.max(Math.abs(d.x), Math.abs(d.y)), 1, 1.3);
    if (d.z > 1 || !cover) return [];
    return [{ at: [d.x / 2 + 0.5, d.y / 2 + 0.5] as [number, number], k: l.level * cover, col: [...l.colour] as [number, number, number], r: (l.far ? l.radius : l.radius / m) / (2 * half) }];
  });
}
