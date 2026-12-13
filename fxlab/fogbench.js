// FX lab's Fog volume card: shared/fogvolume.js on its own WebGL2 canvas.
// A sea at night seen from a boat, with two rows of towers walking into the fog.
// The sky, sea and look are Wind farm's; the towers are plain posts.
// It draws on change, and only drifts the fog while the card is open and Play is pressed.
import { TRI_VS, program, tri } from '../shared/gl.js';
import { FOG_VOLUME } from '../shared/fogvolume.js';
import { OUTPUT } from '../shared/output.js';

// Wind farm's night look, in linear light.
const LOOK = { zen: [0.012, 0.02, 0.036], fog: [0.024, 0.036, 0.055], sun: [0.05, 0.075, 0.11], deep: [0.001, 0.003, 0.006], paint: [0.3, 0.34, 0.4] };
const v3 = a => `vec3(${a.join(', ')})`;
// The fog drifts toward the camera's left, a little toward it.
const WIND = [-0.98, 0.2];

const FS = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes, uDrift;
uniform float uFogK, uTop, uSteps, uSunK, uFlash, uExpo, uHeight;
const vec3 ZEN = ${v3(LOOK.zen)}, FOG = ${v3(LOOK.fog)}, SUN = ${v3(LOOK.sun)}, DEEP = ${v3(LOOK.deep)}, PAINT = ${v3(LOOK.paint)};
// Wind farm's sun sits low, dead ahead; its flash a little higher.
const vec3 SD = normalize(vec3(0.05, 0.01, -1.0)), FD = normalize(vec3(0.0, 0.1, -1.0));
${FOG_VOLUME}
float fvSigma(vec3 p) { return fvSea(p, uDrift) * uFogK; }
${OUTPUT}
// Sky: the horizon takes the fog's light, the zenith goes near black.
vec3 sky(vec3 d, vec3 L) { return mix(L, ZEN, smoothstep(0.0, 0.9, max(d.y, 0.0))); }
// Wind farm's swell: five long waves; each fades once a pixel spans its length.
vec3 seaNormal(vec2 p, float fp) {
  vec2 g = vec2(0.0);
  const vec3 W[5] = vec3[5](vec3(0.9, 0.42, 0.05), vec3(-0.5, 0.86, 0.08), vec3(0.2, 0.98, 0.13), vec3(0.95, -0.3, 0.21), vec3(-0.75, 0.66, 0.34));
  for (int i = 0; i < 5; i++) {
    vec2 dd = normalize(W[i].xy); float k = W[i].z;
    g += dd * cos(dot(p, dd) * k + float(i) * 1.7) * 0.03 * clamp(1.0 - fp * k / 2.1, 0.0, 1.0);
  }
  return normalize(vec3(-g.x, 1.0, -g.y));
}
// Two rows of posts, 110 m tall, every 650 m out to 5 km.
// Returns the nearest hit distance, or -1; n is the post's normal there.
float posts(vec3 ro, vec3 d, out vec3 n) {
  float best = -1.0;
  vec2 dd = d.xz;
  float a = dot(dd, dd);
  if (a < 1e-6) return best;
  for (int i = 0; i < 16; i++) {
    float k = float(i / 2), side = i % 2 == 0 ? 1.0 : -1.0;
    vec2 c = vec2(side * (180.0 + k * 70.0), -500.0 - k * 650.0);
    vec2 oc = ro.xz - c;
    float b = dot(oc, dd), h = b * b - a * (dot(oc, oc) - 12.25);
    if (h < 0.0) continue;
    float t = (-b - sqrt(h)) / a;
    if (t <= 0.0 || (best > 0.0 && t >= best)) continue;
    float y = ro.y + d.y * t;
    if (y < 0.0 || y > 110.0) continue;
    best = t;
    n = vec3((ro.xz + dd * t - c) / 3.5, 0.0).xzy;
  }
  return best;
}
void main() {
  // A 40 degree lens, level; the horizon sits just under mid frame.
  float focal = uRes.y / (2.0 * tan(0.35));
  vec2 q = (gl_FragCoord.xy - 0.5 * uRes) / focal;
  vec3 d = normalize(vec3(q.x, q.y + 0.02, -1.0));
  vec3 ro = vec3(0.0, uHeight, 0.0);
  vec3 L = fvLight(d, SD, FOG, SUN * uSunK, FD, uFlash);
  vec3 c = sky(d, L);
  float tMax = 30000.0;
  if (d.y < 0.0) {
    float t = ro.y / -d.y;
    tMax = t;
    vec3 p = ro + d * t;
    // A pixel's footprint on the sea grows with distance and grazing angle.
    float fp = t / max(-d.y, 0.02) / 1500.0;
    vec3 n = seaNormal(p.xz, fp);
    vec3 r = reflect(d, n); r.y = abs(r.y);
    float fr = 0.02 + 0.98 * pow(1.0 - max(dot(-d, n), 0.0), 5.0);
    vec3 Lr = fvLight(r, SD, FOG, SUN * uSunK, FD, uFlash);
    vec4 fr4 = fvMarch(p, r, 4000.0, 0.5, uTop, uSteps, Lr);
    c = mix(DEEP, sky(r, Lr) * fr4.a + fr4.rgb, fr * 0.8);
  }
  vec3 n;
  float tp = posts(ro, d, n);
  if (tp > 0.0 && tp < tMax) {
    tMax = tp;
    // The posts take the fog's murk from above and a little of the sun on their face.
    c = PAINT * (FOG * 0.6 + ZEN * 1.2 + SUN * uSunK * 0.5 * max(dot(n, -SD), 0.0));
  }
  vec4 f = fvMarch(ro, d, tMax, fvHash(gl_FragCoord.xy), uTop, uSteps, L);
  o = vec4(ouFilmAces(c * f.a + f.rgb, uExpo, gl_FragCoord.xy), 1.0);
}
`;

/**
 * Builds the Fog volume card on a new canvas, placed after the bench canvas.
 * @param {HTMLElement} after
 */
export function fogBench(after) {
  const canvas = document.createElement('canvas');
  canvas.style.display = 'none';
  after.after(canvas);
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) return null;
  const prog = program(gl, TRI_VS, FS);
  gl.useProgram(prog.p);
  const U = n => gl.getUniformLocation(prog.p, n);
  const uni = Object.fromEntries(['uRes', 'uDrift', 'uFogK', 'uTop', 'uSteps', 'uSunK', 'uFlash', 'uExpo', 'uHeight'].map(n => [n, U(n)]));
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  let shown = false, playing = false, raf = 0, last = 0;
  const drift = [0, 0];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let vals = { fog: 1, top: 320, steps: 16, sun: 1, flash: 0, wind: 15, height: 10, expo: 1.1 };

  function frame(now) {
    raf = 0;
    if (!shown || !playing || document.hidden) return;
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    drift[0] += WIND[0] * vals.wind * dt;
    drift[1] += WIND[1] * vals.wind * dt;
    draw();
    raf = requestAnimationFrame(frame);
  }
  function tick() {
    if (!raf && shown && playing && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); }
  }
  function draw() {
    gl.useProgram(prog.p);
    gl.bindVertexArray(vao);
    gl.uniform2f(uni.uRes, canvas.width, canvas.height);
    gl.uniform2f(uni.uDrift, drift[0], drift[1]);
    gl.uniform1f(uni.uFogK, vals.fog);
    gl.uniform1f(uni.uTop, vals.top);
    gl.uniform1f(uni.uSteps, vals.steps);
    gl.uniform1f(uni.uSunK, vals.sun);
    gl.uniform1f(uni.uFlash, vals.flash);
    gl.uniform1f(uni.uExpo, vals.expo);
    gl.uniform1f(uni.uHeight, vals.height);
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
    /** Starts or stops the drift. */
    play(on) {
      playing = on;
      if (on) tick(); else if (raf) { cancelAnimationFrame(raf); raf = 0; last = 0; }
    },
    get playing() { return playing; },
    reduced,
  };
}
