// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Callisto: the oldest, most cratered ground in the Solar System, dark with bright frost on crater rims.
// The ground is the USGS Voyager and Galileo mosaic, grey, tinted in code.
// Longitude 0 faces Jupiter at the map's centre; east runs right.
import { MeshStandardNodeMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture, type Vector3 } from 'three/webgpu';
import { bumpMap, cameraPosition, dot, float, max, mix, normalWorld, normalize, positionWorld, pow, smoothstep, texture, uniform, uv, vec3 } from 'three/tsl';

// The tint stops, sRGB 0 to 255: the dark ground's brown-grey, the mid grey, bright frost.
// After Galileo's true-colour disc (PIA03456), read by eye.
const TINT: [number, number, number][] = [[62, 54, 47], [118, 108, 98], [222, 221, 218]];
const lin = (c: [number, number, number]) => c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
// Minnaert's k: 1 is Lambert; dark, rough ground darkens a little less toward the limb.
const K = 0.8;
// The craters' relief: the map's fine detail stands in for height.
const RELIEF = 0.4;

export async function loadCallistoMap(): Promise<Texture> {
  const map = await new TextureLoader().loadAsync('./maps/callisto.webp');
  map.colorSpace = SRGBColorSpace;
  map.wrapS = RepeatWrapping;
  map.anisotropy = 8;
  return map;
}

export function callistoMaterial(map: Texture, sun: Vector3) {
  const k = uniform(K), relief = uniform(RELIEF);
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  // The map's grey, back in sRGB: the tint stops are set on it.
  const g = texture(map, uv()).r.pow(1 / 2.2);
  const [dark, mid, ice] = TINT.map(c => vec3(...lin(c)));
  // Dark ground leans brown; frost on crater rims and in Valhalla and Asgard stays near white.
  const c = mix(mix(dark, mid, smoothstep(0.1, 0.4, g)), ice, smoothstep(0.38, 0.8, g));
  // Lambert's diffuse times (mu0 mu)^(k - 1) gives Minnaert's law.
  const mu0 = max(dot(normalWorld, uniform(sun)), 0.03);
  const mu = max(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))), 0.03);
  material.colorNode = c.mul(pow(mu0.mul(mu), k.sub(1)));
  // Only the fine detail bumps: the map less a coarse level of itself.
  const fine = texture(map, uv()).r.sub(texture(map, uv(), 5).r);
  material.normalNode = bumpMap(fine, relief);
  return { material, k, relief };
}
