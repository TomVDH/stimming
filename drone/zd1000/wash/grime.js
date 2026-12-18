// The dirt on the facade, in its texture space.
// R holds film: 0 clean, 1 dirty. G is kept for crust (phase 4).
// The jet stamps film away; Reset grows the dirt back.
import { Vector2 } from 'three';
import { WALL } from './layout.js';
import { createPass, FAN_GLSL, fanUniforms, setFan } from './pass.js';

const REGROW_S = 2.4;

// The dirt the wall starts with: film, soot streaks under each sill, dirt near the ground.
const INIT = /* glsl */`
uniform vec2 uWall;
uniform float uFloor, uSill;
float gh(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float gn(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(gh(i), gh(i + vec2(1, 0)), u.x), mix(gh(i + vec2(0, 1)), gh(i + vec2(1, 1)), u.x), u.y);
}
float initDirt(vec2 uv) {
  vec2 p = uv * uWall;
  float d = 0.55;
  // The sill at or above this point; its run-off streaks hang below it.
  float k = ceil((p.y - uSill) / uFloor);
  float below = k * uFloor + uSill - p.y;
  float col = floor(p.x / 0.22), fx = fract(p.x / 0.22);
  float on = step(0.5, gh(vec2(col, k)));
  float len = 0.8 + 1.6 * gh(vec2(col, k + 7.0));
  float streak = on * (1.0 - smoothstep(0.0, len, below)) * smoothstep(0.0, 0.35, fx) * (1.0 - smoothstep(0.65, 1.0, fx));
  d += 0.35 * streak;
  d += 0.25 * (1.0 - smoothstep(0.0, 3.0, p.y));
  d += 0.1 * (gn(p * 1.3) - 0.5) + 0.06 * (gn(p * 7.0) - 0.5);
  return clamp(d, 0.0, 1.0);
}`;

const INIT_FS = /* glsl */`varying vec2 vUv; uniform float uClean;
${INIT}
void main() { gl_FragColor = vec4(initDirt(vUv) * (1.0 - uClean), 0.0, 0.0, 1.0); }`;

const STAMP_FS = /* glsl */`varying vec2 vUv;
uniform sampler2D uSrc;
uniform float uAmt;
${FAN_GLSL}
void main() {
  vec4 s = texture2D(uSrc, vUv);
  s.r = max(0.0, s.r - uAmt * fanHit(vUv));
  gl_FragColor = s;
}`;

const COPY_FS = /* glsl */`varying vec2 vUv; uniform sampler2D uSrc;
void main() { gl_FragColor = texture2D(uSrc, vUv); }`;

// Regrow: the dirt comes back toward its start, never above it.
const REGROW_FS = /* glsl */`varying vec2 vUv; uniform sampler2D uSrc; uniform float uS, uClean;
${INIT}
void main() {
  vec4 s = texture2D(uSrc, vUv);
  s.r = max(s.r, initDirt(vUv) * (1.0 - uClean) * uS);
  gl_FragColor = s;
}`;

// Thin muddy water leaves its silt as it dries: a streak under the clean patch.
const DEPOSIT_FS = /* glsl */`varying vec2 vUv; uniform sampler2D uSrc, uWater; uniform float uDt;
void main() {
  vec4 s = texture2D(uSrc, vUv);
  vec4 w = texture2D(uWater, vUv);
  float thin = 1.0 - smoothstep(0.02, 0.05, w.r);
  s.r = min(1.0, s.r + 0.35 * w.g * thin * uDt);
  gl_FragColor = s;
}`;

/**
 * @param {import('three').WebGLRenderer} renderer
 * @param {{ size?: number, clean?: boolean }} [o]
 */
export function createGrime(renderer, { size = 2048, clean = false } = {}) {
  const P = createPass(renderer);
  // src always holds the current dirt; dst is scratch.
  const src = P.rt(size), dst = P.rt(size);
  const wallU = { uWall: { value: new Vector2(WALL.w, WALL.h) }, uFloor: { value: WALL.floor }, uSill: { value: WALL.sill } };
  const init = P.mat(INIT_FS, { ...wallU, uClean: { value: clean ? 1 : 0 } });
  const stampM = P.mat(STAMP_FS, { uSrc: { value: src.texture }, uAmt: { value: 0 }, ...fanUniforms() });
  const copyM = P.mat(COPY_FS, { uSrc: { value: dst.texture } });
  const regrowM = P.mat(REGROW_FS, { ...wallU, uSrc: { value: src.texture }, uS: { value: 0 }, uClean: { value: clean ? 1 : 0 } });
  const depositM = P.mat(DEPOSIT_FS, { uSrc: { value: src.texture }, uWater: { value: null }, uDt: { value: 0 } });
  P.draw(init, src);

  let regrowT = -1;
  return {
    texture: src.texture,
    /**
     * Stamp the fan along a stroke.
     * @param {{ pts: [number, number][], angle: number, fp: { half: number, sig: number, rate: number } }} stroke
     * @param {number} dt seconds this frame
     */
    stamp(stroke, dt) {
      const uv = setFan(stampM.uniforms, stroke, WALL.w);
      const box = uv && P.box(uv, size);
      if (!box) return;
      stampM.uniforms.uAmt.value = stroke.fp.rate * dt / stroke.pts.length;
      P.draw(stampM, dst, box);
      P.draw(copyM, src, box);
    },
    /** Thin muddy water leaves silt as it dries. */
    deposit(waterTex, dt) {
      depositM.uniforms.uWater.value = waterTex;
      depositM.uniforms.uDt.value = dt;
      P.draw(depositM, dst);
      P.draw(copyM, src);
    },
    regrow() { regrowT = 0; },
    /** @returns {boolean} true while the dirt grows back */
    update(dt) {
      if (regrowT < 0) return false;
      regrowT += dt;
      const s = Math.min(1, regrowT / REGROW_S);
      // Ease out: the grime creeps back fast, then settles.
      regrowM.uniforms.uS.value = 1 - (1 - s) * (1 - s);
      P.draw(regrowM, dst);
      P.draw(copyM, src);
      if (s >= 1) regrowT = -1;
      return true;
    },
    dispose() {
      src.dispose(); dst.dispose(); P.dispose();
      init.dispose(); stampM.dispose(); copyM.dispose(); regrowM.dispose(); depositM.dispose();
    }
  };
}
