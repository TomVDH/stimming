// The Shader bench's Scene GI card: shared/probegi.js on its own WebGL2 canvas.
// A plaster room with a red wall and a green wall, a partition, a skylight and one lamp.
// It draws on change only. Dragging the picture turns the camera; the probes hold still.
import { TRI_VS, program, linked, tri } from '../shared/gl.js';
import { makeProbeGI } from '../shared/probegi.js';
import { OUTPUT } from '../shared/output.js';

const LAMP = [2.9, 1.9, -2.6];
const SCENE = /* glsl */`
float box(vec3 p, vec3 b) { vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
// The room: 8 x 3.2 x 8 m inside, walls 0.4 m thick, with a skylight.
float giMap(vec3 p) {
  vec3 c = p - vec3(0.0, 1.6, 0.0);
  float d = max(-box(c, vec3(4.0, 1.6, 4.0)), box(c, vec3(4.4, 2.0, 4.4)));
  d = max(d, -box(p - vec3(-1.2, 3.4, -0.8), vec3(0.8, 0.5, 1.1)));
  // The partition has a door at the front.
  d = min(d, box(p - vec3(1.6, 1.6, -1.6), vec3(0.08, 1.6, 2.4)));
  d = min(d, box(p - vec3(-2.6, 0.45, -2.4), vec3(0.6, 0.45, 0.6)));
  d = min(d, box(p - vec3(-0.4, 0.8, -3.0), vec3(0.4, 0.8, 0.4)));
  return min(d, length(p - vec3(-0.1, 0.5, 0.9)) - 0.5);
}
vec3 giAlbedo(vec3 p, vec3 n) {
  if (p.x < -3.98) return vec3(0.62, 0.06, 0.04);
  if (p.x > 3.98) return vec3(0.08, 0.42, 0.1);
  if (p.y < 0.01) return vec3(0.45, 0.42, 0.38);
  return vec3(0.72, 0.7, 0.66);
}
`;
// The sun through the skylight.
const SUN = /* glsl */`
uniform vec3 uSun, uSunC;
float sunHits(vec3 p, vec3 n) {
  float k = max(dot(n, uSun), 0.0), t = 0.02;
  if (k <= 0.0) return 0.0;
  p += n * 0.02;
  for (int i = 0; i < 56; i++) {
    float h = giMap(p + uSun * t);
    if (h < 0.002) return 0.0;
    t += h;
    if (t > 12.0) return k;
  }
  // A ray that runs out of steps grazes a surface: shade.
  return 0.0;
}
`;
const LIGHT = `${SCENE}${SUN}
vec3 giLight(vec3 p, vec3 n, float foot) { return uSunC * sunHits(p, n); }
`;
const viewFS = gi => `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 vUv;
out vec4 o;
uniform vec3 uEye, uR, uU, uF, uLamp, uLampC;
uniform vec2 uTan;
uniform int uMode;
${SCENE}${SUN}${gi}${OUTPUT}
const float DOT = 0.07;
ivec3 nearProbe(vec3 p) { return ivec3(clamp(round((p - GI_LO) / GI_STEP), vec3(0.0), vec3(GI_N) - 1.0)); }
float dots(vec3 p) { return length(p - GI_LO - GI_STEP * vec3(nearProbe(p))) - DOT; }
float lampHits(vec3 p, vec3 n) {
  vec3 v = uLamp - p;
  float d = length(v), k = max(dot(n, v / d), 0.0) / (d * d + 0.06), t = 0.03;
  for (int i = 0; i < 40; i++) {
    if (t > d - 0.1) break;
    float h = giMap(p + n * 0.02 + v / d * t);
    if (h < 0.002) return 0.0;
    t += h;
  }
  return t > d - 0.1 ? k : 0.0;
}
void main() {
  vec2 s = vUv * 2.0 - 1.0;
  vec3 rd = normalize(uF + s.x * uTan.x * uR + s.y * uTan.y * uU);
  float t = 0.05;
  bool probe = false;
  for (int i = 0; i < 140; i++) {
    vec3 p = uEye + rd * t;
    float h = giMap(p), e = uMode == 2 ? dots(p) : 1e3;
    probe = e < h;
    h = min(h, e);
    if (h < 0.001 || t > 20.0) break;
    t += h;
  }
  vec3 p = uEye + rd * t, col;
  if (t > 20.0) col = vec3(0.35, 0.5, 0.75);
  else if (probe) {
    ivec3 c = nearProbe(p);
    vec3 n = normalize(p - GI_LO - GI_STEP * vec3(c));
    ivec2 at = ivec2(c.x + GI_N.x * c.z, c.y), b = ivec2(GI_N.x * GI_N.z, 0);
    col = texelFetch(uGiSH, at, 0).rgb + 2.0 * (texelFetch(uGiSH, at + b, 0).rgb * n.x + texelFetch(uGiSH, at + 2 * b, 0).rgb * n.y + texelFetch(uGiSH, at + 3 * b, 0).rgb * n.z);
    col = max(col, 0.0) * uGiK.x;
  } else {
    const vec2 k = vec2(1.0, -1.0);
    const float e = 0.002;
    vec3 n = normalize(k.xyy * giMap(p + k.xyy * e) + k.yyx * giMap(p + k.yyx * e) + k.yxy * giMap(p + k.yxy * e) + k.xxx * giMap(p + k.xxx * e));
    vec3 gi = giAt(p, n);
    col = uMode == 1 ? gi : giAlbedo(p, n) * (uSunC * sunHits(p, n) + uLampC * lampHits(p, n) + gi);
  }
  o = vec4(ouFilm(col, 1.0, gl_FragCoord.xy), 1.0);
}`;

/**
 * Builds the Scene GI card on the frame's canvas.
 * @param {HTMLCanvasElement} canvas
 * @param {import('./frame.js').CardCtx} ctx Its view() takes the dragged camera.
 */
export function make(canvas, ctx) {
  canvas.style.touchAction = 'none';
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return null;
  const gi = makeProbeGI(gl, { lo: [-3.7, 0.25, -3.7], hi: [3.7, 2.95, 3.7], count: [9, 4, 9], rays: 1024, far: 14, scene: SCENE, light: LIGHT, lamps: [LAMP] });
  const vao = gl.createVertexArray();
  let P = null, shown = false, lit = '', vals = { call: 'lit', yaw: 0, sunAz: 80, sunEl: 50, sunK: 7, lampK: 0 };
  linked(gl, { view: program(gl, TRI_VS, viewFS(gi.glsl)), ...gi.programs }).then(p => { P = p; if (shown) draw(); }, e => console.error(e));

  function draw() {
    if (!P) return;
    const rad = Math.PI / 180, az = vals.sunAz * rad, el = vals.sunEl * rad;
    const sun = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
    const sunC = [1, 0.93, 0.82].map(c => c * vals.sunK), lampC = [1, 0.62, 0.3].map(c => c * vals.lampK);
    Object.keys(gi.values).forEach(k => { gi.values[k] = vals[k] ?? gi.values[k]; });
    // The probes light again when a light or a probe setting moves, never for the camera.
    const key = [sun, sunC, lampC, Object.values(gi.values)].join();
    if (key !== lit) {
      lit = key;
      gi.light(prog => { gl.uniform3fv(prog.u.uSun, sun); gl.uniform3fv(prog.u.uSunC, sunC); }, { level: [vals.lampK > 0 ? 1 : 0], color: lampC });
    }
    const u = P.view.u, W = canvas.width, H = canvas.height, a = vals.yaw * rad, tan = Math.max(0.62, 0.8 * H / W);
    gl.useProgram(P.view.p);
    gl.uniform3f(u.uEye, Math.sin(a) * 3.7, 1.65, Math.cos(a) * 3.7);
    gl.uniform3f(u.uF, -Math.sin(a), 0, -Math.cos(a));
    gl.uniform3f(u.uR, Math.cos(a), 0, -Math.sin(a));
    gl.uniform3f(u.uU, 0, 1, 0);
    gl.uniform2f(u.uTan, tan * W / H, tan);
    gl.uniform3fv(u.uSun, sun);
    gl.uniform3fv(u.uSunC, sunC);
    gl.uniform3fv(u.uLamp, LAMP);
    gl.uniform3fv(u.uLampC, lampC);
    gl.uniform1i(u.uMode, { gi: 1, probes: 2 }[vals.call] ?? 0);
    gi.bind(P.view, 0);
    // The probe passes leave a small viewport.
    gl.viewport(0, 0, W, H);
    tri(gl, null, vao);
  }

  let held = false;
  canvas.addEventListener('pointerdown', e => { held = true; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!held) return;
    vals.yaw = Math.max(-40, Math.min(40, vals.yaw - e.movementX * 0.15));
    ctx.view({ yaw: vals.yaw });
    if (shown) draw();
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
      if (shown) draw();
    },
    /** Shows or hides the card. It draws only on change. */
    show(on) {
      shown = on;
      if (on) draw();
    },
    dispose() { gi.dispose(); },
  };
}
