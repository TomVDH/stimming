// The Shader bench's Wet ground card: shared/wetground.js on its own WebGL2 canvas.
// A street at night: lamps, a lit front, coloured signs and posts that stand on the asphalt.
// One pass draws the street as the ground mirrors it. The view pass reads that picture.
// It draws on change. Play runs the rain while the card is open.
import { TRI_VS, bind, free, linked, program, target, tri } from '../shared/gl.js';
import { OUTPUT } from '../shared/output.js';
import { WATER } from '../shared/water.js';
import { WET_GROUND } from '../shared/wetground.js';

// Half the lens in height, as a tangent.
const TAN = 0.42, PITCH = 0.17, BACK = 9;
// Both passes trace this street. Distances are in metres.
const STREET = /* glsl */`
uniform vec3 uEye, uR, uU, uF;
uniform vec2 uTan, uRes;
uniform float uLight;
const vec3 WARM = vec3(1.0, 0.62, 0.32), NIGHT = vec3(0.012, 0.016, 0.026);
const vec3 LAMP[4] = vec3[4](vec3(-5.0, 5.2, -9.0), vec3(5.0, 5.2, -9.0), vec3(-5.0, 5.2, 1.0), vec3(5.0, 5.2, 1.0));
vec3 view(vec2 px) { vec2 s = px / uRes * 2.0 - 1.0; return normalize(uF + s.x * uTan.x * uR + s.y * uTan.y * uU); }
// The nearest side of a box, or 1e9.
float slab(vec3 ro, vec3 rd, vec3 mid, vec3 half3, out vec3 n) {
  vec3 m = 1.0 / rd, k = abs(m) * half3, a = -m * (ro - mid) - k, b = -m * (ro - mid) + k;
  float near = max(max(a.x, a.y), a.z), far = min(min(b.x, b.y), b.z);
  n = -sign(rd) * step(a.yzx, a.xyz) * step(a.zxy, a.xyz);
  return near > far || near < 0.0 ? 1e9 : near;
}
// The lamps' light on a dull surface.
vec3 lamps(vec3 p, vec3 n) {
  vec3 sum = NIGHT;
  for (int i = 0; i < 4; i++) { vec3 d = LAMP[i] - p; float q = dot(d, d); sum += WARM * 16.0 * uLight * max(dot(n, d), 0.0) * max(d.y, 0.0) / (q * q); }
  return sum;
}
// The street over the ground. t is the distance, or 1e9 for the sky.
vec3 street(vec3 ro, vec3 rd, out float t) {
  t = 1e9;
  vec3 col = NIGHT * (0.6 + 1.4 * exp(-6.0 * max(rd.y, 0.0))), n;
  float d = slab(ro, rd, vec3(0.0, 4.5, -19.0), vec3(30.0, 4.5, 4.0), n);
  if (d < t) {
    t = d;
    vec3 p = ro + rd * d;
    vec2 g = vec2(p.x / 2.2, p.y / 3.0), c = floor(g), f = abs(fract(g) - 0.5);
    float pick = fract(sin(dot(c, vec2(12.99, 78.23))) * 43758.5), lit = step(0.6, pick), pane = step(f.x, 0.27) * step(f.y, 0.33);
    // A bar parts each window. A blind hangs in some.
    pane *= step(0.012, f.x) * step(0.01, abs(fract(g.y) - 0.62));
    float blind = mix(1.0, 0.45, step(0.8, pick) * step(0.55, fract(g.y)));
    vec3 glow = mix(vec3(1.0, 0.55, 0.24), vec3(0.9, 0.78, 0.6), fract(pick * 7.0)) * (0.1 + 0.25 * fract(pick * 13.0)) * blind;
    col = mix(vec3(0.17, 0.11, 0.085) * lamps(p, n), mix(vec3(0.004), glow * uLight, lit), pane);
  }
  // Four posts, white and red, from near to far.
  for (int i = 0; i < 4; i++) {
    float k = float(i);
    d = slab(ro, rd, vec3(-2.1 + 1.35 * k, 1.0, 2.6 - 3.0 * k), vec3(0.11, 1.0, 0.11), n);
    if (d < t) { t = d; vec3 p = ro + rd * d; col = mix(vec3(0.75), vec3(0.62, 0.05, 0.03), step(0.5, fract(p.y * 1.25))) * lamps(p, n); }
  }
  // Two signs that shine, on the front.
  d = slab(ro, rd, vec3(-3.4, 3.1, -14.8), vec3(1.3, 0.35, 0.1), n);
  if (d < t) { t = d; col = vec3(0.03, 0.62, 0.3) * uLight; }
  d = slab(ro, rd, vec3(3.0, 2.7, -14.8), vec3(0.8, 0.5, 0.1), n);
  if (d < t) { t = d; col = vec3(0.85, 0.05, 0.03) * uLight; }
  for (int i = 0; i < 4; i++) {
    vec3 q = LAMP[i], arm = vec3(sign(q.x), 0.0, 0.0);
    d = slab(ro, rd, vec3(q.x + arm.x * 1.2, 2.7, q.z), vec3(0.06, 2.7, 0.06), n);
    if (d < t) { t = d; col = vec3(0.09) * lamps(ro + rd * d, n); }
    d = slab(ro, rd, q + arm * 0.6 + vec3(0.0, 0.14, 0.0), vec3(0.65, 0.04, 0.04), n);
    if (d < t) { t = d; col = vec3(0.05); }
    d = slab(ro, rd, q, vec3(0.32, 0.07, 0.14), n);
    if (d < t) { t = d; col = WARM * 14.0 * uLight; }
  }
  return col;
}
`;
const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 vUv;
out vec4 o;
`;
// The mirrored street. Alpha is how far each thing stands from the water, as a share of the whole way to the eye.
const MIRROR = `${HEAD}${STREET}
void main() {
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 4; i++) {
    vec3 rd = view(gl_FragCoord.xy + vec2(float(i & 1), float(i >> 1)) * 0.5 - 0.25);
    float t, way = uEye.y / max(-rd.y, 1e-3);
    vec3 c = street(uEye + rd * way, vec3(rd.x, abs(rd.y), rd.z), t);
    sum += vec4(min(c, vec3(16.0)), t > 1e8 ? 1.0 : t / (t + way));
  }
  o = sum / 4.0;
}`;
const VIEW = `${HEAD}${STREET}${WATER}${WET_GROUND}${OUTPUT}
uniform sampler2D uMirror;
uniform float uTime, uWet, uRain, uFocal, uPuddles, uDark, uFilm, uStill, uRings, uStreak, uShine;
uniform int uMode;
void main() {
  vec3 rd = view(gl_FragCoord.xy), ground = vec3(0.0), up = vec3(0.0, 1.0, 0.0);
  if (rd.y < -1e-3) {
    vec3 p = uEye - rd * uEye.y / rd.y;
    vec2 dx = dFdx(p.xz), dy = dFdy(p.xz);
    float foot = min(length(dx), length(dy)), wide = max(length(dx), length(dy)), sig2 = 0.0;
    // Asphalt: grit, broad patches and one worn line.
    float grit = mix(wtNoised(p.xz * 38.0).x, 0.5, smoothstep(0.01, 0.04, foot)), patch2 = wtNoised(p.xz * 0.45 + 3.0).x;
    float line = smoothstep(0.08 + foot, 0.08, abs(p.x)) * smoothstep(0.0, 0.05, abs(fract(p.z / 6.0) - 0.5) - 0.25);
    vec3 col = mix(vec3(0.1, 0.1, 0.105) * (0.75 + 0.3 * grit + 0.25 * patch2), vec3(0.55), line * 0.8);
    float rough = 0.92 - 0.1 * patch2, pool = wdPool(p.xz, uWet, uPuddles);
    if (uMode == 1) { o = vec4(mix(vec3(0.05), vec3(0.35, 0.65, 0.95), pool), 1.0); return; }
    wdSoak(col, rough, uWet, pool, uDark, uFilm, uStill);
    vec2 slope = wdRipple(p.xz, uTime, foot, uRain * uRings, pool, sig2);
    rough = min(1.0, rough + sqrt(sig2));
    // The share of the light that a dull or a smooth surface mirrors (Karis).
    float c = clamp(dot(wtNormal(slope), -rd), 0.0, 1.0);
    vec4 r = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
    float a = min(r.x * r.x, exp2(-9.28 * c)) * r.x + r.y, share = 0.04 * (-1.04 * a + r.z) + 1.04 * a + r.w;
    ground = col * lamps(p, up) + share * uWet * uShine * wdMirror(uMirror, gl_FragCoord.xy / uRes, slope, rough, uStreak, uFocal);
    ground = mix(ground, NIGHT, smoothstep(30.0, 90.0, length(p.xz)));
  } else if (uMode == 1) { o = vec4(vec3(0.02), 1.0); return; }
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec3 d = view(gl_FragCoord.xy + vec2(float(i & 1), float(i >> 1)) * 0.5 - 0.25);
    float t, way = d.y < -1e-3 ? -uEye.y / d.y : 1e9;
    vec3 c = street(uEye, d, t);
    sum += min(t < way || way > 1e8 ? c : ground, vec3(8.0));
  }
  o = vec4(ouFilm(sum / 4.0, 2.2, gl_FragCoord.xy), 1.0);
}`;

/**
 * Builds the Wet ground card on the frame's canvas.
 * @param {HTMLCanvasElement} canvas
 * @param {import('./frame.js').CardCtx} ctx Its view() takes the dragged camera.
 */
export function make(canvas, ctx) {
  canvas.style.touchAction = 'none';
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return null;
  const vao = gl.createVertexArray(), rad = Math.PI / 180;
  let P = null, mirror = null, shown = false, playing = false, raf = 0, last = 0;
  let vals = { call: 'lit', wet: 1, rain: 0.6, light: 1, height: 1.7, yaw: 0, puddles: 0.5, dark: 0.5, film: 0.3, still: 0.16, rings: 1, streak: 0.3, mirror: 1 };
  // Two copies that run side by side share one time.
  ctx.clock.t ??= 0;
  linked(gl, { mirror: program(gl, TRI_VS, MIRROR), view: program(gl, TRI_VS, VIEW) }).then(p => { P = p; if (shown) { draw(); tick(); } }, e => console.error(e));

  /** @param {any} prog @param {number} w @param {number} h */
  function camera(prog, w, h) {
    const u = prog.u, a = vals.yaw * rad, s = Math.sin(a), c = Math.cos(a), q = Math.sin(PITCH), k = Math.cos(PITCH), tan = Math.max(TAN * 0.8, TAN * Math.min(1.2, h / w * 1.6));
    gl.useProgram(prog.p);
    gl.uniform3f(u.uEye, s * BACK, vals.height, c * BACK);
    gl.uniform3f(u.uF, -s * k, -q, -c * k);
    gl.uniform3f(u.uR, c, 0, -s);
    gl.uniform3f(u.uU, -s * q, k, -c * q);
    gl.uniform2f(u.uTan, tan * w / h, tan);
    gl.uniform2f(u.uRes, w, h);
    gl.uniform1f(u.uLight, vals.light);
    return tan;
  }
  function draw() {
    if (!P || !canvas.width) return;
    const W = canvas.width, H = canvas.height, w = Math.max(4, W >> 1), h = Math.max(4, H >> 1);
    if (!mirror || mirror.w !== w || mirror.h !== h) { if (mirror) free(gl, mirror); mirror = target(gl, w, h, { mips: true }); }
    const tan = camera(P.mirror, w, h);
    tri(gl, mirror, vao);
    gl.bindTexture(gl.TEXTURE_2D, mirror.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    camera(P.view, W, H);
    const u = P.view.u;
    for (const [name, v] of [['uTime', ctx.clock.t], ['uWet', vals.wet], ['uRain', vals.rain], ['uFocal', h / (2 * tan)], ['uPuddles', vals.puddles], ['uDark', vals.dark], ['uFilm', vals.film], ['uStill', vals.still], ['uRings', vals.rings], ['uStreak', vals.streak], ['uShine', vals.mirror]]) gl.uniform1f(u[name], v);
    gl.uniform1i(u.uMode, vals.call === 'map' ? 1 : 0);
    bind(gl, P.view, 'uMirror', 0, mirror);
    tri(gl, null, vao);
  }
  function frame(now) {
    raf = 0;
    if (!shown || !playing || document.hidden) return;
    if (last && ctx.lead) ctx.clock.t += Math.min((now - last) / 1000, 0.1);
    last = now;
    draw();
    raf = requestAnimationFrame(frame);
  }
  function tick() {
    if (!raf && P && shown && playing && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); }
  }
  function halt() { cancelAnimationFrame(raf); raf = 0; }

  let held = false;
  canvas.addEventListener('pointerdown', e => { held = true; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!held) return;
    vals.yaw = Math.max(-40, Math.min(40, vals.yaw - e.movementX * 0.15));
    ctx.view({ yaw: vals.yaw });
    if (shown && !raf) draw();
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { held = false; });

  return {
    /** Sizes the canvas to w x h CSS pixels and draws one frame. */
    size(w, h) {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      if (shown) draw();
    },
    /** Sets the knob values. */
    set(v) {
      vals = { ...vals, ...v };
      if (shown && !raf) draw();
    },
    /** Shows or hides the card. The loop runs only while it is open. */
    show(on) {
      shown = on;
      if (on) { draw(); tick(); } else halt();
    },
    /** Starts or stops the rain. */
    play(on) {
      playing = on;
      if (on) tick(); else halt();
    },
    dispose() { halt(); if (mirror) free(gl, mirror); },
  };
}
