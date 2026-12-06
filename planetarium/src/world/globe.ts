// A world as a grey test globe: its true shape, tilt and turn.
// The surfaces replace the grey in later steps.
import { Group, Mesh, MeshStandardNodeMaterial, Quaternion, SphereGeometry, Vector3 } from 'three/webgpu';
import { abs, float, fract, fwidth, max, smoothstep, uv, vec3 } from 'three/tsl';
import type { World } from './bodies.ts';

// The tilt leans this far round from the eye's side, in degrees.
// Saturn's rings then open about 20 degrees on the full view.
export const TILT_AZ = 40.5;

// A thin line on each whole step of v.
const lines = (v: ReturnType<typeof float>) => {
  const w = fwidth(v);
  return float(1).sub(smoothstep(w.mul(0.5), w.mul(1.5), abs(fract(v.sub(0.5)).sub(0.5))));
};

// Meridians every 30 degrees, parallels every 30 degrees.
const grid = max(lines(uv().x.mul(12)), lines(uv().y.mul(6)));

export type Globe = { group: Group; spin: Mesh; dispose(): void };

const geometry = new SphereGeometry(1, 160, 80);

export function makeGlobe(world: World): Globe {
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  material.colorNode = vec3(0.42).mul(float(1).sub(grid.mul(0.3)));
  const spin = new Mesh(geometry, material);
  spin.scale.set(1, world.flat, 1);
  // The axis stays fixed in space: tilted, then leaned round toward the eye.
  const e = world.tilt * Math.PI / 180, a = TILT_AZ * Math.PI / 180;
  const axis = new Vector3(Math.sin(e) * Math.sin(a), Math.cos(e), Math.sin(e) * Math.cos(a));
  const group = new Group();
  group.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), axis));
  group.add(spin);
  return { group, spin, dispose: () => material.dispose() };
}
