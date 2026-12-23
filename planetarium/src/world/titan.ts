// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Titan from outside: an orange haze hides the ground in visible light.
// The haze scatters by Minnaert's law, so its limb darkens less than Lambert's.
// In the near infrared the ground shows through: Cassini's 938 nm map.
// The northern seas there catch the Sun's glint.
import { MeshStandardNodeMaterial, RepeatWrapping, SRGBColorSpace, Texture, type Vector3 } from 'three/webgpu';
import { cameraPosition, dot, exp, float, max, mix, mx_fractal_noise_float, normalWorld, normalize, positionLocal, positionWorld, pow, smoothstep, step, texture, uniform, uv, vec3 } from 'three/tsl';
import { fillMap } from './maps.ts';

// The haze's colour by day, in linear light, after Cassini's true-colour discs.
const HAZE = [0.55, 0.27, 0.06];
// Minnaert's k: 1 is Lambert; 0.5 gives an even disc.
const K = 0.75;
// The ground's share through the haze, face on; the limb keeps only haze.
const DEPTH = 0.75;
// The map's mean is dark: the gain brings the ground near the haze's light.
const GAIN = 1.4;
// The seas are methane and ethane, index about 1.28: Fresnel's F0.
const F0 = 0.015;
// The haze's depth at 938 nm, straight down; the glint crosses it twice.
const TAU = 0.25;
// The glint's peak, and the lobe's power: the Sun's small image.
const GLINT = 40, SHARP = 2000;
// The seas also mirror the bright haze round the Sun: a broad sheen.
const SHEEN = 0.3, WIDE = 30;

export function makeTitan(sun: Vector3) {
  const k = uniform(K), bands = uniform(0.06), see = uniform(0), depth = uniform(DEPTH), gain = uniform(GAIN);
  const glint = uniform(GLINT), sharp = uniform(SHARP), tau = uniform(TAU), sheen = uniform(SHEEN), wide = uniform(WIDE);
  // The map's centre is longitude 0, the face toward Saturn; east runs right.
  // Its alpha marks where Cassini saw the ground; elsewhere the haze stays.
  const map = new Texture();
  map.colorSpace = SRGBColorSpace;
  map.wrapS = RepeatWrapping;
  const p = normalize(positionLocal);
  // Faint bands run along the latitudes; slow noise breaks them.
  const band = mx_fractal_noise_float(vec3(p.x.mul(0.6), p.y.mul(5), p.z.mul(0.6)), 3, 2, 0.5);
  const l = uniform(sun), v = normalize(cameraPosition.sub(positionWorld));
  const mu0 = max(dot(normalWorld, l), 0.03);
  const mu = max(dot(normalWorld, v), 0.03);
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  // Lambert's diffuse times (mu0 mu)^(k - 1) gives Minnaert's law.
  const haze = vec3(...HAZE).mul(band.mul(bands).add(1));
  // A slant path through the haze hides the ground toward the limb.
  const m = texture(map, uv());
  const clear = see.mul(depth).mul(smoothstep(0.15, 0.7, mu)).mul(m.a);
  const ground = vec3(m.r.mul(gain));
  material.colorNode = mix(haze, ground, clear).mul(pow(mu0.mul(mu), k.sub(1)));
  // The seas lie past 58 degrees north, darker than the land round them.
  // A coarse level of the map keeps its grain out of the sea mask.
  const c = texture(map, uv(), 3);
  const sea = smoothstep(0.82, 0.88, p.y).mul(smoothstep(0.16, 0.25, c.r).oneMinus()).mul(c.a);
  // The Sun's image on a smooth sea, and the haze's aureole round it.
  const h = normalize(l.add(v)), nh = max(dot(normalWorld, h), 0);
  const lobe = pow(nh, sharp).add(pow(nh, wide).mul(sheen));
  // Schlick's Fresnel: the glint grows toward grazing light.
  const fresnel = mix(float(F0), float(1), pow(max(dot(v, h), 0).oneMinus(), 5));
  // The light crosses the haze down and back up.
  const through = exp(tau.negate().mul(float(1).div(mu0).add(float(1).div(mu))));
  const lit = step(0, dot(normalWorld, l));
  material.emissiveNode = vec3(see.mul(glint).mul(sea).mul(lobe).mul(fresnel).mul(through).mul(lit));
  return {
    material, u: { k, bands, see, depth, gain, glint, sharp, tau, sheen, wide },
    // Fills Cassini's map, on the first visit.
    load: () => fillMap(map, 'titan'),
    // The ground shows only in the near-infrared band.
    see: (band: string) => { see.value = band === 'nir' ? 1 : 0; },
    dispose: () => { material.dispose(); map.dispose(); },
  };
}

export type Titan = ReturnType<typeof makeTitan>;
