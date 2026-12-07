// The grey-block tower: frame, walls, ground, pallets and box cars.
import { BoxGeometry, Color, CylinderGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { scene } from './world.ts';
import { B, CARS, F, PALLETS } from '../park.ts';

// Bay length, floor height and depth, in metres.
export const BAY = { L: 5.6, H: 2.4, D: 2.8 };
const W = B * BAY.L, X0 = -W / 2;
// The pallet top stands this high over its floor line.
export const DECK = 0.14;
// The street lies level with a ground-floor pallet top.
export const STREET = DECK;

/** The centre x of a bay and the floor line y of a floor. */
export const bayX = (x: number) => X0 + (x + 0.5) * BAY.L;
export const floorY = (y: number) => y * BAY.H;
/** The exit door's x: the tower's left face. */
export const DOOR = X0;

const mat = (c: number, rough = 0.8, metal = 0) => new MeshStandardMaterial({ color: c, roughness: rough, metalness: metal });
const steel = mat(0x6d737a, 0.55, 0.4), concrete = mat(0x8a8780, 0.95), deck = mat(0x4b5056, 0.6, 0.3), dark = mat(0x1b1c1e, 0.9);
const put = (geo: BoxGeometry | CylinderGeometry, m: MeshStandardMaterial, x: number, y: number, z: number, parent: Group | typeof scene = scene) => {
  const o = new Mesh(geo, m);
  o.position.set(x, y, z);
  parent.add(o);
  return o;
};
const box = (w: number, h: number, d: number, m: MeshStandardMaterial, x: number, y: number, z: number) => put(new BoxGeometry(w, h, d), m, x, y, z);

// The ground: a pit under the tower, the street to each side.
const ROAD = 60;
box(W, 0.4, BAY.D + 2, concrete, 0, -0.2, 0);
box(ROAD, 0.4, 14, concrete, X0 - ROAD / 2, STREET - 0.2, 0);
box(ROAD, 0.4, 14, concrete, -X0 + ROAD / 2, STREET - 0.2, 0);

// The frame: columns at each bay line, front and back; rails under each floor.
const tall = F * BAY.H + 0.3, zf = BAY.D / 2, zr = -BAY.D / 2;
for (let i = 0; i <= B; i++) for (const z of [zf, zr]) box(0.22, tall, 0.22, steel, X0 + i * BAY.L, tall / 2, z);
for (let y = 1; y <= F; y++) for (const z of [zf, zr]) box(W, 0.2, 0.18, steel, 0, floorY(y) - 0.1, z);

// The back wall, the right wall, and the left wall over the exit door.
box(W, tall, 0.2, concrete, 0, tall / 2, zr - 0.2);
box(0.2, tall, BAY.D, concrete, -X0 + 0.2, tall / 2, 0);
box(0.2, tall - BAY.H, BAY.D, concrete, X0 - 0.2, BAY.H + (tall - BAY.H) / 2, 0);
box(W + 0.6, 0.3, BAY.D + 0.6, concrete, 0, tall + 0.15, -0.1);

// One steel deck per pallet, in pallet order.
export const pallets: Mesh[] = [];
const deckGeo = new BoxGeometry(BAY.L - 0.3, DECK, BAY.D - 0.36);
for (let p = 0; p < PALLETS; p++) {
  const m = new Mesh(deckGeo, deck);
  scene.add(m);
  pallets.push(m);
}

// Box cars, nose to the left: a body, a cabin set back, four wheels.
const bodyGeo = new BoxGeometry(4.4, 0.7, 1.8), cabGeo = new BoxGeometry(2.3, 0.6, 1.6);
const wheelGeo = new CylinderGeometry(0.32, 0.32, 0.22, 16).rotateX(Math.PI / 2);
export const cars: Group[] = [];
export const paints: MeshStandardMaterial[] = [];
for (let c = 0; c < CARS; c++) {
  const g = new Group(), paint = mat(0x888888, 0.6, 0.1);
  put(bodyGeo, paint, 0, 0.6, 0, g);
  put(cabGeo, paint, 0.25, 1.25, 0, g);
  for (const x of [-1.45, 1.45]) for (const z of [-0.82, 0.82]) put(wheelGeo, dark, x, 0.32, z, g);
  g.userData.car = c;
  scene.add(g);
  cars.push(g);
  paints.push(paint);
}

/** Gives car c a grey of its own, from a seed. */
export function shade(c: number, seed: number) {
  const r = Math.sin(seed * 12.9898 + c * 78.233) * 43758.5453;
  paints[c].color = new Color().setHSL(0.6, 0.04, 0.3 + 0.45 * (r - Math.floor(r)));
}
