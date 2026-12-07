// The roof: skylights, trusses, columns, side walls, lamps and sun shafts.
import {
  AdditiveBlending, BufferGeometry, DoubleSide, Float32BufferAttribute, Matrix4, Mesh, MeshBasicMaterial,
  NoColorSpace, PlaneGeometry, Points, PointsMaterial, type Scene,
} from 'three';
import { fleck, paint, rnd } from '../scene/tex.ts';
import { BOX, copies, type Copy } from './parts.ts';
import { mats } from './surfaces.ts';
import { HALL } from './structure.ts';

// One roof bay: solid sheet, then an open skylight.
const BAY = 24;
const GAP = 8;
const Y = HALL.roof;

// Glazing bars and a little grime on the glass.
const glazing = paint(256, 32, g => {
  g.fillStyle = '#e8eef4'; g.fillRect(0, 0, 256, 32);
  fleck(g, 256, 32, 300, 3, 0.1);
  g.fillStyle = '#59616c';
  for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 3, 32);
  g.fillRect(0, 15, 256, 2);
});
glazing.repeat.set(10, 1);
// Uneven bands, so a shaft reads as dusty air.
const streaks = paint(256, 128, g => {
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 128);
  for (let x = 0; x < 256; x += 3) {
    const v = Math.floor(rnd() * rnd() * 255);
    g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 3 + rnd() * 6, 128);
  }
  const fade = g.createLinearGradient(0, 0, 0, 128);
  fade.addColorStop(0, 'rgba(0,0,0,0.1)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = fade; g.fillRect(0, 0, 256, 128);
});
streaks.colorSpace = NoColorSpace;
streaks.repeat.set(3, 1);
const dot = paint(64, 64, g => {
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff'); r.addColorStop(1, '#000');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
});

const glow = { transparent: true, blending: AdditiveBlending, depthWrite: false };
export const skyMats = {
  glass: new MeshBasicMaterial({ map: glazing, fog: false, side: DoubleSide }),
  lamp: new MeshBasicMaterial({ color: 0xf4f8ff, fog: false }),
  pool: new MeshBasicMaterial({ map: dot, color: 0x8a94ac, ...glow }),
  shaft: new MeshBasicMaterial({ alphaMap: streaks, color: 0xffe0b0, side: DoubleSide, fog: false, ...glow }),
  stars: new PointsMaterial({ color: 0xdfe8ff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, depthWrite: false }),
};

// The two long faces of one shaft, from the roof down to the floor.
function shaftShape(): BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const half = HALL.x - 6;
  for (const z of [-GAP / 2, GAP / 2]) {
    const k = pos.length / 3;
    pos.push(-half, 0, z, half, 0, z, -half, -Y, z, half, -Y, z);
    uv.push(0, 1, 1, 1, 0, 0, 1, 0);
    idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
const shafts: Mesh[] = [];
const shear = new Matrix4();
// Leans every shaft along the sun; sun points up to the sun.
export function leanShafts(sun: readonly number[]) {
  const up = Math.max(0.2, sun[1]);
  for (const s of shafts) {
    // A drop of one metre moves the light by this much across.
    shear.makeShear(0, 0, sun[0] / up, sun[2] / up, 0, 0);
    shear.setPosition(0, Y, s.userData.z as number);
    s.matrix.copy(shear);
    s.matrixWorldNeedsUpdate = true;
  }
}
export function showShafts(on: boolean) { for (const s of shafts) s.visible = on; }

export function buildRoof(scene: Scene) {
  const wide = HALL.x * 2;
  const sheets: Copy[] = [], chords: Copy[] = [], webs: Copy[] = [], columns: Copy[] = [];
  const pane = new PlaneGeometry(wide, GAP).rotateX(Math.PI / 2);
  const shaft = shaftShape();
  const starAt: number[] = [];
  let bay = 0;
  for (let z = HALL.far; z < HALL.near + BAY; z += BAY, bay++) {
    sheets.push({ x: 0, y: Y + 0.3, z: z + (BAY - GAP) / 2, sx: wide, sy: 0.5, sz: BAY - GAP });
    const open = z + BAY - GAP / 2;
    const glass = new Mesh(pane, skyMats.glass);
    glass.position.set(0, Y + 0.5, open);
    scene.add(glass);
    for (let i = 0; i < 26; i++) starAt.push((rnd() - 0.5) * wide, Y + 0.4, open + (rnd() - 0.5) * GAP);
    // Shafts only where the camera can read them.
    if (open > -230 && open < 0) {
      const s = new Mesh(shaft, skyMats.shaft);
      s.matrixAutoUpdate = false;
      s.userData.z = open;
      s.renderOrder = 2;
      scene.add(s);
      shafts.push(s);
    }
    // A truss under each sheet edge.
    for (const e of [Y - 0.1, Y - 3]) chords.push({ x: 0, y: e, z, sx: wide, sy: 0.24, sz: 0.24 });
    for (let x = -HALL.x; x < HALL.x; x += 5) {
      webs.push({ x, y: Y - 1.55, z, sx: 0.14, sy: 2.9, sz: 0.14 });
      webs.push({ x: x + 2.5, y: Y - 1.55, z: z + 0.02, sx: 0.12, sy: 3.7, sz: 0.12, ry: 0 });
    }
    if (bay % 2 === 0) for (const x of [-55, 55]) columns.push({ x, y: Y / 2, z, sx: 0.9, sy: Y, sz: 0.9 });
  }
  copies(scene, BOX, mats.dark, sheets, { cast: true });
  copies(scene, BOX, mats.frame, chords, { cast: true });
  copies(scene, BOX, mats.frame, webs);
  copies(scene, BOX, mats.frame, columns, { cast: true });

  // Side walls with tall windows.
  const walls: Copy[] = [], long = HALL.near - HALL.far, mid = HALL.far + long / 2;
  for (const side of [-1, 1]) {
    walls.push({ x: side * (HALL.x + 0.5), y: 7, z: mid, sx: 0.6, sy: 14, sz: long });
    walls.push({ x: side * (HALL.x + 0.5), y: Y - 3, z: mid, sx: 0.6, sy: 6, sz: long });
    for (let z = HALL.far; z <= HALL.near; z += 12) walls.push({ x: side * (HALL.x + 0.2), y: Y / 2, z, sx: 0.6, sy: Y, sz: 1.4 });
    const glass = new Mesh(new PlaneGeometry(long, Y - 20), skyMats.glass);
    glass.rotation.y = -side * Math.PI / 2;
    glass.position.set(side * (HALL.x + 0.6), 14 + (Y - 20) / 2, mid);
    scene.add(glass);
  }
  copies(scene, BOX, mats.deck, walls);

  // Lamp rows under the trusses, and their pools on the floor.
  const lamps: Copy[] = [], pools: Copy[] = [];
  for (let z = -330; z < 12; z += 12) {
    for (let x = -63; x <= 63; x += 18) lamps.push({ x, y: Y - 3.3, z, sx: 0.5, sy: 0.18, sz: 5 });
    for (const x of [-16, -9, -2, 5, 12, 19]) pools.push({ x: x - 1.5, y: 0.03, z, sx: 9, sz: 9 });
  }
  copies(scene, BOX, skyMats.lamp, lamps, { receive: false });
  copies(scene, new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), skyMats.pool, pools, { receive: false });

  const stars = new BufferGeometry();
  stars.setAttribute('position', new Float32BufferAttribute(starAt, 3));
  scene.add(new Points(stars, skyMats.stars));
}
