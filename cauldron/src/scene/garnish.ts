import { CatmullRomCurve3, InstancedMesh, MeshStandardMaterial, Object3D, SphereGeometry, TubeGeometry, Vector3 } from 'three/webgpu';
import type { Body, World } from '../sim/bodies.ts';

// Seeds and saffron drift with the surface without taking ingredient slots.
export function createGarnish(thread = false) {
  const capacity = 64;
  const geometry = thread ? new TubeGeometry(new CatmullRomCurve3([
    new Vector3(-1, 0, 0), new Vector3(-0.25, 0, 0.21), new Vector3(0.5, 0, -0.12), new Vector3(1, 0, 0.03),
  ]), 10, 0.074, 5) : new SphereGeometry(1, 8, 5);
  const mesh = new InstancedMesh(geometry,
    new MeshStandardMaterial({ color: thread ? 0xb83308 : 0xffd681, roughness: 0.32 }), capacity);
  mesh.count = 0;
  mesh.frustumCulled = false;
  const pose = new Object3D();
  const seeds: { x: number; z: number; a: number; age: number; life: number }[] = [];
  return {
    mesh,
    clear() { seeds.length = mesh.count = 0; },
    sprinkle(x: number, z: number) {
      if (seeds.length >= capacity) seeds.shift();
      seeds.push({ x, z, a: Math.random() * Math.PI * 2, age: 0, life: 8 + Math.random() * 6 });
    },
    release(b: Body) {
      const count = b.kind === 'chilli' ? 6 : 12;
      for (let i = 0; i < count; i++) {
        const a = b.yaw + i * Math.PI * 2 / count + Math.sin(i * 7) * 0.22;
        seeds.push({ x: b.x + Math.cos(a) * 0.083, z: b.z - Math.sin(a) * 0.083,
          a, age: 0, life: 3 + Math.random() * 5 });
      }
      if (seeds.length > capacity) seeds.splice(0, seeds.length - capacity);
    },
    step(dt: number, w: World) {
      if (w.reduced || w.draining) { this.clear(); return; }
      let n = 0;
      for (let i = seeds.length - 1; i >= 0; i--) {
        const s = seeds[i];
        s.age += dt;
        const [u, v] = w.flow(s.x, s.z);
        const speed = Math.exp(-s.age * 3.5) * (thread ? 0.38 : 0.74);
        s.x += (u + speed * Math.cos(s.a)) * dt;
        s.z += (v - speed * Math.sin(s.a)) * dt;
        if (s.age >= s.life || s.x * s.x + s.z * s.z > 0.95) { seeds.splice(i, 1); continue; }
        const x = s.x * w.rs, z = s.z * w.rs;
        pose.position.set(x, w.surfY(x, z) + 0.003 + 0.046 * Math.max(0, 1 - s.age * 3), z);
        pose.rotation.y = s.a + s.age * (thread ? 0.31 : 1.8);
        if (thread) pose.scale.setScalar(0.029 + 0.008 * Math.cos(s.a));
        else pose.scale.set(0.009, 0.0038, 0.005);
        pose.scale.multiplyScalar(Math.min(1, s.life - s.age));
        pose.updateMatrix();
        mesh.setMatrixAt(n++, pose.matrix);
      }
      mesh.count = n;
      if (n) mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
