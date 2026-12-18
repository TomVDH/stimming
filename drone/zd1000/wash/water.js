// Water on the facade, in its texture space: R depth, G mud, B wetness, A foam.
// Pressure washer's water pass, turned for a wall: gravity pulls down the face.
// Window ledges catch the water and pour it off at the mullions.
import {
  BufferGeometry, BufferAttribute, Points, ShaderMaterial, Scene, OrthographicCamera,
  CustomBlending, AddEquation, OneFactor, Vector2
} from 'three';
import { WALL, PART_GLSL } from './layout.js';
import { createPass, FAN_GLSL, fanUniforms, setFan } from './pass.js';
import { createRivulets } from './rivulets.js';

const WATER_FS = /* glsl */`varying vec2 vUv;
uniform sampler2D uW, uDirt;
uniform vec2 uTx, uWall;
uniform float uDt, uT, uRate, uStill;
${FAN_GLSL}
${PART_GLSL}
float wh(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float wn(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(wh(i), wh(i + vec2(1, 0)), u.x), mix(wh(i + vec2(0, 1)), wh(i + vec2(1, 1)), u.x), u.y);
}
void main() {
  vec2 p = vUv * uWall;
  vec4 w = texture2D(uW, vUv);
  float part = wallPart(p);
  float glass = part < 0.5 ? 1.0 : 0.0;
  // Glass sheds water fastest; concrete holds it back.
  float shed = part < 0.5 ? 1.0 : part < 1.5 ? 0.8 : 0.55;
  float deep = smoothstep(0.02, 0.45, w.r);
  // A dry texel under a wet one pulls the front down.
  float deepUp = max(deep, smoothstep(0.02, 0.45, texture2D(uW, vUv + vec2(0.0, 2.0 * uTx.y)).r));
  vec2 v = vec2(0.0, -1.2) * deepUp * shed;
  float drip = floor(p.x / W_BAY + 0.5) * W_BAY;
  bool atDrip = abs(drip - p.x) < 0.06;
  // On a ledge the water runs along it to the nearest mullion.
  // It still fills from above, so a ledge collects.
  if (ledgeDist(p) < 0.03 && !atDrip) v = vec2(sign(drip - p.x) * 0.4 * deepUp, -0.6 * deepUp);
  // Running water meanders a little.
  v.x += (wn(p * 9.0 + vec2(0.0, uT * 0.5 * (1.0 - uStill))) - 0.5) * 0.14 * deep;
  vec2 back = vUv - v * uDt / uWall;
  vec4 s = texture2D(uW, back);
  // A ledge above blocks water from above, except where it pours.
  float above = ledgeDist(vec2(p.x, p.y + 0.03));
  if (above < 0.03 && back.y * uWall.y > p.y + 0.001 && !atDrip) s = vec4(0.0, 0.0, w.b, 0.0);
  // Piled water evens out with its neighbours; a blur keeps the amount.
  vec4 nb = 0.25 * (texture2D(uW, back + vec2(uTx.x, 0.0)) + texture2D(uW, back - vec2(uTx.x, 0.0))
    + texture2D(uW, back + vec2(0.0, uTx.y)) + texture2D(uW, back - vec2(0.0, uTx.y)));
  s.rga = mix(s.rga, nb.rga, clamp(uDt * 5.0, 0.0, 0.5));
  if (back.x < 0.0 || back.x > 1.0 || back.y < 0.0 || back.y > 1.0) s = vec4(0.0);
  float wet = w.b;
  vec4 dt = texture2D(uDirt, vUv);
  // The jet brings water and foam, and lifts grime into the water as mud.
  if (uN > 0) {
    float e = fanHit(vUv) / float(uN) * uDt;
    if (e > 1e-6) {
      float lift = min(dt.r, uRate * e);
      s.r += e * 30.0;
      s.g += lift * 2.0;
      s.a += e * 6.0 + lift * 0.35;
      wet = 1.0;
    }
  }
  // Concrete drinks the water; glass hardly does. The rest evaporates.
  float bare = exp(-5.0 * dt.r);
  float drink = mix(0.22, 0.02, glass);
  s.r = min(max(0.0, s.r - (0.04 + drink * bare) * uDt) * exp(-0.3 * uDt), 2.5);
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

// Rivulet heads as points: each pours water and mud into the map.
const RIV_VS = /* glsl */`attribute vec2 aVM;
uniform float uPx;
varying vec2 vVM;
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
  gl_PointSize = max(2.0, (0.02 + 0.02 * aVM.x) * uPx);
  vVM = aVM;
}`;
const RIV_FS = /* glsl */`varying vec2 vVM; uniform float uAmt;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float a = max(0.0, 1.0 - dot(q, q)) * uAmt * (0.5 + 0.5 * vVM.x);
  gl_FragColor = vec4(a, a * vVM.y, 0.0, 0.0);
}`;

const MAX_RIV = 40;

/**
 * @param {import('three').WebGLRenderer} renderer
 * @param {{ size: number, dirt: import('three').Texture, still?: boolean }} o
 */
export function createWater(renderer, { size, dirt, still = false }) {
  const P = createPass(renderer);
  const src = P.rt(size), dst = P.rt(size);
  const waterM = P.mat(WATER_FS, {
    uW: { value: src.texture }, uDirt: { value: dirt },
    uTx: { value: new Vector2(1 / size, 1 / size) }, uWall: { value: new Vector2(WALL.w, WALL.h) },
    uDt: { value: 0 }, uT: { value: 0 }, uRate: { value: 0 }, uStill: { value: still ? 1 : 0 }, ...fanUniforms()
  });
  const copyM = P.mat(COPY_FS, { uSrc: { value: dst.texture } });
  const zeroM = P.mat(ZERO_FS, {});

  const riv = createRivulets({ max: MAX_RIV });
  const rPos = new BufferAttribute(new Float32Array(MAX_RIV * 3), 3), rVM = new BufferAttribute(new Float32Array(MAX_RIV * 2), 2);
  const rGeo = new BufferGeometry();
  rGeo.setAttribute('position', rPos);
  rGeo.setAttribute('aVM', rVM);
  const rMat = new ShaderMaterial({
    vertexShader: RIV_VS, fragmentShader: RIV_FS,
    uniforms: { uPx: { value: size / WALL.w }, uAmt: { value: 0 } },
    depthTest: false, depthWrite: false, transparent: true,
    blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor
  });
  const rPts = new Points(rGeo, rMat);
  rPts.frustumCulled = false;
  const rScene = new Scene();
  rScene.add(rPts);
  const rCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const clear = () => { P.draw(zeroM, src); riv.heads.length = 0; };
  clear();

  return {
    texture: src.texture,
    rivulets: riv,
    /**
     * @param {number} dt
     * @param {number} t seconds
     * @param {{ pts: [number, number][], angle: number, fp: { half: number, sig: number, rate: number } } | null} stroke
     */
    step(dt, t, stroke) {
      if (dt <= 0) return;
      const U = waterM.uniforms;
      setFan(U, stroke, WALL.w);
      U.uDt.value = dt; U.uT.value = t;
      U.uRate.value = stroke ? stroke.fp.rate : 0;
      P.draw(waterM, dst);
      P.draw(copyM, src);
      riv.step(dt);
      const n = riv.heads.length;
      if (!n) return;
      riv.heads.forEach((h, i) => {
        rPos.setXYZ(i, h.x / WALL.w * 2 - 1, h.y / WALL.h * 2 - 1, 0);
        rVM.setXY(i, Math.min(1, h.vol), h.mud);
      });
      rPos.needsUpdate = rVM.needsUpdate = true;
      rGeo.setDrawRange(0, n);
      rMat.uniforms.uAmt.value = dt * 20;
      P.add(rScene, rCam, src);
    },
    clear,
    dispose() {
      src.dispose(); dst.dispose(); P.dispose();
      waterM.dispose(); copyM.dispose(); zeroM.dispose(); rGeo.dispose(); rMat.dispose();
    }
  };
}
