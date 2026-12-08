// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Dione: a bright ball of water ice, its leading face cratered and its trailing face darker and cut by bright ice cliffs.
// The ground is the USGS Cassini and Voyager mosaic, grey, tinted lightly in code.
// Longitude 0 faces Jupiter at the map's centre; east runs right.
import { MeshStandardNodeMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture, type Vector3 } from 'three/webgpu';
import { bumpMap, cameraPosition, dot, float, max, mix, normalWorld, normalize, positionWorld, pow, smoothstep, texture, uniform, uv, vec3 } from 'three/tsl';

// The tint stops, sRGB 0 to 255: the darker ground, the mid grey, bright ice.
// After Cassini's true-colour discs, read by eye: Dione is near neutral.
const TINT: [number, number, number][] = [[98, 97, 93], [174, 173, 169], [240, 240, 238]];
const lin = (c: [number, number, number]) => c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
// Minnaert's k: 1 is Lambert; bright ice darkens a little less toward the limb.
const K = 0.9;
// The craters' relief: the map's fine detail stands in for height.
const RELIEF = 0.2;

export async function loadDioneMap(): Promise<Texture> {
  const map = await new TextureLoader().loadAsync('./maps/dione.webp');
  map.colorSpace = SRGBColorSpace;
  map.wrapS = RepeatWrapping;
  map.anisotropy = 8;
  return map;
}

export function dioneMaterial(map: Texture, sun: Vector3) {
  const k = uniform(K), relief = uniform(RELIEF);
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  // The map's grey, back in sRGB: the tint stops are set on it.
  const g = texture(map, uv()).r.pow(1 / 2.2);
  const [dark, mid, ice] = TINT.map(c => vec3(...lin(c)));
  // The darker ground leans slightly warm; the bright ice stays near white.
  const c = mix(mix(dark, mid, smoothstep(0.2, 0.5, g)), ice, smoothstep(0.5, 0.85, g));
  // Lambert's diffuse times (mu0 mu)^(k - 1) gives Minnaert's law.
  const mu0 = max(dot(normalWorld, uniform(sun)), 0.03);
  const mu = max(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))), 0.03);
  material.colorNode = c.mul(pow(mu0.mul(mu), k.sub(1)));
  // Only the fine detail bumps: the map less a coarse level of itself.
  const fine = texture(map, uv()).r.sub(texture(map, uv(), 5).r);
  material.normalNode = bumpMap(fine, relief);
  return { material, k, relief };
}
