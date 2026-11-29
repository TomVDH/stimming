// Load order: water/surface runs first.
import '../water/surface.ts';
import { BufferAttribute, BufferGeometry, Points, PointsMaterial } from 'three';
import { modelHooks, onLeave, scene } from '../setup.ts';
import { DX, NX, NY } from '../sim/bed.ts';
import { bed, field, readBack } from '../sim/solve.ts';
import { worldX, worldZ } from '../world/ground.ts';

// Tracers ride the solved surface flow, as a model's particle view.
const N = 2400;
// A tracer lives this many seconds, then starts again upstream.
const LIFE = 40;
// Each tracer: cell position i, j and age.
const pi = new Float32Array(N), pj = new Float32Array(N), age = new Float32Array(N);
const pos = new Float32Array(N * 3);
const geo = new BufferGeometry();
geo.setAttribute('position', new BufferAttribute(pos, 3));
const mat = new PointsMaterial({ color: 0xf2f6f8, size: 0.07, sizeAttenuation: true, transparent: true, opacity: 0.85, depthWrite: false });
const points = new Points(geo, mat);
points.frustumCulled = false;
points.renderOrder = 2;
points.visible = false;
scene.add(points);

const at = (a: Float32Array, i: number, j: number): number => {
  const x = Math.min(NX - 1.001, Math.max(0, i - 0.5)), y = Math.min(NY - 1.001, Math.max(0, j - 0.5));
  const i0 = Math.floor(x), j0 = Math.floor(y), tx = x - i0, ty = y - j0, k = j0 * NX + i0;
  return (a[k] * (1 - tx) + a[k + 1] * tx) * (1 - ty) + (a[k + NX] * (1 - tx) + a[k + NX + 1] * tx) * ty;
};

// A new tracer starts at a wet cell anywhere on the reach.
function spawn(n: number, upstream: boolean): void {
  for (let t = 0; t < 40; t++) {
    const i = Math.random() * NX, j = upstream ? Math.random() * 8 : Math.random() * NY;
    if (at(field.h, i, j) > 0.03) { pi[n] = i; pj[n] = j; age[n] = Math.random() * LIFE * 0.2; return; }
  }
  age[n] = LIFE;
}

let seeded = false;
export let tracersOn = false;
modelHooks.tracers = (on: boolean) => { tracersOn = on; points.visible = on; if (on) readBack(); };

// dt: the simulated seconds since the last call.
export function stepTracers(dt: number): void {
  if (!tracersOn) return;
  readBack();
  if (field.at < 0) return;
  if (!seeded) { for (let n = 0; n < N; n++) spawn(n, false); seeded = true; }
  for (let n = 0; n < N; n++) {
    const i = pi[n], j = pj[n];
    const h = at(field.h, i, j);
    age[n] += dt;
    if (age[n] > LIFE || h < 0.01 || j >= NY - 1) { spawn(n, age[n] <= LIFE); continue; }
    pi[n] = i + dt * at(field.u, i, j) / DX;
    pj[n] = j + dt * at(field.v, i, j) / DX;
    const k = Math.min(NY - 1, Math.floor(pj[n])) * NX + Math.min(NX - 1, Math.max(0, Math.floor(pi[n])));
    pos[n * 3] = worldX(pj[n] - 0.5);
    pos[n * 3 + 1] = bed.z[k] + h + 0.01;
    pos[n * 3 + 2] = worldZ(pi[n] - 0.5);
  }
  geo.attributes.position.needsUpdate = true;
}

onLeave(() => { geo.dispose(); mat.dispose(); });
