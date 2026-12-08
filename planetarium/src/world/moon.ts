// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The Moon's surface from NASA's CGI Moon Kit: LROC colour, LOLA relief.
// The normal map comes from LOLA's heights; the toy doc says how.
import { MeshStandardNodeMaterial, SRGBColorSpace, TextureLoader, type Texture, type Vector3 } from 'three/webgpu';
import { cameraPosition, dot, float, max, normalMap, normalWorld, normalize, positionWorld, texture, uniform } from 'three/tsl';

export type MoonMaps = { colour: Texture; normal: Texture };

export async function loadMoonMaps(): Promise<MoonMaps> {
  const ld = new TextureLoader();
  const [colour, normal] = await Promise.all(['moon-colour', 'moon-normal'].map(f => ld.loadAsync(`./maps/${f}.webp`)));
  colour.colorSpace = SRGBColorSpace;
  colour.anisotropy = normal.anisotropy = 8;
  return { colour, normal };
}

export function moonMaterial(maps: MoonMaps, sun: Vector3) {
  const relief = uniform(1);
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  // Dust scatters as Lommel-Seeliger, so the full Moon stays bright to its limb.
  // Lambert's diffuse times 2 / (mu0 + mu) gives it.
  // Both cosines use the smooth sphere's normal.
  const mu0 = max(dot(normalWorld, uniform(sun)), 0.02);
  const mu = max(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))), 0.02);
  material.colorNode = texture(maps.colour).rgb.mul(float(2).div(mu0.add(mu)));
  material.normalNode = normalMap(texture(maps.normal), relief);
  return { material, relief };
}
