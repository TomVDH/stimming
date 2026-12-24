// The living rooms: a sofa that looks at the car, a kitchen at the back wall, a table, a rug, a picture and a plant.
import { type BufferGeometry, CylinderGeometry, IcosahedronGeometry } from 'three';
import { box, weld } from '../scene/steel.ts';
import { FACE, FLATS, levelOf, levelY, sideOf, signOf } from './dims.ts';
import { plaster } from './tower.ts';

const cloth: BufferGeometry[][] = [[], [], [], []], wood: BufferGeometry[] = [], pale: BufferGeometry[] = [], ink: BufferGeometry[] = [], green: BufferGeometry[] = [], clay: BufferGeometry[] = [];
const BACK = -FACE + 0.05;
for (let p = 0; p < FLATS; p++) {
  const s = signOf(sideOf(p)), y = levelY(levelOf(p)), own = cloth[(p * 7 + (p >> 2)) % 4], other = cloth[(p * 5 + 2) % 4];
  const put = (list: BufferGeometry[], w: number, h: number, d: number, x: number, up: number, z: number) => box(list, w, h, d, s * x, y + up + h / 2, z);
  // The rug, and the sofa on it.
  put(other, 2.7, 0.02, 2.5, 5.1, 0.01, -0.5);
  put(own, 0.95, 0.4, 2.3, 3.4, 0.08, -0.5);
  put(own, 0.25, 0.8, 2.3, 2.95, 0.08, -0.5);
  for (const k of [-1, 1]) put(own, 0.95, 0.58, 0.2, 3.4, 0.08, -0.5 + k * 1.15);
  put(other, 0.18, 0.38, 0.5, 3.2, 0.48, -1.1);
  // The low table.
  put(wood, 0.7, 0.05, 1.3, 5, 0.34, -0.5);
  for (const k of [-1, 1]) put(wood, 0.6, 0.32, 0.05, 5, 0.02, -0.5 + k * 0.5);
  // The kitchen.
  put(pale, 3, 0.88, 0.6, 5.9, 0, BACK + 0.32);
  put(wood, 3.05, 0.05, 0.64, 5.9, 0.88, BACK + 0.33);
  put(pale, 3, 0.6, 0.34, 5.9, 1.65, BACK + 0.18);
  put(ink, 0.7, 2.05, 0.64, 7.5, 0, BACK + 0.34);
  // A picture over the sofa's end, a shelf with books, and a plant at the window.
  put(ink, 1.3, 0.9, 0.04, 3.2, 1.2, BACK + 0.03);
  put(cloth[(p + 1) % 4], 1.12, 0.72, 0.03, 3.2, 1.29, BACK + 0.06);
  if (p % 3) {
    const x = s * (p % 2 ? 7.4 : 7.3), z = FACE - 0.75, tall = 0.5 + 0.3 * ((p * 0.618) % 1);
    clay.push(new CylinderGeometry(0.2, 0.15, 0.36, 16).translate(x, y + 0.18, z));
    for (let i = 0; i < 6; i++) { const a = i * 2.4, r = i ? 0.17 : 0; green.push(new IcosahedronGeometry(0.2 - i * 0.012, 1).scale(1, 0.8, 1).translate(x + r * Math.cos(a), y + 0.45 + tall * (0.35 + 0.13 * i), z + r * Math.sin(a))); }
  }
}
for (const [i, hex] of [0x6d7f86, 0x9a5b3f, 0x8b8a72, 0xb9ae98].entries()) weld(cloth[i], plaster(hex, 0.1));
weld(wood, plaster(0x7c5535, 0.15));
weld(pale, plaster(0xc6c1b4, 0.1));
weld(ink, plaster(0x2d3134, 0.1));
// The surface shader reads uv as a shift, and round parts have their own.
weld(green.map(g => { g.computeVertexNormals(); return g; }), plaster(0x3f5a36, 0.1));
weld(clay, plaster(0x9a6a4c, 0.2));
