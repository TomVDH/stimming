// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Threshold 10, the zoo: others watch us and keep out of sight.
// K: the zoo hypothesis (Ball, 1973).
// Our ball floats in a specimen jar on a shelf, among other universes, each one labelled.
// The neighbours are the classic models: static, open, closed, oscillating, de Sitter, empty.
// Behind the shelf is one-way glass; behind the glass, an eye looks and blinks.
import { Fn, float, vec2, vec3, vec4, uniform, uv, texture, texture3D, positionLocal, positionWorld, normalWorld, cameraPosition, max, min, clamp, sqrt, cos, sin, dot, exp, abs, fract, atan, length, normalize, mix, step, pow, reflect, sign, fwidth } from 'three/tsl';
import {
  AdditiveBlending, BackSide, BoxGeometry, CanvasTexture, CircleGeometry, CylinderGeometry, FrontSide, Group, LatheGeometry,
  Matrix4, Mesh, MeshBasicNodeMaterial, PlaneGeometry, SRGBColorSpace, Sprite, SpriteNodeMaterial, Vector2, Vector3,
} from 'three/webgpu';
import type { Ctx, Threshold } from '../beyond.ts';
import { Q, copyLook } from './copy.ts';

// Our ball's radius once it has swelled, in hall radii.
const RB = 0.55;
// The eye looks down on the shelf at this angle.
const ELEV = 12 * Math.PI / 180;
// Units below are ball radii. SH: the shelf's top; our jar's centre is the origin.
const SH = -1.45;
// The jar's glass, the fluid's surface and the lid.
const JR = 1.35, FLUID = 1.12, LID_Y = 1.7;
// The bulb, over the shelf and a little in front.
const LAMP = new Vector3(-0.6, 5.4, 2.2);
// The one-way glass and the eye behind it: depths, the window's edges, the eye's centre and half width.
const WZ = -4.5, EZ = -9, X0 = -15, X1 = 15, Y0 = -3.0, Y1 = 8.5;
const EC = new Vector2(3.6, 2.4), EW = 6.5;
// The jars, left to right. s: the jar's size; r: the ball's radius in the jar.
const JARS = [
  { no: 2, name: 'EINSTEIN STATIC', s: 0.9, tint: [0.95, 0.85, 0.65], r: 0.8, kind: 'static' },
  { no: 3, name: 'OPEN', s: 1.12, tint: [0.6, 0.75, 1.0], r: 0.95, kind: 'open' },
  { no: 4, name: 'CLOSED', s: 0.86, tint: [1.0, 0.55, 0.4], r: 0.78, kind: 'closed' },
  { no: 1, name: 'LOCAL UNIVERSE', s: 1, tint: [1, 1, 1], r: 1, kind: 'ours' },
  { no: 5, name: 'OSCILLATING', s: 1.0, tint: [0.85, 0.6, 1.0], r: 0.8, kind: 'osc' },
  { no: 6, name: 'DE SITTER', s: 1.05, tint: [0.65, 0.9, 1.0], r: 0.8, kind: 'ds' },
  { no: 7, name: 'MILNE (EMPTY)', s: 0.82, tint: [1, 1, 1], r: 0, kind: 'empty' },
];
const OURS = 3, GAP = 0.55;

const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const sq = (x) => x.mul(x);
const LAMPC = vec3(1.0, 0.84, 0.64), AMB = vec3(0.016, 0.018, 0.022);

function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// A specimen label: typed on old paper, with a ruled border.
function labelTexture(no: number, name: string, sub: string, warn: string) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 300;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, '#efe6cf'); grad.addColorStop(1, '#d8c9a6');
  g.fillStyle = grad; g.fillRect(0, 0, c.width, c.height);
  // Foxing: small brown stains of age.
  const r = rng(no * 7 + 1);
  for (let i = 0; i < 14; i++) {
    const x = r() * c.width, y = r() * c.height, rad = 8 + 30 * r();
    const sg = g.createRadialGradient(x, y, 0, x, y, rad);
    sg.addColorStop(0, 'rgba(150,110,50,0.16)'); sg.addColorStop(1, 'rgba(150,110,50,0)');
    g.fillStyle = sg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.strokeStyle = 'rgba(40,30,20,0.85)'; g.lineWidth = 4; g.strokeRect(16, 16, c.width - 32, c.height - 32);
  g.lineWidth = 1.5; g.strokeRect(26, 26, c.width - 52, c.height - 52);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(25,20,15,0.92)';
  g.font = '700 38px "Courier New", Courier, monospace';
  g.fillText(`No. ${no}`, c.width / 2, 72);
  g.font = '700 46px "Courier New", Courier, monospace';
  g.fillText(name, c.width / 2, sub ? 130 : 160, c.width - 70);
  if (sub) { g.font = '400 30px "Courier New", Courier, monospace'; g.fillText(sub, c.width / 2, 184, c.width - 70); }
  if (warn) { g.fillStyle = 'rgba(140,22,16,0.9)'; g.font = '700 26px "Courier New", Courier, monospace'; g.fillText(warn, c.width / 2, 238, c.width - 70); }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export function createZoo({ R, S, basis, noise }: Ctx): Threshold {
  const { rt, u, d } = basis;
  // t0: the clock at the pick. rb: our ball's radius now, in Mpc.
  // lampW, lampL: the bulb in the world and in the rig. open: the eyelid. look: the iris. pupil: its radius.
  const U = {
    fade: uniform(0), t: uniform(0), px: uniform(0.001), t0: uniform(0), rb: uniform(1),
    lampW: uniform(new Vector3()), lampL: uniform(LAMP.clone()), open: uniform(1), look: uniform(new Vector2()), pupil: uniform(0.1),
  };
  // Lamp light at a world point: warm, falling off with distance in ball radii.
  const lampAt = (P, N) => {
    const toL = U.lampW.sub(P), dl = length(toL).div(U.rb);
    return LAMPC.mul(max(dot(N, normalize(toL)), 0).mul(float(34).div(dl.mul(dl).add(6))));
  };
  // A normal turned to face the eye, so a surface lights from either side.
  const facing = (N, V) => N.mul(sign(dot(N, V).add(1e-6)));

  // The jars' places along the shelf, our jar at the centre.
  const xs: number[] = new Array(JARS.length).fill(0);
  for (let j = OURS - 1; j >= 0; j--) xs[j] = xs[j + 1] - JR * (JARS[j].s + JARS[j + 1].s) - GAP;
  for (let j = OURS + 1; j < JARS.length; j++) xs[j] = xs[j - 1] + JR * (JARS[j].s + JARS[j - 1].s) + GAP;

  // The room behind the glass: dark, and a giant eye close to the glass.
  const em = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  em.colorNode = Fn(() => {
    const q = positionLocal.xy.sub(vec2(EC.x, EC.y)).div(EW), x = q.x, y = q.y;
    const x2 = clamp(x.mul(x), 0, 1), lw = max(fwidth(y), 1e-4).mul(1.5);
    // The lids: the lower one fixed, the upper one closes to it.
    const yL = pow(float(1).sub(x2), 0.85).mul(-0.27).add(0.01);
    const yUo = pow(float(1).sub(x2), 0.7).mul(0.36).add(0.01);
    const yU = mix(yL.add(0.005), yUo, U.open);
    const inside = sstep(yL.sub(lw), yL.add(lw), y).mul(sstep(yU.add(lw), yU.sub(lw), y)).mul(step(abs(x), 1));
    // The white: round, darker toward the lids, with fine red veins toward the corners.
    const roundness = float(1).sub(x2.mul(0.55)).sub(y.mul(y).mul(1.2));
    const vn = texture3D(noise, vec3(q.mul(vec2(1.2, 2.0)), 0.37)).level(0).r;
    const vein = exp(abs(vn.sub(0.32)).mul(-60)).mul(sstep(0.25, 0.85, abs(x))).mul(0.5);
    const white = mix(vec3(0.86, 0.82, 0.76), vec3(0.75, 0.25, 0.2), vein).mul(roundness);
    // The iris: fibres round a gold collarette, a dark ring at its edge.
    const dq = q.sub(U.look), r = length(dq), ang = atan(dq.y, dq.x), IR = 0.24;
    const fib = texture3D(noise, vec3(ang.mul(1.6), r.mul(6), 0.71)).level(0).g;
    const fib2 = sin(ang.mul(90).add(fib.mul(12))).mul(0.5).add(0.5);
    const irisC = mix(vec3(0.75, 0.55, 0.22), vec3(0.32, 0.44, 0.36), sstep(0.07, 0.16, r)).mul(fib.mul(0.6).add(0.5)).mul(fib2.mul(0.35).add(0.75));
    const limbal = exp(sq(r.sub(IR * 0.97).div(0.025)).negate()).mul(0.7);
    const pupilM = sstep(U.pupil.add(0.006), U.pupil.sub(0.006), r), irisM = sstep(IR, IR - 0.008, r);
    let eye = mix(white, mix(irisC.mul(float(1).sub(limbal)), vec3(0.005), pupilM), irisM);
    // The upper lid shades the top of the eye.
    eye = eye.mul(sstep(0, 0.12, yU.sub(y)).mul(0.6).add(0.4));
    // Catch lights: the bulb, small and sharp; the lit shelf, soft.
    const cl = U.look.add(vec2(-0.07, 0.08));
    const glint = exp(sq(length(q.sub(cl).mul(vec2(1, 1.4))).div(0.012)).negate()).mul(2.2).add(exp(sq(length(q.sub(cl)).div(0.05)).negate()).mul(0.15));
    eye = eye.add(vec3(1.0, 0.95, 0.85).mul(glint).mul(irisM.mul(0.7).add(0.3)));
    // The wet rim of the lower lid catches the light; the inner corner is pink.
    const rim = exp(abs(y.sub(yL)).div(-0.008)).mul(step(abs(x), 0.9)).mul(0.25);
    const caruncle = exp(sq(x.add(0.93).div(0.06)).add(sq(y.sub(yL.mul(0.3)).div(0.05))).negate());
    eye = mix(eye, vec3(0.62, 0.32, 0.3), caruncle.mul(0.8)).add(vec3(0.9, 0.85, 0.8).mul(rim));
    // The skin round it: a crease over the lid, lashes on its edge.
    const above = y.sub(yU), lb = above.div(0.07);
    const crease = exp(abs(y.sub(yUo.add(0.13))).div(-0.012)).mul(step(0, above)).mul(0.5);
    const skinN = texture3D(noise, vec3(q.mul(4), 0.2)).level(0).a;
    const lash = sstep(0.75, 0.95, sin(x.mul(170).add(lb.mul(3)))).mul(step(0, lb)).mul(step(lb, 1)).mul(float(1).sub(lb)).mul(step(abs(x), 0.95));
    const skin = vec3(0.5, 0.36, 0.3).mul(skinN.mul(0.3).add(0.75)).mul(float(1).sub(crease)).mul(float(1).sub(lash.mul(0.85)));
    // Light from our side falls off away from the glass.
    const fall = exp(dot(q.mul(vec2(0.7, 1.3)), q.mul(vec2(0.7, 1.3))).mul(-0.8));
    // Behind one-way glass it is dim: it is found, not shown.
    const col = mix(skin, eye, inside).mul(fall).mul(0.2).add(vec3(0.002, 0.002, 0.003));
    return vec4(col, U.fade);
  })();
  const eg = new PlaneGeometry(60, 34);
  eg.translate(0, 2.5, 0);
  const eyeM = new Mesh(eg, em);
  eyeM.position.z = EZ;
  eyeM.renderOrder = 4.8;

  // The wall and the one-way glass in it: from this side it is a dark mirror.
  const wm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  wm.colorNode = Fn(() => {
    const P = positionLocal.xy, Pw = positionWorld, N = normalize(normalWorld);
    const edge = min(min(P.x.sub(X0), float(X1).sub(P.x)), min(P.y.sub(Y0), float(Y1).sub(P.y)));
    const glassM = sstep(0, 0.02, edge), frameM = sstep(-0.36, -0.34, edge).mul(float(1).sub(glassM));
    const lit = lampAt(Pw, N).add(AMB);
    const paint = vec3(0.11, 0.125, 0.11).mul(texture3D(noise, vec3(P.mul(0.15), 0.4)).level(0).a.mul(0.25).add(0.85));
    const metal = vec3(0.5, 0.52, 0.55).mul(lit).add(LAMPC.mul(exp(abs(edge.add(0.02)).div(-0.02)).mul(0.06)));
    // The glass reflects the bulb and a faint sheen of the lit room.
    const V = normalize(Pw.sub(cameraPosition)), Rf = reflect(V, N), Ld = normalize(U.lampW.sub(Pw));
    const rl = max(dot(Rf, Ld), 0);
    const sheen = sstep(0.2, 0.9, sin(P.x.add(P.y.mul(0.6)).mul(0.35)).mul(0.5).add(0.5)).mul(0.012);
    const glass = vec3(0.004, 0.006, 0.008).add(LAMPC.mul(pow(rl, 400).mul(1.5).add(pow(rl, 14).mul(0.03)))).add(vec3(0.6, 0.62, 0.65).mul(sheen));
    const col = paint.mul(lit).mul(float(1).sub(glassM).sub(frameM)).add(metal.mul(frameM)).add(glass.mul(glassM));
    // The glass lets a little through: the eye shows, dim.
    return vec4(col, mix(float(1), float(0.72), glassM).mul(U.fade));
  })();
  const wg = new PlaneGeometry(400, 400);
  const wall = new Mesh(wg, wm);
  wall.position.z = WZ;
  wall.renderOrder = 5;

  // The light under the bulb: a faint cone of lit dust.
  const cm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: FrontSide, blending: AdditiveBlending });
  cm.colorNode = Fn(() => {
    const N = normalize(normalWorld), V = normalize(cameraPosition.sub(positionWorld));
    const thick = pow(abs(dot(N, V)), 1.5);
    const dust = texture3D(noise, positionLocal.mul(0.35).add(vec3(0, U.t.mul(-0.01), 0))).level(0).a.mul(0.6).add(0.4);
    const down = uv().y;
    return vec4(LAMPC.mul(thick.mul(dust).mul(sstep(0, 0.25, down)).mul(sstep(1, 0.85, down)).mul(0.014).mul(U.fade)), 1);
  })();
  const coneH = LAMP.y - SH;
  const cone = new Mesh(new CylinderGeometry(0.9, 4.6, coneH, 64, 1, true), cm);
  cone.position.set(LAMP.x, SH + coneH / 2, LAMP.z);
  cone.renderOrder = 6.9;

  // Under the shelf, a steel cabinet of specimen drawers, each with a brass pull and a card.
  const km = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  km.colorNode = Fn(() => {
    const Pl = positionLocal, N = normalize(normalWorld);
    const x = Pl.x.div(2.4).add(0.5), y = Pl.y.sub(6).negate().div(1.1);
    const cx = fract(x), cy = fract(y), w = max(fwidth(x), 1e-4);
    // Dark gaps round each drawer front.
    const gap = float(1).sub(sstep(0.015, w.mul(1.5).add(0.015), cx).mul(sstep(0.985, w.mul(-1.5).add(0.985), cx)).mul(sstep(0.03, 0.05, cy)).mul(sstep(0.97, 0.95, cy)));
    const card = sstep(0.34, 0.33, abs(cx.sub(0.5))).mul(sstep(0.17, 0.16, abs(cy.sub(0.38))));
    const cardIn = sstep(0.3, 0.29, abs(cx.sub(0.5))).mul(sstep(0.13, 0.12, abs(cy.sub(0.38))));
    const pull = sstep(0.14, 0.13, abs(cx.sub(0.5))).mul(sstep(0.04, 0.03, abs(cy.sub(0.72))));
    const steel = vec3(0.2, 0.23, 0.22).mul(texture3D(noise, vec3(Pl.x.mul(0.2), Pl.y.mul(0.2), 0.8)).level(0).a.mul(0.2).add(0.85));
    const brass = vec3(0.72, 0.52, 0.24), paper = vec3(0.5, 0.47, 0.4);
    let base = mix(steel, brass, max(card.sub(cardIn), pull));
    base = mix(base, paper, cardIn).mul(float(1).sub(gap.mul(0.85)));
    // The fronts face away from the bulb; they catch its spill, fading downward.
    const spill = lampAt(positionWorld, normalize(U.lampW.sub(positionWorld))).mul(0.15);
    const lit = lampAt(positionWorld, N).add(spill).add(AMB.mul(3));
    // The brass catches the bulb a little more than the steel.
    const glint = LAMPC.mul(spill).mul(max(card.sub(cardIn), pull)).mul(0.25);
    // The room's dark takes the lower drawers.
    const fall = exp(Pl.y.sub(6).div(4.5));
    return vec4(base.mul(lit).add(glint).mul(fall), U.fade);
  })();
  const cab = new Mesh(new BoxGeometry(36, 12, 2.8), km);
  cab.position.set(0, SH - 0.16 - 6, -0.25);
  cab.renderOrder = 5.4;

  // The shelf: painted steel, a pool of lamp light, each jar's shadow and the bright spot its fluid throws.
  const sm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  const SB_Z = -0.2;
  sm.colorNode = Fn(() => {
    const Pl = positionLocal, P = Pl.add(vec3(0, SH - 0.08, SB_Z)), N = normalize(normalWorld);
    const wear = texture3D(noise, vec3(P.x.mul(0.3), P.z.mul(0.8), 0.6)).level(0).a;
    const brush = texture3D(noise, vec3(P.x.mul(0.05), P.z.mul(9), 0.2)).level(0).g;
    const paint = vec3(0.28, 0.3, 0.31).mul(wear.mul(0.25).add(0.8)).mul(brush.mul(0.15).add(0.92));
    let shadow = float(0), spot = float(0);
    for (let j = 0; j < JARS.length; j++) {
      const jr = JARS[j], s = jr.s;
      // The shadow falls away from the bulb.
      const away = normalize(vec2(float(xs[j]).sub(U.lampL.x), U.lampL.z.negate()));
      const rel = P.xz.sub(vec2(xs[j], 0));
      const along = dot(rel, away), across = dot(rel, vec2(away.y, away.x.negate()));
      shadow = max(shadow, exp(sq(along.sub(0.35 * s).div(1.5 * s)).add(sq(across.div(1.1 * s))).negate()).mul(0.6));
      shadow = max(shadow, sstep(1.45 * s, 1.15 * s, length(rel)).mul(0.5));
      spot = spot.add(exp(sq(length(rel.sub(away.mul(0.55 * s))).div(0.28 * s)).negate()).mul(0.35));
    }
    const top = step(0.06, Pl.y);
    const lit = lampAt(positionWorld, N).mul(float(1).sub(shadow.mul(top))).add(AMB);
    // The front edge catches a line of light.
    const lip = exp(abs(Pl.y.sub(0.075)).div(-0.006)).mul(step(1.49, Pl.z)).mul(0.04);
    const col = paint.mul(lit).add(LAMPC.mul(spot.mul(top).mul(0.12))).add(LAMPC.mul(lip));
    return vec4(col, U.fade);
  })();
  const shelf = new Mesh(new BoxGeometry(36, 0.16, 3.0), sm);
  shelf.position.set(0, SH - 0.08, SB_Z);
  shelf.renderOrder = 5.5;

  // The jar's glass: one material for its far side, one for its near side.
  const glassOf = (back: boolean) => {
    const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: back ? BackSide : FrontSide, blending: AdditiveBlending });
    m.colorNode = Fn(() => {
      const P = positionWorld, V = normalize(cameraPosition.sub(P)), N = facing(normalize(normalWorld), V);
      const ndv = abs(dot(N, V)), fres = pow(float(1).sub(ndv), 4);
      const rl = max(dot(reflect(V.negate(), N), normalize(U.lampW.sub(P))), 0);
      const col = vec3(0.85, 0.92, 0.95).mul(fres.mul(0.14)).add(LAMPC.mul(pow(rl, 90).mul(2).add(pow(rl, 8).mul(0.04))));
      return vec4(col.mul(back ? 0.45 : 1).mul(U.fade), 1);
    })();
    return m;
  };
  const glassBack = glassOf(true), glassFront = glassOf(false);
  const prof = [[0, -1.45], [1.25, -1.45], [1.32, -1.41], [JR, -1.32], [JR, 1.22], [1.31, 1.36], [1.2, 1.46], [1.12, 1.52], [1.12, 1.62]]
    .map(([r, y]) => new Vector2(r, y));
  const glassG = new LatheGeometry(prof, 96);

  // The lid: black ridged bakelite.
  const lm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  lm.colorNode = Fn(() => {
    const P = positionWorld, V = normalize(cameraPosition.sub(P)), N = normalize(normalWorld);
    // Ridges round the side: each catches its own line of light.
    const a = atan(positionLocal.x, positionLocal.z), side = step(abs(positionLocal.y), 0.14);
    const ridge = sin(a.mul(90)).mul(0.5).add(0.5).mul(side).add(float(1).sub(side).mul(0.5));
    const rl = max(dot(reflect(V.negate(), N), normalize(U.lampW.sub(P))), 0);
    const col = vec3(0.03, 0.028, 0.026).mul(lampAt(P, N).add(AMB.mul(2))).mul(ridge.mul(0.5).add(0.75)).add(LAMPC.mul(pow(rl, 40).mul(ridge.mul(0.8).add(0.3)).mul(0.5)));
    return vec4(col, U.fade);
  })();
  const lidG = new CylinderGeometry(1.15, 1.15, 0.3, 96);

  // The fluid: pale and yellow; the ball's light scatters in it.
  const fluidOf = (C, k, glow, tint) => {
    const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
    m.colorNode = Fn(() => {
      const P = positionWorld, rd = normalize(P.sub(cameraPosition)), cp = C.sub(cameraPosition);
      const p = length(cp.sub(rd.mul(dot(cp, rd)))).div(k);
      const halo = exp(max(p.sub(0.85), 0).div(-0.45)).mul(glow);
      const lit = lampAt(P, facing(normalize(normalWorld), rd.negate()));
      const col = vec3(0.95, 0.9, 0.62).mul(lit.mul(0.25).add(halo.mul(0.06))).add(tint.mul(halo.mul(0.05)));
      return vec4(col, float(0.18).mul(U.fade));
    })();
    return m;
  };
  // The fluid's surface: a bright meniscus and the bulb's glint.
  const mm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  mm.colorNode = Fn(() => {
    const P = positionWorld, V = normalize(cameraPosition.sub(P));
    const r = length(positionLocal.xy);
    const rl = max(dot(reflect(V.negate(), vec3(0, 1, 0)), normalize(U.lampW.sub(P))), 0);
    const men = sstep(1.1, 1.27, r).mul(0.05);
    return vec4(vec3(0.95, 0.92, 0.75).mul(men.add(0.006)).add(LAMPC.mul(pow(rl, 200).mul(0.8))).mul(U.fade), 1);
  })();

  const row = new Group();
  const jarU: { C: any; k: any; s: number; size: any; bright: any; turn: any }[] = [];
  JARS.forEach((jr, j) => {
    const jar = new Group();
    jar.position.set(xs[j], SH + 1.45 * jr.s, 0);
    jar.scale.setScalar(jr.s);
    const ju = { C: uniform(new Vector3()), k: uniform(1), s: jr.s, size: uniform(jr.r), bright: uniform(1), turn: uniform(0) };
    jarU.push(ju);
    const tint = vec3(jr.tint[0], jr.tint[1], jr.tint[2]);
    const back = new Mesh(glassG, glassBack);
    back.renderOrder = 6;
    const fl = new Mesh(new CylinderGeometry(JR - 0.06, JR - 0.06, FLUID + 1.39, 64, 1, true), fluidOf(ju.C, ju.k, jr.r > 0 ? 1 : 0, tint));
    fl.position.y = (FLUID - 1.39) / 2;
    fl.renderOrder = 6.1;
    const fs = new CircleGeometry(JR - 0.06, 64);
    fs.rotateX(-Math.PI / 2);
    const surf = new Mesh(fs, mm);
    surf.position.y = FLUID;
    surf.renderOrder = 6.15;
    jar.add(back, fl, surf);
    if (jr.r > 0) {
      // The ball: as the hall draws it, brighter; the round fluid widens it a little.
      const bm = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
      bm.scaleNode = vec2(2 * Q * 1.18, 2 * Q).mul(ju.size);
      bm.colorNode = Fn(() => {
        const { light } = copyLook(noise, ju.turn, vec3(j * 3.1, j * 1.7, 0.4 * j));
        return vec4(light.mul(tint).mul(ju.bright).mul(6.5).mul(U.fade), 1);
      })();
      const ball = new Sprite(bm);
      ball.renderOrder = 6.2;
      jar.add(ball);
      (ju as any).ball = ball;
    }
    const front = new Mesh(glassG, glassFront);
    front.renderOrder = 6.3;
    // The label, round the front of the jar, low down.
    const lab = labelTexture(jr.no, jr.name, jr.kind === 'ours' ? 'flat, observable part' : '', jr.kind === 'ours' ? 'DO NOT TAP THE GLASS' : '');
    const labM = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
    labM.colorNode = Fn(() => {
      const P = positionWorld, N = normalize(normalWorld);
      return vec4(texture(lab, uv()).rgb.mul(lampAt(P, N).mul(0.9).add(AMB.mul(3))), U.fade);
    })();
    const label = new Mesh(new CylinderGeometry(JR + 0.012, JR + 0.012, 0.78, 32, 1, true, -0.66, 1.32), labM);
    label.position.y = -0.78;
    label.renderOrder = 6.4;
    const lid = new Mesh(lidG, lm);
    lid.position.y = LID_Y;
    lid.renderOrder = 6.5;
    jar.add(front, label, lid);
    row.add(jar);
  });

  // The pendant lamp: an enamel shade on a cord, the bulb glowing under it.
  const shm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: FrontSide });
  shm.colorNode = Fn(() => {
    const P = positionWorld, V = normalize(cameraPosition.sub(P)), N = facing(normalize(normalWorld), V);
    const rl = max(dot(reflect(V.negate(), N), normalize(vec3(0.3, 1, 0.5))), 0);
    return vec4(vec3(0.05, 0.12, 0.08).mul(AMB.mul(8).add(0.05)).add(vec3(0.6, 0.7, 0.65).mul(pow(rl, 30).mul(0.15))), U.fade);
  })();
  const shade = new Mesh(new LatheGeometry([[0.12, 0.55], [0.2, 0.45], [0.45, 0.2], [0.85, -0.12], [1.05, -0.32]].map(([r, y]) => new Vector2(r, y)), 64), shm);
  shade.renderOrder = 7;
  const cord = new Mesh(new CylinderGeometry(0.025, 0.025, 30, 8), shm);
  cord.position.y = 15.5;
  cord.renderOrder = 7;
  const bm = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  bm.colorNode = Fn(() => {
    const r = length(uv().sub(0.5)).mul(2);
    return vec4(LAMPC.mul(exp(sq(r.div(0.12)).negate()).mul(3).add(exp(r.div(-0.25)).mul(0.25))).mul(U.fade), 1);
  })();
  const bulb = new Sprite(bm);
  bulb.scale.setScalar(1.4);
  bulb.position.y = -0.3;
  bulb.renderOrder = 7.1;
  const lamp = new Group();
  lamp.add(shade, cord, bulb);

  const rig = new Group();
  rig.add(eyeM, wall, cab, shelf, row, cone, lamp);
  // The rig's frame: x right, y the shelf's up, z toward the eye.
  const Y = u.clone().multiplyScalar(Math.cos(ELEV)).addScaledVector(d, Math.sin(ELEV)), Z = new Vector3().crossVectors(rt, Y);
  rig.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(rt, Y, Z));
  const group = new Group();
  group.add(rig);

  // The eye: it blinks now and then, and looks from jar to jar, and now and then at us.
  const eye3 = new Vector3(EC.x, EC.y, EZ), lookTo = new Vector2(), tmp = new Vector3(), camL = new Vector3();
  let last = 0, nextBlink = 2.5, blinkAt = -9, nextLook = 0, target = OURS;
  const frame = (cam) => {
    const f = U.fade.value, t = U.t.value - U.t0.value, dt = Math.min(0.1, Math.max(0, t - last));
    last = t;
    const rb = R * (RB * S / R) ** ss(0.05, 0.6, f);
    U.rb.value = rb;
    rig.scale.setScalar(rb);
    // The lamp sways a little on its cord.
    lamp.position.set(LAMP.x + 0.08 * Math.sin(t * 0.37), LAMP.y, LAMP.z + 0.05 * Math.sin(t * 0.29 + 1));
    U.lampL.value.copy(lamp.position);
    rig.updateMatrixWorld(true);
    U.lampW.value.copy(lamp.position).applyMatrix4(rig.matrixWorld);
    // The balls turn and breathe; ours bobs.
    jarU.forEach((ju, j) => {
      const jr = JARS[j];
      row.children[j].getWorldPosition(ju.C.value);
      ju.k.value = rb * ju.s;
      ju.turn.value = jr.kind === 'static' ? 0.4 : t * (jr.kind === 'closed' ? 0.09 : 0.04) + j;
      if (jr.kind === 'osc') ju.size.value = jr.r * (0.72 + 0.28 * Math.cos(t * Math.PI * 2 / 12));
      if (jr.kind === 'ds') {
        // de Sitter: it grows by e-folds and thins out, then a fresh one starts.
        const ph = (t / 18) % 1;
        ju.size.value = 0.35 * Math.exp(1.3 * ph);
        ju.bright.value = ss(0, 0.08, ph) * (1 - ph);
      }
      if (jr.kind === 'open') ju.bright.value = 0.7;
      if (jr.kind === 'ours' && (ju as any).ball) (ju as any).ball.position.y = 0.03 * Math.sin(t * 0.5);
    });
    // The blink: the lid drops in 0.09 s and lifts in 0.19 s; now and then it blinks twice.
    if (t >= nextBlink) { blinkAt = t; nextBlink = t + (Math.random() < 0.2 ? 0.45 : 4 + 6 * Math.random()); }
    const b = t - blinkAt;
    U.open.value = b < 0.09 ? 1 - ss(0, 0.09, b) : b < 0.28 ? ss(0.09, 0.28, b) : 1;
    // The gaze: it rests, then jumps; mostly to our jar, sometimes to us.
    if (t >= nextLook) {
      const r = Math.random();
      target = r < 0.45 ? OURS : r < 0.65 ? -1 : Math.floor(Math.random() * JARS.length);
      nextLook = t + 1.4 + 3 * Math.random();
    }
    camL.copy(cam.position);
    rig.worldToLocal(camL);
    if (target < 0) tmp.copy(camL);
    else { row.children[target].getWorldPosition(tmp); rig.worldToLocal(tmp); }
    tmp.sub(eye3).normalize();
    lookTo.set(Math.max(-0.42, Math.min(0.42, tmp.x * 0.8)), Math.max(-0.08, Math.min(0.1, tmp.y * 0.6)));
    U.look.value.lerp(lookTo, 1 - Math.exp(-dt * 22));
    U.pupil.value = 0.1 + 0.012 * Math.sin(t * 0.3);
  };
  const enter = (t: number) => { U.t0.value = t; last = 0; nextBlink = 2.5; blinkAt = -9; nextLook = 0; };
  // The hall gives way; our ball stays, in its jar.
  return { id: 'zoo', group, U, frame, enter, hideMirror: true };
}
