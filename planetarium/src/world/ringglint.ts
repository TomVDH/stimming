// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The ring blocks' material: rough ice, with frost facets that glint in the Sun.
// Saturn's lit face lights them too: a wide source, toward the planet.
// Each facet is a small patch of the block's skin with its own tilt.
import { Color, InstancedBufferAttribute, MeshStandardNodeMaterial, Vector3 } from 'three/webgpu';
import { cameraPosition, dot, floor, fract, instancedBufferAttribute, max, normalWorld, normalize, positionGeometry, positionWorld, pow, reflect, sin, smoothstep, uniform, vec3 } from 'three/tsl';

// Facets per metre of a block's radius: each facet is about 12 cm.
const CELLS = 8;
// The share of facets that can glint.
const SHARE = 0.4;
// The glint's sharpness: a Phong power.
const SHARP = 250;
// A glint's light over a lit block's.
const GAIN = 80;

const hash3 = p => fract(sin(vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)))).mul(43758.5453));

// lit: each block's share of the Sun's light, 0 to 1.
// size: each block's radius in metres.
// shine: each block's Saturn light, its albedo times the light through the layer.
export function makeGlintMaterial(sun: Vector3, lit: InstancedBufferAttribute, size: InstancedBufferAttribute, shine: InstancedBufferAttribute) {
  const toSun = uniform(sun.clone().normalize());
  // The way to Saturn's centre, and its light's colour and strength.
  const toSat = uniform(new Vector3(1, 0, 0)), satLight = uniform(new Color(0, 0, 0));
  const share = instancedBufferAttribute(lit, 'float');
  const cell = floor(positionGeometry.mul(instancedBufferAttribute(size, 'float').mul(CELLS)));
  const h = hash3(cell);
  // The facet's tilt off the block's normal.
  const n = normalize(normalWorld.add(h.sub(0.5).mul(1.2)));
  const eye = normalize(cameraPosition.sub(positionWorld));
  const spec = pow(max(dot(reflect(toSun.negate(), n), eye), 0), SHARP);
  // Only some facets are smooth enough to glint.
  const on = smoothstep(1 - SHARE, 1 - SHARE + 0.02, fract(h.x.mul(7.13).add(h.y)));
  const material = new MeshStandardNodeMaterial({ roughness: 0.95, metalness: 0 });
  // A disc 55 degrees wide: its light wraps round past the block's terminator.
  const wrap = dot(normalWorld, toSat).mul(0.7).add(0.3).max(0);
  const planet = satLight.mul(instancedBufferAttribute(shine, 'float')).mul(wrap);
  material.emissiveNode = vec3(spec.mul(on).mul(share).mul(GAIN)).add(planet);
  return {
    material,
    // dir: the way to Saturn in the scene; light: its colour times its strength.
    saturn(dir: Vector3, r: number, g: number, b: number) { toSat.value.copy(dir); satLight.value.setRGB(r, g, b); },
  };
}
