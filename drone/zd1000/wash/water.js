// Water on the facade at two levels: R depth, G mud, B wetness, A foam.
// Pressure washer's water pass, turned for a wall: gravity pulls down the face.
// The patch map round the drone takes the jet; the full map carries the run-off.
// Window ledges catch the water and pour it off at the mullions.
import {
  BufferGeometry, BufferAttribute, Points, ShaderMaterial, Scene, OrthographicCamera,
  CustomBlending, AddEquation, OneFactor, Vector2, Vector4
} from 'three';
import { WALL, PART_GLSL } from './layout.js';
import { createPass, FAN_GLSL, fanUniforms, setFan } from './pass.js';
import { createRivulets } from './rivulets.js';

const WATER_FS = /* glsl */`varying vec2 vUv;
uniform sampler2D uW, uDirt, uLo;
uniform vec2 uTx, uOrigin, uSpan;
uniform vec4 uRect;
uniform float uDt, uT, uRate, uStill, uHasLo;
uniform vec2 uC0, uC1;
${FAN_GLSL}
${PART_GLSL}
float wh(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float wn(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(wh(i), wh(i + vec2(1, 0)), u.x), mix(wh(i + vec2(0, 1)), wh(i + vec2(1, 1)), u.x), u.y);
}
// Off this map, the patch reads the full map; the full map reads nothing.
vec4 at(vec2 uv) {
  if (uv.x >= 0.0 && uv.y >= 0.0 && uv.x <= 1.0 && uv.y <= 1.0) return texture2D(uW, uv);
  if (uHasLo < 0.5) return vec4(0.0);
  vec2 w = mix(uRect.xy, uRect.zw, uv);
  if (w.x < 0.0 || w.y < 0.0 || w.x > 1.0 || w.y > 1.0) return vec4(0.0);
  return texture2D(uLo, w);
}
// The ledge row a height falls in; a row change means a ledge between.
float row(float y) { return floor((y - W_SILL) / W_FLOOR); }
bool dripAt(float x) { return abs(floor(x / W_BAY + 0.5) * W_BAY - x) < 0.06; }
// Water from above a ledge never reaches below it, except where it pours.
vec4 take(vec2 uv, vec2 p) {
  vec2 q = uOrigin + uv * uSpan;
  if (p.x < W_BLANK && row(q.y) > row(p.y) && !dripAt(p.x)) return vec4(0.0);
  return at(uv);
}
// The blast drives water away from the fan line, in metres.
vec2 push(vec2 p) {
  if (uN < 1) return vec2(0.0);
  vec2 c = uOrigin + uPts[uN - 1] * uSpan, h = uDir * uHalf * uSpan.x;
  vec2 a = c - h, ab = 2.0 * h;
  float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-8), 0.0, 1.0);
  vec2 d = p - a - ab * t;
  float l = length(d);
  return l > 1e-5 ? d / l * 1.1 * exp(-l / 0.05) : vec2(0.0);
}
void main() {
  vec2 p = uOrigin + vUv * uSpan;
  vec4 w = texture2D(uW, vUv);
  float part = wallPart(p);
  float glass = part < 0.5 ? 1.0 : 0.0;
  // Glass sheds water fastest; concrete holds it back.
  float shed = part < 0.5 ? 1.0 : part < 1.5 ? 0.8 : 0.55;
  float deep = smoothstep(0.02, 0.45, w.r);
  // A dry texel under a wet one pulls the front down.
  float deepUp = max(deep, smoothstep(0.02, 0.45, take(vUv + vec2(0.0, 2.0 * uTx.y), p).r));
  vec2 v = vec2(0.0, -1.2) * deepUp * shed + push(p);
  float drip = floor(p.x / W_BAY + 0.5) * W_BAY;
  // On a ledge the water runs to the nearest mullion; the band is at least 1.5 texels.
  float band = max(0.03, 1.5 * uTx.y * uSpan.y);
  if (ledgeDist(p) < band && !dripAt(p.x)) v = vec2(sign(drip - p.x) * 0.4 * deepUp, -0.6 * deepUp);
  // Running water meanders a little.
  v.x += (wn(p * 9.0 + vec2(0.0, uT * 0.5 * (1.0 - uStill))) - 0.5) * 0.14 * deep;
  vec2 back = vUv - v * uDt / uSpan;
  vec4 s = take(back, p);
  // Piled water evens out with its neighbours; a blur keeps the amount.
  vec4 nb = 0.25 * (take(back + vec2(uTx.x, 0.0), p) + take(back - vec2(uTx.x, 0.0), p)
    + take(back + vec2(0.0, uTx.y), p) + take(back - vec2(0.0, uTx.y), p));
  s.rga = mix(s.rga, nb.rga, clamp(uDt * 5.0, 0.0, 0.5));
  float wet = w.b;
  vec4 dt = texture2D(uDirt, vUv);
  // The jet brings water and foam, and lifts grime into the water as mud.
  if (uN > 0) {
    float e = fanHit(vUv) / float(uN) * uDt;
    if (e > 1e-5) {
      float lift = dt.r * (1.0 - exp(-uRate * e));
      s.r += e * 30.0;
      s.g += lift * 2.0;
      s.a += e * 6.0 + lift * 0.35;
      wet = max(wet, smoothstep(0.0, 0.006, e));
    }
    // Overspray wets a band round the jet's path.
    vec2 c0 = uOrigin + uC0 * uSpan, cc = uOrigin + uC1 * uSpan - c0;
    float t = clamp(dot(p - c0, cc) / max(dot(cc, cc), 1e-8), 0.0, 1.0);
    float hl = uHalf * uSpan.x;
    wet = max(wet, 0.75 * (1.0 - smoothstep(hl, hl + 0.06, length(p - c0 - cc * t))));
  }
  // Concrete drinks the water; glass hardly does. The rest evaporates.
  float bare = exp(-5.0 * dt.r);
  float drink = mix(0.22, 0.02, glass);
  s.r = min(max(0.0, s.r - (0.04 + drink * mix(0.3, 1.0, bare)) * uDt) * exp(-0.3 * uDt), 2.5);
  s.g = min(s.g * exp(-0.35 * uDt), s.r * 1.6);
  s.a = min(s.a * exp(-4.0 * uDt), 1.4);
  // Wet surfaces dry: glass first, concrete slower; standing water keeps them wet.
  float rate = mix(0.12, 0.22, glass) * (0.75 + 0.5 * wn(p * 6.0));
  wet = max(wet - rate * uDt, smoothstep(0.0, 0.08, s.r));
  gl_FragColor = vec4(s.r, s.g, clamp(wet, 0.0, 1.0), s.a);
}`;

const COPY_FS = /* glsl */`varying vec2 vUv; uniform sampler2D uSrc;
void main() { gl_FragColor = texture2D(uSrc, vUv); }`;
const ZERO_FS = /* glsl */`void main() { gl_FragColor = vec4(0.0); }`;

// A moved patch: the old patch where they overlap, else the full map.
const SHIFT_FS = /* glsl */`varying vec2 vUv;
uniform sampler2D uOldHi, uLo;
uniform vec4 uRect, uOld;
uniform float uHaveOld;
void main() {
  vec2 w = mix(uRect.xy, uRect.zw, vUv);
  vec2 o = (w - uOld.xy) / (uOld.zw - uOld.xy);
  if (uHaveOld > 0.5 && o.x >= 0.0 && o.y >= 0.0 && o.x <= 1.0 && o.y <= 1.0) { gl_FragColor = texture2D(uOldHi, o); return; }
  gl_FragColor = w.x < 0.0 || w.y < 0.0 || w.x > 1.0 || w.y > 1.0 ? vec4(0.0) : texture2D(uLo, w);
}`;

// The full map under the patch takes the patch's mean.
const BACK_FS = /* glsl */`varying vec2 vUv;
uniform sampler2D uHi, uLo;
uniform vec4 uRect;
uniform vec2 uO;
void main() {
  vec2 h = (vUv - uRect.xy) / (uRect.zw - uRect.xy);
  if (h.x < 0.0 || h.y < 0.0 || h.x > 1.0 || h.y > 1.0) { gl_FragColor = texture2D(uLo, vUv); return; }
  gl_FragColor = 0.25 * (texture2D(uHi, h + uO) + texture2D(uHi, h - uO)
    + texture2D(uHi, h + vec2(uO.x, -uO.y)) + texture2D(uHi, h - vec2(uO.x, -uO.y)));
}`;

// Rivulet heads as points, in wall metres: each pours water and mud into a map.
const RIV_VS = /* glsl */`attribute vec2 aVM;
uniform vec4 uView;
uniform float uPx;
varying vec2 vVM, vP;
void main() {
  vP = position.xy;
  gl_Position = vec4((position.xy - uView.xy) / uView.zw * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = max(2.0, (0.02 + 0.02 * aVM.x) * uPx);
  vVM = aVM;
}`;
const RIV_FS = /* glsl */`varying vec2 vVM, vP; uniform float uAmt;
// The full map skips heads inside the patch: x0, y0, x1, y1 in metres.
uniform vec4 uSkip;
void main() {
  if (vP.x > uSkip.x && vP.y > uSkip.y && vP.x < uSkip.z && vP.y < uSkip.w) discard;
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float a = max(0.0, 1.0 - dot(q, q)) * uAmt * (0.5 + 0.5 * vVM.x);
  gl_FragColor = vec4(a, a * vVM.y, 0.0, 0.0);
}`;

const MAX_RIV = 40;

/**
 * @param {import('three').WebGLRenderer} renderer
 * @param {{ size: number, patchSize: number, dirt: import('three').Texture, dirtHi: import('three').Texture, still?: boolean }} o
 */
export function createWater(renderer, { size, patchSize, dirt, dirtHi, still = false }) {
  const P = createPass(renderer);
  const lo = P.rt(size), loDst = P.rt(size), hi = P.rt(patchSize), hiDst = P.rt(patchSize);
  const rect = new Vector4(0, 0, 1, 1), old = new Vector4(0, 0, 1, 1);
  const waterMat = (src, dirtTex, n, origin, span, hasLo) => P.mat(WATER_FS, {
    uW: { value: src.texture }, uDirt: { value: dirtTex }, uLo: { value: lo.texture },
    uTx: { value: new Vector2(1 / n, 1 / n) }, uOrigin: { value: origin }, uSpan: { value: span },
    uRect: { value: rect }, uHasLo: { value: hasLo },
    uDt: { value: 0 }, uT: { value: 0 }, uRate: { value: 0 }, uStill: { value: still ? 1 : 0 },
    uC0: { value: new Vector2() }, uC1: { value: new Vector2() }, ...fanUniforms()
  });
  const hiOrigin = new Vector2(), hiSpan = new Vector2(10, 10);
  const hiM = waterMat(hi, dirtHi, patchSize, hiOrigin, hiSpan, 1);
  const loM = waterMat(lo, dirt, size, new Vector2(0, 0), new Vector2(WALL.w, WALL.h), 0);
  const copyLo = P.mat(COPY_FS, { uSrc: { value: loDst.texture } });
  const copyHi = P.mat(COPY_FS, { uSrc: { value: hiDst.texture } });
  const zeroM = P.mat(ZERO_FS, {});
  const shiftM = P.mat(SHIFT_FS, { uOldHi: { value: hi.texture }, uLo: { value: lo.texture },
    uRect: { value: rect }, uOld: { value: old }, uHaveOld: { value: 0 } });
  const backM = P.mat(BACK_FS, { uHi: { value: hi.texture }, uLo: { value: lo.texture }, uRect: { value: rect },
    uO: { value: new Vector2() } });

  const riv = createRivulets({ max: MAX_RIV });
  const rPos = new BufferAttribute(new Float32Array(MAX_RIV * 3), 3), rVM = new BufferAttribute(new Float32Array(MAX_RIV * 2), 2);
  const rGeo = new BufferGeometry();
  rGeo.setAttribute('position', rPos);
  rGeo.setAttribute('aVM', rVM);
  const rMat = new ShaderMaterial({
    vertexShader: RIV_VS, fragmentShader: RIV_FS,
    uniforms: { uView: { value: new Vector4() }, uPx: { value: 1 }, uAmt: { value: 0 }, uSkip: { value: new Vector4(1, 1, 0, 0) } },
    depthTest: false, depthWrite: false, transparent: true,
    blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor
  });
  const rPts = new Points(rGeo, rMat);
  rPts.frustumCulled = false;
  const rScene = new Scene();
  rScene.add(rPts);
  const rCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const pour = (target, x0, y0, w, h, px, skip) => {
    rMat.uniforms.uView.value.set(x0, y0, w, h);
    if (skip) rMat.uniforms.uSkip.value.set(hiOrigin.x, hiOrigin.y, hiOrigin.x + hiSpan.x, hiOrigin.y + hiSpan.y);
    else rMat.uniforms.uSkip.value.set(1, 1, 0, 0);
    rMat.uniforms.uPx.value = px;
    P.add(rScene, rCam, target);
  };

  let havePatch = false;
  const hiPass = m => { P.draw(m, hiDst); P.draw(copyHi, hi); };
  const loPass = (m, box) => { P.draw(m, loDst, box); P.draw(copyLo, lo, box); };
  const clear = () => { P.draw(zeroM, lo); P.draw(zeroM, hi); riv.heads.length = 0; };
  clear();

  return {
    texture: lo.texture,
    hi: hi.texture,
    rivulets: riv,
    /**
     * Point the patch at a new square of wall; carry its water over.
     * @param {{ rect: () => number[], x0: number, y0: number, size: number }} patch
     */
    setPatch(patch) {
      old.copy(rect);
      rect.fromArray(patch.rect());
      hiOrigin.set(patch.x0, patch.y0);
      hiSpan.set(patch.size, patch.size);
      shiftM.uniforms.uHaveOld.value = havePatch ? 1 : 0;
      hiPass(shiftM);
      havePatch = true;
      backM.uniforms.uO.value.set(0.25 / size / (rect.z - rect.x), 0.25 / size / (rect.w - rect.y));
    },
    /**
     * @param {number} dt
     * @param {number} t seconds of capped steps
     * @param {{ pts: [number, number][], angle: number, fp: { half: number, sig: number, rate: number } } | null} stroke in patch UV
     */
    step(dt, t, stroke) {
      if (dt <= 0) return;
      const U = hiM.uniforms;
      const n = setFan(U, stroke, hiSpan.x) ? U.uN.value : 0;
      if (n) {
        U.uC0.value.fromArray(stroke.pts[0]);
        U.uC1.value.fromArray(stroke.pts[n - 1]);
      }
      U.uRate.value = stroke ? stroke.fp.rate : 0;
      for (const m of [hiM, loM]) { m.uniforms.uDt.value = dt; m.uniforms.uT.value = t; }
      // The patch reads last frame's full map at its edges.
      hiPass(hiM);
      loPass(loM);
      const box = P.box([Math.max(0, rect.x), Math.max(0, rect.y), Math.min(1, rect.z), Math.min(1, rect.w)], size);
      if (box) loPass(backM, box);
      riv.step(dt);
      const k = riv.heads.length;
      if (!k) return;
      riv.heads.forEach((h, i) => {
        rPos.setXYZ(i, h.x, h.y, 0);
        rVM.setXY(i, Math.min(1, h.vol), h.mud);
      });
      rPos.needsUpdate = rVM.needsUpdate = true;
      rGeo.setDrawRange(0, k);
      rMat.uniforms.uAmt.value = dt * 20;
      // Each head pours into one map: the patch inside it, the full map outside.
      pour(hi, hiOrigin.x, hiOrigin.y, hiSpan.x, hiSpan.y, patchSize / hiSpan.x, false);
      pour(lo, 0, 0, WALL.w, WALL.h, size / WALL.w, true);
    },
    clear,
    dispose() {
      for (const r of [lo, loDst, hi, hiDst]) r.dispose();
      P.dispose();
      for (const m of [hiM, loM, copyLo, copyHi, zeroM, shiftM, backM, rMat]) m.dispose();
      rGeo.dispose();
    }
  };
}
