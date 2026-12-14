import { BufferGeometry, CapsuleGeometry, DoubleSide, Float32BufferAttribute, Group, Matrix4, Mesh, MeshPhysicalMaterial, Quaternion, Vector3 } from 'three';
import { CH_LIGHT, SNOW } from '../lib.ts';
import { reduce } from '../setup.ts';
import { state } from '../state.ts';
import { TAU, clamp, rnd } from '../util.ts';
import { sets, type TvSet } from '../world/sets.ts';
import { scene } from '../view/render.ts';
import { wake } from '../loop.ts';
import { lantern } from './lantern.ts';

/* ---------- moths at the lantern: a long lit evening draws a few to the glass ---------- */
// They orbit the globe, then leave one by one for the brightest screen.
// SIZE scales the moths up, so they read at the toy's distance.
const LIT_S = 20, COOL_MS = 120000, MAX = 5, CY = 0.16, SIZE = 2.2;
type St = 'orbit' | 'fly' | 'rest' | 'away';
interface Moth {
  g: Group; hl: Group; hr: Group; st: St; k: number; fade: boolean;
  ph: number; hz: number; seed: number;
  // Orbit: angle, speed, radius, height swing and time left.
  ang: number; w: number; r: number; ry: number; hold: number;
  // Jitter: the offset eases to a new random target every few tenths of a second.
  j: Vector3; jt: Vector3; jn: number;
  // Flight: start point, progress, length and arc height.
  p0: Vector3; t: number; T: number; arc: number;
  // Perch: the set, its channel, the edge (0 top, -1 left, 1 right), the offset and the yaw.
  set: TvSet | null; ch0: number; kind: number; off: number; yaw: number;
  last: Vector3; head: Vector3; vel: Vector3; tw: number; twn: number;
}
let active: Moth[] = [], litT = 0, lastSpawn = -Infinity;
// One geometry and one material serve every moth.
let wingGeo: BufferGeometry, bodyGeo: BufferGeometry, mat: MeshPhysicalMaterial, built = false;
const UP = new Vector3(0, 1, 0), ZERO = new Vector3();
const P1 = new Vector3(), V1 = new Vector3(), V2 = new Vector3(), xs = new Vector3(), ys = new Vector3(), zs = new Vector3();
const M4 = new Matrix4(), Q1 = new Quaternion(), Q2 = new Quaternion();
function build() {
  if (built) return;
  built = true;
  // A wing is a swept quad: the root at x 0, the tip at 0.0175, the head at +z.
  wingGeo = new BufferGeometry();
  wingGeo.setAttribute('position', new Float32BufferAttribute([0, 0, 0.006, 0.0175, 0, 0.003, 0.014, 0, -0.008, 0, 0, -0.006], 3));
  wingGeo.setAttribute('normal', new Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  // The root is darker than the tip.
  wingGeo.setAttribute('color', new Float32BufferAttribute([0.55, 0.55, 0.55, 1, 1, 1, 0.95, 0.95, 0.95, 0.55, 0.55, 0.55], 3));
  wingGeo.setIndex([0, 1, 2, 0, 2, 3]);
  bodyGeo = new CapsuleGeometry(0.0028, 0.011, 2, 6).rotateX(Math.PI / 2);
  const n = bodyGeo.getAttribute('position').count;
  bodyGeo.setAttribute('color', new Float32BufferAttribute(new Array(n * 3).fill(0.6), 3));
  // A faint emissive keeps them readable in the dim night.
  mat = new MeshPhysicalMaterial({ color: 0x9a8a76, roughness: 0.85, metalness: 0, sheen: 0.8, sheenRoughness: 0.5, sheenColor: 0xd8c8b0, emissive: 0x4a3c2c, side: DoubleSide, vertexColors: true });
}
function make(): Moth {
  const g = new Group(), hl = new Group(), hr = new Group();
  const wr = new Mesh(wingGeo, mat), wl = new Mesh(wingGeo, mat);
  // The left wing is the right one mirrored.
  wl.scale.x = -1;
  hr.add(wr);
  hl.add(wl);
  g.add(new Mesh(bodyGeo, mat), hl, hr);
  return {
    g, hl, hr, st: 'orbit', k: 0, fade: false, ph: rnd(0, TAU), hz: 10, seed: rnd(0, 100),
    ang: rnd(0, TAU), w: 0, r: 0.13, ry: 0.08, hold: 0, j: new Vector3(), jt: new Vector3(), jn: 0,
    p0: new Vector3(), t: 0, T: 4, arc: 0.08, set: null, ch0: -1, kind: 0, off: 0, yaw: 0,
    last: new Vector3(), head: new Vector3(0, 0, 1), vel: new Vector3(), tw: -1, twn: 2,
  };
}
const lit = (s: TvSet) => s.power && s.lost === 0 && s.ch !== SNOW;
// The brightest channel wins; each moth already on a set dims its claim.
function pick() {
  let best: TvSet | null = null, bv = -1;
  for (const s of sets) {
    if (!lit(s)) continue;
    const L = CH_LIGHT[s.ch];
    const v = L[0] * 0.3 + L[1] * 0.59 + L[2] * 0.11 - 0.15 * active.filter(m => m.set === s).length;
    if (v > bv) { bv = v; best = s; }
  }
  return best;
}
// Choose an edge with room: the top of the case, or a side of the screen.
function aim(m: Moth, s: TvSet) {
  m.set = s;
  m.ch0 = s.ch;
  const top = s.h / 2 - (s.sy + s.sh / 2);
  const opts: number[] = [];
  if (top > 0.025) opts.push(0, 0);
  for (const k of [-1, 1]) if (s.w / 2 - k * s.sx - s.sw / 2 > 0.025) opts.push(k);
  m.kind = opts.length ? opts[Math.floor(Math.random() * opts.length)] : 0;
  m.off = rnd(-0.5, 0.5);
  m.yaw = rnd(-0.9, 0.9);
}
// The perch in world space, on the set's front rim; it follows the set.
function perch(m: Moth, pos: Vector3, q: Quaternion) {
  const s = m.set!, mw = s.group.matrixWorld, e = mw.elements;
  xs.set(e[0], e[1], e[2]).normalize();
  ys.set(e[4], e[5], e[6]).normalize();
  zs.set(e[8], e[9], e[10]).normalize();
  let lx: number, ly: number;
  if (m.kind === 0) {
    lx = s.sx + m.off * s.sw * 0.6;
    ly = Math.max(s.sy + s.sh / 2 + 0.008, Math.min((s.sy + s.sh / 2 + s.h / 2) / 2, s.h / 2 - 0.01));
  } else {
    lx = (s.sx + m.kind * s.sw / 2 + m.kind * s.w / 2) / 2;
    ly = s.sy + m.off * s.sh * 0.6;
  }
  pos.set(lx, ly, s.sz + 0.009).applyMatrix4(mw);
  // Wing plane on the face, head up the set.
  V2.copy(xs).negate();
  M4.makeBasis(V2, zs, ys);
  q.setFromRotationMatrix(M4);
  q.multiply(Q2.setFromAxisAngle(UP, m.yaw));
}
function startFly(m: Moth, T: number) {
  m.st = 'fly';
  m.p0.copy(m.g.position);
  m.t = 0;
  m.T = T;
  m.arc = rnd(0.04, 0.12);
  m.hz = rnd(14, 20);
}
function away(m: Moth) {
  m.st = 'away';
  m.vel.set(rnd(-1, 1), rnd(0.4, 1), rnd(-0.3, 1)).normalize().multiplyScalar(0.3);
  m.hz = rnd(14, 20);
}
// Go to the brightest lit screen, or just away.
function leave(m: Moth, T: number) {
  const s = pick();
  if (!s) return away(m);
  aim(m, s);
  startFly(m, T);
}
function spawn() {
  if (!lantern.group || active.length) return;
  build();
  lastSpawn = performance.now();
  const n = 3 + Math.floor(Math.random() * (MAX - 2));
  for (let i = 0; i < n; i++) {
    const m = make();
    m.w = (Math.random() < 0.5 ? -1 : 1) * rnd(1.6, 3);
    m.r = rnd(0.115, 0.16);
    m.ry = rnd(0.04, 0.11);
    m.hz = rnd(9, 12);
    // They leave one at a time.
    m.hold = rnd(15, 25) + i * rnd(1.5, 3);
    m.g.scale.setScalar(0.001);
    m.g.position.set(lantern.x + Math.cos(m.ang) * m.r, CY, lantern.z + Math.sin(m.ang) * m.r);
    m.last.copy(m.g.position);
    scene.add(m.g);
    active.push(m);
  }
}
function drop(m: Moth) {
  scene.remove(m.g);
  active = active.filter(x => x !== m);
}
function clear() { active.slice().forEach(drop); }
// Move the heading toward the velocity and turn the moth to face it.
function heading(m: Moth, dt: number, turn: number) {
  V1.subVectors(m.g.position, m.last).multiplyScalar(1 / dt);
  m.last.copy(m.g.position);
  V1.y *= 0.4;
  if (V1.lengthSq() < 1e-6) return;
  m.head.lerp(V1.normalize(), clamp(dt * 10));
  M4.lookAt(m.head, ZERO, UP);
  Q1.setFromRotationMatrix(M4);
  m.g.quaternion.slerp(Q1, clamp(dt * turn));
}
const flap = (m: Moth, a: number) => { m.hr.rotation.z = a; m.hl.rotation.z = -a; };
// The wings beat on a fast phase; a small second harmonic keeps it ragged.
function beat(m: Moth, dt: number, amp: number) {
  m.ph += TAU * m.hz * dt;
  flap(m, 0.15 + amp * (Math.sin(m.ph) + 0.25 * Math.sin(m.ph * 2)));
}
function stepOne(m: Moth, dt: number, dark: boolean) {
  const g = m.g;
  if (m.st === 'orbit') {
    m.k = Math.min(1, m.k + dt / 0.8);
    m.ang += m.w * (1 + 0.5 * Math.sin(lantern.t * 0.9 + m.seed)) * dt;
    m.jn -= dt;
    if (m.jn <= 0) { m.jn = rnd(0.12, 0.3); m.jt.set(rnd(-0.025, 0.025), rnd(-0.03, 0.03), rnd(-0.025, 0.025)); }
    m.j.lerp(m.jt, clamp(dt * 10));
    const r = m.r + 0.02 * Math.sin(lantern.t * 1.3 + m.seed);
    g.position.set(lantern.x + Math.cos(m.ang) * r + m.j.x, CY + m.ry * Math.sin(m.ang * 0.6 + m.seed) + m.j.y, lantern.z + Math.sin(m.ang) * r + m.j.z);
    beat(m, dt, 0.8);
    heading(m, dt, 8);
    m.hold -= dt;
    // A dark lantern sends them all to the screens at once.
    if (dark) leave(m, rnd(1.2, 2.2));
    else if (m.hold <= 0) leave(m, rnd(3, 5));
  } else if (m.st === 'fly') {
    m.k = Math.min(1, m.k + dt / 0.4);
    const s = m.set;
    // A set that switched off or retuned costs the moth its target.
    if (!s || !lit(s) || s.ch !== m.ch0) { leave(m, rnd(1.2, 2)); return; }
    m.t = Math.min(1, m.t + dt / m.T);
    const u = m.t * m.t * (3 - 2 * m.t), sn = Math.sin(Math.PI * u);
    perch(m, P1, Q1);
    g.position.lerpVectors(m.p0, P1, u);
    g.position.y += sn * m.arc + sn * 0.02 * Math.sin(m.t * m.T * 5.3 + m.seed * 2);
    // The wobble sways sideways, and dies away at both ends.
    V1.subVectors(P1, m.p0);
    const lat = sn * (0.035 * Math.sin(m.t * m.T * 3.1 + m.seed) + 0.02 * Math.sin(m.t * m.T * 8.7));
    const len = Math.hypot(V1.x, V1.z) || 1;
    g.position.x += (-V1.z / len) * lat;
    g.position.z += (V1.x / len) * lat;
    beat(m, dt, 0.85);
    if (u < 0.8) heading(m, dt, 8);
    else { m.last.copy(g.position); g.quaternion.slerp(Q1, clamp(dt * 10)); }
    if (m.t >= 1) {
      m.st = 'rest';
      m.hold = rnd(10, 20);
      m.twn = rnd(1.5, 4);
      m.tw = -1;
    }
  } else if (m.st === 'rest') {
    const s = m.set;
    if (!s || !lit(s) || s.ch !== m.ch0) { away(m); return; }
    perch(m, P1, Q1);
    g.position.copy(P1);
    g.quaternion.slerp(Q1, clamp(dt * 12));
    // Now and then a slow twitch of the wings.
    if (m.tw >= 0) {
      m.tw += dt;
      flap(m, 0.04 + 0.3 * Math.sin(Math.PI * Math.min(1, m.tw / 0.9)));
      if (m.tw >= 0.9) { m.tw = -1; m.twn = rnd(1.5, 4); }
    } else {
      flap(m, 0.04);
      m.twn -= dt;
      if (m.twn <= 0) m.tw = 0;
    }
    m.hold -= dt;
    if (m.hold <= 0) m.fade = true;
    if (m.fade) m.k -= dt / 0.8;
  } else {
    m.vel.x += rnd(-1, 1) * dt;
    m.vel.z += rnd(-1, 1) * dt;
    g.position.addScaledVector(m.vel, dt);
    m.k -= dt / 1.4;
    beat(m, dt, 0.85);
    heading(m, dt, 8);
  }
  g.scale.setScalar(Math.max(0.001, m.k) * SIZE);
  if (m.k <= 0) drop(m);
}
// The loop calls this each step; true keeps the loop at full rate while moths fly.
export function stepMoths(dt: number) {
  if (reduce) {
    if (active.length) clear();
    litT = 0;
    return false;
  }
  if (!active.length) {
    if (!lantern.on || state.signoff) { litT = 0; return false; }
    litT += dt;
    if (litT >= LIT_S && performance.now() - lastSpawn >= COOL_MS) spawn();
    return active.length > 0;
  }
  const dark = !lantern.on;
  for (const m of active.slice()) stepOne(m, Math.max(dt, 1e-4), dark);
  // The egg re-arms only after the last moth is gone.
  if (!active.length) litT = 0;
  return active.length > 0;
}
// With ?dev, window.__moths() lights the lantern and sends the moths at once.
if (new URLSearchParams(location.search).has('dev')) Object.assign(window, { __moths: () => { if (!state.ready || reduce) return; lantern.on = true; spawn(); wake(); } });
