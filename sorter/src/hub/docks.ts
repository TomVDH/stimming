// The inbound docks: wall openings, trailers, doors, booms, collectors and inclines.
import { InstancedBufferAttribute, InstancedMesh, MeshBasicMaterial, MeshStandardMaterial, type Scene } from 'three';
import { rnd } from '../scene/tex.ts';
import { BOX, copies, setCopy, type Copy } from '../hall/parts.ts';
import { mats } from '../hall/surfaces.ts';
import { COLLECT, DOCK_X, DOORS, FEED, HALL, INCLINE, LOOP, doorZ, lineOf } from './flow.ts';
import { CARTONS, KINDS, loadOf } from './goods.ts';
import { bagShape, boxSkin, boxTag, cartonShape } from './labels.ts';

// The opening in the wall, and the trailer behind it.
const GAP = { w: 3, h: 3.2 };
const VAN = { w: 2.5, h: 2.7, long: 11 };
const WALL = -HALL.x - 0.5;
const BAY = 11.9;

// True for a left wall bay that holds a dock door.
export function isDoorBay(side: number, z: number) {
  if (side >= 0) return false;
  const k = Math.round((z - doorZ(0)) / 12);
  return k >= 0 && k < DOORS && Math.abs(doorZ(k) - z) < 0.1;
}

const rubber = new MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.82 });
const seal = new MeshStandardMaterial({ color: 0x121316, roughness: 0.95 });
const planks = new MeshStandardMaterial({ color: 0x4a3c2c, roughness: 0.9 });
// A trailer has no lamp, so its skin gives a little light of its own.
const liner = new MeshStandardMaterial({ color: 0x7d8387, roughness: 0.75, emissive: 0x0e1012 });
const skin = new MeshBasicMaterial({ color: 0x5d666c });
// The door bays take plain concrete: the panel map would stretch.
const plain = new MeshStandardMaterial({ color: 0x8f908d, roughness: 0.88 });
const cream = new MeshStandardMaterial({ color: 0xd9d6cc, roughness: 0.5, metalness: 0.2 });
const signal = new MeshBasicMaterial({ color: 0x3fae6a });

export function buildDocks(scene: Scene) {
  const both = { cast: true };
  const wall: Copy[] = [], seals: Copy[] = [], tracks: Copy[] = [], leaves: Copy[] = [], lamps: Copy[] = [];
  const plates: Copy[] = [], edges: Copy[] = [], bollards: Copy[] = [];
  const beds: Copy[] = [], sides: Copy[] = [], roofs: Copy[] = [];
  const load: (Copy & { box: ReturnType<typeof loadOf>, bag: boolean })[] = [];
  const belts: Copy[] = [], bodies: Copy[] = [], guards: Copy[] = [], legs: Copy[] = [], feet: Copy[] = [], drives: Copy[] = [], grips: Copy[] = [];

  for (let k = 0; k < DOORS; k++) {
    const z = doorZ(k), f = COLLECT[lineOf(k)];
    // The wall round the opening: two cheeks and a lintel.
    const cheek = (BAY - GAP.w) / 2;
    for (const e of [-1, 1]) wall.push({ x: WALL, y: 7, z: z + e * (GAP.w + cheek) / 2, sx: 0.6, sy: 14, sz: cheek });
    wall.push({ x: WALL, y: (14 + GAP.h) / 2, z, sx: 0.6, sy: 14 - GAP.h, sz: GAP.w });
    // Seal pads close the gap round the trailer.
    const pad = (GAP.w - VAN.w) / 2 + 0.1;
    for (const e of [-1, 1]) seals.push({ x: WALL - 0.2, y: GAP.h / 2, z: z + e * (GAP.w - pad) / 2, sx: 0.5, sy: GAP.h, sz: pad });
    seals.push({ x: WALL - 0.2, y: (GAP.h + VAN.h) / 2 + 0.05, z, sx: 0.5, sy: GAP.h - VAN.h + 0.1, sz: GAP.w });
    // The door is up: its leaf hangs over the opening, in two tracks.
    for (const e of [-1, 1]) tracks.push({ x: -HALL.x + 0.12, y: 3.4, z: z + e * (GAP.w / 2 + 0.12), sx: 0.1, sy: 6.8, sz: 0.1 });
    leaves.push({ x: -HALL.x + 0.1, y: GAP.h + 1.7, z, sx: 0.08, sy: 3.3, sz: GAP.w + 0.1 });
    lamps.push({ x: -HALL.x + 0.14, y: 3.7, z: z + GAP.w / 2 + 0.5, sx: 0.08, sy: 0.22, sz: 0.22 });
    // The dock plate, its warning edge and two bollards.
    plates.push({ x: -HALL.x + 1.1, y: 0.02, z, sx: 2.2, sy: 0.04, sz: 2.3 });
    edges.push({ x: -HALL.x + 2.3, y: 0.022, z, sx: 0.2, sy: 0.04, sz: 2.3 });
    for (const e of [-1, 1]) bollards.push({ x: -HALL.x + 0.7, y: 0.55, z: z + e * (GAP.w / 2 + 0.55), sx: 0.2, sy: 1.1, sz: 0.2 });

    // The trailer: a floor, two sides, a pale roof and an end.
    const x0 = WALL - 0.3, mid = x0 - VAN.long / 2;
    beds.push({ x: mid, y: -0.05, z, sx: VAN.long, sy: 0.1, sz: VAN.w });
    for (const e of [-1, 1]) sides.push({ x: mid, y: VAN.h / 2, z: z + e * VAN.w / 2, sx: VAN.long, sy: VAN.h, sz: 0.06 });
    sides.push({ x: x0 - VAN.long, y: VAN.h / 2, z, sx: 0.06, sy: VAN.h, sz: VAN.w });
    roofs.push({ x: mid, y: VAN.h, z, sx: VAN.long, sy: 0.05, sz: VAN.w });
    // The load still to come: a ragged wall of boxes past the boom.
    for (let row = 0; row < 3; row++) for (let n = 0; n < 4; n++) {
      const high = 0.5 + rnd() * (1.7 - row * 0.3);
      for (let y = 0; y < high;) {
        const box = loadOf(k, load.length), size = KINDS[box.kind], bag = box.kind >= CARTONS;
        load.push({ x: DOCK_X - 0.9 - row * 0.62, y: y + size.h / 2, z: z + (n - 1.5) * 0.6 + (rnd() - 0.5) * 0.08, ry: Math.PI / 2 + (rnd() - 0.5) * 0.2, box, bag });
        y += size.h;
      }
    }

    // The boom: three sections that slide out, one belt on top.
    const y = f.y, end = f.x - 0.46;
    belts.push({ x: (DOCK_X + end) / 2, y: y - 0.04, z, sx: end - DOCK_X, sy: 0.06, sz: 0.7 });
    const parts = [[DOCK_X, -81.4, 0.74, 0.22], [-81.4, -78.6, 0.9, 0.34], [-78.6, -74.4, 1.06, 0.5], [-74.4, end, 0.9, 0.2]];
    for (const [a, b, w, deep] of parts) bodies.push({ x: (a + b) / 2, y: y - 0.07 - deep / 2, z, sx: b - a, sy: deep, sz: w });
    for (const e of [-1, 1]) guards.push({ x: (-78.6 + end) / 2, y: y + 0.06, z: z + e * 0.42, sx: end + 78.6, sy: 0.14, sz: 0.03 });
    // A pedestal carries the fixed section.
    legs.push({ x: -76.5, y: (y - 0.57) / 2, z, sx: 1.5, sy: y - 0.57, sz: 0.7 });
    feet.push({ x: -76.5, y: 0.03, z, sx: 1.9, sy: 0.06, sz: 1.1 });
    drives.push({ x: -75, y: y - 0.36, z: z + 0.62, sx: 0.7, sy: 0.4, sz: 0.22 });
    // The grip bar at the tip, where a hand steers the boom.
    grips.push({ x: DOCK_X + 0.05, y: y + 0.12, z, sx: 0.05, sy: 0.05, sz: 0.8 });
  }

  FEED.forEach((f, l) => {
    // The collector: a belt in a steel bed, with guards and legs.
    const z0 = doorZ(l) - 2.5, z1 = f.turn - INCLINE, long = z1 - z0, mid = (z0 + z1) / 2;
    belts.push({ x: f.x, y: f.y - 0.04, z: mid, sx: 0.84, sy: 0.06, sz: long });
    bodies.push({ x: f.x, y: f.y - 0.2, z: mid, sx: 1, sy: 0.26, sz: long });
    for (const e of [-1, 1]) guards.push({ x: f.x + e * 0.49, y: f.y + 0.07, z: mid, sx: 0.03, sy: 0.16, sz: long });
    for (let z = z0 + 1; z < z1; z += 4) {
      for (const e of [-1, 1]) legs.push({ x: f.x + e * 0.42, y: (f.y - 0.33) / 2, z, sx: 0.08, sy: f.y - 0.33, sz: 0.08 });
      feet.push({ x: f.x, y: f.y * 0.4, z, sx: 0.9, sy: 0.05, sz: 0.05 });
    }
    drives.push({ x: f.x, y: f.y - 0.5, z: z0 + 0.6, sx: 0.8, sy: 0.4, sz: 0.9 });
    // The incline lifts the boxes to sorter height.
    const rise = LOOP.y - f.y, slope = Math.hypot(INCLINE, rise), rx = -Math.atan2(rise, INCLINE);
    const at = { x: f.x, z: f.turn - INCLINE / 2, rx };
    belts.push({ ...at, y: (LOOP.y + f.y) / 2 - 0.04, sx: 0.84, sy: 0.06, sz: slope });
    bodies.push({ ...at, y: (LOOP.y + f.y) / 2 - 0.2, sx: 1, sy: 0.26, sz: slope });
    for (const e of [-1, 1]) guards.push({ ...at, x: f.x + e * 0.49, y: (LOOP.y + f.y) / 2 + 0.07, sx: 0.03, sy: 0.16, sz: slope });
    for (let d = 1; d < INCLINE; d += 3) {
      const top = f.y + rise * d / INCLINE - 0.35;
      for (const e of [-1, 1]) legs.push({ x: f.x + e * 0.42, y: top / 2, z: z1 + d, sx: 0.08, sy: top, sz: 0.08 });
    }
    drives.push({ x: f.x + 0.66, y: LOOP.y - 0.45, z: f.turn - 0.8, sx: 0.3, sy: 0.5, sz: 0.9 });
  });

  copies(scene, BOX, plain, wall);
  copies(scene, BOX, seal, seals);
  copies(scene, BOX, mats.steel, tracks);
  copies(scene, BOX, mats.sheet, leaves);
  copies(scene, BOX, signal, lamps);
  copies(scene, BOX, mats.spur, plates);
  copies(scene, BOX, mats.hazard, edges);
  copies(scene, BOX, mats.paintLine, bollards, both);
  copies(scene, BOX, planks, beds);
  copies(scene, BOX, liner, sides);
  copies(scene, BOX, skin, roofs);
  for (const bag of [false, true]) {
    const list = load.filter(k => k.bag === bag), geo = bag ? bagShape() : cartonShape();
    geo.setAttribute('aBox', new InstancedBufferAttribute(new Float32Array(list.flatMap(k => boxTag(k.box, k.box.kind, k.box.seed))), 2));
    const mesh = new InstancedMesh(geo, boxSkin(new MeshStandardMaterial({ map: bag ? null : mats.card.map }), bag), list.length);
    list.forEach((k, i) => setCopy(mesh, i, k));
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  copies(scene, BOX, rubber, belts);
  copies(scene, BOX, cream, bodies, both);
  copies(scene, BOX, mats.steel, guards);
  copies(scene, BOX, mats.dark, legs, both);
  copies(scene, BOX, mats.dark, feet);
  copies(scene, BOX, mats.frame, drives, both);
  copies(scene, BOX, mats.paintLine, grips);
}
