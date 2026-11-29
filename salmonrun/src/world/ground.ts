// Load order: sim/fine runs first.
import '../sim/fine.ts';
import {
  BufferAttribute, BufferGeometry, Color, DataTexture, DirectionalLight, Fog, HemisphereLight, LinearFilter, Mesh,
  MeshStandardMaterial, RedFormat, UnsignedByteType,
} from 'three';
import { onLeave, scene } from '../setup.ts';
import { createNoise2D } from 'simplex-noise';
import { DX, LENGTH, NX, NY, WIDTH, outerHeight, valley } from '../sim/bed.ts';
import { detailed } from './detail.ts';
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

// A grey-green forest haze.
scene.fog = new Fog(0x36413a, 14, 62);

// Overcast coastal light under a high canopy: a soft sky and a weak sun.
export const HEMI = new HemisphereLight(0xb4c2b8, 0x2a3122, 1.5);
export const SUN = new DirectionalLight(0xfff1dc, 1.2);
SUN.position.set(-8, 14, -6);
scene.add(HEMI, SUN);

const noise = createNoise2D(() => 0.37);
const gravel = new Color(0x7d7060), spawnGravel = new Color(0x8f826d), stone = new Color(0x5e5c54), mud = new Color(0x3a3024);
const moss = new Color(0x4d6a26), deepMoss = new Color(0x34501c), duff = new Color(0x5a4532), litter = new Color(0x6b4e30);
const c = new Color(), t = new Color(), w = new Color();

// The ground colour at a point; xs, ys in grid metres, b the height.
// sub: the first water depth there; rock: the boulder share.
function groundColour(xs: number, ys: number, b: number, sub: number, rock: number): Color {
  const n = 0.5 + 0.5 * noise(xs * 0.35, ys * 0.35), m = 0.5 + 0.5 * noise(xs * 1.7 + 9, ys * 1.7);
  const above = b - (valley(ys) - 0.14);
  // The bed: gravel in the shallows, darker mud in the pools.
  w.copy(gravel).lerp(mud, Math.min(1, Math.max(0, -above) * 1.2) * 0.6 + 0.2 * m);
  // The bank: moss near the water and in the hollows, needle duff up the slope.
  c.copy(moss).lerp(deepMoss, m);
  t.copy(duff).lerp(litter, m);
  c.lerp(t, Math.min(1, Math.max(0, (above - 0.6) * 0.9 + (n - 0.5) * 1.2)));
  // The splash line: dark wet mud just above the water.
  c.lerp(mud, Math.max(0, 1 - (above - 0.05) / 0.25) * 0.7);
  // Bed to bank by height, with a noisy edge, so no cell grid shows.
  const j = (n - 0.5) * 0.12 + (m - 0.5) * 0.05;
  const k = Math.min(1, Math.max(0, (above + 0.02 - j) / 0.16));
  c.lerp(w, 1 - k * k * (3 - 2 * k));
  // Boulders are grey; dry ones carry a moss cap.
  if (rock > 0.05) {
    t.copy(stone).lerp(moss, sub > 0 ? 0 : 0.45 * m);
    c.lerp(t, Math.min(1, rock * 1.4));
  }
  return c;
}

// Gravel and mud have little colour; moss and duff have more.
// The grey parts of the ground take a pebble pattern and a pebble bump.
const PEBBLE = 'smoothstep(0.09, 0.03, max(max(vColor.r, vColor.g), vColor.b) - min(min(vColor.r, vColor.g), vColor.b))';
const GROUND_COLOUR = `
float g = dFbm(P.xz * 2.2);
diffuseColor.rgb *= 0.72 + 0.56 * g;
// Fine moss and grit grain.
diffuseColor.rgb *= 0.88 + 0.24 * dNoise(P.xz * 23.0);
// Pebbles: light stones with dark gaps between them.
float stones = smoothstep(0.35, 0.65, dNoise(P.xz * 26.0)) * 0.6 + smoothstep(0.4, 0.7, dNoise(P.xz * 61.0 + 7.0)) * 0.4;
diffuseColor.rgb *= mix(1.0, 0.62 + 0.7 * stones, ${PEBBLE});`;
const GROUND_HEIGHT = `0.012 * dFbm(P.xz * 9.0) + 0.004 * dNoise(P.xz * 37.0) + ${PEBBLE} * 0.012 * dNoise(P.xz * 26.0)`;

// Redd ovals: the pale cleaned gravel a female digs, one byte per cell.
// play/tally.ts writes it; the ground lightens where it is set.
export const reddData = new Uint8Array(NX * NY);
export const reddTex = new DataTexture(reddData, NX, NY, RedFormat, UnsignedByteType);
reddTex.minFilter = reddTex.magFilter = LinearFilter;
reddTex.needsUpdate = true;
const REDD_COLOUR = `
vec2 ruv = vec2((P.z + uReach.y * 0.5) / uReach.y, (P.x + uReach.x * 0.5) / uReach.x);
float oval = all(greaterThan(ruv, vec2(0.0))) && all(lessThan(ruv, vec2(1.0))) ? texture(uRedd, ruv).r : 0.0;
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.8 + vec3(0.05, 0.045, 0.03), oval * 0.75);`;

export function groundMaterial(): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
  detailed(m, 'world', GROUND_COLOUR + REDD_COLOUR, GROUND_HEIGHT, 'uniform sampler2D uRedd;\nuniform vec2 uReach;',
    { uRedd: { value: reddTex }, uReach: { value: [LENGTH, WIDTH] } });
  return m;
}

/* ---------- the bed: gravel in the channel, moss on the banks ---------- */
const pos = new Float32Array(NX * NY * 3);
const col = new Float32Array(NX * NY * 3);
for (let j = 0; j < NY; j++) {
  for (let i = 0; i < NX; i++) {
    const k = j * NX + i;
    // The step logs' ridges stay out of the ground; the log meshes show them.
    pos.set([worldX(j), bed.z[k] - bed.ridge[k], worldZ(i)], k * 3);
    const g = groundColour((i + 0.5) * DX, (j + 0.5) * DX, bed.z[k] - bed.ridge[k], bed.h0[k], bed.rock[k]);
    col.set([g.r, g.g, g.b], k * 3);
  }
}
const geo = new BufferGeometry();
geo.setAttribute('position', new BufferAttribute(pos, 3));
geo.setAttribute('color', new BufferAttribute(col, 3));
geo.setIndex(gridIndex());
geo.computeVertexNormals();
export const ground = new Mesh(geo, groundMaterial());
scene.add(ground);

/* ---------- the valley past the grid ---------- */
// A coarse skirt carries the valley sides and the reach beyond into the haze.
// Inside the grid it drops 3 m, so it never covers the bed or the water.
const SKIRT = 120, CELL = 1;
const sn = SKIRT / CELL + 1;
const spos = new Float32Array(sn * sn * 3), scol = new Float32Array(sn * sn * 3);
const sidx: number[] = [];
for (let r = 0; r < sn; r++) {
  for (let q = 0; q < sn; q++) {
    const x = -SKIRT / 2 + q * CELL, z = -SKIRT / 2 + r * CELL;
    const xs = z + WIDTH / 2, ys = x + LENGTH / 2;
    const inside = Math.min(xs, WIDTH - xs, ys, LENGTH - ys);
    const b = outerHeight(xs, ys) - 3 * Math.min(1, Math.max(0, inside - 0.6));
    const k = r * sn + q;
    spos.set([x, b, z], k * 3);
    const g = groundColour(xs, ys, b + 1, 0, 0);
    scol.set([g.r, g.g, g.b], k * 3);
    if (r < sn - 1 && q < sn - 1) sidx.push(k, k + sn, k + 1, k + 1, k + sn, k + sn + 1);
  }
}
const sgeo = new BufferGeometry();
sgeo.setAttribute('position', new BufferAttribute(spos, 3));
sgeo.setAttribute('color', new BufferAttribute(scol, 3));
sgeo.setIndex(sidx);
sgeo.computeVertexNormals();
export const skirt = new Mesh(sgeo, groundMaterial());
scene.add(skirt);

onLeave(() => {
  geo.dispose(); (ground.material as MeshStandardMaterial).dispose();
  sgeo.dispose(); (skirt.material as MeshStandardMaterial).dispose();
});

// The ground height at a world point: the bed inside the grid, the skirt past it.
export function groundAt(x: number, z: number): number {
  const xs = z + WIDTH / 2, ys = x + LENGTH / 2;
  if (xs < 0 || xs > WIDTH || ys < 0 || ys > LENGTH) return outerHeight(xs, ys);
  const i = Math.min(NX - 1, Math.floor(xs / DX)), j = Math.min(NY - 1, Math.floor(ys / DX));
  return bed.z[j * NX + i];
}

// The first water depth at a world point; zero past the grid.
export function wetAt(x: number, z: number): number {
  const xs = z + WIDTH / 2, ys = x + LENGTH / 2;
  if (xs < 0 || xs > WIDTH || ys < 0 || ys > LENGTH) return 0;
  return bed.h0[Math.min(NY - 1, Math.floor(ys / DX)) * NX + Math.min(NX - 1, Math.floor(xs / DX))];
}

// Redraws the bed in a rect after a keeper's edit, with a two-cell margin.
// Painted spawning gravel shows paler than the creek's own bed.
export function refreshGround(rect: { i0: number; j0: number; i1: number; j1: number }): void {
  const i0 = Math.max(0, rect.i0 - 2), i1 = Math.min(NX - 1, rect.i1 + 2);
  const j0 = Math.max(0, rect.j0 - 2), j1 = Math.min(NY - 1, rect.j1 + 2);
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const k = j * NX + i;
      pos[k * 3 + 1] = bed.z[k] - bed.ridge[k];
      const g = groundColour((i + 0.5) * DX, (j + 0.5) * DX, bed.z[k] - bed.ridge[k], bed.h0[k], bed.rock[k]);
      if (bed.gravel[k] > 0) g.lerp(spawnGravel, 0.85);
      col.set([g.r, g.g, g.b], k * 3);
    }
  }
  geo.attributes.position.needsUpdate = true;
  geo.attributes.color.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
}
