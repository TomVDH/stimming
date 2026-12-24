// Guards for three r186 private APIs that free GPU buffers.
// A missing internal warns once; the caller then skips the free.
import type * as THREE from 'three/webgpu';

const warned = new Set();

export function warnOnce(msg: string) {
  if (warned.has(msg)) return;
  warned.add(msg);
  console.warn(`[emmerich] ${msg}`);
}

export const isMesh = (o: THREE.Object3D): o is THREE.Mesh<THREE.BufferGeometry, THREE.Material | THREE.Material[]> => 'isMesh' in o;
export const isSprite = (o: THREE.Object3D): o is THREE.Sprite => 'isSprite' in o;
export function disposeGeometry(o: THREE.Object3D) { if (isMesh(o)) o.geometry.dispose(); }
export function disposeMaterial(o: THREE.Object3D) { if (isMesh(o)) for (const m of [o.material].flat()) m.dispose(); }

// three reads emissiveNode on every node material; the typings name it on lit ones only.
export function setEmissive(mat: THREE.NodeMaterial, emissiveNode: THREE.Node) { Object.assign(mat, { emissiveNode }); }

// The private store that the guard below checks.
interface AttributeStore { _attributes?: { delete(attr: object): void } }

// Frees one buffer attribute through three r186's private attribute store.
export function freeBuffer(renderer: THREE.WebGPURenderer, attr: THREE.BufferAttribute | THREE.InterleavedBuffer | THREE.InterleavedBufferAttribute) {
  // The typings hide this private field.
  const store = (renderer as unknown as AttributeStore)?._attributes;
  if (!store) { warnOnce('three internals moved: renderer._attributes is gone; buffers wait for GC.'); return; }
  store.delete(attr);
}

// The typings leave the backend's own fields out.
interface Gpu {
  isWebGPUBackend?: boolean;
  device?: { queue: { onSubmittedWorkDone(): Promise<unknown> } };
}
export const gpuOf = (renderer: THREE.WebGPURenderer) => renderer.backend as Gpu;
