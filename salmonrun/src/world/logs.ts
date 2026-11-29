// Load order: world/ground runs first.
import './ground.ts';
import {
  BufferAttribute, BufferGeometry, CanvasTexture, CylinderGeometry, DoubleSide, Mesh, MeshStandardMaterial, SRGBColorSpace, Vector3,
} from 'three';
import { createNoise2D } from 'simplex-noise';
import { onLeave, scene } from '../setup.ts';
import { DX, LENGTH, NX, STEPS, WIDTH, centre, halfWidth } from '../sim/bed.ts';
import { bed } from '../sim/solve.ts';
import { groundAt } from './ground.ts';
import { detailed } from './detail.ts';

const noise = createNoise2D(() => 0.61);

// A log along local x: length len, radius r, a little lumpy and bowed.
// The bark's radius scale at a point: x along the log, a round it (0 on top).
const lump = (x: number, a: number, seed: number): number => 1 + 0.07 * noise(x * 0.9 + seed, a * 1.3) + 0.03 * noise(x * 4 + seed, a * 4);
// The log's sag at x, as logGeometry bends it.
const sag = (x: number, len: number): number => 0.04 * len * (1 - (2 * x / len) ** 2) * 0.3;

export function logGeometry(len: number, r: number, seed: number): BufferGeometry {
  const g = new CylinderGeometry(r, r * 0.92, len, 28, Math.max(8, Math.round(len * 4)), false);
  g.rotateZ(Math.PI / 2);
  const p = g.attributes.position;
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), y = p.getY(k), z = p.getZ(k);
    const a = Math.atan2(z, y);
    const s = lump(x, a, seed);
    // A slight sag along its length.
    p.setXYZ(k, x, y * s - sag(x, len), z * s);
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

/* ---------- for BYY ---------- */
// Tom, 2026-11-29: "a small carved line on the step log, for BYY".
// Knife-cut letters on the top of the lower step log, near its bank end, out of the water.
function carving(): CanvasTexture {
  const c = document.createElement('canvas');
  // The strip is 0.27 by 0.07 m, so the canvas keeps that shape.
  c.width = 500; c.height = 128;
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  const draw = (): void => {
    const g = c.getContext('2d')!;
    g.clearRect(0, 0, c.width, c.height);
    g.font = '600 84px "Iosevka Term Slab", ui-monospace, monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // A cut sinks into the bark: the inner wall toward the light falls in shadow.
    // So: the letter dark, then pale wood shifted down-right, kept inside the letter.
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#20150c';
    g.fillText('for BYY', 250, 64);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = '#a5835a';
    g.fillText('for BYY', 254, 68);
    g.globalCompositeOperation = 'source-over';
    tex.needsUpdate = true;
  };
  draw();
  // The slab face may arrive after the first draw.
  void document.fonts?.ready.then(draw);
  return tex;
}

// A strip on the log's own bark: x0 along the log, about 6 cm tall, 0.27 m round the top.
function carveOn(log: Mesh, len: number, r: number, seed: number, x0: number): Mesh {
  const NU = 24, NV = 4, A = 0.4, H = 0.035;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const rAt = (x: number): number => r * 0.92 + r * 0.08 * (0.5 - x / len);
  for (let v = 0; v <= NV; v++) {
    for (let u = 0; u <= NU; u++) {
      const a = -A + (2 * A * u) / NU, x = x0 - H + (2 * H * v) / NV;
      // The mesh's vertices sit 25 cm apart, flatter than the bark noise between them.
      // 1.2 cm proud keeps the strip above the mesh everywhere.
      const R = rAt(x) * lump(x, a, seed) + 0.012;
      pos.push(x, Math.cos(a) * R - sag(x, len), Math.sin(a) * R);
      uv.push(u / NU, v / NV);
    }
  }
  for (let v = 0; v < NV; v++) for (let u = 0; u < NU; u++) {
    const k = v * (NU + 1) + u;
    idx.push(k, k + 1, k + NU + 1, k + 1, k + NU + 2, k + NU + 1);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new MeshStandardMaterial({ map: carving(), transparent: true, alphaTest: 0.4, roughness: 0.8, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
  const m = new Mesh(geo, mat);
  log.add(m);
  return m;
}

// The first point from the near bank end where the log's top is dry and clear of the ground.
function dryTop(log: Mesh, len: number, r: number): number {
  log.updateMatrixWorld(true);
  const p = new Vector3();
  for (let x = -len / 2 + 0.5; x < 0; x += 0.1) {
    log.localToWorld(p.set(x, r, 0));
    const i = Math.floor((p.z + WIDTH / 2) / DX), j = Math.floor((p.x + LENGTH / 2) / DX);
    const k = j * NX + i;
    if (k < 0 || k >= bed.h0.length || bed.h0[k] > 0) continue;
    if (p.y > bed.z[k] + 0.08) return x;
  }
  return -len / 2 + 1.2;
}

// Where the carving sits in the world, for the Dev test hooks.
export const carvedAt = new Vector3();
{
  const [low] = logs;
  const len = 2 * halfWidth(STEPS[0] - 0.45) + 4;
  // 40 cm in from the first dry point, clear of the log's rounded end.
  const x0 = dryTop(low, len, 0.34) + 0.4;
  carveOn(low, len, 0.34, 0, x0);
  low.localToWorld(carvedAt.set(x0, 0.34, 0));
}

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

onLeave(() => {
  for (const l of logs) {
    l.geometry.dispose();
    // The carving is the lower step log's child.
    for (const c of l.children) if (c instanceof Mesh) { c.geometry.dispose(); (c.material as MeshStandardMaterial).map?.dispose(); (c.material as MeshStandardMaterial).dispose(); }
  }
  stepMat.dispose(); nurseMat.dispose();
});
