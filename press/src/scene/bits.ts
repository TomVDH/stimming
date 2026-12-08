// Flying bits: slivers, shards or scraps flung when a thing breaks.
// They arc, bounce, lie flat, and a ram face over them presses them down.
import { InstancedMesh, Matrix4, Object3D, Quaternion, Vector3 } from 'three';
import type { BufferGeometry, Material } from 'three';
import { reduced } from '../../../shared/stim.js';

// Gravity in scene units a second squared, a little under true for a readable arc.
const G = 60;
interface Bit { p: Vector3; v: Vector3; q: Quaternion; w: Vector3; s: number; rest: boolean; flat: boolean; slide: number }

export interface Spray {
  // Where they come from, the outward push, and the speed range.
  from: () => Vector3;
  out: () => Vector3;
  speed: [number, number];
  size: [number, number];
  // keep: under reduced motion the bits lie on the bed at once.
  keep?: boolean;
  // flat: the bit flies level, barely turns, and keeps its heading.
  flat?: boolean;
  // slide: the bit skids on the ground, slowed at this rate in units a second squared.
  slide?: number;
}

// lift: the rest height over the ground, half the bit's thickness.
export function makeBits(geo: BufferGeometry, mat: Material, max: number, lift = 0.006) {
  const mesh = new InstancedMesh(geo, mat, max);
  mesh.castShadow = true;
  // The bits fly outside any bounds the mesh keeps.
  mesh.frustumCulled = false;
  mesh.count = 0;
  let bits: Bit[] = [];
  const m4 = new Matrix4(), dq = new Quaternion(), ax = new Vector3(), sc = new Vector3(), tmp = new Object3D();

  // Fling n bits. Reduced motion flings none, or lays kept bits down.
  function fling(n: number, s: Spray) {
    const still = reduced();
    if (still && !s.keep) return;
    for (let i = 0; i < n && bits.length < max; i++) {
      const sp = s.speed[0] + Math.random() * (s.speed[1] - s.speed[0]);
      const b: Bit = {
        p: s.from(), v: s.out().multiplyScalar(sp),
        q: new Quaternion().setFromAxisAngle(new Vector3(Math.random(), Math.random(), Math.random()).normalize(), Math.random() * 6),
        w: new Vector3((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30),
        s: s.size[0] + Math.random() * (s.size[1] - s.size[0]), rest: false, flat: !!s.flat, slide: s.slide ?? 0,
      };
      if (b.flat) {
        tmp.rotation.set(Math.PI / 2, 0, 0);
        b.q.copy(tmp.quaternion);
        b.w.multiplyScalar(0.03);
      }
      if (still) {
        b.p.addScaledVector(b.v, 0.04).setY(lift * b.s);
        lie(b);
      }
      bits.push(b);
    }
  }
  // A bit at rest lies flat at a random heading.
  function lie(b: Bit) {
    b.rest = true;
    if (b.flat) return;
    tmp.rotation.set(Math.PI / 2, 0, Math.random() * Math.PI * 2);
    b.q.copy(tmp.quaternion);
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
      const ground = (onBed ? 0 : -0.9) + lift * b.s;
      if (b.p.y < ground) {
        b.p.y = ground;
        b.v.y *= -0.25;
        if (b.slide) {
          // A sliding bit loses speed to friction, not at each bounce.
          const h = Math.hypot(b.v.x, b.v.z), k = Math.max(0, h - b.slide * dt) / (h || 1);
          b.v.x *= k; b.v.z *= k; b.w.multiplyScalar(0.9);
          if (h < 0.08 && Math.abs(b.v.y) < 0.3) lie(b);
          continue;
        }
        b.v.x *= 0.5; b.v.z *= 0.5; b.w.multiplyScalar(0.4);
        // A slow bit lies down flat at a random heading.
        if (b.v.lengthSq() < 0.5) lie(b);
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
