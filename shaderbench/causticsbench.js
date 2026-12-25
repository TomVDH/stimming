// The Shader bench's Caustics card: shared/caustics.js on its own WebGL2 canvas.
// A white tiled basin, 6 by 4 m, full to the rim, under one sun.
// The water is six long waves, with rain rings from shared/water.js on top.
// It draws on change. Play runs the water while the card is open.
import { TRI_VS, program, linked, tri } from '../shared/gl.js';
import { makeCaustics } from '../shared/caustics.js';
import { WATER } from '../shared/water.js';
import { OUTPUT } from '../shared/output.js';

const HALF = [3, 2], RAYS = [384, 256];
// Direction in degrees, length against the Wavelength knob, share of the slope, phase.
const WAVES = [[14, 1, 0.3, 0.4], [79, 0.86, 0.26, 2.1], [141, 1.3, 0.24, 4.4], [205, 0.72, 0.24, 1.2], [262, 1.12, 0.26, 5.3], [326, 0.6, 0.2, 3.3]];
const f = x => (Number.isInteger(x) ? `${x}.0` : x.toFixed(5));
// Both the ray pass and the view read this water.
const SURFACE = /* glsl */`
uniform float uTime, uSlope, uLen, uRain, uDeep;
uniform vec2 uDisc;       // on or off, and its radius
${WATER}
const vec4 WV[6] = vec4[6](${WAVES.map(([a, l, s, p]) => `vec4(${f(a * Math.PI / 180)}, ${f(l)}, ${f(s)}, ${f(p)})`).join(', ')});
vec3 csSurface(vec2 p, vec2 uv) {
  vec3 s = vec3(0.0);
  for (int i = 0; i < 6; i++) {
    vec4 w = WV[i];
    vec2 d = vec2(cos(w.x), sin(w.x));
    float k = 6.2831853 / (uLen * w.y), ph = k * dot(d, p) - sqrt(9.81 * k * tanh(min(k * uDeep, 8.0))) * uTime + w.w, a = uSlope * w.z;
    s += vec3(sin(ph) * a / k, cos(ph) * a * d);
  }
  float sig2 = 0.0;
  if (uRain > 0.0) s.yz += wtRings(p, uTime, 0.004, uRain, 0.35, sig2);
  return s;
}
float disc(vec2 p) { return length(p - vec2(-1.1, 0.35)) - uDisc.y; }
`;
// The disc stops the light. A wall takes the light near the edge.
const TINT = /* glsl */`
vec3 csTint(vec2 p, vec2 uv) {
  float d = min(uCsA.x - abs(p.x), uCsA.y - abs(p.y));
  return vec3(smoothstep(0.0, 0.06, d) * (1.0 - uDisc.x * smoothstep(0.01, -0.01, disc(p))));
}
`;
const viewFS = cs => `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 vUv;
out vec4 o;
uniform vec3 uEye, uR, uU, uF, uSun, uCalm;
uniform vec2 uTan, uRes;
uniform int uMode;
${cs}
${SURFACE}
${OUTPUT}
const vec3 SUNC = vec3(3.4, 3.2, 2.8), AMB = vec3(0.32, 0.42, 0.5);
const vec3 SIG = vec3(0.34, 0.07, 0.045);
vec3 tiles(vec2 q) {
  vec2 g = q / 0.15, w = max(fwidth(g), 1e-4), e = abs(fract(g) - 0.5);
  vec2 m = 1.0 - smoothstep(0.47 - w, 0.47 + w, e);
  vec3 c = mix(vec3(0.24, 0.27, 0.28), vec3(0.72, 0.74, 0.72), m.x * m.y);
  return mix(c, vec3(0.66, 0.68, 0.66), smoothstep(0.4, 1.0, max(w.x, w.y)));
}
vec3 sky(vec3 d) {
  float up = pow(clamp(d.y, 0.0, 1.0), 0.5), s = max(dot(d, uSun), 0.0);
  return mix(vec3(0.75, 0.85, 0.92), vec3(0.2, 0.42, 0.78), up) + SUNC * (pow(s, 2400.0) * 60.0 + pow(s, 120.0) * 0.6);
}
void main() {
  if (uMode == 1) {
    // The map alone, whole and to scale. Flat water is mid grey.
    vec2 q = (vUv * 2.0 - 1.0) * uRes / min(uRes.x / uCsA.x, uRes.y / uCsA.y) * vec2(1.0, -1.0);
    vec3 c = all(lessThan(abs(q), uCsA.xy)) ? csLit(csAt(q)) * 0.214 : vec3(0.0);
    o = vec4(pow(min(c, 1.0), vec3(1.0 / 2.2)), 1.0);
    return;
  }
  vec2 s = vUv * 2.0 - 1.0;
  vec3 rd = normalize(uF + s.x * uTan.x * uR + s.y * uTan.y * uU);
  float t = -uEye.y / rd.y;
  vec3 W = uEye + rd * t, col;
  // The rim lies level with the water.
  vec2 e2 = abs(W.xz) - uCsA.xy;
  float edge = max(e2.x, e2.y), fe = max(fwidth(edge), 1e-4);
  vec3 stone = mix(vec3(0.5, 0.48, 0.44), vec3(0.34, 0.33, 0.31), smoothstep(0.3 - fe, 0.3 + fe, edge)) * (SUNC * uSun.y + AMB) * 0.6;
  vec2 wp = clamp(W.xz, -uCsA.xy, uCsA.xy);
  vec3 h = csSurface(wp, wp / uCsA.xy * 0.5 + 0.5);
  vec3 n = wtNormal(h.yz);
  float F = wtFresnel(rd, n);
  vec3 rf = reflect(rd, n);
  rf.y = abs(rf.y);
  vec3 tr = refract(rd, n, 0.75);
  // The ray stops at the floor or at the first wall.
  float tf = -uDeep / tr.y;
  vec2 tw2 = (sign(tr.xz) * uCsA.xy - wp) / (tr.xz + sign(tr.xz) * 1e-5);
  float tw = min(tw2.x, tw2.y), th = min(tf, tw);
  vec3 P = vec3(wp.x, 0.0, wp.y) + tr * th, N = vec3(0.0, 1.0, 0.0);
  vec2 q = P.xz;
  if (tw < tf) {
    bool x = tw2.x < tw2.y;
    N = x ? vec3(-sign(tr.x), 0.0, 0.0) : vec3(0.0, 0.0, -sign(tr.z));
    q = vec2(x ? P.z : P.x, P.y);
  }
  vec2 cp = csPoint(P);
  // Past the rim, the wall keeps the sun off.
  float in1 = step(abs(cp.x), uCsA.x) * step(abs(cp.y), uCsA.y);
  vec3 c = csLit(csAt(cp)) * in1;
  float down = -P.y;
  vec3 light = c * SUNC * max(dot(N, -uCalm), 0.0) * exp(-SIG * down / -uCalm.y) + AMB * exp(-SIG * down * 1.3);
  vec3 under = tiles(q) * light * exp(-SIG * th) + vec3(0.03, 0.16, 0.2) * (1.0 - exp(-0.35 * th));
  col = mix(under, sky(rf), F);
  float d = disc(wp), fd = max(fwidth(d), 1e-4);
  col = mix(col, vec3(0.62, 0.1, 0.05) * (SUNC * max(dot(n, uSun), 0.0) + AMB) * 0.6, uDisc.x * (1.0 - smoothstep(-fd, fd, d)));
  col = mix(col, stone, smoothstep(-fe, fe, edge));
  o = vec4(ouFilm(col, 0.42, gl_FragCoord.xy), 1.0);
}`;

/**
 * Builds the Caustics card on the frame's canvas.
 * @param {HTMLCanvasElement} canvas
 * @param {import('./frame.js').CardCtx} ctx Its view() takes the dragged camera.
 */
export function make(canvas, ctx) {
  canvas.style.touchAction = 'none';
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return null;
  const cs = makeCaustics(gl, { surface: SURFACE, tint: TINT });
  cs.size(RAYS[0], RAYS[1], 3);
  const vao = gl.createVertexArray(), rad = Math.PI / 180;
  let P = null, shown = false, playing = false, raf = 0, last = 0;
  let vals = { call: 'lit', depth: 1.5, slope: 0.2, len: 0.75, rain: 0, disc: 0, sunAz: 300, sunEl: 62, yaw: 0 };
  // Two copies that run side by side share one time.
  ctx.clock.t ??= 0;
  linked(gl, { view: program(gl, TRI_VS, viewFS(cs.glsl)), ...cs.programs }).then(p => { P = p; if (shown) { draw(); tick(); } }, e => console.error(e));

  const water = prog => {
    const u = prog.u;
    gl.uniform1f(u.uTime, ctx.clock.t);
    gl.uniform1f(u.uSlope, vals.slope);
    gl.uniform1f(u.uLen, vals.len);
    gl.uniform1f(u.uRain, vals.rain);
    gl.uniform1f(u.uDeep, vals.depth);
    gl.uniform2f(u.uDisc, vals.disc, 0.45);
  };
  function draw() {
    if (!P) return;
    const az = vals.sunAz * rad, el = vals.sunEl * rad, sun = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
    for (const k of Object.keys(cs.values)) cs.values[k] = vals[k] ?? cs.values[k];
    cs.draw({ area: HALF, depth: vals.depth, light: sun, host: water });
    const u = P.view.u, W = canvas.width, H = canvas.height, tan = Math.max(0.33, 0.46 * H / W);
    const a = vals.yaw * rad, p = 48 * rad, R = 7.6;
    gl.useProgram(P.view.p);
    gl.uniform3f(u.uEye, Math.sin(a) * Math.cos(p) * R, Math.sin(p) * R, Math.cos(a) * Math.cos(p) * R);
    gl.uniform3f(u.uF, -Math.sin(a) * Math.cos(p), -Math.sin(p), -Math.cos(a) * Math.cos(p));
    gl.uniform3f(u.uR, Math.cos(a), 0, -Math.sin(a));
    gl.uniform3f(u.uU, -Math.sin(a) * Math.sin(p), Math.cos(p), -Math.cos(a) * Math.sin(p));
    gl.uniform2f(u.uTan, tan * W / H, tan);
    gl.uniform2f(u.uRes, W, H);
    gl.uniform3fv(u.uSun, sun);
    gl.uniform3fv(u.uCalm, cs.calm);
    gl.uniform1i(u.uMode, vals.call === 'map' ? 1 : 0);
    water(P.view);
    cs.bind(P.view, 0);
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
    if (!held || vals.call === 'map') return;
    vals.yaw = Math.max(-180, Math.min(180, vals.yaw - e.movementX * 0.3));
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
    /** Starts or stops the water. */
    play(on) {
      playing = on;
      if (on) tick(); else halt();
    },
    dispose() { halt(); cs.dispose(); },
  };
}
