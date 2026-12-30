// Instanced meshes with a shared capacity, so equal materials share one shader.
// WGSL bakes the instance capacity into the matrix array size.
// Meshes of 512 or fewer instances all take 512; the draw count stays exact.
import * as THREE from 'three/webgpu';

export const INSTANCE_CAP = 512;

export function sharedInstances(geo: THREE.BufferGeometry, mat: THREE.Material, n: number) {
  const mesh = new THREE.InstancedMesh(geo, mat, n <= INSTANCE_CAP ? INSTANCE_CAP : n);
  mesh.count = n;
  return mesh;
}
