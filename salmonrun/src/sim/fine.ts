// Load order: sim/solve runs first.
import './solve.ts';
import {
  GLSL3, HalfFloatType, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RawShaderMaterial, RGBAFormat, Scene,
  WebGLRenderTarget,
} from 'three';
import type { Texture } from 'three';
import { onLeave, renderer } from '../setup.ts';
import { DX, NX, NY } from './bed.ts';
import { stateTex } from './solve.ts';
import head from './fine/head.glsl';
import carrySrc from './fine/carry.glsl';
import dyeSrc from './fine/dye.glsl';

// The dye field: 384 x 768 texels of 6.25 cm over the whole reach.
// The solve's flow carries it; its streaks give the water its surface relief.
export const FX = NX * 2, FY = NY * 2;
const DXF = DX / 2;

const target = (): WebGLRenderTarget => new WebGLRenderTarget(FX, FY, {
  type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false,
});
let dyeA = target(), dyeB = target();
const hat = target();

const VERT = 'precision highp float;\nin vec3 position;\nvoid main() { gl_Position = vec4(position.xy, 0.0, 1.0); }';
const pass = (body: string, extra: Record<string, { value: unknown }> = {}): RawShaderMaterial => new RawShaderMaterial({
  glslVersion: GLSL3,
  vertexShader: VERT,
  fragmentShader: `${head}\n${body}`,
  uniforms: { uCoarse: { value: null }, uDt: { value: 1 / 30 }, uDxF: { value: DXF }, ...extra },
  depthTest: false,
  depthWrite: false,
});
const carryMat = pass(carrySrc, { uDye: { value: null } });
const dyeMat = pass(dyeSrc, { uDye: { value: null }, uHat: { value: hat.texture }, uTime: { value: 0 } });
const zeroMat = pass('void main() { o = vec4(0.5, 0.0, 0.0, 1.0); }');
const mats = [carryMat, dyeMat, zeroMat];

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

// The dye the water reads: streaks in r.
export const dyeTex = (): Texture => dyeA.texture;

let time = 0;
// The longest dye step, so a slow frame stays stable.
const MAX_DT = 1 / 20;
// dt: the simulated seconds since the last call.
export function stepFine(dt: number): void {
  if (dt <= 0) return;
  const prev = renderer.getRenderTarget();
  const d = Math.min(dt, MAX_DT);
  for (const m of mats) m.uniforms.uDt.value = d;
  carryMat.uniforms.uDye.value = dyeA.texture;
  run(carryMat, hat);
  time += d;
  dyeMat.uniforms.uDye.value = dyeA.texture;
  dyeMat.uniforms.uTime.value = time;
  run(dyeMat, dyeB);
  [dyeA, dyeB] = [dyeB, dyeA];
  renderer.setRenderTarget(prev);
}

run(zeroMat, dyeA);
renderer.setRenderTarget(null);

onLeave(() => {
  for (const t of [dyeA, dyeB, hat]) t.dispose();
  for (const m of mats) m.dispose();
  quad.geometry.dispose();
});
