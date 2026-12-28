// Shared cloud deck for WebGLRenderer: the GLSL half of clouddeck-tsl.ts, the same maths.
// The low deck: dome cells on a cover map, broken by billows; wisps tear near edges.
// Each sample takes the sun that reaches its own height, so cloud near the sunset glows gold.
// A thin high sheet catches red light from below after the sun has gone.
// The march draws at part size and keeps its last frames, moved with the camera's turn.
// The shader works in kilometres; the host gives metres. Plan: docs/plans/clouddeck.md.
//
//   import * as THREE from 'three';
//   const deck = makeCloudDeck(THREE, renderer, { sky: { glsl, u } });
//   // sky.glsl declares its uniforms and defines vec3 cdSky(vec3 d), the sky in the frame's light.
//   // It must also hold SKYBAKE_GLSL (atmosphere-gl.ts): the deck reads its sunlight by height.
//   deck.set({ cover: 0.35, high: 0.4 });   // any of CLOUDDECK_FX's keys
//   deck.light({ dir, gain, night: [r, g, b], haze, hazeKm, smoke });
//   deck.move(seconds, travel);             // travel comes from makeConditions(); without it the deck drifts by itself
//   deck.view(camera);                      // each frame, before the scene draws
//   // Host shaders take OVER_GLSL with deck.overU:
//   //   c = cdOver(c, gl_FragCoord.xy / size);    the sky with the cloud over it
//   //   c = cdMirror(c, dir);                     the same along any ray, for mirrors and fill light
//   // and SHADE_GLSL with deck.shadeU: lit *= cdShade(worldPos, sun).
// The frame blends with the last ones: draw until deck.settled() is true.
import type * as Three from 'three';
import type { Camera, Texture, WebGLRenderer, WebGLRenderTarget } from 'three';
import { FIT } from './air.js';
import { SMOKE } from './airmulti.js';
import { CLOUDDECK_FX, deckCut, deckStand, deckStep, deckTop, deckTravel } from './clouddeck-fx.js';
import type { DeckTravel, DeckValues } from './clouddeck-fx.js';
import { volTex } from './volnoise.js';
import type { VolThree } from './volnoise.js';

/** The three.js classes that makeCloudDeck() needs. Pass the three.js namespace. */
export type DeckThree = VolThree & Pick<typeof Three, 'Camera' | 'HalfFloatType' | 'Mesh' | 'PlaneGeometry' | 'ShaderMaterial' | 'LinearFilter' | 'RepeatWrapping' | 'RGBAFormat' | 'Vector2' | 'Vector3' | 'Vector4' | 'WebGLRenderTarget'>;
type Uniforms = Record<string, { value: unknown }>;

/** The deck's cost and the host's sky. */
export interface DeckOptions {
  /** GLSL that defines vec3 cdSky(vec3 d) and holds SKYBAKE_GLSL, and the uniforms it reads. */
  sky: { glsl: string; u: Uniforms };
  /** Long steps along a view ray. */
  steps?: number;
  /** The march's size, as a share of the drawing buffer. */
  scale?: number;
  /** The whole sky's small map, for mirrors and fill light: width and height. */
  dome?: [number, number];
}

const v3 = (a: readonly number[]) => `vec3(${a.join(', ')})`;
/** The deck's shapes, its air and its march, as GLSL. The host's cdSky comes first. */
export const DECK_GLSL = /* glsl */`
precision highp sampler3D;
uniform sampler3D uVol;
uniform vec3 uCdSun, uCdNight, uCdEye;
// Where the pattern stands for the low cloud and for the high sheet, in km.
uniform vec2 uCdFrom, uCdFromHigh;
uniform float uCdGain, uCdCut, uCdHigh, uCdTime, uCdBase, uCdTop, uCdSheet, uCdDens, uCdHaze, uCdHazeKm, uCdSmoke, uCdJit;
const float CD_R = 6371.0;
float cdStretch(float x) { return clamp((x - 0.56) / 0.35, 0.0, 1.0); }
vec4 cdRead(vec3 p) { return texture(uVol, p); }
// A smooth read: plain linear reads show the texels as flat facets.
vec4 cdSoft(vec3 p) { vec3 q = p * 64.0 + 0.5, i = floor(q), f = q - i; return cdRead((i + f * f * (3.0 - 2.0 * f) - 0.5) / 64.0); }
// Cover on the map, about 0.2 to 0.8, from two slices turned at odd angles and scales.
float cdCover(vec2 w) {
  vec2 a = vec2(w.x * 0.825 + w.y * 0.565, w.y * 0.825 - w.x * 0.565) / 70.0, b = vec2(w.y * 0.947 - w.x * 0.32, -w.x * 0.947 - w.y * 0.32) / 27.2;
  return (cdSoft(vec3(a, 0.13)).r * 0.65 + cdSoft(vec3(b, 0.44)).r * 0.35 - 0.6) * 2.4 + 0.2;
}
// Round lumps at two sizes; they rise slowly, so the tops boil.
float cdBillow(vec2 w, float y) {
  vec4 m = cdRead(vec3(w.x * 0.8 - w.y * 0.6, y - uCdTime * 0.008, w.x * 0.6 + w.y * 0.8) / 2.6);
  return smoothstep(0.3, 0.7, m.b) * 0.8 + m.g * 0.4 - 0.58;
}
float cdBillowFine(vec2 w, float y) {
  vec4 m = cdRead((vec3(w.x * 0.47 + w.y * 0.88, y * 1.1 - uCdTime * 0.014, w.y * 0.47 - w.x * 0.88) + 3.7) / 0.8);
  return m.g * 0.6 + m.b * 0.4 - 0.48;
}
// Wisps tear the edges of near cloud.
float cdWisp(vec2 w, float y) { return cdRead((vec3(w.x, y * 1.3 - uCdTime * 0.02, w.y) + 1.3) / 0.27).g - 0.5; }
// Density at p (x, height, z in km), 0 to 1, then the sample's depth in its dome, lump size and lumped depth.
// fine adds small lumps and wisps, for the eye's march only; near sets the wisps.
vec4 cdShape(vec3 p, float edge, float near, bool fine) {
  vec2 w = p.xz + uCdFrom;
  float c = smoothstep(uCdCut - 0.1, uCdCut + 0.14, cdCover(w));
  if (c <= 0.001) return vec4(0.0, 0.0, 1.0, 0.0);
  // More cover makes bigger, closer cells.
  float loc = clamp((cdStretch(cdSoft(vec3(w.x, 3.1, w.y) / 7.0).r) - (1.0 - c)) / max(c, 0.05), 0.0, 1.0);
  // The depth is measured round the dome, so the billows bulge its sides too.
  float H = (uCdTop - uCdBase) * (c * 0.6 + 0.27), hz = 1.0 - loc, v = (p.y - uCdBase + 0.1) / max(H, 0.05);
  float sh = min((1.0 - sqrt(hz * hz + v * v)) * H, (p.y - uCdBase) * 1.5), A = loc * 0.45 + 0.25;
  if (sh <= -A * 0.55) return vec4(0.0, 0.0, 1.0, 0.0);
  float fb = sh + A * cdBillow(w, p.y);
  if (fine) fb += A * 0.4 * cdBillowFine(w, p.y) + A * 0.3 * cdWisp(w, p.y) * near;
  // The base stays flat: no billow hangs below it.
  return vec4(smoothstep(0.0, edge, fb) * smoothstep(uCdBase - 0.04, uCdBase + 0.06, p.y), sh, A, fb);
}
// Optical depth toward the light, in growing steps.
float cdDepth(vec3 p) {
  float od = 0.0, st = 0.15;
  for (int j = 0; j < 4; j++) { p += uCdSun * st; od += cdShape(p, 0.2, 0.0, false).x * st; st *= 1.9; }
  return od * uCdDens;
}
// Where a ray from the eye reaches height h on the curved Earth, in km.
float cdReach(float dy, float h) { return (sqrt(dy * dy + (h - uCdEye.y) * 2.0 / CD_R) - dy) * CD_R; }
// The air's mass from the eye to a point t km off at height y, for a layer of height H.
float cdMass(float t, float y, float H) {
  float e = uCdEye.y, dh = y - e;
  return t * (abs(dh) > 0.001 ? (exp(-e / H) - exp(-y / H)) * H / dh : exp(-e / H));
}
// What the air lets through from there, by channel.
vec3 cdClear(float t, float y) {
  float hz = uCdHazeKm, e = uCdEye.y, dh = max(y - e, 0.001);
  float low = t * (exp(-e / hz) - exp(-y / hz)) * hz / dh * uCdHaze;
  return exp(-(${v3(FIT.gas)} * cdMass(t, y, 8.0) + cdMass(t, y, 1.2) * 4.44e-3 + low + ${v3(SMOKE.ext)} * cdMass(t, y, ${SMOKE.km.toFixed(2)}) * uCdSmoke / ${SMOKE.km.toFixed(2)}));
}
// The sine of the light's height over a point's own horizon.
float cdMu(vec3 p) { return dot(normalize(vec3(p.x, p.y + CD_R, p.z)), uCdSun); }
float cdHg(float mu, float g) { return (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5); }
float cdGrain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// The high sheet's cover at q; o shifts it toward the light. rip draws its ripples.
float cdSheetAt(vec2 q, float fade, bool rip) {
  float warp = cdSoft(vec3(q / 61.0, 0.71)).b - 0.4;
  float big = cdStretch(cdSoft(vec3(q.x / 140.0, q.y / 90.0, 0.27)).r), streak = cdStretch(cdSoft(vec3(q.x / 48.0, q.y / 13.0 + warp * 0.7, 0.83)).r);
  // Rows of small puffs, as in a mackerel sky; far ones merge.
  vec4 lump = cdRead(vec3(q.x / 9.0 + warp * 2.0, q.y / 5.0, 0.39)), dots = cdRead(vec3(q.x / 4.1 + warp * 3.0, q.y / 2.3, 0.61));
  float puffs = smoothstep(0.34, 0.74, lump.b * 0.6 + mix(0.5, dots.b, fade) * 0.5 + lump.g * 0.1);
  // The puffs break the sheet's edges too.
  float body = smoothstep(0.98 - uCdHigh * 0.8, 1.3 - uCdHigh * 0.5, big * 0.6 + streak * 0.5 + (puffs - 0.5) * 0.34);
  return rip ? body * mix(0.55, mix(puffs, streak, 0.15) * 1.45, fade * 0.85 + 0.1) : body * (puffs * 0.6 + 0.3);
}
// The cloud along ray d. rgb is its light, a is what passes.
vec4 cdMarch(vec3 d, int N, bool fine) {
  float mu = dot(d, uCdSun), phase = mix(cdHg(mu, 0.72), cdHg(mu, -0.2), 0.35) + 1.5;
  vec3 col = vec3(0.0);
  float Tr = 1.0;
  // The sky that fills the shade: overhead, toward the light and away from it.
  vec3 zen = cdSky(vec3(0.0, 1.0, 0.0)), fl = normalize(vec3(uCdSun.x, 0.0, uCdSun.z) + 1e-5);
  vec3 glow = cdSky(normalize(vec3(fl.x, 0.1, fl.z))), away = cdSky(normalize(vec3(-fl.x, 0.12, -fl.z)));
  vec3 topSky = zen * 0.6 + glow * 0.2 + away * 0.2 + uCdNight, lowSky = glow * 0.34 + away * 0.34 + zen * 0.12 + uCdNight;
  vec3 behind = cdSky(d);
  float t0 = cdReach(d.y, uCdBase), t1 = min(cdReach(d.y, uCdTop + 0.4), t0 + 60.0);
  if (d.y > 0.001 && t0 < 150.0) {
    // Steps start short and grow, so far cloud reaches the horizon.
    float len = t1 - t0, ds = min(len / float(N), 0.3);
    float grow = clamp(pow(max(len / (ds * float(N)), 1.0), 1.7 / float(N)), 1.0, 1.3);
    float t = t0 + ds * fract(cdGrain(gl_FragCoord.xy) + uCdJit), seen = 0.0, dist = 0.0;
    int near = 0, k = 0;
    for (int i = 0; i < 88; i++) {
      if (k >= N || t > t1 || Tr < 0.02) break;
      // Near cloud the march takes short steps, so edges come out sharp.
      float st = near > 0 ? ds * 0.3 : ds;
      vec3 p = uCdEye + d * t;
      p.y += t * t / (2.0 * CD_R);
      vec4 s = cdShape(p, t * 0.008 + 0.1, exp(-t * 0.06), fine);
      if (s.x > 0.002 && near == 0) { near = 6; t -= ds * 0.7; continue; }
      if (s.x > 0.002) {
        near = 6;
        float h01 = clamp((p.y - uCdBase) / max(uCdTop - uCdBase, 0.1), 0.0, 1.0);
        // Beer's law in three scatter orders; each goes deeper at half the light.
        float od = cdDepth(p), Tl = exp(-od) + exp(-od * 0.3) * 0.5 + exp(-od * 0.1) * 0.16;
        // Powder: thin edges that face away from the light look dark.
        float powder = 1.0 - exp(-s.x * uCdDens * 0.6);
        vec3 S = sbSun(p.y, cdMu(p)) * uCdGain * Tl * phase * mix(1.0, powder, 0.4) * 0.3;
        // Lump crowns catch the sky; creases deep in a dome do not.
        float crease = clamp(0.7 - s.y * 1.4 / max(s.z, 0.05), 0.15, 1.2), open = exp(-max(s.w, 0.0) * 3.0) * crease;
        S += mix(lowSky, topSky, h01) * (open * 0.8 + 0.3);
        float a = 1.0 - exp(-s.x * st * uCdDens), w = Tr * a;
        col += S * w; dist += t * w; seen += w;
        Tr *= 1.0 - a;
      } else if (near > 0) near--;
      t += st;
      if (near == 0) { ds *= grow; k++; }
    }
    // The air in front of the cloud, at its mean distance.
    float far = dist / max(seen, 1e-4);
    vec3 air = cdClear(far, uCdEye.y + d.y * far + far * far / (2.0 * CD_R));
    col = col * air + behind * (1.0 - air) * seen;
  }
  if (uCdHigh > 0.001 && d.y > 0.004) {
    float th = cdReach(d.y, uCdSheet);
    vec3 p = uCdEye + d * th;
    vec2 w = p.xz + uCdFromHigh;
    // Streaks lie along the wind; ripples cross them.
    vec2 q = vec2(w.x * 0.94 + w.y * 0.34, w.y * 0.94 - w.x * 0.34), sl = vec2(uCdSun.x * 0.94 + uCdSun.z * 0.34, uCdSun.z * 0.94 - uCdSun.x * 0.34);
    float fade = exp(-th * 0.011), od = cdSheetAt(q, fade, true) * 2.1;
    // The light comes in edge-on at sunset: the near side of each lump shades the far side.
    float lightIn = exp(-cdSheetAt(q + sl * 1.1, fade, false) * 1.6) * 0.75 + 0.25;
    float ph = cdHg(mu, 0.75) * 0.28 + cdHg(mu, 0.2) * 0.35 + 0.55;
    // A sun under the sheet's own horizon lights it from below, full on the side we see.
    float under = mix(0.6, 0.34, smoothstep(-0.02, 0.07, cdMu(p)));
    vec3 S = sbSun(uCdSheet, cdMu(p)) * uCdGain * ph * lightIn * under + zen * 0.35 + away * 0.2 + uCdNight * 0.6;
    float a = (1.0 - exp(-od / max(d.y, 0.16) * 0.55)) * smoothstep(0.004, 0.05, d.y);
    col += mix(behind, S, cdClear(th, uCdSheet)) * a * Tr;
    Tr *= 1.0 - a;
  }
  return vec4(col, Tr);
}`;

/** The cloud over a host's sky, with deck.overU as its uniforms. */
export const OVER_GLSL = /* glsl */`
uniform sampler2D uCdNow, uCdDome;
vec3 cdOver(vec3 c, vec2 uv) { vec4 k = textureLod(uCdNow, uv, 0.0); return c * k.a + k.rgb; }
vec3 cdMirror(vec3 c, vec3 d) {
  vec2 uv = vec2(atan(d.x, -d.z) / 6.2831853 + 0.5, sqrt(asin(clamp(d.y, 0.0, 1.0)) / 1.5707963));
  vec4 k = textureLod(uCdDome, uv, 0.0);
  return c * k.a + k.rgb;
}`;

/**
 * The cloud shadow for a host's shaders, with deck.shadeU as its uniforms.
 * cdShade(p, sun) gives 1 in full sun and near 0 under a thick cloud; p is in metres.
 * The map holds the shadow where the sun's ray meets the deck's base, so every height reads it.
 */
export const SHADE_GLSL = /* glsl */`
uniform sampler2D uCdShade;
uniform vec4 uCdShadeBox;
uniform float uCdShadeBase;
float cdShade(vec3 p, vec3 sun) {
  vec2 uv = (p.xz + sun.xz * (uCdShadeBase - p.y) / max(sun.y, 0.05) - uCdShadeBox.xy) / uCdShadeBox.z;
  // Past the map's edge, the shadow fades to the cover's mean.
  vec2 e = min(uv, 1.0 - uv);
  return mix(uCdShadeBox.w, texture(uCdShade, uv).r, smoothstep(0.0, 0.05, min(e.x, e.y)));
}`;

const VS = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FS = (body: string, sky: string) => `precision highp float;\nvarying vec2 vUv;\n${sky}\n${DECK_GLSL}\n${body}`;
// The view, at part size. The cloud is far, so last frame's place for a ray needs the camera's turn only.
const VIEW = /* glsl */`
uniform vec3 uCdRx, uCdRy, uCdRz, uCdPx, uCdPy, uCdPz;
uniform sampler2D uCdLast;
uniform float uCdKeep;
uniform int uCdSteps;
void main() {
  vec3 d = normalize(uCdRz + uCdRx * (vUv.x * 2.0 - 1.0) + uCdRy * (vUv.y * 2.0 - 1.0));
  vec4 c = cdMarch(d, uCdSteps, true);
  float f = dot(d, uCdPz);
  vec2 p = vec2(dot(d, uCdPx), dot(d, uCdPy)) / max(f, 1e-4), was = p * 0.5 + 0.5;
  float inside = step(abs(was.x - 0.5), 0.5) * step(abs(was.y - 0.5), 0.5) * step(0.001, f);
  gl_FragColor = mix(c, textureLod(uCdLast, was, 0.0), uCdKeep * inside);
}`;
// The whole sky, small: rows crowd at the horizon.
const DOME = /* glsl */`
uniform sampler2D uCdLast;
uniform float uCdKeep;
void main() {
  float az = (vUv.x - 0.5) * 6.2831853, e = vUv.y * vUv.y * 1.5707963;
  vec3 d = vec3(sin(az) * cos(e), sin(e), -cos(az) * cos(e));
  gl_FragColor = mix(cdMarch(d, 18, false), textureLod(uCdLast, vUv, 0.0), uCdKeep);
}`;
// The shadow map: each texel marches up the sun's ray from the deck's base.
// The tail lets some light through thick cloud, as it scatters.
const SHADE = /* glsl */`
uniform vec4 uCdShadeBox;
void main() {
  vec2 q = (uCdShadeBox.xy + vUv * uCdShadeBox.z) / 1000.0;
  float ds = (uCdTop + 0.4 - uCdBase) / max(uCdSun.y, 0.05) / 10.0, od = 0.0;
  vec3 p = vec3(q.x, uCdBase, q.y) + uCdSun * ds * 0.5;
  for (int i = 0; i < 10; i++) { od += cdShape(p, 0.3, 0.0, false).x * ds; p += uCdSun * ds; }
  float T = max(exp(-od * uCdDens), exp(-od * uCdDens * 0.15) * 0.3);
  gl_FragColor = vec4(T, T, T, 1.0);
}`;

/** Makes a cloud deck. The host sets the look with set(), the light with light(), and calls view() each frame. */
export function makeCloudDeck(three: DeckThree, renderer: WebGLRenderer, { sky, steps = 34, scale = 0.5, dome = [512, 144] }: DeckOptions) {
  const look: DeckValues = { ...CLOUDDECK_FX.defaults };
  const V = () => ({ value: new three.Vector3() }), n = (value: number) => ({ value });
  const u = {
    uVol: { value: null as Texture | null },
    uCdSun: V(), uCdNight: V(), uCdEye: V(), uCdFrom: { value: new three.Vector2() }, uCdFromHigh: { value: new three.Vector2() },
    uCdGain: n(1), uCdCut: n(0.8), uCdHigh: n(0), uCdTime: n(0), uCdBase: n(look.base), uCdTop: n(look.top), uCdSheet: n(look.sheet), uCdDens: n(look.dens),
    uCdHaze: n(0), uCdHazeKm: n(0.6), uCdSmoke: n(0), uCdJit: n(0),
  };
  const target = (w: number, h: number, wrap = false) => new three.WebGLRenderTarget(w, h, {
    type: three.HalfFloatType, format: three.RGBAFormat, depthBuffer: false, minFilter: three.LinearFilter, magFilter: three.LinearFilter, ...(wrap ? { wrapS: three.RepeatWrapping } : {}),
  });
  const geo = new three.PlaneGeometry(2, 2), flat = new three.Camera();
  const quad = (body: string, own: Uniforms) => {
    const m = new three.Mesh(geo, new three.ShaderMaterial({ vertexShader: VS, fragmentShader: FS(body, sky.glsl), uniforms: { ...sky.u, ...u, ...own }, depthTest: false, depthWrite: false }));
    m.frustumCulled = false;
    return m;
  };
  const viewU = { uCdRx: V(), uCdRy: V(), uCdRz: V(), uCdPx: V(), uCdPy: V(), uCdPz: V(), uCdLast: { value: null as Texture | null }, uCdKeep: n(0), uCdSteps: n(steps) };
  const domeU = { uCdLast: { value: null as Texture | null }, uCdKeep: n(0) };
  /** The uniforms of OVER_GLSL. */
  const overU = { uCdNow: { value: null as Texture | null }, uCdDome: { value: null as Texture | null } };
  const shadeT = target(256, 256);
  /** The uniforms of SHADE_GLSL. */
  const shadeU = {
    uCdShade: { value: shadeT.texture as Texture },
    /** The map's corner x and z, its size, all in metres, and the shadow past its edge. */
    uCdShadeBox: { value: new three.Vector4(0, 0, 1, 1) },
    uCdShadeBase: { value: look.base * 1000 },
  };
  const viewQ = quad(VIEW, viewU), domeQ = quad(DOME, domeU), shadeQ = quad(SHADE, { uCdShadeBox: shadeU.uCdShadeBox });
  let a: WebGLRenderTarget = target(1, 1), b: WebGLRenderTarget = target(1, 1), da = target(dome[0], dome[1], true), db = target(dome[0], dome[1], true);
  overU.uCdNow.value = b.texture; overU.uCdDome.value = db.texture;

  let frame = 0, tick = 0, domeFrame = 0, shadeDue = true, first = true, part = scale, most = 0.94;
  const size = new three.Vector2(), X = new three.Vector3(), Y = new three.Vector3(), Z = new three.Vector3();
  const NEED = 28, DOMES = 10;
  let gone = deckTravel(0);
  const stand = () => { const [x, z, hx, hz] = deckStand(look.pattern, gone); u.uCdFrom.value.set(x, z); u.uCdFromHigh.value.set(hx, hz); };
  const anew = () => { frame = 0; domeFrame = 0; shadeDue = true; };
  const paint = (q: Three.Mesh, t: WebGLRenderTarget) => { renderer.setRenderTarget(t); renderer.render(q, flat); };
  return {
    u, overU, shadeU,
    /** Sets any of CLOUDDECK_FX's keys; the rest keep their values. */
    set(next: Partial<DeckValues>) {
      let moved = first;
      first = false;
      for (const key of Object.keys(look) as (keyof DeckValues)[]) if (next[key] !== undefined && next[key] !== look[key]) { look[key] = next[key]!; moved = true; }
      if (!moved) return;
      const k = Math.min(1, Math.max(0, look.cover)), base = look.base;
      u.uCdCut.value = deckCut(k);
      u.uCdBase.value = base; u.uCdSheet.value = look.sheet; u.uCdDens.value = look.dens;
      u.uCdTop.value = deckTop(k, base, look.top);
      shadeU.uCdShadeBox.value.w = 1 - 0.85 * k;
      shadeU.uCdShadeBase.value = base * 1000;
      u.uCdHigh.value = Math.min(1, Math.max(0, look.high));
      stand();
      anew();
    },
    /** The light: its direction, its scale in the frame, a floor for night, and the air's haze per km, its height and the smoke. */
    light({ dir, gain, night = [0, 0, 0], haze = 0, hazeKm = 0.6, smoke = 0 }: { dir: readonly number[]; gain: number; night?: readonly number[]; haze?: number; hazeKm?: number; smoke?: number }) {
      u.uCdSun.value.set(dir[0], dir[1], dir[2]);
      u.uCdGain.value = gain;
      u.uCdNight.value.set(night[0], night[1], night[2]);
      u.uCdHaze.value = haze; u.uCdHazeKm.value = hazeKm; u.uCdSmoke.value = smoke;
      anew();
    },
    /**
     * Sets the clock in seconds; the tops boil with it.
     * travel is how far the wind has carried the cloud, from makeConditions(). Without it the deck drifts by itself.
     */
    move(t: number, travel: DeckTravel = deckTravel(t)) {
      const go = Math.max(Math.abs(t - u.uCdTime.value), deckStep(travel, gone));
      // Fast cloud keeps less of the last frame, so it does not smear.
      most = Math.max(0.7, 0.94 - 0.24 * go);
      if (!go) return;
      u.uCdTime.value = t;
      gone = { low: { ...travel.low }, high: { ...travel.high } };
      stand();
      domeFrame = Math.min(domeFrame, DOMES - 1);
      shadeDue = true;
    },
    /** The shadow's square on the map: its middle and size, in metres. */
    shadeBox(x: number, z: number, side: number) { shadeU.uCdShadeBox.value.set(x - side / 2, z - side / 2, side, shadeU.uCdShadeBox.value.w); shadeDue = true; },
    /** Sets the march's size, as a share of the drawing buffer, and its long steps. */
    quality(share: number, n: number) { part = share; viewU.uCdSteps.value = n; frame = 0; },
    /** Starts the blend again, as after a cut. */
    reset() { frame = 0; },
    /** True when more frames would change nothing. */
    settled: () => frame >= NEED && domeFrame >= DOMES,
    /** True when the small map of the whole sky stands still. */
    domeSettled: () => domeFrame >= DOMES,
    /** Draws the cloud for this camera. Call it before the scene draws. */
    view(camera: Camera) {
      if (!u.uVol.value) u.uVol.value = volTex(three, renderer);
      const keep = renderer.getRenderTarget();
      renderer.getDrawingBufferSize(size);
      const pw = Math.max(1, Math.round(size.x * part)), ph = Math.max(1, Math.round(size.y * part));
      if (a.width !== pw || a.height !== ph) { a.setSize(pw, ph); b.setSize(pw, ph); frame = 0; }
      const e = camera.projectionMatrix.elements, tx = 1 / e[0], ty = 1 / e[5];
      viewU.uCdPx.value.copy(X); viewU.uCdPy.value.copy(Y); viewU.uCdPz.value.copy(Z);
      camera.matrixWorld.extractBasis(X, Y, Z);
      Z.negate();
      viewU.uCdRx.value.copy(X).multiplyScalar(tx); viewU.uCdRy.value.copy(Y).multiplyScalar(ty); viewU.uCdRz.value.copy(Z);
      X.multiplyScalar(1 / tx); Y.multiplyScalar(1 / ty);
      // A turned camera keeps fewer frames; the last ones move with the turn.
      if (frame && (!viewU.uCdPx.value.equals(X) || !viewU.uCdPz.value.equals(Z))) frame = Math.min(frame, 16);
      u.uCdEye.value.set(camera.position.x / 1000, Math.max(camera.position.y, 1) / 1000, camera.position.z / 1000);
      // The grain turns every frame, or a moving camera would keep one pattern.
      u.uCdJit.value = (tick++ % 1000 * 0.618034) % 1;
      if (domeFrame < DOMES) {
        [da, db] = [db, da];
        domeU.uCdLast.value = da.texture;
        domeU.uCdKeep.value = domeFrame ? Math.min(0.85, 1 - 1 / (domeFrame + 1)) : 0;
        paint(domeQ, db);
        overU.uCdDome.value = db.texture;
        domeFrame++;
      }
      if (shadeDue) { paint(shadeQ, shadeT); shadeDue = false; }
      [a, b] = [b, a];
      viewU.uCdLast.value = a.texture;
      // The first frames take an even share; then each new one takes a tenth or less.
      viewU.uCdKeep.value = frame ? Math.min(most, 1 - 1 / (frame + 1)) : 0;
      paint(viewQ, b);
      overU.uCdNow.value = b.texture;
      frame++;
      renderer.setRenderTarget(keep);
    },
    dispose() {
      for (const t of [a, b, da, db, shadeT]) t.dispose();
      for (const q of [viewQ, domeQ, shadeQ]) (q.material as Three.Material).dispose();
      geo.dispose();
    },
  };
}
export type CloudDeck = ReturnType<typeof makeCloudDeck>;
