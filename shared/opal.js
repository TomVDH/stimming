// @ts-check
// Shared opal: play of colour from domains of ordered silica spheres.
// A part, not a whole look: the caller draws the stone, the light and the room.
// Opal turn is the reference. FX lab card: fxlab/?m=opal.
//
// Real opal: each domain is a lattice of spheres. It flashes one spectral colour
// when the light and the eye meet its lattice (Bragg), so a patch shifts as the stone tilts.
// The body tone sets the contrast: a dark body gives the most saturated flashes.
//
// Use, in the toy's fragment shader:
//   float opalRim(vec2 xy) { ... }   // 1 at the stone's centre, 0 at its outline; define it first
//   ${OPAL_GLSL}
//   vec3 c = opalInside(P, N, rd, lightDir, upDir, pixelWidth, keyGain);
// P is the hit on the stone's dome, N its normal, rd the view ray (all in the tray's frame).
// In JS:
//   const look = opalLook('black', 'opal');                 // a stone's numbers, plus the toy's row
//   const dom = opalDomains(look, (x, y, z) => insideStone);   // the data and the cells
//   const gl2 = opalGL(gl); gl2.upload(dom);                // once, and after a stone change
//   gl2.bind(prog, look);                                   // each frame, after useProgram
// Its Dev rows are DEV_ROWS.opal in devrows.js; the keys are the same as OPAL_DEFAULT.

import { bind } from './gl.js';
import { fxPreset } from './fx-presets.js';

/**
 * A stone's numbers: the shader's gains and the domain table's mix.
 * @typedef {Record<string, number>} OpalLook
 */

/**
 * One cell of the domain table, as the CPU sees it.
 * @typedef {object} OpalCell
 * @property {number} k  The layer.
 * @property {number} x
 * @property {number} y
 * @property {number} z
 * @property {[number, number, number]} n  The lattice normal.
 * @property {number} l0  The base wavelength, in nm.
 * @property {number} sig  The lobe width.
 * @property {number} g  The gain.
 * @property {number} area
 * @property {number} lobe
 * @property {boolean} armed
 */

/**
 * @typedef {object} OpalDomains
 * @property {Float32Array} a  Jitter x, jitter y, lattice normal x and y.
 * @property {Float32Array} b  Base wavelength, lobe width, gain, roll phase.
 * @property {OpalCell[]} cells
 */

// Cells on a side of one layer's grid. The grid centres on the stone.
export const OPAL_GRID = 16;
// The colour layers, top down: height in the stone and cell size.
export const OPAL_LAYERS = [
  { z: 0.29, s: 0.2 },
  { z: 0.215, s: 0.155 },
  { z: 0.145, s: 0.13 },
  { z: 0.075, s: 0.185 },
];
// Precious opal's refractive index.
export const N_OPAL = 1.45;

// Black opal, Opal turn's first look. Every stone starts from these and changes some.
export const OPAL_DEFAULT = {
  play: 1, pin: 1, width: 1, cell: 1, warp: 1, edge: 1, trans: 0.68,
  bodyR: 0.011, bodyG: 0.014, bodyB: 0.024, milk: 1, vein: 0, iron: 1,
  red: 0.34, green: 0.4, dead: 0.16,
};
export const OPAL_KEYS = Object.keys(OPAL_DEFAULT);

/**
 * The stones: a label and the numbers that differ from black opal.
 * @type {Record<string, { label: string, look: OpalLook }>}
 */
export const OPAL_STONES = {
  black: { label: 'Black opal', look: {} },
  // Ironstone with opal in veins: most of the stone is a dull brown matrix.
  boulder: { label: 'Boulder', look: { play: 1.1, pin: 0.5, vein: 0.9, bodyR: 0.02, bodyG: 0.016, bodyB: 0.014, milk: 0, red: 0.3, green: 0.45, dead: 0.12 } },
  // Orange-red and clear; the lattice is poor, so it flashes little.
  fire: { label: 'Fire opal', look: { play: 0.22, pin: 0.2, width: 1.6, cell: 1.5, trans: 0.95, bodyR: 0.55, bodyG: 0.12, bodyB: 0.012, milk: 0, red: 0.6, green: 0.34, dead: 0.4 } },
  // Clear and bright: the flashes sit in a pale body.
  crystal: { label: 'Crystal', look: { play: 1.2, pin: 1.3, width: 1.1, trans: 0.92, bodyR: 0.3, bodyG: 0.32, bodyB: 0.36, milk: 0.6, red: 0.3, dead: 0.32 } },
  // Honey or white body; big cells with crisp borders, a honeycomb of pastel flashes.
  ethiopian: { label: 'Ethiopian', look: { play: 0.9, pin: 0.3, width: 1.4, cell: 1.9, warp: 0.2, edge: 0.55, trans: 0.8, bodyR: 0.2, bodyG: 0.13, bodyB: 0.05, milk: 0.5, red: 0.28, green: 0.36, dead: 0.08 } },
};
export const OPAL_STONE_IDS = Object.keys(OPAL_STONES);

/**
 * A stone's full look. The toy's row in fx-presets.js lays over the stone.
 * @param {string} stone  A key of OPAL_STONES.
 * @param {string} [toy]  The toy's id, for its row in the central table.
 * @returns {OpalLook}
 */
export function opalLook(stone, toy) {
  return { ...OPAL_DEFAULT, ...(OPAL_STONES[stone] ?? OPAL_STONES.black).look, ...(toy ? fxPreset(toy, 'opal') : {}) };
}

/** @param {number} seed */
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Builds the two data textures' contents, OPAL_GRID wide and OPAL_GRID x layers tall.
 * A: jitter x, jitter y, lattice normal x, normal y.
 * B: base wavelength in nm, lobe width, gain, roll phase.
 * The same seed gives the same cells; the look moves the mix, not the places.
 * @param {OpalLook} look
 * @param {(x: number, y: number, z: number) => boolean} inside  True when a point lies in the stone.
 * @param {number} [seed]
 * @returns {OpalDomains}
 */
export function opalDomains(look, inside, seed = 23) {
  const r = mulberry(seed);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r());
  const G = OPAL_GRID, n = G * G * OPAL_LAYERS.length;
  const a = new Float32Array(n * 4), b = new Float32Array(n * 4);
  /** @type {OpalCell[]} */
  const cells = [];
  OPAL_LAYERS.forEach((L, k) => {
    const s = L.s * look.cell;
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const idx = (k * G + j) * G + i;
      const jx = 0.12 + 0.76 * r(), jy = 0.12 + 0.76 * r();
      // Lattices stack near the seam's axis; a few lean far.
      const th = 0.1 + Math.abs(gauss()) * 0.19 + (r() < 0.12 ? 0.12 * r() : 0);
      const ph = r() * 6.2832;
      const nx = Math.sin(th) * Math.cos(ph), ny = Math.sin(th) * Math.sin(ph);
      // The mix sets the stone's hue: red and green lead in black opal, blue fills.
      const u = r();
      const l0 = u < look.red ? 655 + 75 * r() : u < look.red + look.green ? 528 + 42 * r() : 462 + 40 * r();
      const sig = 0.012 + 0.03 * r();
      // Some cells are dead: potch with no order.
      const g = r() < look.dead ? 0.08 : 0.55 + 0.7 * r();
      a.set([jx, jy, nx, ny], idx * 4);
      b.set([l0, sig, g, r() * 40], idx * 4);
      const x = (i + jx - G / 2) * s, y = (j + jy - G / 2) * s;
      if (inside(x, y, L.z)) {
        cells.push({ k, x, y, z: L.z, n: [nx, ny, Math.sqrt(1 - nx * nx - ny * ny)], l0, sig, g, area: s * s, lobe: 0, armed: true });
      }
    }
  });
  return { a, b, cells };
}

/**
 * The GPU side: two data textures and the part's uniforms.
 * @param {WebGL2RenderingContext} gl
 */
export function opalGL(gl) {
  const mk = () => {
    const t = /** @type {WebGLTexture} */ (gl.createTexture());
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    return t;
  };
  const ta = mk(), tb = mk();
  const put = (/** @type {WebGLTexture} */ t, /** @type {Float32Array} */ arr) => {
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, OPAL_GRID, OPAL_GRID * OPAL_LAYERS.length, 0, gl.RGBA, gl.FLOAT, arr);
  };
  return {
    /** Sends a domain table to the GPU. Needs EXT_color_buffer_float or float textures. */
    upload(/** @type {OpalDomains} */ d) { put(ta, d.a); put(tb, d.b); },
    /**
     * Binds the textures and sets the uniforms of the program in use.
     * @param {import('./gl.js').Prog} p
     * @param {OpalLook} look
     * @param {number} [unit]  The first of the two texture units it takes.
     */
    bind(p, look, unit = 0) {
      bind(gl, p, 'uOpDomA', unit, ta);
      bind(gl, p, 'uOpDomB', unit + 1, tb);
      gl.uniform4fv(p.u.uOpLz, OPAL_LAYERS.map(L => L.z));
      gl.uniform4fv(p.u.uOpLs, OPAL_LAYERS.map(L => L.s * look.cell));
      gl.uniform4f(p.u.uOpP, look.play, look.pin, look.trans, look.vein);
      gl.uniform4f(p.u.uOpQ, look.width, look.warp, look.edge, look.milk);
      gl.uniform3f(p.u.uOpBody, look.bodyR, look.bodyG, look.bodyB);
      gl.uniform1f(p.u.uOpIron, look.iron);
      gl.uniform1i(p.u.uOpZero, 0);
    },
    free() { gl.deleteTexture(ta); gl.deleteTexture(tb); },
  };
}

// The caller defines float opalRim(vec2 xy) before this: 1 at the stone's centre, 0 at its outline.
export const OPAL_GLSL = /* glsl */`
uniform highp sampler2D uOpDomA, uOpDomB;
uniform vec4 uOpLz, uOpLs;
// uOpP: play, pinfire, layer transmission, vein cover. uOpQ: flash width, warp, border width, milk.
uniform vec4 uOpP, uOpQ;
uniform vec3 uOpBody;
uniform float uOpIron;
uniform int uOpZero;
const float OP_ETA = 1.0 / 1.45;
const float OP_SB2 = 0.045 * 0.045;
float opHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 opHash3(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
float opVn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(opHash(i), opHash(i + vec2(1, 0)), f.x), mix(opHash(i + vec2(0, 1)), opHash(i + vec2(1, 1)), f.x), f.y);
}

// A spectral colour in linear RGB, from its wavelength in nm.
vec3 opSpec(float l) {
  vec3 d = (vec3(l) - vec3(612.0, 542.0, 458.0)) / vec3(46.0, 36.0, 28.0);
  vec3 c = exp(-0.5 * d * d);
  // Violet keeps a touch of red.
  c.r += 0.22 * exp(-0.5 * pow((l - 418.0) / 18.0, 2.0));
  return c * vec3(1.05, 0.95, 1.25);
}

// One colour layer: a warped Voronoi of domains from the data texture.
vec3 opLayer(int k, vec2 q, float s, vec3 h, vec3 lin, vec3 ha, float pw, float key) {
  q += (vec2(opVn(q * 2.4 + float(k) * 5.1), opVn(q * 2.4 + 31.0 + float(k) * 3.7)) - 0.5) * 0.16 * uOpQ.y;
  q += (vec2(opVn(q * 9.0 + 3.0), opVn(q * 9.0 + 41.0)) - 0.5) * 0.05 * uOpQ.y;
  vec2 g = q / s + 8.0;
  ivec2 c0 = ivec2(floor(g)), best = c0;
  float d1 = 1e9, d2 = 1e9;
  vec4 a = vec4(0.5, 0.5, 0.0, 0.0);
  for (int j = -1; j <= 1 + uOpZero; j++) for (int i = -1; i <= 1; i++) {
    ivec2 c = c0 + ivec2(i, j);
    if (c.x < 0 || c.y < 0 || c.x > 15 || c.y > 15) continue;
    vec4 t = texelFetch(uOpDomA, ivec2(c.x, c.y + k * 16), 0);
    vec2 p = vec2(c) + t.xy - g;
    float d = dot(p, p);
    if (d < d1) { d2 = d1; d1 = d; best = c; a = t; }
    else if (d < d2) d2 = d;
  }
  vec4 b = texelFetch(uOpDomB, ivec2(best.x, best.y + k * 16), 0);
  vec3 n = vec3(a.zw, sqrt(max(0.0, 1.0 - dot(a.zw, a.zw))));
  // The lattice bends a little across a domain: the flash rolls over it.
  vec2 bend = vec2(opVn(q * 4.2 + b.w), opVn(q * 4.2 + b.w + 17.0)) - 0.5;
  bend += (vec2(opVn(q * 11.0 + b.w), opVn(q * 11.0 + b.w + 5.0)) - 0.5) * 0.35;
  n = normalize(n + vec3(bend * 0.2, 0.0));
  float sw = b.y * uOpQ.x;
  float se = sw * sw + OP_SB2;
  float lobe = exp(-(1.0 - dot(h, n)) / se);
  // The room's dim light from above gives each domain a faint glow.
  float amb = exp(-(1.0 - dot(ha, n)) / 0.03) * 0.012;
  float lam = b.x * abs(dot(lin, n));
  // Stacking faults: fine stripes across the lattice's lean.
  vec2 sd = a.zw + vec2(0.03, 0.02);
  float stripe = 0.9 + 0.1 * sin(dot(q, normalize(sd)) * 210.0 + b.w);
  // Borders between domains are thin and dull; deep layers have softer ones.
  float edge = smoothstep(0.0, (0.05 + 0.05 * float(k)) * uOpQ.z + pw * 2.0 / s, sqrt(d2) - sqrt(d1));
  return opSpec(lam) * (lobe * key * 0.55 + amb) * b.z * stripe * (0.35 + 0.65 * edge);
}

// Pinfire: small bright points, one in some cells of a fine grid.
vec3 opPins(vec2 q, float sc, float seed, vec3 h, vec3 lin, float pw, float key) {
  vec2 g = q / sc;
  vec2 c0 = floor(g);
  vec3 sum = vec3(0.0);
  for (int j = -1; j <= 1 + uOpZero; j++) for (int i = -1; i <= 1; i++) {
    vec2 c = c0 + vec2(float(i), float(j));
    vec3 r = opHash3(c + seed), u = opHash3(c + seed + 71.3);
    float d = length(g - c - 0.15 - 0.7 * r.xy) * sc;
    float rad = sc * (0.08 + 0.12 * r.z);
    float spot = smoothstep(rad + pw, rad * 0.25, d) * step(0.62, r.z);
    float th = 0.32 * sqrt(u.x), ph = 6.2832 * u.y;
    vec3 n = vec3(sin(th) * vec2(cos(ph), sin(ph)), cos(th));
    float lobe = exp(-(1.0 - dot(h, n)) / (0.0008 + OP_SB2));
    sum += opSpec((460.0 + 250.0 * u.z) * abs(dot(lin, n))) * lobe * lobe * spot;
  }
  return sum * key * uOpP.y;
}

// Inside the stone: the colour layers over the body. lt and ut point at the light and up.
vec3 opalInside(vec3 P, vec3 N, vec3 rd, vec3 lt, vec3 ut, float pw, float key) {
  vec3 din = refract(rd, N, OP_ETA);
  vec3 lin = refract(-lt, N, OP_ETA);
  float lit = dot(lin, lin) > 0.5 ? smoothstep(-0.05, 0.25, dot(N, lt)) : 0.0;
  vec3 h = normalize(-din - lin);
  vec3 ha = normalize(-din - refract(-ut, N, OP_ETA));
  // Where the opal shows: all of it, or only the veins of a matrix stone.
  float m = 1.0;
  if (uOpP.w > 0.0) {
    vec2 w = P.xy + (vec2(opVn(P.xy * 3.1), opVn(P.xy * 3.1 + 9.0)) - 0.5) * 0.35;
    float ridge = 1.0 - abs(2.0 * opVn(w * 1.7 + 7.0) - 1.0);
    m = smoothstep(uOpP.w - 0.05, uOpP.w + 0.05, ridge + 0.1);
  }
  vec3 col = vec3(0.0);
  float T = 1.0;
  for (int k = 0; k < 4 + uOpZero; k++) {
    float z = uOpLz[k];
    if (P.z <= z || din.z >= -0.05) continue;
    float t = (z - P.z) / din.z;
    vec3 x = P + din * t;
    float rim = opalRim(x.xy);
    if (rim <= 0.0) continue;
    vec3 c = opLayer(k, x.xy, uOpLs[k], h, lin, ha, pw * 1.45, key);
    // Colour thins out toward the rim of the seam.
    col += T * c * smoothstep(0.0, 0.18, rim) * lit;
    T *= uOpP.z * exp(-t * 0.5);
    if (k == 0 || k == 2) {
      float zp = z - 0.035;
      float tp = (zp - P.z) / din.z;
      vec3 xp = P + din * tp;
      col += T * opPins(xp.xy, k == 0 ? 0.034 : 0.026, float(k) * 13.7, h, lin, pw, key) * smoothstep(0.0, 0.2, rim) * lit;
    }
  }
  // The body: lit a little through the crown; a faint milk in the crown scatters blue.
  float ndl = max(dot(N, lt), 0.0);
  vec3 body = uOpBody * (0.25 + 0.9 * ndl * key * 0.12);
  body += vec3(0.004, 0.007, 0.012) * uOpQ.w * pow(1.0 - max(dot(-rd, N), 0.0), 2.0);
  // The matrix between the veins: dull ironstone with a fine grain.
  vec3 iron = vec3(0.12, 0.055, 0.022) * uOpIron * (0.6 + 0.8 * opVn(P.xy * 23.0)) * (0.25 + 0.9 * ndl * key * 0.12);
  return col * uOpP.x * m + mix(iron, body * T, m);
}
`;
