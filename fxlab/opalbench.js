// FX lab's Opal card: shared/opal.js on its own WebGL2 canvas.
// One cabochon on a dark tray under a soft box, seen from above as in Opal turn.
// It draws on change only. Dragging the picture tilts the stone.
import { TRI_VS, program, uniforms, tri } from '../shared/gl.js';
import { OPAL_GLSL, OPAL_DEFAULT, opalDomains, opalGL } from '../shared/opal.js';
import { OUTPUT } from '../shared/output.js';

const FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform mat3 uRinv;
uniform vec3 uCam, uCamR, uCamU, uCamF;
uniform float uTanH, uAsp, uPix, uKey;
uniform vec3 uL, uLx, uLy;
const vec3 AX = vec3(1.0, 0.72, 0.4);
// 1 at the stone's centre, 0 at its outline.
float opalRim(vec2 xy) { vec2 a = xy / AX.xy; return 1.0 - dot(a, a); }
${OPAL_GLSL}
${OUTPUT}
// The room: dim, with the soft box's window.
vec3 env(vec3 r) {
  vec3 w = transpose(uRinv) * r;
  vec3 c = vec3(0.004, 0.0045, 0.006) + vec3(0.03, 0.03, 0.036) * exp(-abs(w.z) * 4.0);
  float f = dot(w, uL);
  if (f > 0.15) {
    vec2 q = vec2(dot(w, uLx), dot(w, uLy)) / f;
    vec2 e = abs(q) - vec2(0.21, 0.13) + 0.07;
    float sd = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.07;
    c += vec3(1.0, 0.97, 0.92) * uKey * smoothstep(0.03, -0.03, sd) * 11.0;
  }
  return w.z < -0.02 ? vec3(0.0015, 0.0013, 0.0024) : c;
}
void main() {
  vec2 s = vUv * 2.0 - 1.0;
  vec3 rdW = normalize(uCamF + s.x * uTanH * uAsp * uCamR + s.y * uTanH * uCamU);
  vec3 ro = uRinv * uCam, rd = uRinv * rdW;
  vec3 lt = uRinv * uL, ut = uRinv * vec3(0.0, 0.0, 1.0);
  vec3 col = vec3(0.0012, 0.001, 0.002);
  vec3 so = ro / AX, sd = rd / AX;
  float dl = length(sd);
  vec3 dn = sd / dl;
  float b = dot(so, dn);
  float c2 = dot(so, so) - b * b;
  float tS = (-b - sqrt(max(1.0 - c2, 0.0))) / dl;
  float pw = uPix * tS;
  float cover = clamp((1.0 - sqrt(c2)) / (pw * 1.2) + 0.5, 0.0, 1.0);
  if (cover > 0.0) {
    vec3 sp = normalize(so + dn * (-b - sqrt(max(1.0 - c2, 0.0))));
    vec3 P = sp * AX;
    if (P.z > 0.0) {
      vec3 N = normalize(sp / AX);
      float F = 0.034 + 0.966 * pow(1.0 - clamp(-dot(rd, N), 0.0, 1.0), 5.0);
      vec3 st = opalInside(P, N, rd, lt, ut, pw, uKey) * (1.0 - F) + env(reflect(rd, N)) * F;
      col = mix(col, st, cover * smoothstep(0.0, pw * 1.5, P.z));
    }
  }
  col = pow(ouAces(col), vec3(1.0 / 2.2));
  o = vec4(col + (ouHash(gl_FragCoord.xy) - 0.5) * 0.012, 1.0);
}
`;

// The tilt as a rotation, tray to world, row-major; GLSL reads its transpose.
function rotation(ax, ay) {
  const th = Math.hypot(ax, ay);
  if (th < 1e-6) return new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
  const kx = ax / th, ky = ay / th, c = Math.cos(th), s = Math.sin(th), C = 1 - c;
  return new Float32Array([c + C * kx * kx, C * kx * ky, s * ky, C * kx * ky, c + C * ky * ky, -s * kx, -s * ky, s * kx, c]);
}
// The stone's outline for the cell table: the one dome.
const inside = (x, y, z) => z < 0.4 * Math.sqrt(Math.max(0, 1 - x * x - (y / 0.72) ** 2));

/**
 * Builds the Opal card on a new canvas, placed after the bench canvas.
 * @param {HTMLElement} after
 */
export function opalBench(after) {
  const canvas = document.createElement('canvas');
  canvas.style.display = 'none';
  canvas.style.touchAction = 'none';
  after.after(canvas);
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return null;
  const prog = program(gl, TRI_VS, FS);
  const part = opalGL(gl);
  const vao = gl.createVertexArray();
  let ready = false, shown = false;
  // The roots as the lab sets them; the table is built again when its rows move.
  let vals = { ...OPAL_DEFAULT, tiltX: 0.1, tiltY: -0.15, lamp: 0.4 };
  let tableKey = '';
  // The picture's own drag, added to the knobs.
  const drag = { x: 0, y: 0 };

  function draw() {
    if (!ready) {
      // The link is read once, at the first frame: a bad shader says so.
      if (!gl.getProgramParameter(prog.p, gl.LINK_STATUS)) { console.error(gl.getShaderInfoLog(prog.f) || gl.getProgramInfoLog(prog.p)); return; }
      uniforms(gl, prog);
      ready = true;
    }
    const key = [vals.red, vals.green, vals.dead, vals.cell].join();
    if (key !== tableKey) { tableKey = key; part.upload(opalDomains(vals, inside)); }
    gl.useProgram(prog.p);
    gl.bindVertexArray(vao);
    const u = prog.u, W = canvas.width, H = canvas.height;
    // The eye looks down at the tray, 26 degrees from straight above.
    const D = 7, P = 26 * Math.PI / 180, sn = Math.sin(P), cs = Math.cos(P), asp = W / H;
    gl.uniform3f(u.uCam, 0, 0.04 - D * sn, 0.1 + D * cs);
    gl.uniform3f(u.uCamF, 0, sn, -cs);
    gl.uniform3f(u.uCamU, 0, cs, sn);
    gl.uniform3f(u.uCamR, 1, 0, 0);
    gl.uniform1f(u.uTanH, Math.max(1.12, 1.55 / asp) / D);
    gl.uniform1f(u.uAsp, asp);
    gl.uniform1f(u.uPix, Math.max(1.12, 1.55 / asp) / D * 2 / H);
    gl.uniform1f(u.uKey, 3.2);
    gl.uniformMatrix3fv(u.uRinv, false, rotation(vals.tiltX + drag.x, vals.tiltY + drag.y));
    // The soft box: behind the stone, 50 degrees up; the lamp moves it left to right.
    const az = (-62 + 124 * vals.lamp) * Math.PI / 180, el = 50 * Math.PI / 180;
    const d = [Math.sin(az) * Math.cos(el), Math.cos(az) * Math.cos(el), Math.sin(el)], x = [Math.cos(az), -Math.sin(az), 0];
    gl.uniform3fv(u.uL, d);
    gl.uniform3fv(u.uLx, x);
    gl.uniform3f(u.uLy, d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]);
    part.bind(prog, vals);
    tri(gl, null, vao);
  }

  let drawing = false;
  canvas.addEventListener('pointerdown', e => {
    drawing = true; canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!drawing) return;
    drag.y += e.movementX * 0.0017; drag.x += e.movementY * 0.0017;
    drag.x = Math.max(-0.45, Math.min(0.45, drag.x)); drag.y = Math.max(-0.45, Math.min(0.45, drag.y));
    if (shown) draw();
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { drawing = false; });
  canvas.addEventListener('dblclick', () => { drag.x = drag.y = 0; if (shown) draw(); });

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
    /** Shows or hides the card. It draws only on change. */
    show(on) {
      shown = on;
      canvas.style.display = on ? '' : 'none';
      if (on) draw();
    },
  };
}
