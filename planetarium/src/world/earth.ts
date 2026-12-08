// Earth's surface: two months' colour, relief, sea glint, night lights, clouds and lightning.
// Maps: NASA Blue Marble Next Generation, Black Marble 2016, GEBCO relief, Blue Marble clouds.
import { MeshPhysicalNodeMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture, type Vector3 } from 'three/webgpu';
import { bumpMap, dot, float, mix, modelWorldMatrixInverse, mx_fractal_noise_float, normalWorld, normalize, positionLocal, smoothstep, texture, uniform, vec3, vec4 } from 'three/tsl';
import { makeClouds } from './clouds.ts';
import { makeEarthFlow } from './earthflow.ts';
import { makeStorms } from './storms.ts';

export type EarthMaps = { jan: Texture; jul: Texture; night: Texture; relief: Texture; clouds: Texture };

// The relief map holds height in grey and land in alpha.
const FILES = ['earth-jan', 'earth-jul', 'earth-night', 'earth-relief', 'earth-clouds'];

export async function loadEarthMaps(): Promise<EarthMaps> {
  const ld = new TextureLoader();
  const [jan, jul, night, relief, clouds] = await Promise.all(FILES.map(f => ld.loadAsync(`./maps/${f}.webp`)));
  // The cloud map is a photograph: its grey decodes to reflectance.
  jan.colorSpace = jul.colorSpace = clouds.colorSpace = SRGBColorSpace;
  // Cloud shadows can cross the date line.
  clouds.wrapS = RepeatWrapping;
  for (const t of [jan, jul, night, relief, clouds]) t.anisotropy = 8;
  return { jan, jul, night, relief, clouds };
}

// Mid-January gives 0 and mid-July gives 1, on a cosine.
export function seasonOf(d: Date): number {
  const day = (d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5;
  return 0.5 - 0.5 * Math.cos(2 * Math.PI * (day - 14) / 365.25);
}

export function earthMaterial(maps: EarthMaps, sun: Vector3) {
  const season = uniform(seasonOf(new Date())), relief = uniform(1), glint = uniform(0.25);
  // Water reflects 2 % head on.
  const material = new MeshPhysicalNodeMaterial({ metalness: 0, ior: 1.333 });
  const height = texture(maps.relief);
  // The shadows work in the globe's own space.
  // The winds move the clouds on Earth's own clock.
  const flow = makeEarthFlow(maps.clouds);
  const clouds = makeClouds(flow.cloud);
  const p = normalize(positionLocal), sunL = normalize(modelWorldMatrixInverse.mul(vec4(uniform(sun), 0)).xyz);
  const cover = clouds.cover(), shade = clouds.shadow(p, sunL);
  // A cloud passes 1 - R of the light, down to the ground and up again.
  const ground = mix(texture(maps.jan).rgb, texture(maps.jul).rgb, season).mul(float(1).sub(shade));
  material.colorNode = mix(ground.mul(float(1).sub(cover)), vec3(1), cover);
  // Wind roughens the sea in patches, so the glint is mottled.
  const wind = mx_fractal_noise_float(p.mul(24), 4).mul(1.4).add(1).clamp(0.45, 2);
  // The sea is smooth and glints; the land and the clouds are rough.
  material.roughnessNode = mix(mix(glint.mul(wind), float(0.95), height.a), float(1), cover);
  material.specularIntensityNode = float(1).sub(cover);
  material.normalNode = bumpMap(height.r, relief.mul(float(1).sub(cover)));
  // City lights show past the terminator, in warm sodium light; clouds hide them.
  const dark = smoothstep(0.04, -0.18, dot(normalWorld, uniform(sun)));
  const lights = smoothstep(0.05, 0.85, texture(maps.night).r);
  const city = vec3(1, 0.6, 0.28).mul(lights.mul(dark).mul(1.4).mul(float(1).sub(cover.mul(0.85))));
  // Lightning lights the night side's thick clouds.
  const storms = makeStorms(maps.relief, flow.cells);
  material.emissiveNode = city.add(storms.glow(p, cover).mul(dark));
  return { material, season, relief, glint, clouds, cover, storms, flow };
}
