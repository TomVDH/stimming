// The towers' shadows in the haze, on High quality: the lab scene's pass on WebGL2.
// The sky map holds the haze as if nothing shades it.
// This pass walks each ray and adds up the sunlight the towers keep out of it.
// The far scene draws to a linear target; the composite applies the film curve.
import { Camera, DepthTexture, HalfFloatType, LinearFilter, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3, WebGLRenderTarget } from 'three';
import type { DirectionalLight, PerspectiveCamera, Scene, Texture } from 'three';
import { SHADE_GLSL } from '../../shared/clouddeck.js';
import { renderer, U } from './setup.ts';
import { deck, LIGHT_GLSL, LIGHT_U } from './sky.ts';

const REACH = 13000, STEPS = 28;
const VS = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const SHAFT = /* glsl */`
#include <packing>
varying vec2 vUv;
uniform sampler2D uDepth, uTower;
uniform mat4 uTowerM;
uniform vec3 uRx, uRy, uRz, uKeyD, uKeyC;
uniform float uNear, uFar;
${LIGHT_GLSL}
${SHADE_GLSL}
// 1 in the sun, 0 in a tower's shadow: one tap, for a point in the air.
float tower(vec3 P) {
  vec4 c = uTowerM * vec4(P, 1.0);
  c.xyz /= c.w;
  if (any(lessThan(c.xyz, vec3(0.0))) || any(greaterThan(c.xyz, vec3(1.0)))) return 1.0;
  return step(c.z - 0.0004, unpackRGBAToDepth(texture(uTower, c.xy)));
}
// The haze's phase, by Cornette and Shanks, with its narrow forward peak.
float lobe(float mu, float g) { return 0.1193662 * (1.0 - g * g) / (2.0 + g * g) * (1.0 + mu * mu) / pow(1.0 + g * g - 2.0 * g * mu, 1.5); }
void main() {
  vec3 ray = uRz + uRx * (vUv.x * 2.0 - 1.0) + uRy * (vUv.y * 2.0 - 1.0), d = normalize(ray);
  float z = -perspectiveDepthToViewZ(texture(uDepth, vUv).r, uNear, uFar);
  float far1 = min(z * length(ray), ${REACH}.0), dt = far1 / ${STEPS}.0, lost = 0.0;
  float t = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * dt;
  for (int i = 0; i < ${STEPS}; i++) {
    vec3 P = uCam + d * t;
    float dark = 1.0 - tower(P) * (cdShade(P, uKeyD) * 0.5 + 0.5);
    lost += dark * exp(-max(P.y, 0.0) / 600.0) * exp(-airTo(P, 600.0) * uHaze);
    t += dt;
  }
  float mu = dot(d, uKeyD), phase = 0.8 * lobe(mu, 0.76) + 0.2 * lobe(mu, 0.94);
  gl_FragColor = vec4(uKeyC * 2.8274334 * phase * lost * dt * uHaze, 1.0);
}`;
const MIX = /* glsl */`
varying vec2 vUv;
uniform sampler2D uFar, uShaft;
uniform vec2 uPx;
uniform float uOn;
void main() {
  vec3 c = texture(uFar, vUv).rgb, s = vec3(0.0);
  s += texture(uShaft, vUv + uPx * vec2(-1.0, -0.4)).rgb + texture(uShaft, vUv + uPx * vec2(0.4, -1.0)).rgb;
  s += texture(uShaft, vUv + uPx * vec2(1.0, 0.4)).rgb + texture(uShaft, vUv + uPx * vec2(-0.4, 1.0)).rgb;
  // The shadow takes no more than half of any channel, so it keeps the hue.
  vec3 cut = s * 0.25 * uOn, room = c * 0.5 / max(cut, 1e-5);
  gl_FragColor = vec4(c - cut * min(1.0, min(room.r, min(room.g, room.b))), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function makeShafts(citySun: DirectionalLight) {
  const depth = new DepthTexture(1, 1);
  const far = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4, depthTexture: depth, minFilter: LinearFilter, magFilter: LinearFilter });
  const shaft = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
  const su = {
    uDepth: { value: depth as Texture }, uTower: { value: null as Texture | null }, uTowerM: { value: citySun.shadow.matrix },
    uRx: { value: new Vector3() }, uRy: { value: new Vector3() }, uRz: { value: new Vector3() }, uNear: { value: 20 }, uFar: { value: 90000 },
  };
  const mu = { uFar: { value: far.texture as Texture }, uShaft: { value: shaft.texture as Texture }, uPx: { value: new Vector2() }, uOn: { value: 1 } };
  const geo = new PlaneGeometry(2, 2), flat = new Camera();
  const quad = (fs: string, uniforms: Record<string, unknown>) => {
    const m = new Mesh(geo, new ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: uniforms as ShaderMaterial['uniforms'], depthTest: false, depthWrite: false }));
    m.frustumCulled = false;
    return m;
  };
  const shaftQ = quad(SHAFT, { ...U, ...LIGHT_U, ...deck.shadeU, ...su }), mixQ = quad(MIX, mu);
  const size = new Vector2();
  return {
    /** The shadow's strength, 0 to 1. */
    u: mu.uOn,
    /** True when the towers cast a shadow this frame. */
    live: () => citySun.visible && !!citySun.shadow.map && mu.uOn.value > 0,
    /** Draws the far scene through the pass to the screen. */
    draw(scene: Scene, camera: PerspectiveCamera) {
      renderer.getDrawingBufferSize(size);
      if (far.width !== size.x || far.height !== size.y) {
        far.setSize(size.x, size.y);
        shaft.setSize(Math.max(1, size.x >> 1), Math.max(1, size.y >> 1));
      }
      const keep = renderer.getRenderTarget();
      renderer.setRenderTarget(far);
      renderer.render(scene, camera);
      // The camera's axes, scaled to the frame's edges.
      const e = camera.projectionMatrix.elements;
      camera.matrixWorld.extractBasis(su.uRx.value, su.uRy.value, su.uRz.value);
      su.uRx.value.multiplyScalar(1 / e[0]);
      su.uRy.value.multiplyScalar(1 / e[5]);
      su.uRz.value.negate();
      su.uNear.value = camera.near;
      su.uFar.value = camera.far;
      su.uTower.value = citySun.shadow.map!.texture;
      renderer.setRenderTarget(shaft);
      renderer.render(shaftQ, flat);
      mu.uPx.value.set(1.6 / size.x, 1.6 / size.y);
      renderer.setRenderTarget(keep);
      renderer.render(mixQ, flat);
    },
    dispose() {
      far.dispose(); shaft.dispose(); depth.dispose(); geo.dispose();
      (shaftQ.material as ShaderMaterial).dispose(); (mixQ.material as ShaderMaterial).dispose();
    },
  };
}
