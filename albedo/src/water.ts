// The water between us and the island: Flare Stack's FFT sea, calm, with the city in its mirror.
// The transform runs when the sea's time or state changes.
import { BufferAttribute, BufferGeometry, DoubleSide, LinearMipmapLinearFilter, Vector3 } from 'three';
import type { ShaderMaterial, WebGLRenderer } from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { WATER } from '../../shared/water.js';
import { createFFT } from './sea/fft.ts';
import { CASCADES, fillH0, seaAt } from './sea/spectrum.ts';
import { SHADE_GLSL } from '../../shared/clouddeck.js';
import { SHORE } from './island.ts';
import { U } from './setup.ts';
import { deck } from './sky.ts';
import { camera } from './view.ts';

// The calm sea stands below the quay tops.
export const WATER_Y = -1.5;
// Sea state: 0 is a low swell, 1 a gale. Time is the sea's clock, in seconds.
export const SEA = { state: 0.08, time: 40, reach: 2500 };

// Rings round the camera; each ring is 2 percent wider than the last.
// The disc lies in local x, y, as the Reflector needs.
const RINGS = 460, SEGS = 512, R0 = 3, GROW = 1.02;
function ringMesh() {
  const pos = new Float32Array((RINGS + 1) * SEGS * 3), idx = new Uint32Array(RINGS * SEGS * 6);
  for (let i = 0, o = 0; i <= RINGS; i++) {
    const r = R0 * (GROW ** i - 1);
    for (let j = 0; j < SEGS; j++, o += 3) {
      const a = j / SEGS * Math.PI * 2;
      pos[o] = Math.cos(a) * r;
      pos[o + 1] = Math.sin(a) * r;
    }
  }
  for (let i = 0, o = 0; i < RINGS; i++) for (let j = 0; j < SEGS; j++) {
    const a = i * SEGS + j, b = i * SEGS + (j + 1) % SEGS, c = a + SEGS, d = b + SEGS;
    idx[o++] = a; idx[o++] = c; idx[o++] = b;
    idx[o++] = b; idx[o++] = c; idx[o++] = d;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setIndex(new BufferAttribute(idx, 1));
  return g;
}

// The sea's shift at a point: x and z sideways, y up. f1 and f2 fade the two short cascades.
const DISP = /* glsl */`
uniform sampler2D uC0, uC1, uC2;
uniform vec3 uSizes;
uniform float uChopK;
vec3 wave(vec2 p, float f1, float f2) {
  vec3 d = texture2D(uC0, p / uSizes.x).rgb + texture2D(uC1, p / uSizes.y).rgb * f1 + texture2D(uC2, p / uSizes.z).rgb * f2;
  return vec3(d.r * uChopK, d.b, d.g * uChopK);
}`;
const VS = /* glsl */`
uniform mat4 textureMatrix;
varying vec4 vUv;
varying vec3 vW;
varying vec2 vP;
${DISP}
${SHORE}
void main() {
  vUv = textureMatrix * vec4(position, 1.0);
  vec4 w = modelMatrix * vec4(position, 1.0);
  // A cascade fades out of the mesh where the rings are too wide for it.
  float r = length(position.xy);
  vec3 s = wave(w.xz, smoothstep(900.0, 300.0, r), smoothstep(150.0, 50.0, r)) * shoreK(w.xz);
  vP = w.xz;
  vW = w.xyz + s;
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
const FS = /* glsl */`
uniform sampler2D tDiffuse;
uniform mat4 textureMatrix;
uniform vec3 uFogC, uCam, uSky, uKeyC, uKeyD;
uniform float uHaze, uHs, uReach, uFogD, uFogH, uRain, uSeaT, uFocal;
uniform vec3 uFogL;
varying vec4 vUv;
varying vec3 vW;
varying vec2 vP;
${WATER}
${DISP}
${SHADE_GLSL}
float vn(vec2 p) { return wtNoised(p).x; }
// A world point, seen in the mirror's texture.
vec2 inMirror(vec3 q) {
  vec4 t = textureMatrix * vec4(q.x, -q.z, q.y - (${WATER_Y.toFixed(2)}), 1.0);
  return t.xy / max(t.w, 1e-3);
}
void main() {
  vec3 d = vW - uCam;
  float dist = length(d);
  d /= dist;
  // Far detail fades out, so the far sea never shimmers.
  float far1 = smoothstep(3500.0, 1500.0, dist), far2 = smoothstep(900.0, 300.0, dist);
  float e = 0.6 + dist * 0.0009;
  vec3 c = wave(vP, far1, far2);
  vec3 px = vec3(e, 0.0, 0.0) + wave(vP + vec2(e, 0.0), far1, far2) - c;
  vec3 pz = vec3(0.0, 0.0, e) + wave(vP + vec2(0.0, e), far1, far2) - c;
  vec3 nF = normalize(cross(pz, px));
  // The broad normal skips the short waves; the mirror reads it as soft gradients.
  float eb = 3.0 + dist * 0.004;
  vec3 cb = wave(vP, far1, 0.0);
  vec3 bx = vec3(eb, 0.0, 0.0) + wave(vP + vec2(eb, 0.0), far1, 0.0) - cb;
  vec3 bz = vec3(0.0, 0.0, eb) + wave(vP + vec2(0.0, eb), far1, 0.0) - cb;
  vec3 nB = normalize(cross(bz, bx));
  vec3 n = normalize(mix(nB, nF, 0.3));
  n = normalize(mix(n, vec3(0.0, 1.0, 0.0), smoothstep(600.0, 4000.0, dist) * 0.45));

  // Gusts ruffle the water in long patches; between them it lies slick.
  vec2 wq = mat2(0.9394, -0.3429, 0.3429, 0.9394) * vP;
  float rough = smoothstep(0.35, 0.7, vn(wq * vec2(0.006, 0.02)) * 0.6 + vn(wq * vec2(0.02, 0.07)) * 0.4);
  rough = mix(0.5, rough, far1);
  // Rain dimples the slick water, so the mirror goes soft.
  rough = max(rough, uRain * 0.7);
  float sig2 = 0.0004 + rough * 0.006 + ((1.0 - far2) * 0.004 + (1.0 - far1) * 0.006) * uHs;
  // Rain rings show near a low eye; far off they only roughen the water.
  vec2 rs = wtRings(vP, uSeaT, wtFoot(dist, max(-d.y, 0.0), uFocal), uRain, 0.6, sig2);
  n = normalize(n + vec3(-rs.x, 0.0, -rs.y));
  nF = normalize(nF + vec3(-rs.x, 0.0, -rs.y));
  // Slick water mirrors at a low angle; ruffled water mirrors less, and wider.
  float F = (0.02 + 0.98 * pow(1.0 - max(dot(-d, n), 0.0), 5.0)) * mix(1.0, 0.55, rough);
  vec3 r = reflect(d, n);
  r.y = abs(r.y);
  // The mirror: the city along the bent ray, blurred where the water is ruffled.
  vec2 uv0 = vUv.xy / vUv.w, uv = inMirror(vW + r * uReach);
  float blur = 1.0 + rough * 6.0;
  vec3 mirror = textureGrad(tDiffuse, uv, dFdx(uv0) * blur, dFdy(uv0) * blur).rgb;
  // Relief: troughs darken and crests brighten, so height reads from afar.
  float hk = smoothstep(-0.4 * uHs, 0.4 * uHs, c.y);
  vec3 body = uSky * vec3(0.05, 0.13, 0.14) * (0.5 + 0.5 * hk);
  // Sunlight passes through the thin tops of the waves: a bottle-green glow.
  float crest = smoothstep(0.05 * uHs, 0.8 * uHs, c.y) * clamp((1.0 - nB.y) * 6.0, 0.0, 1.0);
  // Under a cloud's shadow, the glow and the glints go out.
  float sh = cdShade(vW, uKeyD);
  body += vec3(0.012, 0.07, 0.056) * uKeyC * crest * max(uKeyD.y, 0.0) * sh;
  // The sun: a wide soft sheen, and a tight glint on the fine waves.
  // The glint keeps the sun's energy: the lobe's peak over its spread.
  vec3 rF = reflect(d, nF);
  rF.y = abs(rF.y);
  float size = 0.03;
  vec3 spec = uKeyC * sh * F * (0.5 * pow(max(dot(r, uKeyD), 0.0), 6.0) + wtGlint(rF, uKeyD, sig2, size) / (2.0 * size * size));
  vec3 col = mix(body, mirror, F) + spec;
  // The same haze as the city's.
  float H = 600.0, dh = vW.y - uCam.y;
  float dense = abs(dh) > 1.0 ? H * (exp(-uCam.y / H) - exp(-vW.y / H)) / dh : exp(-uCam.y / H);
  col = mix(col, uFogC, 1.0 - exp(-uHaze * dist * dense));
  // The fog layer, as on the city.
  float Hf = uFogH, df = abs(dh) > 1.0 ? Hf * (exp(-uCam.y / Hf) - exp(-vW.y / Hf)) / dh : exp(-uCam.y / Hf);
  gl_FragColor = vec4(mix(col, uFogL, 1.0 - exp(-uFogD * dist * df)), 1.0);
}`;

export const water = new Reflector(ringMesh(), {
  textureWidth: 1, textureHeight: 1, clipBias: 0.003,
  shader: { uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } }, vertexShader: VS, fragmentShader: FS },
});
water.rotation.x = -Math.PI / 2;
water.position.y = WATER_Y;
water.frustumCulled = false;
// Mipmaps let ruffled water blur the mirror.
const mirrorTex = water.getRenderTarget().texture;
mirrorTex.generateMipmaps = true;
mirrorTex.minFilter = LinearMipmapLinearFilter;
// The Reflector clones its uniforms; the scene's own go in after.
const mat = water.material as ShaderMaterial;
mat.side = DoubleSide;
const seaU = {
  uC0: { value: null as unknown }, uC1: { value: null as unknown }, uC2: { value: null as unknown },
  uSizes: { value: new Vector3(CASCADES[0].size, CASCADES[1].size, CASCADES[2].size) },
  uChopK: { value: 1 }, uHs: { value: 1 }, uReach: { value: SEA.reach },
  uRain: { value: 0 }, uSeaT: { value: 0 }, uFocal: { value: 1000 },
};
Object.assign(mat.uniforms, seaU, { uFogC: U.uFogC, uCam: U.uCam, uSky: U.uSky, uHaze: U.uHaze, uFogD: U.uFogD, uFogH: U.uFogH, uFogL: U.uFogL, uKeyC: U.uKeyC, uKeyD: U.uKeyD }, deck.shadeU);

let fft: ReturnType<typeof createFFT> | null = null, stale = true, ranAt = NaN, foamLife = 1;
// A new sea state or a lost context runs the transform again before the next draw.
export function retuneSea() { stale = true; }
export function runSea(renderer: WebGLRenderer) {
  if (!fft) {
    fft = createFFT(renderer);
    mat.uniforms.uC0.value = fft.out(0);
    mat.uniforms.uC1.value = fft.out(1);
    mat.uniforms.uC2.value = fft.out(2);
  }
  if (stale) {
    const s = seaAt(SEA.state);
    fft.cascades.forEach((c, i) => { fillH0(c.data, i, s.systems); c.h0.needsUpdate = true; });
    mat.uniforms.uChopK.value = s.chop;
    mat.uniforms.uHs.value = s.hs;
    mat.uniforms.uReach.value = SEA.reach;
    foamLife = s.foamLife;
    stale = false;
    ranAt = NaN;
  }
  // The rings need the focal length in pixels: half the frame over tan of half the view.
  mat.uniforms.uSeaT.value = SEA.time;
  mat.uniforms.uFocal.value = renderer.getContext().drawingBufferHeight * 0.5 / Math.tan(camera.fov * Math.PI / 360);
  if (SEA.time === ranAt) return;
  fft.run(SEA.time, Number.isNaN(ranAt) ? 0 : Math.max(0, SEA.time - ranAt), mat.uniforms.uChopK.value, foamLife);
  ranAt = SEA.time;
}

// Rain on the sea, 0 to 1: weather()'s rings.
export const rainSea = (k: number) => { mat.uniforms.uRain.value = k; };

// The reflection keeps the canvas's own size.
export const sizeWater = (w: number, h: number) => { water.getRenderTarget().setSize(w, h); };
