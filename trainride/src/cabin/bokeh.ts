// Load order: cabin/pid runs first.
import './pid.ts';
import * as THREE from 'three';
import { BOKEH } from '../../../shared/bokeh.js';
import { outRT } from '../world/base.ts';
import { W } from './window.ts';

// Bokeh: the outside drops to an eighth in two 4x4 box steps, then gathers into discs.
// A light then spans more than the tap spacing, so each disc fills evenly.
const QUADV = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const rtH = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
export const ds4RT = rtH(), ds8RT = rtH(), bokRT = rtH();
W.tBok.value = bokRT.texture;
const pass = (uniforms: Record<string, THREE.IUniform>, frag: string) => {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: QUADV, fragmentShader: frag })));
  return s;
};
// Four bilinear taps one texel off each corner average a 4x4 block.
const DOWN = /* glsl */`
uniform sampler2D tSrc;
uniform vec2 uTx;
varying vec2 vUv;
void main() {
  gl_FragColor = vec4(0.25 * (texture2D(tSrc, vUv + uTx * vec2(-1.0, -1.0)).rgb + texture2D(tSrc, vUv + uTx * vec2(1.0, -1.0)).rgb
    + texture2D(tSrc, vUv + uTx * vec2(-1.0, 1.0)).rgb + texture2D(tSrc, vUv + uTx * vec2(1.0, 1.0)).rgb), 1.0);
}`;
export const d4U = { tSrc: { value: outRT.texture }, uTx: { value: new THREE.Vector2() } };
export const d8U = { tSrc: { value: ds4RT.texture }, uTx: { value: new THREE.Vector2() } };
export const bokU = { tSrc: { value: ds8RT.texture }, uRad: { value: new THREE.Vector2(0.015, 0.024) } };
export const d4Scene = pass(d4U, DOWN), d8Scene = pass(d8U, DOWN);
export const bokScene = pass(bokU, /* glsl */`
uniform sampler2D tSrc;
uniform vec2 uRad;
varying vec2 vUv;
${BOKEH}
void main() { gl_FragColor = vec4(bokeh(tSrc, vUv, uRad, 0.0, 0.015, 500.0, 0.3), 1.0); }`);
