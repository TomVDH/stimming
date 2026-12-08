// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The hall of mirrors: a wraparound universe repeats our ball on every side.
// K: the dodecahedral space idea (Luminet, 2003) turns each copy by 36 degrees.
// Each copy is a sprite; its ball is solved per pixel, as edge.ts does.
import { float, vec2, vec3, vec4, uniform, uv, varying, instancedBufferAttribute, texture3D, sqrt, max, clamp, cos, sin, dot } from 'three/tsl';
import { AdditiveBlending, InstancedBufferAttribute, Quaternion, Sprite, SpriteNodeMaterial, Vector3 } from 'three/webgpu';
import type { Data3DTexture } from 'three/webgpu';
import { SKIN, FOAM, dipole, unit } from './edge.ts';

// Copies out to N cells each way across the view, and K layers behind.
const N = 8, K = 4;
// The lattice step, in ball radii.
const SPACE = 3;
// Each lattice step turns the copy by a tenth of a turn.
const TWIST = Math.PI / 5;
// Each layer behind keeps this part of the light of the layer before it.
const FOG = 0.42;
// The quad's half width, in ball radii.
const Q = 1.1;

const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// basis: the view's right, up and toward-the-eye axes. reach: the hall's radius in Mpc.
export type Mirror = { sprite: Sprite; U: Record<string, { value: number }>; basis: { rt: Vector3; u: Vector3; d: Vector3 }; reach: number };

// R: the ball's radius in Mpc. view: the object's view, in degrees, as main.ts reads it.
// The lattice lines up with that view, so the layers recede as in two facing mirrors.
export function createMirror(R: number, noise: Data3DTexture, view: { inc: number; pa: number; yaw: number }): Mirror {
  const ri = view.inc * Math.PI / 180;
  const d = new Vector3(0, Math.cos(ri), Math.sin(ri)), u = new Vector3(0, Math.sin(ri), -Math.cos(ri));
  const yq = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), view.yaw * Math.PI / 180);
  d.applyQuaternion(yq); u.applyQuaternion(yq);
  u.applyQuaternion(new Quaternion().setFromAxisAngle(d, view.pa * Math.PI / 180));
  const rt = new Vector3().crossVectors(u, d).normalize();
  const S = R * SPACE, A: number[] = [], B: number[] = [];
  for (let k = 0; k <= K; k++) for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    const r = Math.hypot(i, j);
    if ((!i && !j && !k) || r > N) continue;
    const p = rt.clone().multiplyScalar(i).addScaledVector(u, j).addScaledVector(d, -k).multiplyScalar(S);
    A.push(p.x, p.y, p.z, (i + j + k) * TWIST);
    B.push(ss(N, N - 2.5, r) * Math.pow(FOG, k), i, j, k);
  }
  const count = A.length / 4;
  const U = { fade: uniform(0) };
  const a = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(A), 4));
  const b = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(B), 4));
  const vK = varying(b.x.mul(U.fade));
  const vA = varying(a.w);
  const vC = varying(b.yzw);

  const mat = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  mat.positionNode = a.xyz;
  mat.scaleNode = float(2 * Q * R).mul(clamp(U.fade.mul(1e4), 0, 1));
  mat.colorNode = (() => {
    const q = uv().sub(0.5).mul(2 * Q), b2 = dot(q, q);
    const half = sqrt(max(float(1).sub(b2), 0));
    const halfI = sqrt(max(float((1 - SKIN) ** 2).sub(b2), 0));
    // The foam: one look through the middle, turned with the copy.
    const c = cos(vA), s = sin(vA);
    const p = vec3(q.x.mul(c).sub(q.y.mul(s)), q.x.mul(s).add(q.y.mul(c)), 0).mul(FOAM).add(vC.mul(0.371));
    const foam = sstep(0.36, 0.6, texture3D(noise, p).level(0).b);
    // A copy's inside glows at half our ball's, so each copy reads on its own.
    const web = vec3(0.62, 0.58, 0.86).mul(half.mul(0.007).add(foam.mul(half).mul(0.025)));
    const shell = half.sub(halfI).div(SKIN);
    const mottle = texture3D(noise, vec3(q, 0.5).mul(1.6).add(vC.mul(0.53))).level(0).a.mul(0.6).add(0.7);
    // The warm side shows the copy's turn.
    const skin = dipole(unit(q), vec2(cos(vA), sin(vA)), U.fade).mul(shell.mul(mottle).mul(0.018));
    return vec4(web.add(skin).mul(vK), 1);
  })();
  const sprite = new Sprite(mat);
  sprite.count = count;
  sprite.frustumCulled = false;
  sprite.renderOrder = 3;
  return { sprite, U, basis: { rt, u, d }, reach: N * S };
}
