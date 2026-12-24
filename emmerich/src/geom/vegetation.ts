// Tree geometry: a lathed trunk plus noise-displaced icosphere crown lobes.
// Crown normals point out from the crown centre, so a crown shades as one soft blob.
import { lathe } from './prims.ts';
import { merge, linearRGB } from './structure.ts';
import { createRng } from '../sim/rng.ts';
import type { Rng } from '../sim/rng.ts';
import type { ColorMesh, MergeItem } from './structure.ts';

export type TreeKind = 'oak' | 'poplar' | 'apple';

export const TREE_KINDS: TreeKind[] = ['oak', 'poplar', 'apple'];

const T = (1 + Math.sqrt(5)) / 2;
const ICO_V = [[-1, T, 0], [1, T, 0], [-1, -T, 0], [1, -T, 0], [0, -1, T], [0, 1, T], [0, -1, -T], [0, 1, -T], [T, 0, -1], [T, 0, 1], [-T, 0, -1], [-T, 0, 1]];
const ICO_F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];

// Unit icosphere with one subdivision: 80 faces, shared vertices.
function icosphere() {
  const verts = ICO_V.map((v) => { const l = Math.hypot(...v); return v.map((c) => c / l); });
  const cache = new Map<string, number>();
  const mid = (a: number, b: number) => {
    const k = a < b ? `${a},${b}` : `${b},${a}`;
    let at = cache.get(k);
    if (at === undefined) {
      const m = verts[a].map((c, i) => (c + verts[b][i]) / 2), l = Math.hypot(...m);
      at = verts.push(m.map((c) => c / l)) - 1;
      cache.set(k, at);
    }
    return at;
  };
  const faces: number[][] = [];
  for (const [a, b, c] of ICO_F) {
    const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
    faces.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
  }
  return { verts, faces };
}
const ICO = icosphere();

// One crown lobe: a lumpy sphere; normals bend away from the crown centre.
function lobe(rng: Rng, cx: number, cy: number, cz: number, r: number, sy: number, crown: number[]) {
  const phase = [rng.range(0, 6.3), rng.range(0, 6.3), rng.range(0, 6.3)];
  const pos: number[] = [], nrm: number[] = [], idx: number[] = [];
  for (const [x, y, z] of ICO.verts) {
    const bump = 1 + 0.12 * Math.sin(3 * x + phase[0]) * Math.sin(3 * y + phase[1]) + 0.08 * Math.sin(5 * z + phase[2]);
    const px = cx + x * r * bump, py = cy + y * r * sy * bump, pz = cz + z * r * bump;
    pos.push(px, py, pz);
    const nx = px - crown[0], ny = (py - crown[1]) * 0.8, nz = pz - crown[2], l = Math.hypot(nx, ny, nz) || 1;
    nrm.push(nx / l, ny / l, nz / l);
  }
  for (const f of ICO.faces) idx.push(f[0], f[1], f[2]);
  return { pos: Float32Array.from(pos), nrm: Float32Array.from(nrm), idx: Uint32Array.from(idx) };
}

const SPEC = {
  oak: { trunkH: 2.6, trunkR: 0.35, lobes: 4, spread: 1.4, r: 2.0, sy: 0.85, crownY: 4.2 },
  poplar: { trunkH: 1.8, trunkR: 0.25, lobes: 3, spread: 0.4, r: 1.25, sy: 1.9, crownY: 4.6 },
  apple: { trunkH: 1.2, trunkR: 0.2, lobes: 2, spread: 0.7, r: 1.2, sy: 0.85, crownY: 2.2 },
};

export function treeGeometry(kind: TreeKind, seed: number | string): ColorMesh {
  const s = SPEC[kind];
  const rng = createRng(`tree/${kind}/${seed}`);
  const trunk = lathe([[s.trunkR * 1.3, 0], [s.trunkR, 0.4], [s.trunkR * 0.7, s.trunkH], [0, s.trunkH + 0.3]], 8);
  const items: MergeItem[] = [{ g: trunk, at: [0, (s.trunkH + 0.3) / 2, 0], rgb: linearRGB('timber'), partId: 0, aoAt: () => 0.8 }];
  const crown = [0, s.crownY, 0];
  for (let k = 0; k < s.lobes; k++) {
    const a = (k / s.lobes) * Math.PI * 2 + rng.range(-0.4, 0.4);
    const d = k === 0 ? 0 : s.spread;
    const cy = s.crownY + (k === 0 ? 0.4 : rng.range(-0.6, 0.3)) + (kind === 'poplar' ? k * 1.6 - 1.6 : 0);
    const g = lobe(rng, Math.cos(a) * d, cy, Math.sin(a) * d, s.r * rng.range(0.85, 1.1), s.sy, crown);
    const rgb = linearRGB(k % 2 ? 'leafDark' : 'leaf');
    // Lower leaves sit in shade, so their colour darkens.
    items.push({ g, rgb, partId: 1 + k, aoAt: (y: number) => 0.6 + 0.4 * Math.min(1, Math.max(0, (y - s.crownY + s.r) / (2 * s.r))) });
  }
  const m = merge(items);
  // Bake the AO into colour; trees use plain vertex colour.
  for (let i = 0; i < m.ao.length; i++) for (let c = 0; c < 3; c++) m.col[i * 3 + c] *= m.ao[i];
  return m;
}
