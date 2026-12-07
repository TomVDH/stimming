// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Io: sulphur plains, dark volcano spots, Pele's red ring.
// The ground is the USGS colour mosaic from Galileo and Voyager.
// Longitude 0 faces Jupiter along +x; the leading apex, 90° west, is +z.
import { MeshStandardNodeMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, type Vector3 } from 'three/webgpu';
import { cameraPosition, dot, max, normalWorld, normalize, positionWorld, pow, texture, uniform, uv, vec3 } from 'three/tsl';

// Minnaert's k: 1 is Lambert; Io's limb darkens a little less.
const K = 0.8;
// The map's brightness on the stage; Io is a little brighter than Jupiter.
const GAIN = 1.9;
// A colour gain per channel, toward Galileo's true-colour disc.
const TINT = [1, 1.16, 0.68];

export function makeIo(sun: Vector3) {
  const k = uniform(K), gain = uniform(GAIN), tint = uniform(vec3(...TINT));
  // The map's centre is longitude 0, the face toward Jupiter; east runs right.
  const map = new TextureLoader().load('./maps/io.webp');
  map.colorSpace = SRGBColorSpace;
  map.wrapS = RepeatWrapping;
  map.anisotropy = 8;
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  // Lambert's diffuse times (mu0 mu)^(k - 1) gives Minnaert's law.
  const mu0 = max(dot(normalWorld, uniform(sun)), 0.03);
  const mu = max(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))), 0.03);
  material.colorNode = texture(map, uv()).rgb.mul(tint).mul(gain).mul(pow(mu0.mul(mu), k.sub(1)));
  // QA reaches the uniforms through the material.
  material.userData.u = { k, gain, tint };
  return { material, u: { k, gain, tint }, dispose: () => { material.dispose(); map.dispose(); } };
}

export type Io = ReturnType<typeof makeIo>;
