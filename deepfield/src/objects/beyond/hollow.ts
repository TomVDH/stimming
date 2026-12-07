// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Threshold 9, the hollow universe: the view turns inside out.
// The hall's flat lattice curls back into a shell; we lived on its inner skin.
// After the hollow-world maps: an engraved shell, open at both poles, with auroras.
// A central sun turns inside, half lit and half dark; the stars are motes within.
import { Fn, float, vec2, vec3, vec4, uniform, uv, varying, instancedBufferAttribute, texture3D, positionWorld, positionLocal, cameraPosition, sqrt, max, min, clamp, cos, sin, dot, exp, abs, fract, asin, atan, length, normalize, cross, fwidth } from 'three/tsl';
import { AdditiveBlending, CylinderGeometry, DoubleSide, Group, InstancedBufferAttribute, Mesh, MeshBasicNodeMaterial, SphereGeometry, Sprite, SpriteNodeMaterial, Vector3 } from 'three/webgpu';
import type { Ctx, Threshold } from '../beyond.ts';
import { SKIN as HALL_SKIN, FOAM, dipole, unit } from '../edge.ts';

// The hall's cells: N each way, as mirror.ts lays them.
const N = 8;
// The shell's radius, in hall radii.
const SHELL = 2.2;
// Past the hall the lattice runs at this many cells a step, jittered, so no moiré shows.
const SPARSE = 2, JITTER = 0.35;
// A copy's quad half width, in ball radii; the skin's depth, as a part of the radius.
const Q = 1.1, SKIN = 0.06;
// The shell turns about the view's up axis this fast, in radians a second.
const SPIN = 0.025;
// The polar openings start at this latitude.
const HOLE = 76 * Math.PI / 180;
// Engraved lines every 15 degrees; the bold ones every 45.
const LINE = Math.PI / 12, BOLD = Math.PI / 4;
// Star motes inside the shell.
const MOTES = 700;

const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const sq = (x) => x.mul(x);
const v3 = (v: Vector3) => vec3(v.x, v.y, v.z);
// An engraved line on x, every k: AA from the pixel's width.
const lineOn = (x, k) => { const g = x.div(k), w = max(fwidth(g), 1e-4); return float(1).sub(clamp(abs(fract(g.sub(0.5)).sub(0.5)).div(w), 0, 1)); };

function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function createHollow({ S, basis, noise }: Ctx): Threshold {
  const { rt, u, d } = basis, C = S / N, Rs = SHELL * S, R = C / 3;
  const RT = v3(rt), UP = v3(u), D = v3(d), centre = D.mul(-Rs);
  const cW = d.clone().multiplyScalar(-Rs);
  // spin: the shell's turn so far, set by the CPU; on: the shell, sun and auroras.
  const U = { fade: uniform(0), t: uniform(0), px: uniform(0.001), spin: uniform(0), on: uniform(0) };
  const turn = (v) => {
    // Rodrigues: a turn about up.
    const cs = cos(U.spin), sn = sin(U.spin);
    return v.mul(cs).add(cross(UP, v).mul(sn)).add(UP.mul(dot(UP, v)).mul(float(1).sub(cs)));
  };

  // The copies: the hall's lattice, carried on until it wraps the whole shell.
  const A: number[] = [], rmax = Math.PI * Rs, K = Math.ceil(rmax / C), jr = rng(4);
  for (let i = -K; i <= K; i++) for (let j = -K; j <= K; j++) {
    let x = i, y = j;
    if (Math.hypot(i, j) > N) {
      if (i % SPARSE || j % SPARSE) continue;
      x += (jr() * 2 - 1) * JITTER * SPARSE; y += (jr() * 2 - 1) * JITTER * SPARSE;
    }
    const rho = Math.hypot(x, y) * C;
    if (rho > rmax * 0.985) continue;
    A.push(rho, Math.atan2(y, x), (i + j) * Math.PI / 5, rho / rmax);
  }
  const a = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(A), 4));
  // curl: 0 keeps the flat lattice, 1 closes the shell.
  const curl = max(sstep(0.08, 0.75, U.fade), 1e-3);
  const e = RT.mul(cos(a.y)).add(UP.mul(sin(a.y)));
  // The lattice bends round a sphere whose radius shrinks to the shell's as it curls.
  const Rc = float(Rs).div(curl), th = a.x.div(Rc);
  // The small terms stay apart from the large one, for float precision.
  const bent = D.mul(cos(th).sub(1).mul(Rc)).add(e.mul(sin(th).mul(Rc)));
  const pos = centre.add(turn(bent.sub(centre)));
  // Inside out: copies on the far side face the eye; the near ones show their backs.
  const inward = normalize(centre.sub(pos)), toEye = normalize(cameraPosition.sub(pos));
  const facing = mix01(sstep(-0.25, 0.45, dot(inward, toEye)), U.on);
  // The polar openings hold no copies.
  const lat = asin(clamp(dot(normalize(pos.sub(centre)), UP), -1, 1));
  const open = mix01(sstep(HOLE, HOLE - 0.05, abs(lat)), U.on);
  const grow = sstep(a.w.mul(0.6), a.w.mul(0.6).add(0.15), U.fade);
  const cm = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  cm.positionNode = pos;
  cm.scaleNode = float(2 * Q * R).mul(clamp(grow.mul(open).mul(1e3), 0, 1));
  const vL = varying(grow.mul(open).mul(facing.mul(0.94).add(0.06))), vA = varying(a.z), vF = varying(facing);
  // The copy's cell, as the hall numbers it, so its foam matches the hall's copy.
  const vC = varying(vec3(cos(a.y), sin(a.y), 0).mul(a.x.div(C)));
  cm.colorNode = (() => {
    const q = uv().sub(0.5).mul(2 * Q), b2 = dot(q, q);
    // The hall's thin skin thickens as the shell closes, so far copies do not alias.
    const sk = mix01(float(SKIN / HALL_SKIN), U.on).mul(HALL_SKIN);
    const half = sqrt(max(float(1).sub(b2), 0)), halfI = sqrt(max(float(1).sub(sk).pow(2).sub(b2), 0));
    const shell = half.sub(halfI).div(sk);
    // The foam, the mottle and the warm side, as the hall draws them.
    const c = cos(vA), s = sin(vA);
    const p = vec3(q.x.mul(c).sub(q.y.mul(s)), q.x.mul(s).add(q.y.mul(c)), 0).mul(FOAM).add(vC.mul(0.371));
    const foam = sstep(0.36, 0.6, texture3D(noise, p).level(0).b);
    const mottle = texture3D(noise, vec3(q, 0.5).mul(1.6).add(vC.mul(0.53))).level(0).a.mul(0.6).add(0.7);
    const skin = dipole(unit(q), vec2(c, s), float(1)).mul(shell.mul(mottle).mul(0.018));
    const web = vec3(0.62, 0.58, 0.86).mul(half.mul(0.007).add(foam.mul(half).mul(0.025)));
    // A copy that faces the sun is lit gold by it.
    const lit = vec3(1.0, 0.8, 0.5).mul(half.mul(0.004).add(foam.mul(half).mul(0.014))).mul(vF).mul(U.on);
    return vec4(web.add(skin).add(lit).mul(vL).mul(U.fade), 1);
  })();
  const copies = new Sprite(cm);
  copies.count = A.length / 4;
  copies.frustumCulled = false;
  copies.renderOrder = 2;

  // The shell: brass engraving on faint glass, limb-bright, open at the poles.
  const pivot = new Group();
  pivot.position.copy(cW);
  const shm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: DoubleSide, blending: AdditiveBlending });
  shm.colorNode = Fn(() => {
    const p = normalize(positionLocal), out = normalize(positionWorld.sub(centre));
    const view = normalize(cameraPosition.sub(positionWorld));
    const vd = dot(out, view), near = sstep(-0.1, 0.1, vd);
    const limb = float(1).sub(abs(vd)).pow(3).mul(0.05);
    const la = asin(clamp(p.y, -1, 1)), lo = atan(p.x, p.z);
    const lines = max(lineOn(la, LINE), lineOn(lo, LINE)).mul(0.022).add(max(lineOn(la, BOLD), lineOn(lo, BOLD)).mul(0.03));
    const hole = sstep(HOLE, HOLE - 0.01, abs(la));
    const rimRing = exp(sq(abs(la).sub(HOLE).div(0.012)).negate()).mul(0.07);
    const brass = vec3(0.95, 0.75, 0.45);
    const col = brass.mul(lines.mul(near.mul(0.6).add(0.4)).add(limb).mul(hole).add(rimRing));
    return vec4(col.mul(U.on).mul(U.fade), 1);
  })();
  const shellM = new Mesh(new SphereGeometry(Rs * 1.04, 128, 64), shm);
  shellM.frustumCulled = false;
  shellM.renderOrder = 1;

  // The auroras: curtains hang from each polar rim into the hollow.
  const rimR = Rs * 1.04 * Math.cos(HOLE), rimY = Rs * 1.04 * Math.sin(HOLE), hang = Rs * 0.38;
  const aur = (top: boolean) => {
    const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: DoubleSide, blending: AdditiveBlending });
    m.colorNode = Fn(() => {
      // v: 0 at the rim, 1 at the curtain's hem.
      const p = positionLocal, v = float(0.5).sub(p.y.div(hang));
      const ang = atan(p.x, p.z);
      const fold = sin(ang.mul(9).add(sin(ang.mul(4).sub(U.t.mul(0.21))).mul(2.2)).add(U.t.mul(0.13)));
      const rays = sin(ang.mul(61).add(fold.mul(3)).add(U.t.mul(0.5))).mul(0.5).add(0.5);
      const curtain = rays.mul(rays).mul(fold.mul(0.4).add(0.6));
      // A bright green hem, fading to violet toward the rim.
      const col = vec3(0.3, 1.0, 0.55).mul(sstep(0.0, 0.85, v)).add(vec3(0.6, 0.35, 1.0).mul(sstep(0.7, 0.0, v).mul(0.6)));
      const edge = sstep(1.0, 0.85, v).mul(sstep(0.0, 0.1, v));
      return vec4(col.mul(curtain).mul(edge).mul(0.035).mul(U.on).mul(U.fade), 1);
    })();
    const mesh = new Mesh(new CylinderGeometry(rimR * 0.97, rimR * 1.25, hang, 256, 1, true), m);
    if (!top) mesh.rotation.x = Math.PI;
    mesh.position.y = (top ? 1 : -1) * (rimY - hang / 2);
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    return mesh;
  };
  // The pivot's y runs along the view's up, so the poles sit top and bottom.
  pivot.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), u);
  const spinner = new Group();
  spinner.add(shellM, aur(true), aur(false));
  pivot.add(spinner);

  // The central sun: half lit and half dark, it turns; a corona and long rays round it.
  const sunM = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  sunM.positionNode = vec3(cW.x, cW.y, cW.z);
  sunM.scaleNode = float(2.6 * S);
  sunM.colorNode = Fn(() => {
    const q = uv().sub(0.5).mul(2), r = length(q), rd = float(0.16);
    const z = sqrt(max(float(1).sub(sq(r.div(rd))), 0));
    const p = vec3(q.div(rd), z), Ld = vec3(cos(U.t.mul(0.3)), 0.25, sin(U.t.mul(0.3))).normalize();
    const day = sstep(-0.06, 0.12, dot(p, Ld));
    const disc = sstep(1.0, 0.96, r.div(rd));
    const face = vec3(1.0, 0.86, 0.6).mul(1.6).mul(day).add(vec3(0.3, 0.07, 0.03).mul(float(1).sub(day)).mul(0.3)).mul(z.mul(0.5).add(0.5));
    const ang = atan(q.y, q.x);
    const rays = sin(ang.mul(13).add(sin(ang.mul(5).add(U.t.mul(0.2))).mul(2))).mul(0.5).add(0.5);
    const outR = max(r.sub(rd), 0);
    const corona = exp(outR.div(0.06).negate()).mul(0.3).add(rays.mul(rays).mul(rays).mul(rays).mul(exp(outR.div(0.32).negate())).mul(0.06));
    const pulse = sin(U.t.mul(0.8)).mul(0.06).add(1);
    return vec4(face.mul(disc).add(vec3(1.0, 0.8, 0.55).mul(corona.mul(float(1).sub(disc)))).mul(pulse).mul(U.on).mul(U.fade), 1);
  })();
  const sun = new Sprite(sunM);
  sun.frustumCulled = false;
  sun.renderOrder = 3;

  // The stars: motes within the hollow, each twinkling on its own beat.
  const r = rng(9), MA: number[] = [];
  for (let k = 0; k < MOTES; k++) {
    const v = new Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1);
    if (v.lengthSq() > 1 || v.lengthSq() < 0.08) { k--; continue; }
    v.multiplyScalar(Rs * 0.92).add(cW);
    MA.push(v.x, v.y, v.z, r());
  }
  const ma = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(MA), 4));
  const mm = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  mm.positionNode = centre.add(turn(ma.xyz.sub(centre)));
  mm.scaleNode = float(0.035 * S);
  const tw = varying(sin(U.t.mul(ma.w.mul(2).add(0.6)).add(ma.w.mul(40))).mul(0.5).add(0.5));
  mm.colorNode = (() => {
    const rr = length(uv().sub(0.5)).mul(2);
    return vec4(vec3(1.0, 0.92, 0.8).mul(exp(sq(rr.div(0.3)).negate())).mul(tw.mul(tw).mul(0.08)).mul(U.on).mul(U.fade), 1);
  })();
  const motes = new Sprite(mm);
  motes.count = MOTES;
  motes.frustumCulled = false;
  motes.renderOrder = 2;

  const group = new Group();
  group.add(pivot, copies, motes, sun);
  // The turn starts once the shell has closed, and the shell, copies and motes share it.
  let spin = 0, last = 0;
  const frame = () => {
    const t = U.t.value, f = U.fade.value;
    U.on.value = ss(0.55, 1, f);
    spin += Math.max(0, t - last) * SPIN * ss(0.75, 1, f);
    last = t;
    // The turn unwinds as the shell opens again, so the flat hall comes back square.
    if (f <= 0) spin = 0;
    const shown = spin * ss(0.7, 0.95, f);
    U.spin.value = shown;
    spinner.rotation.y = shown;
  };
  // The hall's own copies give way to these, which take their places.
  return { id: 'hollow', group, U, frame, hideMirror: true };
}

// A blend from 1 toward x as k rises from 0 to 1.
function mix01(x, k) { return float(1).add(x.sub(1).mul(k)); }
