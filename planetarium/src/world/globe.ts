// A world as a globe: its true shape, tilt and turn.
// A world with no surface yet shows the grey test globe.
import { Group, Mesh, MeshStandardNodeMaterial, Quaternion, SphereGeometry, Vector3 } from 'three/webgpu';
import { abs, float, fract, fwidth, max, smoothstep, uv, vec3 } from 'three/tsl';
import { axisOf, type World } from './bodies.ts';

// A thin line on each whole step of v.
const lines = (v: ReturnType<typeof float>) => {
  const w = fwidth(v);
  return float(1).sub(smoothstep(w.mul(0.5), w.mul(1.5), abs(fract(v.sub(0.5)).sub(0.5))));
};

// Meridians every 30 degrees, parallels every 30 degrees.
const grid = max(lines(uv().x.mul(12)), lines(uv().y.mul(6)));

export type Globe = { group: Group; spin: Mesh; dress(surface: MeshStandardNodeMaterial): void; dispose(): void };

const geometry = new SphereGeometry(1, 160, 80);

export function makeGlobe(world: World, surface?: MeshStandardNodeMaterial): Globe {
  let material = surface ?? new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  if (!surface) material.colorNode = vec3(0.42).mul(float(1).sub(grid.mul(0.3)));
  const spin = new Mesh(geometry, material);
  spin.scale.set(1, world.flat, 1);
  // The axis stays fixed in space.
  const axis = new Vector3(...axisOf(world));
  const group = new Group();
  group.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), axis));
  group.add(spin);
  return {
    group, spin,
    // Puts the world's own surface on the grey globe, once its maps stand.
    dress(next) { material.dispose(); spin.material = material = next; },
    dispose: () => material.dispose(),
  };
}
