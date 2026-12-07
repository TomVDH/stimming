// The grill in grey blocks: spit, plates, back panel, tray and counter.
import { BoxGeometry, CylinderGeometry, Mesh, MeshStandardMaterial } from 'three';
import { BOARD, COUNTER_Y, MEAT_H, MEAT_Y0, scene, spinning, TRAY } from './world.ts';
import { room } from '../env.ts';

// Steel reflects a soft room; without it, metal reads black.
const steel = new MeshStandardMaterial({ color: 0x8c8f93, roughness: 0.45, metalness: 0.6, envMap: room, envMapIntensity: 0.6 });
const dark = new MeshStandardMaterial({ color: 0x3a3b3e, roughness: 0.7, metalness: 0.3 });
const counter = new MeshStandardMaterial({ color: 0x4a4744, roughness: 0.6, metalness: 0.2 });
const wood = new MeshStandardMaterial({ color: 0x9a7048, roughness: 0.7 });
const TOP = MEAT_Y0 + MEAT_H;

const box = (w: number, h: number, d: number, m: MeshStandardMaterial, x: number, y: number, z: number) => {
  const o = new Mesh(new BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  scene.add(o);
  return o;
};

// The spit, the plate under the meat and the cap turn.
const spit = new Mesh(new CylinderGeometry(0.016, 0.016, TOP + 0.3 - (TRAY.y + 0.02), 16), steel);
spit.position.y = (TOP + 0.3 + TRAY.y + 0.02) / 2;
const plate = new Mesh(new CylinderGeometry(0.25, 0.25, 0.012, 48), steel);
plate.position.y = MEAT_Y0 - 0.008;
const cap = new Mesh(new CylinderGeometry(0.09, 0.11, 0.025, 32), steel);
cap.position.y = TOP + 0.03;
spinning.add(spit, plate, cap);

// The back panel holds the burners; an arm carries the top bearing.
box(1.0, 1.55, 0.12, dark, 0, MEAT_Y0 + MEAT_H / 2 + 0.05, -0.62);
box(0.1, 0.06, 0.62, dark, 0, TOP + 0.3, -0.3);
// The tray: a floor and four low walls.
const tw = TRAY.x * 2, td = TRAY.z1 - TRAY.z0, tz = (TRAY.z0 + TRAY.z1) / 2;
box(tw, 0.01, td, steel, 0, TRAY.y - 0.005, tz);
box(tw, 0.05, 0.01, steel, 0, TRAY.y + 0.02, TRAY.z0);
box(tw, 0.05, 0.01, steel, 0, TRAY.y + 0.02, TRAY.z1);
box(0.01, 0.05, td, steel, -TRAY.x, TRAY.y + 0.02, tz);
box(0.01, 0.05, td, steel, TRAY.x, TRAY.y + 0.02, tz);
// The counter top.
box(4, 0.06, 2.4, counter, 0, COUNTER_Y - 0.03, 0.4);
// The board for the dürüm.
box(BOARD.w, BOARD.h, BOARD.d, wood, BOARD.x, COUNTER_Y + BOARD.h / 2, BOARD.z);
