// Night catapult: the loaders and the curl noise, kept in plain JS.
// The pinned @types/three is 0.170: it has no curl noise or meshopt types.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { snoise, snoiseVec3 } from 'three/addons/tsl/math/curlNoise.js';

export const curl = { snoise, snoiseVec3 };

/**
 * Loads a meshopt glTF and gives its scene.
 * @param {string} url
 * @returns {Promise<import('three').Group>}
 */
export async function loadModel(url) {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(url);
  return gltf.scene;
}
