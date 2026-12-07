// The grill: spit, plates, burner housing, drip tray, counter and board.
// Brushed steel and wood grain are drawn in code.
import {
  BoxGeometry, CanvasTexture, CylinderGeometry, Mesh, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace,
} from 'three';
import type { Texture } from 'three';
import { BOARD, COUNTER_Y, MEAT_H, MEAT_Y0, scene, spinning, TRAY } from './world.ts';
import { room } from '../env.ts';

const TOP = MEAT_Y0 + MEAT_H;

// Brushed steel: fine streaks along x, light on dark.
function brushed() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#c8c8c8';
  g.fillRect(0, 0, 256, 256);
  for (let n = 0; n < 900; n++) {
    const v = 150 + Math.random() * 105 | 0;
    g.fillStyle = `rgba(${v},${v},${v},0.35)`;
    g.fillRect(Math.random() * 256 - 64, Math.random() * 256, 30 + Math.random() * 160, 1);
  }
  // Grease smudges dull the steel in soft patches.
  for (let n = 0; n < 14; n++) {
    const x = Math.random() * 256, y = Math.random() * 256, r = 20 + Math.random() * 50;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(235,235,235,0.35)');
    grad.addColorStop(1, 'rgba(235,235,235,0)');
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

// Board wood: grain along x, worn pale, with knife marks.
function grain() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#a7774a';
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const k = 0.5 + 0.5 * Math.sin(y * 0.11 + Math.sin(y * 0.031) * 3);
    g.fillStyle = `rgba(90,52,24,${0.08 + 0.18 * k * k})`;
    g.fillRect(0, y + Math.sin(y) * 0.5, 256, 2);
  }
  g.strokeStyle = 'rgba(230,205,170,0.25)';
  for (let n = 0; n < 60; n++) {
    const x = Math.random() * 256, y = Math.random() * 256, a = Math.random() * Math.PI, l = 10 + Math.random() * 40;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

const brush = brushed();
const rep = (t: Texture, x: number, y: number) => { const c = t.clone(); c.repeat.set(x, y); return c; };
// Stainless steel reflects a soft room; the streaks vary its roughness.
const stainless = (map: Texture, color: number, rough: number, env: number) =>
  new MeshStandardMaterial({ color, map, roughnessMap: map, roughness: rough, metalness: 0.85, envMap: room, envMapIntensity: env });
const steel = stainless(brush, 0x8a8d92, 0.7, 0.3);
const trayMat = stainless(rep(brush, 2, 2), 0x7e8185, 0.6, 0.3);
const counterMat = stainless(rep(brush, 4, 3), 0x4c4e52, 0.8, 0.2);
const dark = new MeshStandardMaterial({ color: 0x1c1a19, roughness: 0.8, metalness: 0.3 });
const wood = new MeshStandardMaterial({ map: grain(), roughness: 0.75 });

const box = (w: number, h: number, d: number, m: MeshStandardMaterial, x: number, y: number, z: number, ry = 0) => {
  const o = new Mesh(new BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  o.rotation.y = ry;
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

// The housing: a dark recess behind the burners, framed in steel.
const MID = MEAT_Y0 + MEAT_H / 2 + 0.05;
box(1.0, 1.55, 0.12, dark, 0, MID, -0.62);
box(0.11, 1.55, 0.03, steel, -0.445, MID, -0.55);
box(0.11, 1.55, 0.03, steel, 0.445, MID, -0.55);
box(1.0, 0.1, 0.03, steel, 0, MID + 0.725, -0.55);
box(1.0, 0.1, 0.03, steel, 0, MID - 0.725, -0.55);
// Side wings turn in round the meat and keep the heat close.
box(0.34, 1.55, 0.02, steel, -0.58, MID, -0.42, 1.03);
box(0.34, 1.55, 0.02, steel, 0.58, MID, -0.42, -1.03);
// A hood over the top, and the arm that carries the top bearing.
box(1.3, 0.05, 0.34, steel, 0, MID + 0.8, -0.48);
box(0.1, 0.06, 0.62, steel, 0, TOP + 0.3, -0.3);
// The drip tray: a floor and four low walls.
const tw = TRAY.x * 2, td = TRAY.z1 - TRAY.z0, tz = (TRAY.z0 + TRAY.z1) / 2;
box(tw, 0.01, td, trayMat, 0, TRAY.y - 0.005, tz);
box(tw, 0.05, 0.01, trayMat, 0, TRAY.y + 0.02, TRAY.z0);
box(tw, 0.05, 0.01, trayMat, 0, TRAY.y + 0.02, TRAY.z1);
box(0.01, 0.05, td, trayMat, -TRAY.x, TRAY.y + 0.02, tz);
box(0.01, 0.05, td, trayMat, TRAY.x, TRAY.y + 0.02, tz);
// The counter top, with a rolled front edge.
box(4, 0.06, 2.4, counterMat, 0, COUNTER_Y - 0.03, 0.4);
box(4, 0.08, 0.04, counterMat, 0, COUNTER_Y - 0.04, 1.6);
// The board for the dürüm.
box(BOARD.w, BOARD.h, BOARD.d, wood, BOARD.x, COUNTER_Y + BOARD.h / 2, BOARD.z);
