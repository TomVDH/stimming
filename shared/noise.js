// @ts-check
// Shared GLSL noise library for raw WebGL2 and three.js ShaderMaterial.
// Plan: docs/plans/shared-shaders.md (ns prefix, no uniforms or main).

/** Hoskins 0.1031 hashes matching Frost and the K2 reference copies. */
export const NOISE_HASH = /* glsl */`
float nsHash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}
float nsHash12(vec2 p) {
  vec3 q = fract(p.xyx * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float nsHash13(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
vec2 nsHash22(vec2 p) {
  vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
vec3 nsHash33(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}
`;

/** Value noise and 4-octave rotated value fBm (requires NOISE_HASH). */
export const NOISE_VALUE = /* glsl */`
float nsValue1(float x) {
  float i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(nsHash11(i), nsHash11(i + 1.0), f);
}
float nsValue2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = nsHash12(i);
  float b = nsHash12(i + vec2(1.0, 0.0));
  float c = nsHash12(i + vec2(0.0, 1.0));
  float d = nsHash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float nsValue3(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(
      mix(nsHash13(i + vec3(0.0, 0.0, 0.0)), nsHash13(i + vec3(1.0, 0.0, 0.0)), u.x),
      mix(nsHash13(i + vec3(0.0, 1.0, 0.0)), nsHash13(i + vec3(1.0, 1.0, 0.0)), u.x),
      u.y
    ),
    mix(
      mix(nsHash13(i + vec3(0.0, 0.0, 1.0)), nsHash13(i + vec3(1.0, 0.0, 1.0)), u.x),
      mix(nsHash13(i + vec3(0.0, 1.0, 1.0)), nsHash13(i + vec3(1.0, 1.0, 1.0)), u.x),
      u.y
    ),
    u.z
  );
}
float nsFbm2(vec2 p) {
  float s = 0.0, a = 0.5;
  mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    s += a * nsValue2(p);
    p = r * p * 2.03 + 17.1;
    a *= 0.5;
  }
  return s;
}
float nsFbm3(vec3 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) {
    s += a * nsValue3(p);
    p = p * 2.03 + vec3(17.1, 31.7, 11.3);
    a *= 0.5;
  }
  return s;
}
`;

/** Self-contained 2D and 3D simplex noise (Ashima / Gustavson) and fBm. */
export const NOISE_SIMPLEX = /* glsl */`
vec3 nsMod289_3(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 nsMod289_4(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 nsPerm3(vec3 x) { return nsMod289_3(((x * 34.0) + 10.0) * x); }
vec4 nsPerm4(vec4 x) { return nsMod289_4(((x * 34.0) + 10.0) * x); }
vec4 nsInvSqrt4(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float nsSimplex2(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = i - floor(i * (1.0 / 289.0)) * 289.0;
  vec3 p = nsPerm3(nsPerm3(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float nsSimplex3(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = nsMod289_3(i);
  vec4 p = nsPerm4(nsPerm4(nsPerm4(i.z + vec4(0.0, i1.z, i2.z, 1.0))
    + i.y + vec4(0.0, i1.y, i2.y, 1.0))
    + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = nsInvSqrt4(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;
  vec4 m = max(0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 105.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float nsSfbm2(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) {
    s += a * nsSimplex2(p);
    p = p * 2.02 + vec2(13.7, 29.3);
    a *= 0.5;
  }
  return s;
}

float nsSfbm3(vec3 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) {
    s += a * nsSimplex3(p);
    p = p * 2.02 + vec3(13.7, 29.3, 19.1);
    a *= 0.5;
  }
  return s;
}
`;

/** Complete GLSL noise library: hashes, value noise, simplex noise, and fBm. */
export const NOISE = `${NOISE_HASH}\n${NOISE_VALUE}\n${NOISE_SIMPLEX}`;

const ID_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
const numLit = (/** @type {number} */ x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));

/**
 * Generates a custom GLSL fBm function wrapping one of the ns* noise calls.
 * @param {string} name GLSL function name.
 * @param {string} [fn] Base noise function, e.g. 'nsValue2' or 'nsSimplex3'.
 * @param {{ octaves?: number, lacunarity?: number, gain?: number, dim?: 2 | 3 }} [opts]
 * @returns {string}
 */
export function nsFbmGlsl(name, fn = 'nsValue2', { octaves = 4, lacunarity = 2.0, gain = 0.5, dim = 2 } = {}) {
  if (!ID_RE.test(name)) throw new Error(`nsFbmGlsl: invalid name "${name}"`);
  if (!ID_RE.test(fn)) throw new Error(`nsFbmGlsl: invalid fn "${fn}"`);
  if (!Number.isInteger(octaves) || octaves < 1 || octaves > 12) throw new RangeError(`nsFbmGlsl: octaves ${octaves}`);
  if (!Number.isFinite(lacunarity) || lacunarity <= 0) throw new RangeError(`nsFbmGlsl: lacunarity ${lacunarity}`);
  if (!Number.isFinite(gain) || gain <= 0) throw new RangeError(`nsFbmGlsl: gain ${gain}`);
  if (dim !== 2 && dim !== 3) throw new RangeError(`nsFbmGlsl: dim ${dim}`);
  const vecT = `vec${dim}`;
  const shift = dim === 2 ? 'vec2(17.1, 31.7)' : 'vec3(17.1, 31.7, 11.3)';
  return `float ${name}(${vecT} p) {\n`
    + `  float s = 0.0, a = 0.5;\n`
    + `  for (int i = 0; i < ${octaves}; i++) {\n`
    + `    s += a * ${fn}(p);\n`
    + `    p = p * ${numLit(lacunarity)} + ${shift};\n`
    + `    a *= ${numLit(gain)};\n`
    + `  }\n`
    + `  return s;\n`
    + `}\n`;
}
