// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Europa: bright water ice crossed by reddish-brown lines and mottled chaos.
// The ground is the USGS Voyager and Galileo mosaic, grey, tinted in code.
// Longitude 0 faces Jupiter at the map's centre; east runs right.
import { MeshStandardNodeMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture, type Vector3 } from 'three/webgpu';
import { bumpMap, cameraPosition, dot, float, max, mix, normalWorld, normalize, positionWorld, pow, smoothstep, texture, uniform, uv, vec3 } from 'three/tsl';

// The tint stops, sRGB 0 to 255: the lines' red-brown, the mottled tan, clean ice.
// After Galileo's true-colour discs (PIA19048), read by eye.
const TINT: [number, number, number][] = [[128, 84, 58], [204, 182, 156], [244, 240, 232]];
const lin = (c: [number, number, number]) => c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
// Minnaert's k: 1 is Lambert; bright ice darkens a little less toward the limb.
const K = 0.85;
// The ridges' relief: the map's fine detail stands in for height.
const RELIEF = 0.35;

export async function loadEuropaMap(): Promise<Texture> {
  const map = await new TextureLoader().loadAsync('./maps/europa.webp');
  map.colorSpace = SRGBColorSpace;
  map.wrapS = RepeatWrapping;
  map.anisotropy = 8;
  return map;
}

export function europaMaterial(map: Texture, sun: Vector3) {
  const k = uniform(K), relief = uniform(RELIEF);
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  // The map's grey, back in sRGB: the tint stops are set on it.
  const g = texture(map, uv()).r.pow(1 / 2.2);
  const [dark, tan, ice] = TINT.map(c => vec3(...lin(c)));
  // Dark lines and chaos lean red-brown; the plains stay near white.
  const c = mix(mix(dark, tan, smoothstep(0.35, 0.62, g)), ice, smoothstep(0.58, 0.82, g));
  // Lambert's diffuse times (mu0 mu)^(k - 1) gives Minnaert's law.
  const mu0 = max(dot(normalWorld, uniform(sun)), 0.03);
  const mu = max(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))), 0.03);
  material.colorNode = c.mul(pow(mu0.mul(mu), k.sub(1)));
  // Only the fine detail bumps: the map less a coarse level of itself.
  const fine = texture(map, uv()).r.sub(texture(map, uv(), 5).r);
  material.normalNode = bumpMap(fine, relief);
  return { material, k, relief };
}
