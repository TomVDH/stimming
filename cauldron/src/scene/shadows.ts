// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Toss shadows: a soft dark disc on the soup under each thing in flight.
// It grows and darkens as the thing comes down.
import { float, instancedBufferAttribute, length, positionGeometry, smoothstep, vec3 } from 'three/tsl';
import { CircleGeometry, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, MeshBasicNodeMaterial, Object3D } from 'three/webgpu';

const N = 16;

export function createShadows() {
  // Per disc: its darkness, 0 to 1.
  const dark = new Float32Array(N), aDark = new InstancedBufferAttribute(dark, 1);
  aDark.setUsage(DynamicDrawUsage);
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  m.colorNode = vec3(0.02, 0.012, 0.008);
  // A soft edge: full in the middle, gone at the rim.
  m.opacityNode = float(1).sub(smoothstep(0.25, 1, length(positionGeometry.xy))).mul(instancedBufferAttribute(aDark));
  const geo = new CircleGeometry(1, 28).rotateX(-Math.PI / 2);
  const mesh = new InstancedMesh(geo, m, N);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  const o = new Object3D();
  return {
    mesh,
    // things: in flight, each with its landing point, size and flight time 0 to 1.
    update(things: { x: number; y: number; z: number; r: number; t: number }[]) {
      let n = 0;
      for (const s of things) {
        if (n >= N || s.t <= 0) continue;
        const k = Math.min(s.t, 1);
        o.position.set(s.x, s.y + 0.004, s.z);
        o.scale.setScalar(s.r * (1.6 - 0.7 * k));
        o.updateMatrix();
        mesh.setMatrixAt(n, o.matrix);
        dark[n] = 0.55 * k * k;
        n++;
      }
      mesh.count = n;
      mesh.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = true;
      aDark.needsUpdate = true;
    },
    dispose() { geo.dispose(); m.dispose(); },
  };
}
