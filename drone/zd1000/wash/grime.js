// The dirt on the facade, in its texture space.
// R holds film: 0 clean, 1 dirty. G is kept for crust (phase 4).
// The jet stamps film away; Reset grows the dirt back.
import {
  WebGLRenderTarget, HalfFloatType, RGBAFormat, LinearFilter, ShaderMaterial, Mesh, PlaneGeometry,
  OrthographicCamera, Scene, Vector2
} from 'three';
import { WALL } from './layout.js';

const MAX_PTS = 40;
const REGROW_S = 2.4;

const VS = /* glsl */`varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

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

// The fan: a line across the stroke, a soft tip and a gaussian across.
const STAMP_FS = /* glsl */`varying vec2 vUv;
uniform sampler2D uSrc;
uniform vec2 uPts[${MAX_PTS}];
uniform int uN;
uniform vec2 uDir;
uniform float uHalf, uSig, uAmt;
void main() {
  vec4 s = texture2D(uSrc, vUv);
  float hit = 0.0;
  for (int i = 0; i < ${MAX_PTS}; i++) {
    if (i >= uN) break;
    vec2 d = vUv - uPts[i];
    float a = dot(d, uDir), b = dot(d, vec2(-uDir.y, uDir.x));
    float wa = 1.0 - smoothstep(uHalf * 0.8, uHalf, abs(a));
    hit += wa * exp(-b * b / (2.0 * uSig * uSig));
  }
  s.r = max(0.0, s.r - uAmt * hit);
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

/**
 * @param {import('three').WebGLRenderer} renderer
 * @param {{ size?: number, clean?: boolean }} [o]
 */
export function createGrime(renderer, { size = 2048, clean = false } = {}) {
  const rt = () => new WebGLRenderTarget(size, size, {
    type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false
  });
  // src always holds the current dirt; dst is scratch.
  const src = rt(), dst = rt();
  const cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new Mesh(new PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const sc = new Scene();
  sc.add(quad);
  const wallU = { uWall: { value: new Vector2(WALL.w, WALL.h) }, uFloor: { value: WALL.floor }, uSill: { value: WALL.sill } };
  const mat = (fs, uniforms) => new ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
  const init = mat(INIT_FS, { ...wallU, uClean: { value: clean ? 1 : 0 } });
  const stampM = mat(STAMP_FS, {
    uSrc: { value: src.texture }, uPts: { value: Array.from({ length: MAX_PTS }, () => new Vector2()) },
    uN: { value: 0 }, uDir: { value: new Vector2(1, 0) }, uHalf: { value: 0 }, uSig: { value: 0 }, uAmt: { value: 0 }
  });
  const copyM = mat(COPY_FS, { uSrc: { value: dst.texture } });
  const regrowM = mat(REGROW_FS, { ...wallU, uSrc: { value: src.texture }, uS: { value: 0 }, uClean: { value: clean ? 1 : 0 } });

  const draw = (m, target, box) => {
    const prev = renderer.getRenderTarget();
    target.scissorTest = !!box;
    if (box) target.scissor.set(box[0], box[1], box[2], box[3]);
    quad.material = m;
    renderer.setRenderTarget(target);
    renderer.render(sc, cam);
    renderer.setRenderTarget(prev);
  };
  draw(init, src);

  let regrowT = -1;
  return {
    texture: src.texture,
    /**
     * Stamp the fan along a stroke.
     * @param {[number, number][]} pts substep points in UV
     * @param {number} angle the fan's line angle in UV
     * @param {{ half: number, sig: number, rate: number }} fp the footprint in metres
     * @param {number} dt seconds this frame
     */
    stamp(pts, angle, fp, dt) {
      const n = Math.min(MAX_PTS, pts.length);
      if (!n) return;
      const half = fp.half / WALL.w, sig = fp.sig / WALL.w, pad = half + 3 * sig;
      let u0 = 1, v0 = 1, u1 = 0, v1 = 0;
      const U = stampM.uniforms;
      for (let i = 0; i < n; i++) {
        const [u, v] = pts[i];
        U.uPts.value[i].set(u, v);
        u0 = Math.min(u0, u - pad); v0 = Math.min(v0, v - pad);
        u1 = Math.max(u1, u + pad); v1 = Math.max(v1, v + pad);
      }
      const x0 = Math.max(0, Math.floor(u0 * size)), y0 = Math.max(0, Math.floor(v0 * size));
      const x1 = Math.min(size, Math.ceil(u1 * size)), y1 = Math.min(size, Math.ceil(v1 * size));
      if (x1 <= x0 || y1 <= y0) return;
      U.uN.value = n;
      U.uDir.value.set(Math.cos(angle), Math.sin(angle));
      U.uHalf.value = half; U.uSig.value = sig;
      U.uAmt.value = fp.rate * dt / n;
      const box = [x0, y0, x1 - x0, y1 - y0];
      draw(stampM, dst, box);
      draw(copyM, src, box);
    },
    regrow() { regrowT = 0; },
    /** @returns {boolean} true while the dirt grows back */
    update(dt) {
      if (regrowT < 0) return false;
      regrowT += dt;
      const s = Math.min(1, regrowT / REGROW_S);
      // Ease out: the grime creeps back fast, then settles.
      regrowM.uniforms.uS.value = 1 - (1 - s) * (1 - s);
      draw(regrowM, dst);
      draw(copyM, src);
      if (s >= 1) regrowT = -1;
      return true;
    },
    dispose() {
      src.dispose(); dst.dispose(); quad.geometry.dispose();
      init.dispose(); stampM.dispose(); copyM.dispose(); regrowM.dispose();
    }
  };
}
