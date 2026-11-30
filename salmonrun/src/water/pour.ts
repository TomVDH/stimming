// Load order: water/foam runs first.
import './foam.ts';
import { BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Mesh, MeshStandardMaterial } from 'three';
import { onLeave, scene } from '../setup.ts';
import { DX, LENGTH, STEP_LOGS, WIDTH, logSag } from '../sim/bed.ts';
import type { StepLog } from '../sim/bed.ts';
import { field, sample } from '../sim/solve.ts';
import { surfaceAt, timeU } from './surface.ts';

// The pour: the sheet of water that leaves each step log and falls into the pool.
// The height-field solve cannot curl over, so this sheet draws it.
// The solve gives each point of the crest its depth and speed.

const G = 9.81;
// Columns along each log, and rows down the fall.
const NC = 64;
// Rows on the log while the water clings to it, then rows in free fall.
const CLING = 4;
const FALL = 16;
const NR = CLING + FALL + 1;
// Under this crest depth no sheet shows, in metres.
const DRY = 0.008;
// The crest values ease toward each readback over this many seconds.
const EASE = 0.6;

const vert = `
attribute vec4 aPour;
varying vec4 vPour;
`;
// aPour: x metres along the log, y metres down the fall, z fall share 0 to 1, w sheet thickness in metres.
// The streaks run down the fall at the sheet's own speed; air turns it white as it falls.
const frag = `
uniform float uTime;
varying vec4 vPour;
varying float vShow;
float ph(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float pn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(ph(i), ph(i + vec2(1.0, 0.0)), f.x), mix(ph(i + vec2(0.0, 1.0)), ph(i + vec2(1.0, 1.0)), f.x), f.y);
}
`;

interface Sheet { log: StepLog; mesh: Mesh; pos: Float32Array; pour: Float32Array; show: Float32Array; h: Float32Array; v: Float32Array }

const mat = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0, transparent: true, depthWrite: false, side: DoubleSide });
mat.customProgramCacheKey = () => 'pour';
mat.onBeforeCompile = (shader) => {
  shader.uniforms.uTime = timeU;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${vert}attribute float aShow;\nvarying float vShow;`)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPour = aPour;\nvShow = aShow;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${frag}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
  float sAlong = vPour.x, sDown = vPour.y, fall = vPour.z, thick = vPour.w;
  // Streaks stretch down the fall and slide with it.
  float st = pn(vec2(sAlong * 14.0, sDown * 2.0 - uTime * 3.0)) * 0.6 + pn(vec2(sAlong * 37.0, sDown * 5.0 - uTime * 4.5)) * 0.4;
  // A thin sheet of tannin water shows amber; a thick one shows near black.
  vec3 T = exp(-vec3(1.2, 2.4, 4.6) * thick * 3.0);
  vec3 body = vec3(0.16, 0.085, 0.03) * T + vec3(0.012, 0.007, 0.003);
  body *= 0.75 + 0.5 * st;
  // Air: the sheet whitens as it falls and where it thins and tears.
  float air = smoothstep(0.1, 0.85, fall + (st - 0.5) * 0.5) + smoothstep(0.03, 0.006, thick) * 0.6;
  air = clamp(air, 0.0, 1.0);
  diffuseColor.rgb = mix(body, vec3(0.74, 0.71, 0.64), air);
  // The clear sheet is near opaque; it tears into spray at the foot.
  float tear = smoothstep(0.82, 1.0, fall) * (1.0 - st);
  diffuseColor.a = vShow * mix(0.8, 0.95, air) * (1.0 - tear);`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.12, 0.85, clamp(vPour.z * 1.2, 0.0, 1.0));');
};

function build(log: StepLog): Sheet {
  const geo = new BufferGeometry();
  const pos = new Float32Array(NC * NR * 3);
  const pour = new Float32Array(NC * NR * 4);
  const show = new Float32Array(NC * NR);
  geo.setAttribute('position', new BufferAttribute(pos, 3).setUsage(DynamicDrawUsage));
  geo.setAttribute('aPour', new BufferAttribute(pour, 4).setUsage(DynamicDrawUsage));
  geo.setAttribute('aShow', new BufferAttribute(show, 1).setUsage(DynamicDrawUsage));
  const idx: number[] = [];
  for (let c = 0; c < NC - 1; c++) for (let r = 0; r < NR - 1; r++) {
    const k = c * NR + r;
    idx.push(k, k + 1, k + NR, k + 1, k + NR + 1, k + NR);
  }
  geo.setIndex(idx);
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  // Drawn after the water surface; hidden under the water.
  mesh.renderOrder = 2;
  mesh.userData.above = true;
  scene.add(mesh);
  return { log, mesh, pos, pour, show, h: new Float32Array(NC), v: new Float32Array(NC) };
}

const sheets = STEP_LOGS.map(build);

// One column: the crest point at t metres along the log, its depth h and speed v.
function column(s: Sheet, c: number, t: number, h: number, v: number): void {
  const { log, pos, pour, show } = s;
  const cs = Math.cos(log.yaw), sn = Math.sin(log.yaw);
  // The crest centre in grid metres; n is the downstream normal.
  const gx = log.xc - cs * t, gy = log.ys - sn * t;
  const nx = -sn, ny = cs;
  const R = log.r * (0.96 - 0.08 * t / log.len);
  const axis = log.y0 - logSag(t, log.len);
  const a = Math.max(0, Math.min(1, (h - DRY) / 0.025));
  // The sheet's middle rides half its depth off the bark.
  const Rm = R + h * 0.5;
  // Water leaves a round crest where gravity can no longer bend it round.
  const cosS = Math.min(1, (v * v / (G * Rm) + 2) / 3);
  const thS = Math.acos(cosS);
  const vS = Math.sqrt(v * v + 2 * G * Rm * (1 - cosS));
  const q = h * v;
  let down = 0, px = 0, py = Rm;
  const put = (r: number, n: number, y: number, speed: number, fall: number): void => {
    const k = c * NR + r;
    down += Math.hypot(n - px, y - py);
    px = n; py = y;
    pos[k * 3] = gy + n * ny - LENGTH / 2;
    pos[k * 3 + 1] = axis + y;
    pos[k * 3 + 2] = gx + n * nx - WIDTH / 2;
    pour.set([t, down, fall, Math.min(q / Math.max(speed, 0.05), 0.4)], k * 4);
    show[k] = a;
  };
  for (let r = 0; r <= CLING; r++) {
    const th = thS * r / CLING;
    put(r, Rm * Math.sin(th), Rm * Math.cos(th), Math.sqrt(v * v + 2 * G * Rm * (1 - Math.cos(th))), 0);
  }
  // Free fall from the parting point to the pool's surface, and 5 cm into it.
  const n0 = Rm * Math.sin(thS), y0 = Rm * Math.cos(thS);
  const vn = vS * Math.cos(thS), vy = -vS * Math.sin(thS);
  let land = 1.2;
  for (let tt = 0.02; tt < 1.2; tt += 0.02) {
    const n = n0 + vn * tt, y = y0 + vy * tt - 0.5 * G * tt * tt;
    const wx = gy + n * ny - LENGTH / 2, wz = gx + n * nx - WIDTH / 2;
    if (axis + y < surfaceAt(wx, wz) - 0.05) { land = tt; break; }
  }
  for (let r = 1; r <= FALL; r++) {
    const tt = land * r / FALL;
    put(CLING + r, n0 + vn * tt, y0 + vy * tt - 0.5 * G * tt * tt, Math.hypot(vn, vy - G * tt), r / FALL);
  }
}

// dt: simulated seconds since the last call.
export function stepPour(dt: number): void {
  if (field.at < 0) return;
  const e = Math.min(1, dt / EASE);
  for (const s of sheets) {
    const { log } = s;
    const cs = Math.cos(log.yaw), sn = Math.sin(log.yaw);
    for (let c = 0; c < NC; c++) {
      const t = (c / (NC - 1) - 0.5) * (log.len - 1);
      const gx = log.xc - cs * t, gy = log.ys - sn * t;
      const ci = gx / DX, cj = gy / DX;
      const h = sample(field.h, ci, cj);
      // The flow across the crest; over a crest it runs at least at critical speed.
      const vn = sample(field.u, ci, cj) * -sn + sample(field.v, ci, cj) * cs;
      const v = Math.max(vn, Math.sqrt(G * Math.max(h, 0)));
      s.h[c] += (h - s.h[c]) * e;
      s.v[c] += (v - s.v[c]) * e;
      column(s, c, t, s.h[c], s.v[c]);
    }
    const g = s.mesh.geometry;
    g.attributes.position.needsUpdate = true;
    g.attributes.aPour.needsUpdate = true;
    g.attributes.aShow.needsUpdate = true;
    g.computeVertexNormals();
  }
}

onLeave(() => { for (const s of sheets) s.mesh.geometry.dispose(); mat.dispose(); });
