// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// An elliptical galaxy: a smooth old body, its globular clusters, its core point.
// It has no disc and no dust, so the body needs no bake.
// The light marches along each ray, with dense steps near the core.
// Stars and clusters drift on random orbits; each place is a function of time.
import {
  Fn, Loop, If, float, vec2, vec3, vec4, uniform, uv, varying, instancedBufferAttribute, positionWorld, cameraPosition, screenCoordinate,
  normalize, length, sqrt, exp, log, max, min, abs, clamp, fract, dot, cos, sin, cross, mix, step,
} from 'three/tsl';
import {
  AdditiveBlending, BackSide, CustomBlending, Group, InstancedBufferAttribute, Mesh, MeshBasicNodeMaterial, OneFactor, OneMinusSrcAlphaFactor,
  SphereGeometry, Sprite, SpriteNodeMaterial, Vector3,
} from 'three/webgpu';
import type { Data3DTexture } from 'three/webgpu';
import type { Ell } from '../objects.ts';
import { createJet, type JetPart } from './jet.ts';
import { createRing } from './ring.ts';

const TAU = Math.PI * 2;
// Steps along each ray.
const N = 40;
// Kinds: the core point, a globular cluster, a resolved star, a ring cluster.
const CORE = 0, GLOB = 1, STAR = 2, RING = 3;
// Linear light colours: the warm core, the paler outskirts, the clusters.
const C_CORE = vec3(1.0, 0.74, 0.5), C_OUT = vec3(0.95, 0.84, 0.72), C_GLOB = vec3(1.0, 0.86, 0.68);

const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };

// A seeded random source, so a galaxy draws the same clusters each visit.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export type Elliptical = { group: Group; U: Record<string, { value: number }>; fwd: Vector3; jet: JetPart | null };

export function createElliptical(e: Ell, count: number, seed: number, noise: Data3DTexture): Elliptical {
  const U = {
    // tau: the turn so far, in base turns. px: radians per pixel.
    tau: uniform(0), px: uniform(0.001),
    // zoomK: 0 at the full view, 1 at the long lens. fade: 0 past the full view.
    zoomK: uniform(0), fade: uniform(1), L: uniform(e.L), gcL: uniform(e.gcL),
    // expo: the view's exposure; it falls as the eye closes on the bright core.
    expo: uniform(1),
  };

  /* ---------- the body ---------- */
  const mat = new MeshBasicNodeMaterial({ side: BackSide, transparent: true, depthTest: false, depthWrite: false, fog: false });
  mat.blending = CustomBlending;
  mat.blendSrc = OneFactor;
  mat.blendDst = OneMinusSrcAlphaFactor;
  // A Hernquist body, softened at the centre, and a faint cD envelope.
  const rho = (m) => {
    const ms = sqrt(m.mul(m).add(e.core * e.core)).div(e.a);
    const hq = e.cored
      // A cored body: flat inside the core, a sharp edge past it.
      ? float(1).div(m.div(e.core).mul(m.div(e.core)).add(1).mul(m.div(e.a).add(1)).mul(m.div(e.a).add(1)))
      : float(1).div(ms.mul(ms.add(1)).mul(ms.add(1)).mul(ms.add(1)));
    const env = float(e.env.L).div(m.div(e.env.a).mul(m.div(e.env.a)).add(1).mul(sqrt(m.div(e.env.a).mul(m.div(e.env.a)).add(1))));
    return hq.add(env).mul(sstep(e.R, e.R * 0.75, m));
  };
  mat.fragmentNode = Fn(() => {
    // The body is flattened along y: the march runs in a frame where it is round.
    const sq = vec3(1, 1 / e.q, 1);
    const ro = cameraPosition.mul(sq), rd = normalize(positionWorld.sub(cameraPosition)).mul(sq);
    const rr = dot(rd, rd), tc = dot(ro, rd).negate().div(rr);
    const b = length(ro.add(rd.mul(tc))), k = sqrt(rr);
    // u runs along the ray from its closest point to the centre.
    const uMax = sqrt(max(float(e.R * e.R).sub(b.mul(b)), 0));
    const u0 = max(uMax.negate(), tc.negate().mul(k)), u1 = uMax;
    const L = float(0).toVar();
    If(u1.greaterThan(u0), () => {
      // u = bs sinh(s): steps crowd round the closest point, where the light peaks.
      const bs = max(b, e.core);
      // asinh by its odd form, so a far negative u keeps its precision.
      const asinh = (x) => log(abs(x).add(sqrt(x.mul(x).add(1)))).mul(step(0, x).mul(2).sub(1));
      const s0 = asinh(u0.div(bs)), s1 = asinh(u1.div(bs));
      const ds = s1.sub(s0).div(N);
      // K: interleaved gradient noise breaks step bands, as in galaxy.ts.
      const jq = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189));
      Loop(N, ({ i }) => {
        const s = s0.add(float(i).add(jq).mul(ds));
        const es = exp(s), u = bs.mul(es.sub(float(1).div(es))).mul(0.5);
        const du = bs.mul(es.add(float(1).div(es))).mul(0.5).mul(ds);
        L.addAssign(rho(sqrt(b.mul(b).add(u.mul(u)))).mul(du));
      });
    });
    // The core is warmer than the outskirts.
    const col = mix(C_CORE, C_OUT, sstep(0.2 * e.a, 3 * e.a, b));
    // The ray's length here is in the round frame; 1 / k returns it to kpc.
    const lum = L.div(k).mul(U.L).mul(U.expo);
    return vec4(col.mul(lum), 0);
  })();
  const mesh = new Mesh(new SphereGeometry(e.R, 48, 24), mat);
  mesh.scale.set(1, e.q, 1);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;

  /* ---------- the points ---------- */
  const rand = rng(seed);
  const A = new Float32Array(count * 4), B = new Float32Array(count * 4);
  // A point: its place at time 0, its kind, the axis it turns about, its light.
  const put = (i: number, p: number[], kind: number, lum: number, flat = false) => {
    // Ring clusters turn in the ring's plane.
    let ax = flat ? [0, 1, 0] : [rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1];
    const n = Math.hypot(...ax) || 1;
    ax = ax.map(v => v / n);
    A.set([p[0], p[1] * e.q, p[2], kind], i * 4);
    B.set([ax[0], ax[1], ax[2], lum], i * 4);
  };
  const dir = () => { const ct = 2 * rand() - 1, st = Math.sqrt(1 - ct * ct), ph = TAU * rand(); return [st * Math.cos(ph), ct, st * Math.sin(ph)]; };
  put(0, [0, 0, 0], CORE, 1);
  const nGc = Math.min(e.gc.n, Math.floor(count * 0.3));
  const nRing = e.ring ? Math.floor(count * 0.05) : 0;
  for (let i = 1; i < count; i++) {
    if (e.ring && i > count - nRing) {
      // Ring clusters crowd towards the ring's inner edge.
      const g = e.ring, r = g.r0 + (g.r1 - g.r0) * Math.pow(rand(), 1.6), ph = TAU * rand();
      const [ox, oz] = g.off ?? [0, 0];
      put(i, [ox + r * Math.cos(ph), (rand() - 0.5) * 0.3 / e.q, oz + r * Math.sin(ph)], RING, Math.pow(rand(), 3), true);
      continue;
    }
    const glob = i <= nGc;
    let r = 0;
    // Clusters follow a Plummer sphere; stars follow the Hernquist body.
    if (glob) do r = e.gc.a / Math.sqrt(Math.pow(rand(), -2 / 3) - 1); while (r > e.R);
    else do { const x = Math.sqrt(rand()); r = e.a * x / (1 - x); } while (r > e.R * 0.6);
    const d = dir();
    // Clusters: a log-normal spread of light. Stars: few bright, many faint.
    const lum = glob ? Math.exp(-0.5 + 0.6 * (rand() + rand() + rand() - 1.5)) : Math.pow(rand(), 6);
    put(i, [d[0] * r, d[1] * r, d[2] * r], glob ? GLOB : STAR, lum);
  }
  const a = instancedBufferAttribute(new InstancedBufferAttribute(A, 4));
  const bb = instancedBufferAttribute(new InstancedBufferAttribute(B, 4));
  const p0 = a.xyz, kind = a.w, ax = bb.xyz, lum = bb.w;
  const isC = step(kind, 0.5), isG = step(0.5, kind).mul(step(kind, 1.5)), isS = step(1.5, kind).mul(step(kind, 2.5)), isR = step(2.5, kind);
  // Each point turns about its own axis: a random orbit, flat speed past rt.
  const r = length(p0);
  const omK = e.rhl / (1 - Math.exp(-e.rhl / e.rt));
  const om = float(1).sub(exp(r.div(-e.rt))).div(max(r, 0.05)).mul(omK);
  const th = fract(om.mul(U.tau)).mul(TAU);
  // Rodrigues: p turns by th about ax.
  const pos = p0.mul(cos(th)).add(cross(ax, p0).mul(sin(th))).add(ax.mul(dot(ax, p0)).mul(float(1).sub(cos(th))));

  // Resolved stars show as the zoom closes in; the clusters and the core show at every stop.
  const showS = sstep(float(1).sub(U.zoomK.mul(0.95)), float(1.08).sub(U.zoomK.mul(0.95)), lum.mul(0.5).add(0.5));
  const bright = isC.mul(6 * (e.point ?? 1)).add(isG.mul(lum).mul(U.gcL).mul(0.9)).add(isS.mul(showS).mul(lum.mul(2).add(0.15)))
    .add(isR.mul(lum.mul(1.5).add(0.1)).mul(U.gcL));
  const tint = mix(mix(vec3(1.0, 0.88, 0.74), C_GLOB, isG), vec3(0.62, 0.76, 1.0), isR).mul(float(1).sub(isC)).add(vec3(1.0, 0.92, 0.82).mul(isC));
  const vCol = varying(tint.mul(bright).mul(U.fade.max(isC.mul(0.25))));

  const fwd = new Vector3(0, 0, -1);
  const pm = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  pm.sizeAttenuation = false;
  pm.positionNode = pos;
  // Points stay a pixel or two wide.
  const px = mix(float(1.3), float(2.6), min(lum, 1)).add(isC.mul(1.5)).mul(U.px);
  pm.scaleNode = px;
  pm.colorNode = (() => {
    const dd = uv().sub(0.5).length().mul(2), d2 = dd.mul(dd);
    return vec4(vCol, exp(d2.mul(-10)).add(exp(d2.mul(-2.5)).mul(0.12)));
  })();
  const points = new Sprite(pm);
  points.count = count;
  points.frustumCulled = false;
  points.renderOrder = 2;

  const group = new Group();
  group.add(mesh, points);
  const jet = e.jet ? createJet(e.view, e.jet, noise) : null;
  if (jet) group.add(jet.mesh);
  if (e.ring) group.add(createRing(e, e.ring, noise, U));
  return { group, U, fwd, jet };
}
