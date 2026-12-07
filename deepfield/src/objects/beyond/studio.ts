// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Threshold 8, the studio set: the edge of the universe is a painted backdrop.
// The hall of mirrors is paint on a canvas drop; our ball is a prop on a wire.
// Round it stand scaffolding, lamps in haze, and an empty director's chair.
// Each lamp throws its own shadow of the ball, so the ball has several shadows.
import { Fn, Loop, float, int, varying, reflect, vec2, vec3, vec4, uniform, uniformArray, uv, attribute, instancedBufferAttribute, texture, texture3D, positionLocal, positionWorld, normalLocal, normalWorld, cameraPosition, max, min, clamp, sqrt, cos, sin, dot, exp, abs, fract, floor, atan, length, normalize, mix, step, pow, fwidth } from 'three/tsl';
import {
  AdditiveBlending, CanvasTexture, CatmullRomCurve3, CylinderGeometry, Group, InstancedBufferAttribute, InstancedMesh, Matrix3, Matrix4,
  Mesh, MeshBasicNodeMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, Sprite, SpriteNodeMaterial, Vector3, Vector4,
} from 'three/webgpu';
import type { Ctx, Threshold } from '../beyond.ts';
import { Q, copyLook } from './copy.ts';
import { FOAM } from '../edge.ts';
import { Builder, along, rng, sstep, ss } from './kit.ts';

// Our ball's radius once it has swelled, in hall radii.
const RB = 0.35;
// The view looks down on the set at this angle.
const ELEV = 4 * Math.PI / 180;
// Units below are ball radii; our ball's centre is the origin.
// FLOOR: the stage floor. DZ: the drop's plane. DW, DT: its half width and its top.
const FLOOR = -6.2, DZ = -2.5, DW = 11, DT = 7.5, GRID = 11, WALL = -9;
// The hall as mirror.ts lays it out: the step, the turn per step, the light kept per layer.
const SPACE = 3, TWIST = Math.PI / 5, FOG = 0.42;
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

// The lamps: place, aim, colour, power, cone in degrees, barn doors as half tangents, haze.
const TUNG = [1.0, 0.78, 0.56], WARM = [1.0, 0.84, 0.68];
const LAMPS = [
  { p: V(-6.5, 2.2, 7.5), aim: V(0.3, -0.1, 0), col: TUNG, I: 110, outer: 22, inner: 9, da: 0.42, db: 0.32, haze: 0.3, at: 'floor', size: 1.25 },
  { p: V(7.2, -2.2, 6.4), aim: V(-0.3, 0.1, 0), col: TUNG, I: 95, outer: 20, inner: 8, da: 0.4, db: 0.34, haze: 0.3, at: 'floor', size: 1.25 },
  { p: V(-4.6, 10.2, 3.0), aim: V(-5.5, 2.8, DZ), col: WARM, I: 40, outer: 28, inner: 12, da: 0.55, db: 0.5, haze: 0.3, at: 'grid', size: 0.9 },
  { p: V(4.8, 10.2, 2.4), aim: V(5.8, 1.6, DZ), col: WARM, I: 40, outer: 28, inner: 12, da: 0.55, db: 0.5, haze: 0.3, at: 'grid', size: 0.9 },
  { p: V(-9.5, 13.0, -3.9), aim: V(0, 0, 0), col: WARM, I: 150, outer: 9, inner: 4, da: 9, db: 9, haze: 0.8, at: 'back', size: 0.9 },
  { p: V(10.0, 12.6, -3.9), aim: V(0.3, -0.2, 0), col: WARM, I: 130, outer: 9, inner: 4, da: 9, db: 9, haze: 0.8, at: 'back', size: 0.9 },
  { p: V(-15.5, 12.3, 0.2), aim: V(-8.0, -1.5, DZ), col: TUNG, I: 70, outer: 17, inner: 7, da: 0.36, db: 0.45, haze: 0.35, at: 'tower', size: 1 },
  { p: V(15.5, 12.3, 0.2), aim: V(8.5, -2.5, DZ), col: TUNG, I: 70, outer: 17, inner: 7, da: 0.36, db: 0.45, haze: 0.35, at: 'tower', size: 1 },
].map(l => {
  const dir = l.aim.clone().sub(l.p).normalize();
  const rt = new Vector3().crossVectors(dir, V(0, 1, 0)).normalize(), up = new Vector3().crossVectors(rt, dir);
  return { ...l, dir, rt, up };
});

// The prop kinds: albedo and gloss strength, then glow and gloss sharpness.
const K = { STEEL: 0, BODY: 1, VENT: 2, YOKE: 3, WOOD: 4, CANVAS: 5, SAND: 6, CABLE: 7, PIPE: 8, BOARD: 9, ROPE: 10, CLAMP: 11 };
const ALB = [[0.3, 0.31, 0.33, 0.6], [0.02, 0.02, 0.022, 0.35], [0, 0, 0, 0], [0.05, 0.05, 0.055, 0.4], [0.36, 0.22, 0.11, 0.15], [0.028, 0.028, 0.03, 0.02],
  [0.15, 0.13, 0.09, 0], [0.014, 0.014, 0.016, 0.5], [0.035, 0.035, 0.037, 0.45], [0.26, 0.2, 0.13, 0.04], [0.5, 0.45, 0.36, 0], [0.4, 0.41, 0.42, 0.7]];
const EMI = [[0, 0, 0, 20], [0, 0, 0, 14], [0.9, 0.62, 0.38, 1], [0, 0, 0, 18], [0, 0, 0, 10], [0, 0, 0, 4],
  [0, 0, 0, 2], [0, 0, 0, 26], [0, 0, 0, 22], [0, 0, 0, 4], [0, 0, 0, 2], [0, 0, 0, 30]];

const sq = (x) => x.mul(x);
const hash = (v) => fract(sin(dot(v, vec2(12.9898, 78.233))).mul(43758.5453));
const AMB = vec3(0.012, 0.013, 0.017), VIO = vec3(0.42, 0.36, 0.72), BOUNCE = vec3(0.05, 0.045, 0.06);

// The chair's back: black canvas, the word stencilled in white.
function chairBack() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0b0b0c'; g.fillRect(0, 0, c.width, c.height);
  // The weave of the canvas, faint.
  g.globalAlpha = 0.08; g.fillStyle = '#fff';
  for (let x = 0; x < c.width; x += 3) g.fillRect(x, 0, 1, c.height);
  for (let y = 0; y < c.height; y += 3) g.fillRect(0, y, c.width, 1);
  g.globalAlpha = 1;
  g.fillStyle = '#e9e4d8'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 92px "Arial Black", "Helvetica Neue", Arial, sans-serif';
  g.fillText('DIRECTOR', c.width / 2, c.height / 2 + 4, c.width - 40);
  // Stencil bridges: thin gaps cut through the letters.
  g.fillStyle = '#0b0b0c';
  for (let x = 36; x < c.width - 30; x += 57) g.fillRect(x, 0, 5, c.height);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

// A small lit sign on the far wall.
function exitSign() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 96;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0d7a3a'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#e8fff0'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 64px "Helvetica Neue", Arial, sans-serif';
  g.fillText('EXIT', c.width / 2, c.height / 2 + 3);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export function createStudio({ R, S, basis, noise }: Ctx): Threshold {
  const { rt, u, d } = basis;
  // t0: the clock at the pick. rb: our ball's radius now, in Mpc.
  // toRig, toRigN: world to the rig's frame. camL: the eye in the rig. pxL: a pixel there, in ball radii.
  // C: the ball's centre in the rig, as it swings. cR, cU, cB: the eye's axes in the rig.
  const U = {
    fade: uniform(0), t: uniform(0), px: uniform(0.001), t0: uniform(0), rb: uniform(1), pxL: uniform(0.01), nL: uniform(LAMPS.length, 'int'),
    toRig: uniform(new Matrix4()), toRigN: uniform(new Matrix3()), camL: uniform(new Vector3()), C: uniform(new Vector3()),
    cR: uniform(new Vector3(1, 0, 0)), cU: uniform(new Vector3(0, 1, 0)), cB: uniform(new Vector3(0, 0, 1)), turn: uniform(0),
  };
  const LA = uniformArray(LAMPS.map(l => new Vector4(l.p.x, l.p.y, l.p.z, l.I)), 'vec4');
  const LB = uniformArray(LAMPS.map(l => new Vector4(l.dir.x, l.dir.y, l.dir.z, Math.cos(l.outer * Math.PI / 180))), 'vec4');
  const LC = uniformArray(LAMPS.map(l => new Vector4(l.col[0], l.col[1], l.col[2], Math.cos(l.inner * Math.PI / 180))), 'vec4');
  const LR = uniformArray(LAMPS.map(l => new Vector4(l.rt.x, l.rt.y, l.rt.z, l.da)), 'vec4');
  const LU = uniformArray(LAMPS.map(l => new Vector4(l.up.x, l.up.y, l.up.z, l.db)), 'vec4');
  const KA = uniformArray(ALB.map(a => new Vector4(...a)), 'vec4'), KE = uniformArray(EMI.map(a => new Vector4(...a)), 'vec4');
  const tt = U.t.sub(U.t0);
  const rigP = () => U.toRig.mul(vec4(positionWorld, 1)).xyz;
  const rigN = () => normalize(U.toRigN.mul(normalWorld));

  // The light of every lamp at P: its cone, its barn doors, and the shadows of the ball and its wire.
  const light = (P, N, Vw, gloss, shadows = true) => {
    const diff = vec3(0).toVar(), spec = vec3(0).toVar();
    Loop({ start: 0, end: U.nL, type: 'int', name: 'il' }, ({ il }) => {
      const A = LA.element(il).toVar(), B = LB.element(il).toVar(), Cc = LC.element(il).toVar(), Rr = LR.element(il).toVar(), Uu = LU.element(il).toVar();
      const v = P.sub(A.xyz).toVar(), dist = length(v).toVar(), vn = v.div(dist).toVar();
      const c = dot(vn, B.xyz).toVar(), ci = max(c, 0.05);
      const door = sstep(Rr.w, Rr.w.mul(0.8), abs(dot(vn, Rr.xyz).div(ci))).mul(sstep(Uu.w, Uu.w.mul(0.8), abs(dot(vn, Uu.xyz).div(ci))));
      const L = vn.negate().toVar();
      const att = A.w.div(dist.mul(dist).add(1)).mul(sstep(B.w, Cc.w, c)).mul(door).toVar();
      let sh = float(1);
      if (shadows) {
        // The ball: a soft disc of shadow, wider the further it falls.
        const tq = clamp(dot(U.C.sub(P), L), 0, dist);
        const pw = tq.div(max(dist.sub(tq), 0.5)).mul(0.15).add(0.03);
        const ball = sstep(float(1).sub(pw), float(1).add(pw), length(U.C.sub(P.add(L.mul(tq)))));
        // The wire: a thin line of shadow above the ball.
        const lxz = vec2(L.x, L.z), sw = clamp(dot(U.C.xz.sub(P.xz), lxz).div(max(dot(lxz, lxz), 1e-4)), 0, dist);
        const yw = P.y.add(L.y.mul(sw)), inW = step(U.C.y.add(1), yw).mul(step(yw, GRID));
        const ww = sw.div(max(dist.sub(sw), 0.5)).mul(0.05).add(0.01);
        const wire = float(1).sub(inW.mul(sstep(ww.add(0.012), 0, length(P.xz.add(lxz.mul(sw)).sub(U.C.xz)))).mul(float(0.012).div(ww.add(0.012))).mul(0.8));
        sh = ball.mul(wire);
      }
      // Every lamp leaks a little light round its can, through the vents.
      const leak = A.w.mul(0.004).div(dist.mul(dist).add(1));
      diff.addAssign(Cc.xyz.mul(att.mul(sh).add(leak).mul(max(dot(N, L), 0))));
      spec.addAssign(Cc.xyz.mul(att.mul(pow(max(dot(N, normalize(L.add(Vw))), 0), gloss)).mul(sh)));
    });
    // The lit drop throws a soft bounce back into the room.
    const toD = vec3(clamp(P.x, -DW, DW), clamp(P.y, FLOOR, DT), DZ).sub(P), dd = length(toD);
    diff.addAssign(BOUNCE.mul(max(dot(N, toD.div(max(dd, 0.01))), 0).mul(0.5).add(0.5).mul(float(30).div(dd.mul(dd).add(30)))));
    return { diff, spec };
  };

  // The far wall: grey acoustic panels in the dark, and the sign's green.
  const SIGN = V(-19, 3.6, WALL + 0.05);
  const wm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  wm.colorNode = Fn(() => {
    const P = rigP(), N = vec3(0, 0, 1), Vw = normalize(U.camL.sub(P));
    const gx = P.x.div(2.4), gy = P.y.sub(FLOOR).div(1.2), fx = fract(gx), fy = fract(gy);
    const seam = sstep(0.02, 0.05, fx).mul(sstep(0.98, 0.95, fx)).mul(sstep(0.03, 0.07, fy)).mul(sstep(0.97, 0.93, fy));
    const fab = texture3D(noise, vec3(P.x.mul(0.6), P.y.mul(0.6), 0.2)).level(0).a.mul(0.3).add(0.85);
    const alb = vec3(0.05, 0.052, 0.058).mul(fab).mul(seam.mul(0.6).add(0.4));
    const { diff } = light(P, N, Vw, float(4), false);
    // The sign lights the wall round it.
    const ds = length(P.xy.sub(vec2(SIGN.x, SIGN.y)));
    const green = vec3(0.05, 0.6, 0.18).mul(0.35).div(ds.mul(ds).add(0.8));
    // High on the wall the house lights are off; low down, the set's spill.
    const fall = sstep(16, 0, P.y);
    return vec4(alb.mul(diff.add(AMB.mul(2)).add(green)).mul(fall.mul(0.7).add(0.3)), sstep(0.55, 1, U.fade));
  })();
  const wall = new Mesh(new PlaneGeometry(110, 50), wm);
  wall.position.set(0, FLOOR + 25, WALL);
  wall.renderOrder = 5;

  // The chair's place and turn; its legs and the stands' feet shade the floor.
  const CH = V(6.0, FLOOR, 3.8), YAW = -0.9;
  const chairM4 = new Matrix4().makeRotationY(YAW).setPosition(CH);
  const aoP: Vector4[] = [];
  for (const l of LAMPS.filter(l => l.at === 'floor')) aoP.push(new Vector4(l.p.x, l.p.z, 1.4, 0.5));
  for (const sx of [-1, 1]) aoP.push(new Vector4(sx * 15.5, 0.2, 2.2, 0.35));
  for (const [x, z] of [[-0.36, -0.28], [0.36, -0.28], [-0.36, 0.26], [0.36, 0.26]]) {
    const q = V(x, 0, z).applyMatrix4(chairM4);
    aoP.push(new Vector4(q.x, q.z, 0.25, 0.4));
  }
  aoP.push(new Vector4(CH.x, CH.z, 0.7, 0.35));

  // The stage floor: painted grey, scuffed, splashed with the drop's paint, tape on its marks.
  const fm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  fm.colorNode = Fn(() => {
    const P = rigP(), N = vec3(0, 1, 0), Vw = normalize(U.camL.sub(P)), x = P.x, z = P.z;
    const base = texture3D(noise, vec3(x.mul(0.05), z.mul(0.05), 0.4)).level(0).g.mul(0.5).add(0.75);
    const scuff = sstep(0.7, 0.85, texture3D(noise, vec3(x.mul(0.6), z.mul(0.05), 0.7)).level(0).a).mul(0.25);
    let alb = vec3(0.14, 0.135, 0.128).mul(base).add(scuff.mul(0.05));
    // Paint dropped while the drop was painted on this floor.
    const gc = floor(vec2(x, z).div(0.16)), h = hash(gc), h2 = hash(gc.add(7.7));
    const band = sstep(DZ - 0.5, DZ + 0.2, z).mul(sstep(DZ + 4.5, DZ + 1, z)).mul(sstep(DW + 1, DW - 2, abs(x)));
    const spot = step(0.9, h).mul(band).mul(sstep(0.075, 0.03, length(fract(vec2(x, z).div(0.16)).sub(0.5)).mul(0.16)));
    const pc = mix(mix(vec3(0.3, 0.24, 0.55), vec3(0.08, 0.12, 0.36), step(0.4, h2)), vec3(0.7, 0.45, 0.18), step(0.8, h2));
    alb = mix(alb, pc, spot.mul(0.9));
    // Tape: a yellow X under the ball, white marks at the lamp stands.
    const tx = (cx, cz, a, len, w) => {
      const ca = Math.cos(a), sa = Math.sin(a);
      const lx = x.sub(cx).mul(ca).add(z.sub(cz).mul(sa)), lz = z.sub(cz).mul(ca).sub(x.sub(cx).mul(sa));
      return sstep(len, len - 0.02, abs(lx)).mul(sstep(w, w - 0.012, abs(lz)));
    };
    const yel = max(tx(0, 0, Math.PI / 4, 0.32, 0.035), tx(0, 0, -Math.PI / 4, 0.32, 0.035));
    const wht = max(max(tx(-6.5, 7.5, 0, 0.25, 0.03), tx(-6.5, 7.5, Math.PI / 2, 0.12, 0.03)), max(tx(7.5, 6.2, 0, 0.25, 0.03), tx(7.5, 6.2, Math.PI / 2, 0.12, 0.03)));
    alb = mix(alb, vec3(0.75, 0.6, 0.12), yel);
    alb = mix(alb, vec3(0.75, 0.74, 0.7), wht);
    // Contact shadows: under the drop's hem, the stands, the chair and the towers.
    let ao = float(1).sub(sstep(0.9, 0, z.sub(DZ)).mul(step(DZ, z)).mul(sstep(DW + 0.4, DW - 0.4, abs(x))).mul(0.7));
    for (const a of aoP) ao = ao.mul(float(1).sub(sstep(a.z, 0, length(vec2(x.sub(a.x), z.sub(a.y)))).mul(a.w)));
    const { diff, spec } = light(P, N, Vw, float(10));
    const ballL = VIO.mul(0.5).mul(max(dot(N, normalize(U.C.sub(P))), 0)).div(sq(length(U.C.sub(P))).add(0.6));
    // The polished floor mirrors the lit drop, soft and faint.
    const Rv = reflect(Vw.negate(), N), tr = float(DZ).sub(z).div(min(Rv.z, -1e-3)), H = P.add(Rv.mul(tr));
    const onD = step(0, tr).mul(sstep(DW, DW - 1.5, abs(H.x))).mul(sstep(FLOOR, FLOOR + 0.6, H.y)).mul(sstep(DT, DT - 1.5, H.y));
    const { diff: dl } = light(vec3(H.x, H.y, DZ), vec3(0, 0, 1), vec3(0, 0, 1), float(1), false);
    const fres = pow(float(1).sub(max(dot(N, Vw), 0)), 5).mul(0.5).add(0.02);
    const refl = dl.mul(vec3(0.28, 0.25, 0.42)).mul(onD).mul(fres).mul(exp(tr.div(-45))).mul(1.6).mul(texture3D(noise, vec3(x.mul(0.3), z.mul(0.3), 0.1)).level(0).g.mul(0.5).add(0.6));
    return vec4(alb.mul(diff.add(AMB).add(ballL)).add(spec.mul(0.08)).add(refl).mul(ao), U.fade);
  })();
  const floorM = new Mesh(new PlaneGeometry(120, 44).rotateX(-Math.PI / 2), fm);
  floorM.position.set(0, FLOOR, WALL + 22);
  floorM.renderOrder = 5.02;

  // The drop: the hall of mirrors, in paint, on canvas sewn from widths.
  const DCY = (DT + FLOOR) / 2;
  const dm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  dm.colorNode = Fn(() => {
    const P0 = rigP(), p = P0.xy.toVar(), pxw = max(fwidth(p.x), 1e-4);
    // The widths do not line up quite true at the seams.
    const wid = floor(p.x.div(DW * 2 / 3).add(1.5));
    const pp = p.add(vec2(wid.mul(0.013), wid.mul(-0.02))).toVar();
    // The painted sky: long strokes that turn with the field.
    const ang = texture3D(noise, vec3(pp.mul(0.045), 0.31)).level(0).g.mul(6.28);
    const ca = cos(ang), sa = sin(ang);
    const sp = vec2(pp.x.mul(ca).add(pp.y.mul(sa)), pp.y.mul(ca).sub(pp.x.mul(sa)));
    const stroke = texture3D(noise, vec3(sp.x.mul(0.05), sp.y.mul(0.6), 0.47)).level(0).a.toVar();
    const col = mix(vec3(0.018, 0.02, 0.045), vec3(0.05, 0.04, 0.085), stroke).toVar();
    // Painted stars: dabs, a few with a cross.
    const gs = pp.div(0.5), gc = floor(gs), h1 = hash(gc), so = vec2(hash(gc.add(17.3)), hash(gc.add(41.1))).mul(0.7).add(0.15);
    const so2 = fract(gs).sub(so), sd = length(so2).mul(0.5), sr = h1.sub(0.82).mul(0.22).add(0.012);
    const cross = sstep(0.006, 0.002, min(abs(so2.x), abs(so2.y)).mul(0.5)).mul(sstep(sr.mul(3), 0, sd)).mul(step(0.975, h1));
    col.assign(mix(col, vec3(0.78, 0.74, 0.62), max(step(0.82, h1).mul(sstep(sr, sr.mul(0.4), sd)), cross).mul(0.85)));
    // The hall: three layers of copies, the far ones smaller, toward the middle.
    for (const k of [2, 1, 0]) {
      const sk = Math.pow(0.9, k), vis = Math.pow(FOG, k);
      const q = pp.div(sk), cell = floor(q.div(SPACE).add(0.5)), o = q.sub(cell.mul(SPACE)).toVar(), r = length(o).toVar();
      const notC = step(0.5, abs(cell.x).add(abs(cell.y)));
      const A = cell.x.add(cell.y).add(k).mul(TWIST), c = cos(A), s = sin(A);
      const th = atan(o.y, o.x);
      const wob = texture3D(noise, vec3(cos(th).mul(0.4), sin(th).mul(0.4), cell.x.mul(0.13).add(cell.y.mul(0.29)).add(k * 0.21))).level(0).g.sub(0.5).mul(0.07);
      const rr = r.add(wob);
      const cov = sstep(1.0, 0.95, rr).mul(notC);
      const fp = vec3(o.x.mul(c).sub(o.y.mul(s)), o.x.mul(s).add(o.y.mul(c)), 0).mul(FOAM).add(vec3(cell, k).mul(0.371));
      const foam = sstep(0.36, 0.6, texture3D(noise, fp).level(0).b);
      // The painter's foam: dabs in three tones.
      const dab = floor(foam.mul(2.6).add(stroke.mul(0.7))).div(3);
      const half = sqrt(max(float(1).sub(r.mul(r)), 0));
      const body = mix(vec3(0.15, 0.12, 0.28), vec3(0.44, 0.38, 0.64), clamp(dab.mul(0.75).add(half.mul(0.3)), 0, 1)).toVar();
      // The warm side, in ochre: the copy's turn, as the hall shows it.
      const side = max(dot(o.div(max(r, 1e-3)), vec2(c, s)), 0).mul(sstep(0.5, 0.97, r));
      body.assign(mix(body, vec3(0.72, 0.5, 0.28), side.mul(0.6)));
      // A darker stroke round the rim, and a painted glow outside it.
      body.mulAssign(float(1).sub(sstep(0.88, 0.97, rr).mul(sstep(1.03, 0.97, rr)).mul(0.45)));
      const glow = sstep(1.75, 1.0, rr).mul(notC).mul(float(1).sub(cov)).mul(0.5);
      col.assign(mix(col, body, cov.mul(vis)).add(vec3(0.1, 0.085, 0.2).mul(glow).mul(vis)));
    }
    // Canvas: the weave, where a pixel can show it.
    const W = Math.PI * 2 / 0.05;
    const weave = sin(p.x.mul(W)).mul(sin(p.y.mul(W))).mul(sstep(0.025, 0.008, pxw));
    col.mulAssign(weave.mul(0.07).add(1));
    // The seams between widths: a stitched ridge.
    const xs = abs(abs(p.x).sub(DW / 3));
    const seamD = sstep(0.035, 0.0, xs).mul(0.45);
    // The hems: plain canvas at the sides; webbing and grommets at the top; a pipe pocket at the foot.
    const raw = vec3(0.42, 0.38, 0.31);
    const sideH = sstep(DW - 0.16, DW - 0.13, abs(p.x));
    const top = sstep(DT - 0.32, DT - 0.29, p.y);
    const pocket = sstep(FLOOR + 0.38, FLOOR + 0.35, p.y);
    col.assign(mix(col, raw.mul(stroke.mul(0.2).add(0.8)), max(sideH, pocket.mul(0.6))));
    col.assign(mix(col, vec3(0.3, 0.27, 0.2), top));
    const gx = fract(p.x.div(0.6).add(0.5)).sub(0.5).mul(0.6), gr = length(vec2(gx, p.y.sub(DT - 0.15)));
    col.assign(mix(col, vec3(0.55, 0.45, 0.25), sstep(0.05, 0.04, gr).mul(sstep(0.02, 0.03, gr)).mul(top)));
    col.mulAssign(float(1).sub(sstep(0.022, 0.012, gr).mul(top).mul(0.9)));
    // Dirt and scuffs along the foot, from feet and floor.
    const dirt = sstep(FLOOR + 1.6, FLOOR, p.y).mul(texture3D(noise, vec3(p.mul(0.3), 0.9)).level(0).g.mul(0.6).add(0.4));
    col.assign(mix(col, vec3(0.07, 0.065, 0.06), dirt.mul(0.55)));
    col.mulAssign(float(1).sub(seamD));
    // Folds: a weighted hem gathers folds; the top hangs in shallow scallops between ties.
    const g = texture3D(noise, vec3(p.x.mul(0.08), 0.5, 0.6)).level(0).g;
    const fb = sstep(FLOOR + 3.5, FLOOR, p.y);
    const slx = cos(p.x.mul(2.3).add(g.mul(5))).mul(0.2).mul(fb).add(cos(p.x.mul(0.5).add(1)).mul(0.05)).add(sstep(0.035, 0, xs).mul(0.4).mul(sign1(p.x)));
    const sly = cos(p.x.mul(Math.PI * 2 / 0.6)).mul(0.25).mul(sstep(DT - 1.2, DT - 0.3, p.y)).add(pocket.mul(p.y.sub(FLOOR + 0.18).div(0.18)).mul(0.9));
    const N = normalize(vec3(slx.negate(), sly.negate(), 1));
    const P = vec3(p, DZ), Vw = normalize(U.camL.sub(P));
    const { diff, spec } = light(P, N, Vw, float(6));
    // The ball glows: its violet falls on the canvas behind it.
    const ballL = VIO.mul(1.6).mul(max(dot(N, normalize(U.C.sub(P))), 0)).div(sq(length(U.C.sub(P))).add(0.6));
    // The drop goes solid first, so the set behind it never shows through.
    return vec4(col.mul(diff.add(AMB).add(ballL)).add(spec.mul(0.012)), sstep(0, 0.55, U.fade));
  })();
  const drop = new Mesh(new PlaneGeometry(DW * 2, DT - FLOOR), dm);
  drop.position.set(0, DCY, DZ);
  drop.renderOrder = 5.2;

  // One material shades every prop by its kind.
  const aK = attribute('aK', 'float'), aR = attribute('aR', 'float');
  const pm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  // A tube thinner than a pixel swells to one, so far pipes do not break up.
  pm.positionNode = positionLocal.add(normalLocal.mul(max(U.pxL.mul(0.55).sub(aR), 0).mul(step(1e-5, aR))));
  pm.colorNode = Fn(() => {
    const ki = int(aK.add(0.5)), A = KA.element(ki), E = KE.element(ki);
    const P = rigP(), N = rigN(), Vw = normalize(U.camL.sub(P));
    const { diff, spec } = light(P, N, Vw, E.w, false);
    // Props behind the drop come in after the drop is solid.
    const fb = mix(U.fade, sstep(0.55, 1, U.fade), step(P.z, float(DZ - 0.05)));
    return vec4(A.rgb.mul(diff.add(AMB.mul(2))).add(spec.mul(A.w)).add(E.rgb), fb);
  })();
  const propMesh = (b: Builder, order: number) => {
    const m = new Mesh(b.geometry(), pm);
    m.renderOrder = order;
    m.frustumCulled = false;
    return m;
  };

  // A fresnel: a black can on a yoke, vents that leak light, four barn doors.
  const fresnel = (b: Builder, l) => {
    const s = l.size, back = l.p.clone().addScaledVector(l.dir, -0.62 * s);
    b.tube(back, l.p, 0.3 * s, K.BODY, 14);
    b.disc(back, l.dir.clone().negate(), 0.3 * s, K.BODY, 14);
    b.tube(back.clone().addScaledVector(l.dir, 0.12 * s), back.clone().addScaledVector(l.dir, 0.16 * s), 0.305 * s, K.VENT, 14);
    b.tube(back.clone().addScaledVector(l.dir, 0.22 * s), back.clone().addScaledVector(l.dir, 0.26 * s), 0.305 * s, K.VENT, 14);
    b.tube(l.p.clone().addScaledVector(l.dir, -0.04 * s), l.p, 0.33 * s, K.YOKE, 14);
    // The handle at the back.
    b.tube(back.clone().addScaledVector(l.up, 0.12 * s), back.clone().addScaledVector(l.dir, -0.14 * s).addScaledVector(l.up, 0.12 * s), 0.025 * s, K.YOKE, 6);
    // The yoke: two arms from the sides, joined under the can.
    const mid = back.clone().addScaledVector(l.dir, 0.3 * s);
    const pa = mid.clone().addScaledVector(l.rt, 0.34 * s), pb = mid.clone().addScaledVector(l.rt, -0.34 * s), low = mid.clone().addScaledVector(l.up, -0.45 * s);
    b.tube(pa, pa.clone().addScaledVector(l.up, -0.45 * s), 0.03 * s, K.YOKE, 6).tube(pb, pb.clone().addScaledVector(l.up, -0.45 * s), 0.03 * s, K.YOKE, 6);
    b.tube(pa.clone().addScaledVector(l.up, -0.45 * s), pb.clone().addScaledVector(l.up, -0.45 * s), 0.03 * s, K.YOKE, 6);
    // The barn doors: hinged at the rim, opened outward.
    const doors = [[l.rt, l.up], [l.rt.clone().negate(), l.up], [l.up, l.rt], [l.up.clone().negate(), l.rt]];
    for (let i = 0; i < 4; i++) {
      const [e, w] = doors[i], open = 0.75, len = (i < 2 ? 0.36 : 0.3) * s;
      const ext = l.dir.clone().multiplyScalar(Math.cos(open)).addScaledVector(e, Math.sin(open));
      const c = l.p.clone().addScaledVector(e, 0.32 * s).addScaledVector(ext, len / 2);
      const nrm = new Vector3().crossVectors(w, ext).normalize();
      b.box(new Matrix4().makeBasis(w, ext, nrm).setPosition(c), 0.6 * s, len, 0.012, K.BODY);
    }
    return low;
  };

  // Behind the drop: a tube-and-clamp scaffold, two rows deep, boards on top.
  const back = new Builder();
  const XS = Array.from({ length: 11 }, (_, i) => -13.5 + i * 2.7);
  const LIFTS = [FLOOR + 0.2, -3.8, -1.6, 0.6, 2.8, 5.0, 7.2, 9.4, 11.6, 12.6, 13.5];
  const r = rng(11);
  for (const z of [-5.0, -3.6]) {
    for (const x of XS) {
      back.tube(V(x, FLOOR, z), V(x, 13.7, z), 0.045, K.STEEL, 6);
      back.box(new Matrix4().setPosition(x, FLOOR + 0.02, z), 0.3, 0.04, 0.3, K.CLAMP);
    }
    for (const y of LIFTS) back.tube(V(-13.6, y, z), V(13.6, y, z), 0.045, K.STEEL, 6);
    if (z === -5.0) {
      for (const x of XS) for (const y of LIFTS.slice(0, 9)) back.tube(V(x, y, -5.05), V(x, y, -3.55), 0.04, K.STEEL, 6);
      // Boards on the top lift, and a toe board.
      for (let i = 0; i < 5; i++) back.box(new Matrix4().setPosition(0, 11.66, -4.95 + 0.3 * i + 0.15), 27.2, 0.05, 0.28, K.BOARD);
      back.box(new Matrix4().setPosition(0, 11.78, -3.62), 27.2, 0.2, 0.03, K.BOARD);
    }
    // Couplers at the joints, and facade braces in every other bay.
    for (const x of XS) for (const y of LIFTS) back.box(new Matrix4().setPosition(x, y, z + 0.06), 0.12, 0.12, 0.1, K.CLAMP);
    if (z === -3.6) for (let i = 0; i < XS.length - 1; i += 2) for (let j = 0; j < 8; j++) {
      const flip = (i / 2 + j) % 2 === 0;
      back.tube(V(XS[i], LIFTS[j], z + 0.08), V(XS[i + 1], LIFTS[j + 1], z + 0.08), 0.04, K.STEEL, 6);
      if (flip) back.box(new Matrix4().setPosition(XS[i] + 0.1, LIFTS[j] + 0.1, z + 0.1), 0.1, 0.1, 0.08, K.CLAMP);
    }
  }
  // Lift lines from the drop's batten up into the dark.
  const bat = new Builder();
  bat.tube(V(-12.4, DT + 0.3, DZ), V(12.4, DT + 0.3, DZ), 0.06, K.PIPE, 10);
  for (const x of [-10, -3.5, 3.5, 10]) bat.tube(V(x, DT + 0.3, DZ), V(x, 40, DZ), 0.012, K.STEEL, 4);
  for (let x = -DW + 0.3; x <= DW - 0.29; x += 0.6) bat.tube(V(x, DT - 0.15, DZ + 0.02), V(x + 0.05 * (r() - 0.5), DT + 0.3, DZ + 0.04), 0.012, K.ROPE, 4);

  // The back lights, clamped to the scaffold's top rail.
  const backL = new Builder();
  for (const l of LAMPS.filter(l => l.at === 'back')) {
    const low = fresnel(backL, l);
    backL.tube(low, V(l.p.x, 13.5, -3.6), 0.035, K.YOKE, 6);
    backL.box(new Matrix4().setPosition(l.p.x, 13.5, -3.6), 0.16, 0.16, 0.16, K.CLAMP);
  }

  // Rolling towers at each side, a lamp on each, a ladder up the inner face.
  const towers = new Builder();
  for (const sx of [-1, 1]) {
    const xa = sx * 14.2, xb = sx * 16.8, za = -1.0, zb = 1.4;
    const TL = [FLOOR + 0.5, -3.5, -1.3, 0.9, 3.1, 5.3, 7.5, 9.7, 10.7, 11.7];
    for (const [x, z] of [[xa, za], [xb, za], [xa, zb], [xb, zb]]) {
      towers.tube(V(x, FLOOR + 0.3, z), V(x, 11.8, z), 0.045, K.STEEL, 6);
      towers.tube(V(x - 0.15, FLOOR + 0.15, z), V(x + 0.15, FLOOR + 0.15, z), 0.15, K.BODY, 10);
    }
    for (const y of TL) {
      towers.tube(V(xa, y, za), V(xb, y, za), 0.04, K.STEEL, 6).tube(V(xa, y, zb), V(xb, y, zb), 0.04, K.STEEL, 6);
      towers.tube(V(xa, y, za), V(xa, y, zb), 0.04, K.STEEL, 6).tube(V(xb, y, za), V(xb, y, zb), 0.04, K.STEEL, 6);
    }
    for (let j = 0; j < 7; j++) towers.tube(V(xb, TL[j], j % 2 ? za : zb), V(xb, TL[j + 1], j % 2 ? zb : za), 0.035, K.STEEL, 6);
    for (let i = 0; i < 4; i++) towers.box(new Matrix4().setPosition((xa + xb) / 2, 9.76, za + 0.3 + i * 0.6), 2.6, 0.05, 0.56, K.BOARD);
    // The ladder: two rails and rungs, on the side toward the drop.
    for (const z of [-0.3, 0.3]) towers.tube(V(xa - sx * 0.08, FLOOR + 0.3, z), V(xa - sx * 0.08, 9.7, z), 0.03, K.STEEL, 6);
    for (let y = FLOOR + 0.6; y < 9.7; y += 0.32) towers.tube(V(xa - sx * 0.08, y, -0.3), V(xa - sx * 0.08, y, 0.3), 0.02, K.STEEL, 4);
  }
  for (const l of LAMPS.filter(l => l.at === 'tower')) {
    const low = fresnel(towers, l);
    towers.tube(low, V(l.p.x, 11.7, l.p.z), 0.035, K.YOKE, 6);
  }

  // The lighting grid: black pipe on chains, two lamps hung from it, cable looped along it.
  const grid = new Builder();
  for (const z of [0, 2.4, 4.8]) grid.tube(V(-20, GRID, z), V(20, GRID, z), 0.05, K.PIPE, 8);
  for (const x of [-12, -6, 6, 12]) {
    grid.tube(V(x, GRID + 0.1, -1.2), V(x, GRID + 0.1, 5.4), 0.05, K.PIPE, 8);
    grid.tube(V(x, GRID + 0.1, 2.4), V(x, 40, 2.4), 0.02, K.STEEL, 4);
  }
  for (const l of LAMPS.filter(l => l.at === 'grid')) {
    const low = fresnel(grid, l);
    const zp = 2.4;
    grid.tube(low, V(l.p.x, GRID, zp), 0.035, K.YOKE, 6);
    grid.box(new Matrix4().setPosition(l.p.x, GRID, zp), 0.18, 0.2, 0.18, K.CLAMP);
    // The lamp's cable droops in loops along the pipe to the side.
    const pts: Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const x = l.p.x + Math.sign(l.p.x) * i * 0.55, sag = 0.55 * Math.sin((i % 6) / 6 * Math.PI);
      pts.push(V(x, GRID - 0.08 - sag, zp + 0.06));
    }
    grid.path(pts, 0.03, K.CABLE, 5);
  }
  // The ball's wire hangs from a clamp on the middle pipe.
  grid.box(new Matrix4().setPosition(0, GRID - 0.05, 0), 0.16, 0.2, 0.16, K.CLAMP);

  // The floor lamps: big fresnels on crank stands, sandbags on the legs, cables away.
  const stands = new Builder();
  const cables = new Builder();
  for (const l of LAMPS.filter(l => l.at === 'floor')) {
    const foot = V(l.p.x, FLOOR, l.p.z), hub = V(l.p.x, FLOOR + 0.75, l.p.z);
    const low = fresnel(stands, l);
    stands.tube(hub, low, 0.07, K.STEEL, 8).tube(V(hub.x, hub.y - 0.2, hub.z), V(hub.x, low.y - 0.6, hub.z), 0.095, K.BODY, 8);
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3 + 0.4, tip = V(foot.x + 1.15 * Math.cos(a), FLOOR + 0.05, foot.z + 1.15 * Math.sin(a));
      stands.tube(hub, tip, 0.04, K.STEEL, 6);
      if (i === 0) stands.box(along(V(foot.x + 0.75 * Math.cos(a), FLOOR + 0.12, foot.z + 0.75 * Math.sin(a)), V(Math.cos(a), 0, Math.sin(a))).multiply(new Matrix4().makeRotationZ(Math.PI / 2)), 0.22, 0.5, 0.3, K.SAND);
    }
    const side = Math.sign(l.p.x);
    const curve = new CatmullRomCurve3([foot, V(foot.x + side * 1.5, FLOOR, foot.z + 2), V(foot.x + side * 2.5, FLOOR, foot.z + 6), V(foot.x + side * 9, FLOOR, foot.z + 9), V(side * 34, FLOOR, foot.z + 12)]);
    cables.path(curve.getPoints(60).map(p => p.setY(FLOOR + 0.035)), 0.035, K.CABLE, 6);
  }
  for (const sx of [-1, 1]) {
    const curve = new CatmullRomCurve3([V(sx * 14.6, FLOOR, 0.2), V(sx * 14, FLOOR, 3), V(sx * 18, FLOOR, 8), V(sx * 34, FLOOR, 9)]);
    cables.path(curve.getPoints(40).map(p => p.setY(FLOOR + 0.035)), 0.035, K.CABLE, 6);
  }

  // The chair: a folding director's chair, empty, facing the set.
  const chair = new Builder();
  for (const sx of [-1, 1]) {
    const x = sx * 0.36;
    chair.tube(V(x, 0, -0.28), V(x, 1.06, -0.28), 0.03, K.WOOD, 6).tube(V(x, 0, 0.26), V(x, 1.5, 0.26), 0.03, K.WOOD, 6);
    chair.tube(V(x, 0.07, -0.28), V(x, 0.07, 0.26), 0.022, K.WOOD, 6).tube(V(x, 0.8, -0.28), V(x, 0.8, 0.26), 0.025, K.WOOD, 6);
    chair.box(new Matrix4().setPosition(x, 1.08, -0.04), 0.09, 0.04, 0.66, K.WOOD);
  }
  // The footrest, and the cross braces under the seat.
  chair.tube(V(-0.38, 0.34, -0.28), V(0.38, 0.34, -0.28), 0.025, K.WOOD, 6);
  for (const z of [-0.22, 0.22]) chair.tube(V(-0.36, 0.42, z), V(0.36, 0.8, z), 0.02, K.WOOD, 6).tube(V(0.36, 0.42, z), V(-0.36, 0.8, z), 0.02, K.WOOD, 6);
  chair.box(new Matrix4().setPosition(0, 0.79, -0.01), 0.7, 0.02, 0.52, K.CANVAS);
  chair.box(new Matrix4().setPosition(0, 1.33, 0.26), 0.76, 0.26, 0.012, K.CANVAS);
  const chairG = chair.geometry();
  chairG.applyMatrix4(chairM4);
  // The back's word, painted on the canvas side that faces us.
  const cbt = chairBack();
  const cbm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  cbm.colorNode = Fn(() => {
    const P = rigP(), N = rigN(), Vw = normalize(U.camL.sub(P));
    const { diff } = light(P, N, Vw, float(4), false);
    return vec4(texture(cbt, uv()).rgb.mul(diff.add(AMB.mul(3))), U.fade);
  })();
  const cbk = new Mesh(new PlaneGeometry(0.74, 0.24), cbm);
  cbk.position.set(0, 1.33, 0.267);
  const chairBackG = new Group();
  chairBackG.add(cbk);
  chairBackG.position.copy(CH);
  chairBackG.rotation.y = YAW;

  // Haze: each lamp's beam is a soft cone, brighter through its middle, broken by the ball.
  const coneG = new CylinderGeometry(1, 0.06, 1, 32, 12, true).translate(0, 0.5, 0);
  const bA: number[] = [], bP: number[] = [];
  const beams = new InstancedMesh(coneG, undefined, LAMPS.length);
  const qy = new Quaternion(), m4 = new Matrix4();
  LAMPS.forEach((l, i) => {
    let len = l.at === 'floor' ? (l.p.z - DZ) / -l.dir.z : l.aim.distanceTo(l.p);
    // The back lights pass the ball and go on to the floor.
    if (l.at === 'back') len = (l.p.y - FLOOR) / -l.dir.y;
    const rEnd = len * Math.tan(l.outer * 0.8 * Math.PI / 180) + 0.3 * l.size;
    qy.setFromUnitVectors(V(0, 1, 0), l.dir);
    m4.compose(l.p.clone().addScaledVector(l.dir, 0.02), qy, V(rEnd, len, rEnd));
    beams.setMatrixAt(i, m4);
    bA.push(l.col[0], l.col[1], l.col[2], l.I * l.haze);
    bP.push(l.p.x, l.p.y, l.p.z, len);
  });
  const aB = varying(instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(bA), 4)));
  const aP = varying(instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(bP), 4)));
  const hm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  hm.colorNode = Fn(() => {
    // The cone's own length coordinate: positionLocal already holds the instance's move.
    const s = uv().y, P = rigP();
    const N = normalize(normalWorld), Vv = normalize(cameraPosition.sub(positionWorld));
    const prof = pow(abs(dot(N, Vv)), 2.4);
    const along = sstep(0, 0.04, s).mul(sstep(1, 0.72, s)).div(sq(s.mul(aP.w).div(12)).add(1));
    const haze = sstep(0.25, 0.8, texture3D(noise, P.mul(0.07).add(vec3(tt.mul(0.004), tt.mul(-0.0025), tt.mul(0.002)))).level(0).g).mul(1.4).add(0.2);
    // The ball's shadow runs down the beam behind it.
    const L = normalize(aP.xyz.sub(P)), dl = length(aP.xyz.sub(P));
    const tq = clamp(dot(U.C.sub(P), L), 0, dl);
    const sh = sstep(0.85, 1.15, length(U.C.sub(P.add(L.mul(tq)))));
    return vec4(aB.rgb.mul(aB.w).mul(prof).mul(along).mul(haze).mul(sh).mul(U.fade).mul(0.0007), 1);
  })();
  beams.material = hm;
  beams.frustumCulled = false;

  // The lenses: a glow where each lamp faces us, a spill round the rim where it does not.
  const gA: number[] = [];
  LAMPS.forEach(l => gA.push(l.p.x + l.dir.x * 0.05, l.p.y + l.dir.y * 0.05, l.p.z + l.dir.z * 0.05, l.size));
  const gD: number[] = [];
  LAMPS.forEach(l => gD.push(l.dir.x, l.dir.y, l.dir.z, 0));
  const gPos = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(gA), 4));
  const gDir = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(gD), 4));
  const gm = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  gm.positionNode = gPos.xyz;
  gm.scaleNode = vec2(gPos.w.mul(1.6), gPos.w.mul(1.6));
  const vFace = varying(max(dot(gDir.xyz, normalize(U.camL.sub(gPos.xyz))), 0));
  gm.colorNode = Fn(() => {
    const r2 = length(uv().sub(0.5)).mul(2);
    const face = vFace;
    const core = exp(sq(r2.div(0.22)).negate()).mul(pow(face, 4).mul(6).add(0.05));
    const rim = exp(sq(r2.sub(0.36).div(0.06)).negate()).mul(float(1).sub(face).mul(0.25));
    return vec4(vec3(1.0, 0.8, 0.6).mul(core.add(rim).add(exp(r2.div(-0.3)).mul(0.04))).mul(U.fade), 1);
  })();
  const glows = new Sprite(gm);
  glows.count = LAMPS.length;
  glows.frustumCulled = false;

  // The ball: as the hall draws it, lit too by the lamps that reach it.
  const sw = new Group();
  sw.position.set(0, GRID, 0);
  const bm = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  bm.scaleNode = vec2(2 * Q, 2 * Q);
  bm.colorNode = Fn(() => {
    const { light: glow } = copyLook(noise, U.turn, vec3(0.3, 0.7, 0.2));
    const q = uv().sub(0.5).mul(2 * Q), r2 = dot(q, q), half = sqrt(max(float(1).sub(r2), 0));
    const n = U.cR.mul(q.x).add(U.cU.mul(q.y)).add(U.cB.mul(half));
    const { diff, spec } = light(U.C.add(n), n, U.cB, float(30), false);
    const on = step(r2, 1);
    // The lamps catch only its rim; its face is the hall's own glow.
    const rim = pow(float(1).sub(half), 2);
    return vec4(glow.mul(4).add(diff.mul(0.05).add(spec.mul(0.04)).mul(rim).mul(on)).mul(U.fade), 1);
  })();
  const ball = new Sprite(bm);
  ball.position.set(0, -GRID, 0);
  const body = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  body.scaleNode = vec2(2 * Q, 2 * Q);
  body.colorNode = Fn(() => {
    const q = uv().sub(0.5).mul(2 * Q), r = length(q);
    const px = max(fwidth(r), 1e-4);
    return vec4(vec3(0.004, 0.004, 0.007), sstep(float(1).add(px), float(1).sub(px), r).mul(U.fade));
  })();
  const solid = new Sprite(body);
  solid.position.copy(ball.position);
  solid.renderOrder = 5.42;
  const wireB = new Builder();
  wireB.tube(V(0, -GRID + 0.98, 0), V(0, -0.05, 0), 0.012, K.STEEL, 4);
  wireB.tube(V(0, -GRID + 0.96, 0), V(0, -GRID + 1.12, 0), 0.04, K.CLAMP, 6);
  const wire = propMesh(wireB, 5.34);
  sw.add(wire, solid, ball);
  ball.renderOrder = 5.43;

  // Dust in the beams: it shows where a lamp lights it, brightest against the light.
  const NM = 600, mr = rng(5), mA: number[] = [];
  for (let i = 0; i < NM; i++) mA.push(-10 + 20 * mr(), FLOOR + 0.5 + 16 * mr(), -2 + 11 * mr(), mr() * 6.28);
  const mPos = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(mA), 4));
  const mm = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  const mP = vec3(
    mPos.x.add(sin(tt.mul(0.05).add(mPos.w)).mul(0.6)),
    fract(mPos.y.sub(FLOOR).div(16).add(tt.mul(0.003)).add(sin(tt.mul(0.03).add(mPos.w.mul(3))).mul(0.01))).mul(16).add(FLOOR),
    mPos.z.add(cos(tt.mul(0.04).add(mPos.w.mul(2))).mul(0.5)),
  );
  mm.positionNode = mP;
  mm.scaleNode = vec2(0.05, 0.05);
  const mPv = varying(mP);
  mm.colorNode = Fn(() => {
    const r2 = length(uv().sub(0.5)).mul(2), mP = mPv;
    const toEye = normalize(U.camL.sub(mP));
    const lit = vec3(0).toVar();
    Loop({ start: 0, end: U.nL, type: 'int', name: 'im' }, ({ im }) => {
      const A = LA.element(im).toVar(), B = LB.element(im).toVar(), Cc = LC.element(im).toVar();
      const vn = normalize(mP.sub(A.xyz)).toVar(), dd = length(mP.sub(A.xyz));
      const fwd = pow(max(dot(vn, toEye), 0), 6).mul(4).add(0.3);
      lit.addAssign(Cc.xyz.mul(A.w.div(dd.mul(dd).add(1))).mul(sstep(B.w, Cc.w, dot(vn, B.xyz))).mul(fwd));
    });
    return vec4(lit.mul(exp(sq(r2.div(0.45)).negate())).mul(0.4).mul(U.fade), 1);
  })();
  const motes = new Sprite(mm);
  motes.count = NM;
  motes.frustumCulled = false;

  // The sign.
  const est = exitSign();
  const em = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  em.colorNode = vec4(texture(est, uv()).rgb.mul(1.4), sstep(0.55, 1, U.fade));
  const sign = new Mesh(new PlaneGeometry(1.2, 0.45), em);
  sign.position.copy(SIGN);
  sign.renderOrder = 5.03;

  // Painter's order, far to near: no depth buffer here.
  const parts: [any, number][] = [
    [propMesh(cables, 5.04), 5.04], [propMesh(back, 5.1), 5.1], [drop, 5.2], [propMesh(bat, 5.21), 5.21], [propMesh(backL, 5.22), 5.22],
    [propMesh(towers, 5.24), 5.24], [propMesh(grid, 5.26), 5.26], [beams, 5.4], [glows, 5.41], [propMesh(stands, 5.44), 5.44],
    [motes, 5.46], [new Mesh(chairG, pm), 5.5],
  ];
  const rig = new Group();
  rig.add(wall, sign, floorM);
  for (const [o, ord] of parts) { o.renderOrder = ord; o.frustumCulled = false; rig.add(o); }
  // Groups keep order 0: a group's order would sort its children apart.
  rig.add(sw, chairBackG);
  cbk.renderOrder = 5.51;
  // The rig's frame: x right, y the set's up, z toward the eye.
  const Y = u.clone().multiplyScalar(Math.cos(ELEV)).addScaledVector(d, Math.sin(ELEV)), Z = new Vector3().crossVectors(rt, Y);
  const rot = new Matrix4().makeBasis(rt, Y, Z);
  rig.quaternion.setFromRotationMatrix(rot);
  U.toRigN.value.setFromMatrix4(rot).transpose();
  const group = new Group();
  group.add(rig);

  const inv = new Matrix4(), cw = new Vector3(), o3 = new Vector3();
  const frame = (cam) => {
    const f = U.fade.value, t = U.t.value - U.t0.value;
    const rb = R * (RB * S / R) ** ss(0.12, 0.65, f);
    U.rb.value = rb;
    rig.scale.setScalar(rb);
    // The prop hangs still but for a slow sway on its long wire.
    sw.rotation.set(0.006 * Math.sin(t * 2 * Math.PI / 7.3 + 1), 0, 0.009 * Math.sin(t * 2 * Math.PI / 6.6));
    rig.updateMatrixWorld(true);
    U.C.value.set(0, -GRID, 0).applyEuler(sw.rotation).add(sw.position);
    U.turn.value = t * 0.04;
    inv.copy(rig.matrixWorld).invert();
    U.toRig.value.copy(inv);
    cw.copy(cam.position);
    U.camL.value.copy(cw).applyMatrix4(inv);
    U.pxL.value = U.px.value * cw.distanceTo(rig.getWorldPosition(o3)) / rb;
    // The eye's axes in the rig, for the ball's lit face.
    U.cB.value.copy(U.camL.value).sub(U.C.value).normalize();
    U.cR.value.set(1, 0, 0).applyQuaternion(cam.quaternion).applyMatrix3(U.toRigN.value).normalize();
    U.cU.value.set(0, 1, 0).applyQuaternion(cam.quaternion).applyMatrix3(U.toRigN.value).normalize();
  };
  const enter = (t: number) => { U.t0.value = t; };
  return { id: 'studio', group, U, frame, enter, hideMirror: true };
}

// Sign of x as a node, with 0 at 0.
function sign1(x) { return step(0, x).mul(2).sub(1); }
