import {
  CustomBlending, HalfFloatType, Mesh, MeshBasicMaterial, OneFactor, OneMinusSrcAlphaFactor,
  PlaneGeometry, RenderTarget, Vector2,
} from 'three/webgpu';
import type { PerspectiveCamera, Scene, WebGPURenderer } from 'three/webgpu';
import type { Galaxy } from '../objects/galaxy.ts';
import { FULL } from './zoom.ts';

// Only the diffuse volume needs a smaller target.
// Stars, the distant sky and events keep their original pixels.
export function volumeLayer(renderer: WebGPURenderer, scene: Scene, camera: PerspectiveCamera) {
  const target = new RenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  const size = new Vector2();
  const plane = new Mesh(new PlaneGeometry(2, 2), new MeshBasicMaterial({
    map: target.texture, depthTest: false, depthWrite: false, transparent: true,
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
  }));
  // WebGPURenderer puts the target's first row at the top.
  const uv = plane.geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  plane.visible = false;
  plane.frustumCulled = false;
  plane.renderOrder = 1;
  scene.add(plane);
  let disc: Galaxy | undefined, zoom = FULL, detail = 'std';

  return {
    set(galaxy: Galaxy | undefined, z: number, level: string) {
      disc = galaxy;
      zoom = z;
      detail = level;
    },
    draw() {
      const full = detail === 'high' || zoom >= FULL - 0.25;
      if (!disc?.mesh.visible || full) {
        if (disc) disc.U.steps.value = 48;
        renderer.render(scene, camera);
        return;
      }
      renderer.getDrawingBufferSize(size);
      const low = detail === 'low';
      const scale = Math.min(0.65, Math.sqrt((low ? 105000 : 220000) / (size.x * size.y)));
      target.setSize(Math.max(1, Math.round(size.x * scale)), Math.max(1, Math.round(size.y * scale)));
      disc.U.steps.value = low ? 14 : 20;
      const output = renderer.getRenderTarget();
      try {
        renderer.setRenderTarget(target);
        renderer.render(disc.mesh, camera);
      } finally {
        renderer.setRenderTarget(output);
      }
      // The near plane moves outward on narrow screens.
      const distance = camera.near * 2;
      plane.position.copy(camera.position);
      plane.quaternion.copy(camera.quaternion);
      plane.translateZ(-distance);
      plane.scale.set(distance / camera.projectionMatrix.elements[0], distance / camera.projectionMatrix.elements[5], 1);
      disc.mesh.visible = false;
      plane.visible = true;
      try {
        renderer.render(scene, camera);
      } finally {
        plane.visible = false;
        disc.mesh.visible = true;
      }
    },
  };
}
