// The Shader bench's Water card, Lake: one lake on either backend, under one sky.
// WebGPU draws shared/water-tsl.ts and shared/sky-tsl.ts. WebGL2 draws shared/water.js and shared/sky.js.
// A lake seen from 2 m up: swell, chop, wave sets and rain rings on the module's own knobs.
// It draws on change, and only plays the water while the card is open and Play is pressed.
import { TRI_VS, program, tri } from '../shared/gl.js';
import { WATER } from '../shared/water.js';
import { SKY, skyAt } from '../shared/sky.js';
import { canWebGPU, forceGL } from '../shared/backend.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/';
// The page rewrites its query later, so ?gl and ?gpu are read at load.
const SEARCH = location.search;

const FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform vec2 uRes;
uniform float uTime, uSwell, uChop, uSets, uRain, uRingSize, uHour;
uniform vec3 uZen, uMid, uBand, uAnti, uSun;
uniform float uStars;
${SKY}
${WATER}

void main() {
  // A camera 2 m over the water, level, looking out; the horizon sits mid frame.
  float focal = uRes.y / (2.0 * tan(0.42));
  vec2 q = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  vec3 dir = normalize(vec3(q.x * 0.84, q.y - 0.06, -1.0));
  vec3 cam = vec3(0.0, 2.0, 0.0);
  vec3 sky = skSky(dir, uSun, uZen, uMid, uBand, uAnti, uStars, uTime);
  vec3 col = sky;
  if (dir.y < -0.001) {
    float t = -cam.y / dir.y;
    vec3 p = cam + t * dir;
    float foot = wtFoot(t, -dir.y, focal);
    float sig2 = 0.0;
    vec2 slope = wtWaves(p.xz, uTime, foot, uSwell, uChop, uSets, sig2);
    if (uRain > 0.0) slope += wtRings(p.xz, uTime, foot, uRain, uRingSize, sig2);
    vec3 n = wtNormal(slope);
    vec3 r = reflect(dir, n); r.y = abs(r.y);
    vec3 mirror = skSky(r, uSun, uZen, uMid, uBand, uAnti, uStars, uTime);
    // Deep water, lit by the sky it reflects; Fresnel carries the mirror.
    vec3 deep = uZen * 0.16 + uMid * 0.04;
    float F = wtFresnel(dir, n);
    col = mix(deep, mirror, F);
    // The sun's glitter path, and the far water fading into the haze.
    col += (uZen + uBand) * 2.0 * wtGlint(r, uSun, sig2, 0.03) * F;
    float far = smoothstep(40.0, 900.0, t);
    vec3 haze = skSky(vec3(dir.x, 0.02, dir.z), uSun, uZen, uMid, uBand, uAnti, 0.0, uTime);
    col = mix(col, haze, far);
  }
  // A soft sun disc, only where the ray points at the sun.
  float mu = max(dot(dir, uSun), 0.0);
  col += (uZen + uBand) * 3.0 * pow(mu, 900.0) * step(0.001, dir.y);
  o = vec4(col, 1.0);
}
`;

/** The lake on WebGL2: water.js and sky.js. @param {HTMLCanvasElement} canvas */
function webgl2(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) return null;
  const prog = program(gl, TRI_VS, FS);
  gl.useProgram(prog.p);
  const U = n => gl.getUniformLocation(prog.p, n);
  const uni = Object.fromEntries(['uRes', 'uTime', 'uSwell', 'uChop', 'uSets', 'uRain', 'uRingSize', 'uHour', 'uZen', 'uMid', 'uBand', 'uAnti', 'uSun', 'uStars'].map(n => [n, U(n)]));
  const vao = gl.createVertexArray();
  return {
    backend: 'webgl2',
    size(w, h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); },
    draw(vals, t, s) {
      gl.useProgram(prog.p);
      gl.bindVertexArray(vao);
      gl.uniform2f(uni.uRes, canvas.width, canvas.height);
      gl.uniform1f(uni.uTime, t);
      gl.uniform1f(uni.uSwell, vals.swell);
      gl.uniform1f(uni.uChop, vals.chop);
      gl.uniform1f(uni.uSets, vals.sets);
      gl.uniform1f(uni.uRain, vals.rain);
      gl.uniform1f(uni.uRingSize, vals.ringSize);
      gl.uniform1f(uni.uHour, vals.hour);
      for (const k of ['zen', 'mid', 'band', 'anti']) gl.uniform3fv(uni['u' + k[0].toUpperCase() + k.slice(1)], s[k]);
      gl.uniform3fv(uni.uSun, s.sun);
      gl.uniform1f(uni.uStars, s.stars);
      tri(gl, null, vao);
    },
    dispose() { gl.deleteProgram(prog.p); gl.deleteVertexArray(vao); },
  };
}

/** The lake on WebGPU: water-tsl.ts and sky-tsl.ts, the same picture as FS. @param {HTMLCanvasElement} canvas */
async function webgpu(canvas) {
  const [THREE, T, { makeWaterTSL }, { makeSkyTSL }] = await Promise.all([import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js'), import('../shared/water-tsl.js'), import('../shared/sky-tsl.js')]);
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: false });
  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) { renderer.dispose(); return null; }
  // The pass writes screen colour itself, as the WebGL2 side does.
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const { Fn, abs, dot, float, max, mix, normalize, pow, reflect, smoothstep, step, uniform, uv, vec2, vec3, vec4 } = T;
  const W = makeWaterTSL(T), S = makeSkyTSL(T), V3 = () => uniform(new THREE.Vector3());
  const u = { res: uniform(new THREE.Vector2(1, 1)), time: uniform(0), swell: uniform(0), chop: uniform(0), sets: uniform(0), rain: uniform(0), ringSize: uniform(0.6), stars: uniform(0), zen: V3(), mid: V3(), band: V3(), anti: V3(), sun: V3() };
  const sky = (d, stars) => S.sky(d, u.sun, u.zen, u.mid, u.band, u.anti, stars, u.time);
  const mat = new THREE.MeshBasicNodeMaterial();
  mat.fragmentNode = Fn(() => {
    // QuadMesh's uv runs down the screen; the camera counts from the foot.
    const q = vec2(uv().x, uv().y.oneMinus()).sub(0.5).mul(vec2(u.res.x.div(u.res.y), 1));
    const focal = u.res.y.div(2 * Math.tan(0.42));
    const dir = normalize(vec3(q.x.mul(0.84), q.y.sub(0.06), -1)).toVar();
    // A mask stands in for the branch: the water's maths runs on each pixel.
    const wet = step(dir.y, -0.001), down = max(dir.y.negate(), 0.001);
    const t = float(2).div(down), p = vec3(0, 2, 0).add(dir.mul(t)).toVar();
    const ft = W.foot(t, down, focal);
    let { slope, sig2 } = W.waves(p.xz, u.time, ft, u.swell, u.chop, u.sets, 7);
    ({ slope, sig2 } = W.rings(p.xz, u.time, ft, u.rain, u.ringSize, 2, slope, sig2));
    const n = W.normal(slope), r0 = reflect(dir, n), r = vec3(r0.x, abs(r0.y), r0.z).toVar();
    // Deep water, lit by the sky it reflects; Fresnel carries the mirror.
    const F = W.fresnel(dir, n).toVar();
    const lit = mix(u.zen.mul(0.16).add(u.mid.mul(0.04)), sky(r, u.stars), F)
      // The sun's glitter path.
      .add(u.zen.add(u.band).mul(2).mul(W.glint(r, u.sun, sig2, 0.03)).mul(F));
    // The far water fades into the haze.
    const water = mix(lit, sky(vec3(dir.x, 0.02, dir.z), float(0)), smoothstep(40, 900, t));
    // A soft sun disc, only where the ray points at the sun.
    const disc = u.zen.add(u.band).mul(3).mul(pow(max(dot(dir, u.sun), 0), 900)).mul(step(0.001, dir.y));
    return vec4(mix(sky(dir, u.stars), water, wet).add(disc), 1);
  })();
  const quad = new THREE.QuadMesh(mat);
  return {
    backend: 'webgpu', renderer,
    size(w, h) { renderer.setPixelRatio(1); renderer.setSize(w, h, false); u.res.value.set(w, h); },
    draw(vals, t, s) {
      u.time.value = t;
      for (const k of ['swell', 'chop', 'sets', 'rain', 'ringSize']) u[k].value = vals[k];
      for (const k of ['zen', 'mid', 'band', 'anti', 'sun']) u[k].value.set(...s[k]);
      u.stars.value = s.stars;
      quad.render(renderer);
    },
    dispose() { mat.dispose(); renderer.dispose(); },
  };
}

/**
 * Builds the lake on the frame's canvas: WebGPU first, WebGL2 where the card or the page asks, or WebGPU is absent.
 * @param {HTMLCanvasElement} canvas
 * @param {import('./frame.js').CardCtx} ctx
 */
export async function make(canvas, ctx) {
  const gpu = ctx.backend !== 'webgl2' && !forceGL(SEARCH, navigator.userAgent) && await canWebGPU();
  const G = (gpu && await webgpu(canvas)) || webgl2(canvas);
  if (!G) return null;

  let shown = false, playing = false, raf = 0, t = 0, last = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let vals = { swell: 0.012, chop: 0.16, sets: 0.35, rain: 0, ringSize: 0.6, hour: 8.5 };

  function frame(now) {
    raf = 0;
    if (!shown || !playing || document.hidden) return;
    if (last) t += Math.min((now - last) / 1000, 0.1);
    last = now;
    draw();
    raf = requestAnimationFrame(frame);
  }
  function tick() {
    if (!raf && shown && playing && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); }
  }
  const draw = () => G.draw(vals, t, skyAt(vals.hour));
  return {
    backend: G.backend,
    /** Sizes the canvas to w x h CSS pixels and draws one frame. */
    size(w, h) {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      G.size(Math.round(w * dpr), Math.round(h * dpr));
      if (shown) draw();
    },
    /** Sets the knob values. */
    set(v) {
      vals = { ...vals, ...v };
      if (shown) draw();
    },
    /** Shows or hides the card; the loop only runs while it is open. */
    show(on) {
      shown = on;
      if (on) draw();
      if (on) tick(); else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    },
    /** Starts or stops the water. Reduced motion starts paused. */
    play(on) {
      playing = on;
      if (on) tick(); else if (raf) { cancelAnimationFrame(raf); raf = 0; last = 0; }
    },
    get playing() { return playing; },
    reduced,
    dispose() { if (raf) cancelAnimationFrame(raf); G.dispose(); },
  };
}
