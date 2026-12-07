// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Threshold 13, quantum foam: past the hall, spacetime itself seethes.
// Wheeler's foam (1955): at the smallest scale the geometry of space boils.
// The hall rests in a smooth well; beyond it the sheet churns and bubbles.
// Virtual black holes pinch open and shut; wormhole handles arch between far places.
// Virtual pairs pop out of nothing, part, meet again and annihilate.
import { Fn, float, vec2, vec3, vec4, uniform, uv, varying, attribute, instancedBufferAttribute, texture3D, positionLocal, positionWorld, cameraPosition, clamp, cos, sin, dot, fract, floor, exp, abs, length, normalize, cross, min, max, fwidth } from 'three/tsl';
import { AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, Float32BufferAttribute, Group, InstancedBufferAttribute, Matrix4, Mesh, MeshBasicNodeMaterial, PlaneGeometry, Sprite, SpriteNodeMaterial, Vector3, Vector4 } from 'three/webgpu';
import type { Ctx, Threshold } from '../beyond.ts';

// The sheet: its width in hall radii, and vertices along a side.
const L = 36, SEGS = 640;
// The sheet leans toward the eye by this angle, so it reads as a landscape.
const TILT = 32 * Math.PI / 180;
// The sheet passes this far below the hall's centre, in hall radii.
const DROP = 1.05;
// Virtual black holes, and the seconds one lives.
const HOLES = 10, HOLE_P = 7;
// Wormhole handles, and the seconds one stays open.
const HANDLES = 3, HANDLE_P = 13;
// A handle's tube: points along it and round it.
const ALONG = 96, ROUND = 20;
// Virtual pairs, and the seconds a pair lives.
const PAIRS = 48, PAIR_P = 3.2;

const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const sq = (x) => x.mul(x);
const v3 = (v: Vector3) => vec3(v.x, v.y, v.z);
const hash2 = (c) => fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))).mul(43758.5453));

function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function createFoam({ S, basis, noise }: Ctx): Threshold {
  const { rt, u, d } = basis;
  // The sheet's axes: x along the view, y away and up, n its normal.
  const n = u.clone().multiplyScalar(Math.cos(TILT)).addScaledVector(d, Math.sin(TILT));
  const g = d.clone().multiplyScalar(-Math.cos(TILT)).addScaledVector(u, Math.sin(TILT));
  const O = u.clone().multiplyScalar(-DROP * S);
  // The point of the sheet under the hall, in sheet units (hall radii).
  const footY = -O.dot(g) / S;
  const sheetAt = (x: number, y: number, h = 0) => O.clone().addScaledVector(rt, x * S).addScaledVector(g, y * S).addScaledVector(n, h * S);
  const RT = v3(rt), G = v3(g), NN = v3(n);

  // amp: the foam's height; reveal: how far out the sheet shows, in hall radii.
  const U = { fade: uniform(0), t: uniform(0), px: uniform(0.001), amp: uniform(0), reveal: uniform(0) };
  // Each well: x, y, depth and width, in hall radii; the CPU sets them each frame.
  const wells = Array.from({ length: HOLES + HANDLES * 2 }, () => uniform(new Vector4(0, 0, 0, 1)));

  // The height of spacetime at a sheet point, in hall radii.
  const height = (X, Y) => {
    const r = length(vec2(X, Y.sub(footY)));
    let h = exp(sq(r.div(1.7)).negate()).mul(-0.9);
    const n1 = texture3D(noise, vec3(X.div(12), Y.div(12), U.t.mul(0.045))).level(0);
    const n2 = texture3D(noise, vec3(X.div(4.5), Y.div(4.5), U.t.mul(0.09).add(0.5))).level(0);
    const foam = n1.g.sub(0.5).mul(0.9).add(n1.a.sub(0.5).mul(0.45)).add(max(float(0.28).sub(n2.b), 0).mul(1.4));
    h = h.add(foam.mul(sstep(1.4, 5.5, r)).mul(U.amp));
    for (const w of wells) {
      const dx = vec2(X, Y).sub(w.xy), w2 = w.w.mul(w.w);
      h = h.sub(w.z.mul(w2).div(w2.add(dot(dx, dx))));
    }
    return h;
  };
  const X = positionLocal.x.mul(L), Y = positionLocal.y.mul(L), e = 0.05;
  const h0 = height(X, Y), hx = height(X.add(e), Y), hy = height(X, Y.add(e));
  const vN = varying(normalize(cross(vec3(e, 0, hx.sub(h0)), vec3(0, e, hy.sub(h0)))));
  const vH = varying(h0), vXY = varying(vec2(X, Y));
  const sm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: DoubleSide, blending: AdditiveBlending });
  sm.positionNode = vec3(positionLocal.x, positionLocal.y, h0.div(L));
  sm.colorNode = Fn(() => {
    const N = normalize(vN);
    const Vw = normalize(cameraPosition.sub(positionWorld));
    const V = vec3(dot(Vw, RT), dot(Vw, G), dot(Vw, NN));
    const ndv = abs(dot(N, V)), rim = float(1).sub(ndv);
    // Thin film: the slopes shimmer as a soap film does.
    const film = cos(vec3(0, 2.1, 4.2).add(ndv.mul(7)).add(vH.mul(2)).add(U.t.mul(0.1))).mul(0.3).add(0.7);
    const key = max(dot(N, vec3(-0.4, 0.5, 0.75).normalize()), 0);
    // The grid: a line every half radius, a brighter one every two and a half.
    const gl = vXY.div(0.5), fw = max(fwidth(gl), vec2(1e-4));
    const ld = abs(fract(gl.sub(0.5)).sub(0.5)).div(fw);
    const line = float(1).sub(clamp(min(ld.x, ld.y), 0, 1)).mul(sstep(0.45, 0.12, max(fw.x, fw.y)));
    const gm = vXY.div(2.5), fm = max(fwidth(gm), vec2(1e-4));
    const lm = abs(fract(gm.sub(0.5)).sub(0.5)).div(fm);
    const major = float(1).sub(clamp(min(lm.x, lm.y), 0, 1)).mul(sstep(0.6, 0.2, max(fm.x, fm.y)));
    // Down a throat the lines go dark; a warm ring marks the horizon.
    const deep = sstep(-1.0, -2.0, vH);
    const horizon = exp(sq(vH.add(1.55).div(0.28)).negate());
    const r = length(vXY.sub(vec2(0, footY)));
    const fog = exp(sq(r.div(9.5)).negate());
    const shown = sstep(U.reveal, U.reveal.sub(3), r);
    const col = vec3(0.25, 0.3, 0.6).mul(key.mul(0.010))
      .add(film.mul(rim.mul(rim).mul(rim).mul(0.035)))
      .add(vec3(0.55, 0.75, 1.0).mul(line.mul(0.024).add(major.mul(0.03))).mul(float(1).sub(deep)))
      .add(vec3(1.0, 0.55, 0.25).mul(horizon.mul(0.09)));
    return vec4(col.mul(fog).mul(shown).mul(U.fade), 1);
  })();
  const sheet = new Mesh(new PlaneGeometry(1, 1, SEGS, SEGS), sm);
  sheet.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(rt, g, n));
  sheet.position.copy(O);
  sheet.scale.setScalar(L * S);
  sheet.frustumCulled = false;
  sheet.renderOrder = 1;

  // The handles: a tube arches out of one throat and down into another.
  const handles = Array.from({ length: HANDLES }, (_, k) => {
    const pos = new Float32Array((ALONG + 1) * (ROUND + 1) * 3), tc = new Float32Array((ALONG + 1) * (ROUND + 1) * 2);
    const idx: number[] = [];
    for (let i = 0; i < ALONG; i++) for (let j = 0; j < ROUND; j++) {
      const a = i * (ROUND + 1) + j, b = a + ROUND + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    for (let i = 0; i <= ALONG; i++) for (let j = 0; j <= ROUND; j++) tc.set([i / ALONG, j / ROUND], (i * (ROUND + 1) + j) * 2);
    const geo = new BufferGeometry();
    // The tube's points are rewritten in place, so the attribute shares the array.
    const pA = new BufferAttribute(pos, 3);
    geo.setAttribute('position', pA);
    geo.setAttribute('tc', new Float32BufferAttribute(tc, 2));
    geo.setIndex(idx);
    const open = uniform(0);
    const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: DoubleSide, blending: AdditiveBlending });
    m.colorNode = Fn(() => {
      const t = attribute('tc', 'vec2'), s = t.x;
      // The tube grows from both mouths and meets in the middle.
      const half = min(s, float(1).sub(s));
      const grown = sstep(open.mul(0.5).add(0.02), open.mul(0.5).sub(0.02), half);
      const gl = vec2(s.mul(40), t.y.mul(12)), fw = max(fwidth(gl), vec2(1e-4));
      const ld = abs(fract(gl.sub(0.5)).sub(0.5)).div(fw);
      const line = float(1).sub(clamp(min(ld.x, ld.y), 0, 1));
      // A light runs through the throat, from one mouth to the other.
      const run = exp(sq(s.sub(fract(U.t.mul(0.3).add(k * 0.33))).div(0.035)).negate());
      const film = cos(vec3(0, 2.1, 4.2).add(s.mul(9)).add(U.t.mul(0.3))).mul(0.3).add(0.7);
      const col = film.mul(line.mul(0.03).add(0.004)).add(vec3(0.8, 0.9, 1.0).mul(run.mul(0.14)));
      return vec4(col.mul(grown).mul(U.fade), 1);
    })();
    const mesh = new Mesh(geo, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    return { mesh, pos, pA, open, cyc: -1 };
  });

  // A tube along a cubic curve; its frame is carried along, so it never twists.
  const P = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  const c = new Vector3(), T = new Vector3(), N1 = new Vector3(), B1 = new Vector3(), q = new Vector3();
  const bez = (s: number, out: Vector3) => {
    const a = 1 - s;
    return out.copy(P[0]).multiplyScalar(a * a * a).addScaledVector(P[1], 3 * a * a * s).addScaledVector(P[2], 3 * a * s * s).addScaledVector(P[3], s * s * s);
  };
  const tube = (hd: (typeof handles)[number]) => {
    N1.copy(P[3]).sub(P[0]).cross(n).normalize();
    for (let i = 0; i <= ALONG; i++) {
      const s = i / ALONG;
      bez(Math.min(1, s + 1e-3), T);
      bez(Math.max(0, s - 1e-3), q);
      T.sub(q).normalize();
      N1.addScaledVector(T, -N1.dot(T)).normalize();
      B1.crossVectors(T, N1);
      bez(s, c);
      // The mouths flare into their throats.
      const rad = 0.11 * S * (1 + 2.2 * (Math.exp(-((s / 0.08) ** 2)) + Math.exp(-(((1 - s) / 0.08) ** 2))));
      for (let j = 0; j <= ROUND; j++) {
        const a = (j / ROUND) * Math.PI * 2;
        q.copy(c).addScaledVector(N1, Math.cos(a) * rad).addScaledVector(B1, Math.sin(a) * rad);
        hd.pos.set([q.x, q.y, q.z], (i * (ROUND + 1) + j) * 3);
      }
    }
    hd.pA.needsUpdate = true;
  };

  // The pairs: two sprites a pair, one warm and one cool.
  const PA: number[] = [];
  for (let i = 0; i < PAIRS; i++) PA.push(i, 1, i, -1);
  const pa = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(PA), 2));
  const pid = pa.x, sgn = pa.y, ph = hash2(vec2(pid, 7.7));
  const life = fract(U.t.div(PAIR_P).add(ph.x)), cyc = floor(U.t.div(PAIR_P).add(ph.x));
  const hb = hash2(vec2(pid.mul(3.1), cyc));
  const bx = hb.x.mul(28).sub(14), by = hb.y.mul(24).sub(8).add(footY);
  const br = length(vec2(bx, by.sub(footY)));
  const ang = hash2(vec2(cyc, pid)).x.mul(6.283);
  const sep = sin(life.mul(Math.PI)).mul(0.45);
  const off = RT.mul(cos(ang)).add(G.mul(sin(ang))).mul(sep.mul(sgn));
  const ppos = v3(O).add(RT.mul(bx.mul(S))).add(G.mul(by.mul(S))).add(NN.mul(0.35 * S)).add(off.mul(S));
  // Birth and annihilation flash; the pair glows softly between.
  const flash = exp(sq(life.div(0.04)).negate()).add(exp(sq(float(1).sub(life).div(0.035)).negate()).mul(1.6));
  // Pairs keep clear of the hall's well, and of the sheet not yet shown.
  const seen = sstep(2.2, 2.6, br).mul(sstep(U.reveal.sub(3), U.reveal.sub(6), br));
  const pm = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  pm.positionNode = ppos;
  pm.scaleNode = float(0.16 * S).mul(flash.mul(1.5).add(1)).mul(step0(seen));
  const vP = varying(vec3(sgn, flash, seen));
  pm.colorNode = (() => {
    const r = length(uv().sub(0.5)).mul(2);
    const spot = exp(sq(r.div(0.22)).negate()).add(exp(sq(r.div(0.6)).negate()).mul(0.15));
    // Matter warm, antimatter cool.
    const warm = sstep(-0.5, 0.5, vP.x);
    const tint = vec3(0.5, 0.8, 1.0).add(vec3(0.5, -0.1, -0.6).mul(warm));
    const col = tint.mul(0.07).add(vec3(1.0, 0.95, 0.9).mul(vP.y.mul(0.25)));
    return vec4(col.mul(spot).mul(vP.z).mul(U.fade), 1);
  })();
  const pairs = new Sprite(pm);
  pairs.count = PAIRS * 2;
  pairs.frustumCulled = false;
  pairs.renderOrder = 3;

  const group = new Group();
  group.add(sheet, ...handles.map(h => h.mesh), pairs);

  // A sheet point clear of the hall's well.
  const pick = (r: () => number, minR: number) => {
    for (let k = 0; k < 40; k++) {
      const x = (r() * 2 - 1) * 13, y = footY - 6 + r() * 20;
      if (Math.hypot(x, y - footY) > minR) return [x, y];
    }
    return [10, footY + 8];
  };
  // Each frame: the wells' places and depths, and new handles when old ones shut.
  const frame = () => {
    const t = U.t.value, f = U.fade.value;
    U.amp.value = ss(0.1, 0.7, f) * 0.55;
    U.reveal.value = 2 + f * 22;
    const on = ss(0.45, 0.8, f);
    for (let i = 0; i < HOLES; i++) {
      const x = t / HOLE_P + i * 0.618, life = x - Math.floor(x), [px, py] = pick(rng(i * 131 + Math.floor(x) * 7919), 3);
      // A hole opens fast, deepens and narrows, then pinches shut.
      wells[i].value.set(px, py, 2.6 * ss(0, 0.25, life) * ss(1, 0.8, life) * on, 0.6 - 0.35 * life);
    }
    for (let k = 0; k < HANDLES; k++) {
      const hd = handles[k], x = t / HANDLE_P + k * 0.37, cy = Math.floor(x), life = x - cy;
      const r = rng(k * 977 + cy * 104729 + 5);
      const [ax, ay] = pick(r, 3.5);
      let [bx2, by2] = pick(r, 3.5);
      // The two mouths stand three to seven radii apart.
      const dx = bx2 - ax, dy = by2 - ay, dl = Math.hypot(dx, dy) || 1, sp = Math.min(7, Math.max(3, dl));
      bx2 = ax + dx / dl * sp; by2 = ay + dy / dl * sp;
      const open = ss(0, 0.2, life) * ss(1, 0.8, life) * on;
      hd.open.value = open;
      wells[HOLES + k * 2].value.set(ax, ay, 1.3 * open, 0.45);
      wells[HOLES + k * 2 + 1].value.set(bx2, by2, 1.3 * open, 0.45);
      if (cy !== hd.cyc) {
        hd.cyc = cy;
        const H = 0.55 * sp;
        P[0].copy(sheetAt(ax, ay, -0.9)); P[1].copy(sheetAt(ax, ay, H));
        P[2].copy(sheetAt(bx2, by2, H)); P[3].copy(sheetAt(bx2, by2, -0.9));
        tube(hd);
      }
    }
  };
  return { id: 'foam', group, U, frame };
}

// 1 where x is above zero, else 0: a hidden sprite draws no pixels.
function step0(x) { return clamp(x.mul(1e4), 0, 1); }
