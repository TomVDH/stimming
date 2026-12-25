// Garden decor models: small multi-colour pieces, base at y = 0, front along +z.
import { chamferBox, wedge, cylinder, cone } from './prims.ts';
import { merge, linearRGB } from './structure.ts';
import type { Mesh } from './prims.ts';
import type { MergeItem } from './structure.ts';

const C = {
  shed: '#5F8070', shedRoof: '#3E4A52', door: '#4A5F54', glass: '#D6ECEE', frame: '#F2F0EA',
  wood: '#9A6B44', iron: '#3D4248', stone: '#CFC8BC', water: '#6FC3CC',
  gnomeRed: '#C8323C', gnomeBlue: '#3A63A8', skin: '#F1C9A5', beard: '#F6F3EC',
  mat: '#2B2E33', ring: '#4D7FB0', sheetA: '#F6F4EE', sheetB: '#E9A3B5', sheetC: '#9CC3E4',
  compost: '#6E5236', soil: '#4A3828', butt: '#3E6B4A', binA: '#3F6E4E', binB: '#2E3135', binC: '#3A6EA8',
  leaf: '#4F8A3E', pot: '#B5603C', hive: '#F1E3C6', hiveRoof: '#7A6A58', log: '#8A6040', logEnd: '#D2B286',
  petals: ['#E86FA0', '#F2C94C', '#8E6CC9', '#F6F2EA', '#D9483B'],
};

// Lays a vertical shape on its side, along x.
function onSide(g: Mesh) {
  const pos = Float32Array.from(g.pos), nrm = Float32Array.from(g.nrm);
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y] = [pos[i], pos[i + 1]];
    pos[i] = y; pos[i + 1] = -x;
    const [nx, ny] = [nrm[i], nrm[i + 1]];
    nrm[i] = ny; nrm[i + 1] = -nx;
  }
  return { pos, nrm, idx: g.idx };
}

const box = (w: number, h: number, d: number, x: number, y: number, z: number, col: string, b = 0.04, rotY = 0): MergeItem => ({ g: chamferBox(w, h, d, b), at: [x, y + h / 2, z], rgb: linearRGB(col), rotY, partId: 0 });
const cyl = (r: number, h: number, x: number, y: number, z: number, col: string, seg = 12): MergeItem => ({ g: cylinder(r, h, seg), at: [x, y + h / 2, z], rgb: linearRGB(col), partId: 0 });

const BUILD: Record<string, () => MergeItem[]> = {
  shed: () => [box(2.2, 2.0, 1.8, 0, 0, 0, C.shed, 0.06), { g: wedge(2.0, 0.55, 2.4), at: [0, 2.27, 0], rotY: Math.PI / 2, rgb: linearRGB(C.shedRoof), partId: 0 }, box(0.8, 1.6, 0.06, 0.4, 0, 0.92, C.door)],
  greenhouse: () => [box(2.8, 0.3, 2.0, 0, 0, 0, C.frame), box(2.7, 1.6, 1.9, 0, 0.3, 0, C.glass, 0.03), { g: wedge(1.9, 0.6, 2.7), at: [0, 2.2, 0], rotY: Math.PI / 2, rgb: linearRGB(C.glass), partId: 0 }],
  bench: () => [box(1.5, 0.08, 0.45, 0, 0.42, 0, C.wood), box(1.5, 0.42, 0.06, 0, 0.55, -0.2, C.wood), ...[-0.65, 0.65].map((x) => box(0.08, 0.42, 0.42, x, 0, 0, C.iron))],
  birdbath: () => [cyl(0.13, 0.75, 0, 0, 0, C.stone), cyl(0.42, 0.12, 0, 0.75, 0, C.stone, 16), cyl(0.34, 0.03, 0, 0.86, 0, C.water, 16)],
  gnome: () => [cyl(0.16, 0.3, 0, 0, 0, C.gnomeBlue), cyl(0.12, 0.14, 0, 0.3, 0, C.skin), box(0.18, 0.16, 0.08, 0, 0.24, 0.1, C.beard), { g: cone(0.15, 0.34, 10), at: [0, 0.6, 0], rgb: linearRGB(C.gnomeRed), partId: 0 }],
  trampoline: () => [cyl(1.6, 0.08, 0, 0.82, 0, C.ring, 20), cyl(1.42, 0.09, 0, 0.83, 0, C.mat, 20), ...[0, 1, 2, 3].map((k) => box(0.08, 0.82, 0.08, Math.cos(k * 1.57 + 0.78) * 1.4, 0, Math.sin(k * 1.57 + 0.78) * 1.4, C.iron))],
  washline: () => [box(0.08, 1.9, 0.08, -1.9, 0, 0, C.wood), box(0.08, 1.9, 0.08, 1.9, 0, 0, C.wood), box(3.8, 0.02, 0.02, 0, 1.8, 0, C.iron),
    box(0.7, 0.8, 0.03, -1.1, 0.98, 0, C.sheetA, 0.01), box(0.55, 0.65, 0.03, 0, 1.13, 0, C.sheetB, 0.01), box(0.7, 0.75, 0.03, 1.05, 1.03, 0, C.sheetC, 0.01)],
  picnic: () => [box(1.8, 0.07, 0.8, 0, 0.72, 0, C.wood), box(1.8, 0.06, 0.3, 0, 0.42, 0.62, C.wood), box(1.8, 0.06, 0.3, 0, 0.42, -0.62, C.wood), ...[-0.75, 0.75].map((x) => box(0.08, 0.72, 1.4, x, 0, 0, C.wood))],
  compost: () => [box(1.1, 0.85, 1.1, 0, 0, 0, C.compost, 0.05), box(0.95, 0.06, 0.95, 0, 0.82, 0, C.soil)],
  butt: () => [cyl(0.34, 0.9, 0, 0, 0, C.butt, 14), cyl(0.36, 0.05, 0, 0.9, 0, C.binB, 14)],
  bins: () => [C.binA, C.binB, C.binC].map((col, k) => box(0.55, 1.0, 0.6, (k - 1) * 0.62, 0, 0, col, 0.05)),
  flowers: () => [0, 1, 2, 3, 4].flatMap((k) => {
    const x = Math.cos(k * 1.26) * 0.42, z = Math.sin(k * 1.26) * 0.42;
    return [cyl(0.2, 0.22, x, 0, z, C.leaf, 8), box(0.24, 0.16, 0.24, x, 0.2, z, C.petals[k], 0.08)];
  }),
  pots: () => [0, 1, 2].flatMap((k) => {
    const x = (k - 1) * 0.38, s = [0.16, 0.2, 0.13][k];
    return [cyl(s, s * 1.6, x, 0, 0, C.pot, 10), box(s * 1.6, s * 1.2, s * 1.6, x, s * 1.6, 0, k === 1 ? C.petals[0] : C.leaf, 0.08)];
  }),
  beehive: () => [box(0.5, 0.18, 0.5, 0, 0, 0, C.iron), box(0.48, 0.26, 0.48, 0, 0.18, 0, C.hive), box(0.48, 0.26, 0.48, 0, 0.45, 0, C.hive), box(0.62, 0.08, 0.62, 0, 0.72, 0, C.hiveRoof)],
  logs: () => [[-0.32, 0.18, 0], [0.32, 0.18, 0], [0, 0.48, 0]].map(([z, y]) => ({ g: onSide(cylinder(0.18, 1.3, 10)), at: [0, y, z], rgb: linearRGB(C.log), partId: 0 })),
};

export const DECOR_KINDS = Object.keys(BUILD);

export function decorGeometry(kind: string) {
  return merge(BUILD[kind]());
}

// One picket fence bay, 1.2 m long along +z.
export function fenceBay() {
  return merge([
    box(0.08, 0.95, 0.08, 0, 0, -0.6, C.frame),
    box(0.04, 0.06, 1.2, 0, 0.3, 0, C.frame, 0.01),
    box(0.04, 0.06, 1.2, 0, 0.7, 0, C.frame, 0.01),
    ...[-0.3, 0, 0.3].map((z) => box(0.03, 0.85, 0.09, 0.02, 0, z, C.frame, 0.01)),
  ]);
}
