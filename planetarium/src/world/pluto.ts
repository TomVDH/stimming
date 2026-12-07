// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Pluto's surface: the New Horizons mosaic, grey, tinted in code.
// The toy doc says how the map is made.
import { MeshStandardNodeMaterial, SRGBColorSpace, TextureLoader, type Texture, type Vector3 } from 'three/webgpu';
import { cameraPosition, dot, float, max, mix, normalWorld, normalize, positionWorld, smoothstep, texture, uniform, vec3 } from 'three/tsl';

// The tint stops, sRGB 0 to 255: tholin red-brown, tan, nitrogen ice.
// After New Horizons' MVIC colour, read by eye.
const TINT: [number, number, number][] = [[72, 42, 30], [196, 156, 122], [246, 238, 226]];
const lin = (c: [number, number, number]) => c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });

export async function loadPlutoMap(): Promise<Texture> {
  const map = await new TextureLoader().loadAsync('./maps/pluto.webp');
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

export function plutoMaterial(map: Texture, sun: Vector3) {
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  // The map's grey, back in sRGB: the tint stops are set on it.
  const g = texture(map).r.pow(1 / 2.2);
  const [dark, tan, ice] = TINT.map(c => vec3(...lin(c)));
  // Tholins darken to red-brown; nitrogen ice stays near white.
  const c = mix(mix(dark, tan, smoothstep(0.08, 0.45, g)), ice, smoothstep(0.42, 0.78, g));
  // Frost and dust: half Lambert, half Lommel-Seeliger.
  const mu0 = max(dot(normalWorld, uniform(sun)), 0.02);
  const mu = max(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))), 0.02);
  material.colorNode = c.mul(mix(float(1), float(2).div(mu0.add(mu)), 0.5));
  return { material };
}
