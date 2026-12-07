// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Titan from outside: an orange haze hides the ground in visible light.
// The haze scatters by Minnaert's law, so its limb darkens less than Lambert's.
import { MeshStandardNodeMaterial, type Vector3 } from 'three/webgpu';
import { cameraPosition, dot, max, mx_fractal_noise_float, normalWorld, normalize, positionLocal, positionWorld, pow, uniform, vec3 } from 'three/tsl';

// The haze's colour by day, in linear light, after Cassini's true-colour discs.
const HAZE = [0.55, 0.27, 0.06];
// Minnaert's k: 1 is Lambert; 0.5 gives an even disc.
const K = 0.75;

export function makeTitan(sun: Vector3) {
  const k = uniform(K), bands = uniform(0.06);
  const p = normalize(positionLocal);
  // Faint bands run along the latitudes; slow noise breaks them.
  const band = mx_fractal_noise_float(vec3(p.x.mul(0.6), p.y.mul(5), p.z.mul(0.6)), 3, 2, 0.5);
  const mu0 = max(dot(normalWorld, uniform(sun)), 0.03);
  const mu = max(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))), 0.03);
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  // Lambert's diffuse times (mu0 mu)^(k - 1) gives Minnaert's law.
  material.colorNode = vec3(...HAZE).mul(band.mul(bands).add(1)).mul(pow(mu0.mul(mu), k.sub(1)));
  return { material, u: { k, bands }, dispose: () => material.dispose() };
}

export type Titan = ReturnType<typeof makeTitan>;
