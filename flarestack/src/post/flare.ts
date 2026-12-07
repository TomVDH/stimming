// Lens flares: the shared flare (shared/flare.js) on screen sheets.
// Each sheet screens over the finished frame and draws just before the grain.
// One sheet is the blast's flare; one is the pilot flame's on the foreground rig.
import { CustomBlending, Mesh, OneFactor, OneMinusDstColorFactor, PlaneGeometry, ShaderMaterial, Vector2, Vector3 } from 'three';
import { FLARE } from '../../../shared/flare.js';

const FS = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform vec2 uFSrc;
uniform float uFAsp, uFSize, uFEdge, uFWash;
uniform vec3 uFCol, uFK;
${FLARE}
void main() {
  vec2 d = flOffset(vUv, uFSrc, uFAsp, uFSize);
  // The veil fills the lens, even with the light just off the frame; the wash lifts it all.
  vec3 add = uFCol * (flVeil(d, FL_VEIL) + uFWash) * uFK.x;
  add += mix(uFCol, FL_COOL, 0.25) * flStreak(d, vec3(0.9, 0.3, 0.07), vec3(34.0, 9.0, 2.6), 1.4) * uFK.y * uFEdge;
  add += mix(uFCol, uFCol * FL_ORANGE, 0.4) * flGhosts(vUv, uFSrc, uFAsp, uFSize, 1.0, 1.0) * 0.12 * uFK.z * uFEdge;
  gl_FragColor = vec4(min(add, vec3(1.0)), 1.0);
}`;

// uFSrc is the light's place on the frame, 0 to 1; uFAsp is width over height.
// uFK holds the veil, streak and ghost gains; uFEdge fades the streak and ghosts at the frame edge.
// uFWash lifts the whole frame with the light's colour.
function makeFlare() {
  const U = {
    uFSrc: { value: new Vector2(0.5, 0.5) }, uFAsp: { value: 1 }, uFCol: { value: new Vector3() },
    uFSize: { value: 1 }, uFK: { value: new Vector3(1, 1, 1) }, uFEdge: { value: 1 }, uFWash: { value: 0 },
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

const blastFlare = makeFlare(), pilot = makeFlare();
export const lensFlare = blastFlare.mesh, flareU = blastFlare.U;
export const pilotFlare = pilot.mesh, pilotU = pilot.U;
