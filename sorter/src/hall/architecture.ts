// The building: steel frame, walls, ducts, pipes, deck rails and control room.
import { CylinderGeometry, Mesh, MeshBasicMaterial, PlaneGeometry, TorusGeometry, type BufferGeometry, type Scene } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BOX, copies, type Copy } from './parts.ts';
import { mats } from './surfaces.ts';
import { HALL } from './structure.ts';
import { BRIDGE, LANES, LEVELS } from './flow.ts';

// An I section, one metre wide and one metre tall, to scale.
export function ibeam(): BufferGeometry {
  const plate = (w: number, d: number, z: number) => BOX.clone().scale(w, 1, d).translate(0, 0, z);
  return mergeGeometries([plate(1, 0.14, -0.43), plate(1, 0.14, 0.43), plate(0.14, 0.72, 0)]);
}
export const glow = { room: new MeshBasicMaterial({ color: 0xffdca8 }) };

// The frame, the walls and the ducts: the hub uses these too.
// open says which low wall panels to leave out, for doors.
// Side 0 is the near end wall, and its panels go by x.
export function buildShell(scene: Scene, open: (side: number, z: number) => boolean = () => false) {
  const Y = HALL.roof, long = HALL.near - HALL.far, mid = HALL.far + long / 2;
  const both = { cast: true };
  const columns: Copy[] = [], collars: Copy[] = [], bases: Copy[] = [], chords: Copy[] = [], webs: Copy[] = [];
  const panels: Copy[] = [], cladding: Copy[] = [], mullions: Copy[] = [], pilasters: Copy[] = [];

  // Portal frames every 24 m: two inner columns and a deep truss.
  const bay = 24, deep = 3.2, step = 5;
  let n = 0;
  for (let z = HALL.far; z <= HALL.near; z += bay, n++) {
    for (const x of [-55, 55]) {
      columns.push({ x, y: Y / 2, z, sx: 1, sy: Y, sz: 1 });
      collars.push({ x, y: 1.1, z, sx: 1.16, sy: 1.4, sz: 1.16 });
      bases.push({ x, y: 0.1, z, sx: 1.8, sy: 0.2, sz: 1.8 });
    }
    for (const y of [Y - 0.15, Y - deep]) chords.push({ x: 0, y, z, sx: HALL.x * 2, sy: 0.3, sz: 0.3 });
    const lean = Math.atan2(step / 2, deep), reach = Math.hypot(step / 2, deep);
    for (let x = -HALL.x; x < HALL.x; x += step) {
      webs.push({ x: x + step / 4, y: Y - deep / 2, z, sx: 0.13, sy: reach, sz: 0.13, rz: -lean });
      webs.push({ x: x + (step * 3) / 4, y: Y - deep / 2, z, sx: 0.13, sy: reach, sz: 0.13, rz: lean });
      webs.push({ x, y: Y - deep / 2, z, sx: 0.15, sy: deep, sz: 0.15 });
    }
  }
  // The near end wall closes the hall behind the first views.
  for (let x = -HALL.x + 6; x < HALL.x; x += 12) {
    if (!open(0, x)) panels.push({ x, y: 7, z: HALL.near + 4, sx: 11.9, sy: 14, sz: 0.6 });
    cladding.push({ x, y: (14 + Y) / 2, z: HALL.near + 4, sx: 11.9, sy: Y - 14, sz: 0.5 });
  }
  for (let x = -HALL.x; x <= HALL.x; x += 12) pilasters.push({ x, y: Y / 2, z: HALL.near + 3.4, sx: 1, sy: Y, sz: 1 });
  // Long purlins tie the frames together.
  for (let x = -75; x <= 75; x += 15) chords.push({ x, y: Y - 0.1, z: mid, sx: 0.18, sy: 0.24, sz: long });

  // Side walls: concrete panels, a band of glass, ribbed sheet above.
  for (const side of [-1, 1]) {
    for (let z = HALL.far + 6; z < HALL.near; z += 12) {
      if (!open(side, z)) panels.push({ x: side * (HALL.x + 0.5), y: 7, z, sx: 0.6, sy: 14, sz: 11.9 });
      cladding.push({ x: side * (HALL.x + 0.5), y: Y - 3, z, sx: 0.5, sy: 6, sz: 11.9 });
    }
    for (let z = HALL.far; z <= HALL.near; z += 12) pilasters.push({ x: side * HALL.x, y: Y / 2, z, sx: 1, sy: Y, sz: 1 });
    for (let z = HALL.far; z <= HALL.near; z += 3) mullions.push({ x: side * (HALL.x + 0.35), y: 24, z, sx: 0.2, sy: 20, sz: 0.16 });
    for (const y of [14, 20.5, 27, 34]) mullions.push({ x: side * (HALL.x + 0.35), y, z: mid, sx: 0.3, sy: 0.3, sz: long });
  }

  copies(scene, ibeam(), mats.column, columns, both);
  copies(scene, BOX, mats.hazard, collars, both);
  copies(scene, BOX, mats.concrete, bases, both);
  copies(scene, BOX, mats.frame, chords, both);
  copies(scene, BOX, mats.frame, webs);
  copies(scene, BOX, mats.concrete, panels);
  copies(scene, BOX, mats.sheet, cladding);
  copies(scene, ibeam(), mats.column, pilasters);
  copies(scene, BOX, mats.dark, mullions);

  // Galvanised air ducts with flange rings and drop vents.
  const tube = new CylinderGeometry(1, 1, 1, 20, 1, true).rotateX(Math.PI / 2);
  const ducts: Copy[] = [], flanges: Copy[] = [], drops: Copy[] = [], pipes: Copy[] = [];
  for (const x of [-20, 20]) {
    ducts.push({ x, y: 33, z: mid, sx: 1.25, sy: 1.25, sz: long });
    for (let z = HALL.far + 5; z < HALL.near; z += 6) flanges.push({ x, y: 33, z });
    for (let z = HALL.far + 14; z < HALL.near; z += 24) drops.push({ x, y: 31.2, z, sx: 1.1, sy: 1.2, sz: 1.1 });
  }
  for (const x of [-40, -6, 6, 40]) pipes.push({ x, y: 35.6, z: mid, sx: 0.16, sy: 0.16, sz: long });
  copies(scene, tube, mats.duct, ducts, both);
  copies(scene, new TorusGeometry(1.27, 0.07, 6, 24), mats.steel, flanges);
  copies(scene, BOX, mats.duct, drops);
  copies(scene, tube, mats.sprinkler, pipes);
}

export function buildArchitecture(scene: Scene) {
  const Y = HALL.roof, long = HALL.near - HALL.far, mid = HALL.far + long / 2;
  const both = { cast: true };
  buildShell(scene);

  // Deck guard rails on the inner block, each side of the walkway edge.
  const rails: Copy[] = [], stanchions: Copy[] = [], posts: Copy[] = [];
  for (const l of LANES) {
    if (l.y === 0) continue;
    const e = l.x - Math.sign(l.x) * 3.25;
    for (let z = HALL.far + 40; z < 44; z += 14) posts.push({ x: e, y: l.y - LEVELS[1] / 2, z, sx: 0.36, sy: LEVELS[1] - 0.2, sz: 0.36 });
    if (Math.abs(l.x) > 55) continue;
    for (const h of [0.55, 1.05]) rails.push({ x: e, y: l.y + h, z: mid + 12, sx: 0.06, sy: 0.06, sz: long - 60 });
    for (let z = -200; z < 44; z += 2.8) stanchions.push({ x: e, y: l.y + 0.53, z, sx: 0.06, sy: 1.06, sz: 0.06 });
  }

  copies(scene, BOX, mats.paintLine, rails);
  copies(scene, BOX, mats.paintLine, stanchions);
  copies(scene, ibeam(), mats.steel, posts, both);

  // The control room, glazed and lit, slung under the middle bridge.
  const z = BRIDGE.z[0], y = BRIDGE.y + 2.2;
  const shell: Copy[] = [
    { x: 0, y: y - 1.9, z, sx: 15, sy: 0.4, sz: 4.2 }, { x: 0, y: y + 1.9, z, sx: 15.6, sy: 0.4, sz: 4.8 },
    { x: -7.4, y, z, sx: 0.3, sy: 3.6, sz: 4.2 }, { x: 7.4, y, z, sx: 0.3, sy: 3.6, sz: 4.2 },
  ];
  for (let x = -6; x <= 6; x += 2) shell.push({ x, y, z: z + 2.05, sx: 0.12, sy: 3.4, sz: 0.12 });
  for (const x of [-6.6, 6.6]) shell.push({ x, y: (y + 2.1 + Y) / 2, z, sx: 0.3, sy: Y - y - 2.1, sz: 0.3 });
  copies(scene, BOX, mats.frame, shell, both);
  const window = new Mesh(new PlaneGeometry(14.6, 3.4), glow.room);
  window.position.set(0, y, z + 1.9);
  scene.add(window);
}
