// Load order: world/ground runs first.
import './ground.ts';
import { BufferGeometry, CylinderGeometry, Mesh, MeshStandardMaterial } from 'three';
import { createNoise2D } from 'simplex-noise';
import { onLeave, scene } from '../setup.ts';
import { DX, LENGTH, NX, STEPS, WIDTH, centre, halfWidth } from '../sim/bed.ts';
import { bed } from '../sim/solve.ts';
import { groundAt } from './ground.ts';
import { detailed } from './detail.ts';

const noise = createNoise2D(() => 0.61);

// A log along local x: length len, radius r, a little lumpy and bowed.
export function logGeometry(len: number, r: number, seed: number): BufferGeometry {
  const g = new CylinderGeometry(r, r * 0.92, len, 28, Math.max(8, Math.round(len * 4)), false);
  g.rotateZ(Math.PI / 2);
  const p = g.attributes.position;
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), y = p.getY(k), z = p.getZ(k);
    const a = Math.atan2(z, y);
    const s = 1 + 0.07 * noise(x * 0.9 + seed, a * 1.3) + 0.03 * noise(x * 4 + seed, a * 4);
    // A slight sag along its length.
    p.setXYZ(k, x, y * s - 0.04 * len * (1 - (2 * x / len) ** 2) * 0.3, z * s);
  }
  g.computeVertexNormals();
  return g;
}

// Bark: wet ridged cedar, with moss on the top of the log.
const BARK = `
float ang = atan(P.z, P.y);
float up = P.y / max(length(P.yz), 1e-3);
float ridge = dNoise(vec2(P.x * 1.4, ang * 9.0)) * 0.7 + dNoise(vec2(P.x * 5.0, ang * 30.0)) * 0.3;
vec3 bark = mix(vec3(0.05, 0.035, 0.024), vec3(0.11, 0.08, 0.055), ridge);
float m = smoothstep(0.15, 0.7, up + (dFbm(P.xz * 3.0) - 0.5) * 0.8);
vec3 moss = mix(vec3(0.07, 0.12, 0.03), vec3(0.14, 0.2, 0.05), dNoise(P.xz * 18.0));
diffuseColor.rgb = mix(bark, moss, m * MOSS);`;
const BARK_H = '0.012 * dNoise(vec2(P.x * 1.4, atan(P.z, P.y) * 9.0)) + 0.006 * dNoise(P.xz * 20.0)';

export function barkMaterial(moss: number): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ roughness: 0.85, metalness: 0 });
  m.defines = { MOSS: moss.toFixed(2) };
  detailed(m, 'local', BARK, BARK_H);
  return m;
}

const stepMat = barkMaterial(0.7);
const nurseMat = barkMaterial(1);
const logs: Mesh[] = [];

// One log across each step, on the sill, its ends buried in the banks.
STEPS.forEach((s, n) => {
  const ys = s - 0.45;
  const xc = centre(ys), hw = halfWidth(ys);
  const r = 0.34 + 0.06 * n;
  const len = 2 * hw + 4;
  // The log's top stands a little above the still pool.
  // The running creek rises 10 to 20 cm, so water pours over its low middle.
  const j = Math.round(ys / DX);
  let surface = -Infinity;
  for (let i = 0; i < NX; i++) if (bed.h0[j * NX + i] > 0) surface = Math.max(surface, bed.z[j * NX + i] + bed.h0[j * NX + i]);
  const log = new Mesh(logGeometry(len, r, n * 10), stepMat);
  log.position.set(ys - LENGTH / 2, surface - r + 0.22, xc - WIDTH / 2);
  log.rotation.y = Math.PI / 2 + (n ? -0.12 : 0.09);
  logs.push(log);
});

// Old nurse logs on the banks, deep in moss.
const NURSE: [number, number, number, number, number][] = [
  // x, z, yaw, length, radius
  [-6, -9.5, 0.25, 11, 0.55],
  [12, -13, -0.4, 9, 0.6],
  [-17, 7.5, 0.9, 7, 0.45],
];
NURSE.forEach(([x, z, yaw, len, r], n) => {
  const log = new Mesh(logGeometry(len, r, 40 + n * 10), nurseMat);
  log.position.set(x, groundAt(x, z) + r * 0.45, z);
  log.rotation.y = yaw;
  logs.push(log);
});

for (const l of logs) scene.add(l);

onLeave(() => { for (const l of logs) l.geometry.dispose(); stepMat.dispose(); nurseMat.dispose(); });
