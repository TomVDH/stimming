// Load order: sim/solve runs first.
import '../sim/solve.ts';
import {
  BufferAttribute, BufferGeometry, Color, DirectionalLight, Fog, HemisphereLight, Mesh, MeshStandardMaterial,
} from 'three';
import { onLeave, scene } from '../setup.ts';
import { DX, LENGTH, NX, NY, WIDTH, valley } from '../sim/bed.ts';
import { bed } from '../sim/solve.ts';

// World axes: x runs downstream, y up, z toward the near bank.
export const worldX = (j: number): number => (j + 0.5) * DX - LENGTH / 2;
export const worldZ = (i: number): number => (i + 0.5) * DX - WIDTH / 2;
// The cell under a world point, or null outside the grid.
export function cellAt(x: number, z: number): [number, number] | null {
  const j = Math.floor((x + LENGTH / 2) / DX), i = Math.floor((z + WIDTH / 2) / DX);
  return i >= 0 && i < NX && j >= 0 && j < NY ? [i, j] : null;
}

// The grid's index list: two upward triangles per square of four cells.
export function gridIndex(): BufferAttribute {
  const idx = new Uint32Array((NX - 1) * (NY - 1) * 6);
  let n = 0;
  for (let j = 0; j < NY - 1; j++) {
    for (let i = 0; i < NX - 1; i++) {
      const k = j * NX + i;
      idx.set([k, k + 1, k + NX, k + 1, k + NX + 1, k + NX], n);
      n += 6;
    }
  }
  return new BufferAttribute(idx, 1);
}

scene.fog = new Fog(0x2a332c, 30, 70);

// Overcast coastal light: a soft sky and a weak sun.
const hemi = new HemisphereLight(0xb9c6c0, 0x2c3324, 1.6);
export const SUN = new DirectionalLight(0xfff1dc, 1.4);
SUN.position.set(-8, 14, -6);
scene.add(hemi, SUN);

/* ---------- the bed: gravel in the channel, moss on the banks ---------- */
const pos = new Float32Array(NX * NY * 3);
const col = new Float32Array(NX * NY * 3);
const gravel = new Color(0x8a7b66), wetRock = new Color(0x4a4136), moss = new Color(0x5f7040), duff = new Color(0x55493a);
const c = new Color();
for (let j = 0; j < NY; j++) {
  for (let i = 0; i < NX; i++) {
    const k = j * NX + i;
    pos.set([worldX(j), bed.z[k], worldZ(i)], k * 3);
    // Wet cells and the splash line are gravel; the bank above is moss.
    const wet = bed.h0[k];
    if (wet > 0) c.copy(gravel).lerp(wetRock, Math.min(1, wet * 1.5));
    // Low bank is moss; the higher bank turns to dry duff.
    else c.copy(moss).lerp(duff, Math.min(1, Math.max(0, (bed.z[k] - valley((j + 0.5) * DX) - 0.5) * 1.2)));
    col.set([c.r, c.g, c.b], k * 3);
  }
}
const geo = new BufferGeometry();
geo.setAttribute('position', new BufferAttribute(pos, 3));
geo.setAttribute('color', new BufferAttribute(col, 3));
geo.setIndex(gridIndex());
geo.computeVertexNormals();
export const ground = new Mesh(geo, new MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }));
scene.add(ground);

onLeave(() => { geo.dispose(); (ground.material as MeshStandardMaterial).dispose(); });
