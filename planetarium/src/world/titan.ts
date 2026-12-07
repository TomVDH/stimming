// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Titan from outside: an orange haze hides the ground in visible light.
// The haze scatters by Minnaert's law, so its limb darkens less than Lambert's.
// In the near infrared the ground shows through: Cassini's 938 nm map.
import { MeshStandardNodeMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, type Vector3 } from 'three/webgpu';
import { cameraPosition, dot, max, mix, mx_fractal_noise_float, normalWorld, normalize, positionLocal, positionWorld, pow, smoothstep, texture, uniform, uv, vec3 } from 'three/tsl';

// The haze's colour by day, in linear light, after Cassini's true-colour discs.
const HAZE = [0.55, 0.27, 0.06];
// Minnaert's k: 1 is Lambert; 0.5 gives an even disc.
const K = 0.75;
// The ground's share through the haze, face on; the limb keeps only haze.
const DEPTH = 0.75;
// The map's mean is dark: the gain brings the ground near the haze's light.
const GAIN = 1.4;

export function makeTitan(sun: Vector3) {
  const k = uniform(K), bands = uniform(0.06), see = uniform(0), depth = uniform(DEPTH), gain = uniform(GAIN);
  // The map's centre is longitude 0, the face toward Saturn; east runs right.
  // Its alpha marks where Cassini saw the ground; elsewhere the haze stays.
  const map = new TextureLoader().load('./maps/titan.webp');
  map.colorSpace = SRGBColorSpace;
  map.wrapS = RepeatWrapping;
  const p = normalize(positionLocal);
  // Faint bands run along the latitudes; slow noise breaks them.
  const band = mx_fractal_noise_float(vec3(p.x.mul(0.6), p.y.mul(5), p.z.mul(0.6)), 3, 2, 0.5);
  const mu0 = max(dot(normalWorld, uniform(sun)), 0.03);
  const mu = max(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))), 0.03);
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  // Lambert's diffuse times (mu0 mu)^(k - 1) gives Minnaert's law.
  const haze = vec3(...HAZE).mul(band.mul(bands).add(1));
  // A slant path through the haze hides the ground toward the limb.
  const m = texture(map, uv());
  const clear = see.mul(depth).mul(smoothstep(0.15, 0.7, mu)).mul(m.a);
  const ground = vec3(m.r.mul(gain));
  material.colorNode = mix(haze, ground, clear).mul(pow(mu0.mul(mu), k.sub(1)));
  return {
    material, u: { k, bands, see, depth, gain },
    // The ground shows only in the near-infrared band.
    see: (band: string) => { see.value = band === 'nir' ? 1 : 0; },
    dispose: () => { material.dispose(); map.dispose(); },
  };
}

export type Titan = ReturnType<typeof makeTitan>;
