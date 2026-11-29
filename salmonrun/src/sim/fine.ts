// Load order: sim/solve runs first.
import './solve.ts';
import {
  GLSL3, HalfFloatType, LinearFilter, Mesh, NearestFilter, OrthographicCamera, PlaneGeometry, RawShaderMaterial,
  RGBAFormat, Scene, WebGLRenderTarget,
} from 'three';
import type { Texture } from 'three';
import { onLeave, renderer } from '../setup.ts';
import { DX, NX, NY } from './bed.ts';
import { stateTex } from './solve.ts';
import head from './fine/head.glsl';
import velSrc from './fine/vel.glsl';
import curlSrc from './fine/curl.glsl';
import vortSrc from './fine/vort.glsl';
import divSrc from './fine/div.glsl';
import jacobiSrc from './fine/jacobi.glsl';
import gradSrc from './fine/grad.glsl';
import carrySrc from './fine/carry.glsl';
import dyeSrc from './fine/dye.glsl';

// The fine fluid: 384 x 768 cells of 6.25 cm over the whole reach.
// It rides the solve's flow, sheds eddies behind boulders and logs, and carries dye and foam.
export const FX = NX * 2, FY = NY * 2;
const DXF = DX / 2;
// The pull back to the solve's flow, per second.
const NUDGE = 0.6;
// Vorticity confinement: how hard the eddies are kept spinning.
const EPS = 6;
// Pressure sweeps a step.
const SWEEPS = 18;
// Foam lasts about this many seconds.
const FOAM_LIFE = 25;

const target = (filter: typeof LinearFilter | typeof NearestFilter): WebGLRenderTarget => new WebGLRenderTarget(FX, FY, {
  type: HalfFloatType, format: RGBAFormat, minFilter: filter, magFilter: filter, depthBuffer: false,
});
let velA = target(LinearFilter), velB = target(LinearFilter);
const curl = target(NearestFilter), divT = target(NearestFilter);
let pA = target(NearestFilter), pB = target(NearestFilter);
let dyeA = target(LinearFilter), dyeB = target(LinearFilter);
const hat = target(LinearFilter);

const VERT = 'precision highp float;\nin vec3 position;\nvoid main() { gl_Position = vec4(position.xy, 0.0, 1.0); }';
const pass = (body: string, extra: Record<string, { value: unknown }> = {}): RawShaderMaterial => new RawShaderMaterial({
  glslVersion: GLSL3,
  vertexShader: VERT,
  fragmentShader: `${head}\n${body}`,
  uniforms: { uCoarse: { value: null }, uDt: { value: 1 / 30 }, uDxF: { value: DXF }, ...extra },
  depthTest: false,
  depthWrite: false,
});
const velMat = pass(velSrc, { uVel: { value: null }, uNudge: { value: NUDGE } });
const curlMat = pass(curlSrc, { uVel: { value: null } });
const vortMat = pass(vortSrc, { uVel: { value: null }, uCurl: { value: curl.texture }, uEps: { value: EPS } });
const divMat = pass(divSrc, { uVel: { value: null } });
const jacMat = pass(jacobiSrc, { uP: { value: null }, uDiv: { value: divT.texture } });
const gradMat = pass(gradSrc, { uVel: { value: null }, uP: { value: null } });
const carryMat = pass(carrySrc, { uVel: { value: null }, uDye: { value: null } });
const dyeMat = pass(dyeSrc, { uVel: { value: null }, uDye: { value: null }, uHat: { value: hat.texture }, uTime: { value: 0 }, uFoamLife: { value: FOAM_LIFE } });
const zeroMat = pass('void main() { o = vec4(0.5, 0.0, 0.0, 1.0); }');
const mats = [velMat, curlMat, vortMat, divMat, jacMat, gradMat, carryMat, dyeMat, zeroMat];

const quad = new Mesh(new PlaneGeometry(2, 2), zeroMat);
const quadScene = new Scene();
quadScene.add(quad);
const cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

function run(mat: RawShaderMaterial, to: WebGLRenderTarget): void {
  mat.uniforms.uCoarse.value = stateTex();
  quad.material = mat;
  renderer.setRenderTarget(to);
  renderer.render(quadScene, cam);
}

// The dye the water reads: streaks in r, cream foam in g.
export const dyeTex = (): Texture => dyeA.texture;

let time = 0;
// One fine step of dt seconds.
function once(dt: number): void {
  for (const m of mats) m.uniforms.uDt.value = dt;
  velMat.uniforms.uVel.value = velA.texture;
  run(velMat, velB);
  curlMat.uniforms.uVel.value = velB.texture;
  run(curlMat, curl);
  vortMat.uniforms.uVel.value = velB.texture;
  run(vortMat, velA);
  divMat.uniforms.uVel.value = velA.texture;
  run(divMat, divT);
  for (let k = 0; k < SWEEPS; k++) {
    jacMat.uniforms.uP.value = pA.texture;
    run(jacMat, pB);
    [pA, pB] = [pB, pA];
  }
  gradMat.uniforms.uVel.value = velA.texture;
  gradMat.uniforms.uP.value = pA.texture;
  run(gradMat, velB);
  [velA, velB] = [velB, velA];
  carryMat.uniforms.uVel.value = velA.texture;
  carryMat.uniforms.uDye.value = dyeA.texture;
  run(carryMat, hat);
  time += dt;
  dyeMat.uniforms.uVel.value = velA.texture;
  dyeMat.uniforms.uDye.value = dyeA.texture;
  dyeMat.uniforms.uTime.value = time;
  run(dyeMat, dyeB);
  [dyeA, dyeB] = [dyeB, dyeA];
}

// The longest fine step, so a slow frame stays stable.
const MAX_DT = 1 / 20;
// dt: the simulated seconds since the last call.
export function stepFine(dt: number): void {
  if (dt <= 0) return;
  const prev = renderer.getRenderTarget();
  once(Math.min(dt, MAX_DT));
  renderer.setRenderTarget(prev);
}

// Spins the fine flow up from rest, so the first frame shows a run-in creek.
// n: the steps; each is one thirtieth of a second.
export function bakeFine(n: number): void {
  const prev = renderer.getRenderTarget();
  for (let k = 0; k < n; k++) once(1 / 30);
  renderer.setRenderTarget(prev);
}

run(zeroMat, dyeA);
renderer.setRenderTarget(null);

onLeave(() => {
  for (const t of [velA, velB, curl, divT, pA, pB, dyeA, dyeB, hat]) t.dispose();
  for (const m of mats) m.dispose();
  quad.geometry.dispose();
});
