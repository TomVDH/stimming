// Load order: setup runs first.
import {
  DataTexture, DataUtils, FloatType, GLSL3, HalfFloatType, Mesh, NearestFilter, OrthographicCamera,
  PlaneGeometry, RawShaderMaterial, RGBAFormat, Scene, WebGLRenderTarget,
} from 'three';
import type { Texture } from 'three';
import { FLOW, fullFloat, onLeave, renderer } from '../setup.ts';
import { DX, NX, NY, buildBed } from './bed.ts';
import common from './common.glsl';
import velocitySrc from './velocity.glsl';
import depthSrc from './depth.glsl';

// One solver step in seconds.
// Gravity waves cross a cell in about 5 steps at 1 m depth.
export const DT = 0.008;
// Manning's n for a cobble bed.
const MANNING = 0.04;

export const bed = buildBed();

// The bed texture: height, first depth, unused, inflow weight.
const bedData = new Float32Array(NX * NY * 4);
for (let k = 0; k < NX * NY; k++) {
  bedData[k * 4] = bed.z[k];
  bedData[k * 4 + 1] = bed.h0[k];
  bedData[k * 4 + 3] = bed.src[k];
}
export const bedTex = new DataTexture(bedData, NX, NY, RGBAFormat, FloatType);
bedTex.minFilter = bedTex.magFilter = NearestFilter;
bedTex.needsUpdate = true;

const type = fullFloat ? FloatType : HalfFloatType;
const makeTarget = (): WebGLRenderTarget => new WebGLRenderTarget(NX, NY, {
  type, format: RGBAFormat, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false,
});
// a holds the state between steps; b holds it between the two passes.
const a = makeTarget();
const b = makeTarget();

const VERT = 'precision highp float;\nin vec3 position;\nvoid main() { gl_Position = vec4(position.xy, 0.0, 1.0); }';
const pass = (body: string, extra: Record<string, { value: unknown }> = {}): RawShaderMaterial => new RawShaderMaterial({
  glslVersion: GLSL3,
  vertexShader: VERT,
  fragmentShader: `${common}\n${body}`,
  uniforms: { uState: { value: null }, uBed: { value: bedTex }, uDx: { value: DX }, uDt: { value: DT }, ...extra },
  depthTest: false,
  depthWrite: false,
});

const initMat = pass('out vec4 o;\nvoid main() { o = vec4(texelFetch(uBed, ivec2(gl_FragCoord.xy), 0).y, 0.0, 0.0, 0.0); }');
const velMat = pass(velocitySrc, { uManning: { value: MANNING } });
const depMat = pass(depthSrc, { uFlow: { value: FLOW }, uPoke: { value: [0, 0, 1, 0] } });

const quad = new Mesh(new PlaneGeometry(2, 2), initMat);
const quadScene = new Scene();
quadScene.add(quad);
const quadCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

function run(mat: RawShaderMaterial, from: Texture | null, to: WebGLRenderTarget): void {
  mat.uniforms.uState.value = from;
  quad.material = mat;
  renderer.setRenderTarget(to);
  renderer.render(quadScene, quadCam);
}

// Rewrites the bed texture after a keeper's edit: height in x, gravel in z.
export function refreshBed(rect: { i0: number; j0: number; i1: number; j1: number }): void {
  for (let j = rect.j0; j <= rect.j1; j++) {
    for (let i = rect.i0; i <= rect.i1; i++) {
      const k = j * NX + i;
      bedData[k * 4] = bed.z[k];
      bedData[k * 4 + 2] = bed.gravel[k];
    }
  }
  bedTex.needsUpdate = true;
}

// The state texture the scene reads: depth, face velocity x, face velocity y.
export const stateTex = (): Texture => a.texture;

// Simulated seconds since the start.
export let simTime = 0;

export function reset(): void {
  run(initMat, null, a);
  renderer.setRenderTarget(null);
  simTime = 0;
}

// A queued touch, for the next step only.
let poke: [number, number, number, number] | null = null;
// i, j: the cell; lift: the rise in metres.
export function touch(i: number, j: number, lift = 0.05): void { poke = [i + 0.5, j + 0.5, 3, lift]; }

export function setFlow(q: number): void { depMat.uniforms.uFlow.value = q; }
export const flow = (): number => depMat.uniforms.uFlow.value as number;

// Runs n solver steps.
export function step(n: number): void {
  const prev = renderer.getRenderTarget();
  for (let k = 0; k < n; k++) {
    run(velMat, a.texture, b);
    depMat.uniforms.uPoke.value = poke ?? [0, 0, 1, 0];
    poke = null;
    run(depMat, b.texture, a);
    simTime += DT;
  }
  renderer.setRenderTarget(prev);
}

/* ---------- the CPU copy ---------- */
// Cell-centre depth, velocity and foam cover, from the last readback.
export const field = { h: new Float32Array(NX * NY), u: new Float32Array(NX * NY), v: new Float32Array(NX * NY), f: new Float32Array(NX * NY), at: -1 };
const rawF = new Float32Array(NX * NY * 4);
const rawH = new Uint16Array(NX * NY * 4);
let reading = false;

// Starts one readback; a readback in flight makes this a no-op.
export function readBack(): void {
  if (reading) return;
  reading = true;
  const buf = fullFloat ? rawF : rawH;
  const at = simTime;
  renderer.readRenderTargetPixelsAsync(a, 0, 0, NX, NY, buf).then(() => {
    const get = fullFloat ? (k: number) => rawF[k] : (k: number) => DataUtils.fromHalfFloat(rawH[k]);
    const { h, u, v, f } = field;
    for (let k = 0; k < NX * NY; k++) { h[k] = get(k * 4); f[k] = get(k * 4 + 3); }
    // The centre velocity is the mean of the two faces.
    for (let j = 0; j < NY; j++) {
      for (let i = 0; i < NX; i++) {
        const k = j * NX + i;
        const ur = get(k * 4 + 1), ul = i > 0 ? get((k - 1) * 4 + 1) : 0;
        const vt = get(k * 4 + 2), vb = j > 0 ? get((k - NX) * 4 + 2) : 0;
        u[k] = 0.5 * (ur + ul);
        v[k] = 0.5 * (vt + vb);
      }
    }
    field.at = at;
  }).catch(() => {}).finally(() => { reading = false; });
}

// A cell-centre array read at a grid point in cell units.
// Cell k's centre sits at k + 0.5.
export function sample(a: Float32Array, ci: number, cj: number): number {
  const x = Math.min(NX - 1.001, Math.max(0, ci - 0.5)), y = Math.min(NY - 1.001, Math.max(0, cj - 0.5));
  const i0 = Math.floor(x), j0 = Math.floor(y), tx = x - i0, ty = y - j0, k = j0 * NX + i0;
  return (a[k] * (1 - tx) + a[k + 1] * tx) * (1 - ty) + (a[k + NX] * (1 - tx) + a[k + NX + 1] * tx) * ty;
}

// The stored water volume in cubic metres, from the last readback.
export function volume(): number {
  let s = 0;
  for (let k = 0; k < NX * NY; k++) s += field.h[k];
  return s * DX * DX;
}

onLeave(() => {
  a.dispose(); b.dispose(); bedTex.dispose();
  initMat.dispose(); velMat.dispose(); depMat.dispose(); quad.geometry.dispose();
});

reset();
