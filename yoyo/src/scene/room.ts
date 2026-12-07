// The room behind: window, sideboard, lamp, shelf and plant. The backdrop bakes it once.
import { BoxGeometry, Color, CylinderGeometry, Group, HemisphereLight, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, Scene, SphereGeometry, SpotLight, Vector2, DoubleSide } from 'three';
import type { BufferGeometry, Material, Object3D } from 'three';
import { dusk, print, seeded, shadeCloth, wallpaper, woodGrain } from './paint.ts';

export const room = new Scene();
room.background = new Color(0x15100c);
// The depth of the wall.
export const WALL_Z = -2;

const matte = (color: number, roughness = 0.8) => new MeshStandardMaterial({ color, roughness, envMapIntensity: 0.3 });
const brass = new MeshStandardMaterial({ color: 0xb9904e, roughness: 0.35, metalness: 1 });
const walnut = new MeshStandardMaterial({ map: woodGrain('#5b3520', 3), roughness: 0.45 });
const oak = new MeshStandardMaterial({ map: woodGrain('#6e4a2c', 9), roughness: 0.55 });

function put(to: Object3D, geo: BufferGeometry, mat: Material, x: number, y: number, z: number, shadow = true) {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = shadow;
  to.add(m);
  return m;
}
const box = (to: Object3D, w: number, h: number, d: number, mat: Material, x: number, y: number, z: number) => put(to, new BoxGeometry(w, h, d), mat, x, y, z);
const turned = (to: Object3D, points: [number, number][], mat: Material, x: number, y: number, z: number) =>
  put(to, new LatheGeometry(points.map(([r, h]) => new Vector2(r, h)), 40), mat, x, y, z);
// A light brighter than white blooms into a soft disc in the blur.
const glow = (color: number, power: number) => new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), fog: false });

put(room, new PlaneGeometry(14, 9), new MeshStandardMaterial({ map: wallpaper(), roughness: 0.95 }), 0, 0, WALL_Z).castShadow = false;
const floor = put(room, new PlaneGeometry(14, 3), oak, 0, -1.2, -0.9);
floor.rotation.x = -Math.PI / 2;

// The left side: the evening window, a curtain and a plant.
export const left = new Group();
room.add(left);
put(left, new PlaneGeometry(0.76, 0.95), new MeshBasicMaterial({ map: dusk() }), 0, 0.24, -1.985, false);
const rnd = seeded(41);
for (let i = 0; i < 11; i++) {
  put(left, new SphereGeometry(0.006 + rnd() * 0.004, 8, 6), glow(rnd() < 0.7 ? 0xffb45a : 0xfff0d0, 3.5), -0.34 + rnd() * 0.68, -0.18 + rnd() * 0.14, -1.97, false);
}
const trim = matte(0xcdbb98, 0.55);
for (const x of [-0.4, 0, 0.4]) box(left, x ? 0.055 : 0.025, 1.01, 0.05, trim, x, 0.24, -1.96);
for (const y of [-0.25, 0.3, 0.73]) box(left, 0.86, y === 0.3 ? 0.025 : 0.055, 0.05, trim, 0, y, -1.96);
box(left, 0.94, 0.04, 0.12, trim, 0, -0.29, -1.93);
const drape = matte(0x8e3b28, 0.95);
for (let i = 0; i < 6; i++) put(left, new CylinderGeometry(0.035, 0.05, 2.1, 12), drape, -0.45 - i * 0.055, -0.15, -1.88 + (i % 2) * 0.045);
box(left, 1.25, 0.025, 0.025, brass, -0.18, 0.91, -1.86);
turned(left, [[0, 0], [0.1, 0], [0.14, 0.22], [0.15, 0.24], [0, 0.22]], matte(0x9c5a3c), 0.02, -1.2, -1.7);
const leaf = matte(0x33492c, 0.7);
for (let i = 0; i < 26; i++) {
  const a = rnd() * Math.PI * 2, h = rnd();
  const m = put(left, new SphereGeometry(0.075, 10, 8), leaf, 0.02 + Math.cos(a) * 0.15 * (1 - h * 0.4), -0.85 + h * 0.34, -1.7 + Math.sin(a) * 0.09);
  m.scale.set(1, 0.22, 0.55);
  m.rotation.set(rnd() - 0.5, a, (rnd() - 0.5) * 1.6);
}

// The right side: the sideboard with its lamp, a print and a shelf.
export const right = new Group();
room.add(right);
box(right, 1.7, 0.045, 0.46, walnut, -0.15, -0.67, -1.74);
box(right, 1.62, 0.36, 0.4, walnut, -0.15, -0.87, -1.76);
for (const x of [-0.68, -0.15, 0.38]) {
  box(right, 0.008, 0.32, 0.01, matte(0x1c0f08), x + 0.265, -0.87, -1.555);
  put(right, new SphereGeometry(0.016, 12, 10), brass, x + 0.18, -0.82, -1.545);
}
for (const x of [-0.9, 0.6]) put(right, new CylinderGeometry(0.025, 0.014, 0.16, 12), walnut, x, -1.12, -1.68);

// A glazed vase with dry stems.
turned(right, [[0, 0], [0.06, 0], [0.095, 0.08], [0.075, 0.17], [0.03, 0.22], [0.036, 0.26], [0, 0.255]], new MeshStandardMaterial({ color: 0x2f6a72, roughness: 0.18 }), -0.5, -0.648, -1.72);
const straw = matte(0xb59a66, 0.9);
for (let i = 0; i < 7; i++) {
  const tilt = (i - 3) * 0.13 + (rnd() - 0.5) * 0.1, len = 0.24 + rnd() * 0.16;
  const stem = put(right, new CylinderGeometry(0.004, 0.004, len, 6), straw, -0.5 - Math.sin(tilt) * len / 2, -0.4 + Math.cos(tilt) * len / 2, -1.72);
  stem.rotation.z = tilt;
  put(right, new SphereGeometry(0.018, 8, 6), straw, -0.5 - Math.sin(tilt) * len, -0.4 + Math.cos(tilt) * len, -1.72).scale.y = 1.8;
}
// Two books lie flat by the lamp.
box(right, 0.24, 0.035, 0.17, matte(0x7c3a2e), -0.15, -0.63, -1.68);
box(right, 0.21, 0.03, 0.15, matte(0x2f4a60), -0.14, -0.597, -1.68).rotation.y = 0.18;

const art = new Group();
right.add(art);
box(art, 0.36, 0.45, 0.03, brass, -0.52, 0.02, -1.975);
put(art, new PlaneGeometry(0.31, 0.4), new MeshStandardMaterial({ map: print(), roughness: 0.7 }), -0.52, 0.02, -1.955, false);

box(right, 0.95, 0.035, 0.22, walnut, 0.12, 0.44, -1.87);
const spines = [0x7c3a2e, 0x3f5a52, 0xb08a4e, 0x4a4560, 0x8a5a38, 0x2f4a60, 0xa04c34, 0xcbb892];
let x = -0.3;
for (let i = 0; i < 9; i++) {
  const w = 0.04 + rnd() * 0.035, h = 0.2 + rnd() * 0.12;
  const book = box(right, w, h, 0.15, matte(spines[i % spines.length], 0.65), x + w / 2, 0.458 + h / 2, -1.87);
  // The last book leans on its neighbour.
  if (i === 8) { book.rotation.z = 0.24; book.position.x += h * 0.13; }
  x += w + 0.004;
}
turned(right, [[0, 0], [0.05, 0], [0.085, 0.06], [0.08, 0.07], [0, 0.03]], brass, 0.45, 0.458, -1.86);

// The one warm lamp: a brass stem, a linen shade, light up and down.
const LAMP = { x: 0.24, y: -0.2, z: -1.72 };
turned(right, [[0, 0], [0.1, 0], [0.1, 0.015], [0.03, 0.04], [0, 0.045]], brass, LAMP.x, -0.648, LAMP.z);
put(right, new CylinderGeometry(0.012, 0.012, 0.4, 12), brass, LAMP.x, -0.43, LAMP.z);
const linen = new MeshBasicMaterial({ map: shadeCloth(), color: new Color(1.5, 1.5, 1.5), side: DoubleSide });
put(right, new CylinderGeometry(0.12, 0.2, 0.23, 40, 1, true), linen, LAMP.x, LAMP.y, LAMP.z, false);
put(right, new SphereGeometry(0.04, 12, 10), glow(0xffc27a, 9), LAMP.x, LAMP.y - 0.1, LAMP.z, false);

const WARM = 0xffb264;
function cone(power: number, angle: number, toY: number, z: number) {
  const s = new SpotLight(WARM, power, 5, angle, 0.65, 2);
  s.position.set(LAMP.x, LAMP.y, LAMP.z);
  s.target.position.set(LAMP.x, toY, z);
  right.add(s, s.target);
  return s;
}
cone(4, 0.8, 1.2, -2.05);
const down = cone(4, 1.1, -1.2, -1.75);
down.castShadow = true;
down.shadow.mapSize.set(1024, 1024);
down.shadow.camera.near = 0.05;
down.shadow.radius = 4;
const spill = new PointLight(WARM, 2.2, 6, 2);
spill.position.set(LAMP.x, LAMP.y, LAMP.z + 0.28);
right.add(spill);

const sky = new PointLight(0x8aa6e0, 1.1, 3.5, 2);
sky.position.set(0.1, 0.3, -1.6);
left.add(sky);
export const ambient = new HemisphereLight(0xffe0c0, 0x4a2c1a, 1.7);
room.add(ambient);

// A narrow stage pulls both sides in, so both stay in view.
export function arrange(halfWidth: number) {
  left.position.x = -Math.max(0.42, Math.min(1.25, halfWidth * 0.78));
  right.position.x = Math.max(0.1, Math.min(1.15, halfWidth - 0.4));
  // The print would cross the window on a narrow stage.
  art.visible = halfWidth > 1.1;
}
