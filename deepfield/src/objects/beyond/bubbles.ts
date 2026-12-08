// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Threshold 11, the bubble multiverse: eternal inflation boils on outside our bubble.
// Other bubbles nucleate, grow and hold; one touched ours and left a bruise.
// Each bubble is a sprite; its wall is solved per pixel, as mirror.ts does.
import { float, vec2, vec3, vec4, uniform, uv, varying, instancedBufferAttribute, texture3D, sqrt, max, min, clamp, cos, sin, dot, fract, exp, abs, length, mix, step } from 'three/tsl';
import { AdditiveBlending, Group, InstancedBufferAttribute, Sprite, SpriteNodeMaterial, Vector3 } from 'three/webgpu';
import type { Ctx, Threshold } from '../beyond.ts';

// Bubbles that hold, and bubbles that nucleate over and over.
const HOLD = 46, BORN = 22;
// Our bubble's radius, in hall radii: the hall sits inside it.
const OURS = 1.3;
// The neighbour that touched ours: its radius, and how deep the two overlap.
const NB_R = 1.7, NB_IN = 0.32;
// The wall's depth, as a part of the radius.
const WALL = 0.035;
// The quad's half width, in bubble radii.
const Q = 1.04;
// One nucleation, in seconds.
const CYCLE = 26;

const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
const sq = (x) => x.mul(x);

function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function createBubbles({ S, basis, noise }: Ctx): Threshold {
  const { rt, u, d } = basis, rand = rng(11);
  // x and y run along the view; z runs away from the eye. All in hall radii.
  const at = (x: number, y: number, z: number) => rt.clone().multiplyScalar(x).addScaledVector(u, y).addScaledVector(d, -z).multiplyScalar(S);
  type B = { x: number; y: number; z: number; r: number; kind: number; hue: number };
  const list: B[] = [{ x: 0, y: 0, z: 0, r: OURS, kind: 0, hue: 0.62 }];
  // The neighbour sits in the view's plane, so the bruise shows edge-on.
  const nbD = OURS + NB_R - NB_IN, nb = { x: 0.82 * nbD, y: 0.57 * nbD, z: 0, r: NB_R, kind: 1, hue: 0.08 };
  list.push(nb);
  const free = (x: number, y: number, z: number, r: number) => list.every(b => Math.hypot(b.x - x, b.y - y, b.z - z) > b.r + r + 0.15);
  for (let n = 0; list.length < 2 + HOLD && n < 8000; n++) {
    const r = 0.25 + 1.9 * Math.pow(rand(), 2.2), x = (rand() * 2 - 1) * 12, y = (rand() * 2 - 1) * 8.5, z = -1 + rand() * 8;
    if (free(x, y, z, r)) list.push({ x, y, z, r, kind: 1, hue: rand() });
  }
  for (let n = 0, k = 0; k < BORN && n < 8000; n++) {
    const r = 0.3 + 0.9 * rand(), x = (rand() * 2 - 1) * 11, y = (rand() * 2 - 1) * 7.5, z = rand() * 6;
    if (free(x, y, z, r)) { list.push({ x, y, z, r, kind: 2, hue: rand() }); k++; }
  }
  const A: number[] = [], Bv: number[] = [];
  for (const b of list) {
    const p = at(b.x, b.y, b.z), far = Math.hypot(b.x, b.y, b.z);
    A.push(p.x, p.y, p.z, b.r * S);
    // The last value: the fade at which the bubble shows; ours shows first.
    Bv.push(b.kind, b.hue, rand(), b.kind === 0 ? 0 : Math.min(0.6, 0.08 + far / 22));
  }
  const nbAt = at(nb.x, nb.y, nb.z);

  // nb: the neighbour's centre and radius on screen, in our radii.
  const U = { fade: uniform(0), t: uniform(0), px: uniform(0.001), nb: uniform(new Vector3(0.8, 0.56, NB_R / OURS)) };
  const a = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(A), 4));
  const b = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(Bv), 4));
  const kind = b.x, hue = b.y, ph = b.z;
  const isOurs = step(kind, 0.5), isBorn = step(1.5, kind);
  // A nucleating bubble grows fast, holds, then fades; the cycle repeats.
  const life = fract(U.t.div(CYCLE).add(ph));
  const g = float(1).sub(clamp(life.div(0.45), 0, 1));
  const grow = float(1).sub(g.mul(g).mul(g));
  const breathe = sin(U.t.mul(0.35).add(ph.mul(6.283))).mul(0.012).add(1);
  const rW = a.w.mul(mix(breathe, grow, isBorn));
  const alive = mix(float(1), sstep(1, 0.85, life), isBorn);
  // A new bubble's wall flashes as it nucleates.
  const flash = isBorn.mul(float(1).sub(sstep(0, 0.12, life))).mul(2.5).add(1);
  const shown = sstep(b.w, b.w.add(0.25), U.fade);
  const vL = varying(alive.mul(flash).mul(shown));
  const vH = varying(hue), vO = varying(isOurs);

  const mat = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  mat.positionNode = a.xyz;
  mat.scaleNode = rW.mul(2 * Q).mul(step(1e-4, alive.mul(shown)));
  mat.colorNode = (() => {
    const q = uv().sub(0.5).mul(2 * Q), b2 = dot(q, q);
    const half = sqrt(max(float(1).sub(b2), 0)), halfI = sqrt(max(float((1 - WALL) ** 2).sub(b2), 0));
    const shell = half.sub(halfI).div(WALL);
    // Thin film: the wall's colour turns with its slant.
    const film = cos(vec3(0, 2.1, 4.2).add(half.mul(5.5)).add(vH.mul(6.283))).mul(0.32).add(0.68);
    const wall = film.mul(shell.mul(0.010));
    // Inside: a faint foam of its own physics. Ours stays clear, so the hall shows.
    const foam = sstep(0.36, 0.62, texture3D(noise, vec3(q.mul(1.4), vH.mul(9.7))).level(0).b);
    const tint = cos(vec3(0, 2.1, 4.2).add(vH.mul(6.283))).mul(0.3).add(0.6);
    const fill = tint.mul(half.mul(0.004).add(foam.mul(half).mul(0.012))).mul(float(1).sub(vO));
    // The bruise: a warm seam where the neighbour's wall cut ours.
    const nl = max(length(U.nb.xy), 1e-3), nd = U.nb.xy.div(nl);
    const along = dot(q, nd), perp = dot(q, vec2(nd.y.negate(), nd.x));
    const ca = nl.mul(nl).add(1).sub(U.nb.z.mul(U.nb.z)).div(nl.mul(2));
    const ch = sqrt(max(float(1).sub(ca.mul(ca)), 0));
    const ends = sstep(ch, ch.mul(0.7), abs(perp));
    const off = along.sub(ca);
    const seam = exp(sq(off.div(0.035)).negate()).mul(0.10).add(exp(sq(off.div(0.18)).negate()).mul(0.03)).mul(ends);
    // The lens both bubbles share glows warm too.
    const lens = sstep(U.nb.z, U.nb.z.mul(0.96), length(q.sub(U.nb.xy))).mul(half).mul(0.02);
    // Slow waves spread from the bruise over our wall.
    const rr = length(q.sub(nd.mul(ca)));
    const waves = sin(rr.mul(18).sub(U.t.mul(1.2))).mul(0.5).add(0.5).mul(exp(rr.mul(-2.5))).mul(half).mul(0.008);
    const pulse = sin(U.t.mul(0.6)).mul(0.2).add(0.8);
    const bruise = vec3(1.0, 0.55, 0.3).mul(seam.mul(pulse).add(waves).add(lens)).mul(step(b2, 1)).mul(vO);
    return vec4(wall.add(fill).add(bruise).mul(vL).mul(U.fade), 1);
  })();
  const bubbles = new Sprite(mat);
  bubbles.count = list.length;
  bubbles.frustumCulled = false;
  bubbles.renderOrder = 2;

  // The sea: the inflating space between the bubbles, a dim boil.
  const seaMat = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  const back = at(0, 0, 8);
  seaMat.positionNode = vec3(back.x, back.y, back.z);
  seaMat.scaleNode = float(70 * S);
  seaMat.colorNode = (() => {
    const p = uv().sub(0.5);
    const c1 = texture3D(noise, vec3(p.mul(2.0).add(vec2(U.t.mul(0.003), 0)), U.t.mul(0.002))).level(0).a;
    const c2 = texture3D(noise, vec3(p.mul(5.1).sub(vec2(0, U.t.mul(0.004))), U.t.mul(0.003).add(0.5))).level(0).g;
    const boil = c1.mul(0.65).add(c2.mul(0.35));
    const edge = sstep(0.5, 0.2, length(p));
    const col = vec3(0.30, 0.22, 0.55).mul(sstep(0.35, 0.8, boil).mul(0.010).add(0.002)).mul(edge);
    return vec4(col.mul(U.fade), 1);
  })();
  const sea = new Sprite(seaMat);
  sea.frustumCulled = false;
  sea.renderOrder = 1;

  const group = new Group();
  group.add(sea, bubbles);
  const right = new Vector3(), up = new Vector3();
  // The neighbour's place on screen follows the camera, so the seam stays on the overlap.
  const frame = (cam) => {
    right.setFromMatrixColumn(cam.matrixWorld, 0);
    up.setFromMatrixColumn(cam.matrixWorld, 1);
    U.nb.value.set(nbAt.dot(right) / (OURS * S), nbAt.dot(up) / (OURS * S), NB_R / OURS);
  };
  return { id: 'bubbles', group, U, frame };
}
