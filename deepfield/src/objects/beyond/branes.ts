// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Threshold 12, branes: our universe is one sheet in a larger space, the bulk.
// A second sheet floats close by; both ripple; a pull draws them together.
// They clap, and a new hot Big Bang runs over both (the ekpyrotic model, 2001).
// The ripples make them touch first in some places, so the heat spreads as a front.
// Open strings stand on each sheet; closed loops, the carriers of gravity, roam between.
import { Fn, float, vec2, vec3, vec4, uniform, uv, varying, attribute, instancedBufferAttribute, texture3D, positionWorld, cameraPosition, sqrt, max, clamp, cos, sin, dot, exp, abs, length, normalize, cross, fract, mix, step } from 'three/tsl';
import { AdditiveBlending, BufferGeometry, DoubleSide, Float32BufferAttribute, Group, InstancedBufferAttribute, LineBasicNodeMaterial, LineSegments, Mesh, MeshBasicNodeMaterial, PlaneGeometry, Sprite, SpriteNodeMaterial, Vector3 } from 'three/webgpu';
import type { Ctx, Threshold } from '../beyond.ts';
import { Q, copyLook } from './copy.ts';

// The hall's cells: N each way, as mirror.ts lays them, each copy turned TWIST more.
const N = 8, TWIST = Math.PI / 5;
// Our sheet leans back from the view to this angle, so both sheets show.
const LEAN = 76 * Math.PI / 180;
// A sheet's half width in hall radii, the soft hem past it, and vertices along a side.
const W = 5.5, HEM = 0.35, SEGS = 256;
// The other sheet's distance at rest, and the ripples' height, in hall radii.
const GAP = 2.2, AMP = 0.3;
// One clap cycle, in s; the approach runs from P0 to P1, as parts of the cycle.
const CYCLE = 30, P0 = 0.42, P1 = 0.62;
// The sheets part over this part of the cycle after the clap.
const PART = 0.2;
// A new visit starts this far into the cycle, so the first clap comes soon.
const START = 0.2;
// The heat's fall time, in s; new structure grows from GROW0 to GROW1 s after the clap.
const HOT = 4.5, GROW0 = 2.5, GROW1 = 12;
// Copies run this many cells out over our sheet; past the hall, every SPARSE cells.
const REACH = 14, SPARSE = 2, JITTER = 0.35;
// Open strings per sheet, closed loops in the bulk, and segments a string.
const OPEN = 36, CLOSED = 28, SEG = 32;
// Haze slices through the bulk.
const SLICES = 4;

const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const v3 = (v: Vector3) => vec3(v.x, v.y, v.z);
const sq = (x) => x.mul(x);
const PI = Math.PI;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function createBranes({ S, basis, noise }: Ctx): Threshold {
  const { rt, u, d } = basis, C = S / N, R = C / 3, RT = v3(rt);
  // g, n: our sheet's far axis and normal. amp: the ripples now. gap: the other sheet's rest place now.
  // ph: the cycle's phase. cyc: the cycle's count, a seed for each new web.
  const U = {
    fade: uniform(0), t: uniform(0), px: uniform(0.001), g: uniform(new Vector3(0, 1, 0)), n: uniform(new Vector3(0, 0, 1)),
    amp: uniform(0), gap: uniform(GAP), ph: uniform(0), cyc: uniform(0), other: uniform(0), reveal: uniform(0),
  };
  const G = U.g, NN = U.n;
  const LIT = v3(u.clone().multiplyScalar(0.7).addScaledVector(d, 0.5).addScaledVector(rt, 0.3).normalize());
  // A sheet point in world space; p runs from our sheet toward the other.
  const at = (x, y, p) => RT.mul(x).add(G.mul(y)).sub(NN.mul(p)).mul(S);
  // A sheet's ripple at a point, from -1 to 1; k picks the sheet.
  const ripple = (x, y, k: number) => {
    // Value noise: G has 8 cells a tile, A has 16; so a cell spans 2 and 0.5 hall radii.
    const a = texture3D(noise, vec3(x.div(16), y.div(16), U.t.mul(0.01).add(k))).level(0);
    const b = texture3D(noise, vec3(x.div(8), y.div(8), U.t.mul(0.025).add(k + 0.25))).level(0);
    const w = sin(x.mul(0.9).add(y.mul(0.35)).add(U.t.mul(0.35 + k))).mul(sin(y.mul(0.7).sub(x.mul(0.3)).sub(U.t.mul(0.27)))).mul(0.25);
    return clamp(a.g.sub(0.5).mul(2.6).add(b.a.sub(0.5).mul(0.9)).add(w), -1, 1);
  };
  // Both sheets at a point: our place, the other's place, and the s since they touched.
  const state = (x, y) => {
    const r1 = ripple(x, y, 0), r2 = ripple(x, y, 0.5);
    const p1 = r1.mul(U.amp), p2 = max(U.gap.sub(r2.mul(U.amp)), p1);
    // The gap closes as the square of time, so each point's touch time solves in closed form.
    const sc = sqrt(clamp(float(GAP).sub(r1.add(r2).mul(U.amp)).div(GAP + 2 * AMP), 0, 1));
    const age = U.ph.sub(sc.mul(P1 - P0).add(P0)).mul(CYCLE);
    return { r1, r2, p1, p2, age };
  };
  const heatOf = (age) => step(0, age).mul(sstep(0, 0.4, age)).mul(exp(age.div(-HOT)));
  const growOf = (age) => mix(float(1), sstep(GROW0, GROW1, age), step(0, age));
  // Each clap seeds a new web.
  const seedOf = (age) => U.cyc.add(step(0, age));
  // Hot plasma glows white, then orange, then deep red as it cools.
  const glow = (h) => vec3(1, sstep(0.55, 1, h).mul(0.55).add(0.28), sstep(0.8, 1, h).mul(0.6).add(0.05)).mul(h.mul(h));
  // A sheet's soft edge.
  const box = (x, y) => sstep(W + HEM, W - HEM, abs(x)).mul(sstep(W + HEM, W - HEM, abs(y)));
  const VIOLET = vec3(0.62, 0.58, 0.86), TEAL = vec3(0.35, 0.85, 0.78);
  const add = () => ({ transparent: true, depthWrite: false, depthTest: false, side: DoubleSide, blending: AdditiveBlending });

  // The two sheets: ours carries the hall; the other is a world of its own.
  // The plane's own vertices: positionLocal reads the moved place once positionNode is set.
  const P = attribute('position', 'vec3');
  const sheet = (k: 0 | 1) => {
    const X = P.x, Y = P.y, s = state(X, Y);
    const own = (xx, yy) => ripple(xx, yy, k * 0.5).mul(U.amp);
    const h0 = own(X, Y), e = 0.06, sg = k ? -1 : 1;
    // The slope, from one more sample each way; the other sheet's ripple runs the other way.
    const dpx = own(X.add(e), Y).sub(h0).div(e).mul(sg), dpy = own(X, Y.add(e)).sub(h0).div(e).mul(sg);
    const vN = varying(normalize(cross(RT.sub(NN.mul(dpx)), G.sub(NN.mul(dpy)))));
    const vAge = varying(s.age), vGap = varying(s.p2.sub(s.p1)), vXY = varying(vec2(X, Y));
    const m = new MeshBasicNodeMaterial(add());
    m.positionNode = at(X, Y, k ? s.p2 : s.p1);
    m.colorNode = Fn(() => {
      const xy = vXY, r = length(xy), tint = k ? TEAL : VIOLET;
      const Nn = normalize(vN), V = normalize(cameraPosition.sub(positionWorld));
      const rim = float(1).sub(abs(dot(Nn, V))), key = abs(dot(Nn, LIT)).mul(0.6).add(0.4);
      const hot = heatOf(vAge), seed = seedOf(vAge);
      // The sheet's own web: a fine net over a coarse one, new after each clap.
      const c1 = texture3D(noise, vec3(xy.mul(0.5), seed.mul(0.37).add(k * 0.5))).level(0).b;
      const c2 = texture3D(noise, vec3(xy.mul(0.17), seed.mul(0.23).add(k * 0.5 + 0.25))).level(0).r;
      // Only the ridges of the cell noise light, so the web reads as threads.
      const web = sstep(0.5, 0.64, c1).mul(sstep(0.3, 0.6, c2).mul(0.7).add(0.3)).mul(growOf(vAge));
      const base = tint.mul(float(0.003).add(web.mul(0.02)).add(rim.mul(rim).mul(0.016))).mul(key);
      // The sheets brighten where they near: the pull's energy.
      const near = sstep(GAP * 0.8, 0.05, vGap).mul(float(1).sub(hot));
      const pull = tint.add(0.25).mul(near.mul(near).mul(0.009));
      // The heat burns patchy, as a plasma.
      // The heat burns patchy, as a plasma, and takes the sheet's own colour.
      const t1 = texture3D(noise, vec3(xy.mul(0.35), U.t.mul(0.05).add(k * 0.3))).level(0).g;
      const t2 = texture3D(noise, vec3(xy.mul(1.1), U.t.mul(0.11).add(k * 0.3 + 0.5))).level(0).a;
      const plasma = clamp(t1.sub(0.5).mul(2.2).add(t2.sub(0.5).mul(1.2)).add(1), 0.3, 1.8);
      const heat = glow(hot).mul(plasma).mul(0.065), cool = float(1).sub(hot.mul(0.92));
      // A bright hem traces the sheet's edge, so each sheet reads on its own.
      const edge = box(xy.x, xy.y), hem = tint.mul(exp(sq(max(abs(xy.x), abs(xy.y)).sub(W).div(0.05)).negate()).mul(0.09));
      const show = edge.mul(sstep(U.reveal, U.reveal.sub(1.5), r)).mul(k ? U.other : 1);
      return vec4(base.add(pull).add(hem).mul(cool).add(heat).mul(show).mul(U.fade), 1);
    })();
    const mesh = new Mesh(new PlaneGeometry(2 * (W + HEM), 2 * (W + HEM), SEGS, SEGS), m);
    mesh.frustumCulled = false;
    mesh.renderOrder = k ? 1 : 3;
    return mesh;
  };

  // The bulk: faint slices of haze between the sheets, brighter as they near.
  const slice = (w: number) => {
    const X = P.x, Y = P.y, s = state(X, Y);
    const vNear = varying(sstep(GAP * 0.8, 0.05, s.p2.sub(s.p1))), vXY = varying(vec2(X, Y));
    const m = new MeshBasicNodeMaterial(add());
    m.positionNode = at(X, Y, s.p1.add(s.p2.sub(s.p1).mul(w)));
    m.colorNode = Fn(() => {
      const show = box(vXY.x, vXY.y).mul(sstep(U.reveal, U.reveal.sub(1.5), length(vXY))).mul(U.other);
      return vec4(mix(VIOLET, TEAL, w).mul(vNear.mul(vNear).mul(0.0025).add(0.0012)).mul(show).mul(U.fade), 1);
    })();
    const mesh = new Mesh(new PlaneGeometry(2 * (W + HEM), 2 * (W + HEM), 128, 128), m);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    return mesh;
  };

  // The hall's copies, carried on over our sheet.
  const A: number[] = [], jr = rng(12);
  for (let i = -REACH; i <= REACH; i++) for (let j = -REACH; j <= REACH; j++) {
    let x = i, y = j;
    if (Math.hypot(i, j) > N) {
      if (i % SPARSE || j % SPARSE) continue;
      x += (jr() * 2 - 1) * JITTER * SPARSE; y += (jr() * 2 - 1) * JITTER * SPARSE;
    }
    const r = Math.hypot(x, y);
    if (r > REACH) continue;
    A.push(x / N, y / N, (i + j) * TWIST, Math.max(0, r - N) / (REACH - N));
  }
  const a = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(A), 4));
  const cs = state(a.x, a.y);
  const grow = sstep(a.w.mul(0.6), a.w.mul(0.6).add(0.15), U.fade);
  // A clap burns the copies away; new ones form as the sheet cools.
  const life = float(1).sub(heatOf(cs.age).mul(0.9)).mul(growOf(cs.age));
  const cm = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  cm.positionNode = at(a.x, a.y, cs.p1);
  cm.scaleNode = float(2 * Q * R).mul(clamp(grow.mul(1e3), 0, 1));
  const vL = varying(grow.mul(life).mul(box(a.x, a.y))), vA = varying(a.z), vC = varying(vec3(a.x, a.y, 0).mul(N));
  cm.colorNode = vec4(copyLook(noise, vA, vC).light.mul(vL).mul(U.fade), 1);
  const copies = new Sprite(cm);
  copies.count = A.length / 4;
  copies.frustumCulled = false;
  copies.renderOrder = 4;

  // Open strings: each stands on a sheet with both ends held, and arches into the bulk.
  const rs = rng(21), OA: number[] = [], OB: number[] = [], OS: number[] = [], EA: number[] = [], EB: number[] = [];
  for (let k = 0; k < 2; k++) for (let n = 0; n < OPEN; n++) {
    const rr = 0.5 + 4.2 * Math.pow(rs(), 1.2), th = rs() * 2 * PI;
    const sa = [rr * Math.cos(th), rr * Math.sin(th), rs() * PI, 0.2 + 0.3 * rs()];
    const sb = [1 + Math.floor(rs() * 3), rs(), k, 1.2 + rs() * 1.6];
    for (let s = 0; s < SEG; s++) for (const e of [s, s + 1]) { OA.push(...sa); OB.push(...sb); OS.push(e / SEG); }
    for (const e of [0, 1]) { EA.push(...sa); EB.push(k, e, 0, 0); }
  }
  const onSheet = (sa, k, sv) => {
    const dir = vec2(cos(sa.z), sin(sa.z)), xy = vec2(sa.x, sa.y).add(dir.mul(sv.sub(0.5).mul(sa.w)));
    const st = state(xy.x, xy.y);
    return { dir, xy, st, p: mix(st.p1, st.p2, k), hot: heatOf(st.age), grow: growOf(st.age) };
  };
  const ol = (() => {
    const sa = attribute('sa', 'vec4'), sb = attribute('sb', 'vec4'), sv = attribute('sv', 'float');
    const o = onSheet(sa, sb.z, sv);
    // The arch: into the bulk, low where the gap is small.
    const bow = sa.w.mul(0.42).mul(sin(sv.mul(PI))).mul(sin(U.t.mul(sb.w.mul(0.37)).add(sb.y.mul(9))).mul(0.15).add(1));
    const room = clamp(o.st.p2.sub(o.st.p1).div(0.6), 0, 1);
    const p = o.p.add(bow.mul(room).mul(sb.z.mul(-2).add(1)));
    // A standing wave: mode sb.x, at its own beat.
    const wob = sin(sv.mul(PI).mul(sb.x)).mul(cos(U.t.mul(sb.w).add(sb.y.mul(6.283))));
    const xy = o.xy.add(vec2(o.dir.y.negate(), o.dir.x).mul(wob.mul(sa.w).mul(0.07)));
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(new Float32Array(OS.length * 3), 3));
    g.setAttribute('sa', new Float32BufferAttribute(OA, 4));
    g.setAttribute('sb', new Float32BufferAttribute(OB, 4));
    g.setAttribute('sv', new Float32BufferAttribute(OS, 1));
    const m = new LineBasicNodeMaterial(add());
    m.positionNode = at(xy.x, xy.y, p);
    // Strings show once the sheets lean, so none cut across the hall.
    const vS = varying(float(1).sub(o.hot).mul(o.grow).mul(box(o.xy.x, o.xy.y)).mul(U.other));
    const vK = varying(sb.z);
    m.colorNode = vec4(mix(vec3(1.0, 0.78, 0.5), vec3(0.45, 1.0, 0.85), vK).mul(0.12).mul(vS).mul(U.fade), 1);
    const lines = new LineSegments(g, m);
    lines.frustumCulled = false;
    lines.renderOrder = 5;
    return lines;
  })();
  // The ends: bright points where a string holds to its sheet.
  const ends = (() => {
    const ea = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(EA), 4));
    const eb = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(EB), 4));
    const o = onSheet(ea, eb.x, eb.y);
    const m = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
    m.positionNode = at(o.xy.x, o.xy.y, o.p);
    m.scaleNode = float(0.035 * S);
    const vS = varying(float(1).sub(o.hot).mul(o.grow).mul(box(o.xy.x, o.xy.y)).mul(U.other)), vK = varying(eb.x);
    m.colorNode = Fn(() => {
      const r = length(uv().sub(0.5)).mul(2);
      const dot_ = sstep(0.4, 0.25, r).add(exp(r.mul(r).mul(-6)).mul(0.3));
      return vec4(mix(vec3(1.0, 0.85, 0.6), vec3(0.6, 1.0, 0.9), vK).mul(dot_).mul(0.2).mul(vS).mul(U.fade), 1);
    })();
    const sp = new Sprite(m);
    sp.count = EA.length / 4;
    sp.frustumCulled = false;
    sp.renderOrder = 6;
    return sp;
  })();

  // Closed loops: free of both sheets, they drift and cross the bulk.
  const loops = (() => {
    const rc = rng(33), CA: number[] = [], CB: number[] = [], CC: number[] = [], CS: number[] = [];
    for (let n = 0; n < CLOSED; n++) {
      const ca = [(rc() * 2 - 1) * 4.5, (rc() * 2 - 1) * 4.5, 0.08 + 0.12 * rc(), 2 + Math.floor(rc() * 3)];
      const cb = [rc() * PI, rc() * PI, rc(), 0];
      const cc = [(rc() * 2 - 1) * 0.07, (rc() * 2 - 1) * 0.07, 0.15 + 0.25 * rc(), 0];
      for (let s = 0; s < SEG; s++) for (const e of [s, s + 1]) { CA.push(...ca); CB.push(...cb); CC.push(...cc); CS.push(e / SEG); }
    }
    const ca = attribute('ca', 'vec4'), cb = attribute('cb', 'vec4'), cc = attribute('cc', 'vec4'), cv = attribute('cv', 'float');
    // The drift wraps round a square of side 2 * WL.
    const WL = 4.5, wrap = (x) => fract(x.div(2 * WL).add(0.5)).sub(0.5).mul(2 * WL);
    const xc = wrap(ca.x.add(cc.x.mul(U.t))), yc = wrap(ca.y.add(cc.y.mul(U.t)));
    const st = state(xc, yc), gl = st.p2.sub(st.p1);
    const w = sin(U.t.mul(cc.z).add(cb.z.mul(6.283))).mul(0.36).add(0.5);
    const th = cv.mul(2 * PI);
    const rad = ca.z.mul(clamp(gl.div(0.7), 0.1, 1)).mul(sin(th.mul(ca.w).add(U.t.mul(2.2)).add(cb.z.mul(6.283))).mul(0.22).add(1));
    const e1 = RT.mul(cos(cb.x)).add(G.mul(sin(cb.x)));
    const e2 = NN.mul(cos(cb.y)).add(G.mul(cos(cb.x)).sub(RT.mul(sin(cb.x))).mul(sin(cb.y)));
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(new Float32Array(CS.length * 3), 3));
    g.setAttribute('ca', new Float32BufferAttribute(CA, 4));
    g.setAttribute('cb', new Float32BufferAttribute(CB, 4));
    g.setAttribute('cc', new Float32BufferAttribute(CC, 4));
    g.setAttribute('cv', new Float32BufferAttribute(CS, 1));
    const m = new LineBasicNodeMaterial(add());
    m.positionNode = at(xc, yc, st.p1.add(gl.mul(w))).add(e1.mul(cos(th)).add(e2.mul(sin(th))).mul(rad.mul(S)));
    const vS = varying(sstep(WL, WL - 0.6, abs(xc)).mul(sstep(WL, WL - 0.6, abs(yc))).mul(float(1).sub(heatOf(st.age))));
    m.colorNode = vec4(vec3(1.0, 0.95, 0.85).mul(0.12).mul(vS).mul(U.other).mul(U.fade), 1);
    const lines = new LineSegments(g, m);
    lines.frustumCulled = false;
    lines.renderOrder = 5;
    return lines;
  })();

  const group = new Group();
  group.add(sheet(1), sheet(0), copies, ol, ends, loops);
  for (let k = 1; k <= SLICES; k++) group.add(slice(k / (SLICES + 1)));
  let t0 = 0;
  const frame = () => {
    const f = U.fade.value, t = U.t.value;
    const th = LEAN * ss(0.05, 0.7, f);
    U.g.value.copy(u).multiplyScalar(Math.cos(th)).addScaledVector(d, -Math.sin(th));
    U.n.value.copy(d).multiplyScalar(Math.cos(th)).addScaledVector(u, Math.sin(th));
    U.amp.value = AMP * ss(0.1, 0.6, f);
    U.other.value = ss(0.3, 0.75, f);
    U.reveal.value = 1.5 + f * 14;
    const lt = (t - t0) / CYCLE + START, ph = lt - Math.floor(lt);
    U.ph.value = ph;
    U.cyc.value = Math.floor(lt);
    // At rest the gap breathes; then it closes as the square of time, overshoots, and opens again.
    const breathe = 0.06 * Math.sin((t - t0) * 0.5) * ss(0, 0.1, ph) * (1 - ss(P0 - 0.1, P0, ph));
    U.gap.value = ph < P0 ? GAP + breathe
      : ph < P1 ? GAP - (GAP + 2 * AMP) * ((ph - P0) / (P1 - P0)) ** 2
      : -2 * AMP + (GAP + 2 * AMP) * ss(P1, P1 + PART, ph);
  };
  // Each visit starts its own clock, so the first clap comes soon.
  const enter = (t: number) => { t0 = t; };
  // The copies on our sheet take the hall's place.
  return { id: 'branes', group, U, frame, enter, hideMirror: true };
}
