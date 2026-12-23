import * as THREE from 'three';
import { bias, camera, mirrorCam, mirrorRT, renderer, scene } from '../main.ts';
export const texM = new THREE.Matrix4();
export const tgt = new THREE.Vector3(), fwd = new THREE.Vector3();

export function renderMirror() {
  camera.updateMatrixWorld();
  camera.getWorldDirection(fwd);
  tgt.copy(camera.position).add(fwd);
  mirrorCam.position.set(camera.position.x, -camera.position.y, camera.position.z);
  mirrorCam.up.set(0, -1, 0);
  mirrorCam.lookAt(tgt.x, -tgt.y, tgt.z);
  mirrorCam.fov = camera.fov; mirrorCam.aspect = camera.aspect;
  mirrorCam.near = camera.near; mirrorCam.far = camera.far;
  mirrorCam.updateProjectionMatrix();
  mirrorCam.updateMatrixWorld();
  texM.copy(bias).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
  renderer.setRenderTarget(mirrorRT);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(scene, mirrorCam);
  renderer.setRenderTarget(null);
}
