// FX lab's Rushing fog card: RUSH_FOG from shared/fogvolume.js on its own WebGL2 canvas.
// The call picks the scene and its light: Whiteout's storm field or Window seat's wing in cloud.
// The noise is shared/cloudnoise.js, baked once on first open.
// It draws on change, and streams only while the card is open and Play is pressed.
import { TRI_VS, program, tri } from '../shared/gl.js';
import { RUSH_FOG, rushUniforms } from '../shared/fogvolume.js';
import { bakeNoise } from '../shared/cloudnoise.js';
import { OUTPUT } from '../shared/output.js';

const NOISE_N = 64;
// Each scene's light, in linear light: ambient, background top and bottom, lamp colour.
const LOOKS = {
  whiteout: { amb: [0.017, 0.023, 0.034], top: [0.006, 0.009, 0.015], low: [0.02, 0.027, 0.04], lamp: [1, 0.62, 0.3] },
  window: { amb: [0.42, 0.45, 0.5], top: [0.5, 0.56, 0.66], low: [0.3, 0.32, 0.36], lamp: [0.9, 0.95, 1] },
};

const FS = `#version 300 es
precision highp float;
precision highp sampler3D;
out vec4 o;
uniform vec2 uRes;
uniform sampler3D uNoise;
uniform float uAir, uPitch, uFront, uGustAmp, uLight, uLamp, uExpo, uFrame;
uniform vec3 uAmb, uTop, uLow, uLampCol, uLampPos;
vec4 rfNoise(vec3 s) { return texture(uNoise, s); }
// A gust front: it rises behind the front and fades over 50 m.
float rfGust(float u) {
  float x = uFront - u;
  return uGustAmp * smoothstep(0.0, 6.0, x) * exp(-max(x, 0.0) / 50.0);
}
// The fog takes the ambient light; the lamp lights only the near span.
vec3 rfLight(vec3 p, vec3 d, float t, float g, float fine) {
  vec3 L = uAmb * uLight * (1.0 + 0.55 * min(g, 1.2));
  vec3 dl = p - uLampPos;
  float d2 = dot(dl, dl);
  // Forward scatter: the lamp glows brighter seen through the fog.
  float fw = 0.4 + 1.6 * pow(max(dot(normalize(dl), d), 0.0), 6.0);
  return L + fine * uLampCol * uLamp * fw / (d2 + 0.06);
}
${RUSH_FOG}
${OUTPUT}
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// Poles 2 m tall, two rows, every 5 m to 60 m. Returns the nearest hit, or -1.
float poles(vec3 ro, vec3 d, out vec3 n) {
  float best = -1.0;
  vec2 dd = d.xz;
  float a = dot(dd, dd);
  if (a < 1e-6) return best;
  for (int i = 0; i < 24; i++) {
    float k = float(i / 2), side = i % 2 == 0 ? 1.0 : -1.0;
    vec2 c = vec2(side * 2.5, -4.0 - k * 5.0);
    vec2 oc = ro.xz - c;
    float b = dot(oc, dd), h = b * b - a * (dot(oc, oc) - 0.0025);
    if (h < 0.0) continue;
    float t = (-b - sqrt(h)) / a;
    if (t <= 0.0 || (best > 0.0 && t >= best)) continue;
    float y = ro.y + d.y * t;
    if (y < 0.0 || y > 2.0) continue;
    best = t;
    n = vec3((ro.xz + dd * t - c) / 0.05, 0.0).xzy;
  }
  return best;
}
// A wing: a thin slab out from the cabin, swept aft, 4.5 m chord at the root and 1 m at the tip.
float wing(vec3 ro, vec3 d, out vec3 n) {
  float t = (-1.4 - ro.y) / d.y;
  if (d.y >= 0.0 || t <= 0.0) return -1.0;
  vec3 p = ro + d * t;
  float z = -p.z, x0 = -2.5 - 0.28 * (z - 2.0), x1 = 2.0 - 0.5 * (z - 2.0);
  if (z < 2.0 || z > 18.0 || p.x < x0 || p.x > x1) return -1.0;
  n = vec3(0.0, 1.0, 0.0);
  return t;
}
void main() {
  // A 60 degree lens, tipped down by uPitch.
  float focal = uRes.y / (2.0 * tan(0.52));
  vec2 q = (gl_FragCoord.xy - 0.5 * uRes) / focal;
  vec3 d = normalize(vec3(q.x, q.y - uPitch, -1.0));
  vec3 ro = vec3(0.0, 1.7, 0.0);
  vec3 c = mix(uLow, uTop, smoothstep(-0.3, 0.6, d.y)) * uLight;
  float tEnd = 400.0;
  vec3 n;
  if (uAir < 0.5) {
    if (d.y < 0.0) {
      tEnd = ro.y / -d.y;
      vec3 p = ro + d * tEnd;
      vec3 dl = uLampPos - p;
      c = vec3(0.85, 0.88, 0.92) * (uAmb * uLight * 1.6 + uLampCol * uLamp * max(normalize(dl).y, 0.0) / (dot(dl, dl) + 0.06));
    }
    float tp = poles(ro, d, n);
    if (tp > 0.0 && tp < tEnd) { tEnd = tp; c = vec3(0.25) * uAmb * uLight * (1.2 + 0.4 * n.x); }
  } else {
    float tw = wing(ro, d, n);
    if (tw > 0.0) { tEnd = tw; c = vec3(0.62, 0.64, 0.68) * (uAmb * uLight * 1.3) + uLampCol * uLamp * 0.02 / (1.0 + dot(ro + d * tw - uLampPos, ro + d * tw - uLampPos) / 4.0); }
  }
  float j = fract(hash(gl_FragCoord.xy) + uFrame * 0.618034);
  vec4 f = rfMarch(ro, d, tEnd, j);
  o = vec4(ouFilmAces(c * f.a + f.rgb, uExpo, gl_FragCoord.xy), 1.0);
}
`;

/**
 * Builds the Rushing fog card on a new canvas, placed after the bench canvas.
 * @param {HTMLElement} after
 */
export function rushBench(after) {
  const canvas = document.createElement('canvas');
  canvas.style.display = 'none';
  after.after(canvas);
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) return null;
  const prog = program(gl, TRI_VS, FS);
  gl.useProgram(prog.p);
  /** @type {Record<string, WebGLUniformLocation | null>} */
  const loc = {};
  const U = n => (n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(prog.p, n)));
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const noise = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_3D, noise);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, NOISE_N, NOISE_N, NOISE_N, 0, gl.RGBA, gl.UNSIGNED_BYTE, bakeNoise(NOISE_N));
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  let shown = false, playing = false, raf = 0, last = 0, frameN = 0;
  // travel is metres the air has moved; front is the gust front, metres downwind.
  let travel = 0, front = -1e4, nextGust = 4;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** @type {Record<string, any>} */
  let vals = { call: 'whiteout', wind: 12, angle: 166, light: 1, lamp: 0.6, expo: 3, gustAmp: 1 };

  function frame(now) {
    raf = 0;
    if (!shown || !playing || document.hidden) return;
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    travel += vals.wind * dt;
    front += vals.wind * dt;
    nextGust -= dt;
    if (nextGust <= 0) { gust(); nextGust = 10 + Math.random() * 6; }
    frameN++;
    draw();
    raf = requestAnimationFrame(frame);
  }
  function tick() {
    if (!raf && shown && playing && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); }
  }
  // A new front starts 60 m upwind of the eye.
  function gust() { front = -60; }
  function draw() {
    const look = LOOKS[vals.call] ?? LOOKS.whiteout;
    const air = vals.call === 'window';
    gl.useProgram(prog.p);
    gl.bindVertexArray(vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_3D, noise);
    gl.uniform1i(U('uNoise'), 0);
    gl.uniform2f(U('uRes'), canvas.width, canvas.height);
    for (const [k, v] of Object.entries(rushUniforms(vals))) gl.uniform1f(U(k), v);
    const a = vals.angle * Math.PI / 180;
    gl.uniform3f(U('uRfFlow'), Math.cos(a), 0, Math.sin(a));
    gl.uniform1f(U('uRfTravel'), travel);
    gl.uniform1f(U('uAir'), air ? 1 : 0);
    gl.uniform1f(U('uPitch'), air ? 0.4 : 0.12);
    gl.uniform1f(U('uFront'), front);
    gl.uniform1f(U('uGustAmp'), vals.gustAmp);
    gl.uniform1f(U('uLight'), vals.light);
    gl.uniform1f(U('uLamp'), vals.lamp);
    gl.uniform1f(U('uExpo'), vals.expo);
    gl.uniform1f(U('uFrame'), reduced ? 0 : frameN % 64);
    gl.uniform3fv(U('uAmb'), look.amb);
    gl.uniform3fv(U('uTop'), look.top);
    gl.uniform3fv(U('uLow'), look.low);
    gl.uniform3fv(U('uLampCol'), look.lamp);
    // The pole lamp in the field; the nav light at the wing tip.
    gl.uniform3fv(U('uLampPos'), air ? [-6.5, -1.3, -18] : [1.5, 2.6, -6]);
    tri(gl, null, vao);
  }
  return {
    canvas,
    /** Sizes the canvas to w x h CSS pixels and draws one frame. The march stays under 0.6 MP. */
    size(w, h) {
      const k = Math.min(devicePixelRatio || 1, 1, Math.sqrt(6e5 / Math.max(w * h, 1)));
      canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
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
    /** Starts or stops the stream. */
    play(on) {
      playing = on;
      if (on) tick(); else if (raf) { cancelAnimationFrame(raf); raf = 0; last = 0; }
    },
    /** Sends a gust front across. */
    gust() { gust(); if (shown) draw(); },
    get playing() { return playing; },
    reduced,
  };
}
