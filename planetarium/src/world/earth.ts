// Earth's surface: two months' colour, relief, sea glint and night lights.
// Maps: NASA Blue Marble Next Generation, Black Marble 2016, GEBCO relief.
import { MeshPhysicalNodeMaterial, SRGBColorSpace, TextureLoader, type Texture, type Vector3 } from 'three/webgpu';
import { bumpMap, dot, float, mix, normalWorld, smoothstep, texture, uniform, vec3 } from 'three/tsl';

export type EarthMaps = { jan: Texture; jul: Texture; night: Texture; relief: Texture };

// The relief map holds height in grey and land in alpha.
const FILES = ['earth-jan', 'earth-jul', 'earth-night', 'earth-relief'];

export async function loadEarthMaps(): Promise<EarthMaps> {
  const ld = new TextureLoader();
  const [jan, jul, night, relief] = await Promise.all(FILES.map(f => ld.loadAsync(`./maps/${f}.webp`)));
  jan.colorSpace = jul.colorSpace = SRGBColorSpace;
  for (const t of [jan, jul, night, relief]) t.anisotropy = 8;
  return { jan, jul, night, relief };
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
  material.colorNode = mix(texture(maps.jan).rgb, texture(maps.jul).rgb, season);
  // The sea is smooth and glints; the land is rough.
  material.roughnessNode = mix(glint, float(0.95), height.a);
  material.normalNode = bumpMap(height.r, relief);
  // City lights show past the terminator, in warm sodium light.
  const dark = smoothstep(0.04, -0.18, dot(normalWorld, uniform(sun)));
  const lights = smoothstep(0.05, 0.85, texture(maps.night).r);
  material.emissiveNode = vec3(1, 0.6, 0.28).mul(lights.mul(dark).mul(1.4));
  return { material, season, relief, glint };
}
