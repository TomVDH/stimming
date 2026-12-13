import { BufferGeometry, Group, Mesh, type ShaderMaterial } from 'three';
import { rng, type Vec3 } from '../util.ts';
import { ALL_KINDS, KINDS, TREE_POOL, buildSet, isHang, type SetDef, type SetInfo } from '../models/tv/set.ts';
import { caseMaterials, screenMaterial, setMaterials, type ScreenUniforms, type SetMats } from '../models/tv/materials.ts';
import { ringGeometry } from '../models/tv/ring.ts';
import { cordGeometry } from '../models/cord.ts';
import { TC } from '../shaders/atlas.ts';
import type { Rim } from '../shaders/grain.ts';
import { atlasRT } from '../view/atlas.ts';
import { scene } from '../view/render.ts';
import { tq, tq2, tv3, eul, Y } from '../view/camera.ts';
import { fresh } from '../screens/channels.ts';

/* ---------- the sets on the tree ---------- */
// Sets: branch, place along it, cord length, kind, scale, resting turn.
// Branch -1 marks a fork seat with its own wobble slot.
export const SETS: SetDef[] = [
  { b: 1, t: 0.86, L: 0.26, kind: 'classic', s: 1.0, yaw: 0.18 },
  { b: 1, t: 0.5, L: 0.5, kind: 'portable', s: 1.0, yaw: 0.1 },
  { b: 2, t: 0.86, L: 0.24, kind: 'wide', s: 0.95, yaw: -0.2 },
  { b: 2, t: 0.47, L: 0.52, kind: 'orb', s: 1.0, yaw: -0.08 },
  { b: 3, t: 0.93, L: 0.12, kind: 'portable', s: 0.9, yaw: 0.22 },
  { b: 3, t: 0.6, L: 0.1, kind: 'cube', s: 0.86, yaw: 0.05 },
  { b: 4, t: 0.84, L: 0.2, kind: 'classic', s: 0.92, yaw: -0.22 },
  { b: 4, t: 0.47, L: 0.18, kind: 'orb', s: 0.9, yaw: -0.05 },
  { b: 5, t: 1.0, L: 0.2, kind: 'cube', s: 0.85, yaw: -0.12 },
  // The big set is turned aside and wedged down in the V of the two upper branches.
  { b: -1, seat: [0.02, 1.73, 0.06], wedge: [3, 4], roll: -0.1, w: 0, al: 0, kind: 'cabinet', s: 0.9, yaw: -0.62 },
  { b: -1, seat: [-0.46, 1.27, 0.06], w: 1, al: 0.3, kind: 'wide', s: 0.8, yaw: 0.16 },
];

// Each visit deals every place its own kind from the pool, no two alike.
// A kind bigger than the tree's own sets shrinks to their size.
const MAX_W = Math.max(...Object.values(KINDS).map(k => k.spec.w)), MAX_H = Math.max(...Object.values(KINDS).map(k => k.spec.h));
function deal(defs: SetDef[]): SetDef[] {
  const pool = [...TREE_POOL];
  return defs.map(def => {
    const kind = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], K = ALL_KINDS[kind].spec;
    return { ...def, kind, s: def.s * Math.min(1, MAX_W / K.w, MAX_H / K.h) };
  });
}

// One live set: its build, its meshes, its motion and its picture.
export interface TvSet extends SetInfo {
  i: number; def: SetDef; hang: boolean; group: Group; sm: ShaderMaterial; su: ScreenUniforms; ring: Mesh; cord: Mesh | null; knot: Mesh | null;
  // Rest and anchor points, the wobble slot and the cord length.
  rb: number; rest: Vec3; anchor: Vec3; along: number; slot: number; R: number; up: Vec3; hookR: number;
  // Motion: position, next position, velocity, width axis, turn and twist.
  c: Vec3; n: Vec3; v: Vec3; ax: Vec3; yaw: number; tw: number; twv: number;
  // Slack is cord paid out to the hand; grip eases the held pose.
  slack: number; grip: number;
  // A seated set rides its fork on a spring and rocks.
  o: Vec3; ov: Vec3; tilt: [number, number]; tiltV: [number, number]; seatP: Vec3; seatV: Vec3; seatA: Vec3;
  // The picture: channel, tuning, roll, signal loss and power.
  ch: number; next: number; hand: boolean; burst: number; burstLen: number; roll: number; rollV: number; lost: number; jolt: number; flash: number;
  interf: number; stat: number; off: number; power: boolean; sync: number; syncOn: boolean; seed: number; tOff: number; drag: Vec3 | null; look: [number, number];
  // Rabbit ears, last velocity, hold squeeze and hover glow.
  earG: Group[]; ea: [number, number, number, number][]; pv: Vec3; pre: number; hov: number;
  // The case rim light; the hover drives it.
  rim: Rim['uRim'];
}
export const sets: TvSet[] = [];
export let mats: SetMats;
let cordGeo: BufferGeometry;
export function initSetMaterials() {
  mats = setMaterials();
  cordGeo = cordGeometry();
}
export function makeSets() {
  // Each visit opens on a fresh deal of channels.
  const R = rng(20261102);
  deal(SETS).forEach((def, i) => {
    const info = buildSet(def), { body, bezel, rim } = caseMaterials(i);
    const group = new Group();
    for (const k of Object.keys(info.geo) as (keyof SetInfo['geo'])[]) {
      const g = info.geo[k];
      if (g) group.add(new Mesh(g, k === 'body' ? body : k === 'bezel' ? bezel : mats[k]));
    }
    const col = i % TC, row = Math.floor(i / TC);
    const { sm, u: su } = screenMaterial(atlasRT.texture, col, row, R());
    const screen = new Mesh(info.screen, sm);
    group.add(screen);
    const earG = (info.ears || []).map(e => {
      const g = new Group();
      g.position.set(...e.at);
      g.add(new Mesh(e.geo, mats.metal));
      group.add(g);
      return g;
    });
    // The keyboard ring hugs the picked set.
    const ring = new Mesh(ringGeometry(info.w, info.h), mats.ring);
    ring.position.set(0, 0, info.d / 2 + 0.04);
    ring.visible = false;
    ring.renderOrder = 5;
    group.add(ring);
    scene.add(group);
    let cord: Mesh | null = null, knot: Mesh | null = null;
    if (def.b >= 0) {
      cord = new Mesh(cordGeo, mats.cord);
      knot = new Mesh(new BufferGeometry(), mats.cord);
      cord.frustumCulled = false;
      scene.add(cord, knot);
    }
    sets.push({
      i, def, hang: def.b >= 0, group, sm, su, ring, cord, knot, ...info, rb: info.rc * 0.92,
      rest: [0, 0, 0], anchor: [0, 0, 0], along: 0, slot: 0, R: 1, up: [0, 1, 0], hookR: 0,
      c: [0, 0, 0], n: [0, 0, 0], v: [0, 0, 0], ax: [1, 0, 0], yaw: def.yaw, tw: 0, twv: 0, slack: 0, grip: 0,
      o: [0, 0, 0], ov: [0, 0, 0], tilt: [0, 0], tiltV: [0, 0], seatP: [0, 0, 0], seatV: [0, 0, 0], seatA: [0, 0, 0],
      ch: fresh(), next: -1, hand: false, burst: 0, burstLen: 0, roll: 0, rollV: 0, lost: 0, jolt: 0, flash: 0,
      interf: 0, stat: 0, off: 0, power: true, sync: 0, syncOn: false, seed: R(), tOff: R() * 60, drag: null, look: [0, 0],
      earG, ea: earG.map((): [number, number, number, number] => [0, 0, 0, 0]), pv: [0, 0, 0], pre: 0, hov: 0, rim: rim.uRim,
    });
  });
}
// Each set hangs along its cord, turned by its twist.
export function place(s: TvSet) {
  if (s.hang) {
    const a = s.anchor;
    tv3.set(a[0] - s.c[0], a[1] - s.c[1], a[2] - s.c[2]).normalize();
    // A held set hangs from the hand, so it leans less.
    if (s.grip > 0) { tv3.y += s.grip * 1.5; tv3.normalize(); }
    s.up[0] = tv3.x; s.up[1] = tv3.y; s.up[2] = tv3.z;
    tq.setFromUnitVectors(Y, tv3);
    tq2.setFromAxisAngle(Y, s.yaw + s.tw);
    s.group.quaternion.multiplyQuaternions(tq, tq2);
  } else {
    eul.set(s.tilt[1], s.yaw + s.tw, s.tilt[0] + (isHang(s.def) ? 0 : s.def.roll || 0), 'YXZ');
    s.group.quaternion.setFromEuler(eul);
  }
  s.group.position.set(s.c[0], s.c[1], s.c[2]);
  s.earG.forEach((g, k) => g.rotation.set(s.ea[k][1], 0, s.ea[k][0]));
  s.group.updateMatrixWorld();
  const e = s.group.matrixWorld.elements;
  s.ax[0] = e[0]; s.ax[1] = e[1]; s.ax[2] = e[2];
  if (s.cord) {
    const a = s.anchor, px = s.c[0] + e[4] * s.attach, py = s.c[1] + e[5] * s.attach, pz = s.c[2] + e[6] * s.attach;
    tv3.set(a[0] - px, a[1] - py, a[2] - pz);
    const L = Math.max(1e-4, tv3.length());
    s.cord.position.set(px, py, pz);
    s.cord.quaternion.setFromUnitVectors(Y, tv3.multiplyScalar(1 / L));
    s.cord.scale.set(1, L + 0.01, 1);
    s.knot?.position.set(a[0], a[1] + s.hookR, a[2]);
  }
}
export const moving = (s: TvSet) => s.ea.some(e => Math.abs(e[2]) + Math.abs(e[3]) > 0.01) || (s.hang
  ? Math.hypot(s.v[0], s.v[1], s.v[2]) > 0.004 || Math.abs(s.twv) > 0.004 || Math.abs(s.tw) > 0.002 || !!s.drag || s.slack > 0 || s.grip > 0.01
  : Math.hypot(s.ov[0], s.ov[1], s.ov[2]) > 0.004 || s.o[1] > 1e-4 || Math.abs(s.tiltV[0]) + Math.abs(s.tiltV[1]) > 0.004 || Math.abs(s.twv) > 0.004 || !!s.drag);
