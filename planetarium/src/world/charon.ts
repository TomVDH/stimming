// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Charon: a grey ball of water ice, wide canyons across its middle, and a dark red cap at its north pole, Mordor Macula.
// The ground is the USGS New Horizons mosaic, grey, and its elevation model, which covers the middle only: the unseen south is filled in.
// Longitude 0 faces Pluto at the map's centre; east runs right.
import { MeshStandardNodeMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture, type Vector3 } from 'three/webgpu';
import { bumpMap, cameraPosition, dot, float, max, mix, normalWorld, normalize, positionLocal, positionWorld, pow, smoothstep, texture, uniform, uv, vec3 } from 'three/tsl';

// The tint stops, sRGB 0 to 255: the darker ground, the mid grey, bright ice.
// After New Horizons' enhanced-colour disc, read by eye: Charon is a warm mid grey.
const TINT: [number, number, number][] = [[92, 90, 88], [158, 155, 150], [226, 223, 218]];
// Mordor Macula's red, a share of the ground's own brightness, and the latitudes it fades in over (the sine of latitude).
const RED: [number, number, number] = [1, 0.4, 0.28], RED_SHARE = 1.25, RED_FROM = 0.5, RED_TO = 0.88;
const lin = (c: [number, number, number]) => c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
// Minnaert's k: 1 is Lambert; bright ice darkens a little less toward the limb.
const K = 0.9;
// The relief: the elevation model, with the map's fine detail over it. How dark a floor goes under its rim.
const RELIEF = 3, FINE = 0.6, CAVITY = 0.25;

export type CharonMaps = { colour: Texture; height: Texture };

export async function loadCharonMap(): Promise<CharonMaps> {
  const ld = new TextureLoader();
  const [colour, height] = await Promise.all(['charon', 'charon-height'].map(f => ld.loadAsync(`./maps/${f}.webp`)));
  colour.colorSpace = SRGBColorSpace;
  colour.wrapS = height.wrapS = RepeatWrapping;
  colour.anisotropy = height.anisotropy = 8;
  return { colour, height };
}

export function charonMaterial(maps: CharonMaps, sun: Vector3) {
  const k = uniform(K), relief = uniform(RELIEF);
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  const g = texture(maps.colour, uv()).r.pow(1 / 2.2);
  const [dark, mid, ice] = TINT.map(c => vec3(...lin(c)));
  const c0 = mix(mix(dark, mid, smoothstep(0.15, 0.45, g)), ice, smoothstep(0.45, 0.85, g));
  // The red cap keeps the ground's brightness and takes the red's hue.
  const lum = dot(c0, vec3(0.2126, 0.7152, 0.0722));
  const north = smoothstep(RED_FROM, RED_TO, normalize(positionLocal).y);
  const c = mix(c0, vec3(...lin(RED.map(v => v * 255) as [number, number, number])).mul(lum.mul(RED_SHARE)).div(0.35), north.mul(0.85));
  const mu0 = max(dot(normalWorld, uniform(sun)), 0.03);
  const mu = max(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))), 0.03);
  // A floor sits lower than the ground round it: the heights less a coarse level of themselves.
  const h = texture(maps.height, uv()).r;
  const cavity = float(1).sub(smoothstep(0, 0.1, texture(maps.height, uv(), 4).r.sub(h)).mul(CAVITY));
  material.colorNode = c.mul(cavity).mul(pow(mu0.mul(mu), k.sub(1)));
  const fine = texture(maps.colour, uv()).r.sub(texture(maps.colour, uv(), 5).r);
  material.normalNode = bumpMap(h.add(fine.mul(FINE)), relief);
  return { material, k, relief };
}
