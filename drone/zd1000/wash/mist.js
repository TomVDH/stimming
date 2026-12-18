// Water mist: the shared 2D fluid smoke, run on three's own GL context in a sheet before the wall.
// The jet's hit point is a mouth of fine white mist; it billows, curls and drifts on the breeze.
// Tom, 2026-12-18: the mist is the fluid smoke shader (stimming-y5dy). The splash keeps the drops.
import { Mesh, PlaneGeometry, ShaderMaterial, Texture, Vector2, Vector3, Color, CustomBlending, OneFactor, OneMinusSrcAlphaFactor } from 'three';
import { createSmoke2D, SMOKE2D_GLSL } from '../../../shared/smoke2d.js';
import { SMOKE, smConsts } from '../../../shared/smoke.js';
import { WALL } from './layout.js';

// The smoke is tuned for towers: one wall metre is K of its units.
const K = 20;
// The sheet hangs this far before the wall.
const SHEET_Z = 0.12;
// Mist runs on this long after the jet stops, then fades out.
const LINGER = 10, FADE = 2;

const VS = /* glsl */`varying vec2 vUv; varying vec3 vW;
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FS = /* glsl */`varying vec2 vUv; varying vec3 vW;
uniform vec3 uSun;
uniform float uAlpha;
${SMOKE}
${smConsts({ absorb: 1.2, ambient: 0.75, powder: 0.3, multi: 1.0, g: 0.6 })}
${SMOKE2D_GLSL}
void main() {
  vec2 P = vUv * uSm2Dom;
  // Sun in the plane, and the forward-scatter cosine toward the eye.
  vec3 rd = normalize(vW - cameraPosition);
  vec3 S = vec3(uSun.xy, dot(rd, uSun));
  vec4 c = smoke2d(P, S) * uAlpha;
  gl_FragColor = c;
}`;

/** A three texture that shows a raw GL texture: three binds it and never uploads. */
function wrap(renderer) {
  const t = new Texture();
  const props = renderer.properties.get(t);
  return { t, set(raw) { props.__webglTexture = raw; props.__webglInit = true; } };
}

/**
 * @param {import('three').WebGLRenderer} renderer
 * @param {import('three').Scene} scene
 * @param {{ sunDir: Vector3, sunCol: Color, sky: Color, touch?: boolean }} o
 */
export function createMist(renderer, scene, { sunDir, sunCol, sky, touch = false }) {
  const gl = renderer.getContext();
  const n = touch ? 128 : 192;
  const smoke = createSmoke2D(gl, {
    width: n, height: n, origin: [0, 0], domain: [WALL.w * K, WALL.h * K],
    vorticity: 2.2, jacobi: touch ? 12 : 18, gale: 14 * K, windHeight: 4 * K
  });
  renderer.resetState();
  const dye = wrap(renderer), mark = wrap(renderer);
  const U = {
    tSm2Dye: { value: dye.t }, tSm2Mark: { value: mark.t },
    uSm2Origin: { value: new Vector2(0, 0) }, uSm2Dom: { value: new Vector2(WALL.w * K, WALL.h * K) },
    uSm2Time: { value: 0 }, uSm2SunC: { value: new Vector3() }, uSm2SkyC: { value: new Vector3() },
    uSun: { value: sunDir }, uAlpha: { value: 0 }
  };
  U.uSm2SunC.value.set(sunCol.r, sunCol.g, sunCol.b).multiplyScalar(0.9);
  U.uSm2SkyC.value.set(sky.r, sky.g, sky.b).multiplyScalar(0.55);
  const sheet = new Mesh(new PlaneGeometry(WALL.w, WALL.h), new ShaderMaterial({
    uniforms: U, vertexShader: VS, fragmentShader: FS,
    transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor
  }));
  sheet.position.set(WALL.w / 2, WALL.h / 2, SHEET_Z);
  sheet.renderOrder = 5;
  sheet.visible = false;
  scene.add(sheet);

  // A light breeze along the wall.
  smoke.wind = 0.4 * K;
  let since = 1e9;
  const src = { x: 0, top: 0, mouth: 0, speed: 0.7 * K, rate: 0.7, heat: 0.25, fine: 0.95, churn: 1.4, soot: 0, surge: 0, stack: false };

  return {
    /**
     * @param {number} dt
     * @param {{ hit: number[], half: number } | null} shot
     * @returns {boolean} true while mist is in the air
     */
    update(dt, shot) {
      since = shot ? 0 : since + dt;
      if (since > LINGER + FADE) {
        if (sheet.visible) { smoke.clear(); renderer.resetState(); sheet.visible = false; }
        return false;
      }
      if (shot) {
        src.x = shot.hit[0] * K; src.top = shot.hit[1] * K; src.mouth = Math.max(0.15, shot.half * 0.6) * K;
        smoke.sources = [src];
      } else smoke.sources = [];
      // The fluid draws with raw GL: clear three's leftovers, then let three resync.
      gl.disable(gl.SCISSOR_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.disable(gl.STENCIL_TEST);
      gl.colorMask(true, true, true, true);
      smoke.step(Math.min(dt, 1 / 20));
      renderer.resetState();
      dye.set(smoke.dye.r.tex); mark.set(smoke.mark.r.tex);
      U.uSm2Time.value = smoke.time;
      U.uAlpha.value = 1 - Math.max(0, since - LINGER) / FADE;
      sheet.visible = true;
      return true;
    },
    clear() { smoke.clear(); renderer.resetState(); since = 1e9; sheet.visible = false; },
    dispose() { smoke.dispose(); sheet.geometry.dispose(); sheet.material.dispose(); }
  };
}
export { FS as MIST_FS };
