// Flying bits: slivers, shards or scraps flung when a thing breaks.
// They arc, bounce, lie flat, and a ram face over them presses them down.
import { InstancedMesh, Matrix4, Object3D, Quaternion, Vector3 } from 'three';
import type { BufferGeometry, Material } from 'three';
import { reduced } from '../../../shared/stim.js';

// Gravity in scene units a second squared, a little under true for a readable arc.
const G = 60;
interface Bit { p: Vector3; v: Vector3; q: Quaternion; w: Vector3; s: number; rest: boolean }

export interface Spray {
  // Where they come from, the outward push, and the speed range.
  from: () => Vector3;
  out: () => Vector3;
  speed: [number, number];
  size: [number, number];
}

export function makeBits(geo: BufferGeometry, mat: Material, max: number) {
  const mesh = new InstancedMesh(geo, mat, max);
  mesh.castShadow = true;
  mesh.count = 0;
  let bits: Bit[] = [];
  const m4 = new Matrix4(), dq = new Quaternion(), ax = new Vector3(), sc = new Vector3(), tmp = new Object3D();

  // Fling n bits; reduced motion flings none.
  function fling(n: number, s: Spray) {
    if (reduced()) return;
    for (let i = 0; i < n && bits.length < max; i++) {
      const sp = s.speed[0] + Math.random() * (s.speed[1] - s.speed[0]);
      bits.push({
        p: s.from(), v: s.out().multiplyScalar(sp),
        q: new Quaternion().setFromAxisAngle(new Vector3(Math.random(), Math.random(), Math.random()).normalize(), Math.random() * 6),
        w: new Vector3((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30),
        s: s.size[0] + Math.random() * (s.size[1] - s.size[0]), rest: false,
      });
    }
  }
  // One frame. face: the ram face height. Returns true while any fly.
  function step(dt: number, face: number) {
    let flying = false;
    for (const b of bits) {
      if (b.rest) {
        if (Math.abs(b.p.x) < 1.15 && Math.abs(b.p.z) < 0.6 && b.p.y > face) b.p.y = face;
        continue;
      }
      flying = true;
      b.v.y -= G * dt;
      b.p.addScaledVector(b.v, dt);
      dq.setFromAxisAngle(ax.copy(b.w).normalize(), b.w.length() * dt);
      b.q.premultiply(dq);
      // The bed top, or the floor off its edge.
      const onBed = Math.abs(b.p.x) < 1.6 && Math.abs(b.p.z) < 0.75;
      const ground = onBed ? 0.006 : -0.894;
      if (b.p.y < ground) {
        b.p.y = ground;
        b.v.y *= -0.25; b.v.x *= 0.5; b.v.z *= 0.5; b.w.multiplyScalar(0.4);
        // A slow bit lies down flat at a random heading.
        if (b.v.lengthSq() < 0.5) {
          b.rest = true;
          tmp.rotation.set(Math.PI / 2, 0, Math.random() * Math.PI * 2);
          b.q.copy(tmp.quaternion);
        }
      }
    }
    mesh.count = bits.length;
    bits.forEach((b, i) => mesh.setMatrixAt(i, m4.compose(b.p, b.q, sc.setScalar(b.s))));
    mesh.instanceMatrix.needsUpdate = true;
    return flying;
  }
  function clear() { bits = []; mesh.count = 0; }
  return { mesh, fling, step, clear };
}
