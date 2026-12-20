// Grade on raw WebGL2: scene light in a float texture, through exposure and the table, to the screen.
// grade-fx.ts holds the knobs, gradelut.ts the table. It never imports three.js.
// A three.js host draws its scene into a linear half-float target and hands over that texture.
//
// Use:
//   const grade = makeGrade(gl, { look: { curve: 7 } });
//   grade.set({ ev: 0.5 });                 // any time; a knob never relinks
//   grade.render(scene.tex, null);          // null is the screen; else a target from gl.js
//
// A toy with its own last pass saves this one: it pastes GRADE_GLSL in and calls grade.bind() first.
//   outC = vec4(grade(light, gl_FragCoord.xy), 1.0);
// render() leaves blending, depth, cull, scissor and stencil as it finds them, so a scissor cuts the picture.
// It changes the program, the vertex array, the framebuffer and the viewport.
// It leaves texture units 0 and 1 empty.
// A lost context kills it: make a new one.
import { gradeOn, type GradeLook } from './grade-fx.js';
import { CLIP_COLOURS, CLIP_HIGH, CLIP_LOW, FALSE_BANDS, LUMA } from './gradecheck.js';
import { LUT_B, LUT_FLOOR, LUT_K, makeGradeLut } from './gradelut.js';
import { TRI_VS, linked, program, tri } from './gl.js';

const num = (x: number) => { const s = x.toPrecision(9); return /[.e]/.test(s) ? s : `${s}.0`; };
const vec = (c: readonly number[]) => `vec3(${c.map(num).join(', ')})`;
/** The grade as GLSL ES 3.0: grade(light, pixel) gives sRGB. */
export const GRADE_GLSL = /* glsl */`
uniform highp sampler3D uGradeLut;
// The light's gain, the table's side (0 is no table), the dither and the overlay.
uniform highp vec4 uGrade;
vec3 gradeTap(ivec3 p) { return texelFetch(uGradeLut, p, 0).rgb; }
vec3 gradeRead(vec3 c) {
  vec3 p = clamp(log2(max(c, 0.0) + ${num(LUT_FLOOR)}) * ${num(LUT_K)} + ${num(LUT_B)}, 0.0, 1.0) * (uGrade.y - 1.0);
  vec3 i = min(floor(p), uGrade.y - 2.0), f = p - i;
  // The order of the fractions names the two corners between black and white.
  vec3 g = step(f.yzx, f.xyz), l = 1.0 - g, one = min(g, l.zxy), two = max(g, l.zxy);
  float hi = max(f.x, max(f.y, f.z)), lo = min(f.x, min(f.y, f.z)), mid = f.x + f.y + f.z - hi - lo;
  ivec3 at = ivec3(i);
  return gradeTap(at) * (1.0 - hi) + gradeTap(at + ivec3(one)) * (hi - mid) + gradeTap(at + ivec3(two)) * (mid - lo) + gradeTap(at + 1) * lo;
}
float gradeHash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// gradecheck.ts holds the bands.
vec3 gradeCheck(vec3 c) {
  float y = dot(c, ${vec(LUMA)}), hi = max(c.x, max(c.y, c.z)), lo = min(c.x, min(c.y, c.z));
  if (uGrade.w < 1.5) {
${FALSE_BANDS.map(([, a, b, c]) => `    if (y >= ${num(a)} && y < ${num(b)}) return ${vec(c)};`).join('\n')}
    return vec3(y);
  }
  if (lo >= ${num(CLIP_HIGH)}) return ${vec(CLIP_COLOURS.white)};
  if (hi < ${num(CLIP_LOW)}) return ${vec(CLIP_COLOURS.black)};
  if (hi >= ${num(CLIP_HIGH)}) return ${vec(CLIP_COLOURS.high)};
  if (lo < ${num(CLIP_LOW)}) return ${vec(CLIP_COLOURS.low)};
  return vec3(y);
}
vec3 grade(vec3 light, vec2 px) {
  vec3 c = light * uGrade.x;
  if (uGrade.y > 1.5) c = gradeRead(c);
  else { c = clamp(c, 0.0, 1.0); c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
  if (uGrade.w > 0.5) return gradeCheck(clamp(c, 0.0, 1.0));
  return clamp(clamp(c, 0.0, 1.0) + (gradeHash(px) - 0.5) * uGrade.z / 255.0, 0.0, 1.0);
}
`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D uSrc;
out vec4 o;
${GRADE_GLSL}
void main() { o = vec4(grade(texelFetch(uSrc, ivec2(gl_FragCoord.xy), 0).rgb, gl_FragCoord.xy), 1.0); }`;

export type Grade = {
  /** The look now set. */
  readonly look: GradeLook;
  /** True when a knob changes the picture. Off, a host that draws to the screen itself needs no render(). */
  readonly on: boolean;
  /** Resolves when the program and the full table stand; null when they do. */
  readonly ready: Promise<void> | null;
  set(next: Partial<GradeLook>): void;
  /** Grades RGBA half-float pixels on the CPU, for a scope: three sRGB numbers each, with no overlay or dither. */
  pixels(light: Uint16Array): Float32Array;
  /** Puts the table on a texture unit and sets GRADE_GLSL's uniforms on the program in use. */
  bind(u: Record<string, WebGLUniformLocation>, unit: number): void;
  /** Draws a linear texture of the same size into a target, or the screen. False until the program links. */
  render(src: WebGLTexture, dst: { fb: WebGLFramebuffer; w: number; h: number } | null): boolean;
  dispose(): void;
};

/** @param opts.changed Runs when the program or a better table stands, for a host that draws on change. */
export function makeGrade(gl: WebGL2RenderingContext, opts: { look?: Partial<GradeLook>; changed?: () => void } = {}): Grade {
  let up = false, dead = false, shown = -1;
  const lut = makeGradeLut(opts.look ?? {}, () => { if (!dead) opts.changed?.(); });
  const prog = program(gl, TRI_VS, FS), vao = gl.createVertexArray();
  const linking = linked(gl, { prog }).then(() => {
    if (dead) gl.deleteProgram(prog.p); else { up = true; opts.changed?.(); }
  });
  let tex: WebGLTexture | null = null, side = 0;
  const upload = () => {
    if (shown === lut.version) return;
    shown = lut.version;
    const t = lut.table;
    // An empty table still gives the sampler a 3D texture.
    const n = t?.n ?? 1, data = t?.data ?? new Uint16Array(4);
    if (n !== side) {
      gl.deleteTexture(tex);
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_3D, tex);
      gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA16F, n, n, n);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.NEAREST);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.CLAMP_TO_EDGE);
      side = n;
    }
    gl.bindTexture(gl.TEXTURE_3D, tex);
    // A host such as three.js leaves its own unpack state, and a 3D upload may not flip.
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    for (const k of [gl.UNPACK_ROW_LENGTH, gl.UNPACK_IMAGE_HEIGHT, gl.UNPACK_SKIP_PIXELS, gl.UNPACK_SKIP_ROWS, gl.UNPACK_SKIP_IMAGES]) gl.pixelStorei(k, 0);
    gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, n, n, n, gl.RGBA, gl.HALF_FLOAT, data);
  };
  const bind: Grade['bind'] = (u, unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    upload();
    gl.bindTexture(gl.TEXTURE_3D, tex);
    gl.uniform1i(u.uGradeLut, unit);
    gl.uniform4f(u.uGrade, 2 ** lut.look.ev, lut.table?.n ?? 0, lut.look.dither, lut.look.check);
  };
  return {
    get look() { return lut.look; },
    get on() { return gradeOn(lut.look); },
    get ready() { return Promise.all([linking, lut.ready]).then(() => {}); },
    set: lut.set,
    pixels: lut.pixels,
    bind,
    render(src, dst) {
      if (!up) return false;
      const was = [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.STENCIL_TEST].filter(k => gl.isEnabled(k));
      for (const k of was) gl.disable(k);
      gl.colorMask(true, true, true, true);
      gl.useProgram(prog.p);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, src);
      gl.bindSampler(0, null);
      gl.bindSampler(1, null);
      gl.uniform1i(prog.u.uSrc, 0);
      bind(prog.u, 1);
      tri(gl, dst, vao);
      gl.bindTexture(gl.TEXTURE_3D, null);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, null);
      for (const k of was) gl.enable(k);
      return true;
    },
    dispose() {
      dead = true;
      lut.dispose();
      if (up) gl.deleteProgram(prog.p);
      gl.deleteTexture(tex);
      gl.deleteVertexArray(vao);
    },
  };
}
