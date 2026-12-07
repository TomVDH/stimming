// The meat: a mesh from the cone grid, rebuilt where cut.
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshStandardMaterial } from 'three';
import { clean, makeCone, rowY, stack } from './cone.ts';
import { MEAT_H, MEAT_Y0, R_BOT, R_TOP, spinning } from './scene/world.ts';

// Rows up the spit and columns round it.
const NH = 96;
const NA = 192;
export const cone = makeCone(NH, NA, MEAT_Y0, MEAT_H);

// The grey step: crust a little darker than a fresh cut.
const SKIN = [0.42, 0.4, 0.38];
const CUT = [0.66, 0.6, 0.57];

// The seam column repeats, so the mesh closes round the spit.
const W = NA + 1;
const pos = new Float32Array(NH * W * 3);
const nrm = new Float32Array(NH * W * 3);
const col = new Float32Array(NH * W * 3);
const idx = new Uint32Array((NH - 1) * NA * 6);
const sin = new Float32Array(W), cos = new Float32Array(W);
for (let j = 0; j < W; j++) { sin[j] = Math.sin(j / NA * Math.PI * 2); cos[j] = Math.cos(j / NA * Math.PI * 2); }
for (let i = 0, k = 0; i < NH - 1; i++) {
  for (let j = 0; j < NA; j++) {
    const a = i * W + j, b = a + W;
    idx.set([a, a + 1, b, b, a + 1, b + 1], k);
    k += 6;
  }
}
const geo = new BufferGeometry();
const aPos = new BufferAttribute(pos, 3), aNrm = new BufferAttribute(nrm, 3), aCol = new BufferAttribute(col, 3);
geo.setAttribute('position', aPos);
geo.setAttribute('normal', aNrm);
geo.setAttribute('color', aCol);
geo.setIndex(new BufferAttribute(idx, 1));
const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0 });
export const body = new Mesh(geo, mat);
// The mesh stays in view; culling costs a bounds pass per cut.
body.frustumCulled = false;
spinning.add(body);

// The top and bottom faces: a fan out to the end rows.
function fan(i: number, up: number) {
  const p = new Float32Array((W + 1) * 3), n = new Float32Array((W + 1) * 3), f = new Uint32Array(NA * 3);
  for (let v = 0; v <= W; v++) n[v * 3 + 1] = up;
  for (let j = 0; j < NA; j++) f.set(up > 0 ? [0, j + 2, j + 1] : [0, j + 1, j + 2], j * 3);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(p, 3));
  g.setAttribute('normal', new BufferAttribute(n, 3));
  g.setIndex(new BufferAttribute(f, 1));
  const m = new Mesh(g, new MeshStandardMaterial({ color: 0x6a625d, roughness: 0.8, side: DoubleSide }));
  m.frustumCulled = false;
  spinning.add(m);
  return { i, p, a: g.getAttribute('position') as BufferAttribute };
}
const ends = [fan(0, -1), fan(NH - 1, 1)];

const R = (i: number, j: number) => cone.r[i * NA + ((j % NA) + NA) % NA];

// Writes the rows the last cuts touched, and the normals beside them.
export function rebuild() {
  const c = cone;
  if (c.hi < c.lo) return;
  const a = Math.max(0, c.lo - 1), b = Math.min(NH - 1, c.hi + 1);
  const da = Math.PI * 2 / NA;
  for (let i = a; i <= b; i++) {
    const y = rowY(c, i);
    const i0 = Math.max(0, i - 1), i1 = Math.min(NH - 1, i + 1);
    for (let j = 0; j < W; j++) {
      const r = R(i, j);
      // Slopes round and up the spit set the normal.
      const rt = (R(i, j + 1) - R(i, j - 1)) / (2 * da);
      const ry = (R(i1, j) - R(i0, j)) / ((i1 - i0) * c.dy);
      const s = sin[j], o = cos[j];
      let nx = s - rt * o / r, ny = -ry, nz = o + rt * s / r;
      const l = 1 / Math.hypot(nx, ny, nz);
      nx *= l; ny *= l; nz *= l;
      const v = (i * W + j) * 3;
      pos[v] = r * s; pos[v + 1] = y; pos[v + 2] = r * o;
      nrm[v] = nx; nrm[v + 1] = ny; nrm[v + 2] = nz;
      const br = c.b[i * NA + (j % NA)];
      col[v] = CUT[0] + (SKIN[0] - CUT[0]) * br;
      col[v + 1] = CUT[1] + (SKIN[1] - CUT[1]) * br;
      col[v + 2] = CUT[2] + (SKIN[2] - CUT[2]) * br;
    }
  }
  const from = a * W * 3, count = (b - a + 1) * W * 3;
  for (const at of [aPos, aNrm, aCol]) { at.clearUpdateRanges(); at.addUpdateRange(from, count); at.needsUpdate = true; }
  for (const e of ends) {
    if (e.i < a || e.i > b) continue;
    const y = rowY(c, e.i);
    e.p[1] = y;
    for (let j = 0; j < W; j++) {
      const r = R(e.i, j), v = (j + 1) * 3;
      e.p[v] = r * sin[j]; e.p[v + 1] = y; e.p[v + 2] = r * cos[j];
    }
    e.a.needsUpdate = true;
  }
  clean(c);
}

// A fresh cone on the spit.
export function freshCone() {
  stack(cone, R_BOT, R_TOP, (Math.random() * 2 ** 31) | 0);
  rebuild();
}
freshCone();
