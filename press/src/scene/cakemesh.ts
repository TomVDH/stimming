// The sponge cake mesh: a turned profile of two sponges, cream and jam,
// and a domed top. It squashes, the cream oozes, and it slowly half recovers.
import { LatheGeometry, Mesh, MeshPhysicalMaterial, Vector2 } from 'three';
import { reduced } from '../../../shared/stim.js';
import { room } from '../env.ts';
import { CAKE, cakeLayers } from '../cake.ts';
import { cakeMaps } from './finish.ts';
import { scene } from './world.ts';

// Profile points: bottom, lower side, cream, upper side, top.
const B = 8, L = 14, F = 8, U = 14, T = 12, SEG = 96;
const N = B + L + F + U + T;
const v = (j: number) => j / (N - 1);
const edges = [v(B - 0.5), v(B + L - 0.5), v(B + L + F - 0.5), v(B + L + F + U - 0.5)];

const geo = new LatheGeometry(Array.from({ length: N }, () => new Vector2(0.1, 0)), SEG);
const cake = new MeshPhysicalMaterial({ ...cakeMaps(171, edges), roughness: 1, metalness: 0, bumpScale: 1.5, sheen: 0.3, sheenColor: 0xffd9a0, sheenRoughness: 0.7, envMap: room, envMapIntensity: 0.4 });
export const cakeMesh = new Mesh(geo, cake);
cakeMesh.visible = false;
scene.add(cakeMesh);

const pos = geo.attributes.position, a = pos.array as Float32Array;
const nrm = geo.attributes.normal, na = nrm.array as Float32Array;
const prof = new Float32Array(N * 2);
let phase = 0;

function profile(d: number) {
  const R = CAKE.r, { sponge: s, dome, squeeze: q } = cakeLayers(d);
  // The crumb barrels a little and the crust wrinkles in folds.
  const side = (t: number) => R * (1 + 0.05 * q * (1 - (2 * t - 1) ** 2)) + 0.012 * q * Math.sin(t * Math.PI * 6 + phase);
  // The cream sits a little in, then oozes out as the sponges close.
  const cream = R * (0.97 + 0.25 * q);
  let k = 0;
  const put = (r: number, y: number) => { prof[k++] = r; prof[k++] = y; };
  for (let i = 0; i < B; i++) put(R * 0.97 * i / (B - 1), 0);
  for (let i = 0; i < L; i++) { const t = i / (L - 1); put(side(t), 0.006 + (s - 0.006) * t); }
  for (let i = 0; i < F; i++) { const t = i / (F - 1); put(R * 0.97 + (cream - R * 0.97) * Math.sin(Math.PI * t), s + CAKE.fill * t); }
  const base = s + CAKE.fill;
  for (let i = 0; i < U; i++) { const t = i / (U - 1); put(side(t), base + (s - 0.008) * t); }
  for (let i = T - 1; i >= 0; i--) { const u = i / (T - 1); put(R * 0.985 * u, base + s + dome * (1 - u * u)); }
}
function draw(d: number) {
  profile(d);
  for (let i = 0; i <= SEG; i++) {
    const phi = i / SEG * Math.PI * 2, sn = Math.sin(phi), cs = Math.cos(phi);
    for (let j = 0; j < N; j++) {
      const o = (i * N + j) * 3;
      a[o] = prof[j * 2] * sn; a[o + 1] = prof[j * 2 + 1]; a[o + 2] = prof[j * 2] * cs;
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  // The seam: the first and last ring share one normal.
  for (let j = 0; j < N; j++) {
    const s = j * 3, e = (SEG * N + j) * 3;
    for (let c = 0; c < 3; c++) na[s + c] = na[e + c] = (na[s + c] + na[e + c]) / 2;
  }
  nrm.needsUpdate = true;
  geo.computeBoundingSphere();
}

// The depth on show, and the depth the crumb is coming back to.
let cur = 0, goal = 0;
// Show crush depth d. A squash shows at once; the crumb recovers slowly.
export function shapeCake(d: number) {
  goal = d;
  if (d >= cur || reduced()) { cur = d; draw(cur); }
}
// One frame: the crumb creeps back up. Returns true while it moves.
export function stepCake(dt: number) {
  if (cur - goal < 1e-4) return false;
  cur = Math.max(goal, cur - (cur - goal) * (1 - Math.exp(-2.2 * dt)) - 0.002 * dt);
  draw(cur);
  return true;
}
// A fresh cake: whole and domed.
export function newCake() {
  phase = Math.random() * Math.PI * 2;
  cur = goal = 0;
  draw(0);
}
newCake();
