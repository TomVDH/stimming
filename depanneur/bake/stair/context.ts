// The street without the curved stair, as plain triangles, and the ground snow as heights.
import { writeFileSync } from 'node:fs';
import { Mesh, type Material } from 'three/webgpu';
import { createStreet } from '@dep/scene/street.ts';
import { createSnow } from '@dep/snow/grid.ts';
import { M } from '@dep/scene/kit.ts';
import { BRICK } from '@dep/scene/brick.ts';
const out = process.argv[2];
const names = new Map<Material, string>();
for (const [k, m] of Object.entries(M)) names.set(m as Material, k);
for (const [k, m] of Object.entries(BRICK)) names.set(m as Material, 'brick_' + k);
const look: any = () => M.snow;
const parts: any[] = [], chunks: Float32Array[] = []; let at = 0;
const st = createStreet(look); let old = 0; st.stairs.traverse((o: any) => { if (o.isMesh) old += o.geometry.attributes.position.count / 3; }); console.log('today: stair tris', old); st.stairs.removeFromParent(); st.things.removeFromParent(); st.cars.removeFromParent();
st.group.updateMatrixWorld(true);
st.group.traverse((o: any) => {
  if (!o.isMesh) return;
  const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
  g.applyMatrix4(o.matrixWorld);
  const p = g.attributes.position.array as Float32Array, keep: number[] = [];
  for (let i = 0; i < p.length; i += 9) if (p[i] > -26 && p[i] < 9 && p[i + 2] > -24 && p[i + 2] < 8 && (p[i] > -9.7 || p[i + 2] > -1.5)) for (let k = 0; k < 9; k++) keep.push(p[i + k]);
  if (!keep.length) return;
  const m = o.material, c = m.color ?? { r: .5, g: .5, b: .5 };
  parts.push({ name: names.get(m) ?? m.type, color: [c.r, c.g, c.b], glow: !!m.isMeshBasicMaterial, clear: !!m.transparent, at, n: keep.length });
  chunks.push(new Float32Array(keep)); at += keep.length;
});
const s = createSnow(), grid = new Float32Array(s.nx * s.nz);
for (let k = 0; k < grid.length; k++) grid[k] = s.ground[k] + s.h[k];
const all = new Float32Array(at); let q = 0; for (const c of chunks) { all.set(c, q); q += c.length; }
writeFileSync(out + '/context.bin', Buffer.from(all.buffer));
writeFileSync(out + '/snowgrid.bin', Buffer.from(grid.buffer));
writeFileSync(out + '/context.json', JSON.stringify({ parts, grid: { nx: s.nx, nz: s.nz, x0: -11, z0: -11, cell: .05 } }));
console.log(parts.map(p => `${p.name} ${p.n / 9}${p.clear ? ' clear' : ''}${p.glow ? ' glow' : ''} ${p.color.map((v: number) => v.toFixed(3))}`).join('\n'));
