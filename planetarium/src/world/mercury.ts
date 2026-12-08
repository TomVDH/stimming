// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Mercury's surface: the MESSENGER colour mosaic, toned, and the DEM's relief.
// The toy doc says how both maps are made.
import { MeshStandardNodeMaterial, SRGBColorSpace, TextureLoader, type Texture, type Vector3 } from 'three/webgpu';
import { cameraPosition, dot, float, max, normalMap, normalWorld, normalize, positionWorld, texture, uniform } from 'three/tsl';

export type MercuryMaps = { colour: Texture; normal: Texture };

// The normal map stores the slopes this much steeper, for 8-bit precision.
export const SLOPE_GAIN = 8;

export async function loadMercuryMaps(): Promise<MercuryMaps> {
  const ld = new TextureLoader();
  const [colour, normal] = await Promise.all(['mercury-colour', 'mercury-normal'].map(f => ld.loadAsync(`./maps/${f}.webp`)));
  colour.colorSpace = SRGBColorSpace;
  colour.anisotropy = normal.anisotropy = 8;
  return { colour, normal };
}

// relief: 1 gives the DEM's true slopes.
export function mercuryMaterial(maps: MercuryMaps, sun: Vector3) {
  const relief = uniform(1);
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  // Bare regolith scatters as the Moon's does: Lommel-Seeliger.
  // Both cosines use the smooth sphere's normal.
  const mu0 = max(dot(normalWorld, uniform(sun)), 0.02);
  const mu = max(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))), 0.02);
  material.colorNode = texture(maps.colour).rgb.mul(float(2).div(mu0.add(mu)));
  material.normalNode = normalMap(texture(maps.normal), relief.div(SLOPE_GAIN));
  return { material, relief };
}
