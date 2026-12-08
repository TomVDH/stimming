// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Triton: a young ball of nitrogen and water ice, pale pink toward the south, with dark streaks, cantaloupe terrain and no craters to speak of.
// The ground is the USGS Voyager 2 colour mosaic, its colour calmed and warmed toward the pink of Voyager's synthesized-colour mosaic.
// Voyager saw about 40 % of the moon, mostly the south: the north is filled in from the south's tones and detail.
// Longitude 0 faces Jupiter at the map's centre; east runs right.
import { MeshStandardNodeMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture, type Vector3 } from 'three/webgpu';
import { bumpMap, cameraPosition, dot, float, max, mix, normalWorld, normalize, positionWorld, pow, texture, uniform, uv, vec3 } from 'three/tsl';

// The pale pink the map's colour leans toward, sRGB 0 to 255.
// After Voyager's synthesized-colour global mosaic (PIA00317), read by eye.
const TINT: [number, number, number] = [208, 190, 182];
const lin = (c: [number, number, number]) => c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
// How far the map's own colour is pushed from grey, and how much of the tint stays.
const SAT = 0.55, WARM = 0.45;
// Minnaert's k: 1 is Lambert; bright nitrogen frost darkens a little less toward the limb.
const K = 0.95;
// The grooves' and craters' relief: the map's fine detail stands in for height.
const RELIEF = 0.25;

export async function loadTritonMap(): Promise<Texture> {
  const map = await new TextureLoader().loadAsync('./maps/triton.webp');
  map.colorSpace = SRGBColorSpace;
  map.wrapS = RepeatWrapping;
  map.anisotropy = 8;
  return map;
}

export function tritonMaterial(map: Texture, sun: Vector3) {
  const k = uniform(K), relief = uniform(RELIEF);
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  const rgb = texture(map, uv()).rgb;
  const grey = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
  // The colour, pushed a little from its grey, then leaned toward the warm tint.
  const pushed = max(mix(vec3(grey), rgb, float(SAT)), vec3(0));
  const c = mix(pushed, pushed.mul(vec3(...lin(TINT)).div(0.52)), float(WARM));
  // Lambert's diffuse times (mu0 mu)^(k - 1) gives Minnaert's law.
  const mu0 = max(dot(normalWorld, uniform(sun)), 0.03);
  const mu = max(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))), 0.03);
  material.colorNode = c.mul(pow(mu0.mul(mu), k.sub(1)));
  // Only the fine detail bumps: the map less a coarse level of itself.
  const fine = texture(map, uv()).g.sub(texture(map, uv(), 5).g);
  material.normalNode = bumpMap(fine, relief);
  return { material, k, relief };
}
