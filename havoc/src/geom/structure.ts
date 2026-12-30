// Builds one structure's geometry from its plan: colour, baked AO and part id per vertex.
import { chamferBox, wedge, cylinder, cone } from './prims.ts';
import { PALETTE } from '../view/palette.ts';
import type { Mesh } from './prims.ts';
import type { Part, StructurePlan, Vec3 } from '../sim/structures.ts';

// One shape with its place, colour and part id.
export interface MergeItem {
  g: Mesh;
  at?: Vec3;
  rotY?: number;
  rgb: Vec3;
  partId: number;
  // Baked shade by world height.
  aoAt?(y: number): number;
}

export interface ColorMesh extends Mesh { col: Float32Array; ao: Float32Array; part: Float32Array }

// Models also pass plain hex colours, so the lookup takes any string.
const COLOURS: Record<string, string | undefined> = PALETTE;

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

export function linearRGB(key: string): Vec3 {
  const hex = COLOURS[key] ?? key;
  const n = parseInt(hex.slice(1), 16);
  return [toLinear(((n >> 16) & 255) / 255), toLinear(((n >> 8) & 255) / 255), toLinear((n & 255) / 255)];
}

// Joins plain meshes without colour.
function concat(list: Mesh[]) {
  const pos: number[] = [], nrm: number[] = [], idx: number[] = [];
  for (const m of list) {
    const base = pos.length / 3;
    pos.push(...m.pos); nrm.push(...m.nrm);
    for (const i of m.idx) idx.push(i + base);
  }
  return { pos: Float32Array.from(pos), nrm: Float32Array.from(nrm), idx: Uint32Array.from(idx) };
}

export function shapeGeometry(p: Part): Mesh {
  const [a, b, c] = p.size;
  if (p.shape === 'wedge') return wedge(a, b, c);
  if (p.shape === 'cyl') return cylinder(a / 2, b, 10);
  if (p.shape === 'cone') return cone(a / 2, b, 14);
  if (p.shape === 'sails') return concat([chamferBox(a, 1.4, c, 0.08), chamferBox(1.4, b, c, 0.08)]);
  return chamferBox(a, b, c, Math.min(0.14, Math.min(a, b, c) * 0.3));
}

// Concatenates shapes after rotating each about y and moving it into place.
export function merge(items: MergeItem[]): ColorMesh {
  let nv = 0, ni = 0;
  for (const it of items) { nv += it.g.pos.length / 3; ni += it.g.idx.length; }
  const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), col = new Float32Array(nv * 3);
  const ao = new Float32Array(nv), part = new Float32Array(nv), idx = new Uint32Array(ni);
  let v = 0, i = 0;
  for (const { g, rotY = 0, at = [0, 0, 0], rgb, partId, aoAt } of items) {
    const c = Math.cos(rotY), s = Math.sin(rotY), n = g.pos.length / 3;
    for (let k = 0; k < n; k++) {
      const x = g.pos[k * 3], y = g.pos[k * 3 + 1], z = g.pos[k * 3 + 2];
      const wx = x * c + z * s + at[0], wy = y + at[1], wz = -x * s + z * c + at[2];
      pos.set([wx, wy, wz], (v + k) * 3);
      const nx = g.nrm[k * 3], ny = g.nrm[k * 3 + 1], nz = g.nrm[k * 3 + 2];
      nrm.set([nx * c + nz * s, ny, -nx * s + nz * c], (v + k) * 3);
      col.set(rgb, (v + k) * 3);
      ao[v + k] = aoAt ? aoAt(wy) : 1;
      part[v + k] = partId;
    }
    for (let k = 0; k < g.idx.length; k++) idx[i + k] = g.idx[k] + v;
    v += n;
    i += g.idx.length;
  }
  return { pos, nrm, col, ao, part, idx };
}

// Contact shadow: darker near the ground, full light from 3 m up.
const groundAO = (y: number) => {
  const t = Math.min(1, Math.max(0, y / 3));
  return 0.55 + 0.45 * t * t * (3 - 2 * t);
};

export function buildPlanGeometry(plan: StructurePlan, partBase = 0) {
  return merge(plan.parts.map((p) => ({
    g: shapeGeometry(p),
    rotY: p.rotY,
    at: p.pos,
    rgb: linearRGB(p.color),
    partId: partBase + p.id,
    aoAt: groundAO,
  })));
}
