// FX lab's Water card: shared/water.js on its own WebGL2 canvas, under a sky from shared/sky.js.
// A lake seen from 2 m up: swell, chop, wave sets and rain rings on the module's own knobs.
// It draws on change, and only plays the water while the card is open and Play is pressed.
import { TRI_VS, program, tri } from '../shared/gl.js';
import { WATER } from '../shared/water.js';
import { SKY, skyAt } from '../shared/sky.js';

const FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform vec2 uRes;
uniform float uTime, uSwell, uChop, uSets, uRain, uHour;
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
    if (uRain > 0.0) slope += wtRings(p.xz, uTime, foot, uRain, 0.6, sig2);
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

/**
 * Builds the Water card on a new canvas, placed after the bench canvas.
 * @param {HTMLElement} after
 */
export function waterBench(after) {
  const canvas = document.createElement('canvas');
  canvas.style.display = 'none';
  after.after(canvas);
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) return null;
  const prog = program(gl, TRI_VS, FS);
  gl.useProgram(prog.p);
  const U = n => gl.getUniformLocation(prog.p, n);
  const uni = Object.fromEntries(['uRes', 'uTime', 'uSwell', 'uChop', 'uSets', 'uRain', 'uHour', 'uZen', 'uMid', 'uBand', 'uAnti', 'uSun', 'uStars'].map(n => [n, U(n)]));
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  let shown = false, playing = false, raf = 0, t = 0, last = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let vals = { swell: 0.012, chop: 0.16, sets: 0.35, rings: 0, hour: 8.5 };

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
  function draw() {
    const s = skyAt(vals.hour);
    gl.useProgram(prog.p);
    gl.bindVertexArray(vao);
    gl.uniform2f(uni.uRes, canvas.width, canvas.height);
    gl.uniform1f(uni.uTime, t);
    gl.uniform1f(uni.uSwell, vals.swell);
    gl.uniform1f(uni.uChop, vals.chop);
    gl.uniform1f(uni.uSets, vals.sets);
    gl.uniform1f(uni.uRain, vals.rings);
    gl.uniform1f(uni.uHour, vals.hour);
    for (const k of ['zen', 'mid', 'band', 'anti']) gl.uniform3fv(uni['u' + k[0].toUpperCase() + k.slice(1)], s[k]);
    gl.uniform3fv(uni.uSun, s.sun);
    gl.uniform1f(uni.uStars, s.stars);
    tri(gl, null, vao);
  }
  return {
    canvas,
    /** Sizes the canvas to w x h CSS pixels and draws one frame. */
    size(w, h) {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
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
      canvas.style.display = on ? '' : 'none';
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
  };
}
