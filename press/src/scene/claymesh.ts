// The clay mesh: a soft-edged block that flows out into a round cake,
// with a swelling lip that splits at the edge.
import { BoxGeometry, Mesh, MeshPhysicalMaterial } from 'three';
import { room } from '../env.ts';
import { CLAY, clayShape, superR } from '../clay.ts';
import { clayMaps } from './finish.ts';
import { scene } from './world.ts';

const { w, h: H0, d: D, round: E } = CLAY;
const geo = new BoxGeometry(w, H0, D, 28, 18, 22);
const clay = new MeshPhysicalMaterial({ ...clayMaps(161), roughness: 1, metalness: 0, bumpScale: 1.2, clearcoat: 0.25, clearcoatRoughness: 0.5, envMap: room, envMapIntensity: 0.6 });
export const clayMesh = new Mesh(geo, clay);
clayMesh.visible = false;
scene.add(clayMesh);

const pos = geo.attributes.position, a = pos.array as Float32Array;
const nrm = geo.attributes.normal, na = nrm.array as Float32Array;
const count = pos.count;
// Per vertex: its angle in plan, its part of the plan radius, its height part.
const ang = new Float32Array(count), rho = new Float32Array(count), up = new Float32Array(count);
const start = clayShape(0);
// Vertices that share a spot, so the normals join across face seams.
const twins: number[][] = [];
{
  const hx = w / 2, hy = H0 / 2, hz = D / 2, seen = new Map<string, number[]>();
  for (let i = 0; i < count; i++) {
    let x = a[i * 3], y = a[i * 3 + 1], z = a[i * 3 + 2];
    // Round the box: pull each corner zone onto a ball of radius E.
    const cx = Math.max(-hx + E, Math.min(hx - E, x)), cy = Math.max(-hy + E, Math.min(hy - E, y)), cz = Math.max(-hz + E, Math.min(hz - E, z));
    const dx = x - cx, dy = y - cy, dz = z - cz, l = Math.hypot(dx, dy, dz);
    if (l > 1e-9) { x = cx + dx / l * E; y = cy + dy / l * E; z = cz + dz / l * E; }
    const t = Math.atan2(z, x);
    ang[i] = t;
    rho[i] = Math.hypot(x, z) / superR(t, start.a, start.b, start.n);
    up[i] = (y + hy) / H0;
    const key = `${x.toFixed(5)},${y.toFixed(5)},${z.toFixed(5)}`;
    const list = seen.get(key);
    if (list) list.push(i); else seen.set(key, [i]);
  }
  for (const l of seen.values()) if (l.length > 1) twins.push(l);
}

// Splits in the lip: where they open round the edge.
let splits: number[] = [];

// Bend the clay to crush depth d.
export function shapeClay(d: number) {
  const s = clayShape(d);
  // The lip splits once the cake is well spread.
  const open = Math.max(0, s.e - 0.9) * 0.14;
  for (let i = 0; i < count; i++) {
    const t = ang[i], k = 2 * up[i] - 1;
    let r = rho[i] * superR(t, s.a, s.b, s.n) * (1 + s.lip * (1 - k * k));
    if (open > 0) {
      let cut = 0;
      for (const at of splits) { const da = Math.atan2(Math.sin(t - at), Math.cos(t - at)); cut = Math.max(cut, Math.exp(-((da / 0.05) ** 2))); }
      r *= 1 - open * cut * rho[i] ** 8 * (1 - k * k);
    }
    a[i * 3] = Math.cos(t) * r; a[i * 3 + 1] = up[i] * s.h; a[i * 3 + 2] = Math.sin(t) * r;
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  for (const l of twins) {
    let x = 0, y = 0, z = 0;
    for (const i of l) { x += na[i * 3]; y += na[i * 3 + 1]; z += na[i * 3 + 2]; }
    const n = Math.hypot(x, y, z) || 1;
    for (const i of l) { na[i * 3] = x / n; na[i * 3 + 1] = y / n; na[i * 3 + 2] = z / n; }
  }
  nrm.needsUpdate = true;
  geo.computeBoundingSphere();
}
// A fresh block, with new places for the lip to split.
export function newClay() {
  splits = Array.from({ length: 5 + Math.floor(Math.random() * 3) }, () => Math.random() * Math.PI * 2);
  shapeClay(0);
}
newClay();
