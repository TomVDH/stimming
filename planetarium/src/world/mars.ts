// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Mars's surface: the Viking colour mosaic and MOLA's relief.
// The normal map comes from MOLA's heights; the toy doc says how.
import { MeshStandardNodeMaterial, SRGBColorSpace, TextureLoader, type Texture, type Vector3 } from 'three/webgpu';
import { cameraPosition, cos, dot, float, length, max, mix, mx_noise_float, normalMap, normalWorld, normalize, positionWorld, sin, smoothstep, texture, uniform, uv, vec3 } from 'three/tsl';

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

// The residual ice caps, as summer leaves them.
// North: water ice, about 1,100 km across, on the pole.
// South: CO2 ice, about 400 km across, 3° off the pole toward 315° E.
const DEG = Math.PI / 180;
const NORTH_CAP = { lat: 90, lon: 0, r: 9.5 };
const SOUTH_CAP = { lat: -87, lon: 315, r: 3.5 };
// Dusty ice, linear colour.
const ICE = vec3(0.62, 0.57, 0.5);

// Local dust storms, each about 1,000 to 1,500 km across.
// Acidalia's front at the cap edge, Utopia, and Solis Planum in the south.
const STORMS = [
  { lat: 56, lon: 330, r: 9 },
  { lat: 44, lon: 115, r: 6 },
  { lat: -26, lon: 268, r: 9 },
];
// Lifted dust, linear colour: paler and yellower than the ground.
const DUST = vec3(0.58, 0.4, 0.24);

// A unit vector from a latitude and longitude in degrees.
const dir = (lat: number, lon: number) =>
  vec3(Math.cos(lat * DEG) * Math.cos(lon * DEG), Math.cos(lat * DEG) * Math.sin(lon * DEG), Math.sin(lat * DEG));

// relief: 1 gives MOLA's true slopes.
export function marsMaterial(maps: MarsMaps, sun: Vector3) {
  const relief = uniform(1);
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  // Mars's dust darkens to the limb less than Lambert, more than the Moon.
  // Half Lommel-Seeliger gives about that; both cosines use the smooth sphere.
  const mu0 = max(dot(normalWorld, uniform(sun)), 0.02);
  const mu = max(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))), 0.02);
  // The point's latitude and east longitude from the map's UV; the map starts at 180° W.
  const lat = uv().y.sub(0.5).mul(Math.PI), lon = uv().x.mul(2 * Math.PI).sub(Math.PI);
  const p = vec3(cos(lat).mul(cos(lon)), cos(lat).mul(sin(lon)), sin(lat));
  // Noise frays the cap edges.
  const fray = mx_noise_float(p.mul(14)).mul(0.012).add(mx_noise_float(p.mul(40)).mul(0.005));
  const cap = (c: typeof NORTH_CAP) => {
    const d = dot(p, dir(c.lat, c.lon)).add(fray);
    return smoothstep(Math.cos((c.r + 0.8) * DEG), Math.cos((c.r - 0.8) * DEG), d);
  };
  // Steep trough walls shed their ice: MOLA's slope cuts the spirals.
  const n = texture(maps.normal).xy.mul(2).sub(1);
  const bare = smoothstep(0.2, 0.5, length(n));
  const ice = max(cap(NORTH_CAP), cap(SOUTH_CAP)).mul(float(1).sub(bare.mul(0.8)));
  // Each storm: a soft disc, broken into billows by two noise scales.
  const billow = mx_noise_float(p.mul(9)).mul(0.5).add(mx_noise_float(p.mul(27)).mul(0.25)).add(0.5);
  const storm = STORMS.map(s => {
    const d = dot(p, dir(s.lat, s.lon));
    return smoothstep(Math.cos(s.r * DEG), Math.cos(s.r * 0.3 * DEG), d);
  }).reduce((a, b) => max(a, b));
  const dust = storm.mul(billow).clamp(0, 1).mul(0.75);
  const ground = mix(mix(texture(maps.colour).rgb, ICE, ice), DUST, dust);
  material.colorNode = ground.mul(mix(float(1), float(2).div(mu0.add(mu)), 0.5));
  // The dust hides the relief under it.
  material.normalNode = normalMap(texture(maps.normal), relief.div(SLOPE_GAIN).mul(float(1).sub(dust)));
  return { material, relief };
}
