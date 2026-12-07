// The still hall: floor, belts, cages, decks, racks and lamps.
import {
  AdditiveBlending, CircleGeometry, Color, DirectionalLight, Fog, HemisphereLight, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, PlaneGeometry, Scene, type BufferGeometry, type CanvasTexture,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fleck, kraft, paint, rnd, rubber } from '../scene/tex.ts';
import { BOX, copies, type Copy } from './parts.ts';
import { GATES, LANES, SPUR, Z0, Z1, gateColour, gateSide, gateZ } from './flow.ts';

// The top of every belt, over its own deck.
export const BELT_Y = 0.9;
export const INK = [0xd8452f, 0xf2bd2c, 0x2f7fd0];
const HAZE = 0x1a2230;

export const scene = new Scene();
scene.background = new Color(HAZE);
scene.fog = new Fog(HAZE, 55, 235);
export const fill = new HemisphereLight(0xc4d4f4, 0x4a3c2c, 2.2);
export const key = new DirectionalLight(0xfff2e0, 1.5);
key.position.set(-6, 14, 8);
scene.add(fill, key);

const lam = (color: number, map?: CanvasTexture) => new MeshLambertMaterial({ color, map: map ?? null });
const MID = (Z0 + Z1) / 2, LONG = Z1 - Z0;

// The floor: poured slabs with worn yellow aisle lines.
const slab = paint(256, 256, g => {
  g.fillStyle = '#3a3d42'; g.fillRect(0, 0, 256, 256);
  fleck(g, 256, 256, 2200, 3, 0.14);
  g.fillStyle = '#26282c'; g.fillRect(0, 0, 256, 2); g.fillRect(0, 0, 2, 256);
  g.fillStyle = '#8a7a34'; g.fillRect(124, 0, 5, 256);
});
slab.repeat.set(20, 36);
const floor = new Mesh(new PlaneGeometry(140, 252), lam(0xffffff, slab));
floor.rotation.x = -Math.PI / 2;
floor.position.set(0, 0, -70);
scene.add(floor);

// Belt decks share one rubber map; its offset runs every belt.
export const beltMap = rubber();
beltMap.repeat.set(1, LONG / 0.5);
const beltMat = lam(0xb8bcc4, beltMap);
const frame = lam(0x4a515c), steel = lam(0x8d96a4), dark = lam(0x2a2e36);

const belts: Copy[] = [], rails: Copy[] = [], legs: Copy[] = [], spurs: Copy[] = [], lips: Copy[] = [];
const cages: Copy[] = [], stock: Copy[] = [], labels: Copy[] = [];
const decks: Copy[] = [], edges: Copy[] = [], posts: Copy[] = [], heads: Copy[] = [], beams: Copy[] = [];
const KRAFT = [0xc29463, 0xa97c4c, 0xd2a973];

for (const l of LANES) {
  belts.push({ x: l.x, y: l.y + BELT_Y - 0.06, z: MID, sx: 0.86, sy: 0.1, sz: LONG });
  for (const e of [-1, 1]) rails.push({ x: l.x + e * 0.47, y: l.y + BELT_Y - 0.08, z: MID, sx: 0.09, sy: 0.2, sz: LONG });
  for (let z = Z0 + 2; z < Z1; z += 5) legs.push({ x: l.x, y: l.y + (BELT_Y - 0.14) / 2, z, sx: 0.8, sy: BELT_Y - 0.14, sz: 0.12 });
  for (let k = 0; k < GATES; k++) {
    const side = gateSide(k), z = gateZ(k), colour = INK[gateColour(k)];
    spurs.push({ x: l.x + side * (0.5 + (SPUR - 0.5) / 2), y: l.y + BELT_Y - 0.07, z, sx: SPUR - 0.5, sy: 0.08, sz: 0.8 });
    lips.push({ x: l.x + side * (0.5 + (SPUR - 0.5) / 2), y: l.y + BELT_Y - 0.04, z: z + 0.44, sx: SPUR - 0.5, sy: 0.1, sz: 0.08, color: colour });
    const cx = l.x + side * (SPUR + 0.55);
    cages.push({ x: cx, y: l.y, z, color: colour });
    const n = 2 + Math.floor(rnd() * 5);
    for (let i = 0; i < n; i++) {
      const at = { x: cx + (i % 2 ? 0.24 : -0.24), y: l.y + 0.2 + Math.floor(i / 4) * 0.32, z: z + (i % 4 < 2 ? -0.24 : 0.24), ry: (rnd() - 0.5) * 0.5 };
      stock.push({ ...at, sx: 0.46, sy: 0.3, sz: 0.46, color: KRAFT[Math.floor(rnd() * 3)] });
      labels.push({ ...at, y: at.y + 0.158, sx: 0.32, sy: 0.016, sz: 0.32, color: colour });
    }
  }
  // A scan arch with a thin red line.
  for (const z of [-122, -62, -2]) {
    for (const e of [-1, 1]) posts.push({ x: l.x + e * 0.66, y: l.y + 1.1, z, sx: 0.12, sy: 2.2, sz: 0.3 });
    heads.push({ x: l.x, y: l.y + 2.25, z, sx: 1.56, sy: 0.34, sz: 0.5 });
    beams.push({ x: l.x, y: l.y + 2.06, z, sx: 0.9, sy: 0.05, sz: 0.06 });
  }
  if (l.y > 0) {
    // The deck under a flank lane, its lit edge and columns.
    const inner = -Math.sign(l.x) * 3.4;
    decks.push({ x: l.x, y: l.y - 0.12, z: MID, sx: 6.8, sy: 0.2, sz: LONG });
    edges.push({ x: l.x + inner, y: l.y - 0.1, z: MID, sx: 0.12, sy: 0.34, sz: LONG });
    for (let z = Z0; z < Z1; z += 12) posts.push({ x: l.x + inner, y: l.y - 2.5, z, sx: 0.3, sy: 5, sz: 0.3 });
  }
}

copies(scene, BOX, beltMat, belts);
copies(scene, BOX, frame, rails);
copies(scene, BOX, dark, legs);
copies(scene, BOX, lam(0x4b515d), spurs);
copies(scene, BOX, lam(0xffffff), lips);
copies(scene, BOX, lam(0x333944), decks);
copies(scene, BOX, lam(0xc9a227), edges);
copies(scene, BOX, steel, posts);
copies(scene, BOX, frame, heads);
copies(scene, BOX, new MeshBasicMaterial({ color: 0xff3a2a }), beams);

// One open cage: a base, four posts and a top rim.
function cageShape(): BufferGeometry {
  const bar = (w: number, h: number, d: number, x: number, y: number, z: number) => BOX.clone().scale(w, h, d).translate(x, y, z);
  const list = [bar(1.2, 0.08, 1.2, 0, 0.04, 0)];
  for (const x of [-0.58, 0.58]) for (const z of [-0.58, 0.58]) list.push(bar(0.07, 0.72, 0.07, x, 0.36, z));
  for (const e of [-0.58, 0.58]) list.push(bar(1.23, 0.09, 0.07, 0, 0.72, e), bar(0.07, 0.09, 1.23, e, 0.72, 0));
  return mergeGeometries(list);
}
copies(scene, cageShape(), lam(0xffffff), cages);
const card = kraft('#ffffff');
copies(scene, BOX, lam(0xffffff, card), stock);
copies(scene, BOX, lam(0xffffff), labels);

// The far end: high racks of stock, up into the haze.
const shelves: Copy[] = [], uprights: Copy[] = [], bales: Copy[] = [];
for (const z of [-160, -172]) {
  for (let x = -62; x <= 62; x += 4) uprights.push({ x, y: 17, z, sx: 0.4, sy: 34, sz: 0.4 });
  for (let level = 0; level < 12; level++) {
    const y = level * 2.8 + 0.2;
    shelves.push({ x: 0, y, z, sx: 124, sy: 0.22, sz: 2.4 });
    for (let x = -61; x < 62; x += 1.9) if (rnd() < 0.8) bales.push({ x, y: y + 0.85, z, sx: 1.5, sy: 1.1 + rnd() * 0.5, sz: 1.6, color: KRAFT[Math.floor(rnd() * 3)] });
  }
}
copies(scene, BOX, frame, uprights);
copies(scene, BOX, lam(0xb8582a), shelves);
copies(scene, BOX, lam(0xffffff, card), bales);

// Overhead tube lights, in rows that run into the haze.
const tubes: Copy[] = [], pools: Copy[] = [];
for (let z = Z0; z < 10; z += 9) {
  for (let x = -24.5; x <= 25; x += 7) tubes.push({ x, y: 21, z, sx: 0.35, sy: 0.14, sz: 4.5 });
  for (let x = -28; x <= 28; x += 14) pools.push({ x, y: 0.02, z, sx: 7, sy: 1, sz: 7 });
}
copies(scene, BOX, new MeshBasicMaterial({ color: 0xf4f8ff, fog: false }), tubes);
// A soft pool of light on the floor under the tubes.
const glow = paint(128, 128, g => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, '#fff'); r.addColorStop(1, '#000');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
});
copies(scene, new CircleGeometry(1, 24).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: glow, color: 0x6a7488, blending: AdditiveBlending, transparent: true, opacity: 0.35, depthWrite: false }), pools);
