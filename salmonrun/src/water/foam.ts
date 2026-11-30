// Load order: water/mist runs first.
import './mist.ts';
import {
  BufferAttribute, BufferGeometry, CanvasTexture, Points, PointsMaterial,
} from 'three';
import { onLeave, scene } from '../setup.ts';
import { DX, LENGTH, NX, NY, WIDTH } from '../sim/bed.ts';
import { bed, field, readBack, sample } from '../sim/solve.ts';

// Foam flecks: small bits of froth that the solved flow carries away.
// Each fleck lives a few seconds; new ones start where the solve makes foam.
const N = 9000;
// New flecks per second at full foam cover over the whole reach.
const BIRTHS = 1400;
// Long lives let the flow gather flecks into rafts along the seams.
const LIFE = 16;
// Seconds between readbacks of the flow.
const READ_EVERY = 0.2;

const ci = new Float32Array(N), cj = new Float32Array(N), age = new Float32Array(N).fill(LIFE), life = new Float32Array(N).fill(LIFE);
const pos = new Float32Array(N * 3);
const alpha = new Float32Array(N);
const geo = new BufferGeometry();
geo.setAttribute('position', new BufferAttribute(pos, 3));
geo.setAttribute('aAlpha', new BufferAttribute(alpha, 1));

// A soft round fleck.
function disc(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.45, 'rgba(255,255,255,0.75)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 32, 32);
  return new CanvasTexture(c);
}
const tex = disc();
const mat = new PointsMaterial({ color: 0xa8a497, size: 0.09, map: tex, transparent: true, depthWrite: false, sizeAttenuation: true });
mat.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float aAlpha;\nvarying float vAlpha;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlpha = aAlpha;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying float vAlpha;')
    .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vAlpha;');
};
const points = new Points(geo, mat);
points.frustumCulled = false;
points.renderOrder = 2;
// Flecks hide under the water.
points.userData.above = true;
scene.add(points);

let sinceRead = 0;
let births = 0;
let next = 0;

// A fleck starts at a cell, in a small cluster with its neighbours.
function spawn(i: number, j: number): void {
  const n = next;
  next = (next + 1) % N;
  ci[n] = i + (Math.random() - 0.5) * 0.8;
  cj[n] = j + (Math.random() - 0.5) * 0.8;
  age[n] = 0;
  life[n] = LIFE * (0.5 + Math.random());
}

// dt: the simulated seconds since the last call.
export function stepFoam(dt: number): void {
  if (dt <= 0) return;
  sinceRead += dt;
  if (sinceRead > READ_EVERY) { sinceRead = 0; readBack(); }
  if (field.at < 0) return;
  // Births: random cells, kept in proportion to their foam cover.
  births += BIRTHS * dt;
  let tries = Math.floor(births) * 6;
  while (births >= 1 && tries-- > 0) {
    const i = Math.floor(Math.random() * NX), j = Math.floor(Math.random() * NY);
    const k = j * NX + i;
    // Thick foam makes most of the flecks.
    if (field.h[k] < 0.02 || Math.random() > field.f[k] * field.f[k]) continue;
    const cluster = 4 + Math.floor(Math.random() * 6);
    for (let c = 0; c < cluster; c++) spawn(i + 0.5, j + 0.5);
    births -= cluster;
  }
  births = Math.min(births, BIRTHS);
  for (let n = 0; n < N; n++) {
    if (age[n] >= life[n]) { alpha[n] = 0; continue; }
    age[n] += dt;
    const h = sample(field.h, ci[n], cj[n]);
    if (h < 0.01 || cj[n] > NY - 1) { age[n] = life[n]; alpha[n] = 0; continue; }
    // A fleck drifts with the surface and wanders a little.
    ci[n] += dt * (sample(field.u, ci[n], cj[n]) / DX + (Math.random() - 0.5) * 0.5);
    cj[n] += dt * (sample(field.v, ci[n], cj[n]) / DX + (Math.random() - 0.5) * 0.5);
    const x = cj[n] * DX - LENGTH / 2, z = ci[n] * DX - WIDTH / 2;
    pos[n * 3] = x;
    pos[n * 3 + 1] = sample(bed.z, ci[n], cj[n]) + h + 0.006;
    pos[n * 3 + 2] = z;
    // Fade in fast, thin out slowly.
    const t = age[n] / life[n];
    alpha[n] = Math.min(1, t * 8) * (1 - t) * 0.9;
  }
  geo.attributes.position.needsUpdate = true;
  geo.attributes.aAlpha.needsUpdate = true;
}

onLeave(() => { geo.dispose(); mat.dispose(); tex.dispose(); });
