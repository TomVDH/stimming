import { Color, InstancedMesh, MeshStandardMaterial, Object3D, SphereGeometry } from 'three/webgpu';
import { POT, soupR } from './stage.ts';

// The old soup stays on the iron when fresh broth replaces it.
export function createResidue() {
  const mesh = new InstancedMesh(new SphereGeometry(1, 12, 8), new MeshStandardMaterial({ roughness: 0.31 }), 180);
  const pose = new Object3D(), stain = new Color(), crumb = new Color();
  mesh.layers.set(2);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.setColorAt(0, stain);
  let age = 0, thick = 0, count = 0;
  function dab(angle: number, y: number, width: number, height: number, colour: Color) {
    const r = soupR(y);
    pose.position.set(Math.sin(angle) * r, y, Math.cos(angle) * r);
    pose.rotation.set(-Math.atan((y - POT.BCY) / r), angle, 0, 'YXZ');
    pose.scale.set(width, height, width * 0.32);
    pose.updateMatrix();
    mesh.setMatrixAt(count, pose.matrix);
    mesh.setColorAt(count++, colour);
  }
  return {
    mesh,
    start(colour: number[], thickness: number) {
      age = 0;
      thick = thickness;
      stain.setRGB(colour[0], colour[1], colour[2]);
      crumb.copy(stain).multiplyScalar(0.45);
      mesh.visible = true;
    },
    update(dt: number) {
      if (!mesh.visible) return;
      age += dt;
      const fade = Math.min(1, age * 2, (9 - age) / 4);
      if (fade <= 0) { mesh.visible = false; return; }
      count = 0;
      for (let i = 0; i < 40; i++) {
        const a = 2.39996 * i + 0.13 * Math.sin(i * 37), seed = 0.5 + 0.5 * Math.cos(35.8 * i);
        const top = 0.025 + 0.083 * seed;
        const width = (0.005 + 0.013 * seed) * fade * (0.65 + thick);
        const run = Math.min(0.49, age * (0.055 + 0.19 * seed ** 3) / (1 + thick));
        dab(a, top - run * 0.28, width, run * 0.38 + width, stain);
        dab(a, top - run * 0.73, width * 0.66, run * 0.34 + width, stain);
        dab(a, top - run, width, width * 1.3, stain);
        dab(a + 0.035, top - 0.03, width * 0.65, width * 0.41, crumb);
        // A neighbouring bead meets the stream as it slides.
        if (i % 2) dab(a - 0.055 * Math.max(0, 1 - age / 2), top - run * 0.64, width * 0.7, width, stain);
      }
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    },
  };
}
