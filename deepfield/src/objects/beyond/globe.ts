// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Threshold 2, the snow globe: the universe is a souvenir on a desk.
// The galaxies are its snow; they swirl, then settle on the floor of the globe.
// Now and then the desk is bumped: the globe rocks and the snow flies up.
// Lit by a desk lamp: the glass throws a bright spot into its own shadow.
import { Fn, If, Discard, float, vec2, vec3, vec4, uniform, uv, varying, texture, texture3D, instancedBufferAttribute, positionLocal, normalLocal, max, min, clamp, sqrt, cos, sin, dot, exp, abs, fract, floor, atan, log, length, normalize, mix, step, pow, reflect, mod } from 'three/tsl';
import {
  AdditiveBlending, BackSide, CanvasTexture, CircleGeometry, CylinderGeometry, DoubleSide, FrontSide, Group, InstancedBufferAttribute, LatheGeometry,
  Matrix4, Mesh, MeshBasicNodeMaterial, SRGBColorSpace, SphereGeometry, Sprite, SpriteNodeMaterial, Vector2, Vector3,
} from 'three/webgpu';
import type { Ctx, Threshold } from '../beyond.ts';

// The globe's radius, in hall radii; the hall fits inside it.
const RG = 1.6;
// The eye looks down on the desk at this angle.
const ELEV = 20 * Math.PI / 180;
// The globe's floor, where the snow settles, and the desk, in globe radii.
const FLOOR = -0.72, DESK = -1.3;
// Snowflakes: each one a small galaxy.
const SNOW = 900;
// One shake every CYCLE s; the snow takes UP s to rise.
const CYCLE = 22, UP = 1.0;
// The desk lamp, up and to the left, in globe radii.
const LAMP = new Vector3(-2.6, 3.4, 2.0);

const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const sq = (x) => x.mul(x);
const v3 = (v: Vector3) => vec3(v.x, v.y, v.z);
const TAU = Math.PI * 2;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// The brass plaque on the base, engraved.
function plaqueTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 220;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, '#d9b25e'); grad.addColorStop(0.5, '#b88a3a'); grad.addColorStop(1, '#8a6224');
  g.fillStyle = grad; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = 'rgba(60,35,10,0.8)'; g.lineWidth = 6; g.strokeRect(14, 14, c.width - 28, c.height - 28);
  g.fillStyle = 'rgba(50,28,6,0.92)'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '600 46px Georgia, "Times New Roman", serif';
  g.fillText('SOUVENIR OF', c.width / 2, 70);
  g.font = '700 74px Georgia, "Times New Roman", serif';
  g.fillText('THE OBSERVABLE UNIVERSE', c.width / 2, 148, c.width - 80);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export function createGlobe({ S, basis, noise }: Ctx): Threshold {
  const { rt, u, d } = basis;
  // t0: the clock at the pick. camL: the eye in the globe's frame.
  const U = { fade: uniform(0), t: uniform(0), px: uniform(0.001), t0: uniform(0), camL: uniform(new Vector3()) };
  const Ln = v3(LAMP.clone().normalize()), Lp = v3(LAMP);
  // Lamp light at a point: warm, falling off with distance.
  const lamp = (P, N) => {
    const toL = Lp.sub(P), dl = length(toL);
    return vec3(1.0, 0.84, 0.64).mul(max(dot(N, toL.div(dl)), 0).mul(float(14).div(dl.mul(dl).add(4))));
  };
  const room = vec3(0.05, 0.06, 0.08);

  // The room behind: dark, with a few lights far off and out of focus.
  const bm = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  bm.colorNode = Fn(() => {
    const q = uv();
    let col = mix(vec3(0.010, 0.008, 0.007), vec3(0.004, 0.006, 0.010), sstep(0.3, 0.8, q.y));
    const r = rng(11);
    for (let k = 0; k < 9; k++) {
      const c = vec2(0.42 + 0.16 * r(), 0.505 + 0.07 * r()), rad = 0.003 + 0.005 * r(), warm = r() > 0.4;
      const dd = length(q.sub(c));
      const disc = sstep(rad, rad * 0.85, dd).mul(0.7).add(exp(sq(dd.sub(rad * 0.9).div(rad * 0.08)).negate()).mul(0.3));
      col = col.add((warm ? vec3(1.0, 0.68, 0.38) : vec3(0.55, 0.68, 1.0)).mul(disc).mul(0.02 + 0.03 * r()));
    }
    return vec4(col, U.fade);
  })();
  const back = new Sprite(bm);
  back.position.set(0, 1.0, -16);
  back.scale.setScalar(70);
  back.renderOrder = 5;

  // The desk: oak planks, a pool of lamp light, the globe's shadow and its bright spot.
  const shC = vec2(LAMP.x + (0 - LAMP.x) * (LAMP.y - DESK) / LAMP.y, LAMP.z + (0 - LAMP.z) * (LAMP.y - DESK) / LAMP.y);
  const shDir = normalize(vec2(-LAMP.x, -LAMP.z));
  const dm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: DoubleSide });
  dm.colorNode = Fn(() => {
    const P = positionLocal, xz = P.xz, r = length(xz);
    const grain = texture3D(noise, vec3(P.x.mul(0.12), P.z.mul(2.6), 0.3)).level(0).g;
    const fine = texture3D(noise, vec3(P.x.mul(0.5), P.z.mul(9), 0.7)).level(0).a;
    const plank = abs(fract(P.z.div(0.9).add(0.5)).sub(0.5)).mul(0.9), gap = sstep(0.006, 0.0, plank);
    let wood = mix(vec3(0.30, 0.17, 0.08), vec3(0.46, 0.29, 0.14), grain.mul(0.7).add(fine.mul(0.3)));
    wood = wood.mul(float(1).sub(gap.mul(0.7)));
    // The globe's shadow: soft and stretched away from the lamp; the base's own is darker.
    const rel = xz.sub(shC), along = dot(rel, shDir), across = dot(rel, vec2(shDir.y, shDir.x.negate()));
    const shadow = exp(sq(along.div(1.35)).add(sq(across.div(0.95))).negate()).mul(0.55);
    const contact = sstep(1.25, 0.85, r).mul(0.75);
    // The water ball focuses the lamp into a hot spot inside its shadow.
    const spot = exp(sq(length(rel.add(shDir.mul(0.15))).div(0.13)).negate());
    const lit = lamp(P, vec3(0, 1, 0)).mul(float(1).sub(max(shadow, contact))).add(room.mul(0.3));
    const col = wood.mul(lit).add(vec3(1.0, 0.85, 0.6).mul(spot.mul(0.5)));
    // Lacquer: the lamp's glint on the desk.
    return vec4(col.mul(sstep(9, 3.5, r)), U.fade);
  })();
  const dg = new CircleGeometry(9, 128);
  dg.rotateX(-Math.PI / 2);
  dg.translate(0, DESK, 0);
  const desk = new Mesh(dg, dm);
  desk.renderOrder = 5;

  // The water inside, seen from the front: dark, with the room upside down in it.
  const lm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: BackSide });
  lm.colorNode = Fn(() => {
    const n = normalize(positionLocal);
    If(positionLocal.y.lessThan(FLOOR), () => { Discard(); });
    const desk = vec3(0.16, 0.09, 0.045).mul(sstep(0.05, 0.85, n.y)).mul(0.5);
    const lampImg = exp(sq(length(n.xz.sub(vec2(0.45, -0.35)).mul(vec2(1, 1.4))).div(0.18)).negate()).mul(sstep(0.2, 0.7, n.y));
    return vec4(vec3(0.006, 0.010, 0.016).add(desk).add(vec3(1.0, 0.8, 0.55).mul(lampImg.mul(0.08))), U.fade.mul(0.94));
  })();
  const water = new Mesh(new SphereGeometry(0.995, 96, 64), lm);
  water.renderOrder = 5.8;

  // The base: turned walnut, lacquered.
  const prof = [[0, -0.70], [0.70, -0.70], [0.74, -0.72], [0.77, -0.76], [0.80, -0.80], [0.79, -0.84], [0.82, -0.88], [0.82, -1.10], [0.86, -1.13], [0.92, -1.17], [0.95, -1.22], [0.95, -1.27], [0.93, -1.30], [0, -1.30]]
    .map(([r, y]) => new Vector2(r, y));
  const wm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  wm.colorNode = Fn(() => {
    const P = positionLocal, N = normalize(normalLocal), V = normalize(U.camL.sub(P));
    // Turned wood: rings on the top face, bands round the sides.
    const along = mix(P.y, length(P.xz), abs(N.y));
    const grain = sin(along.mul(70).add(texture3D(noise, P.mul(1.8)).level(0).g.mul(4))).mul(0.5).add(0.5);
    const wood = mix(vec3(0.10, 0.05, 0.025), vec3(0.22, 0.11, 0.05), grain.mul(0.6).add(texture3D(noise, P.mul(4)).level(0).a.mul(0.4)));
    const spec = pow(max(dot(reflect(V.negate(), N), normalize(Lp.sub(P))), 0), 40).mul(0.35);
    return vec4(wood.mul(lamp(P, N).add(room)).add(vec3(1.0, 0.85, 0.65).mul(spec)), U.fade);
  })();
  const base = new Mesh(new LatheGeometry(prof, 160), wm);
  base.renderOrder = 6;
  const pm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  const ptex = plaqueTexture();
  pm.colorNode = Fn(() => {
    const P = positionLocal, N = normalize(normalLocal), V = normalize(U.camL.sub(P));
    const brass = texture(ptex, uv()).rgb;
    const spec = pow(max(dot(reflect(V.negate(), N), normalize(Lp.sub(P))), 0), 18).mul(0.6);
    return vec4(brass.mul(lamp(P, N).mul(0.8).add(room.mul(2))).add(vec3(1.0, 0.8, 0.5).mul(spec)), U.fade);
  })();
  const plaque = new Mesh(new CylinderGeometry(0.826, 0.826, 0.17, 64, 1, true, -0.62, 1.24), pm);
  plaque.position.y = -0.99;
  plaque.renderOrder = 6.5;

  // The snow: small galaxies. Each bump lifts them; they swirl, then settle on the floor.
  const rs = rng(23), A: number[] = [], B: number[] = [];
  for (let k = 0; k < SNOW; k++) { A.push(rs(), rs(), rs(), rs()); B.push(rs(), rs(), rs(), rs()); }
  const sa = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(A), 4));
  const sb = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(B), 4));
  const tt = U.t.sub(U.t0), cyc = floor(tt.div(CYCLE)), a = tt.sub(cyc.mul(CYCLE));
  const hh = (k, salt: number) => fract(sin(sa.x.mul(91.3).add(sa.y.mul(47.1)).add(k.mul(13.7)).add(salt)).mul(43758.5453));
  // Where a flake rests after cycle k: a pile on the floor, deepest in the middle.
  const rest = (k) => {
    const rho = sqrt(hh(k, 1.1)).mul(0.6);
    return { rho, phi: hh(k, 2.3).mul(TAU), y: float(FLOOR + 0.012).add(float(1).sub(rho.div(0.62)).mul(0.05).add(0.008).mul(hh(k, 3.7))) };
  };
  const r0 = rest(cyc), r1 = rest(cyc.add(1));
  const yl = mix(float(-0.35), float(0.82), hh(cyc, 4.9)), rl = sqrt(max(float(0.88 * 0.88).sub(yl.mul(yl)), 0)).mul(sqrt(hh(cyc, 5.3)));
  // Most flakes swirl one way; the way flips each shake.
  const way = step(0.12, hh(cyc, 7.7)).mul(2).sub(1).mul(mod(cyc, 2).mul(2).sub(1));
  const turns = hh(cyc, 6.1).mul(0.9).add(0.5).mul(TAU).mul(way);
  const vt = mix(float(0.05), float(0.11), sa.z), land = float(UP).add(yl.sub(r1.y).div(vt));
  const yN = mix(r0.y, max(yl.sub(vt.mul(max(a.sub(UP), 0))), r1.y), sstep(0, UP, a));
  // The swirl slows as the water calms; it ends just where the flake lands.
  const ease = clamp(float(1).sub(exp(a.div(-3))).div(float(1).sub(exp(land.div(-3)))), 0, 1);
  const phiN = mix(r0.phi, r1.phi.add(turns), ease);
  const rhoN = min(mix(mix(r0.rho, rl, sstep(0, UP, a)), r1.rho, sstep(UP, land, a)), sqrt(max(float(0.9 * 0.9).sub(yN.mul(yN)), 0)));
  const fly = float(1).sub(step(land, a));
  const flutter = vec3(sin(a.mul(sb.x.mul(2).add(2)).add(sb.y.mul(9))), 0, cos(a.mul(sb.y.mul(2).add(1.5)).add(sb.x.mul(7)))).mul(fly.mul(0.025));
  const sm = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  sm.positionNode = vec3(rhoN.mul(sin(phiN)), yN, rhoN.mul(cos(phiN))).add(flutter);
  sm.scaleNode = mix(float(0.03), float(0.075), sa.w.mul(sa.w)).mul(step(0.97, sa.w).mul(0.6).add(1));
  // A flake tumbles as it falls, so its disc turns edge-on and back; it lies flat once it lands.
  const vRot = varying(sb.x.mul(TAU).add(a.mul(sb.y.sub(0.5)).mul(3).mul(fly)));
  const vSq = varying(mix(float(0.35), abs(cos(sb.z.mul(TAU).add(a.mul(sb.w.add(0.3)).mul(2)))).mul(0.75).add(0.25), fly));
  const vType = varying(step(0.35, sb.w)), vB = varying(sa.w.mul(0.5).add(0.5));
  sm.colorNode = Fn(() => {
    const q0 = uv().sub(0.5).mul(2), c = cos(vRot), s = sin(vRot);
    const q = vec2(q0.x.mul(c).sub(q0.y.mul(s)), q0.x.mul(s).add(q0.y.mul(c))).div(vec2(1, vSq));
    const r = length(q), ang = atan(q.y, q.x);
    const core = exp(r.mul(r).div(-0.015));
    const arms = cos(ang.mul(2).sub(log(r.add(0.04)).mul(3.2))).mul(0.5).add(0.5);
    const disc = exp(r.div(-0.2)).mul(arms.mul(arms).mul(0.75).add(0.25)).mul(sstep(1, 0.6, r));
    const spiral = vec3(1.0, 0.86, 0.62).mul(core).add(vec3(0.72, 0.8, 1.0).mul(disc.mul(0.8)));
    const ellip = vec3(1.0, 0.82, 0.6).mul(exp(r.mul(r).div(-0.09)).mul(0.9).add(core.mul(0.5)));
    return vec4(mix(ellip, spiral, vType).mul(vB).mul(0.55).mul(sstep(1, 0.8, r)).mul(U.fade), 1);
  })();
  const snow = new Sprite(sm);
  snow.count = SNOW;
  snow.frustumCulled = false;
  snow.renderOrder = 8;

  // The glass: a thin rim of light, the lamp's glint, a window's reflection.
  const W = new Vector3(0.8, 0.45, 0.4).normalize(), WX = new Vector3().crossVectors(new Vector3(0, 1, 0), W).normalize(), WY = new Vector3().crossVectors(W, WX);
  const gm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: FrontSide, blending: AdditiveBlending });
  gm.colorNode = Fn(() => {
    const P = positionLocal;
    If(P.y.lessThan(FLOOR), () => { Discard(); });
    const N = normalize(P), V = normalize(U.camL.sub(P)), R = reflect(V.negate(), N);
    const rim = pow(float(1).sub(abs(dot(N, V))), 3).mul(0.12);
    const glint = pow(max(dot(R, normalize(Lp.sub(P))), 0), 260).mul(3).add(pow(max(dot(R, normalize(Lp.sub(P))), 0), 30).mul(0.06));
    const wa = dot(R, v3(WX)), wb = dot(R, v3(WY)), facing = step(0, dot(R, v3(W)));
    const pane = sstep(0.27, 0.25, abs(wa)).mul(sstep(0.34, 0.32, abs(wb))).mul(float(1).sub(sstep(0.016, 0.01, abs(wa)).max(sstep(0.016, 0.01, abs(wb))))).mul(facing);
    const deskR = vec3(0.3, 0.18, 0.09).mul(sstep(0, -0.5, R.y)).mul(0.04);
    return vec4(vec3(0.8, 0.88, 1.0).mul(rim).add(vec3(1.0, 0.88, 0.7).mul(glint)).add(vec3(0.6, 0.72, 0.9).mul(pane.mul(0.07))).add(deskR).mul(U.fade), 1);
  })();
  const glass = new Mesh(new SphereGeometry(1, 96, 64), gm);
  glass.renderOrder = 9;

  // The globe rocks as one; the desk and room stay.
  const shake = new Group();
  shake.add(water, base, plaque, snow, glass);
  const rig = new Group();
  rig.add(back, desk, shake);
  // The rig's frame: x right, y the desk's up, z toward the eye along the desk.
  const Y = u.clone().multiplyScalar(Math.cos(ELEV)).addScaledVector(d, Math.sin(ELEV)), Z = new Vector3().crossVectors(rt, Y);
  rig.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(rt, Y, Z));
  rig.scale.setScalar(RG * S);
  const group = new Group();
  group.add(rig);

  const m4 = new Matrix4();
  const frame = (cam) => {
    const a = (((U.t.value - U.t0.value) % CYCLE) + CYCLE) % CYCLE;
    // The bump: the globe rocks on its base for a moment.
    const env = a < 1.7 ? ss(0, 0.15, a) * (1 - ss(0.6, 1.7, a)) : 0, w = TAU * 2.8 * a;
    shake.position.set(0.03 * Math.sin(w) * env, 0, 0);
    shake.rotation.set(0.03 * Math.sin(w + 2) * env, 0, 0.06 * Math.sin(w + 0.8) * env);
    shake.updateMatrixWorld(true);
    U.camL.value.copy(cam.position).applyMatrix4(m4.copy(shake.matrixWorld).invert());
  };
  // The scene opens mid-swirl, a few seconds after a shake.
  const enter = (t: number) => { U.t0.value = t - 3; };
  return { id: 'globe', group, U, frame, enter, hideMirror: true };
}
