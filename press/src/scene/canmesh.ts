// The can mesh: a turned wall that folds, with a lid and a domed base.
import { BufferAttribute, BufferGeometry, Mesh, MeshStandardMaterial } from 'three';
import { CAN, kinks, layout, LIP, place } from '../can.ts';
import type { Folds, Kinks } from '../can.ts';
import { room } from '../env.ts';
import { scene } from './world.ts';

// Columns round the can, and rows per fold band.
const SEG = 72, PER_BAND = 22;

// One profile point: rest radius, rest height, and the part it belongs to.
type Part = 'base' | 'wall' | 'lid';
interface Pt { r: number; y: number; part: Part }

function profile(): Pt[] {
  const r = CAN.r, h = CAN.h, pts: Pt[] = [];
  // The base: a dome in the middle, a narrow foot ring, then the wall.
  for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push({ r: r * 0.62 * t, y: 0.06 * (1 - t * t) + 0.012, part: 'base' }); }
  pts.push({ r: r * 0.7, y: 0, part: 'base' }, { r: r * 0.86, y: 0.004, part: 'base' }, { r: r * 0.97, y: 0.03, part: 'base' });
  // The wall: dense rows, so the creases stay sharp.
  const f = layout();
  const rows = Math.max(8, f.n * PER_BAND);
  for (let i = 0; i <= rows; i++) pts.push({ r, y: 0.045 + (h - 0.065) * i / rows, part: 'wall' });
  // The neck, the lip and the sunken lid.
  pts.push({ r: r * 0.9, y: h - 0.01, part: 'lid' }, { r: r * 0.88, y: h + LIP, part: 'lid' }, { r: r * 0.83, y: h + LIP * 0.6, part: 'lid' }, { r: r * 0.8, y: h - 0.01, part: 'lid' });
  for (let i = 0; i <= 4; i++) pts.push({ r: r * 0.8 * (1 - i / 4), y: h - 0.01, part: 'lid' });
  return pts;
}

const pts = profile();
const NV = pts.length * (SEG + 1);
const pos = new Float32Array(NV * 3);
const geo = new BufferGeometry();
geo.setAttribute('position', new BufferAttribute(pos, 3));
const idx: number[] = [];
for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < SEG; j++) {
  const a = i * (SEG + 1) + j, b = a + SEG + 1;
  idx.push(a, a + 1, b, a + 1, b + 1, b);
}
geo.setIndex(idx);

const mat = new MeshStandardMaterial({ color: 0xd9dde2, roughness: 0.28, metalness: 1, envMap: room, envMapIntensity: 1 });
export const canMesh = new Mesh(geo, mat);
canMesh.castShadow = canMesh.receiveShadow = true;
scene.add(canMesh);

let folds: Folds = layout();
let kk: Kinks = kinks(folds.n);
// A new can gets new creases.
export function newCan() { folds = layout(); kk = kinks(folds.n); shape(0); }

const out = [0, 0];
// Bend the can to crush depth d.
export function shape(d: number) {
  let v = 0;
  for (const p of pts) {
    for (let j = 0; j <= SEG; j++, v += 3) {
      const th = (j / SEG) * Math.PI * 2;
      let r = p.r, y = p.y;
      if (p.part === 'wall') { place(p.y, th, d, folds, kk, out); y = out[0]; r += out[1]; }
      // The lid rides on the wall top.
      else if (p.part === 'lid') y -= d;
      pos[v] = Math.cos(th) * r;
      pos[v + 1] = y;
      pos[v + 2] = -Math.sin(th) * r;
    }
  }
  geo.attributes.position.needsUpdate = true;
  geo.computeVertexNormals();
  // The seam columns share one normal, so no line shows.
  const n = geo.attributes.normal.array as Float32Array;
  for (let i = 0; i < pts.length; i++) {
    const a = i * (SEG + 1) * 3, b = a + SEG * 3;
    for (let c = 0; c < 3; c++) n[a + c] = n[b + c] = (n[a + c] + n[b + c]) / 2;
  }
  geo.computeBoundingSphere();
}
newCan();
