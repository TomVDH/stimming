// Load order: bar runs first.
import './bar.ts';
import { stage as mark } from '../../shared/stim.js';
import { stage, ui } from './bar.ts';

export const canvas = document.createElement('canvas');
stage.prepend(canvas);
const ctx = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false });
if (!ctx || !ctx.getExtension('EXT_color_buffer_float')) {
  stage.querySelector<HTMLElement>('.fail')!.hidden = false;
  ui.hideControls?.();
  mark('first-frame');
  throw new Error('Car wash needs WebGL 2 with float targets.');
}
export const gl = ctx;
// One full-screen triangle; the vertex shader makes it from the vertex id.
const VS = `#version 300 es
void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
// Links run on the driver's threads; linked() waits for them all.
const parallel = gl.getExtension('KHR_parallel_shader_compile');
// A program carries its name and a cached uniform lookup.
export type Prog = WebGLProgram & { label: string; u(n: string): WebGLUniformLocation | null };
const linking: Prog[] = [];
export function program(fs: string, name: string): Prog {
  const p = gl.createProgram() as Prog;
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]] satisfies [number, string][]) {
    const s = gl.createShader(type) as WebGLShader;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`${name}: ${gl.getShaderInfoLog(s)}`);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  p.label = name;
  linking.push(p);
  // Uniform locations are looked up once, on first use.
  const loc: Record<string, WebGLUniformLocation | null> = {};
  p.u = (n: string) => (n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(p, n)));
  return p;
}
// D3D11 takes seconds to link each scene pass: the page waits here, not frozen.
export async function linked() {
  if (parallel) while (linking.some(p => !gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR))) await new Promise(r => setTimeout(r, 50));
  for (const p of linking.splice(0)) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${p.label}: ${gl.getProgramInfoLog(p)}`);
}
// A half-float target; n attachments share one framebuffer.
// An exact target is full float, read texel by texel.
export type Target = { texs: WebGLTexture[]; fb: WebGLFramebuffer; w: number; h: number; tex: WebGLTexture; size(w: number, h: number): boolean };
export function target(n = 1, exact = false): Target {
  const texs: WebGLTexture[] = [], fb = gl.createFramebuffer();
  const filter = exact ? gl.NEAREST : gl.LINEAR;
  for (let i = 0; i < n; i++) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    texs.push(tex);
  }
  const t: Target = { texs, fb, w: 0, h: 0, tex: texs[0], size: (w, h) => {
    if (t.w === w && t.h === h) return false;
    t.w = w; t.h = h;
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    t.texs.forEach((tex, i) => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, exact ? gl.RGBA32F : gl.RGBA16F, w, h, 0, gl.RGBA, exact ? gl.FLOAT : gl.HALF_FLOAT, null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, tex, 0);
    });
    gl.drawBuffers(t.texs.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    return true;
  } };
  return t;
}
export function bindTex(unit: number, tex: WebGLTexture | null) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); }
export function run(p: Prog, t: Target | null, w?: number, h?: number) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null);
  gl.viewport(0, 0, w ?? t?.w ?? 0, h ?? t?.h ?? 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
