// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The cosmic web: galaxy points in clusters and along threads, with voids between.
// Knots join their nearest neighbours; each thread carries galaxies and a faint gas glow.
// The box repeats round the view, so the web has no edge.
import { float, vec3, vec4, uniform, uv, varying, instancedBufferAttribute, cameraPosition, exp, max, abs, clamp, floor, step, mix, dot } from 'three/tsl';
import { AdditiveBlending, Group, InstancedBufferAttribute, Sprite, SpriteNodeMaterial, Vector3 } from 'three/webgpu';
import type { Web } from '../objects.ts';

// Kinds: a cluster member, a thread galaxy, a field galaxy.
const MEMBER = 0, THREAD = 1, FIELD = 2;
// Knots in the box; each joins its three nearest.
const KNOTS = 1600, LINKS = 3;

const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };

function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export type WebView = { group: Group; U: Record<string, { value: unknown }>; fwd: Vector3; target: Vector3 };

export function createWeb(spec: Web, count: number, seed: number): WebView {
  const L = spec.L, rand = rng(seed);
  const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(2 * Math.PI * rand());
  const wrap = (v: number) => v - L * Math.floor(v / L + 0.5);
  // Knots with a power-law mass; the heaviest stands at the origin.
  const knots = Array.from({ length: KNOTS }, () => ({ p: [rand() * L, rand() * L, rand() * L], m: Math.pow(rand(), 3) }));
  knots.sort((a, b) => b.m - a.m);
  knots[0].m = 1.6;
  const o = knots[0].p.slice();
  for (const k of knots) k.p = k.p.map((v, j) => wrap(v - o[j]));
  // Each knot joins its nearest knots, the short way round the box.
  const delta = (a: number[], b: number[]) => [wrap(b[0] - a[0]), wrap(b[1] - a[1]), wrap(b[2] - a[2])];
  const edges = new Map<string, [number, number, number[]]>();
  knots.forEach((k, i) => {
    const near = knots.map((q, j) => { const d = delta(k.p, q.p); return { j, d, l: Math.hypot(d[0], d[1], d[2]) }; })
      .filter(e => e.j !== i).sort((a, b) => a.l - b.l).slice(0, LINKS);
    for (const e of near) edges.set(i < e.j ? `${i}:${e.j}` : `${e.j}:${i}`, [Math.min(i, e.j), Math.max(i, e.j), i < e.j ? e.d : e.d.map(v => -v)]);
  });
  const edgeList = [...edges.values()];
  const massSum = knots.reduce((s, k) => s + k.m, 0);

  const A = new Float32Array(count * 4), B = new Float32Array(count * 4);
  const put = (i: number, x: number, y: number, z: number, kind: number, lum: number) => {
    A.set([wrap(x), wrap(y), wrap(z), kind], i * 4);
    B.set([lum, rand(), rand(), 0], i * 4);
  };
  const nMember = Math.floor(count * 0.3), nThread = Math.floor(count * 0.62);
  let i = 0;
  // The heaviest knot is a rich cluster: the long lens frames it.
  for (; i < 1400; i++) {
    const s = 4 / Math.sqrt(Math.pow(rand(), -2 / 3) - 1 + 1e-3);
    const v = [gauss(), gauss(), gauss()], n = Math.hypot(...v);
    put(i, v[0] / n * Math.min(s, 18), v[1] / n * Math.min(s, 18), v[2] / n * Math.min(s, 18), MEMBER, Math.pow(rand(), 3));
  }
  // Other members fall by knot mass, in a Plummer ball.
  for (; i < nMember; i++) {
    let r = rand() * massSum, k = knots[0];
    for (const q of knots) { r -= q.m; if (r <= 0) { k = q; break; } }
    const a = 1.5 + 5 * k.m, s = a / Math.sqrt(Math.pow(rand(), -2 / 3) - 1 + 1e-3);
    const v = [gauss(), gauss(), gauss()], n = Math.hypot(...v), c = Math.min(s, a * 4);
    put(i, k.p[0] + v[0] / n * c, k.p[1] + v[1] / n * c, k.p[2] + v[2] / n * c, MEMBER, Math.pow(rand(), 3));
  }
  // Threads: galaxies along each link, thicker where they meet a knot.
  for (; i < nMember + nThread; i++) {
    const [a, , d] = edgeList[Math.floor(rand() * edgeList.length)], t = rand(), p = knots[a].p;
    const w = 2.5 + 5 * (1 - 4 * t * (1 - t));
    put(i, p[0] + d[0] * t + gauss() * w, p[1] + d[1] * t + gauss() * w, p[2] + d[2] * t + gauss() * w, THREAD, Math.pow(rand(), 4));
  }
  // A few galaxies stand alone in the voids and the walls.
  for (; i < count; i++) put(i, rand() * L, rand() * L, rand() * L, FIELD, Math.pow(rand(), 4));

  const target = new Vector3(), fwd = new Vector3(0, 0, -1);
  const U = {
    target: uniform(target), fwd: uniform(fwd), dist: uniform(1000), hw: uniform(300), px: uniform(0.001),
    fade: uniform(1), gain: uniform(1), glow: uniform(1),
  };
  const a = instancedBufferAttribute(new InstancedBufferAttribute(A, 4));
  const b = instancedBufferAttribute(new InstancedBufferAttribute(B, 4));
  // The box repeats round the point the camera looks at.
  const rel = a.xyz.sub(U.target);
  const pos = U.target.add(rel.sub(floor(rel.div(L).add(0.5)).mul(L)));
  const depth = max(dot(pos.sub(cameraPosition), U.fwd), 1e-3);
  // A slab round the aim point: nearer and farther galaxies fade, so the frame stays readable.
  const slab = sstep(U.hw.mul(1.0), U.hw.mul(0.5), abs(depth.sub(U.dist))).mul(step(U.dist.mul(0.2), depth));
  const kind = a.w, isM = step(kind, 0.5), isT = step(0.5, kind).mul(step(kind, 1.5));
  // Each galaxy dims as the frame widens, so the whole web keeps one light.
  const per = clamp(float(26).div(U.hw).pow(0.6), 0.035, 1.1);
  const lum = b.x;
  const tint = mix(mix(vec3(0.75, 0.82, 1.0), vec3(1.0, 0.9, 0.78), b.y), vec3(1.0, 0.78, 0.52), isM.mul(step(0.4, b.y)));
  const vCol = varying(tint.mul(lum.mul(2.2).add(0.3)).mul(per).mul(slab).mul(U.fade).mul(U.gain));

  const make = (scale, colour, order) => {
    const m = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
    m.sizeAttenuation = false;
    m.positionNode = pos;
    m.scaleNode = scale;
    m.colorNode = colour;
    const s = new Sprite(m);
    s.count = count;
    s.frustumCulled = false;
    s.renderOrder = order;
    return s;
  };
  // The galaxies: a pixel or two each, a little larger close in.
  const close = clamp(float(40).sub(U.hw).div(30), 0, 1).mul(1.2).add(1);
  const points = make(lum.mul(1.8).add(1.2).mul(close).mul(U.px).mul(step(1e-4, U.fade)), (() => {
    const d = uv().sub(0.5).length().mul(2), d2 = d.mul(d);
    return vec4(vCol, exp(d2.mul(-9)).add(exp(d2.mul(-2.2)).mul(0.1)));
  })(), 3);
  // The gas: a faint glow along the threads and in the knots, about 6 Mpc across.
  // Close in it thins away, so single galaxies show.
  const vGas = varying(vec3(0.55, 0.5, 0.95).mul(isT.add(isM.mul(0.6))).mul(slab).mul(U.fade).mul(U.glow).mul(clamp(U.hw.sub(25).div(120), 0, 1)).mul(0.012));
  const gas = make(float(6).div(depth).mul(step(1e-4, U.fade)), (() => {
    const d = uv().sub(0.5).length().mul(2);
    return vec4(vGas, exp(d.mul(d).mul(-3.5)));
  })(), 2);
  const group = new Group();
  group.add(gas, points);
  return { group, U, fwd, target };
}
