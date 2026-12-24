// The van lane: vans, ramps, loaders and the two gates.
// bays.ts gives each pose; this file sets the matrices.
import {
  BufferAttribute, Color, CylinderGeometry, DynamicDrawUsage, ExtrudeGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, Shape, type BufferGeometry, type Material, type Scene,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from '../scene/tex.ts';
import { BOX, copies, type Copy } from '../hall/parts.ts';
import { mats } from '../hall/surfaces.ts';
import { HALL } from './flow.ts';
import { tugShape } from './cages.ts';
import { BAY, ROAD, VAN, bayZ, loaderAt, toneOf, vanAt, vanPose, way } from './bays.ts';
import { numberCopies, onPack, sendCopies } from './pack.ts';
import type { View } from './view.ts';

// The gates in the two end walls.
const GATE = { w: 4.4, h: 4.2, wall: HALL.near + 4 };
export const isGateBay = (side: number, x: number) => side === 0 && Math.abs(x - 70) < 0.1;

const c = new Color();
// Every part takes one colour on its vertices, so a van is one mesh.
function tint(g: BufferGeometry, hex: number) {
  const flat = g.index ? g.toNonIndexed() : g, count = flat.getAttribute('position').count, a = new Float32Array(count * 3);
  c.setHex(hex);
  for (let i = 0; i < count; i++) c.toArray(a, i * 3);
  flat.setAttribute('color', new BufferAttribute(a, 3));
  return flat;
}
const box = (w: number, h: number, d: number, x: number, y: number, z: number, hex: number) => tint(BOX.clone().scale(w, h, d).translate(x, y, z), hex);
// A side outline, in metres along and up, made w wide.
function outline(points: [number, number][], w: number, hex: number) {
  const s = new Shape();
  points.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y));
  return tint(new ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(-Math.PI / 2), hex);
}
const PAINT = 0xffffff, TRIM = 0x1b1d20, GLASS = 0x10161c, LINER = 0x8d9193, EDGE = 0x8b9096;
const TAIL = -VAN.tail, FRONT = VAN.long - VAN.tail, HEAD = VAN.box - VAN.tail, HALF = VAN.wide / 2;
// The box body's height, and the height of its doors.
const TOP = 2.7, DOOR = { w: HALF - 0.03, low: VAN.floor + 0.02, high: 2.58 };
const TYRE = 0.31;

// The box's side, with an arch cut for the rear wheel.
const SIDE: [number, number][] = [
  [TAIL, 0.38], [-0.42, 0.38], [-0.38, 0.52], [-0.24, 0.68], [0.24, 0.68], [0.38, 0.52], [0.42, 0.38], [HEAD, 0.38], [HEAD, TOP], [TAIL, TOP],
];

// The body, from the middle of the rear axle, with the nose at plus z.
function bodyShape() {
  const mid = (TAIL + HEAD) / 2, tall = TOP - VAN.floor, up = (TOP + VAN.floor) / 2;
  const parts = [
    box(VAN.wide, 0.07, VAN.box, 0, VAN.floor - 0.035, mid, 0x4a4038),
    box(VAN.wide, 0.05, VAN.box, 0, TOP, mid, PAINT),
    box(VAN.wide - 0.1, 0.02, VAN.box - 0.1, 0, TOP - 0.04, mid, LINER),
    box(VAN.wide, tall, 0.05, 0, up, HEAD, PAINT), box(VAN.wide - 0.1, tall - 0.1, 0.02, 0, up, HEAD - 0.04, LINER),
    // The rear frame, over the doors.
    box(VAN.wide, 0.1, 0.05, 0, TOP - 0.05, TAIL + 0.02, PAINT), box(VAN.wide, 0.07, 0.08, 0, VAN.floor - 0.03, TAIL, TRIM),
    // The cab, its bonnet and its glass.
    outline([[HEAD, 0.32], [FRONT - 0.12, 0.32], [FRONT, 0.5], [FRONT, 0.98], [FRONT - 0.1, 1.14], [FRONT - 0.78, 1.34], [HEAD + 0.6, 2.18], [HEAD + 0.38, 2.28], [HEAD, 2.28]], 2.06, PAINT),
    outline([[FRONT - 0.79, 1.36], [FRONT - 0.74, 1.36], [HEAD + 0.64, 2.16], [HEAD + 0.59, 2.16]], 1.86, GLASS),
    outline([[HEAD + 0.18, 1.34], [HEAD + 0.98, 1.34], [HEAD + 0.55, 2.02], [HEAD + 0.18, 2.02]], 2.08, GLASS),
    // The seams of the cab doors.
    box(2.075, 1.5, 0.015, 0, 1.2, HEAD + 0.14, TRIM), box(2.075, 0.72, 0.015, 0, 0.94, HEAD + 0.99, TRIM), box(2.09, 0.035, 0.13, 0, 1.2, HEAD + 0.28, TRIM),
    // The wind shield on the cab roof.
    outline([[HEAD, 2.26], [HEAD + 0.72, 2.26], [HEAD + 0.42, 2.48], [HEAD, TOP]], 1.9, PAINT),
    box(2.08, 0.24, 0.12, 0, 0.42, FRONT, TRIM), box(1.1, 0.2, 0.04, 0, 0.8, FRONT + 0.01, TRIM),
  ];
  for (const e of [-1, 1]) {
    parts.push(
      outline(SIDE, 0.03, PAINT).translate(e * (HALF - 0.015), 0, 0), box(0.02, tall - 0.1, VAN.box - 0.1, e * (HALF - 0.045), up, mid, LINER),
      // Metal strips close the edges and the panel joints of the box.
      box(0.05, 0.06, VAN.box, e * (HALF - 0.01), TOP, mid, EDGE), box(0.045, tall, 0.05, e * (HALF - 0.005), up, TAIL + 0.03, EDGE), box(0.045, tall, 0.05, e * (HALF - 0.005), up, HEAD - 0.02, EDGE),
      box(0.02, 0.05, VAN.box, e * HALF, VAN.floor + 0.1, mid, EDGE),
      ...[0.87, 1.74, 2.61].map(z => box(0.012, tall - 0.1, 0.02, e * HALF, up + 0.03, TAIL + z, 0xb9bdc0)),
      box(0.14, 0.26, 0.08, e * 1.12, 1.52, HEAD + 0.98, TRIM), box(0.12, 0.05, 0.05, e * 1.05, 1.42, HEAD + 0.95, TRIM),
    );
    // A low cover hides the wheel from the load space.
    parts.push(box(0.24, 0.1, 0.8, e * (HALF - 0.16), VAN.floor + 0.05, 0, LINER));
    // A dark arch behind each wheel.
    for (const [z, x] of [[0, HALF - 0.09], [VAN.base, 1.01]]) parts.push(tint(new CylinderGeometry(0.4, 0.4, 0.07, 18, 1, false, 0, Math.PI * 2).rotateZ(Math.PI / 2).translate(e * x, TYRE + 0.02, z), 0x0e0f11));
  }
  return mergeGeometries(parts);
}
// One door leaf, from its hinge along plus x.
function doorShape() {
  const tall = DOOR.high - DOOR.low, y = (DOOR.high + DOOR.low) / 2;
  return mergeGeometries([
    box(DOOR.w, tall, 0.035, DOOR.w / 2, y, 0, PAINT),
    box(0.035, tall - 0.1, 0.03, DOOR.w - 0.12, y, -0.03, 0x8a8f94), box(0.1, 0.16, 0.05, DOOR.w - 0.12, y - 0.3, -0.04, TRIM),
  ]);
}
function wheelShape() {
  const round = (r: number, w: number, hex: number) => tint(new CylinderGeometry(r, r, w, 20).rotateZ(Math.PI / 2), hex);
  const parts = [round(TYRE, 0.2, 0x17181a), round(0.18, 0.215, 0x9a9fa5), round(0.06, 0.235, 0x4b4f54)];
  // The nuts show that the wheel turns.
  for (let i = 0; i < 5; i++) parts.push(tint(BOX.clone().scale(0.228, 0.045, 0.045).translate(0, 0.12, 0).rotateX(i * Math.PI * 0.4), 0x2a2d31));
  return mergeGeometries(parts);
}
// The loading ramp of a bay: a steel wedge with yellow edges.
function rampShape() {
  const edge = (e: number) => outline([[BAY.foot, 0], [BAY.foot + 0.1, 0.05], [BAY.top, VAN.floor + 0.06], [BAY.top + 0.06, VAN.floor + 0.06], [BAY.top + 0.06, 0]], 0.06, 0xd8ae22).translate(e * (HALF + 0.03), 0, 0);
  return mergeGeometries([
    outline([[BAY.foot, 0], [BAY.top, VAN.floor], [BAY.top + 0.06, VAN.floor], [BAY.top + 0.06, 0]], VAN.wide, 0x6d747d), edge(-1), edge(1),
  ]);
}

const COUNT = BAY.count * 2;
const TONES = [0xd3d0c6, 0xaeb3b6, 0x57646f];
const enamel = new MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.12 });
const matte = new MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.2 });
const lampMat = new MeshBasicMaterial();
// The soft dark patch under a van.
const patch = paint(64, 128, g => {
  g.clearRect(0, 0, 64, 128);
  g.filter = 'blur(7px)'; g.fillStyle = '#000'; g.fillRect(13, 14, 38, 100);
});
const under = new MeshBasicMaterial({ map: patch, color: 0x000000, transparent: true, opacity: 0.62, depthWrite: false });

function moving(scene: Scene, geo: BufferGeometry, mat: Material, count: number) {
  const mesh = new InstancedMesh(geo, mat, count);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}
type Part = 'body' | 'doors' | 'wheels' | 'lamps' | 'under' | 'loaders';
let fleet: Record<Part, InstancedMesh>;
// The parts with stains keep their numbers when other vans leave the picture.
const own: Partial<Record<Part, InstancedBufferAttribute>> = {};

const LAMP = { head: new Color(0xfff2d6), idle: new Color(0x44484c), tail: new Color(0x6e120e), brake: new Color(0xf0281c), dark: new Color(0x2e0a08) };
const pose = vanPose(), spotOf = way(), van = new Matrix4(), part = new Matrix4(), turn = new Matrix4();
// The doors fold back along the sides.
const FOLD = 4.5;

// Lists the vans and the loaders in view, and sets their matrices.
function packVans(view: View, run: number) {
  const { body, doors, wheels, lamps, under: dark, loaders } = fleet;
  let n = 0, tugs = 0;
  for (let b = 0; b < BAY.count; b++) {
    for (const v of [0, 1]) {
      const i = b * 2 + v;
      vanAt(b, v, run, pose);
      // The ball holds the body, the open doors and the soft shadow.
      if (!pose.shown || !view.sees(pose.x + 1.6 * Math.sin(pose.yaw), 1.4, pose.z + 1.6 * Math.cos(pose.yaw), 4.5)) continue;
      van.makeRotationY(pose.yaw).setPosition(pose.x, 0, pose.z);
      body.setMatrixAt(n, van); dark.setMatrixAt(n, van);
      body.setColorAt(n, c.setHex(TONES[toneOf(b, v)]));
      own.body!.setX(n, i);
      for (let k = 0; k < 2; k++) {
        const left = k === 0, open = pose.door * FOLD;
        part.makeRotationY(left ? open : Math.PI - open).setPosition((left ? -1 : 1) * (HALF - 0.01), 0, TAIL - 0.03);
        doors.setMatrixAt(n * 2 + k, part.premultiply(van));
        doors.setColorAt(n * 2 + k, c);
        own.doors!.setX(n * 2 + k, i * 2 + k);
      }
      for (let k = 0; k < 4; k++) {
        const side = k & 1 ? 1 : -1, front = k > 1;
        part.makeRotationX(pose.roll / TYRE % (Math.PI * 2));
        if (front) part.premultiply(turn.makeRotationY(pose.steer));
        part.setPosition(side * (front ? 0.96 : HALF - 0.09), TYRE, front ? VAN.base : 0);
        wheels.setMatrixAt(n * 4 + k, part.premultiply(van));
        own.wheels!.setX(n * 4 + k, i * 4 + k);
        part.makeScale(front ? 0.36 : 0.24, front ? 0.17 : 0.1, 0.05).setPosition(side * (front ? 0.8 : 0.95), front ? 0.82 : 0.45, front ? FRONT + 0.01 : TAIL - 0.03);
        lamps.setMatrixAt(n * 4 + k, part.premultiply(van));
        const on = pose.speed !== 0;
        lamps.setColorAt(n * 4 + k, front ? (on ? LAMP.head : LAMP.idle) : pose.brake ? LAMP.brake : on ? LAMP.tail : LAMP.dark);
      }
      n++;
    }
    loaderAt(b, run, spotOf);
    if (!view.sees(spotOf.x, spotOf.y + 0.1, spotOf.z, 0.8)) continue;
    own.loaders!.setX(tugs, b);
    loaders.setMatrixAt(tugs++, part.makeRotationY(spotOf.yaw).setPosition(spotOf.x, spotOf.y, spotOf.z));
  }
  for (const [name, count] of [['body', n], ['under', n], ['doors', n * 2], ['wheels', n * 4], ['lamps', n * 4], ['loaders', tugs]] as [Part, number][]) {
    const mesh = fleet[name];
    mesh.count = count;
    mesh.visible = count > 0;
    if (count) for (const a of [mesh.instanceMatrix, mesh.instanceColor, own[name]]) if (a) sendCopies(a, count);
  }
}

function buildGates(scene: Scene) {
  const wall: Copy[] = [], tracks: Copy[] = [], leaves: Copy[] = [], posts: Copy[] = [], slabs: Copy[] = [], black: Copy[] = [];
  const gate = (z: number, x0: number, x1: number, high: number) => {
    const a = ROAD.drive - GATE.w / 2, b = ROAD.drive + GATE.w / 2, face = z > 0 ? -0.36 : 0.36;
    wall.push({ x: (x0 + a) / 2, y: high / 2, z, sx: a - x0, sy: high, sz: 0.6 }, { x: (b + x1) / 2, y: high / 2, z, sx: x1 - b, sy: high, sz: 0.6 });
    wall.push({ x: ROAD.drive, y: (high + GATE.h) / 2, z, sx: GATE.w, sy: high - GATE.h, sz: 0.6 });
    // The door is up: its leaf hangs over the opening, in two tracks.
    for (const x of [a - 0.12, b + 0.12]) {
      tracks.push({ x, y: GATE.h, z: z + face, sx: 0.12, sy: 2 * GATE.h, sz: 0.12 });
      posts.push({ x, y: 0.6, z: z + face * 2.6, sx: 0.22, sy: 1.2, sz: 0.22 });
    }
    leaves.push({ x: ROAD.drive, y: GATE.h * 1.5 - 0.3, z: z + face, sx: GATE.w + 0.1, sy: GATE.h - 0.2, sz: 0.08 });
  };
  gate(GATE.wall, 64.05, 75.95, 14);
  // The road goes on outside, behind the near views.
  slabs.push({ x: ROAD.drive, y: -0.06, z: HALL.near + 11, sx: 12, sy: 0.12, sz: 22 });
  // At the far end the vans come up out of a dark tunnel.
  gate(ROAD.gate, 57, HALL.x, 9);
  const deep = ROAD.gate - ROAD.in + 4, z = ROAD.gate - deep / 2;
  for (const e of [-1, 1]) black.push({ x: ROAD.drive + e * (GATE.w / 2 + 0.05), y: GATE.h / 2, z, sx: 0.1, sy: GATE.h, sz: deep });
  black.push({ x: ROAD.drive, y: GATE.h + 0.05, z, sx: GATE.w, sy: 0.1, sz: deep }, { x: ROAD.drive, y: GATE.h / 2, z: ROAD.gate - deep, sx: GATE.w, sy: GATE.h, sz: 0.1 });
  copies(scene, BOX, new MeshStandardMaterial({ color: 0x8f908d, roughness: 0.88 }), [...wall, ...slabs]);
  copies(scene, BOX, mats.steel, tracks);
  copies(scene, BOX, mats.sheet, leaves);
  copies(scene, BOX, mats.paintLine, posts);
  copies(scene, BOX, new MeshStandardMaterial({ color: 0x15171a, roughness: 1 }), black);
}

export function buildVans(scene: Scene) {
  enamel.userData.own = matte.userData.own = true;
  fleet = {
    under: moving(scene, new PlaneGeometry(3.5, 6.9).rotateX(-Math.PI / 2).translate(0, 0.03, VAN.long / 2 - VAN.tail), under, COUNT),
    body: moving(scene, bodyShape(), enamel, COUNT),
    doors: moving(scene, doorShape(), enamel, COUNT * 2),
    wheels: moving(scene, wheelShape(), matte, COUNT * 4),
    lamps: moving(scene, BOX, lampMat, COUNT * 4),
    loaders: moving(scene, tugShape(), matte, BAY.count),
  };
  for (const name of ['body', 'doors', 'wheels', 'loaders'] as const) own[name] = numberCopies(fleet[name].geometry, fleet[name].count).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
  // The colour lists must stand before the shaders compile.
  for (const name of ['body', 'doors', 'lamps'] as const) for (let i = 0; i < fleet[name].count; i++) fleet[name].setColorAt(i, LAMP.idle);
  onPack(packVans, true);
  const ramp = rampShape();
  numberCopies(ramp, BAY.count);
  copies(scene, ramp, matte, Array.from({ length: BAY.count }, (_, b) => ({ x: BAY.turn, y: 0, z: bayZ(b), ry: BAY.lean })));
  buildGates(scene);
}
