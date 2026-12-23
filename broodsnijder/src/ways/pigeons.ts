/* ---------- the pigeons ---------- */
// The flock: seven birds round one point, or in a row at the crumbs.
import * as THREE from 'three';
import { puffAt } from './grave.ts';
import { col, S, smooth, tween } from '../util.ts';
import { type Bird } from '../types.ts';
import { vars } from '../state.ts';
import { TOP } from '../values.ts';
import { cuts, frozen } from '../main.ts';
import { loafZ } from '../machine/pose.ts';
import { hover } from '../input.ts';
import { LOAF_H } from '../loaf.ts';
import { spawnCrumb } from '../fx/crumbs.ts';
import { trait } from '../breads.ts';
import { clamp01, io, out } from '../arrivals.ts';
export const BIRDS = 7;
export const flock: { at: THREE.Vector3; yaw: number; t: number; birds: Bird[]; lines: THREE.LineSegments } = { at: new THREE.Vector3(), yaw: 0, t: 0, birds: [], lines: null as unknown as THREE.LineSegments };
export const FEATHER = new THREE.Color(0.62, 0.64, 0.7);
export const FROST = new THREE.Color(0.85, 0.93, 1), WATER = new THREE.Color(0.6, 0.8, 1), ICE_CHIP = new THREE.Color(0.86, 0.95, 1), SPORE = new THREE.Color(0.7, 0.85, 0.3);
export const POP_SCRAP = new THREE.Color(0.95, 0.82, 0.14), AIR_PUFF = new THREE.Color(0.9, 0.9, 0.92);
// Where the saucer is, and how far it leans into a turn.
export const UFO_AT = new THREE.Vector3();
export const ufoHover = (z: number) => new THREE.Vector3(0, TOP + 1.08, z);
export const UFO_FAR = new THREE.Vector3(3.6, TOP + 3.0, -5.5);
// In the saucer scene the saucer stays: high over the machine between its jobs.
export const ufoHigh = () => new THREE.Vector3(0, TOP + 1.5, -0.1);

export function buildFlock() {
  const mat = (L: number, C: number, h: number, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: col(L, C, h), roughness: 0.8, ...o });
  const grey = mat(0.66, 0.015, 250), dark = mat(0.36, 0.03, 255), pale = mat(0.86, 0.008, 250);
  // The neck shines green, as on a street pigeon.
  const sheen = mat(0.52, 0.11, 165, { roughness: 0.35, metalness: 0.4 });
  const pink = mat(0.62, 0.13, 20), eyeM = mat(0.7, 0.17, 50, { roughness: 0.3 }), beakM = mat(0.3, 0.02, 60);
  const oval = (rx: number, ry: number, rz: number, x = 0, y = 0, z = 0) => { const g = new THREE.SphereGeometry(0.5, 16, 10); g.scale(rx * 2, ry * 2, rz * 2); g.translate(x, y, z); return g; };
  // The body: a plump teardrop, the chest forward (+z) and the rump thin.
  const bodyG = new THREE.LatheGeometry([[0, -0.1], [0.02, -0.092], [0.04, -0.055], [0.053, -0.005], [0.052, 0.035], [0.04, 0.066], [0.022, 0.084], [0, 0.09]].map(([r, y]) => new THREE.Vector2(r, y)), 18);
  bodyG.rotateX(Math.PI / 2);
  const neckG = new THREE.CapsuleGeometry(0.025, 0.035, 4, 12);
  neckG.rotateX(0.5);
  const headG = new THREE.SphereGeometry(0.027, 14, 10), eyeG = new THREE.SphereGeometry(0.006, 8, 6);
  const beakG = new THREE.ConeGeometry(0.008, 0.028, 8);
  beakG.rotateX(Math.PI / 2);
  const cereG = new THREE.SphereGeometry(0.008, 8, 6);
  const tailG = oval(0.03, 0.005, 0.055, 0, 0.004, -0.13), tailTipG = oval(0.03, 0.006, 0.02, 0, 0.004, -0.17);
  // A wing in the air: a long oval from the shoulder, two dark bars, a dark tip.
  const wingG = oval(0.085, 0.005, 0.045, 0.085), tipG = oval(0.035, 0.006, 0.032, 0.15, 0, -0.006);
  const barG = oval(0.05, 0.006, 0.008, 0.075, 0, -0.012), bar2G = oval(0.045, 0.006, 0.007, 0.07, 0, -0.03);
  // A folded wing: a shell along the flank, with the same two bars.
  const foldG = oval(0.014, 0.036, 0.085, 0, 0, 0), foldBarG = oval(0.015, 0.03, 0.009, 0, -0.004, -0.02), foldBar2G = oval(0.015, 0.026, 0.008, 0, -0.006, -0.048);
  const foldTipG = oval(0.012, 0.016, 0.03, 0, -0.006, -0.09);
  const legG = new THREE.CylinderGeometry(0.0045, 0.0045, 0.04, 6), footG = oval(0.012, 0.003, 0.018, 0, -0.02, 0.008);
  for (let i = 0; i < BIRDS; i++) {
    const g = new THREE.Group();
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, to: THREE.Object3D = g) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; to.add(mesh); return mesh; };
    add(bodyG, grey);
    // A pale rump under the tail.
    add(oval(0.03, 0.02, 0.03), pale, 0, 0.012, -0.07);
    add(neckG, sheen, 0, 0.05, 0.068);
    add(headG, dark, 0, 0.088, 0.088);
    add(beakG, beakM, 0, 0.082, 0.124);
    add(cereG, pale, 0, 0.09, 0.112);
    for (const sx of [-1, 1]) add(eyeG, eyeM, sx * 0.021, 0.094, 0.098);
    add(tailG, grey); add(tailTipG, dark);
    const wings = [1, -1].map(side => {
      const w = new THREE.Group();
      w.position.set(side * 0.032, 0.03, 0.005);
      w.scale.x = side;
      add(wingG, grey, 0, 0, 0, w); add(tipG, dark, 0, 0, 0, w); add(barG, dark, 0, 0, 0, w); add(bar2G, dark, 0, 0, 0, w);
      g.add(w);
      return w;
    });
    const folds = [1, -1].map(side => {
      const f = new THREE.Group();
      f.position.set(side * 0.046, 0.012, -0.012);
      add(foldG, grey, 0, 0, 0, f); add(foldBarG, dark, side * 0.002, 0, 0, f); add(foldBar2G, dark, side * 0.002, 0, 0, f); add(foldTipG, dark, 0, 0, 0, f);
      g.add(f);
      return f;
    });
    const legs = [1, -1].map(side => {
      const l = new THREE.Group();
      l.position.set(side * 0.02, -0.062, 0.0);
      add(legG, pink, 0, 0, 0, l); add(footG, pink, 0, 0, 0, l);
      g.add(l);
      return l;
    });
    g.scale.setScalar(1.35);
    g.visible = false;
    vars.scene.add(g);
    const a = (i / BIRDS) * Math.PI * 2;
    flock.birds.push({
      g, wings, folds, legs, ph: i * 2.4,
      // off: its place in the flying ring. perch: its place in the row at the crumbs. away: where it scatters to.
      off: new THREE.Vector3(Math.cos(a) * 0.34, 0.05 * Math.sin(i * 1.7), Math.sin(a) * 0.2),
      // The row stands on the counter, in front of the machine.
      perch: new THREE.Vector3(-0.3 + i * 0.145, 0.112, 0.74 + (i % 2) * 0.08),
      away: new THREE.Vector3(Math.cos(a) * 0.8 + 0.3, 0.9 + 0.3 * Math.sin(i * 2.1), Math.sin(a) * 0.6 - 0.5).normalize(),
    });
  }
  // The strings: one thin line from each bird down to the loaf.
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BIRDS * 6), 3));
  flock.lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: col(0.3, 0.02, 60) }));
  flock.lines.frustumCulled = false;
  flock.lines.visible = false;
  vars.scene.add(flock.lines);
}
// Sets every bird from the flock state: S.flockK 0 is the ring, 1 is the row.
export function poseFlock() {
  const on = !!S.flock, row = smooth(clamp01(S.flockK)), t = flock.t;
  const lp = flock.lines.geometry.attributes.position;
  flock.birds.forEach((b, i) => {
    b.g.visible = on;
    if (!on) return;
    const p = b.g.position;
    p.copy(flock.at).add(b.off);
    p.y += Math.sin(t * 3.1 + b.ph) * 0.035; p.x += Math.sin(t * 2.3 + b.ph * 1.7) * 0.03;
    p.lerp(b.perch, row);
    const gone = S.scatter * S.scatter;
    p.addScaledVector(b.away, gone * 5);
    // A bird in the air flaps; a bird in the row folds its wings.
    const air = row < 0.97 || S.scatter > 0;
    // In the air the open wings show; in the row the folded ones do, and the legs.
    const flap = Math.sin(t * 24 + b.ph) * 0.95 - 0.1;
    b.wings[0].rotation.z = flap; b.wings[1].rotation.z = -flap;
    for (const w of b.wings) w.visible = air;
    for (const f of b.folds) f.visible = !air;
    for (const l of b.legs) l.visible = !air;
    // In the row every bird faces the bread and dips for crumbs, each in its own time.
    const yaw = S.scatter > 0 ? Math.atan2(b.away.x, b.away.z) : flock.yaw + (Math.PI - flock.yaw) * row;
    // A standing bird holds its chest up; a peck tips it right over.
    const dip = S.peck && !air ? -0.2 + Math.max(0, Math.sin(t * 7.5 + b.ph * 3)) * 0.95 : air ? 0.15 : -0.2;
    b.g.rotation.set(dip, yaw + (air ? Math.sin(t * 1.9 + b.ph) * 0.2 : 0), 0, 'YXZ');
    // Its string runs from its belly to a point along the loaf's top.
    const g = vars.loaf.group, a = g.rotation.z, x = (i / (BIRDS - 1) - 0.5) * 0.5;
    lp.setXYZ(i * 2, p.x, p.y - 0.05, p.z);
    lp.setXYZ(i * 2 + 1, g.position.x + Math.cos(a) * x - Math.sin(a) * LOAF_H, g.position.y + Math.sin(a) * x + Math.cos(a) * LOAF_H, g.position.z);
  });
  flock.lines.visible = on && !!S.strings;
  if (flock.lines.visible) lp.needsUpdate = true;
}
// The pigeon arrival: the flock hauls the loaf in on strings, swings it about, and drops it.
export async function pigeonsIn() {
  const ep = vars.epoch;
  S.mode = 'placing';
  const g = vars.loaf.group;
  g.rotation.order = 'ZYX';
  const HANG = 0.62, far = new THREE.Vector3(2.7, TOP + 2.1, -4.3), over = new THREE.Vector3(0, TOP + 0.2 + HANG, loafZ(0));
  S.flock = 1; S.flockK = 0; S.scatter = 0; S.peck = 0; S.strings = 1;
  flock.yaw = Math.atan2(over.x - far.x, over.z - far.z);
  let bumped = false;
  S.take = 'flockIn';
  // The loaf swings under the flock like a weight on a rope.
  const hang = (a: number) => { g.position.set(flock.at.x + Math.sin(a) * HANG, flock.at.y - Math.cos(a) * HANG, flock.at.z); g.rotation.set(0, 0, a); };
  await tween(3.2, k => {
    flock.at.lerpVectors(far, over, io(k));
    // The load is too much: the flock sags once, hard, near the machine.
    flock.at.y += Math.sin(k * Math.PI) * 0.3 - 0.3 * Math.exp(-(((k - 0.7) / 0.07) ** 2));
    flock.at.x += Math.sin(k * 9) * 0.14 * (1 - k);
    hang(Math.sin(k * 17) * 0.34 * (1 - 0.6 * k));
    if (!bumped && k > 0.7) { bumped = true; S.jolt = 0.35; puffAt(flock.at.x, flock.at.y, flock.at.z, 16, 1, FEATHER, 0.35, 2); }
  }, v => v);
  if (ep !== vars.epoch) return;
  // Over the cradle the swing dies down.
  S.take = 'flockDrop';
  await tween(0.9, k => { flock.at.copy(over); hang(Math.sin(k * 9) * 0.14 * (1 - k)); }, v => v);
  if (ep !== vars.epoch) return;
  // They let go, all at once.
  S.strings = 0;
  const y0 = g.position.y;
  await tween(0.26, k => { g.position.set(0, y0 + (TOP - y0) * k * k, loafZ(0)); g.rotation.set(0, 0, 0); }, v => v);
  if (ep !== vars.epoch) return;
  g.position.set(0, TOP, loafZ(0)); g.rotation.set(0, 0, 0);
  S.jolt = 0.6;
  for (let i = 0; i < 14; i++) spawnCrumb(g.position.z, 1);
  puffAt(0, TOP + 0.75, loafZ(0), 22, 1.2, FEATHER, 0.4, 2);
  // The flock scatters; a few feathers come down after it.
  await tween(1.0, k => { S.scatter = k; }, v => v);
  if (ep !== vars.epoch) return;
  S.flock = 0; S.scatter = 0;
  await tween(0.4, () => {});
  if (ep !== vars.epoch) return;
  S.take = '';
  S.p = 0;
  S.mode = 'loaded';
  hover();
}
// The saucer flies a curve from a to b; it leans as it goes.
export function flyUfo(sec: number, a: THREE.Vector3, b: THREE.Vector3, ease = out) {
  return tween(sec, k => {
    UFO_AT.lerpVectors(a, b, k);
    UFO_AT.y += Math.sin(k * Math.PI) * 0.35;
    vars.UFO_TILT = 0.5 * Math.sin(k * Math.PI);
  }, ease);
}
export const ufoStays = () => trait('scene') === 'saucer' && cuts && !frozen;
export const orbitOn = () => trait('scene') === 'orbit' && cuts && !frozen;
export const bitOn = () => trait('scene') === 'bit' && cuts && !frozen;
