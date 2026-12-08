// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Mimas: a small, bright ball of water ice, saturated with craters and marked by one huge one, Herschel.
// The ground is the DLR Cassini mosaic, grey, tinted lightly in code. The mosaic carries its own sun: the baked shading is
// mostly taken out, and the craters' heights, rebuilt from it, make the bump, so the scene's sun shades them.
// Longitude 0 faces Saturn at the map's centre; east runs right.
import { MeshStandardNodeMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture, type Vector3 } from 'three/webgpu';
import { bumpMap, cameraPosition, dot, float, max, mix, normalWorld, normalize, positionWorld, pow, smoothstep, texture, uniform, uv, vec3 } from 'three/tsl';

// The tint stops, sRGB 0 to 255: the darker ground, the mid grey, bright ice.
// After Cassini's discs, read by eye: Mimas is near neutral, a hair cool.
const TINT: [number, number, number][] = [[104, 104, 103], [180, 180, 179], [242, 243, 244]];
const lin = (c: [number, number, number]) => c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
// Minnaert's k: 1 is Lambert; bright ice darkens a little less toward the limb.
const K = 0.9;
// The craters' relief, over the rebuilt heights; and how dark a crater floor goes under its rim.
const RELIEF = 2.2, CAVITY = 0.3;

export type MimasMaps = { colour: Texture; height: Texture };

export async function loadMimasMap(): Promise<MimasMaps> {
  const ld = new TextureLoader();
  const [colour, height] = await Promise.all(['mimas', 'mimas-height'].map(f => ld.loadAsync(`./maps/${f}.webp`)));
  colour.colorSpace = SRGBColorSpace;
  colour.wrapS = height.wrapS = RepeatWrapping;
  colour.anisotropy = height.anisotropy = 8;
  return { colour, height };
}

export function mimasMaterial(maps: MimasMaps, sun: Vector3) {
  const k = uniform(K), relief = uniform(RELIEF);
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  // The map's grey, back in sRGB: the tint stops are set on it.
  const g = texture(maps.colour, uv()).r.pow(1 / 2.2);
  const [dark, mid, ice] = TINT.map(c => vec3(...lin(c)));
    const c = mix(mix(dark, mid, smoothstep(0.2, 0.5, g)), ice, smoothstep(0.5, 0.85, g));
  // Lambert's diffuse times (mu0 mu)^(k - 1) gives Minnaert's law.
  const mu0 = max(dot(normalWorld, uniform(sun)), 0.03);
  const mu = max(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))), 0.03);
  // A crater floor sits lower than the ground round it: the heights less a coarse level of themselves.
  const h = texture(maps.height, uv()).r;
  const cavity = float(1).sub(smoothstep(0, 0.1, texture(maps.height, uv(), 4).r.sub(h)).mul(CAVITY));
  material.colorNode = c.mul(cavity).mul(pow(mu0.mul(mu), k.sub(1)));
  material.normalNode = bumpMap(h, relief);
  return { material, k, relief };
}
