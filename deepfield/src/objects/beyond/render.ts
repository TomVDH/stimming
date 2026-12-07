// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Threshold 6, render distance: past the hall the world has not loaded.
// Copies go to wireframe, then to coarse blocks; a bare grid floor runs to the horizon.
// A load mark turns round the hall, as if the rest were still on its way.
import { float, vec2, vec3, vec4, uniform, uv, varying, attribute, instancedBufferAttribute, positionWorld, cameraPosition, normalLocal, max, clamp, dot, fract, floor, exp, abs, length, mix, step } from 'three/tsl';
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, DoubleSide, EdgesGeometry, Float32BufferAttribute, Group, IcosahedronGeometry,
  InstancedBufferAttribute, InstancedMesh, LineBasicNodeMaterial, LineSegments, Matrix4, Mesh, MeshBasicNodeMaterial, PlaneGeometry,
  Quaternion, Sprite, SpriteNodeMaterial, Vector3,
} from 'three/webgpu';
import type { Ctx, Threshold } from '../beyond.ts';

// The hall's cells: N each way, as mirror.ts lays them, each copy turned TWIST more.
const N = 8, TWIST = Math.PI / 5;
// Wireframe copies run from N to WIRE cells out; blocks to FINE, coarse blocks to BLOCK.
const WIRE = 15, FINE = 21, BLOCK = 30;
// Chunks that never loaded: the near blocks miss HOLES of them, the far edge FAR_HOLES.
const HOLES = 0.15, FAR_HOLES = 0.85;
// A block with no texture shows the magenta check: this part of them.
const NO_TEX = 0.04;
// The load mark over the hall: its dots, its radius and a dot's size, in hall radii.
const DOTS = 12, RING = 0.42, DOT = 0.16;
// The floor sits this far below the hall, in hall radii; a grid line runs every GRID.
const FLOOR = 1.5, GRID = 0.5;

const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
const sq = (x) => x.mul(x);
const v3 = (v: Vector3) => vec3(v.x, v.y, v.z);

function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function createRender({ S, basis, noise: _noise }: Ctx): Threshold {
  const { rt, u, d } = basis, rand = rng(6), C = S / N;
  const U = { fade: uniform(0), t: uniform(0), px: uniform(0.001) };
  const cellAt = (i: number, j: number) => rt.clone().multiplyScalar(i * C).addScaledVector(u, j * C);
  // th: the fade at which a copy loads; near rings load first.
  const ring = (r: number, r0: number, r1: number, lo: number, hi: number) => lo + (hi - lo) * (r - r0) / (r1 - r0) + rand() * 0.06;

  // The wireframe copies: one line set; copies sort by th, so a draw range shows those loaded.
  const ico = new EdgesGeometry(new IcosahedronGeometry(C / 3, 1), 1), ep = ico.attributes.position.array as Float32Array;
  const wires: { i: number; j: number; th: number }[] = [];
  for (let i = -WIRE; i <= WIRE; i++) for (let j = -WIRE; j <= WIRE; j++) {
    const r = Math.hypot(i, j);
    if (r > N && r <= WIRE) wires.push({ i, j, th: ring(r, N, WIRE, 0.05, 0.45) });
  }
  wires.sort((p, q) => p.th - q.th);
  const lp: number[] = [], lth: number[] = [], q = new Quaternion(), v = new Vector3();
  for (const w of wires) {
    const c = cellAt(w.i, w.j);
    q.setFromAxisAngle(d, (w.i + w.j) * TWIST);
    for (let k = 0; k < ep.length; k += 3) {
      v.set(ep[k], ep[k + 1], ep[k + 2]).applyQuaternion(q).add(c);
      lp.push(v.x, v.y, v.z);
      lth.push(w.th);
    }
  }
  const perCopy = ep.length / 3;
  const lg = new BufferGeometry();
  lg.setAttribute('position', new Float32BufferAttribute(lp, 3));
  lg.setAttribute('th', new Float32BufferAttribute(lth, 1));
  const lm = new LineBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  lm.colorNode = (() => {
    const th = attribute('th', 'float');
    // A copy flashes as it pops in, then holds a dim debug green.
    const pop = exp(sq(U.fade.sub(th).div(0.035)).negate()).mul(2.5).add(1);
    const far = float(1).sub(th.mul(0.9));
    return vec4(vec3(0.30, 1.0, 0.55).mul(0.045).mul(pop).mul(far).mul(U.fade), 1);
  })();
  const lines = new LineSegments(lg, lm);
  lines.frustumCulled = false;
  lines.renderOrder = 2;

  // The blocks: past the wireframes, copies stand as plain boxes; farther, one box spans four cells.
  type Blk = { i: number; j: number; s: number; th: number; tex: number };
  const blks: Blk[] = [];
  for (let i = -BLOCK; i <= BLOCK; i++) for (let j = -BLOCK; j <= BLOCK; j++) {
    const r = Math.hypot(i, j);
    if (r <= WIRE || r > BLOCK || rand() < HOLES + (FAR_HOLES - HOLES) * (r - WIRE) / (BLOCK - WIRE)) continue;
    const coarse = r > FINE;
    if (coarse && (i % 2 || j % 2)) continue;
    blks.push({ i: coarse ? i + 0.5 : i, j: coarse ? j + 0.5 : j, s: coarse ? 1.55 : 0.6, th: ring(r, WIRE, BLOCK, 0.35, 0.85), tex: rand() < NO_TEX ? 1 : 0 });
  }
  blks.sort((p, q2) => p.th - q2.th);
  const bm = new MeshBasicNodeMaterial({ depthWrite: true, depthTest: true });
  const BA: number[] = [];
  for (const b of blks) BA.push(b.th, b.tex, rand(), 0);
  const ba = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(BA), 4));
  const vTh = varying(ba.x), vTex = varying(ba.y), vShade = varying(ba.z);
  bm.colorNode = (() => {
    // The box's axes are the view's: x right, y up, z toward the eye.
    const lit = max(dot(normalLocal, vec3(0.5, 0.8, 0.35).normalize()), 0).mul(0.55).add(0.45);
    const grey = vec3(0.58, 0.6, 0.64).mul(vShade.mul(0.25).add(0.85));
    const cuv = floor(uv().mul(4)), check = fract(cuv.x.add(cuv.y).mul(0.5)).mul(2);
    const missing = mix(vec3(0.02, 0.0, 0.02), vec3(1.0, 0.0, 0.85), check);
    const pop = exp(sq(U.fade.sub(vTh).div(0.03)).negate()).mul(2).add(1);
    return vec4(mix(grey, missing, vTex).mul(lit).mul(0.035).mul(pop).mul(U.fade), 1);
  })();
  const blocks = new InstancedMesh(new BoxGeometry(1, 1, 1), bm, blks.length);
  const m4 = new Matrix4(), turn = new Matrix4().makeBasis(rt, u, d), sc = new Vector3();
  blks.forEach((b, k) => {
    m4.copy(turn).scale(sc.setScalar(b.s * C)).setPosition(cellAt(b.i, b.j));
    blocks.setMatrixAt(k, m4);
  });
  blocks.frustumCulled = false;
  blocks.renderOrder = 3;

  // The floor: a bare grid below the hall, fading toward the horizon.
  const fm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: DoubleSide, blending: AdditiveBlending });
  fm.colorNode = (() => {
    const p = positionWorld, G = GRID * S;
    const g = vec2(dot(p, v3(rt)), dot(p, v3(d))).div(G);
    // A pixel's width, in grid cells; lines thinner than that fade out.
    const w = max(length(p.sub(cameraPosition)).mul(U.px).div(G), 1e-4);
    const lineOf = (x, k) => sstep(w.mul(1.2).div(k), 0, abs(fract(x.div(k).add(0.5)).sub(0.5)));
    const fine = max(lineOf(g.x, 1), lineOf(g.y, 1)).mul(sstep(0.3, 0.08, w));
    const major = max(lineOf(g.x, 5), lineOf(g.y, 5)).mul(sstep(1.5, 0.4, w));
    const fog = exp(dot(p, p).div((36 * S) ** 2).negate());
    return vec4(vec3(0.32, 0.56, 0.82).mul(fine.mul(0.05).add(major.mul(0.10))).mul(fog).mul(U.fade), 1);
  })();
  const floor_ = new Mesh(new PlaneGeometry(1, 1), fm);
  floor_.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(rt, d.clone().negate(), u));
  floor_.position.copy(u).multiplyScalar(-FLOOR * S);
  floor_.scale.setScalar(240 * S);
  floor_.frustumCulled = false;
  floor_.renderOrder = 1;

  // The load mark: dots round the hall; a bright head chases round.
  const DA: number[] = [];
  for (let k = 0; k < DOTS; k++) {
    const a = Math.PI / 2 - (k / DOTS) * Math.PI * 2;
    const p = rt.clone().multiplyScalar(Math.cos(a) * RING * S).addScaledVector(u, Math.sin(a) * RING * S);
    DA.push(p.x, p.y, p.z, k / DOTS);
  }
  const da = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(DA), 4));
  const sm = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  sm.positionNode = da.xyz;
  sm.scaleNode = float(DOT * S);
  const lag = fract(U.t.mul(0.9).sub(da.w));
  const vDot = varying(exp(lag.mul(-6)).mul(0.65).add(0.35));
  sm.colorNode = (() => {
    // A crisp disc with a soft glow, as a screen's load mark.
    const r = length(uv().sub(0.5)).mul(2);
    const disc = sstep(0.62, 0.5, r).add(exp(r.mul(r).mul(-4)).mul(0.25));
    const on = sstep(0.6, 0.85, U.fade);
    return vec4(vec3(0.85, 0.9, 1.0).mul(0.5).mul(vDot).mul(disc).mul(on), 1);
  })();
  const mark = new Sprite(sm);
  mark.count = DOTS;
  mark.frustumCulled = false;
  mark.renderOrder = 4;

  const group = new Group();
  group.add(floor_, lines, blocks, mark);
  const upTo = <T extends { th: number }>(xs: T[], f: number) => { let lo = 0, hi = xs.length; while (lo < hi) { const m = (lo + hi) >> 1; if (xs[m].th < f) lo = m + 1; else hi = m; } return lo; };
  // Only the copies loaded so far draw.
  const frame = () => {
    const f = U.fade.value;
    const nw = upTo(wires, f), nb = upTo(blks, f);
    // An empty draw warns in the console, so an empty set hides.
    lg.setDrawRange(0, nw * perCopy);
    lines.visible = nw > 0;
    blocks.count = nb;
    blocks.visible = nb > 0;
  };
  return { id: 'render', group, U, frame };
}
