// Load order: fish/school runs first.
import './school.ts';
import { BufferAttribute, BufferGeometry, Points, PointsMaterial } from 'three';
import { onLeave, scene } from '../setup.ts';
import { DX, LENGTH, WIDTH } from '../sim/bed.ts';
import { bed, field, sample } from '../sim/solve.ts';
import { onDig } from './school.ts';

// Each tail beat of a digging female lifts a puff of fine gravel and silt.
const N = 600;
// Grains a beat.
const PER_BEAT = 12;
const LIFE = 2.5;

const pos = new Float32Array(N * 3);
const vel = new Float32Array(N * 3);
const age = new Float32Array(N).fill(LIFE);
const geo = new BufferGeometry();
geo.setAttribute('position', new BufferAttribute(pos, 3));
const mat = new PointsMaterial({ color: 0x8a7a5e, size: 0.035, sizeAttenuation: true, transparent: true, opacity: 0.8, depthWrite: false });
const points = new Points(geo, mat);
points.frustumCulled = false;
scene.add(points);

let next = 0;
const ci = (z: number): number => (z + WIDTH / 2) / DX;
const cj = (x: number): number => (x + LENGTH / 2) / DX;
onDig((x, z) => {
  const b = sample(bed.z, ci(z), cj(x));
  for (let k = 0; k < PER_BEAT; k++) {
    const n = next;
    next = (next + 1) % N;
    pos.set([x + (Math.random() - 0.5) * 0.3, b + 0.03, z + (Math.random() - 0.5) * 0.3], n * 3);
    vel.set([(Math.random() - 0.5) * 0.2, 0.15 + Math.random() * 0.2, (Math.random() - 0.5) * 0.2], n * 3);
    age[n] = 0;
  }
});

// dt: the simulated seconds since the last call.
export function stepPlume(dt: number): void {
  if (dt <= 0) return;
  for (let n = 0; n < N; n++) {
    if (age[n] >= LIFE) { pos[n * 3 + 1] = -50; continue; }
    age[n] += dt;
    const x = pos[n * 3], z = pos[n * 3 + 2];
    // The current carries the grains off; they sink as they slow.
    const u = field.at >= 0 ? sample(field.v, ci(z), cj(x)) : 0;
    const w = field.at >= 0 ? sample(field.u, ci(z), cj(x)) : 0;
    vel[n * 3 + 1] -= 0.25 * dt;
    pos[n * 3] += (vel[n * 3] + u * 0.8) * dt;
    pos[n * 3 + 1] = Math.max(sample(bed.z, ci(z), cj(x)) + 0.01, pos[n * 3 + 1] + vel[n * 3 + 1] * dt);
    pos[n * 3 + 2] += (vel[n * 3 + 2] + w * 0.8) * dt;
  }
  geo.attributes.position.needsUpdate = true;
}

onLeave(() => { geo.dispose(); mat.dispose(); });
