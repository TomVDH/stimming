// The pot: a turned mesh built from the clay wall.
import { BufferAttribute, BufferGeometry, Mesh, MeshPhysicalMaterial } from 'three';
import { flopAt, height, LUMP, makeClay } from './clay.ts';
import type { Clay } from './clay.ts';
import { spinning } from './world.ts';
import { state } from './state.ts';

const SEGS = 48;
// Steps round the wheel, and extra profile points over the rim.
const AROUND = 72;
const RIM = 7;
const ROWS = (SEGS + 1) * 2 + RIM + 2;

export let clay: Clay = makeClay(SEGS);
export function newLump() { clay = makeClay(SEGS); state.dirty = true; }
export const clayHeight = () => height(clay);

const pos = new Float32Array(ROWS * AROUND * 3);
// Per vertex: height up the wall, and how deep the fingers marked it.
const wall = new Float32Array(ROWS * AROUND), mark = new Float32Array(ROWS * AROUND);
const geo = new BufferGeometry();
geo.setAttribute('position', new BufferAttribute(pos, 3));
geo.setAttribute('aWall', new BufferAttribute(wall, 1));
geo.setAttribute('aRing', new BufferAttribute(mark, 1));
// The grid wraps round, so the normals have no seam.
const idx: number[] = [];
for (let p = 0; p < ROWS - 1; p++) {
  for (let k = 0; k < AROUND; k++) {
    const a = p * AROUND + k, b = a + AROUND;
    const c = p * AROUND + (k + 1) % AROUND, d = c + AROUND;
    idx.push(a, b, c, b, d, c);
  }
}
geo.setIndex(idx);

// Wet grey clay: a thin film of slip shines over a soft body.
export const potMaterial = new MeshPhysicalMaterial({
  color: 0x77726b, roughness: 0.55, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.3,
});
// The throwing rings: slope of the ridges, and the gap between them in scene units.
export const RINGS = { uSlope: { value: 0.42 }, uGap: { value: 0.045 } };
potMaterial.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, RINGS);
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float aWall;\nattribute float aRing;\nvarying float vWall;\nvarying float vRing;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWall = aWall;\nvRing = aRing;');
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float uSlope;\nuniform float uGap;\nvarying float vWall;\nvarying float vRing;')
    // The ridges tilt the normal up and down the wall; the wet film follows them.
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      vec3 upV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
      vec3 along = upV - normal * dot(upV, normal);
      float lenA = length(along);
      // A hand never presses evenly, so the ridge depth drifts.
      float vary = 0.65 + 0.35 * sin(vWall * 23.0) * sin(vWall * 9.0 + 1.3);
      if (lenA > 1e-3) normal = normalize(normal - uSlope * vRing * vary * cos(6.2831853 * vWall / uGap) * along / lenA);`)
    .replace('#include <clearcoat_normal_fragment_begin>', '#ifdef USE_CLEARCOAT\nvec3 clearcoatNormal = normal;\n#endif');
};
const pot = new Mesh(geo, potMaterial);
pot.castShadow = true;
pot.receiveShadow = true;
spinning.add(pot);

// Per profile row: radius, height, and the ring centre.
const pr = new Float64Array(ROWS), py = new Float64Array(ROWS);
const px = new Float64Array(ROWS), pz = new Float64Array(ROWS);
// Rows above the fold's hinge flop over with it.
const above = new Uint8Array(ROWS);
let hingeR = 0, hingeY = 0;
const flop = new Float64Array(AROUND);
// Per profile row: the ring mark depth.
const pm = new Float64Array(ROWS);
const cosA = new Float64Array(AROUND), sinA = new Float64Array(AROUND);
for (let k = 0; k < AROUND; k++) { cosA[k] = Math.cos(k / AROUND * Math.PI * 2); sinA[k] = Math.sin(k / AROUND * Math.PI * 2); }

// The wall profile in (radius, height): outside up, over the rim, inside down, the floor.
function profile(c: Clay) {
  const n = c.n;
  const ys = new Float64Array(n + 1), cx = new Float64Array(n + 1), cz = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    ys[i + 1] = ys[i] + c.dl[i];
    // Each segment's shear carries every ring above it.
    cx[i + 1] = cx[i] + c.sx[i];
    cz[i + 1] = cz[i] + c.sz[i];
  }
  const rAt = (j: number) => j === 0 ? c.r[0] : j === n ? c.r[n - 1] : (c.r[j - 1] + c.r[j]) / 2;
  const tAt = (j: number) => j === 0 ? c.t[0] : j === n ? c.t[n - 1] : (c.t[j - 1] + c.t[j]) / 2;
  const mAt = (j: number) => j === 0 ? c.ring[0] : j === n ? c.ring[n - 1] : (c.ring[j - 1] + c.ring[j]) / 2;
  const h = c.fold >= 0 ? c.hinge : n + 1;
  hingeR = rAt(Math.min(h, n));
  hingeY = ys[Math.min(h, n)];
  above.fill(0);
  let q = 0;
  for (let j = 0; j <= n; j++) {
    above[q] = j > h ? 1 : 0;
    pm[q] = mAt(j);
    // The foot flares a little where it meets the wheel.
    pr[q] = rAt(j) + tAt(j) / 2 + (j === 0 ? 0.02 : 0);
    px[q] = cx[j]; pz[q] = cz[j];
    py[q++] = ys[j];
  }
  const rr = rAt(n), rt = tAt(n) / 2;
  for (let s = 1; s <= RIM; s++) {
    const a = Math.PI * s / (RIM + 1);
    above[q] = n > h ? 1 : 0;
    // The rim runs smooth.
    pm[q] = 0;
    pr[q] = rr + Math.cos(a) * rt;
    px[q] = cx[n]; pz[q] = cz[n];
    py[q++] = ys[n] + Math.sin(a) * rt;
  }
  const floor = Math.min(LUMP.floor, ys[n] * 0.5);
  for (let j = n; j >= 0; j--) {
    above[q] = j > h ? 1 : 0;
    // The inside takes the fingers' marks more softly.
    pm[q] = 0.6 * mAt(j);
    pr[q] = rAt(j) - tAt(j) / 2;
    px[q] = cx[j]; pz[q] = cz[j];
    py[q++] = Math.max(ys[j], floor);
  }
  pr[q] = pr[q - 1] * 0.5; px[q] = pz[q] = 0; pm[q] = 0; py[q++] = floor;
  pr[q] = 0; px[q] = pz[q] = 0; pm[q] = 0; py[q++] = floor;
}

export function rebuild() {
  if (!state.dirty) return;
  state.dirty = false;
  profile(clay);
  const folding = clay.fold >= 0;
  if (folding) for (let k = 0; k < AROUND; k++) flop[k] = flopAt(clay, k / AROUND * Math.PI * 2);
  let o = 0, v = 0;
  for (let p = 0; p < ROWS; p++) {
    for (let k = 0; k < AROUND; k++) {
      let r = pr[p], y = py[p];
      wall[v] = y;
      mark[v++] = pm[p];
      if (folding && above[p]) {
        // The wall above the hinge turns about it, out and down.
        const a = flop[k], ca = Math.cos(a), sa = Math.sin(a);
        const dr = r - hingeR, dy = y - hingeY;
        r = Math.max(0, hingeR + dr * ca + dy * sa);
        y = hingeY - dr * sa + dy * ca;
      }
      pos[o++] = px[p] + r * cosA[k];
      pos[o++] = y;
      pos[o++] = pz[p] + r * sinA[k];
    }
  }
  geo.attributes.position.needsUpdate = true;
  geo.attributes.aWall.needsUpdate = true;
  geo.attributes.aRing.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
}
