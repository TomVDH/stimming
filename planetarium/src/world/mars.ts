// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Mars's surface: the Viking colour mosaic and MOLA's relief.
// The normal map comes from MOLA's heights; the toy doc says how.
import { MeshStandardNodeMaterial, SRGBColorSpace, TextureLoader, type Texture, type Vector3 } from 'three/webgpu';
import { cameraPosition, dot, float, max, mix, normalMap, normalWorld, normalize, positionWorld, texture, uniform } from 'three/tsl';

export type MarsMaps = { colour: Texture; normal: Texture };

// The normal map stores the slopes this much steeper, for 8-bit precision.
export const SLOPE_GAIN = 8;

export async function loadMarsMaps(): Promise<MarsMaps> {
  const ld = new TextureLoader();
  const [colour, normal] = await Promise.all(['mars-colour', 'mars-normal'].map(f => ld.loadAsync(`./maps/${f}.webp`)));
  colour.colorSpace = SRGBColorSpace;
  colour.anisotropy = normal.anisotropy = 8;
  return { colour, normal };
}

// relief: 1 gives MOLA's true slopes.
export function marsMaterial(maps: MarsMaps, sun: Vector3) {
  const relief = uniform(1);
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  // Mars's dust darkens to the limb less than Lambert, more than the Moon.
  // Half Lommel-Seeliger gives about that; both cosines use the smooth sphere.
  const mu0 = max(dot(normalWorld, uniform(sun)), 0.02);
  const mu = max(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))), 0.02);
  material.colorNode = texture(maps.colour).rgb.mul(mix(float(1), float(2).div(mu0.add(mu)), 0.5));
  material.normalNode = normalMap(texture(maps.normal), relief.div(SLOPE_GAIN));
  return { material, relief };
}
