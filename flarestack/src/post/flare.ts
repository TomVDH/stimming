// The blast's frame wash: its light lifts the whole frame, just before the grain.
// The flares themselves come from the shared lens (scene/world.ts).
import { CustomBlending, Mesh, OneFactor, OneMinusDstColorFactor, PlaneGeometry, ShaderMaterial, Vector2, Vector3 } from 'three';
import { FLARE } from '../../../shared/flare.js';

const FS = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform vec2 uFSrc;
uniform float uFAsp, uFSize;
uniform vec3 uFCol;
${FLARE}
void main() {
  vec2 d = flOffset(vUv, uFSrc, uFAsp, uFSize);
  // The wide part of the veil only: the shared lens draws the core.
  // It lifts the frame even with the light just off it.
  vec3 add = uFCol * flVeil(d, vec3(FL_VEIL.xy, 0.0));
  gl_FragColor = vec4(min(add, vec3(1.0)), 1.0);
}`;

// uFSrc is the light's place on the frame, 0 to 1; uFAsp is width over height.
function makeFlare() {
  const U = {
    uFSrc: { value: new Vector2(0.5, 0.5) }, uFAsp: { value: 1 }, uFCol: { value: new Vector3() },
    uFSize: { value: 1 },
  };
  const mesh = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms: U,
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: FS,
    // Screen blend: the light washes the frame and never clips it.
    blending: CustomBlending, blendSrc: OneMinusDstColorFactor, blendDst: OneFactor,
    depthTest: false, depthWrite: false, transparent: true,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 999;
  mesh.visible = false;
  return { mesh, U };
}

const blastFlare = makeFlare();
export const lensFlare = blastFlare.mesh, flareU = blastFlare.U;
