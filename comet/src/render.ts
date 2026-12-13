// Comet tail renderer: raw WebGL2.
// SKY draws the stars, the sun and each coma into a float target.
// The particles add on top as soft points; bloom and a tone curve finish.
import { TRI_VS, program, linked, target, free, bind, tri } from '../../shared/gl.js';
import { bloomChain } from '../../shared/glow.js';
import type { Target } from '../../shared/gl.js';
import { DUST, ION, SUN_R } from './sim.ts';
import type { Comet, Pool } from './sim.ts';

// The most comets the sky pass draws a coma for.
export const MAX_COMA = 6;

const SKY_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform vec2 uHalf;
uniform float uSunR, uT;
uniform vec4 uComa[${MAX_COMA}];
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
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
void main() {
  vec2 p = (vUv * 2.0 - 1.0) * uHalf;
  vec3 c = vec3(0.0012, 0.0014, 0.0024) + stars(p);
  float r = length(p);
  // The sun: a limb-darkened disc in a warm corona.
  float mu = sqrt(max(0.0, 1.0 - (r * r) / (uSunR * uSunR)));
  vec3 disc = vec3(9.0, 7.6, 5.6) * (0.45 + 0.55 * mu);
  c = r < uSunR ? disc : c + vec3(1.0, 0.75, 0.45) * (0.35 * exp(-(r - uSunR) * 30.0) + 0.004 * uSunR / r);
  // Each coma: a green glow of gas round a white point.
  for (int i = 0; i < ${MAX_COMA}; i++) {
    vec4 k = uComa[i];
    if (k.w <= 0.0) continue;
    float d = length(p - k.xy);
    float a = k.z;
    c += vec3(0.25, 0.85, 0.5) * a * 0.35 * exp(-d * 90.0 / (0.6 + a * 0.4)) * k.w;
    c += vec3(1.0, 0.95, 0.85) * (0.6 + a) * exp(-d * d * 60000.0 / k.w) * k.w;
  }
  o = vec4(c, 1.0);
}`;

const PT_VS = `#version 300 es
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec4 aCol;
uniform vec2 uHalf;
uniform float uPx;
out vec3 vCol;
void main() {
  gl_Position = vec4(aPos / uHalf, 0.0, 1.0);
  gl_PointSize = max(1.5, aCol.w * uPx);
  // A point smaller than its size floor keeps its total light.
  float k = aCol.w * uPx / gl_PointSize;
  vCol = aCol.rgb * k * k;
}`;
const PT_FS = `#version 300 es
precision highp float;
in vec3 vCol;
out vec4 o;
void main() {
  vec2 d = gl_PointCoord * 2.0 - 1.0;
  o = vec4(vCol * exp(-dot(d, d) * 3.0), 1.0);
}`;

const FINAL_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uHdr, uBloom;
uniform float uBloomK, uFrame;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 c = texture(uHdr, vUv).rgb + texture(uBloom, vUv).rgb * uBloomK;
  // A soft shoulder keeps the sun white and the tails coloured.
  c = 1.0 - exp(-c * 1.1);
  c = pow(c, vec3(1.0 / 2.2));
  c += (hash(gl_FragCoord.xy + uFrame) - 0.5) / 255.0;
  o = vec4(c, 1.0);
}`;

export interface FrameState {
  comets: Comet[]; act: number[]; pool: Pool; frameNo: number; bloomLevels: number;
}

// Each particle's colour by kind; brightness comes from its luminance and age.
const DUST_C = [1.0, 0.82, 0.62], ION_C = [0.22, 0.45, 1.35], STREAM_C = [0.9, 0.75, 0.6];

export async function makeRenderer(gl: WebGL2RenderingContext) {
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('no float targets');
  const P = await linked(gl, {
    sky: program(gl, TRI_VS, SKY_FS),
    pts: program(gl, PT_VS, PT_FS),
    final: program(gl, TRI_VS, FINAL_FS),
  });
  const empty = gl.createVertexArray();
  const bloom = bloomChain(gl, { max: 6 });

  // One interleaved buffer: x, y, r, g, b, size.
  const STRIDE = 6;
  let cpu = new Float32Array(0);
  const vao = gl.createVertexArray(), buf = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, STRIDE * 4, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, STRIDE * 4, 8);
  gl.bindVertexArray(null);

  let W = 2, H = 2, hdr: Target | null = null;
  // Half the view in world units on each axis.
  const half = [1, 1];
  function resize(w: number, h: number) {
    W = Math.max(2, w); H = Math.max(2, h);
    gl.canvas.width = W; gl.canvas.height = H;
    const m = Math.min(W, H);
    half[0] = W / m; half[1] = H / m;
    free(gl, hdr);
    hdr = target(gl, W, H);
  }

  // Fills the point buffer from the pool.
  function pack(p: Pool): number {
    if (cpu.length < p.n * STRIDE) cpu = new Float32Array(p.x.length * STRIDE);
    for (let i = 0; i < p.n; i++) {
      const u = p.age[i] / p.life[i], k = p.kind[i], o = i * STRIDE;
      // A quick rise, then a long fade.
      const f = Math.min(1, p.age[i] * 12) * (k === ION ? 1 - u : (1 - u) ** 1.5);
      const col = k === DUST ? DUST_C : k === ION ? ION_C : STREAM_C;
      const b = p.lum[i] * f * (k === ION ? 0.05 : k === DUST ? 0.06 : 0.03);
      cpu[o] = p.x[i]; cpu[o + 1] = p.y[i];
      cpu[o + 2] = col[0] * b; cpu[o + 3] = col[1] * b; cpu[o + 4] = col[2] * b;
      cpu[o + 5] = k === ION ? 0.03 : k === DUST ? 0.028 : 0.012;
    }
    return p.n;
  }

  function frame(s: FrameState) {
    if (!hdr) return;
    const sky = P.sky;
    gl.useProgram(sky.p);
    gl.disable(gl.BLEND);
    gl.uniform2f(sky.u.uHalf, half[0], half[1]);
    gl.uniform1f(sky.u.uSunR, SUN_R);
    const coma = new Float32Array(MAX_COMA * 4);
    s.comets.slice(0, MAX_COMA).forEach((c, i) => {
      coma.set([c.x, c.y, s.act[i] ?? 0, c.scale * Math.min(1, c.left / 2)], i * 4);
    });
    gl.uniform4fv(sky.u.uComa, coma);
    tri(gl, hdr, empty);

    const n = pack(s.pool);
    if (n > 0) {
      const pt = P.pts;
      gl.useProgram(pt.p);
      gl.uniform2f(pt.u.uHalf, half[0], half[1]);
      // World units to device pixels.
      gl.uniform1f(pt.u.uPx, Math.min(W, H) / 2);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, cpu.subarray(0, n * STRIDE), gl.STREAM_DRAW);
      gl.drawArrays(gl.POINTS, 0, n);
      gl.disable(gl.BLEND);
    }

    const bt = bloom.render(hdr.tex, W, H, { threshold: 1.0, knee: 0.6, cap: 16, levels: s.bloomLevels });
    const o = P.final;
    gl.useProgram(o.p);
    gl.bindVertexArray(empty);
    bind(gl, o, 'uHdr', 0, hdr);
    bind(gl, o, 'uBloom', 1, bt);
    gl.uniform1f(o.u.uBloomK, 0.22);
    gl.uniform1f(o.u.uFrame, s.frameNo % 64);
    tri(gl, null, empty);
  }

  // Stage pixels to world units, for the pointer.
  const toWorld = (x: number, y: number, cssW: number, cssH: number) =>
    [(x / cssW * 2 - 1) * half[0], (1 - y / cssH * 2) * half[1]];

  return { resize, frame, toWorld, half };
}
