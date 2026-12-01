// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The glass profile as a texture: outer radius, inner radius and both slopes by height.
// The same as gTex and PROF's gp() in beer/index.html and beer/room.js at c1e9e727.
import { Fn, texture, vec2, clamp } from 'three/tsl';
import { DataTexture, FloatType, LinearFilter, RGBAFormat } from 'three/webgpu';
import { NP, GMAX, type Vessel } from '../sim/vessel.ts';

// Linear filtering keeps the wall radius smooth as the level moves.
export const profTex = new DataTexture(new Float32Array(NP * 4), NP, 1, RGBAFormat, FloatType);
profTex.magFilter = profTex.minFilter = LinearFilter;

export function loadProfile(v: Vessel): void {
  (profTex.image.data as Float32Array).set(v.prof);
  profTex.needsUpdate = true;
}

export const gp = Fn(([y]) => texture(profTex, vec2(clamp(y.div(GMAX), 0, 1), 0.5)));
