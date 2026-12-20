// @ts-check
// Sonder: a 1990s console picture of the night, behind `?psx`.
// Few pixels, snapped corners, 15-bit colour with dither, short dark fog.
// main.js loads this file only with the flag, so the normal look pays nothing.

import { patchGLSL } from './psx-patch.js';

/** The look. `rows`: picture lines. `fog`: times the haze. `dark`: fog colour share. `ink`: outline strength. */
export const PSX = { rows: 240, ink: 0, gain: 1.0, dither: 1, bits: 5, bloom: 0.2, fog: 2.5, dark: 0.3 };

// The console's own 4 by 4 dither, in steps of an 8-bit colour.
const FS = /* glsl */`
uniform sampler2D tDiffuse;
uniform vec2 uTexel;
uniform float uGain, uInk, uDither, uLevels;
varying vec2 vUv;
const mat4 BAYER = mat4(-4.0, 2.0, -3.0, 3.0, 0.0, -2.0, 1.0, -1.0, -3.0, 3.0, -4.0, 2.0, 1.0, -1.0, 0.0, -2.0);
vec3 tone(vec2 uv) {
  vec3 c = max(texture2D(tDiffuse, uv).rgb, 0.0) * uGain;
  // A short shoulder keeps the hue of bright paint.
  float m = max(c.r, max(c.g, c.b));
  c *= m > 0.7 ? (0.7 + 0.3 * (1.0 - exp((0.7 - m) / 0.3))) / m : 1.0;
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
void main() {
  vec3 c = tone(vUv);
  // Ink: the brighter side of a hard colour step turns dark.
  float ink = 0.0, own = dot(c, vec3(0.35, 0.45, 0.2));
  for (int i = 0; i < 2; i++) {
    vec3 o = tone(vUv + (i == 0 ? vec2(uTexel.x, 0.0) : vec2(0.0, -uTexel.y)));
    float gap = length(c - o);
    ink = max(ink, smoothstep(0.16, 0.34, gap) * step(dot(o, vec3(0.35, 0.45, 0.2)), own + 0.02));
  }
  c = mix(c, c * vec3(0.2, 0.17, 0.24), ink * uInk);
  ivec2 at = ivec2(gl_FragCoord.xy) & 3;
  c += BAYER[at.x][at.y] / 255.0 * uDither;
  gl_FragColor = vec4(floor(clamp(c, 0.0, 1.0) * uLevels + 0.5) / uLevels, 1.0);
}`;

// Corners land on whole pixels, so edges tick as the view drifts.
const SNAP = /* glsl */`
{
  vec2 psG = vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.0) * ROWS_HALF;
  if (gl_Position.w > 0.0) gl_Position.xy = floor(gl_Position.xy / gl_Position.w * psG + 0.5) / psG * gl_Position.w;
}`;

/**
 * @param {typeof import('three')} THREE
 * @param {{ ShaderPass: any }} kit
 */
export function makePsx(THREE, { ShaderPass }) {
  // Every built-in material reads this chunk when it compiles.
  THREE.ShaderChunk.project_vertex += SNAP.replace('ROWS_HALF', (PSX.rows / 2).toFixed(1));
  const seen = new WeakSet();
  /** @type {any} */
  let pass = null, parts = null;
  const size = new THREE.Vector2();
  /** @type {(id: 'ink' | 'gain' | 'dither' | 'bits' | 'bloom' | 'fog' | 'dark', label: string, min: number, max: number, step: number, wake: () => void) => any} */
  const row = (id, label, min, max, step, wake) => ({ id: `psx.${id}`, label, type: 'slider', min, max, step, value: PSX[id], persist: true, group: 'Console look', onInput: (/** @type {number} */ v) => { PSX[id] = v; wake(); } });
  return {
    /** The Dev sheet's rows. @param {() => void} wake */
    rows: wake => [
      row('ink', 'Ink line', 0, 1, 0.01, wake), row('gain', 'Exposure', 0.3, 2, 0.01, wake), row('dither', 'Dither', 0, 2, 0.01, wake),
      row('bits', 'Bits a colour', 2, 8, 1, wake), row('bloom', 'Glow', 0, 1, 0.01, wake),
      row('fog', 'Fog (times the haze)', 1, 6, 0.05, wake), row('dark', 'Fog colour', 0, 1, 0.01, wake),
    ],
    /** The pixel ratio for a stage of this size: one picture pixel is a whole number of screen pixels. @param {number} h */
    ratio(h) {
      const dpr = window.devicePixelRatio || 1;
      return dpr / Math.max(1, Math.round(h * dpr / PSX.rows));
    },
    /** Adds the last pass. @param {any} o The composer and the passes this look switches off. */
    build(o) {
      parts = o;
      pass = new ShaderPass({
        uniforms: { tDiffuse: { value: null }, uTexel: { value: new THREE.Vector2() }, uGain: { value: 1 }, uInk: { value: 0 }, uDither: { value: 1 }, uLevels: { value: 31 } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FS,
      });
      o.composer.addPass(pass);
      o.renderer.domElement.style.imageRendering = 'pixelated';
    },
    /** Points a part's shaders at the flat look; call it before they compile. @param {any} root */
    patch(root) {
      root.traverse((/** @type {any} */ o) => {
        for (const m of [o.material].flat()) {
          if (!m || seen.has(m)) continue;
          seen.add(m);
          if (m.isShaderMaterial) { m.fragmentShader = patchGLSL(m.fragmentShader); continue; }
          const was = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
          m.onBeforeCompile = (/** @type {any} */ s, /** @type {any} */ r) => { was.call(m, s, r); s.fragmentShader = patchGLSL(s.fragmentShader); };
          m.customProgramCacheKey = () => `${key()}|psx-4`;
          m.needsUpdate = true;
        }
      });
    },
    /** Short dark fog; call it after the look sets the haze. @param {any} U @param {any} scene */
    haze(U, scene) {
      U.uHazeD.value *= PSX.fog;
      U.uFogC.value.multiplyScalar(PSX.dark);
      scene.fog.color.setRGB(U.uFogC.value.x, U.uFogC.value.y, U.uFogC.value.z);
    },
    /** Holds the pass switches and values; call it before each draw. @param {number} exposure */
    frame(exposure) {
      for (const p of parts.off) p.enabled = false;
      parts.bloom.strength = PSX.bloom;
      parts.grade.uniforms.uGrain.value = 0;
      parts.renderer.getDrawingBufferSize(size);
      const u = pass.uniforms;
      u.uTexel.value.set(1 / size.x, 1 / size.y);
      u.uGain.value = exposure * PSX.gain;
      u.uInk.value = PSX.ink;
      u.uDither.value = PSX.dither;
      u.uLevels.value = 2 ** PSX.bits - 1;
    },
  };
}
