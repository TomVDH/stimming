// Load order: play/guide runs first.
import './guide.ts';
import { Color, DynamicDrawUsage, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, SphereGeometry, Vector3 } from 'three';
import { onLeave, scene } from '../setup.ts';
import { DX, LENGTH, WIDTH } from '../sim/bed.ts';
import { bed, field, sample } from '../sim/solve.ts';
import type { YearState } from '../keeper/year.ts';
import { redds } from '../fish/school.ts';
import { toWorld } from './tally.ts';

// Fry: a few dozen small fish stand in for each redd that lived.
const MAX = 400;
const PER_REDD = 30;
// They come up over this share of spring, and leave as smolts after this share.
const EMERGE_BY = 0.15;
const LEAVE_AT = 0.66;

interface Fry { on: boolean; x: number; z: number; vx: number; vz: number; head: number; due: number; phase: number }
const fry: Fry[] = Array.from({ length: MAX }, () => ({ on: false, x: 0, z: 0, vx: 0, vz: 0, head: Math.PI, due: 0, phase: Math.random() * 6.28 }));

const geo = new SphereGeometry(1, 8, 6);
// Olive backs with a silver flank.
const mat = new MeshStandardMaterial({ color: 0x55604a, roughness: 0.35, metalness: 0.1 });
const mesh = new InstancedMesh(geo, mat, MAX);
mesh.instanceMatrix.setUsage(DynamicDrawUsage);
mesh.frustumCulled = false;
scene.add(mesh);
const tint = new Color();
for (let k = 0; k < MAX; k++) mesh.setColorAt(k, tint.setScalar(0.8 + Math.random() * 0.4));
// Every fry starts hidden; a fresh instance would be a 1 m sphere at the origin.
{
  const hide = new Matrix4().makeScale(0, 0, 0);
  for (let k = 0; k < MAX; k++) mesh.setMatrixAt(k, hide);
}

const ci = (z: number): number => (z + WIDTH / 2) / DX;
const cj = (x: number): number => (x + LENGTH / 2) / DX;
const at = (a: Float32Array, x: number, z: number): number => sample(a, ci(z), cj(x));

// Fry keep to water under 20 cm and slower than 0.3 m/s.
function cost(x: number, z: number): number {
  const h = at(field.h, x, z);
  if (h < 0.03) return 9;
  return Math.max(0, h - 0.2) * 4 + Math.max(0, Math.hypot(at(field.u, x, z), at(field.v, x, z)) - 0.3) * 4;
}

let season: string | null = null;
function spring(): void {
  let n = 0;
  for (const r of redds.all()) {
    if (!r.alive || r.eggs <= 0) continue;
    const [x, z] = toWorld(r.xs, r.ys);
    for (let k = 0; k < PER_REDD && n < MAX; k++, n++) {
      const f = fry[n];
      f.on = true; f.x = x + (Math.random() - 0.5) * 0.4; f.z = z + (Math.random() - 0.5) * 0.3;
      f.vx = f.vz = 0; f.head = Math.PI; f.due = Math.random() * EMERGE_BY;
    }
  }
  for (; n < MAX; n++) fry[n].on = false;
}

const m = new Matrix4(), q = new Quaternion(), p = new Vector3(), sc = new Vector3(), up = new Vector3(0, 1, 0);
// dt: the simulated seconds since the last call.
export function stepFry(dt: number, s: YearState): void {
  if (s.season !== season) {
    season = s.season;
    if (season === 'spring') spring();
    else for (const f of fry) f.on = false;
  }
  if (dt <= 0 || field.at < 0) return;
  fry.forEach((f, k) => {
    const up0 = f.on && s.t >= f.due;
    if (!up0) { m.compose(p.set(0, -50, 0), q.identity(), sc.setScalar(0)); mesh.setMatrixAt(k, m); return; }
    const wu = at(field.v, f.x, f.z), ww = at(field.u, f.x, f.z);
    f.phase += dt * 9;
    let gx: number, gz: number;
    if (s.t > LEAVE_AT) {
      // Smolts let the current take them downstream.
      gx = wu + 0.25; gz = ww;
    } else {
      // Fry slide toward the calm shallow edge and dart now and then.
      const dz = cost(f.x, f.z - 0.3) - cost(f.x, f.z + 0.3);
      const dx = cost(f.x - 0.3, f.z) - cost(f.x + 0.3, f.z);
      gx = Math.max(-0.2, Math.min(0.2, dx * 0.3)); gz = Math.max(-0.2, Math.min(0.2, dz * 0.3));
      if (Math.random() < dt * 0.5) { f.vx += (Math.random() - 0.5) * 0.6; f.vz += (Math.random() - 0.5) * 0.6; }
    }
    f.vx += (gx - f.vx) * Math.min(1, dt * 2);
    f.vz += (gz - f.vz) * Math.min(1, dt * 2);
    const nx = f.x + f.vx * dt, nz = f.z + f.vz * dt;
    if (at(field.h, nx, nz) > 0.03) { f.x = nx; f.z = nz; }
    if (f.x > LENGTH / 2 - 0.3) f.on = false;
    // Fry face into the current.
    f.head = Math.atan2(-ww, -wu);
    const y = at(bed.z, f.x, f.z) + at(field.h, f.x, f.z) - 0.04;
    q.setFromAxisAngle(up, -f.head + 0.15 * Math.sin(f.phase));
    m.compose(p.set(f.x, y, f.z), q, sc.set(0.024, 0.005, 0.0045));
    mesh.setMatrixAt(k, m);
  });
  mesh.instanceMatrix.needsUpdate = true;
}

// The fry alive now; the director aims the shallows shot at them.
export const fryCount = (): number => fry.filter(f => f.on).length;

onLeave(() => { geo.dispose(); mat.dispose(); mesh.dispose(); });
