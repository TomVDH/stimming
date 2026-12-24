// FX lab's Explosion card: shared/explosion.js on its own WebGL2 canvas, three 0.170.
// The card adds the ground or the sea, a sky and a camera. The module owns the smoke, its light and the shock wave.
import * as THREE from 'three';
import { createExplosion, EX_NO_HOST, EXPLOSION_GLSL, SHOCK_GLSL } from '../shared/explosion.js';
import { EXPLOSION_KINDS } from '../shared/explosion-fx.js';
import { OUTPUT } from '../shared/output.js';
import { atmosphereFor } from '../shared/atmosphere.js';
import { hazeSun, makeSkyBakeGL, smokeSun, SKYBAKE_GLSL } from '../shared/atmosphere-gl.js';
import { detail } from '../shared/detail.js';
import { quality } from '../shared/stim.js';

// The box is 4.5 km wide and 6.2 km tall. The knobs' unit is 70 m, whatever the grid.
const UNIT = 70, WIDE = 64 * UNIT, TALL = 88 * UNIT;
/** Cells across and up, tiles per atlas row, and the march's steps. */
const GRIDS = [{ across: 64, up: 88, tiles: 11, steps: 72 }, { across: 80, up: 110, tiles: 11, steps: 96 }];
/** The smoke's share of the picture's size, from sharp to fast. A slow machine steps down. */
const SHARP = [0.72, 0.6, 0.5, 0.42];
const STEP = 1 / 30;
/** The shot's age at which the next one starts, by kind. */
const AGAIN = { eruption: 150, desert: 75, ocean: 85, underwater: 70 };
/** The sun's height in degrees by day and at dusk; the night has a plain sky of its own. */
const SUNS = [27, 3.6], NIGHT = { sky: [0.05, 0.062, 0.1], top: [0.004, 0.007, 0.02], foot: [0.016, 0.022, 0.045] };
/** The lens stands far off, as cameras did: the view is flat and the cloud is tall. */
const FAR = 15500, HALF = Math.atan(2994 / FAR);

const VIEW = /* glsl */`
uniform vec2 uRes;
uniform vec3 uCam;
uniform mat3 uBasis;
uniform float uTan;
vec3 rayAt(vec2 px) { return normalize(uBasis * vec3((px * 2.0 - uRes) / uRes.y * uTan, -1.0)); }`;

// uFlip draws the view from under the sea, for its reflection.
const march = head => /* glsl */`${head}${EX_NO_HOST}${EXPLOSION_GLSL}${VIEW}
uniform float uFlip;
out vec4 o;
void main() {
  vec3 dir = rayAt(gl_FragCoord.xy), eye = uCam;
  float tHit, tEnd = 1e6;
  if (uFlip > 0.5) {
    if (dir.y > -1e-4) { o = vec4(0.0); return; }
    eye += dir * (-uCam.y / dir.y);
    dir.y = -dir.y;
  } else if (dir.y < -1e-4) tEnd = -uCam.y / dir.y;
  o = exMarch(eye, dir, tEnd, tHit);
}`;

const show = head => /* glsl */`${head}
#define texture2D texture
${SKYBAKE_GLSL}${SHOCK_GLSL}${VIEW}${OUTPUT}
uniform sampler2D uExDye, uSmoke, uMirror;
uniform vec3 uTop, uFoot, uSun, uSunD, uSky, uFireAt, uFire, uFlash;
uniform float uDim, uSea, uTime, uPhys;
out vec4 o;
// How far light goes through this air before a third is left, in metres: blue goes first.
const vec3 CLEAR = vec3(118000.0, 86000.0, 55000.0);
vec3 airAt(vec3 dir) {
  if (uPhys > 0.0) return sbAt(dir) * uPhys;
  // Night: a plain sky with stars.
  vec3 c = mix(uFoot, uTop, pow(clamp(dir.y * 1.9, 0.0, 1.0), 0.55)), q = dir * 420.0, id = floor(q);
  float h = h31(id), d = length(fract(q) - 0.5);
  return c + vec3(0.8, 0.88, 1.0) * step(0.9965, h) * smoothstep(0.32, 0.05, d) * fract(h * 7919.0) * 0.35 * smoothstep(0.02, 0.2, dir.y);
}
vec3 skyAt(vec3 dir) {
  dir.y = max(dir.y, 0.0005);
  vec3 sky = airAt(normalize(dir));
  // High ice cloud, drawn out by the wind.
  if (dir.y > 0.02) {
    vec2 w = dir.xz / (dir.y + 0.06);
    float c = vn3(vec3(w.x * 1.1 + w.y * 0.5, w.y * 0.35, 2.0)) * 0.55 + vn3(vec3(w.x * 4.3 + w.y, w.y * 1.1, 5.0)) * 0.3 + vn3(vec3(w.x * 13.0, w.y * 3.0, 8.0)) * 0.15;
    sky += (uSky * 0.75 + uSun * 0.16) * smoothstep(0.5, 0.86, c) * smoothstep(0.02, 0.14, dir.y) * 0.55;
  }
  float near = max(dot(dir, normalize(uFireAt - uCam)), 0.0);
  sky += uFire * 0.012 * pow(near, 400.0);
  // The flash lights the air, most of all round the fire and low down.
  return sky + uFlash * (0.05 + 0.16 * exp(-max(dir.y, 0.0) * 5.0) + 0.5 * pow(near, 45.0) + 1.2 * pow(near, 700.0));
}
// Fractal noise on the ground.
float fbm(vec2 p) { return vn3(vec3(p, 0.0)) * 0.5 + vn3(vec3(p * 2.07, 3.0)) * 0.26 + vn3(vec3(p * 4.3, 7.0)) * 0.14 + vn3(vec3(p * 8.9, 11.0)) * 0.1; }
// Bare hills beyond the plain, three ranges deep; each is paler with distance.
vec3 hills(vec3 dir, vec3 sky, vec3 air) {
  if (uSea > 0.5 || dir.y > 0.06 || dir.y < -0.03) return sky;
  float az = atan(dir.x, -dir.z);
  for (int i = 2; i >= 0; i--) {
    float km = 26.0 + float(i) * 17.0, f = float(i), x = az * (26.0 + f * 7.0) + f * 31.7;
    float ridge = 1.0 - abs(vn3(vec3(x * 0.55, f, 0.0)) * 2.0 - 1.0), h = 0.004 + 0.0125 * pow(ridge, 1.5) * (0.45 + vn3(vec3(x * 0.21, f, 4.0))) + 0.0022 * vn3(vec3(x * 2.7, f, 8.0)) + 0.0009 * vn3(vec3(x * 9.0, f, 9.0));
    float top = h * (1.0 + f * 0.22), px = uTan * 2.0 / uRes.y, in1 = smoothstep(top + px, top - px, dir.y);
    if (in1 <= 0.0) continue;
    // Gullies run down the slopes and catch the low sun on one side.
    float g = vn3(vec3(x * 5.0 + dir.y * 260.0, dir.y * 420.0, f)) - vn3(vec3(x * 5.0 + 0.35 + dir.y * 260.0, dir.y * 420.0, f));
    vec3 rock = vec3(0.23, 0.17, 0.13) * (uSky * 1.1 + uSun * clamp(0.32 + g * 1.5, 0.02, 1.0) * 1.6 + uFlash * 0.5);
    sky = mix(sky, mix(air, rock, exp(-km * 1000.0 / CLEAR)), in1);
  }
  return sky;
}
// The sea's slope: long swell and small waves, each smoothed where a pixel covers it.
vec2 slope(vec2 p, float t) {
  vec2 s = vec2(0.0);
  float px = t * uTan * 2.0 / uRes.y, k = 6.2832 / 310.0;
  // Patches of wind break the pattern.
  p += (vec2(vn3(vec3(p * 0.0021, 1.0)), vn3(vec3(p * 0.0021, 9.0))) - 0.5) * 160.0;
  for (int i = 0; i < 9; i++) {
    // The waves run with the wind, spread to both sides.
    float a = 0.6 + sin(float(i) * 2.4) * 1.15;
    vec2 d = vec2(cos(a), sin(a));
    float w = sqrt(9.81 * k), keep = exp(-px * px * k * k * 1.4);
    s += d * cos(dot(d, p) * k + uTime * w + float(i) * 1.7 + 1.3 * sin(dot(p, d.yx) * k * 0.31)) * 0.05 * keep;
    k *= 1.71;
  }
  return s;
}
void main() {
  vec3 eyeDir = rayAt(gl_FragCoord.xy), bend;
  // The shell bends the view behind it and catches a little light.
  float shell = exShell(uCam, eyeDir, bend);
  vec3 dir = normalize(eyeDir - bend * 0.012);
  vec3 level = normalize(vec3(dir.x, 0.004, dir.z)), air = airAt(level) + uFlash * 0.21;
  vec3 bg = hills(dir, skyAt(dir), air), clay = vec3(0.4, 0.31, 0.215), dust = clay * (uSky * 1.2 + uSun * (0.3 + max(uSunD.y, 0.0)));
  if (uSea > 0.5) dust = vec3(0.8) * (uSky * 1.2 + uSun * (0.35 + max(uSunD.y, 0.0)));
  float tEnd = 1e6;
  vec2 uv = gl_FragCoord.xy / uRes;
  if (dir.y < -1e-4) {
    float t = -uCam.y / dir.y;
    tEnd = t;
    vec3 p = uCam + dir * t;
    // The cloud's shadow on the ground.
    float sh = 0.0;
    if (uSun.r > 0.0) for (int i = 1; i < 14; i++) { vec3 c = (p + uSunD * float(i) * 420.0 - BMIN) / CELL; if (all(greaterThan(c, vec3(0.0))) && all(lessThan(c, NF))) { vec4 s = S(uExDye, c); sh += s.r + s.b; } }
    float lit = exp(-sh * 1.2);
    vec3 L = uFireAt - p;
    float d2 = dot(L, L);
    vec3 glow = (uFire * 2.0e6 / (d2 + 1.0e6) + uFlash * 2.4e7 / (d2 + 4.0e6)) * (L.y * inversesqrt(d2) * 0.7 + 0.3);
    // The air between: blue goes first.
    vec3 through = exp(-t / CLEAR);
    if (uSea > 0.5) {
      vec2 g = slope(p.xz, t);
      vec3 n = normalize(vec3(-g.x, 1.0, -g.y)), r = reflect(dir, n);
      r.y = abs(r.y);
      float fres = 0.02 + 0.98 * pow(1.0 - clamp(dot(-dir, n), 0.0, 1.0), 5.0);
      // The waves smear the cloud's reflection up and down.
      vec4 m = vec4(0.0);
      for (int i = 0; i < 5; i++) m += textureLod(uMirror, uv + vec2(g.x * 0.12, g.y * 0.25 - (float(i) - 1.0) * 0.012), 0.0) * 0.2;
      vec3 sky = skyAt(r) * (1.0 - m.a) + m.rgb;
      // The sun's and the fire's glitter, wide where waves are smaller than a pixel.
      vec3 h = normalize(uSunD - dir), hf = normalize(normalize(L) - dir);
      sky += uSun * lit * 5.0 * pow(max(dot(n, h), 0.0), 260.0) + (uFire * 0.25 + uFlash * 0.8) * pow(max(dot(n, hf), 0.0), 90.0) * 4.0e6 / (d2 + 3.0e6);
      vec3 deep = vec3(0.012, 0.045, 0.06) * (uSky * 1.6 + uSun * max(uSunD.y, 0.0) * 1.4 * lit + glow * 0.5);
      bg = mix(deep, sky, fres);
      bg = mix(air, bg, through);
    } else {
      // A dry lake bed: washes of pale clay, gravel and low scrub. Detail melts where a pixel covers it.
      float px = t * uTan * 2.0 / uRes.y / max(-dir.y, 0.02);
      float wash = fbm(p.xz * 0.00042 + 5.0), mid = fbm(p.xz * 0.0031), fineK = exp(-px * 0.02);
      vec3 col = mix(clay, vec3(0.56, 0.47, 0.35), smoothstep(0.42, 0.62, wash)) * (0.72 + 0.55 * mid);
      float e = max(8.0, px * 0.6), hx = fbm((p.xz + vec2(e, 0.0)) * 0.012) - fbm(p.xz * 0.012), hz = fbm((p.xz + vec2(0.0, e)) * 0.012) - fbm(p.xz * 0.012);
      vec3 n = normalize(vec3(-hx * 9.0 / e, 1.0, -hz * 9.0 / e));
      float bush = smoothstep(0.6, 0.72, vn3(vec3(p.xz * 0.06, 1.0))) * smoothstep(0.35, 0.6, mid) * (1.0 - smoothstep(0.45, 0.6, wash));
      col = mix(col, vec3(0.085, 0.08, 0.05), bush * mix(0.35, 0.8, fineK));
      bg = col * (uSky * 1.15 + uSun * max(dot(n, uSunD), 0.0) * 2.0 * lit + glow);
      bg = mix(air, bg, through);
    }
  }
  bg *= 1.0 + 0.09 * shell;
  bg += (air * 0.045 + uFlash * 0.08) * shell;
  vec4 front, back;
  exDust(uCam, eyeDir, tEnd, dust * 1.1 + clay * (uFire * 0.4 + uFlash * 1.5), front, back);
  bg = back.rgb + bg * (1.0 - back.a);
  // A small tent filter softens the march's grain.
  vec2 e = 1.0 / vec2(textureSize(uSmoke, 0));
  vec4 s = texture(uSmoke, uv) * 0.4 + 0.15 * (texture(uSmoke, uv + vec2(e.x, 0.0)) + texture(uSmoke, uv - vec2(e.x, 0.0)) + texture(uSmoke, uv + vec2(0.0, e.y)) + texture(uSmoke, uv - vec2(0.0, e.y)));
  // The cloud stands in the same air.
  vec3 there = exp(-length(uCam - vec3(0.0, 2000.0, 0.0)) / (CLEAR * 1.3));
  vec3 c = s.rgb * there + air * s.a * (1.0 - there) + bg * (1.0 - s.a);
  c = front.rgb + c * (1.0 - front.a);
  // The eye closes down for the flash.
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c *= pow(max(lum, 1e-4) / 0.35, 0.16);
  o = vec4(ouFilmAces(c, 0.72 * uDim, gl_FragCoord.xy), 1.0);
}`;

/**
 * Builds the Explosion card on the frame's canvas.
 * Resolves to null when the browser has no WebGL2.
 * @param {HTMLCanvasElement} canvas
 * @param {{ view(v: Record<string, number>): void }} ctx
 */
export async function make(canvas, ctx) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false }); } catch { return null; }
  const fine = quality() === 'high' ? 1 : 0, G = GRIDS[fine];
  const ex = createExplosion(THREE, renderer, { cells: [G.across, G.up, G.across], tiles: G.tiles, cell: WIDE / G.across, unit: UNIT, steps: G.steps, noise: 96, boxMin: [-WIDE / 2, 0, -WIDE / 2] });
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(0, TALL * 0.365, 0), basis = new THREE.Matrix4();
  const view = { uRes: { value: new THREE.Vector2(1, 1) }, uCam: { value: eye }, uBasis: { value: new THREE.Matrix3() }, uTan: { value: Math.tan(HALF) } };
  const V3 = () => ({ value: new THREE.Vector3() });
  const rt = () => new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
  const smoke = rt(), mirror = rt();
  const raw = (fragmentShader, uniforms) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: ex.fluid.vertex, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const size = new THREE.Vector2(1, 1), mirrorSize = new THREE.Vector2(1, 1), at = { value: size }, flip = { value: 0 }, steps = ex.uniforms.uExSteps;
  const mMarch = raw(march(ex.head), { ...ex.uniforms, ...view, uRes: at, uFlip: flip });
  const S = {
    ...view, uExDye: ex.uniforms.uExDye, ...ex.shock, uSmoke: { value: smoke.texture }, uMirror: { value: mirror.texture }, uFlash: V3(), uDim: { value: 1 }, uSea: { value: 0 }, uTime: { value: 0 }, uPhys: { value: 0 },
    uTop: V3(), uFoot: V3(), uSun: V3(), uSunD: V3(), uSky: V3(), uFireAt: V3(), uFire: V3(),
  };
  const sky = makeSkyBakeGL(THREE, renderer);
  Object.assign(S, sky.u);
  const mShow = raw(show(ex.head), S);

  let v = { kind: 'eruption', power: 0.7, yaw: 25, pitch: 3, zoom: 1, light: 1, rate: 1, wind: 0.1 }, calm = 1;
  let lit = -1;
  /** Bakes the sky for the picked time of day, and takes the sun's and the sky's light from the same air. */
  const light = () => {
    lit = v.light;
    const el = (SUNS[Math.round(v.light)] ?? -90) * Math.PI / 180, day = el > 0;
    // By day the sun stands over the left shoulder; at dusk it is ahead on the left, so the cloud has a lit rim.
    const [x, z] = el < 0.2 ? [-0.93, -0.37] : [-0.84, 0.54];
    S.uSunD.value.set(Math.cos(el) * x, Math.sin(el), Math.cos(el) * z);
    if (day) {
      const dir = S.uSunD.value.toArray(), air = { haze: 1 / 90, hazeKm: 1.1, smoke: el < 0.2 ? 0.14 : 0.03 }, a = atmosphereFor(dir, [0, -1, 0], { multi: true, eyeKm: 0.3 });
      sky.render({ dir, eyeKm: 0.3, ...air });
      const dim = hazeSun(dir[1], air.haze, air.hazeKm), red = smokeSun(dir[1], air.smoke);
      S.uPhys.value = a.exposure;
      S.uSun.value.set(...a.sunLight.map((x, i) => x * a.exposure * 0.19 * dim * red[i]));
      S.uSky.value.set(...a.ambient.map(x => x * a.exposure * 1.05));
    } else {
      S.uPhys.value = 0;
      S.uSun.value.set(0, 0, 0); S.uSky.value.set(...NIGHT.sky); S.uTop.value.set(...NIGHT.top); S.uFoot.value.set(...NIGHT.foot);
    }
    ex.uniforms.uExSky.value.copy(S.uSky.value).multiplyScalar(day ? 0.72 : 1); ex.uniforms.uExSun.value.copy(S.uSun.value).multiplyScalar(1.12); ex.uniforms.uExSunD.value.copy(S.uSunD.value);
  };
  const look = () => {
    const y = v.yaw * Math.PI / 180, p = v.pitch * Math.PI / 180, d = FAR / v.zoom;
    eye.set(Math.sin(y) * Math.cos(p) * d, Math.max(60, 180 + Math.sin(p) * d), Math.cos(y) * Math.cos(p) * d);
    view.uBasis.value.setFromMatrix4(basis.lookAt(eye, aim, new THREE.Vector3(0, 1, 0)));
    S.uSea.value = EXPLOSION_KINDS[v.kind].ground === 'sea' ? 1 : 0;
    if (v.light !== lit) light();
    // Pale clay throws more light back up than the sea does.
    ex.uniforms.uExBounce.value.copy(S.uSun.value).multiplyScalar(Math.max(S.uSunD.value.y, 0) * (S.uSea.value ? 0.1 : 0.5)).addScaledVector(S.uSky.value, S.uSea.value ? 0.12 : 0.3);
    ex.wind.set(-30 * v.wind, -6 * v.wind);
  };
  const draw = () => {
    const { at: fire, heat, flash } = ex.light;
    S.uFireAt.value.set(fire[0], Math.max(fire[1], 60), fire[2]);
    S.uFire.value.set(1, 0.42, 0.14).multiplyScalar(heat * 1.5);
    S.uFlash.value.set(1, 0.84, 0.62).multiplyScalar(flash * 5 * calm);
    S.uDim.value = 1 / (1 + 1.6 * flash * calm);
    at.value = size; flip.value = 0; steps.value = G.steps;
    ex.fluid.pass(mMarch, smoke);
    if (S.uSea.value) {
      at.value = mirrorSize; flip.value = 1; steps.value = 40;
      ex.fluid.pass(mMarch, mirror);
    }
    ex.fluid.pass(mShow, null);
  };
  const fire = () => { ex.clear(); look(); ex.fire(v.kind, { power: v.power }); };
  const step = dt => { if (ex.age < 0 || ex.age > AGAIN[v.kind]) fire(); S.uTime.value += dt; ex.tick(dt); };
  // ?dev hands the gas to a test script.
  if (new URLSearchParams(location.search).has('dev')) globalThis.__explosion = { ex, step, draw, marches: [mMarch, mShow] };

  const sizes = () => {
    size.copy(view.uRes.value).multiplyScalar(SHARP[D.rung] * (fine ? 1.2 : 1)).ceil();
    smoke.setSize(size.x, size.y);
  };
  const D = detail({ steps: 3, settle: 2, onChange: () => sizes() });
  let raf = 0, playing = false, shown = false, last = 0;
  const run = now => {
    raf = 0;
    if (!playing || !shown || document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (dt > 0) step(dt * v.rate);
    draw();
    D.frame(dt);
    raf = requestAnimationFrame(run);
  };
  const kick = () => { if (!raf && playing && shown && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(run); } };
  document.addEventListener('visibilitychange', kick);
  let held = false;
  canvas.addEventListener('pointerdown', e => { held = true; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!held) return;
    const yaw = ((v.yaw - e.movementX * 0.4 + 540) % 360) - 180, pitch = Math.max(0, Math.min(60, v.pitch + e.movementY * 0.25));
    Object.assign(v, { yaw, pitch });
    ctx.view({ yaw, pitch });
    look();
    if (shown && !playing) draw();
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { held = false; });
  // Reduced motion dims the flash.
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = () => { calm = still.matches ? 0.2 : 1; };
  still.addEventListener('change', ease); ease();
  return {
    /** Sizes the canvas to w x h CSS pixels and draws one frame. The smoke draws smaller (SHARP). */
    size(w, h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.5e6 / (w * h))));
      renderer.setSize(w, h, false);
      renderer.getDrawingBufferSize(view.uRes.value);
      mirrorSize.copy(view.uRes.value).multiplyScalar(0.25).ceil();
      sizes();
      mirror.setSize(mirrorSize.x, mirrorSize.y);
      if (shown) draw();
    },
    set(next) {
      const was = v;
      v = { ...v, ...next };
      ex.set(v);
      look();
      if (v.kind !== was.kind || v.power !== was.power) fire();
      if (shown && !playing) draw();
    },
    show(on) { const was = shown; shown = on; if (on && !was) draw(); kick(); },
    play(on) { playing = on; kick(); },
    /** Runs n steps with no frames between, then draws one: a still for reduced motion. */
    warm(n) { for (let i = 0; i < Math.max(n, 900); i++) { if (ex.age < 0) fire(); ex.step(STEP); } draw(); },
    /** Sets the shot off again. */
    clear() { fire(); draw(); },
    dispose() {
      document.removeEventListener('visibilitychange', kick);
      still.removeEventListener('change', ease);
      ex.dispose(); smoke.dispose(); mirror.dispose(); mMarch.dispose(); mShow.dispose(); renderer.dispose();
    },
  };
}
