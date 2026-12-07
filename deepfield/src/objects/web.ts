// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The cosmic web: galaxy points in clusters and along threads, with voids between.
// Knots join their nearest neighbours; each thread carries galaxies and a faint gas glow.
// The box repeats through all space, so the camera flies through the web in 3D.
// Far boxes draw a thinner share of points, by distance, and are turned and shifted at random.
// The web stops at the edge of the observable universe.
import { float, int, uint, ivec2, vec3, vec4, uniform, uv, varying, instanceIndex, textureLoad, cameraPosition, exp, max, min, clamp, floor, step, mix, dot, fract, sin, sqrt, length } from 'three/tsl';
import { AdditiveBlending, Box3, DataTexture, FloatType, Frustum, Group, Matrix4, NearestFilter, RGBAFormat, Sprite, SpriteNodeMaterial, Vector3 } from 'three/webgpu';
import type { PerspectiveCamera } from 'three/webgpu';
import type { Web } from '../objects.ts';

// Kinds: a cluster member, a thread galaxy, a field galaxy.
const MEMBER = 0, THREAD = 1, FIELD = 2;
// Knots in the box; each joins its three nearest.
const KNOTS = 1600, LINKS = 3;
// Each image walks the points with this stride, from its own start.
// The stride shares no factor with the counts, so each walk meets every point.
const STRIDE = 7919, SHIFT = 104729;
// Distance tiers: tier t keeps one point in 2^t.
const TIERS = 12;
// The images texture: this many a row.
const IW = 2048, IH = 16;
// A near galaxy brightens up to this many times a far one.
// Kept low: bright near galaxies bloom into hard blobs.
const NEAR_MAX = 1.5;
// The mean light per pixel the whole web gives.
// Kept low, so the gas glow carries the threads, as in the first web.
const MEAN = 0.014;
// Galaxies this far off, in Mpc, show at full redness.
const REDDEN = 15000;

const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };

function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// update: picks the boxes the camera sees and the light, once a frame.
export type Band = { d1: number; d2: number; d3: number };
export type WebView = { group: Group; U: Record<string, { value: unknown }>; count: number; update: (cam: PerspectiveCamera, band: Band, pxRad: number) => void };

// count: the points in the box; cap: the most sprites one set may draw.
export function createWeb(spec: Web, count: number, seed: number, cap = count): WebView {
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

  // The points live in two float textures, so any instance can draw any point.
  const TW = 512, TH = Math.ceil(count / TW);
  const pad = (F: Float32Array) => { const D = new Float32Array(TW * TH * 4); D.set(F); return D; };
  const tex = (F: Float32Array, w: number, h: number) => {
    const t = new DataTexture(F, w, h, RGBAFormat, FloatType);
    t.minFilter = t.magFilter = NearestFilter;
    t.needsUpdate = true;
    return t;
  };
  const tA = tex(pad(A), TW, TH), tB = tex(pad(B), TW, TH);
  // The boxes drawn, grouped by tier: each texel holds a box's offset, and 1 if it stays unturned.
  const imgData = new Float32Array(IW * IH * 4), tI = tex(imgData, IW, IH);
  // Per tier: the first instance, the boxes, the first box, the slots per box.
  const tierData = new Float32Array(TIERS * 4), tT = tex(tierData, TIERS, 1);
  // A point's light in px², as drawn at base size: the mean, for the light's scale.
  let kS = 0;
  for (let j = 0; j < count; j++) { const l = B[j * 4], sz = l * 1.8 + 1.2; kS += 0.123 * sz * sz * (l * 2.2 + 0.3); }
  kS /= count;

  // g: the far light per point. r0: the distance inside which every point shows. R: the edge.
  // d1, d2, d3: the band in front of the eye: galaxies fade in to d1, and fade out from d2 to d3.
  const U = {
    px: uniform(0.001), fade: uniform(1), glow: uniform(1),
    g: uniform(1), r0: uniform(1000), d1: uniform(30), d2: uniform(900), d3: uniform(1500), R: uniform(spec.edge),
  };
  // Find the instance's tier with step masks, then its box and its slot.
  const ii = float(instanceIndex);
  let tier = float(0);
  for (let t = 1; t < TIERS; t++) tier = tier.add(step(textureLoad(tT, ivec2(t, 0)).x, ii));
  const tp = textureLoad(tT, ivec2(int(tier), 0));
  const j = uint(ii.sub(tp.x)), nB = uint(max(tp.y, 1));
  const k = j.mod(nB), sl = j.div(nB);
  const pi = sl.mul(uint(STRIDE)).add(k.mul(uint(SHIFT))).mod(uint(count));
  const at = ivec2(int(pi.mod(uint(TW))), int(pi.div(uint(TW))));
  const a = textureLoad(tA, at), b = textureLoad(tB, at);
  const bi = uint(tp.z).add(k);
  const box = textureLoad(tI, ivec2(int(bi.mod(uint(IW))), int(bi.div(uint(IW)))));
  // A far box turns and shifts its content by a hash of its place, so no lattice shows.
  const cell = box.xyz.div(L);
  const h = (o) => fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719)).add(o)).mul(43758.5453));
  const code = floor(h(0).mul(48)), perm = code.mod(6), sg = floor(code.div(6));
  const e = (n) => step(n - 0.5, perm).mul(step(perm, n + 0.5));
  const p0 = a.xyz;
  const turned = p0.xyz.mul(e(0)).add(p0.xzy.mul(e(1))).add(p0.yxz.mul(e(2))).add(p0.yzx.mul(e(3))).add(p0.zxy.mul(e(4))).add(p0.zyx.mul(e(5)))
    .mul(vec3(float(1).sub(sg.mod(2).mul(2)), float(1).sub(floor(sg.div(2)).mod(2).mul(2)), float(1).sub(floor(sg.div(4)).mul(2))));
  const shifted = turned.add(vec3(h(1.7), h(3.1), h(5.3)).mul(L));
  const q = mix(shifted, p0, box.w);
  const pos = box.xyz.add(q.sub(floor(q.div(L).add(0.5)).mul(L)));

  const r = max(length(pos.sub(cameraPosition)), 1e-3);
  // Past r0 a point shows by its rank, so far boxes thin by distance squared.
  const keepF = min(U.r0.div(r).mul(U.r0.div(r)), 1).mul(count);
  const keep = clamp(keepF.sub(float(sl)).div(keepF.mul(0.15).add(1)), 0, 1);
  // Inside r0 a galaxy brightens as it nears; past r0 the thinning keeps the light even.
  const near = clamp(U.r0.div(r).mul(U.r0.div(r)), 1, NEAR_MAX);
  const inBall = clamp(U.R.sub(length(pos)).div(U.R.mul(0.02)), 0, 1);
  const band = sstep(U.d1.mul(0.25), U.d1, r).mul(sstep(U.d3, U.d2, r));
  const kind = a.w, isM = step(kind, 0.5), isT = step(0.5, kind).mul(step(kind, 1.5));
  const lum = b.x;
  const tint = mix(mix(vec3(0.75, 0.82, 1.0), vec3(1.0, 0.9, 0.78), b.y), vec3(1.0, 0.78, 0.52), isM.mul(step(0.4, b.y)));
  // Far galaxies redden with distance, as their light is stretched on its way.
  const red = mix(vec3(1), vec3(1.0, 0.6, 0.38), clamp(r.div(REDDEN), 0, 0.85));
  const on = keep.mul(inBall).mul(band).mul(U.fade);
  const light = lum.mul(2.2).add(0.3).mul(near).mul(U.g);
  const vCol = varying(tint.mul(red).mul(light).mul(on));

  const make = (scale, colour, order) => {
    const m = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
    m.sizeAttenuation = false;
    m.positionNode = pos;
    m.scaleNode = scale.mul(step(1e-4, on));
    m.colorNode = colour;
    const sp = new Sprite(m);
    sp.count = 0;
    sp.frustumCulled = false;
    sp.renderOrder = order;
    return sp;
  };
  // The galaxies: a pixel or two each; near ones swell a little.
  const swell = clamp(sqrt(near), 1, 1.3);
  const points = make(lum.mul(1.8).add(1.2).mul(swell).mul(U.px), (() => {
    const d = uv().sub(0.5).length().mul(2), d2 = d.mul(d);
    return vec4(vCol, exp(d2.mul(-9)).add(exp(d2.mul(-2.2)).mul(0.1)));
  })(), 3);
  // The gas: a faint glow along the near threads and knots, about 6 Mpc across.
  // Only the nearest tier draws it, so it fades with distance.
  const vGas = varying(vec3(0.55, 0.5, 0.95).mul(isT.add(isM.mul(0.6))).mul(on).mul(U.glow).mul(0.012));
  const gas = make(float(6).div(r), (() => {
    const d = uv().sub(0.5).length().mul(2);
    return vec4(vGas, exp(d.mul(d).mul(-3.5)));
  })(), 2);
  const group = new Group();
  group.add(gas, points);

  // Each frame: the boxes the camera sees, their tiers, and the light's scale.
  const nBar = count / (L * L * L), Rb = spec.edge;
  const fr = new Frustum(), m4 = new Matrix4(), bx = new Box3(), lo = new Vector3(), hi = new Vector3(), cp = new Vector3();
  const boxes: { x: number; y: number; z: number; d: number; id: number }[] = [];
  const slots = (t: number) => Math.ceil(count / 2 ** t);
  const tierOf = (d: number, r0: number) => (d <= r0 ? 0 : Math.min(TIERS - 1, Math.floor(Math.log2((d / r0) ** 2))));
  const update = (cam: PerspectiveCamera, band: Band, pxRad: number) => {
    cam.updateMatrixWorld();
    fr.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    cp.copy(cam.position);
    // The band ends the web at d3; the edge ends it at R.
    const reach = band.d3, K = Math.ceil(Rb / L + 0.5);
    const span = (c: number) => [Math.max(-K, Math.floor((c - reach) / L)), Math.min(K, Math.ceil((c + reach) / L))];
    const [x0, x1] = span(cp.x), [y0, y1] = span(cp.y), [z0, z1] = span(cp.z);
    boxes.length = 0;
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      if (Math.hypot(x, y, z) * L - 0.87 * L > Rb) continue;
      lo.set((x - 0.5) * L, (y - 0.5) * L, (z - 0.5) * L); hi.set((x + 0.5) * L, (y + 0.5) * L, (z + 0.5) * L);
      bx.set(lo, hi);
      const d = bx.distanceToPoint(cp);
      if (d > reach || !fr.intersectsBox(bx)) continue;
      boxes.push({ x, y, z, d, id: Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) <= 1 ? 1 : 0 });
      if (boxes.length >= IW * IH) break;
    }
    // r0: as far as the cap allows every point to show.
    const total = (r0: number) => boxes.reduce((n, bb) => n + slots(tierOf(bb.d, r0)), 0);
    let a0 = 1, a1 = reach;
    if (total(a1) <= cap) a0 = a1;
    else for (let n = 0; n < 22; n++) { const mid = Math.sqrt(a0 * a1); if (total(mid) <= cap) a0 = mid; else a1 = mid; }
    const r0 = a0;
    // Boxes in tier order, so each tier's boxes sit together.
    boxes.sort((p, q2) => tierOf(p.d, r0) - tierOf(q2.d, r0));
    let inst = 0, bi0 = 0, gasEnd = 0;
    for (let t = 0; t < TIERS; t++) {
      let n = 0;
      while (bi0 + n < boxes.length && tierOf(boxes[bi0 + n].d, r0) === t) n++;
      tierData.set([inst, n, bi0, slots(t)], t * 4);
      for (let c = 0; c < n; c++) { const bb = boxes[bi0 + c]; imgData.set([bb.x * L, bb.y * L, bb.z * L, bb.id], (bi0 + c) * 4); }
      inst += n * slots(t);
      bi0 += n;
      if (t === 0) gasEnd = inst;
    }
    tI.needsUpdate = true;
    tT.needsUpdate = true;
    points.count = inst;
    gas.count = gasEnd;
    U.r0.value = r0;
    U.d1.value = band.d1; U.d2.value = band.d2; U.d3.value = band.d3;
    U.px.value = pxRad;
    // The mean light per pixel stays near MEAN, whatever r0, the band and the edge are.
    // The band's weight counts along the middle ray, from where it enters the web to where it leaves.
    const cr = cp.length(), enter = Math.max(0, cr - Rb), leave = Math.min(cr + Rb, band.d3);
    const ss = (e0: number, e1: number, x: number) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
    let path = 0;
    for (let n = 0, st = (leave - enter) / 64; n < 64 && st > 0; n++) { const x = enter + (n + 0.5) * st; path += ss(band.d1 * 0.25, band.d1, x) * ss(band.d3, band.d2, x) * st; }
    U.g.value = MEAN / (nBar * pxRad * pxRad * r0 * r0 * Math.max(path, 1) * kS);
  };
  return { group, U, count, update };
}
