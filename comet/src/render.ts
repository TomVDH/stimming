// Comet tail renderer: raw WebGL2.
// The particles draw as streaks into a tail target that fades over a short time.
// SKY draws the stars, the sun and each coma; the tail adds on top.
// Bloom and a tone curve finish the frame.
import { TRI_VS, program, linked, target, free, bind, tri } from '../../shared/gl.js';
import { bloomChain } from '../../shared/glow.js';
import type { Target } from '../../shared/gl.js';
import { DUST, ION, SUN_R } from './sim.ts';
import type { Comet, Pool } from './sim.ts';

// The most comets the sky pass draws a coma for.
export const MAX_COMA = 6;

const NOISE = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 7.1; a *= 0.5; }
  return s;
}`;

const SKY_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform vec2 uHalf;
uniform float uSunR, uT;
uniform vec4 uComa[${MAX_COMA}];
${NOISE}
// Fixed stars: one chance per cell, most of them faint.
vec3 stars(vec2 p) {
  vec3 c = vec3(0.0);
  for (int k = 0; k < 2; k++) {
    float s = k == 0 ? 90.0 : 37.0;
    vec2 g = floor(p * s), f = fract(p * s);
    float h = hash(g + float(k) * 17.0);
    if (h > 0.93) {
      vec2 at = vec2(hash(g + 3.1), hash(g + 7.7)) * 0.8 + 0.1;
      float d = length(f - at) * s;
      float b = pow((h - 0.93) / 0.07, 3.0) * (k == 0 ? 0.35 : 1.2);
      c += mix(vec3(1.0, 0.8, 0.6), vec3(0.7, 0.8, 1.0), hash(g + 1.3)) * b * exp(-d * d * 900.0);
    }
  }
  return c;
}
vec3 sun(vec2 p, vec3 c) {
  float r = length(p), R = uSunR;
  vec2 dir = p / max(r, 1e-5);
  if (r < R) {
    // Granules shrink toward the limb, as on a sphere.
    float mu = sqrt(max(0.0, 1.0 - r * r / (R * R)));
    vec2 q = p / R / (0.35 + 0.65 * mu);
    float g = fbm(q * 9.0 + vec2(uT * 0.04, -uT * 0.03));
    float spot = smoothstep(0.62, 0.72, fbm(q * 2.2 + 31.0));
    vec3 hot = vec3(9.0, 7.4, 5.2) * (0.38 + 0.62 * pow(mu, 0.6));
    return hot * (0.78 + 0.44 * g) * (1.0 - 0.55 * spot);
  }
  // The corona: a tight glow, and streamers that reach out along the field.
  float h = r - R;
  float st = fbm(dir * 2.6 + vec2(r * 0.9, uT * 0.015));
  st = pow(smoothstep(0.35, 0.8, st), 1.6);
  vec3 col = vec3(1.0, 0.8, 0.55);
  return c + col * (0.38 * exp(-h * 34.0) + 0.12 * st * exp(-h * 16.0) * smoothstep(0.0, 0.01, h) + 0.003 * R / r);
}
// The coma: a green gas hood on the sunward side, two turning jets, a sharp nucleus.
vec3 coma(vec2 p, vec4 k, float i) {
  vec2 q = p - k.xy;
  float d = length(q), a = k.z, w = k.w;
  vec2 sunward = -normalize(k.xy);
  vec2 dq = q / max(d, 1e-5);
  float face = dot(dq, sunward);
  vec3 c = vec3(0.25, 0.9, 0.5) * a * 0.32 * exp(-d * 85.0 / (0.6 + a * 0.4)) * (1.0 + 0.7 * face) * w;
  // The jets swing as the nucleus turns.
  for (int j = 0; j < 2; j++) {
    float ang = j == 0 ? 0.55 * sin(uT * 1.3 + i) : -0.5 + 0.35 * sin(uT * 0.9 + i * 2.0);
    vec2 jd = vec2(sunward.x * cos(ang) - sunward.y * sin(ang), sunward.x * sin(ang) + sunward.y * cos(ang));
    float off = 1.0 - dot(dq, jd);
    c += vec3(0.85, 0.95, 1.0) * a * 0.5 * exp(-off * 60.0) * exp(-d * 70.0) * smoothstep(0.0, 0.006, d) * w;
  }
  c += vec3(1.0, 0.95, 0.85) * (0.8 + a) * exp(-d * d * 60000.0 / w) * w;
  c += vec3(1.0) * (2.0 + 3.0 * a) * exp(-d * d * 900000.0 / w) * w;
  return c;
}
void main() {
  vec2 p = (vUv * 2.0 - 1.0) * uHalf;
  vec3 c = vec3(0.0012, 0.0014, 0.0024) + stars(p);
  c = sun(p, c);
  for (int i = 0; i < ${MAX_COMA}; i++) {
    if (uComa[i].w <= 0.0) continue;
    c += coma(p, uComa[i], float(i));
  }
  o = vec4(c, 1.0);
}`;

// A streak per particle: a quad along its motion with a soft round profile.
const PT_VS = `#version 300 es
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec2 aVel;
layout(location = 2) in vec4 aCol;
uniform vec2 uHalf;
uniform float uPx, uGain;
out vec2 vQ;
out vec3 vCol;
out float vLen, vW;
void main() {
  vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  float w = aCol.w, ww = max(w, 1.2 / uPx);
  float L = length(aVel);
  vec2 d = L > 1e-6 ? aVel / L : vec2(1.0, 0.0), n = vec2(-d.y, d.x);
  float hl = L * 0.5 + ww * 2.0;
  vec2 p = aPos - aVel * 0.5 + d * c.x * hl + n * c.y * ww * 2.0;
  gl_Position = vec4(p / uHalf, 0.0, 1.0);
  vQ = vec2(c.x * hl, c.y * ww * 2.0);
  vLen = L * 0.5;
  vW = ww;
  // A stretched or widened streak keeps the light of the round point.
  vCol = aCol.rgb * uGain * (w / ww) * (w / ww) * ww / (ww + L * 0.6);
}`;
const PT_FS = `#version 300 es
precision highp float;
in vec2 vQ;
in vec3 vCol;
in float vLen, vW;
out vec4 o;
void main() {
  float dx = max(abs(vQ.x) - vLen, 0.0);
  float e = (dx * dx + vQ.y * vQ.y) / (vW * vW);
  o = vec4(vCol * exp(-e * 1.6), 1.0);
}`;

// Scales the last tail frame: it fades over the tail's time.
const FADE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uSrc;
uniform float uK;
void main() { o = vec4(texture(uSrc, vUv).rgb * uK, 1.0); }`;

const FINAL_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uHdr, uTail, uBloom;
uniform float uBloomK, uFrame;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 c = texture(uHdr, vUv).rgb + texture(uTail, vUv).rgb + texture(uBloom, vUv).rgb * uBloomK;
  // A soft shoulder keeps the sun white and the tails coloured.
  c = 1.0 - exp(-c * 1.1);
  c = pow(c, vec3(1.0 / 2.2));
  c += (hash(gl_FragCoord.xy + uFrame) - 0.5) / 255.0;
  o = vec4(c, 1.0);
}`;

export interface FrameState {
  comets: Comet[]; act: number[]; pool: Pool; frameNo: number; bloomLevels: number;
  // Seconds since the last frame; 0 redraws without a fade.
  dt: number; t: number;
  // GPU safety: the most streaks this frame may draw.
  maxStreaks: number;
}

// The tail fades with this time constant, in seconds.
const TAIL_TAU = 0.07;
// Streak length as seconds of motion, per kind.
const STREAK_ION = 0.035, STREAK_DUST = 0.06;
const ION_C = [0.2, 0.42, 1.35], STREAM_C = [1.0, 0.7, 0.42];
// Big grains glow yellow-orange; fine grains glow whiter.
const BIG_C = [1.0, 0.7, 0.4], FINE_C = [1.0, 0.92, 0.82];

export async function makeRenderer(gl: WebGL2RenderingContext) {
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('no float targets');
  const P = await linked(gl, {
    sky: program(gl, TRI_VS, SKY_FS),
    pts: program(gl, PT_VS, PT_FS),
    fade: program(gl, TRI_VS, FADE_FS),
    final: program(gl, TRI_VS, FINAL_FS),
  });
  const empty = gl.createVertexArray();
  const bloom = bloomChain(gl, { max: 6 });

  // One instance per particle: x, y, streak x, streak y, r, g, b, half width.
  const STRIDE = 8;
  let cpu = new Float32Array(0);
  const vao = gl.createVertexArray(), buf = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  [[0, 2, 0], [1, 2, 8], [2, 4, 16]].forEach(([loc, size, off]) => {
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, STRIDE * 4, off);
    gl.vertexAttribDivisor(loc, 1);
  });
  gl.bindVertexArray(null);

  let W = 2, H = 2, hdr: Target | null = null, tails: Target[] = [];
  // Half the view in world units on each axis.
  const half = [1, 1];
  function resize(w: number, h: number) {
    W = Math.max(2, w); H = Math.max(2, h);
    gl.canvas.width = W; gl.canvas.height = H;
    const m = Math.min(W, H);
    half[0] = W / m; half[1] = H / m;
    free(gl, hdr);
    tails.forEach(t => free(gl, t));
    hdr = target(gl, W, H);
    tails = [target(gl, W, H, { clear: true }), target(gl, W, H, { clear: true })];
  }

  // Fills the instance buffer from the pool.
  function pack(p: Pool): number {
    if (cpu.length < p.n * STRIDE) cpu = new Float32Array(p.x.length * STRIDE);
    for (let i = 0; i < p.n; i++) {
      const u = p.age[i] / p.life[i], k = p.kind[i], o = i * STRIDE;
      // A quick rise, then a long fade.
      const f = Math.min(1, p.age[i] * 12) * (k === ION ? (1 - u) ** 1.3 : (1 - u) ** 1.5);
      let col = STREAM_C, b = 0.035, w = 0.006, st = STREAK_DUST;
      if (k === ION) { col = ION_C; b = 0.05; w = 0.007; st = STREAK_ION; }
      else if (k === DUST) {
        // beta runs from big grains (0.04) to fine ones (0.54).
        const g = Math.min(1, (p.beta[i] - 0.04) / 0.5);
        col = [BIG_C[0] + (FINE_C[0] - BIG_C[0]) * g, BIG_C[1] + (FINE_C[1] - BIG_C[1]) * g, BIG_C[2] + (FINE_C[2] - BIG_C[2]) * g];
        b = 0.05; w = 0.011 - 0.005 * g;
      }
      b *= p.lum[i] * f;
      cpu[o] = p.x[i]; cpu[o + 1] = p.y[i];
      cpu[o + 2] = p.vx[i] * st; cpu[o + 3] = p.vy[i] * st;
      cpu[o + 4] = col[0] * b; cpu[o + 5] = col[1] * b; cpu[o + 6] = col[2] * b;
      cpu[o + 7] = w;
    }
    return p.n;
  }

  function frame(s: FrameState) {
    if (!hdr || tails.length < 2) return;
    // The tail: last frame faded, then this frame's streaks.
    // The gain keeps a steady tail as bright as one frame of streaks.
    const keep = s.dt > 0 ? Math.exp(-s.dt / TAIL_TAU) : 0;
    const [src, dst] = tails;
    const fade = P.fade;
    gl.useProgram(fade.p);
    gl.disable(gl.BLEND);
    bind(gl, fade, 'uSrc', 0, src);
    gl.uniform1f(fade.u.uK, keep);
    tri(gl, dst, empty);
    const n = pack(s.pool);
    if (n > 0) {
      const pt = P.pts;
      gl.useProgram(pt.p);
      gl.uniform2f(pt.u.uHalf, half[0], half[1]);
      // World units to device pixels.
      gl.uniform1f(pt.u.uPx, Math.min(W, H) / 2);
      gl.uniform1f(pt.u.uGain, 1 - keep);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, cpu.subarray(0, n * STRIDE), gl.STREAM_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.min(n, s.maxStreaks));
      gl.disable(gl.BLEND);
    }
    tails = [dst, src];

    const sky = P.sky;
    gl.useProgram(sky.p);
    gl.uniform2f(sky.u.uHalf, half[0], half[1]);
    gl.uniform1f(sky.u.uSunR, SUN_R);
    gl.uniform1f(sky.u.uT, s.t);
    const coma = new Float32Array(MAX_COMA * 4);
    s.comets.slice(0, MAX_COMA).forEach((c, i) => {
      coma.set([c.x, c.y, s.act[i] ?? 0, c.scale * Math.min(1, c.left / 2)], i * 4);
    });
    gl.uniform4fv(sky.u.uComa, coma);
    tri(gl, hdr, empty);

    // Bloom reads the sky only: the sun and the comas glow, the streaks stay crisp.
    const bt = bloom.render(hdr.tex, W, H, { threshold: 1.0, knee: 0.6, cap: 16, levels: s.bloomLevels });
    const o = P.final;
    gl.useProgram(o.p);
    gl.bindVertexArray(empty);
    bind(gl, o, 'uHdr', 0, hdr);
    bind(gl, o, 'uBloom', 1, bt);
    bind(gl, o, 'uTail', 2, dst);
    gl.uniform1f(o.u.uBloomK, 0.22);
    gl.uniform1f(o.u.uFrame, s.frameNo % 64);
    tri(gl, null, empty);
  }

  // Stage pixels to world units, for the pointer.
  const toWorld = (x: number, y: number, cssW: number, cssH: number) =>
    [(x / cssW * 2 - 1) * half[0], (1 - y / cssH * 2) * half[1]];

  return { resize, frame, toWorld, half };
}
