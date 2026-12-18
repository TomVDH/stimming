// The dirt on the facade, at two levels of detail.
// The full map covers the wall; the patch map covers the square round the drone.
// R holds film: 0 clean, 1 dirty. G is kept for crust (phase 4).
// The jet stamps the patch; the patch writes back into the full map each frame.
import { Vector2, Vector4 } from 'three';
import { WALL } from './layout.js';
import { createPass, FAN_GLSL, fanUniforms, setFan } from './pass.js';

const REGROW_S = 2.4;

// The dirt the wall starts with, by wall metres.
// Film, soot streaks under each sill, dirt near the ground.
const INIT = /* glsl */`
uniform vec2 uWall;
uniform float uFloor, uSill, uClean;
float gh(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float gn(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(gh(i), gh(i + vec2(1, 0)), u.x), mix(gh(i + vec2(0, 1)), gh(i + vec2(1, 1)), u.x), u.y);
}
float initLo(vec2 p) {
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
  return clamp(d, 0.0, 1.0) * (1.0 - uClean);
}
// The patch adds grain the full map cannot hold.
float initHi(vec2 p) {
  float g = 0.1 * (gn(p * 60.0) - 0.5) + 0.06 * (gn(p * 180.0) - 0.5);
  return clamp(initLo(p) + g * (1.0 - uClean), 0.0, 1.0);
}`;

// Patch texels map to wall UV through the patch rect.
const RECT = /* glsl */`
uniform vec4 uRect;
vec2 wallUV(vec2 puv) { return mix(uRect.xy, uRect.zw, puv); }`;

const INIT_FS = /* glsl */`varying vec2 vUv;
${INIT}
void main() { gl_FragColor = vec4(initLo(vUv * uWall), 0.0, 0.0, 1.0); }`;

// A new patch: the old patch where they overlap, else the full map with fresh grain.
// Untouched dirt keeps its grain: the fine start scaled by the full map's ratio to the coarse start.
const FILL_FS = /* glsl */`varying vec2 vUv;
uniform sampler2D uOldHi, uFull;
uniform vec4 uOld;
uniform float uHaveOld;
${INIT}
${RECT}
void main() {
  vec2 w = wallUV(vUv);
  vec2 o = (w - uOld.xy) / (uOld.zw - uOld.xy);
  if (uHaveOld > 0.5 && o.x >= 0.0 && o.y >= 0.0 && o.x <= 1.0 && o.y <= 1.0) {
    gl_FragColor = texture2D(uOldHi, o);
    return;
  }
  vec2 p = w * uWall;
  vec4 f = texture2D(uFull, clamp(w, 0.0, 1.0));
  float k = clamp(f.r / max(initLo(p), 0.05), 0.0, 1.2);
  gl_FragColor = vec4(initHi(p) * k, f.g, f.b, 1.0);
}`;

// The full map under the patch takes the patch's mean.
const BACK_FS = /* glsl */`varying vec2 vUv;
uniform sampler2D uHi, uFull;
uniform vec2 uO;
${RECT}
void main() {
  vec2 h = (vUv - uRect.xy) / (uRect.zw - uRect.xy);
  if (h.x < 0.0 || h.y < 0.0 || h.x > 1.0 || h.y > 1.0) { gl_FragColor = texture2D(uFull, vUv); return; }
  gl_FragColor = 0.25 * (texture2D(uHi, h + uO) + texture2D(uHi, h - uO)
    + texture2D(uHi, h + vec2(uO.x, -uO.y)) + texture2D(uHi, h - vec2(uO.x, -uO.y)));
}`;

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
const REGROW_LO_FS = /* glsl */`varying vec2 vUv; uniform sampler2D uSrc; uniform float uS;
${INIT}
void main() {
  vec4 s = texture2D(uSrc, vUv);
  s.r = max(s.r, initLo(vUv * uWall) * uS);
  gl_FragColor = s;
}`;
const REGROW_HI_FS = /* glsl */`varying vec2 vUv; uniform sampler2D uSrc; uniform float uS;
${INIT}
${RECT}
void main() {
  vec4 s = texture2D(uSrc, vUv);
  s.r = max(s.r, initHi(wallUV(vUv) * uWall) * uS);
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
 * @param {{ size?: number, patchSize?: number, clean?: boolean }} [o]
 */
export function createGrime(renderer, { size = 2048, patchSize = 2048, clean = false } = {}) {
  const P = createPass(renderer);
  // src always holds the current dirt; dst is scratch.
  const src = P.rt(size), dst = P.rt(size), hiSrc = P.rt(patchSize), hiDst = P.rt(patchSize);
  const base = () => ({
    uWall: { value: new Vector2(WALL.w, WALL.h) }, uFloor: { value: WALL.floor }, uSill: { value: WALL.sill },
    uClean: { value: clean ? 1 : 0 }
  });
  const rect = new Vector4(0, 0, 1, 1), old = new Vector4(0, 0, 1, 1);
  const init = P.mat(INIT_FS, base());
  const fillM = P.mat(FILL_FS, { ...base(), uRect: { value: rect }, uOld: { value: old }, uHaveOld: { value: 0 },
    uOldHi: { value: hiSrc.texture }, uFull: { value: src.texture } });
  const backM = P.mat(BACK_FS, { uRect: { value: rect }, uHi: { value: hiSrc.texture }, uFull: { value: src.texture },
    uO: { value: new Vector2() } });
  const stampM = P.mat(STAMP_FS, { uSrc: { value: hiSrc.texture }, uAmt: { value: 0 }, ...fanUniforms() });
  const copyLo = P.mat(COPY_FS, { uSrc: { value: dst.texture } });
  const copyHi = P.mat(COPY_FS, { uSrc: { value: hiDst.texture } });
  const regrowLo = P.mat(REGROW_LO_FS, { ...base(), uSrc: { value: src.texture }, uS: { value: 0 } });
  const regrowHi = P.mat(REGROW_HI_FS, { ...base(), uRect: { value: rect }, uSrc: { value: hiSrc.texture }, uS: { value: 0 } });
  const depLo = P.mat(DEPOSIT_FS, { uSrc: { value: src.texture }, uWater: { value: null }, uDt: { value: 0 } });
  const depHi = P.mat(DEPOSIT_FS, { uSrc: { value: hiSrc.texture }, uWater: { value: null }, uDt: { value: 0 } });
  P.draw(init, src);

  let regrowT = -1, havePatch = false, patchM = 10;
  const hiPass = (m, box) => { P.draw(m, hiDst, box); P.draw(copyHi, hiSrc, box); };
  const loPass = (m, box) => { P.draw(m, dst, box); P.draw(copyLo, src, box); };
  const rectBox = () => P.box([Math.max(0, rect.x), Math.max(0, rect.y), Math.min(1, rect.z), Math.min(1, rect.w)], size);

  return {
    texture: src.texture,
    hi: hiSrc.texture,
    /**
     * Point the patch at a new square of wall; fill it on a move.
     * @param {{ rect: () => number[], size: number }} patch
     */
    setPatch(patch) {
      old.copy(rect);
      rect.fromArray(patch.rect());
      patchM = patch.size;
      fillM.uniforms.uHaveOld.value = havePatch ? 1 : 0;
      hiPass(fillM);
      havePatch = true;
      // Four taps a quarter of a full texel apart, in patch UV.
      backM.uniforms.uO.value.set(0.25 / size / (rect.z - rect.x), 0.25 / size / (rect.w - rect.y));
    },
    /** The full map under the patch takes the patch's dirt. */
    writeBack() {
      const box = rectBox();
      if (box) loPass(backM, box);
    },
    /**
     * Stamp the fan along a stroke, in patch UV.
     * @param {{ pts: [number, number][], angle: number, fp: { half: number, sig: number, rate: number } }} stroke
     * @param {number} dt seconds this frame
     */
    stamp(stroke, dt) {
      const uv = setFan(stampM.uniforms, stroke, patchM);
      const box = uv && P.box(uv, patchSize);
      if (!box) return;
      stampM.uniforms.uAmt.value = stroke.fp.rate * dt / stroke.pts.length;
      hiPass(stampM, box);
    },
    /** Thin muddy water leaves silt as it dries, at both levels. */
    deposit(waterHi, waterLo, dt) {
      depHi.uniforms.uWater.value = waterHi; depHi.uniforms.uDt.value = dt;
      depLo.uniforms.uWater.value = waterLo; depLo.uniforms.uDt.value = dt;
      hiPass(depHi);
      loPass(depLo);
    },
    regrow() { regrowT = 0; },
    /** @returns {boolean} true while the dirt grows back */
    update(dt) {
      if (regrowT < 0) return false;
      regrowT += dt;
      const s = Math.min(1, regrowT / REGROW_S);
      // Ease out: the grime creeps back fast, then settles.
      regrowLo.uniforms.uS.value = regrowHi.uniforms.uS.value = 1 - (1 - s) * (1 - s);
      loPass(regrowLo);
      hiPass(regrowHi);
      if (s >= 1) regrowT = -1;
      return true;
    },
    dispose() {
      for (const t of [src, dst, hiSrc, hiDst]) t.dispose();
      P.dispose();
      for (const m of [init, fillM, backM, stampM, copyLo, copyHi, regrowLo, regrowHi, depLo, depHi]) m.dispose();
    }
  };
}
