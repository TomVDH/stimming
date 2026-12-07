// Solar loop renderer: raw WebGL2, graded like film.
// Two light channels: red holds hot plasma, green holds cool plasma.
// Passes: the disk and corona, the strands (additive, optically thin), bloom, light rays, the final.
// The final pass bends the air at the limb, grades through the band's ramps and adds the lens.
import { TRI_VS, program, linked, target, free, bind, tri, to, uniforms, nextFrame } from '../../shared/gl.js';
import type { Prog, Target } from '../../shared/gl.js';
import { bloomChain } from '../../shared/glow.js';
import { idle } from '../../shared/stim.js';
import { R, BCRIT, STRIDE, MAX_STRANDS, NR, MAX_FLARES, STARS } from './sun.ts';
import type { StarSpec } from './sun.ts';
// The most CMEs in flight at once.
export const MAX_CME = 4;
import { TDE_STRIDE, MAX_TDE } from './tde.ts';
import { MAX_INFALL } from './infall.ts';
import { VOL_NOISE } from '../../shared/volnoise.js';
// Each simulated swirl particle draws as this many dots.
const SWIRL_COPIES = 6;
import { fluidPrograms, makeFluid } from './fluid.ts';
import type { FluidPrograms, FluidStep, FluidView } from './fluid.ts';
import { FLARE } from '../../shared/flare.js';

export interface RenderPost { mv: Float32Array | number[]; blur: number; blend: number; }
export interface RenderOptions { step?: () => void; star?: string; portrait?: boolean; fluid?: boolean; }
export interface RenderFrame {
  band: StarSpec;
  data: Float32Array;
  count: number;
  bloomLevels: number;
  bloomKnee?: number;
  bloomFall?: number;
  march?: number;
  frameNo: number;
  time: number;
  sc: number;
  dpr: number;
  dip?: number;
  lens: number;
  full: number;
  far: number;
  off: number;
  shimmer: number;
  volDens: number;
  volLight: number;
  corona: number;
  bend: number;
  volHold?: number;
  jet: number;
  pulse: number;
  flashW: number;
  post?: RenderPost | null;
  fluid?: (FluidView & { step: FluidStep }) | null;
  surfBake?: number;
  windBake?: number;
  gasBake?: number;
  riaf?: number;
  hot?: Float32Array;
  holeHold?: number;
  hit: Float32Array;
  hitCore?: number;
  swirlBuf?: Float32Array | null;
  swirlCount?: number;
  tdeBuf?: Float32Array | null;
  tdeCount?: number;
  veil?: Float32Array | null;
  deep?: number;
  helio?: number;
  warble?: number;
  farK?: number;
  deepK?: number;
  comp?: Float32Array | number[];
  crowd?: Float32Array | number[];
  gal?: Float32Array | number[];
  comp2?: Float32Array | number[];
  compR?: Float32Array | number[];
  rot: Float32Array;
  toSun: Float32Array;
  camM: Float32Array;
  view: Float32Array;
  centre: Float32Array;
  sway: Float32Array;
  regs: Float32Array;
  spots: Float32Array;
  fl: Float32Array;
  flB: Float32Array;
  sat: Float32Array;
  egg: Float32Array;
  dim: Float32Array;
  path: Float32Array;
  pathD: Float32Array;
  bodyA: Float32Array;
  bodyB: Float32Array;
  bodyK: Float32Array;
  ship?: Float32Array;
  ship2?: Float32Array;
  dot?: Float32Array;
  probe?: Float32Array;
  probe2?: Float32Array;
  beam: Float32Array;
  yso: Float32Array;
  lump: Float32Array;
  beat: Float32Array;
  cam: Float32Array;
  film: Float32Array;
  fx1: Float32Array;
  fx2: Float32Array;
  fx3: Float32Array;
  fx4: Float32Array;
  fx5: Float32Array;
  hole: Float32Array;
  holeV: Float32Array;
  holeQ: Float32Array;
  holeSky: Float32Array;
  holeF: Float32Array;
  ring: Float32Array;
  ring2: Float32Array;
  ring3: Float32Array;
  shell: Float32Array;
  pair: Float32Array;
  pair2: Float32Array;
  bow: Float32Array;
  bowC: Float32Array;
  lh: Float32Array;
  quake: Float32Array;
  ns: Float32Array;
  nsU: Float32Array;
  nsV: Float32Array;
  nsBend: Float32Array;
  bin: Float32Array;
  binD: Float32Array;
  binN: Float32Array;
  gas: Float32Array;
  cme: Float32Array;
  cme2: Float32Array;
  cmeW: Float32Array;
  sup: Float32Array;
  puff: Float32Array;
  puffW: number;
  clump: Float32Array;
  clump2: Float32Array;
  acc: Float32Array;
  acc2: Float32Array;
}
export type Renderer = Awaited<ReturnType<typeof makeRender>>;
interface ParticleGeo { vbo: WebGLBuffer | null; vao: WebGLVertexArrayObject | null; div: number; }
interface ProgEntry { q: Prog; ready: boolean; }

const HEAD = `#version 300 es
precision highp float;
`;
// Samples along each strand.
const NS = 56;
// Steps in the light ray march.
const RAY_N = 40;

/* ---------- colour ramps: two per star, hot then cool ---------- */
// Each stop is an sRGB colour and its place on the tone axis.
const LUTS: [string, number][][] = [
  // Sun: warm black, ember, amber, gold, white.
  [['000000', 0], ['0c0503', 0.08], ['2e1004', 0.22], ['7a2f06', 0.4], ['cf6a0c', 0.58], ['ffa22c', 0.74], ['ffd47a', 0.87], ['fff3d6', 0.96], ['ffffff', 1]],
  [['000000', 0], ['140402', 0.1], ['4a0e03', 0.28], ['a8300a', 0.48], ['f2661a', 0.66], ['ffa04a', 0.8], ['ffd9a8', 0.92], ['fff8f0', 1]],
  // Proxima: deep orange to a peach white; crimson prominences.
  [['000000', 0], ['120302', 0.1], ['3d0a03', 0.26], ['8a2205', 0.44], ['d64a0e', 0.62], ['ff8030', 0.78], ['ffc28a', 0.9], ['fff0e0', 1]],
  [['000000', 0], ['160104', 0.1], ['4c0410', 0.3], ['a00c1c', 0.5], ['e8302a', 0.68], ['ff7a62', 0.82], ['ffc8bc', 0.93], ['fff2ee', 1]],
  // Rigel: cold blue steel to white; lilac prominences.
  [['000000', 0], ['02060d', 0.1], ['0a1a33', 0.26], ['1f4a80', 0.44], ['5a8fd0', 0.62], ['a8ccf5', 0.78], ['e2f0ff', 0.9], ['ffffff', 1]],
  [['000000', 0], ['0a0710', 0.12], ['2a1f3d', 0.3], ['5e4e86', 0.5], ['9e93c8', 0.68], ['d8d2f0', 0.84], ['fbfaff', 1]],
  // Betelgeuse: rust, orange, a dusty peach.
  [['000000', 0], ['100302', 0.1], ['360b04', 0.26], ['7a1e06', 0.44], ['c2430c', 0.62], ['f07a2a', 0.78], ['ffbc7a', 0.9], ['fff0dc', 1]],
  [['000000', 0], ['120203', 0.1], ['3e0608', 0.3], ['8a1410', 0.5], ['d0401e', 0.68], ['f88a5a', 0.84], ['fff0e4', 1]],
  // VY Canis Majoris: blood red with brown shadows.
  [['000000', 0], ['0c0201', 0.1], ['2a0603', 0.28], ['5e1006', 0.46], ['a0240c', 0.64], ['d8501c', 0.8], ['ffa070', 0.92], ['ffe6d6', 1]],
  [['000000', 0], ['0e0304', 0.12], ['300a0c', 0.3], ['6a1a18', 0.5], ['a8402c', 0.68], ['e08050', 0.84], ['fff0e0', 1]],
  // Neutron star: electric blue to white; violet for cool light.
  [['000000', 0], ['03030c', 0.1], ['0e0f36', 0.26], ['2a2f8a', 0.44], ['5a6ff0', 0.62], ['a6b8ff', 0.78], ['e6ecff', 0.9], ['ffffff', 1]],
  [['000000', 0], ['0d0412', 0.12], ['32104a', 0.3], ['6a2a9a', 0.5], ['b070e0', 0.68], ['e8c8ff', 0.84], ['ffffff', 1]],
  // Sirius B: a white dwarf, cyan white.
  [['000000', 0], ['04080a', 0.1], ['10262c', 0.26], ['2f6470', 0.44], ['70b0bc', 0.62], ['b8e2ea', 0.78], ['ecfbff', 0.9], ['ffffff', 1]],
  [['000000', 0], ['08060e', 0.12], ['221c36', 0.3], ['4e4672', 0.5], ['9088b8', 0.68], ['d4d0ec', 0.84], ['ffffff', 1]],
  // Sirius: blue white, pale rose prominences.
  [['000000', 0], ['05070c', 0.1], ['141c30', 0.26], ['3a5078', 0.44], ['7e98c4', 0.62], ['c2d2f0', 0.78], ['f0f5ff', 0.9], ['ffffff', 1]],
  [['000000', 0], ['0e0608', 0.12], ['3a1a22', 0.3], ['7a4250', 0.5], ['c08a96', 0.68], ['ecd2d8', 0.84], ['ffffff', 1]],
  // Zeta Ophiuchi: violet blue to white; deep violet prominences.
  [['000000', 0], ['04030e', 0.1], ['10123c', 0.26], ['2c3696', 0.44], ['5c6ee6', 0.62], ['a4b2ff', 0.78], ['e4e8ff', 0.9], ['ffffff', 1]],
  [['000000', 0], ['0a0414', 0.12], ['281046', 0.3], ['563090', 0.5], ['9a74d4', 0.68], ['dccaf8', 0.84], ['ffffff', 1]],
  // Regulus: blue white; cool lilac.
  [['000000', 0], ['03070d', 0.1], ['0e2036', 0.26], ['2a5888', 0.44], ['6a9ed6', 0.62], ['b4d4f6', 0.78], ['eaf4ff', 0.9], ['ffffff', 1]],
  [['000000', 0], ['0a0810', 0.12], ['2c223c', 0.3], ['625482', 0.5], ['a698c8', 0.68], ['ded8f0', 0.84], ['ffffff', 1]],
  // Vega: near pure white, a breath of blue; pale blue prominences.
  [['000000', 0], ['06070a', 0.1], ['181c26', 0.26], ['46526a', 0.44], ['8e9cb8', 0.62], ['ccd6ea', 0.78], ['f4f7ff', 0.9], ['ffffff', 1]],
  [['000000', 0], ['06080e', 0.12], ['1c2438', 0.3], ['485a80', 0.5], ['8ea2c8', 0.68], ['d2dcf0', 0.84], ['ffffff', 1]],
  // Procyon: cream to white; salmon prominences.
  [['000000', 0], ['0a0805', 0.08], ['2a2010', 0.22], ['6e5426', 0.4], ['bc9a52', 0.58], ['ead08c', 0.74], ['fbeec6', 0.87], ['fffaee', 0.96], ['ffffff', 1]],
  [['000000', 0], ['120604', 0.1], ['40160c', 0.28], ['8c3e22', 0.48], ['d8784c', 0.66], ['f6ae88', 0.8], ['ffe0d0', 0.92], ['fff8f4', 1]],
  // Epsilon Eridani: deep orange; red orange prominences.
  [['000000', 0], ['0e0402', 0.1], ['361004', 0.24], ['80280a', 0.42], ['d05412', 0.6], ['fa8a36', 0.76], ['ffc68e', 0.89], ['fff2e4', 1]],
  [['000000', 0], ['140302', 0.1], ['460a04', 0.28], ['9c2408', 0.48], ['e8521c', 0.66], ['ff9058', 0.8], ['ffd0b4', 0.92], ['fff4ee', 1]],
  // Luhman 16: magenta brown, dim; deep wine.
  [['000000', 0], ['080204', 0.12], ['22080e', 0.3], ['4e1620', 0.48], ['82303a', 0.64], ['b45a5a', 0.78], ['e09a8e', 0.9], ['f8dcd2', 1]],
  [['000000', 0], ['0a0206', 0.12], ['260614', 0.3], ['54102a', 0.5], ['8a2a48', 0.68], ['c46a7e', 0.84], ['f4d0d8', 1]],
  // WISE 0855: dark maroon and slate; ice grey highlights.
  [['000000', 0], ['050304', 0.14], ['160c0e', 0.32], ['30191c', 0.5], ['54343a', 0.66], ['86686e', 0.8], ['c0b0b4', 0.92], ['ece6e8', 1]],
  [['000000', 0], ['040406', 0.14], ['121218', 0.32], ['2a2a36', 0.52], ['525466', 0.7], ['9496a8', 0.86], ['e2e4ec', 1]],
  // T Tauri: amber in dust; red prominences.
  [['000000', 0], ['0c0502', 0.08], ['2e1206', 0.22], ['72300c', 0.4], ['c46218', 0.58], ['f6982e', 0.74], ['ffcc80', 0.87], ['fff0d8', 0.96], ['ffffff', 1]],
  [['000000', 0], ['140302', 0.1], ['480c06', 0.28], ['a02810', 0.48], ['ec5a24', 0.66], ['ff9a62', 0.8], ['ffd6c0', 0.92], ['fff6f0', 1]],
  // Arcturus: orange giant; rose prominences.
  [['000000', 0], ['0e0502', 0.1], ['341406', 0.26], ['7a320e', 0.44], ['c66222', 0.62], ['f49a4a', 0.78], ['ffcc94', 0.9], ['fff2e2', 1]],
  [['000000', 0], ['120406', 0.1], ['3e0e16', 0.3], ['862a34', 0.5], ['cc5e60', 0.68], ['f4a09a', 0.84], ['fff0ee', 1]],
  // Sagittarius A*: blue-white, as gas far hotter than any star glows.
  // The EHT orange is false colour. The approaching side burns whiter.
  [['000000', 0], ['04050c', 0.1], ['111a36', 0.26], ['2c4282', 0.44], ['5f7cd0', 0.62], ['9bb2ff', 0.78], ['d8e2ff', 0.9], ['ffffff', 1]],
  [['000000', 0], ['06070c', 0.12], ['1c2236', 0.3], ['4c5878', 0.5], ['98a6c8', 0.68], ['dfe6f6', 0.84], ['ffffff', 1]],
  // Cygnus X-1: X-ray hot, lilac steel; the approaching side ice blue.
  [['000000', 0], ['06050c', 0.1], ['1a1836', 0.26], ['40467e', 0.44], ['7a88c8', 0.62], ['b8c4f2', 0.78], ['e8eeff', 0.9], ['ffffff', 1]],
  [['000000', 0], ['04080e', 0.12], ['10263c', 0.3], ['2c6a96', 0.5], ['70b4e0', 0.68], ['c4e8ff', 0.84], ['ffffff', 1]],
  // 3C 273: ember to amber white for the dust, the torus rim and the outer disc;
  // the hot inner disc, the clouds, the winds and the jet take the violet-white ramp.
  [['000000', 0], ['0c0402', 0.1], ['341006', 0.26], ['7a2e0e', 0.44], ['c8682a', 0.62], ['f4b070', 0.78], ['ffe6c4', 0.9], ['ffffff', 1]],
  [['000000', 0], ['08060e', 0.12], ['221a40', 0.3], ['56489a', 0.5], ['9c90dc', 0.68], ['dcd6fa', 0.84], ['ffffff', 1]],
  // WR 124: violet blue to white in its wind; the nebula glows hydrogen pink.
  [['000000', 0], ['05060e', 0.1], ['161c40', 0.26], ['3a4c9a', 0.44], ['7a8ee0', 0.6], ['bcc8ff', 0.74], ['eef1ff', 0.86], ['ffffff', 1]],
  [['000000', 0], ['0e0308', 0.12], ['3a0a22', 0.3], ['821e48', 0.5], ['d0507a', 0.68], ['f6a8c0', 0.84], ['fff0f4', 1]],
  // The Thorne-Zytkow object: deep crimson to a peach white where the core shows.
  [['000000', 0], ['0e0302', 0.1], ['300a04', 0.27], ['6c1a08', 0.45], ['b23a10', 0.62], ['e8702a', 0.78], ['ffb884', 0.9], ['fff2e6', 1]],
  [['000000', 0], ['120204', 0.1], ['3c0810', 0.3], ['801620', 0.5], ['c8402c', 0.68], ['f4906a', 0.84], ['fff0e6', 1]],
  // Fomalhaut: an A star, white with a breath of blue; its dust belt a warm grey glow.
  [['000000', 0], ['05070b', 0.1], ['161c28', 0.26], ['424e66', 0.44], ['8896b4', 0.62], ['c8d2e8', 0.78], ['f2f5ff', 0.9], ['ffffff', 1]],
  [['000000', 0], ['0a0806', 0.12], ['2a2420', 0.3], ['6a5e54', 0.5], ['b0a294', 0.68], ['e4dcd2', 0.84], ['fffaf4', 1]],
  // Beta Lyrae: a blue-white giant; the disc, the stream and the jets glow warm white.
  [['000000', 0], ['03070d', 0.1], ['0e2036', 0.26], ['2a5888', 0.44], ['6a9ed6', 0.62], ['b4d4f6', 0.78], ['eaf4ff', 0.9], ['ffffff', 1]],
  [['000000', 0], ['0c0806', 0.12], ['32241a', 0.3], ['7a5a40', 0.5], ['caa07a', 0.68], ['f2dcc0', 0.84], ['fffaf2', 1]],
  // Stephenson 2-18: oxblood, the coolest here; its brightest light stays a dull orange.
  [['000000', 0], ['0a0101', 0.1], ['220403', 0.28], ['4e0c05', 0.46], ['86180a', 0.64], ['c23a14', 0.8], ['f07a42', 0.92], ['ffcaa8', 1]],
  [['000000', 0], ['0c0203', 0.12], ['2a0709', 0.3], ['5a1412', 0.5], ['943222', 0.68], ['d0683e', 0.84], ['f8d8c4', 1]],
  // WOH G64: a dust-veiled glow, rust to amber gold; the torus burnt orange.
  [['000000', 0], ['0e0402', 0.1], ['341004', 0.26], ['782a06', 0.44], ['c45a12', 0.62], ['f09a2e', 0.78], ['ffd27a', 0.9], ['fff4d8', 1]],
  [['000000', 0], ['0e0402', 0.12], ['361204', 0.3], ['74300a', 0.5], ['b85818', 0.68], ['e89048', 0.84], ['fde2c0', 1]],
  // The quasi-star: a crimson envelope, the heart burning gold to white.
  [['000000', 0], ['100202', 0.1], ['3a0804', 0.26], ['821c08', 0.44], ['cc4a12', 0.6], ['f8922e', 0.75], ['ffd890', 0.88], ['fffaf0', 1]],
  [['000000', 0], ['100204', 0.12], ['3a0a12', 0.3], ['7a1e1c', 0.5], ['c04a30', 0.68], ['f09060', 0.84], ['fff0e4', 1]],
  // WR 140: a blue-white blaze; its soot shells glow warm cream.
  [['000000', 0], ['04060e', 0.1], ['121c3c', 0.26], ['32508e', 0.44], ['7092d8', 0.6], ['b6cbff', 0.74], ['ecf1ff', 0.86], ['ffffff', 1]],
  [['000000', 0], ['0a0804', 0.12], ['2a2412', 0.3], ['6a5a32', 0.5], ['b4a068', 0.68], ['e8dcae', 0.84], ['fffbea', 1]],
  // Mothra: a gold hypergiant; its blue supergiant partner takes the cool ramp.
  [['000000', 0], ['0e0802', 0.1], ['3a2006', 0.26], ['7e4a0c', 0.44], ['c88a1e', 0.62], ['f4c450', 0.78], ['ffe8a8', 0.9], ['fffaee', 1]],
  [['000000', 0], ['02060e', 0.12], ['0c2040', 0.3], ['2a5aa0', 0.5], ['6c9ce8', 0.68], ['b8d4ff', 0.84], ['f4f8ff', 1]],
  // Powehi: the EHT's ember ring, red to orange gold; the approaching side burns pale gold.
  [['000000', 0], ['0e0301', 0.1], ['3a0c02', 0.26], ['842806', 0.44], ['d0600e', 0.62], ['f8a030', 0.78], ['ffd88a', 0.9], ['fff6e0', 1]],
  [['000000', 0], ['0c0602', 0.12], ['36200a', 0.3], ['8a5a1c', 0.5], ['dca450', 0.68], ['fde2a4', 0.84], ['fffbf0', 1]],
  // R Leporis: soot filters out the blue; a drop of blood, never white.
  [['000000', 0], ['0a0001', 0.1], ['2a0105', 0.28], ['60030a', 0.46], ['9c0810', 0.62], ['d01212', 0.76], ['ee3018', 0.88], ['ff5e3c', 1]],
  [['000000', 0], ['080102', 0.12], ['1e0405', 0.3], ['44090a', 0.5], ['761612', 0.68], ['b0321e', 0.84], ['e0603e', 1]],
  // V1400 Centauri (J1407b): young orange K5 star; the 37+ rings glow warm amber-ivory.
  [['000000', 0], ['0e0502', 0.1], ['341404', 0.25], ['7c300a', 0.43], ['c85e16', 0.6], ['f4963c', 0.76], ['ffca8e', 0.89], ['fff2e4', 1]],
  [['000000', 0], ['0a0704', 0.12], ['2c2012', 0.3], ['6e5434', 0.5], ['b89664', 0.68], ['ecd4aa', 0.84], ['fff8ec', 1]],
];
const LUT_W = 256;
function lutPixels() {
  const px = new Uint8Array(LUT_W * LUTS.length * 4);
  LUTS.forEach((stops, row) => {
    const rgb = stops.map(([h, at]) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), at]);
    for (let i = 0; i < LUT_W; i++) {
      const x = i / (LUT_W - 1);
      let k = 1;
      while (k < rgb.length - 1 && rgb[k][3] < x) k++;
      const a = rgb[k - 1], b = rgb[k];
      let t = (x - a[3]) / Math.max(1e-6, b[3] - a[3]);
      // Smooth steps between stops: no kinks in the gradient.
      t = t * t * (3 - 2 * t);
      const o = (row * LUT_W + i) * 4;
      for (let c = 0; c < 3; c++) px[o + c] = Math.round(a[c] + (b[c] - a[c]) * t);
      px[o + 3] = 255;
    }
  });
  return px;
}

const NOISE = `
float h13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vn(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h13(i), h13(i + vec3(1, 0, 0)), f.x), mix(h13(i + vec3(0, 1, 0)), h13(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h13(i + vec3(0, 0, 1)), h13(i + vec3(1, 0, 1)), f.x), mix(h13(i + vec3(0, 1, 1)), h13(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
// Cell edges: 0 on the lanes between cells.
float cells(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  float d1 = 9.0, d2 = 9.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 g = vec3(x, y, z);
    vec3 o = vec3(h13(i + g), h13(i + g + 17.3), h13(i + g + 41.9));
    vec3 r = g + o - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return sqrt(d2) - sqrt(d1);
}
`;

/* ---------- a binary's stream: the tube along the path gravity traced ---------- */
// The tube at p round 12 path points; the bake and the live march share it.
const STREAM_TUBE = `
float tube(vec3 p, vec4 path[12]) {
  // A cheap bound: far from the line from the donor to the rim, nothing lies.
  vec3 a0 = path[0].xyz, ab0 = path[11].xyz - a0;
  vec3 d0 = p - a0 - ab0 * clamp(dot(p - a0, ab0) / dot(ab0, ab0), 0.0, 1.0);
  if (dot(d0, d0) > 1.2) return 0.0;
  float st = 0.0;
  for (int i = 0; i < 11; i++) {
    vec3 a = path[i].xyz, ab = path[i + 1].xyz - a;
    float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
    float w = mix(path[i].w, path[i + 1].w, t);
    vec3 dd = p - a - ab * t;
    st = max(st, exp(-dot(dd, dd) / (w * w)));
  }
  return st;
}`;
// The bake's texel: about 0.03 R; the box reaches 1.1 R past the path.
const SG_STEP = 0.03, SG_PAD = 1.1;
const GBAKE = `${HEAD}
uniform vec4 uPathD[12];
uniform vec3 uBox0, uBoxL, uRes;
uniform float uZ;
out vec4 o;
${STREAM_TUBE}
void main() { o = vec4(tube(uBox0 + uBoxL * vec3(gl_FragCoord.xy / uRes.xy, uZ), uPathD), 0.0, 0.0, 1.0); }`;

/* ---------- a pulsar's striped wind, baked in the spin frame ---------- */
// The sheet turns with the star, so in the spin frame it holds still.
// A 128 cube in half floats; radius r maps to r / (r + rl) along each direction.
// uWb: the light cylinder in R, the magnetic tilt.
const WB_N = 128;
const WBAKE = `${HEAD}
uniform vec2 uWb;
uniform float uZ;
out vec4 o;
void main() {
  vec3 u = vec3(gl_FragCoord.xy / ${WB_N}.0, uZ) * 2.0 - 1.0;
  float rho = length(u);
  if (rho >= 0.999 || rho < 1e-4) { o = vec4(0.0); return; }
  float rl = uWb.x, r3 = rl * rho / (1.0 - rho);
  vec3 xn = u / rho;
  float lat = asin(clamp(xn.z, -1.0, 1.0));
  float phi = atan(xn.y, xn.x);
  float latS = atan(-tan(uWb.y) * cos(phi + (r3 - rl) / rl));
  float d = (lat - latS) / (0.14 + 0.02 * r3);
  o = vec4(exp(-d * d) * smoothstep(rl * 0.85, rl * 1.4, r3) * pow(rl / r3, 1.6), 0.0, 0.0, 1.0);
}`;

/* ---------- the star surface's still fields, baked per star ---------- */
// Four fbm fields hang on the surface point alone: two warp axes, two filament fields.
// A 512 cube map in half floats holds them; the sky pass reads it.
const SB_N = 512;
const SBAKE = `${HEAD}
uniform int uFace;
uniform float uTexY;
out vec4 o;
${NOISE}
void main() {
  vec2 st = gl_FragCoord.xy / ${SB_N}.0 * 2.0 - 1.0;
  // The GL cube faces in order: +X, -X, +Y, -Y, +Z, -Z.
  vec3 d = uFace == 0 ? vec3(1.0, -st.y, -st.x) : uFace == 1 ? vec3(-1.0, -st.y, st.x)
         : uFace == 2 ? vec3(st.x, 1.0, st.y) : uFace == 3 ? vec3(st.x, -1.0, -st.y)
         : uFace == 4 ? vec3(st.x, -st.y, 1.0) : vec3(-st.x, -st.y, -1.0);
  vec3 q = normalize(d);
  vec3 wq = q * uTexY * 1.6;
  o = vec4(fbm(wq + 5.1), fbm(wq + 9.3), fbm(q * 5.0 + 3.1), fbm(q * 3.0 + 8.0));
}`;

/* ---------- a black hole: Event horizon's trace, seen from far away ---------- */
// Units: one Schwarzschild radius; the shadow's edge stands at R.
// Each pixel traces one ray backward, parallel to the others: a far observer.
// RK4 on x'' = -1.5 h^2 x / r^5, the bend of light near a Schwarzschild hole.
// The disc lies in y = 0 of the hole's frame, from the ISCO to ROUT.
// The quasar bakes' domains: radius from r0 to r1, height within y, d layers.
const QB = { r0: 23.4, r1: 39.8, y: 5.25, d: 32 }, QC = { r0: 8, r1: 28, y: 11, d: 48 };
// T Tauri's disk bake: from 1.2 to 6 radii, heights to 1.6 scale heights each way.
// k: the scale height at one radius, in R; it grows as x^1.25.
const YB = { x0: 1.2, x1: 6.0, h: 1.6, k: 0.11 };
const HOLE = `
const float BCRIT = ${BCRIT.toFixed(3)}, RIN = 3.0, ROUT = 20.0, REXIT = 40.0, SKYD = 40.0, TAU = 6.2831853;
// The swirl's cycle in seconds: the gas shears for one cycle, then a fresh copy fades in.
// The cycle starts later farther out, so no radius fades with all the others at once.
const float KCYC = 12.0;
// A tapped star's hit (stimming-csxs): tear point x and z, age in seconds, ring strength.
uniform vec4 uHit;
// The hit's core flash strength; reduced motion turns it off.
uniform float uHitCore;
// The hit's extra light at disc point q: a short core flash, then a ring that runs out.
float holeHit(vec2 q) {
  if (uHit.w <= 0.0) return 0.0;
  float d = length(q - uHit.xy), t = uHit.z;
  // The ring runs out at six radii a second and widens as it fades.
  float w = 0.5 + 0.6 * t;
  float ring = exp(-pow((d - 6.0 * t) / w, 2.0)) * exp(-t / 1.1);
  float core = exp(-0.5 * d * d) * exp(-t / 0.22);
  return uHit.w * (1.6 * ring + 4.0 * uHitCore * core);
}
// The view frame to the hole's frame: the star's turn, the disc's roll, then its tilt.
// uHole.x holds 1 plus the roll round the line of sight, in radians.
vec3 hFrame(vec3 v) {
  vec3 q = uToSun * v;
  float rc = cos(uHole.x - 1.0), rs = sin(uHole.x - 1.0);
  q.xy = vec2(rc * q.x + rs * q.y, -rs * q.x + rc * q.y);
  float c = cos(uHole.y), s = sin(uHole.y);
  return vec3(q.x, c * q.y + s * q.z, -s * q.y + c * q.z);
}
vec3 vFrame(vec3 q) {
  float c = cos(uHole.y), s = sin(uHole.y);
  vec3 p = vec3(q.x, c * q.y - s * q.z, s * q.y + c * q.z);
  float rc = cos(uHole.x - 1.0), rs = sin(uHole.x - 1.0);
  p.xy = vec2(rc * p.x - rs * p.y, rs * p.x + rc * p.y);
  return transpose(uToSun) * p;
}
// Gas light where a ray crosses the disc: hot, cool, and the cover.
// p: the crossing. v: the ray's backward direction.
vec3 holeDisc(vec3 p, vec3 v, out float a) {
  float r = length(p.xz);
  float phi = atan(p.z, p.x);
  // Kepler: the inner gas turns faster; streaks shear and reset unseen.
  float om = sqrt(0.5 / (r * r * r));
  // One shared cycle for every radius keeps the shear bounded, so no ripples build up.
  float ca = uTime / KCYC + 1.7 * log(r), fa = fract(ca), fb = fract(ca + 0.5);
  float wa = 1.0 - abs(2.0 * fa - 1.0);
  float pa = phi - om * KCYC * fa + 2.3 * floor(ca), pb = phi - om * KCYC * fb + 2.3 * floor(ca + 0.5) + 1.7;
  float lr = log(r) * 9.0;
  // Noise round a circle has no seam where the angle wraps.
  // Fine across the radius, long along the orbit: streaks.
  float ta = fbm(vec3(cos(pa) * 2.2, sin(pa) * 2.2, lr));
  float tb = fbm(vec3(cos(pb) * 2.2, sin(pb) * 2.2, lr + 5.3));
  float tur = mix(tb, ta, wa);
  float dens = mix(0.4, 1.45, smoothstep(0.3, 0.7, tur));
  // Temperature after Novikov and Thorne, softened at the ISCO.
  float q = RIN / r;
  float f = pow(q, 0.75) * pow(max(1.0 - 0.94 * sqrt(q), 0.0), 0.25) / 0.52;
  float I = pow(f, 3.2) * dens;
  a = smoothstep(ROUT, ROUT - 5.0, r) * smoothstep(RIN - 0.35, RIN + 0.25, r) * clamp(0.5 + 0.55 * dens, 0.0, 0.97);
  // The cool outer gas is thinner, so it never reads as dark blots.
  a *= mix(0.4, 1.0, smoothstep(ROUT - 1.0, RIN + 4.0, r));
  // The gas moves on circles; gravity and Doppler shift its light.
  float beta = sqrt(0.5 / max(r - 1.0, 0.2));
  vec3 ph = vec3(-p.z, 0.0, p.x) / r;
  float g = sqrt(max(1.0 - 1.0 / r, 0.0)) * sqrt(max(1.0 - beta * beta, 0.0)) / (1.0 + beta * dot(ph, v));
  float L = I * g * g * g * g * uHole.z * (1.0 + holeHit(p.xz));
  // Hot, approaching gas takes the cool ramp: bluer and whiter.
  float blue = smoothstep(0.7, 1.6, pow(f, 1.5) * g * uHole.w);
  return vec3(L * (1.0 - blue), L * blue, 0.0);
}
// Point stars on a far plane behind the hole, in two scales that cross-fade with the zoom.
// s: the plane point; fw: one pixel's footprint there, so a lensed star spreads and keeps its flux.
vec2 holeStars(vec2 s, float fw) {
  float px = uHoleSky.x;
  float lev = log2(px * 40.0) * 0.5;
  float k0 = floor(lev), wt = fract(lev);
  float s0 = 0.7 * px, sw = max(s0, fw * 0.55), k = s0 * s0 / (sw * sw);
  vec2 acc = vec2(0.0);
  for (int l = 0; l < 2; l++) {
    float kl = k0 + float(l);
    float cell = exp2(2.0 * kl);
    float fade = l == 0 ? 1.0 - wt : wt;
    vec2 c0 = floor(s / cell - 0.5);
    for (int i = 0; i < 4; i++) {
      vec2 cc = c0 + vec2(float(i & 1), float(i >> 1));
      if (h13(vec3(cc, kl)) > 0.3) continue;
      vec2 sp = (cc + vec2(h13(vec3(cc, kl + 17.0)), h13(vec3(cc, kl + 31.0)))) * cell;
      // Most stars are faint; a few are bright.
      float br = 0.03 + 0.25 * pow(h13(vec3(cc, kl + 53.0)), 4.0) + 2.5 * pow(h13(vec3(cc, kl + 71.0)), 40.0);
      vec2 d = s - sp;
      float e = br * fade * k * exp(-dot(d, d) / (2.0 * sw * sw));
      acc += vec2(e, e * h13(vec3(cc, kl + 89.0)));
    }
  }
  return acc;
}
// A quasar's jet along the hole's spin axis: the near jet and the counter-jet.
// b2: the screen point in Schwarzschild radii. The cone opens about 5 degrees.
// Knots sit at even steps of log distance, so each zoom shows some; they travel out.
vec2 holeJet(vec2 b2) {
  vec3 a = vFrame(vec3(0.0, 1.0, 0.0));
  float l2 = max(length(a.xy), 0.05);
  vec2 ax = a.xy / l2;
  float along = dot(b2, ax), side = b2.x * ax.y - b2.y * ax.x, across = abs(side);
  // The true distance along the axis; the projection shortens it by l2.
  float d = abs(along) / l2;
  float w = 0.35 + 0.08 * d;
  float core = exp(-pow(across / (w * 0.3), 2.0)), sheath = exp(-pow(across / w, 2.0));
  float ld = log(max(d, 1e-3));
  float knots = 0.35 + 2.2 * pow(0.5 + 0.5 * sin(ld * 7.0 - uTime * 0.35), 10.0);
  // Two helical strands wind round the column, as Kelvin-Helmholtz modes twist real jets.
  // A strand on the near side of the column shines brighter, so the twist reads in depth.
  float hel = 0.0;
  for (int k = 0; k < 2; k++) {
    float ph = ld * 9.0 - uTime * 0.6 + float(k) * 3.14159;
    float off = w * 0.55 * sin(ph);
    hel += exp(-pow((side - off) / (w * 0.13), 2.0)) * (0.45 + 0.55 * max(cos(ph), 0.0));
  }
  float grain = 0.7 + 0.6 * fbm(vec3(ld * 6.0 - uTime * 0.3, across / w * 2.0, 3.0));
  // It leaves the hole a few radii out and fades slowly, so it reaches past any frame.
  float L = uJet * (1.1 * core + 0.3 * sheath + 0.9 * hel) * knots * grain * smoothstep(2.0, 6.0, d) * pow(1.0 + d / 8.0, -0.7);
  // Beaming: the jet toward the eye shines; the counter-jet is a faint trace (Tom, 2026-12-07).
  bool near = along * a.z * sign(dot(a.xy, ax)) >= 0.0;
  return near ? vec2(L, 0.0) : vec2(0.0, L * 0.1);
}
/* ---------- the cloud layer round a hole (Tom, 2026-11-24) ---------- */
// After MisterPrada's singularity: a thick, puffy volume round the disc, lit from within.
// The march follows the bent ray, so the clouds bend with the lensing.
// A quasar adds a dusty torus with a hot inner rim, broad-line clouds and winds off the disc.
// uHoleV: on, cloud density, cloud light, the quasar layer's outer bound in Schwarzschild radii.
// uHoleQ: on, torus, clouds, winds.
uniform vec4 uHoleV, uHoleQ;
// 1 for a starved hole's hot flow: a thick, clear torus and no thin disc (Sagittarius A*).
uniform float uRiaf;
// A hot flow's flare: the hot spot's start angle, its orbit radius, its light; w unused.
uniform vec4 uHot;
// The march offset's frame step: 0 holds it still; the frame blend steps it.
uniform float uHoleJ;
uniform highp sampler3D uNoise3;
// The cloud bake: noise and its emboss in the disc's polar frame.
uniform highp sampler3D uHoleBake;
// Smooth texture noise: one texel is half a Schwarzschild radius at scale 1.
float hn(vec3 p) {
  vec3 x = p * 2.0, i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return texture(uNoise3, (i + f + 0.5) / 64.0).r;
}
float hn2(vec3 p) { return 0.65 * hn(p) + 0.35 * hn(p.zxy * 2.07 + 5.3); }
// The quasar's bakes, made once at load: the band's and the clouds' dust and self-shade.
// Each lies in its layer's own turning frame: angle, radius, height.
uniform highp sampler3D uBandBake, uBlrBake;
// The layers turn by rotating the lookup: whole turns per 9600 s clock wrap, so the wrap shows no jump.
// The band turns once in about 2.6 minutes; the clouds, inside it, once in about 73 s.
const float BAND_W = TAU * 61.0 / 9600.0, BLR_W = TAU * 131.0 / 9600.0;
// The cloud layer's reach: radii CB0 to CB1, heights to CREACH times the layer's height.
const float CB0 = 2.4, CB1 = 24.0, CREACH = 2.2;
// The layer's height: thin inside, flaring outward, as a disc does.
float holeH(float r) { return 0.3 + 0.06 * r; }
// A hot flow stands half as tall as its radius (Yuan and Narayan 2014).
float holeHt(float r) { return uRiaf > 0.5 ? 0.5 * max(r, 1.5) : holeH(r); }
// A cloud point in the hole's frame: emission (hot, cool) per unit length, and extinction.
// v: the ray's backward direction, for the Doppler shift.
vec2 holeCloud(vec3 p, vec3 v, out float ext) {
  ext = 0.0;
  float r = length(p.xz), R3 = length(p);
  if ((r < CB0 && uRiaf < 0.5) || r > CB1 || R3 < 1.05) return vec2(0.0);
  float H = holeHt(r);
  float phi = atan(p.z, p.x);
  // The clouds shear at the Kepler rate and reset unseen, as the disc's streaks do.
  float om = sqrt(0.5 / (r * r * r));
  float ca = uTime / KCYC + 1.7 * log(r), fa = fract(ca), fb = fract(ca + 0.5), wa = 1.0 - abs(2.0 * fa - 1.0);
  float pa = phi - om * KCYC * fa + 2.3 * floor(ca), pb = phi - om * KCYC * fb + 2.3 * floor(ca + 0.5) + 1.7;
  float rho = log(r / CB0) / log(CB1 / CB0);
  float zeta = clamp(p.y / (CREACH * H) * 0.5 + 0.5, 0.0, 1.0);
  vec2 n = mix(texture(uHoleBake, vec3(pb / TAU, rho, zeta)).rg, texture(uHoleBake, vec3(pa / TAU, rho, zeta)).rg, wa);
  if (uRiaf > 0.5) {
    // A hot flow: clear gas down to the horizon, brightest near the hole.
    // Its light falls steeply out; the redshift dims it at the horizon.
    // uHoleV.w scales the flow's reach; 18 is Sagittarius A*'s.
    float fo = uHoleV.w / 18.0;
    float rad = 0.2 * pow(max(R3, 1.2) / RIN, -3.5) * smoothstep(1.02, 1.6, R3) * smoothstep(14.0 * fo, 6.0 * fo, R3);
    float dr = exp(-pow(p.y / H, 2.0)) * (0.3 + 1.4 * n.x * n.x) * rad * uHoleV.y;
    // A flare: a hot spot rides the flow at the Kepler rate (GRAVITY 2018).
    // It stretches along its orbit and stays tight across it.
    float hs = 0.0;
    if (uHot.z > 0.0) {
      float ang = uHot.x + sqrt(0.5 / (uHot.y * uHot.y * uHot.y)) * uTime;
      vec3 tg = vec3(-sin(ang), 0.0, cos(ang));
      vec3 d = p - vec3(cos(ang), 0.0, sin(ang)) * uHot.y;
      float al = dot(d, tg);
      vec3 dp = d - al * tg;
      hs = uHot.z * exp(-dot(dp, dp) / 0.245 - al * al / 1.62);
    }
    if (dr + hs < 1e-4) return vec2(0.0);
    float qr = RIN / max(r, RIN);
    float fr = pow(qr, 0.75) * pow(max(1.0 - 0.94 * sqrt(qr), 0.0), 0.25) / 0.52;
    float br = sqrt(0.5 / max(r - 1.0, 0.5));
    vec3 phr = vec3(-p.z, 0.0, p.x) / max(r, 1e-3);
    float gr = sqrt(max(1.0 - 1.0 / R3, 0.0)) * sqrt(max(1.0 - br * br, 0.0)) / (1.0 + br * dot(phr, v));
    float bl = smoothstep(0.7, 1.6, pow(fr, 1.5) * gr * uHole.w);
    float lr = 1.4 * gr * gr * gr * uHole.z * uHoleV.z * (1.0 + holeHit(p.xz));
    // Thin gas: it glows through and hides little behind it.
    ext = dr * 0.12;
    // The hot spot burns whiter than the flow round it.
    float hb = max(bl, 0.6);
    return vec2(lr * (1.0 - bl), lr * bl) * dr + vec2(lr * (1.0 - hb), lr * hb) * hs;
  }
  // A puffy top: the cloud's surface rises and falls with the noise.
  float top = H * (0.45 + 1.3 * n.x);
  // A soft edge: light diffuses through the cloud's skin.
  float puff = smoothstep(top, top * 0.35, abs(p.y));
  float env = smoothstep(RIN - 0.5, RIN + 1.0, r) * smoothstep(ROUT + 3.0, ROUT - 3.0, r);
  // Strata: thin sheets stacked over the height, wavering with the noise.
  float strata = 0.3 + 1.4 * pow(0.5 + 0.5 * cos(p.y / H * 4.0 + 0.8 - n.x * 3.0), 2.0);
  float d = env * puff * strata * (0.2 + 1.8 * n.x * n.x) * uHoleV.y;
  if (d < 1e-4) return vec2(0.0);
  float q = RIN / max(r, RIN);
  float f = pow(q, 0.75) * pow(max(1.0 - 0.94 * sqrt(q), 0.0), 0.25) / 0.52;
  float beta = sqrt(0.5 / max(r - 1.0, 0.5));
  vec3 ph = vec3(-p.z, 0.0, p.x) / max(r, 1e-3);
  float g = sqrt(max(1.0 - 1.0 / R3, 0.0)) * sqrt(max(1.0 - beta * beta, 0.0)) / (1.0 + beta * dot(ph, v));
  float blue = smoothstep(0.7, 1.6, pow(f, 1.5) * g * uHole.w);
  // Faces toward the hole catch more of the inner disc's light; the light scatters on through.
  float lit = clamp(0.45 + 4.5 * n.y, 0.12, 2.2);
  // Depth: cloud lying between this point and the hole shades it.
  float rho2 = log(r * 0.9 / CB0) / log(CB1 / CB0), rho3 = log(r * 0.8 / CB0) / log(CB1 / CB0);
  float n2 = texture(uHoleBake, vec3(pa / TAU, rho2, zeta)).r, n3 = texture(uHoleBake, vec3(pa / TAU, rho3, zeta)).r;
  float shade = exp(-1.6 * uHoleV.y * (smoothstep(0.35, 0.8, n2) + 0.7 * smoothstep(0.35, 0.8, n3)));
  // Tops catch the light; the interior and the gaps between strata sit darker.
  float tops = 0.5 + 0.5 * smoothstep(0.0, top, abs(p.y));
  lit *= (0.25 + 0.75 * shade) * tops * (0.6 + 0.3 * strata);
  // Translucent gas: it glows through its depth and dims what lies behind only a little.
  float lum = 1.4 * pow(f, 2.2) * lit * g * g * g * uHole.z * uHoleV.z * (1.0 + holeHit(p.xz));
  ext = d * 0.75;
  return vec2(lum * (1.0 - blue), lum * blue) * d;
}
// The clouds along one step of the ray, from ta to tb, where the step lies in the layer.
// s0: the path length at x0. Samples sit on one grid along the whole ray, 0.15 apart,
// so no seam shows where the steps meet.
void holeCloudSeg(vec3 x0, vec3 x1, vec3 v0, vec3 v1, float ta, float tb, float segL, float s0, inout float hot, inout float cool, inout float tr) {
  float ra = length(mix(x0, x1, ta).xz), rb = length(mix(x0, x1, tb).xz);
  // A hot flow's light is gone past 14 radii: no samples out there.
  if (max(ra, rb) < (uRiaf > 0.5 ? 0.0 : CB0 - 1.0) || min(ra, rb) > (uRiaf > 0.5 ? 15.0 : CB1 + 1.0)) return;
  // The layer is tallest at the step's outer end: clip to that, so no cloud is cut.
  float hm = CREACH * holeHt(max(ra, rb));
  // The height runs straight along the step: clip the step to the layer.
  float y0 = mix(x0.y, x1.y, ta), y1 = mix(x0.y, x1.y, tb), dy = y1 - y0;
  if (min(y0, y1) > hm || max(y0, y1) < -hm) return;
  float a = ta, b = tb;
  if (abs(dy) > 1e-5) {
    float ua = (-hm - y0) / dy, ub = (hm - y0) / dy;
    float lo = max(0.0, min(ua, ub)), hi = min(1.0, max(ua, ub));
    if (hi <= lo) return;
    a = mix(ta, tb, lo);
    b = mix(ta, tb, hi);
  }
  // A hot flow is smooth and thick: half as many samples serve it.
  float HS = uRiaf > 0.5 ? 0.3 : 0.15;
  float sa = s0 + a * segL, sb = s0 + b * segL, ds = HS;
  float m = ceil(sa / HS - 0.5);
  for (int k = 0; k < 24; k++) {
    float sm = (m + float(k) + 0.5) * HS;
    if (sm >= sb) break;
    float t = (sm - s0) / segL;
    float ex;
    vec2 e = holeCloud(mix(x0, x1, t), normalize(mix(v0, v1, t)), ex);
    hot += tr * e.x * ds;
    cool += tr * e.y * ds;
    tr *= exp(-ex * ds);
    if (tr < 0.01) return;
  }
}
// A quasar's gas at a point in the hole's frame: emission (hot, cool) per unit length, and extinction.
// v: the ray's backward direction, for the Doppler shift.
vec2 holeVol(vec3 p, vec3 v, out float ext) {
  ext = 0.0;
  float r = length(p.xz), y = p.y, R3 = length(p);
  if (R3 < 1.05) return vec2(0.0);
  float phi = atan(p.z, p.x);
  // The disc's light at this radius, shifted as the disc's gas is: what lights the layer.
  float q = RIN / max(r, RIN);
  float f = pow(q, 0.75) * pow(max(1.0 - 0.94 * sqrt(q), 0.0), 0.25) / 0.52;
  float beta = sqrt(0.5 / max(r - 1.0, 0.5));
  vec3 ph = vec3(-p.z, 0.0, p.x) / max(r, 1e-3);
  float g = sqrt(max(1.0 - 1.0 / R3, 0.0)) * sqrt(max(1.0 - beta * beta, 0.0)) / (1.0 + beta * dot(ph, v));
  float blue = smoothstep(0.7, 1.6, pow(f, 1.5) * g * uHole.w);
  vec2 L = vec2(0.0);
  if (uHoleQ.x > 0.0) {
    // The dusty torus: thick, clumpy, dark; its inner rim glows hot where the disc lights it.
    // A flat band, 12 wide and 3 tall (Tom, 2026-11-24: "much less tall").
    float RT = 30.0, ar = 6.0;
    if (uHoleQ.y > 0.0 && r > ${QB.r0.toFixed(2)} && r < ${QB.r1.toFixed(2)} && abs(y) < ${QB.y.toFixed(2)}) {
      // The bake holds the Worley holes, the feather, the denser middle and the fanned fingers.
      vec2 t = texture(uBandBake, vec3((phi - uTime * BAND_W) / TAU, (r - ${QB.r0.toFixed(2)}) / ${(QB.r1 - QB.r0).toFixed(1)}, y / ${(2 * QB.y).toFixed(1)} + 0.5)).rg;
      float dd = t.x * uHoleQ.y;
      if (dd > 1e-3) {
        // The disc's light falls across the band's face; its inner edge burns.
        // The fanned streaks keep enough light to show.
        float taper = smoothstep(RT, 39.0, r);
        float lit = (0.25 + 0.3 * taper) * pow((RT - ar) / r, 2.0) + 0.75 * exp(-0.6 * max(r - (RT - ar), 0.0));
        // A billow shades its own far side: dust a step toward the hole blocks the light.
        lit *= exp(-1.2 * t.y);
        // The billows block light; the holes between them let it through.
        ext += dd * 0.7;
        L.x += dd * (0.03 + lit) * 0.6;
      }
    }
    // Broad-line clouds: a cloud layer above the disc and one below (Tom, 2026-11-24).
    // Worley billows give it structure; its edges fray into separate masses.
    if (uHoleQ.z > 0.0 && r > ${QC.r0.toFixed(2)} && r < ${QC.r1.toFixed(2)} && abs(y) > 0.5 && abs(y) < ${QC.y.toFixed(2)}) {
      vec2 t = texture(uBlrBake, vec3((phi - uTime * BLR_W) / TAU, (r - ${QC.r0.toFixed(2)}) / ${(QC.r1 - QC.r0).toFixed(1)}, y / ${(2 * QC.y).toFixed(1)} + 0.5)).rg;
      float cl = t.x * uHoleQ.z;
      if (cl > 1e-3) {
        // Cloud a step toward the hole shades this point: the near side catches the light.
        float lit = 0.12 + exp(-1.8 * t.y);
        L.y += cl * lit * 0.22 * 14.0 / R3;
        ext += cl * 0.45;
      }
    }
    // Some clumps ride among the layers (Tom, 2026-11-24: the dots back, some of them).
    // Cells 5 apart in shells, 7 along the orbit; each shell turns whole at its own Kepler rate.
    // A clump stays inside its cell, so no cell edge cuts it.
    if (uHoleQ.z > 0.0 && r > 10.5 && r < 25.5 && abs(y) < 10.0) {
      float k = floor((r - 10.5) / 5.0), rk = 13.0 + 5.0 * k;
      // Whole turns per 9600 s clock wrap, so the wrap shows no jump.
      float om = TAU / 9600.0 * floor(sqrt(0.5 / (rk * rk * rk)) * 0.5 * 9600.0 / TAU + 0.5);
      float nc = floor(TAU * rk / 7.0);
      float u = (phi - uTime * om) / TAU * nc;
      float jy = floor((y + 10.0) / 5.0), yc = -7.5 + 5.0 * jy;
      vec3 id = vec3(k, mod(floor(u), nc), jy);
      float h = h13(id + 3.1);
      // More clumps near the disc, fewer high above it.
      if (h < 0.28 * exp(-yc * yc / 80.0)) {
        float hr = h13(id + 11.7), hs = h13(id + 23.9);
        vec3 o = vec3(r - rk - 0.4 * (hr - 0.5), y - yc - 0.4 * (hs - 0.5), (fract(u) - 0.5) * TAU * rk / nc);
        // Sizes vary about 2.5 times; the orbit draws each clump out a little.
        float rad = 0.8 + 1.2 * pow(h13(id + 37.3), 1.5);
        vec3 oq = o * vec3(1.0, 1.0, 1.0 / 1.4);
        // A puffy edge, still inside the cell.
        float dq = length(oq) / rad + 0.25 * (hn(o * 0.9 + id * 7.3) - 0.5);
        float s = pow(max(1.0 - dq * dq, 0.0), 2.0);
        // The side toward the hole catches the disc's light.
        float lit = 0.35 + 0.65 * smoothstep(0.7, -0.7, dot(oq / rad, normalize(vec3(rk, yc, 0.0))));
        float cl = s * (0.4 + h13(id + 51.1)) * smoothstep(10.5, 12.5, r) * uHoleQ.z;
        L.y += cl * lit * 0.5 * 14.0 / R3;
        ext += cl * 0.25;
      }
    }
    // Winds: streaks blown off the disc's faces, rising at 30 to 60 degrees and streaming out.
    // The noise reads the direction, so no seam shows at the back.
    float el = atan(abs(y), r);
    if (uHoleQ.w > 0.0 && r > 4.0 && R3 < 40.0 && el > 0.35 && el < 1.2) {
      vec3 dn = p / R3;
      float n = hn(vec3(dn.x * 5.0, dn.z * 5.0 + sign(y) * 7.0, log(R3) * 1.6 - uTime * 0.25));
      float w = smoothstep(0.5, 0.85, n) * smoothstep(0.35, 0.6, el) * smoothstep(1.2, 0.9, el);
      w *= smoothstep(4.0, 8.0, r) * smoothstep(36.0, 14.0, R3) * 6.0 / R3 * uHoleQ.w;
      L.y += w * 0.04;
      ext += w * 0.01;
    }
  }
  return L;
}
// 1 / r^5 without pow: the trace's inner loop calls it four times a step.
float ip5(vec3 x) { float r2 = dot(x, x); return 1.0 / (r2 * r2 * sqrt(r2)); }
// hot, cool, starlight, the stars' warmth.
vec4 holeTrace(vec2 P) {
  vec2 b2 = P * BCRIT / R;
  float b = length(b2);
  vec3 v = hFrame(vec3(0.0, 0.0, -1.0));
  // Inside the exit sphere the ray starts on it; outside it passes straight by.
  vec3 x = hFrame(vec3(b2, b < REXIT ? sqrt(REXIT * REXIT - b * b) : 0.0));
  // The bend from far away up to the start: the weak-field term.
  vec3 pp = x - dot(x, v) * v;
  float a0 = (1.0 + dot(normalize(x), v)) / max(b, 1e-3);
  v = normalize(v * cos(a0) - normalize(pp + 1e-6) * sin(a0));
  float hot = 0.0, cool = 0.0, tr = 1.0, gone = 0.0;
  // The path length from the plane in front of the exit sphere: the cloud samples' grid.
  // A start on the sphere itself would lay the grid in rings round the hole.
  float sPath = b < REXIT ? REXIT - sqrt(REXIT * REXIT - b * b) : 0.0;
  // A still offset per pixel, up to one sample apart: the slices break into fine noise, not ladders.
  // The frame blend steps the offset each frame, so the grain averages out.
  sPath += 0.15 * fract(h13(vec3(gl_FragCoord.xy, 7.0)) + 0.618034 * uHoleJ);
  // Interleaved gradient noise, fixed in time: a still offset for the quasar's samples.
  float jq = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  if (b < REXIT) {
    vec3 hv = cross(x, v);
    float h2 = dot(hv, hv);
    for (int i = uZero; i < 300; i++) {
      float r = length(x);
      if (r < 1.0) { gone = 1.0; break; }
      if (r > REXIT && dot(x, v) > 0.0) break;
      // Small steps near the photon sphere; long ones far out.
      float dt = clamp(0.045 * r * r, 0.025, min(0.3 * r, 2.4));
      vec3 x0 = x, v0 = v;
      vec3 k1 = v, a1 = -1.5 * h2 * x * ip5(x);
      vec3 xb = x + 0.5 * dt * k1;
      vec3 k2 = v + 0.5 * dt * a1, a2 = -1.5 * h2 * xb * ip5(xb);
      vec3 xc = x + 0.5 * dt * k2;
      vec3 k3 = v + 0.5 * dt * a2, a3 = -1.5 * h2 * xc * ip5(xc);
      vec3 xd = x + dt * k3;
      vec3 k4 = v + dt * a3, a4 = -1.5 * h2 * xd * ip5(xd);
      x += dt / 6.0 * (k1 + 2.0 * k2 + 2.0 * k3 + k4);
      v += dt / 6.0 * (a1 + 2.0 * a2 + 2.0 * a3 + a4);
      // The cloud layer: the part of this step in front of the disc's plane comes first.
      float tc = x0.y * x.y < 0.0 ? x0.y / (x0.y - x.y) : 1.0;
      float segL = dt * length(mix(v0, v, 0.5));
      if (uHoleV.x > 0.0) {
        holeCloudSeg(x0, x, v0, v, 0.0, tc, segL, sPath, hot, cool, tr);
        // A quasar's torus, clouds and winds: four samples a step where they live.
        // A fixed per-pixel offset breaks step bands into a still, fine dither: no flicker.
        // The torus and clouds lie low; the winds rise in a cone above and below.
        vec3 xm = mix(x0, x, 0.5);
        float rm = length(xm), ym = abs(xm.y);
        if (uHoleQ.x > 0.0 && rm < uHoleV.w && rm > 4.0 && (ym < 12.0 || ym > 0.3 * length(xm.xz))) {
          // The torus band takes eight samples a step: its Worley holes are fine.
          float ns = abs(length(xm.xz) - 30.0) < 9.0 && ym < 6.0 ? 8.0 : 4.0;
          float seg = dt * length(mix(v0, v, 0.5)) / ns;
          for (int k = 0; k < 8; k++) {
            if (float(k) >= ns) break;
            float tt = (float(k) + jq) / ns;
            float ex;
            vec2 e = holeVol(mix(x0, x, tt), normalize(mix(v0, v, tt)), ex);
            hot += tr * e.x * seg;
            cool += tr * e.y * seg;
            tr *= exp(-ex * seg);
          }
        }
        if (tr < 0.01) break;
      }
      // Each crossing of the disc adds light; many crossings make the photon ring.
      // A hot flow has no thin disc.
      if (uRiaf < 0.5 && x0.y * x.y < 0.0) {
        float t = x0.y / (x0.y - x.y);
        vec3 p = mix(x0, x, t);
        float rp = length(p.xz);
        if (rp > RIN - 0.4 && rp < ROUT) {
          float a;
          vec3 c = holeDisc(p, normalize(mix(v0, v, t)), a);
          // Within the cloud layer the plane is thinner, so the two never fight at one depth.
          if (uHoleV.x > 0.0) a *= 0.55;
          hot += tr * c.x * a;
          cool += tr * c.y * a;
          tr *= 1.0 - a;
          if (tr < 0.01) break;
        }
      }
      // The cloud layer behind the disc's plane.
      if (uHoleV.x > 0.0 && tc < 1.0) {
        holeCloudSeg(x0, x, v0, v, tc, 1.0, segL, sPath, hot, cool, tr);
        if (tr < 0.01) break;
      }
      sPath += segL;
    }
  }
  // Past the exit sphere: the weak-field rest of the bend.
  vec3 vn = normalize(v);
  float bb = length(cross(x, vn));
  float al = (1.0 - dot(normalize(x), vn)) / max(bb, 1e-3);
  vec3 perp = x - dot(x, vn) * vn;
  vec3 dir = vFrame(normalize(vn * cos(al) - normalize(perp + 1e-6) * sin(al)));
  // The far plane: the lens equation, then a stereographic map for rays bent far round.
  vec2 s = b2 + SKYD * 2.0 * dir.xy / max(1.0 - dir.z, 1e-3);
  vec2 st = holeStars(s, length(fwidth(s))) * uHoleSky.y * tr * (1.0 - gone);
  if (uJet > 0.0) {
    vec2 j = holeJet(b2);
    // The jet toward the eye stands in front; the counter-jet hides behind the hole.
    hot += j.x * 0.35 + j.y * 0.35 * tr * (1.0 - gone);
    cool += j.x + j.y * tr * (1.0 - gone);
  }
  return vec4(hot, cool, st.x, st.y / max(st.x, 1e-6));
}
`;

/* ---------- the disk and the corona ---------- */
const SKY = `${HEAD}
uniform vec4 uView;
uniform mat3 uToSun;
uniform float uTime;
uniform vec4 uDisk, uDisk2, uTex, uBeam, uGrav, uCloud, uYso;
// The surface bake, and 1 when it holds this star; 0 runs the fields live.
uniform highp samplerCube uSurf;
uniform float uSurfOn;
// A cool giant's giant cells: limb heave, lobe scale, churn phase, cell light.
uniform vec4 uLump;
// A pulsing star's beat: radius swell, light swell, unused, on.
uniform vec4 uBeat;
// far: 0 on the full star, 1 at the farthest zoom; the star reads as one light.
uniform float uFar;
// off: the weight of light round the disk against the disk's own light.
uniform float uOff;
uniform float uDust;
uniform vec4 uReg[${NR}];
// Each region's bipole axis in the view frame, and its sunspot size.
uniform vec4 uSpot[${NR}];
uniform vec4 uFl[${MAX_FLARES}], uFlB[${MAX_FLARES}];
uniform vec4 uEgg[4], uDim[2];
// A Wolf-Rayet wind: its glow, its clumps, the nebula's light, the nebula's radius in R.
uniform vec4 uWind;
// VY CMa's reflection nebula: its light.
uniform float uNebArc;
// The camera's turn, from the view back to the frame far things hang in.
uniform mat3 uCamM;
// A buried neutron star shown in cutaway through the disk.
uniform float uCore;
// A neutron star's true physics: on, compactness, the striped wind's light, the light cylinder in R.
// uNsU, uNsV: the spin's in-plane axes in the view frame; uNsV.w is the magnetic tilt.
uniform vec4 uNs, uNsU, uNsV;
// The striped wind's sheet from its spin-frame bake, and 1 when it is on.
uniform highp sampler3D uWindBake;
uniform float uWindOn;
// How hard a pulsar's flashes may flash: 1 at its true rate, near 0.2 when fast enough to flicker.
uniform float uFlashW;
// A giant ring system: opacity, centre in R (x, y), axis ratio; tilt, glow.
uniform vec4 uRing, uRing2, uRing3;
// WR 140's dust shells: their light, their spacing in R, the orbits counted.
uniform vec4 uShell;
// A partner star: its centre in R in the view, its z sign the near side; w on.
// uPair2: its radius over R, a contact neck (1) or none, the cool channel (1) or the hot, the true separation in R.
uniform vec4 uPair, uPair2;
// Giant starspots: weight, the caps' edge latitude, the big spot's latitude and longitude.
uniform vec4 uStarspot;
// The big spot's size, as a multiple of the base spot.
uniform float uSpotSz;
// A dark disc in front, edge on: light, its centre in R, its half width and half thickness in R.
uniform vec4 uDiscE;
// A binary partner in its disc: centre in R and depth, on; disc radius, thickness, jet, light.
// uBinN: the disc's axis in the view frame.
uniform vec4 uBin, uBinD, uBinN;
// A black hole: on, the disc's tilt toward the eye, disc light, disc heat.
uniform vec4 uHole;
// One pixel in Schwarzschild radii, and the lensed stars' gain.
uniform vec2 uHoleSky;
// A quasar's jet: its light.
uniform float uJet;
// A uniform zero keeps D3D from unrolling the trace.
uniform int uZero;
in vec2 vUv;
out vec4 o;
const float R = ${R.toFixed(1)};
${NOISE}
${HOLE}
// The cells as slow lobes on the sphere, from about -0.3 to 0.3.
float lumpAt(vec3 d) {
  vec3 p = d * uLump.y + vec3(0.0, 0.0, uLump.z);
  return 0.65 * vn(p) + 0.35 * vn(p * 2.1 + vec3(5.2, 1.3, uLump.z * 0.6)) - 0.5;
}
// One band of a brown dwarf's deck: its cloud at longitude lon and warped latitude wl.
// b is the band coordinate; the band's middle sits at id + 0.5.
// The band drifts at one speed, so it never smears into streaks.
float bandTau(float id, float lon, float wl, float b) {
  float h = h13(vec3(id, 7.0, 3.0));
  // Neighbour bands run opposite ways.
  float odd = mod(id, 2.0);
  float lo = lon + uTime * 0.012 * uCloud.w * (odd * 2.0 - 1.0) * (0.5 + h);
  // One storm oval rides some bands; it twists the cloud round its eye.
  float c = h * 40.0 + uTime * 0.004 * uCloud.w;
  vec2 v = vec2(atan(sin(lo - c), cos(lo - c)), (b - id - 0.5) * 3.1416 / uCloud.y);
  float e = h > 0.45 ? length(v / vec2(0.34, 0.6 * 3.1416 / uCloud.y)) : 9.0;
  float sw = 2.6 * exp(-e * e * 1.6);
  vec2 v2 = mat2(cos(sw), sin(sw), -sin(sw), cos(sw)) * v;
  lo += v2.x - v.x;
  wl += (v2.y - v.y) * 0.64;
  vec3 bq = vec3(cos(lo), wl * 1.4, sin(lo)) + id * 3.7;
  // Belts are thinner and hotter than zones.
  float base = odd > 0.5 ? 0.6 + 0.4 * h : 1.1 + 0.5 * h;
  vec3 w = vec3(fbm(bq * 3.0 + 1.0), fbm(bq * 3.0 + 4.0), 0.0);
  float lump = fbm(bq * 2.2 + w * 1.8);
  // Fine turbulence, a little longer along the band than across it, in two sizes.
  float fine = 0.7 * fbm(vec3(bq.x * 8.0, bq.y * 11.0, bq.z * 8.0) + w * 2.2) + 0.3 * fbm(bq * 26.0 + w * 3.0);
  float tau = base * (0.5 + 1.0 * lump) * (0.4 + 1.2 * smoothstep(0.2, 0.8, fine));
  // A storm's eye is clearer than its wall.
  return tau * mix(1.0, 0.65 + 0.8 * smoothstep(0.3, 0.9, e), exp(-e * e * 0.8));
}
// Zero at run time, unknown to D3D: a loop from it keeps one copy of its body.
#define ROLL0 int(min(gl_FragCoord.x, 0.0))
// A brown dwarf's cloud deck: its optical depth at the unit point q, about 0 to 3.
// Bands sit in latitude, so seen side-on they crowd toward the poles.
float deckTau(vec3 q) {
  float lat = asin(clamp(q.y, -1.0, 1.0)) / 1.5708;
  float lon = atan(q.z, q.x);
  // Slow weather bends the band edges in a frame that does not shear.
  float wl = lat + 0.1 * uCloud.z * (fbm(q * 3.0 + vec3(0.0, 0.0, uTime * 0.006)) - 0.5) + 0.1 * (vn(vec3(lat * 2.6, 1.0, 3.0)) - 0.5);
  float b = (wl * 0.5 + 0.5) * uCloud.y;
  // Two neighbour bands blend across a soft shear zone at their edge.
  float i0 = floor(b - 0.5), fr = fract(b - 0.5);
  float s = smoothstep(0.3, 0.7, fr);
  // One copy of the band code, run twice: D3D cannot count a loop that starts at ROLL0.
  float tau = 0.0;
  for (int i = ROLL0; i < 2; i++) {
    float j = float(i);
    tau += mix(1.0 - s, s, j) * bandTau(i0 + j, lon, wl, b);
  }
  // The shear zone churns: its cloud is a little thicker.
  tau += 0.35 * (1.0 - abs(2.0 * s - 1.0));
  // An L dwarf's mottle: soft round blotches of rising and sinking gas, in two sizes.
  float mottle = 0.6 * fbm(q * 5.0 + vec3(0.0, 0.0, uTime * 0.01)) + 0.4 * fbm(q * 12.0 + vec3(0.0, uTime * 0.017, 0.0));
  tau *= 0.45 + 1.1 * mottle;
  // Large patches thin and thicken over hours, as on Luhman 16B's map.
  tau *= 0.5 + 1.0 * fbm(q * 1.3 + vec3(5.0, 0.0, uTime * 0.003));
  // The poles lose their bands to a chaos of small storms.
  float pole = smoothstep(0.62, 0.86, abs(lat));
  float chaos = (0.6 + 1.4 * fbm(q * 6.0 + 2.0 * mottle)) * (0.55 + 0.9 * mottle);
  return mix(tau, chaos, pole);
}
void main() {
  vec2 P = uView.xy + (vUv * 2.0 - 1.0) * uView.zw;
  if (uHole.x > 0.0) { o = holeTrace(P); return; }
  // A red supergiant heaves: its giant cells push the limb in and out (Tom, 2026-11-24).
  // The plane warps along each ray from the centre, so the disk and its glow move as one.
  if (uLump.x > 0.0) {
    vec2 dl = P / max(length(P), 1e-4);
    P /= 1.0 + 2.0 * uLump.x * lumpAt(uToSun * vec3(dl, 0.0));
  }
  // A pulsing star swells and shrinks: the plane scales, so the glow moves with the disk.
  if (uBeat.w > 0.0) P /= 1.0 + uBeat.x;
  // A contact pair: the tides stretch both stars along the line between them.
  // Seen end on, the stretch runs along the view and hides.
  vec2 tAx = vec2(1.0, 0.0);
  float tide = 0.0;
  if (uPair.w > 0.0 && uPair2.y > 0.0) {
    tAx = normalize(uPair.xy + 1e-4);
    tide = 0.16 * clamp(length(uPair.xy) / max(uPair2.w, 1e-3), 0.0, 1.0);
    P -= tAx * dot(P, tAx) * tide / (1.0 + tide);
  }
  float r = length(P);
  float hot = 0.0, cool = 0.0;
  // The sunspots' shade, applied last so no later light fills them.
  float shade = 1.0;
  float tb = uTime * 0.02;
  if (r < R) {
    float mu = sqrt(max(1.0 - r * r / (R * R), 0.0));
    vec3 n = vec3(P / R, mu);
    // A neutron star bends its own light: a ray leaving at angle a from the normal reaches the eye
    // from a point psi round the star, with 1 - cos a = (1 - cos psi)(1 - u) (Beloborodov 2002).
    // So the eye sees past the limb, about 121 degrees round: both hot caps at once.
    if (uNs.x > 0.0) {
      float cpsi = 1.0 - (1.0 - mu) / (1.0 - uNs.y);
      n = vec3(P / max(r, 1e-4) * sqrt(max(1.0 - cpsi * cpsi, 0.0)), cpsi);
    }
    vec3 q = uToSun * n;
    // Granules boil: bright cells, dark lanes; each cell lives about 7 s.
    // Noise bends the cells and blurs the lanes, so they never read as hexagons.
    vec3 gq = q * uTex.x + vec3(0.0, 0.0, tb * 7.5);
    gq += 0.45 * vec3(vn(gq * 0.7), vn(gq * 0.7 + 3.1), vn(gq * 0.7 + 6.3));
    float gran = smoothstep(-0.05, 0.9, cells(gq)) * (0.7 + 0.3 * vn(gq * 2.3));
    // Swirls of plasma: noise bent by noise; they writhe over about a minute.
    vec3 wq = q * uTex.y * 1.6;
    // The still fields come from the bake; the moving ones stay live.
    vec4 sb;
    if (uSurfOn > 0.0) sb = texture(uSurf, q);
    else sb = vec4(fbm(wq + 5.1), fbm(wq + 9.3), fbm(q * 5.0 + 3.1), fbm(q * 3.0 + 8.0));
    vec3 warp = vec3(fbm(wq + tb * 0.8), sb.r, sb.g);
    float turb = fbm(q * uTex.y + warp * 1.7 + vec3(0.0, 0.0, tb * 1.2));
    // The supergranule network, warped so it never reads as tiles.
    vec3 w = q * 22.0 + 0.8 * vec3(vn(q * 9.0), vn(q * 9.0 + 5.2), vn(q * 9.0 + 9.7));
    float net = smoothstep(0.25, 0.0, cells(w + tb * 0.5));
    float mot = fbm(q * 14.0 + vec3(0.0, tb * 1.0, 0.0));
    // Filaments: dark sinuous lanes of cool plasma seen from above.
    float fil = smoothstep(0.035, 0.0, abs(sb.b - 0.5)) * smoothstep(0.45, 0.65, sb.a);
    float tex = 1.0 + uDisk.y * ((gran - 0.6) * 0.35 + (turb - 0.5) * 1.6 + (mot - 0.5) * 0.5 + net * uTex.z) - 0.55 * fil * min(uDisk2.y, 1.0);
    // A rising giant cell is hot and bulges; a sinking one is cool and falls back.
    tex *= 1.0 + 2.0 * uLump.w * lumpAt(q);
    // A brown dwarf glows from inside; its clouds are cool blankets on top.
    // Thin cloud lets the hot deep light through; thick cloud shows its dull top.
    if (uCloud.x > 0.0) {
      float m = max(mu, 0.1);
      // Deeper along the view ray, the point under the eye slides toward the limb.
      vec3 sink = uToSun * (n * mu - vec3(0.0, 0.0, 1.0));
      // The deck at the surface point and deeper along the ray: one copy of the deck code, run twice.
      float tt = 0.0;
      for (int i = ROLL0; i < 2; i++) {
        float j = float(i);
        tt += mix(0.35, 0.65, j) * deckTau(normalize(q + j * sink * min(0.04 / m, 0.09)));
      }
      // The slant path through the deck grows as 1 / mu, so the limb dims by itself.
      float tr = exp(-tt / m);
      // A high haze glows at the limb, lit from below.
      float deck = mix(0.4, 1.8, tr) + 0.9 * pow(1.0 - mu, 3.0);
      tex = mix(tex, deck, uCloud.x);
    }
    // From far away the surface detail melts into one even glow.
    tex = mix(tex, 1.0, 0.85 * uFar);
    // The photosphere darkens to the limb; the corona brightens.
    float dark = pow(max(mu, 0.02), uTex.w);
    float bright = 1.0 + 0.6 * (inversesqrt(max(mu, 0.04)) - 1.0);
    hot = uDisk.x * max(tex, 0.08) * mix(dark, bright, uDisk.z);
    // An egg's sunspots: a dark umbra in a ragged penumbra.
    for (int k = 0; k < 2; k++) {
      if (uEgg[k].w <= 0.0) continue;
      float a = acos(clamp(dot(n, uEgg[k].xyz), -1.0, 1.0));
      float sz = 0.4 + 0.6 * uEgg[k].w;
      float rag = vn((n - uEgg[k].xyz) * 900.0 + 4.0);
      float pen = smoothstep(0.042 * sz * (0.8 + 0.4 * rag), 0.03 * sz, a);
      float umb = smoothstep(0.019 * sz, 0.013 * sz, a);
      hot *= 1.0 - min(uEgg[k].w, 1.0) * (0.62 * pen + 0.35 * umb);
    }
    // An egg's white-light kernels: they burn through to white.
    for (int k = 2; k < 4; k++) {
      if (uEgg[k].w <= 0.0) continue;
      float a = acos(clamp(dot(n, uEgg[k].xyz), -1.0, 1.0));
      hot += uEgg[k].w * uDisk.x * (14.0 * exp(-pow(a / 0.0045, 2.0)) + 0.8 * exp(-a / 0.008));
    }
    // Moss: bright plage under each region; the spots darken it after.
    for (int k = 0; k < ${NR}; k++) {
      float dd = 2.0 - 2.0 * dot(n, uReg[k].xyz);
      float m = exp(-dd / 0.006) * uReg[k].w;
      hot += uDisk2.z * uDisk.x * m * (0.4 + 1.2 * net + 0.6 * gran);
    }
    // Sunspots: a bipole along each region's axis; the leader whole, the follower broken.
    for (int k = 0; k < ${NR}; k++) {
      float sz = uSpot[k].w;
      if (sz <= 0.0) continue;
      vec3 rc = uReg[k].xyz, re = uSpot[k].xyz, rf = cross(rc, re);
      // Faculae: bright plage round the group, strongest toward the limb.
      vec3 dc = n - rc;
      hot *= 1.0 + 0.35 * sz * (1.0 - mu) * exp(-dot(dc, dc) / 0.004);
      for (int j = 0; j < 3; j++) {
        float part = j == 0 ? 1.0 : j == 1 ? 0.7 : 0.45;
        vec3 at = normalize(rc + re * (j == 0 ? 0.045 : j == 1 ? -0.05 : -0.075) + rf * (j == 2 ? 0.018 : 0.0));
        float a = length(n - at) / (sz * part);
        float rag = vn((n - at) * 900.0 + float(k * 3 + j));
        // A full-size leader: a penumbra about 30 Mm across its radius.
        float pen = smoothstep(0.045 * (0.8 + 0.4 * rag), 0.032, a);
        float umb = smoothstep(0.02, 0.014, a);
        shade *= 1.0 - 0.62 * pen - 0.33 * umb;
      }
    }
    // A Wolf-Rayet wind veils the disk: clumps drift outward across its face.
    if (uWind.x > 0.0) hot *= 0.82 + 0.36 * fbm(q * 11.0 + vec3(0.0, 0.0, 2.2 * log(1.03 - mu) - uTime * 0.05));
    // A Thorne-Zytkow object in cutaway: the envelope thins toward the middle, so the inside shows.
    // Within: a white-gold core zone, a ragged burning shell, the neutron star at the heart.
    // The neutron star is drawn far larger than its true 20 km.
    // uCore 2 is a quasi-star: a black hole at the heart, and no burning shell.
    // Drawn as artists show it: a thin, torn envelope with the hole's disc glowing through (Tom, 2026-11-24).
    if (uCore > 1.5) {
      float x = r / R;
      float pulse = 0.8 + 0.2 * sin(uTime * 0.5) * sin(uTime * 0.17 + 2.0);
      // Rifts open in the envelope, wider toward the middle.
      float rift = smoothstep(0.4, 0.7, fbm(q * 2.6 + vec3(0.0, 0.0, tb * 1.5)));
      float veil = mix(1.0, 0.14, smoothstep(0.95, 0.15, x)) * (1.0 - 0.85 * rift * smoothstep(1.0, 0.4, x));
      hot *= veil;
      // Gas falling in heats the inside; it shows most through the rifts.
      float heat = exp(-x * x / 0.2) * (0.5 + 0.9 * fbm(q * 4.0 + vec3(0.0, 0.0, tb * 2.0)));
      hot += uDisk.x * 0.9 * heat * (0.35 + 0.65 * rift) * pulse;
      // The hole's disc, tilted near edge on: a thin ellipse round the shadow.
      vec2 hp = P / R;
      vec2 he = vec2(0.94 * hp.x + 0.34 * hp.y, -0.34 * hp.x + 0.94 * hp.y);
      float rho = length(vec2(he.x, he.y / 0.3)), phi = atan(he.y / 0.3, he.x);
      float swirl = 0.55 + 0.9 * fbm(vec3(cos(phi - uTime * 0.3) * 3.0, sin(phi - uTime * 0.3) * 3.0, rho * 12.0));
      // The side that comes toward the eye beams brighter.
      float disc = smoothstep(0.075, 0.1, rho) * exp(-max(rho - 0.1, 0.0) / 0.12) * swirl * (1.0 + 0.55 * cos(phi));
      // The shadow hides the disc's far half; the near half crosses in front.
      float hs = length(hp), shadow = smoothstep(0.06, 0.07, hs);
      float ring = 3.0 * exp(-pow((hs - 0.072) / 0.006, 2.0));
      hot = hot * shadow + uDisk.x * pulse * (ring + 2.2 * disc * (he.y < 0.0 ? 1.0 : shadow));
    } else if (uCore > 0.0) {
      float x = r / R;
      float pulse = 0.75 + 0.25 * sin(uTime * 0.7) * sin(uTime * 0.23 + 1.0);
      hot *= 1.0 - uCore * 0.7 * smoothstep(0.9, 0.15, x);
      // The burning shell, seen through: brightest where its rim stands edge-on.
      float S = 0.34;
      float rag = fbm(q * 7.0 + vec3(0.0, 0.0, tb * 2.0));
      float rim = exp(-pow((x - S * (0.82 + 0.36 * rag)) / 0.04, 2.0)) * (0.25 + 1.6 * rag * rag);
      float shell = rim + 0.3 * S / sqrt(max(S * S - x * x, 0.004)) * smoothstep(S * 1.05, S * 0.8, x) * (0.4 + 1.2 * rag * rag);
      // The core zone: hot gas round the neutron star.
      float zone = exp(-x * x / 0.018) * (0.7 + 0.6 * fbm(q * 12.0 + vec3(tb * 3.0)));
      // The neutron star: a white-hot point and its halo.
      float ns = exp(-x * x / 0.00012) * 6.0 + exp(-x * x / 0.0025) * 1.2;
      hot += uCore * uDisk.x * (0.75 * shell + 0.9 * zone * pulse + ns * pulse);
    }
    // XX Trianguli: dark caps round the poles and one spot wider than the Sun.
    // They sit in the star's frame, so they turn with it.
    if (uStarspot.x > 0.0) {
      float lat = asin(clamp(dot(q, uGrav.xyz), -1.0, 1.0));
      float rag = 0.12 * (fbm(q * 6.0 + 2.0) - 0.5);
      float cap = smoothstep(uStarspot.y - 0.1, uStarspot.y + 0.05, abs(lat) + rag);
      vec3 sc = vec3(cos(uStarspot.z) * cos(uStarspot.w), sin(uStarspot.z), cos(uStarspot.z) * sin(uStarspot.w));
      float sa = acos(clamp(dot(q, sc), -1.0, 1.0)) + 0.15 * (fbm(q * 9.0 + 5.0) - 0.5);
      // A dark umbra in a ragged penumbra.
      float sz = uSpotSz, spot = max(0.9 * smoothstep(0.3 * sz, 0.22 * sz, sa), 0.5 * smoothstep(0.5 * sz, 0.36 * sz, sa));
      shade *= 1.0 - uStarspot.x * max(0.9 * cap, spot);
    }
    // A fast spinner is hotter at its poles than at its equator.
    if (uGrav.w > 0.0) { float c = dot(q, uGrav.xyz); hot *= mix(1.0 - uGrav.w, 1.0 + 0.35 * uGrav.w, c * c); }
    // A neutron star's magnetic poles burn hot: a white cap in a soft ring.
    if (uBeam.w > 0.0) {
      float pc = 1.0 - abs(dot(n, uBeam.xyz));
      hot += uBeam.w * (5.0 * exp(-pc / 0.006) + 1.2 * exp(-pc / 0.05));
    }
    // The chromosphere glows red at the very edge.
    cool += uDisk2.y * 0.5 * smoothstep(0.2, 0.0, mu);
    // Dust in front of the disk dims it in slow patches.
    hot *= 1.0 - uDust * 0.55 * smoothstep(0.4, 0.75, fbm(q * 4.2 + vec3(5.0, 0.0, tb * 0.05)));
    // The Great Dimming: a cool patch spreads over the south, then dust veils it.
    if (uDim[0].w + uDim[1].x > 0.0) {
      float s = dot(n, uDim[0].xyz);
      // The noise lives on the star, so the veil turns with it.
      float rag = fbm(q * 2.8 + 2.0) - 0.5;
      hot *= 1.0 - 0.4 * uDim[1].x * smoothstep(-0.1, 0.6, s + 0.5 * rag);
      float veil = smoothstep(-0.25, 0.45, s + 0.7 * rag) * (0.75 + 0.5 * fbm(q * 6.3 + 6.0));
      hot *= (1.0 - 0.85 * uDim[0].w * veil) * (1.0 - 0.15 * uDim[0].w);
      cool += 0.08 * uDim[0].w * veil * uDisk2.y;
    }
  } else {
    float h = r - R;
    // The direction of this point in the star's frame: the sky turns with the star.
    // Noise on a 3D direction has no seam where a 2D angle would wrap.
    vec3 sp = uToSun * vec3(P, 0.0);
    vec3 u = sp / max(length(sp), 1.0);
    // Streamers: broad rays in the corona, and fine ones.
    float st = fbm(u * 1.1 + vec3(0.0, 0.0, h * 0.002 - tb * 0.1 + 1.3));
    float fine = fbm(u * 7.6 + vec3(0.0, 0.0, h * 0.006 - tb * 0.3 + 4.1));
    hot = uDisk.w * (exp(-h / uDisk2.x) * (0.6 + 0.8 * fine) + 0.3 * exp(-h / 360.0) * (0.4 + 1.2 * st * st));
    // The chromosphere: a thin bright rim, and a ragged fringe of spicules.
    // A Wolf-Rayet wind: no edge, a thick glow; clumps stream out, about 700 km/s.
    // The noise is fine across the sky and long along each radius: streaks.
    if (uWind.x > 0.0) {
      float lh = log(h / R + 0.03);
      float cl = fbm(u * 11.0 + vec3(0.0, 0.0, lh * 2.2 - uTime * 0.05));
      float fall = pow(R / r, 2.5);
      hot += uWind.x * uDisk.x * 0.55 * fall * (0.7 + 0.6 * cl);
      hot += uWind.y * uDisk.x * 0.9 * fall * pow(smoothstep(0.5, 0.85, cl), 2.0);
    }
    float sh = 3.0 + 9.0 * pow(vn(u * 48.0 + vec3(0.0, 0.0, uTime * 0.05 + 0.5)), 2.0);
    // The rim frays along the limb, so it never reads as a drawn outline.
    float fray = 0.2 + 1.2 * vn(u * 90.0 + vec3(0.0, 5.0, uTime * 0.06));
    cool += uDisk2.y * (exp(-h / sh) * (0.6 + 0.6 * vn(u * 143.0 + vec3(0.0, 2.0, uTime * 0.08))) + 0.3 * exp(-h / 4.0) * fray);
    if (uDust > 0.0) {
      // The envelope: arcs and knots of ejected dust, lit by the star.
      float warp = fbm(sp * 0.006 + vec3(0.0, 0.0, 1.0));
      float arcs = fbm(u * 0.8 + vec3(0.0, 0.0, h * 0.006 + 7.0) + 0.6 * warp);
      float knots = pow(fbm(sp * 0.012 + vec3(0.0, 0.0, 3.0 + tb * 0.05)), 3.0);
      float env = exp(-h / 260.0);
      cool += uDust * env * (0.15 * smoothstep(0.45, 0.8, arcs) + 0.3 * knots);
      hot += uDust * 0.1 * exp(-h / 500.0) * (0.5 + warp);
    }
  }
  // The dimming's dust cloud reaches past the southern limb.
  if (uDim[0].w > 0.0 && r >= R) {
    float s = dot(P / r, normalize(uDim[0].xy + 1e-5));
    // The cloud's noise lives in the star's frame, so it turns with the star.
    vec3 cq = uToSun * vec3(P / R, 0.0);
    float cloud = smoothstep(0.0, 0.7, s + 0.6 * (fbm(cq * 3.5 + 3.0) - 0.5)) * exp(-(r - R) / 420.0);
    hot *= 1.0 - 0.7 * uDim[0].w * cloud;
    cool += 0.18 * uDim[0].w * cloud * fbm(cq * 8.4 + 8.0);
  }
  // A haze over each region: unresolved loops.
  for (int k = 0; k < ${NR}; k++) {
    vec3 c = uReg[k].xyz * (R + 50.0);
    vec2 d = P - c.xy;
    float vis = r < R ? smoothstep(-60.0, 60.0, c.z) : 1.0;
    hot += uDisk2.w * uReg[k].w * vis * exp(-dot(d, d) / (2.0 * 70.0 * 70.0));
  }
  // A pulsar's caps: a pole whose beam faces the eye flares.
  // The beams themselves light dust in the volume pass, as a lighthouse.
  if (uBeam.w > 0.0) {
    for (int k = 0; k < 2; k++) {
      vec3 b = k == 0 ? uBeam.xyz : -uBeam.xyz;
      // A beam aimed at the eye: the pole flares in a tight burst.
      // Above 2.5 flashes a second this blends to a steady glow: no photosensitive flicker.
      float face = pow(max(b.z, 0.0), 60.0) * uFlashW;
      hot += uBeam.w * face * (6.0 * exp(-dot(P - b.xy * R, P - b.xy * R) / (2.0 * 140.0 * 140.0)) + 0.6 * exp(-max(r - R, 0.0) / 260.0));
    }
  }
  // The striped wind: past the light cylinder the field's current sheet winds into a spiral,
  // a wavy skirt round the spin equator, tilted by the magnetic axis; it leaves at near light speed.
  // The sheet lies where the field flips: tan(lat) = -tan(chi) cos(phi - spin phase + winding).
  if (uNs.x > 0.0 && uNs.z > 0.0 && r > R) {
    vec3 s = cross(uNsU.xyz, uNsV.xyz);
    float rl = uNs.w, sw = 0.0;
    float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    for (int i = 0; i < 24; i++) {
      float z = (-1.0 + (float(i) + j) / 12.0) * 7.0 * R;
      vec3 x = vec3(P, z);
      float r3 = length(x) / R;
      // The star hides the sheet behind it.
      if (r3 < 1.0 || (z < 0.0 && r < R)) continue;
      vec3 xn = x / (r3 * R);
      // The bake holds the sheet; the grain still flows outward live.
      if (uWindOn > 0.0) {
        vec3 xs = vec3(dot(xn, uNsU.xyz), dot(xn, uNsV.xyz), dot(xn, s));
        float sheet = texture(uWindBake, xs * (0.5 * r3 / (r3 + rl)) + 0.5).r;
        sw += sheet * (0.5 + hn(vec3(r3 - uTime * 0.4, xs.x * 1.5, xs.y * 1.5)));
        continue;
      }
      float lat = asin(clamp(dot(xn, s), -1.0, 1.0));
      float phi = atan(dot(xn, uNsV.xyz), dot(xn, uNsU.xyz));
      float wind = (r3 - rl) / rl;
      float latS = atan(-tan(uNsV.w) * cos(phi + wind));
      float w = 0.14 + 0.02 * r3;
      sw += exp(-pow((lat - latS) / w, 2.0)) * smoothstep(rl * 0.85, rl * 1.4, r3) * pow(rl / r3, 1.6) * (0.5 + vn(vec3(r3 * 2.0 - uTime * 0.8, phi * 3.0, 3.0)));
    }
    cool += uNs.z * uDisk.x * 1.6 * sw / 24.0 * 7.0;
  }
  // A young star: a ringed dust disk at a slant, and a jet from each pole.
  if (uYso.w > 0.0) {
    // The axis's sign is free: flipping it keeps the plane and the near half in front.
    vec3 a = uYso.z < 0.0 ? -uYso.xyz : uYso.xyz;
    // A baked dust volume, marched front to back through a slab round the plane.
    // Heights are in R; the disk flares as x^1.25.
    vec2 pr = P / R;
    float hz = a.z < 0.0 ? min(a.z, -0.12) : max(a.z, 0.12);
    float h0 = dot(pr, a.xy);
    float Hb = ${YB.k} * pow(${YB.x1.toFixed(1)}, 1.25) * ${YB.h.toFixed(1)};
    float zA = (-Hb - h0) / hz, zB = (Hb - h0) / hz;
    float zHi = max(zA, zB), zLo = min(zA, zB);
    // The star hides the disk behind it.
    if (r < R) zLo = max(zLo, sqrt(max(1.0 - dot(pr, pr), 0.0)));
    vec3 e1 = normalize(cross(a, vec3(0.0, 0.0, 1.0)) + 1e-5);
    vec3 e2 = cross(a, e1);
    float T = 1.0, scHot = 0.0, scCool = 0.0;
    if (zHi > zLo + 1e-3) {
      const int NY = 32;
      float dt = (zHi - zLo) / float(NY);
      float jq = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
      for (int i = uZero; i < NY; i++) {
        vec3 X = vec3(pr, zHi - (float(i) + 0.5 + jq) * dt);
        float h = dot(X, a);
        vec3 pl = X - h * a;
        float x = length(pl);
        if (x < ${YB.x0.toFixed(1)} || x > ${YB.x1.toFixed(1)}) continue;
        float H = ${YB.k} * pow(x, 1.25);
        float yu = h / (H * ${YB.h.toFixed(1)});
        if (abs(yu) > 1.0) continue;
        // The disk turns faster near the star, as orbits do.
        float phi = atan(dot(pl, e2), dot(pl, e1)) + uTime * 0.02 * pow(1.0 / x, 1.5);
        vec2 t = texture(uBandBake, vec3(phi / TAU, (x - ${YB.x0.toFixed(1)}) / ${(YB.x1 - YB.x0).toFixed(1)}, yu * 0.5 + 0.5)).rg;
        if (t.x < 0.004) continue;
        // Density per R: the column through the disk keeps with its thickness.
        float dd = t.x / H;
        float lit = 0.08 + exp(-1.6 * t.y);
        // Starlight scatters off the dust; the inner rim glows hottest.
        float sw = T * dd * dt * 0.8 * uYso.w * lit;
        scCool += sw * (1.6 * pow(1.3 / max(x, 1.3), 1.5) + 1.8 * exp(-pow((x - 1.32) / 0.08, 2.0)));
        scHot += sw * 0.35 * pow(1.3 / max(x, 1.3), 2.0);
        T *= exp(-dd * dt * 1.8);
        if (T < 0.015) break;
      }
    }
    hot = hot * T + scHot;
    cool = cool * T + scCool;
    // The jets: a thin flow with bright knots that travel outward.
    vec2 ax = length(a.xy) > 1e-3 ? normalize(a.xy) : vec2(0.0, 1.0);
    float s = dot(P, ax), c = P.x * ax.y - P.y * ax.x;
    float d = abs(s) / R;
    float jw = R * (0.05 + 0.035 * d);
    float jet = exp(-pow(c / jw, 2.0)) * smoothstep(0.9, 1.4, d) * exp(-d / 5.0);
    float knots = 0.35 + 1.6 * pow(0.5 + 0.5 * sin(d * 5.0 - uTime * 0.25), 6.0);
    float jvis = r < R ? 0.0 : 1.0;
    cool += uYso.w * jvis * jet * knots * 2.0;
    hot += uYso.w * jvis * jet * knots * 0.5;
  }
  // The erupting bubble: a faint shell, dim inside.
  for (int k = 0; k < ${MAX_FLARES}; k++) {
    if (uFlB[k].z <= 0.0) continue;
    vec3 c = uFl[k].xyz * (R + uFlB[k].x);
    float d = length(P - c.xy) / uFlB[k].y;
    float shell = exp(-pow((d - 1.0) / 0.06, 2.0)) * pow(fbm(vec3(P * 0.012, 1.7)), 2.0) * 2.4;
    float vis = r < R && c.z < 0.0 ? 0.0 : 1.0;
    // The cavity: plasma swept out behind the front.
    hot *= 1.0 - 0.6 * min(uFlB[k].z, 1.0) * vis * smoothstep(1.0, 0.55, d);
    hot += uFlB[k].z * shell * vis;
  }
  // Real light: the corona and everything round the disk lose weight to the disk.
  if (r >= R) { hot *= uOff; cool *= uOff; }
  // M1-67: knots of shed gas round a Wolf-Rayet star, not to scale.
  // The true nebula is 45 million times the star's width; it shows as the view pulls back.
  if (uWind.z > 0.0 && r > R) {
    // The nebula hangs in space: a drag turns it with the camera.
    vec2 Pc = (uCamM * vec3(P, 0.0)).xy;
    float rr = length(Pc) / (R * uWind.w);
    // The knots crowd along one axis, as in the JWST picture.
    float ang = atan(Pc.y, Pc.x);
    float axis = 0.45 + 0.55 * pow(cos(ang - 0.9), 2.0);
    vec3 nq = vec3(Pc / (R * uWind.w) * 2.6, 1.3 + uTime * 0.002);
    vec3 nw = vec3(fbm(nq * 0.7 + 3.0), fbm(nq * 0.7 + 7.0), 0.0);
    float kn = smoothstep(0.42, 0.72, fbm(nq + 0.7 * nw));
    float env = smoothstep(0.2, 0.65, rr) * exp(-pow(max(rr - 0.85, 0.0) / 0.4, 2.0));
    float neb = env * axis * uWind.z;
    cool += neb * (0.16 + 1.0 * kn * kn);
    hot += neb * 0.15 * kn;
  }
  // VY CMa: Hubble's nebula of dust arcs and knots, thrown off mostly to the south and west.
  // Not to scale: the true nebula is about a thousand times the star's width.
  if (uNebArc > 0.0 && r > R) {
    // The nebula hangs in space: a drag turns it with the camera.
    vec2 Pc = (uCamM * vec3(P, 0.0)).xy / R;
    float rr = length(Pc);
    float side = 0.3 + 0.7 * smoothstep(-0.3, 0.9, dot(Pc / rr, vec2(-0.6, -0.8)));
    // Each arc is a loop of ejected dust, centred a little off the star.
    float arcs = 0.0;
    for (int k = 0; k < 5; k++) {
      float fk = float(k), a0 = fk * 2.4 + 1.1;
      vec2 c = vec2(cos(a0), sin(a0)) * (0.5 + 0.35 * fk);
      vec2 dc = Pc - c;
      // The loop wobbles and frays, so it never reads as a drawn circle.
      float wob = 0.5 * (fbm(vec3(dc * 1.2, fk + 4.0)) - 0.5);
      float d = abs(length(dc) - (1.9 + 0.9 * fk) - wob) / (0.14 + 0.06 * fk);
      float span = smoothstep(-0.1, 0.7, cos(atan(dc.y, dc.x) - (fk * 1.9 + 3.8)));
      arcs += exp(-d * d) * span * (0.6 + 0.8 * fbm(vec3(dc * 3.0, fk)));
    }
    vec3 nq = vec3(Pc * 0.9, 2.0 + uTime * 0.002);
    vec3 nw = vec3(fbm(nq * 0.7 + 3.0), fbm(nq * 0.7 + 7.0), 0.0);
    float kn = smoothstep(0.45, 0.75, fbm(nq + 0.7 * nw));
    float env = smoothstep(1.05, 1.8, rr) * exp(-rr / 4.5);
    // A soft reflection glow fills the nebula, brightest on its heavy side.
    float fill = 0.3 * side * (0.5 + fbm(nq * 0.5 + 9.0));
    float neb = uNebArc * env * side * (0.7 * arcs + 0.9 * kn * kn + fill);
    cool += neb;
    hot += neb * 0.4;
  }
  // WR 140: each close pass of the pair puffs out a soot shell, every 7.9 years.
  // The shells nest at even steps and drift out; JWST counts more than 17.
  // JWST MIRI shows near-full nested rings, brightest up and right.
  if (uShell.x > 0.0 && r > R) {
    // The shells hang in space: a drag turns them with the camera.
    vec2 Pc = (uCamM * vec3(P, 0.0)).xy / R;
    float ang = atan(Pc.y, Pc.x);
    // The dust is thickest where the wind collision cone points.
    float side = 0.5 + 0.5 * cos(ang - 1.3);
    float fan = 0.3 + 0.7 * side;
    // A broad plume of old dust trails up and left.
    float dp = mod(ang - 2.6 + 3.14159, 6.28318) - 3.14159;
    float plume = 0.1 * smoothstep(1.1, 0.2, abs(dp));
    {
      // The ring's frame: x along the bright side.
      vec2 lc = abs(vec2(dot(Pc, vec2(cos(1.3), sin(1.3))), dot(Pc, vec2(-sin(1.3), cos(1.3)))));
      // A cone's section is flatter than a circle: a superellipse gives the boxy arcs.
      float pw = 2.2;
      float rad = pow(pow(lc.x, pw) + pow(lc.y, pw), 1.0 / pw) / uShell.y;
      // Each shell is a thin sheet: the eye sums the dust along its line of sight.
      // The column peaks at the sheet's inner edge and fades inward, so haze fills the gaps.
      float base = fract(uShell.z), k0 = ceil(rad - base), dens = 0.0;
      for (int j = 0; j < 4; j++) {
        float a = k0 + float(j) + base, b = a - 0.16, e = 0.02 * a;
        float c = sqrt(max(a * a - rad * rad, 0.0) + e) - sqrt(max(b * b - rad * rad, 0.0) + e);
        dens += c / sqrt(0.32 * a) * exp(-a / 7.0) * smoothstep(1.4, 2.4, a) * smoothstep(19.0, 13.0, a);
      }
      // Each shell keeps its own clumps as it drifts out.
      float clump = 0.55 + 0.8 * fbm(vec3(cos(ang) * 5.0, sin(ang) * 5.0, (k0 - floor(uShell.z)) * 1.7));
      float haze = plume * exp(-rad / 9.0) * smoothstep(1.5, 3.0, rad);
      cool += uShell.x * uDisk.x * (dens * fan * clump + haze) * (0.5 * uOff + 0.25 + 0.3 * uFar);
    }
  }
  // Fomalhaut's dust belts (Tom, 2026-11-24: a real ringed star), scaled from 133 AU to a few radii.
  // A narrow main belt with a sharp inner edge, its centre a little off the star; a faint inner belt;
  // and the dust cloud once called Fomalhaut b. The dust is thin: it glows with scattered starlight
  // and barely dims the star. Tilted, so an ellipse; the star hides the far half.
  // uRing.yz: the belt's centre in R; uRing.w: the minor ratio, its sign the near half.
  // uRing2: the major axis's angle, the glow, the inner belt's radius, the main belt's radius.
  // uRing3: the dust cloud's weight, the belt's outer width, the clump strength.
  if (uRing.x > 0.0) {
    vec2 d = P / R - uRing.yz;
    float ca = cos(uRing2.x), sa = sin(uRing2.x), k = abs(uRing.w);
    vec2 e = vec2(ca * d.x + sa * d.y, -sa * d.x + ca * d.y);
    // Back in the belt's own plane, undoing the tilt.
    vec2 pl = vec2(e.x, e.y / k);
    float rho = length(pl), rb = uRing2.w;
    float ang = atan(pl.y, pl.x);
    if (uRing3.w > 0.5) {
      // J1407b: 37+ concentric rings with exomoon gaps eclipsing V1400 Centauri in front.
      float rf = rho / rb;
      float inSpan = smoothstep(uRing2.z / rb, uRing2.z / rb + 0.03, rf) * smoothstep(1.03, 0.96, rf);
      // Multi-scale concentric ringlet optical depth plus three exomoon-carved gaps.
      float b1 = 0.5 + 0.5 * sin(rf * 72.0 + 1.1 * sin(rf * 17.0));
      float b2 = 0.5 + 0.5 * sin(rf * 185.0 - 0.8 * cos(rf * 31.0));
      float b3 = 0.5 + 0.5 * sin(rf * 390.0);
      float id = floor(rf * 38.0);
      float vary = 0.45 + 0.55 * fract(sin(id * 127.1 + 311.7) * 43758.5453);
      float gap1 = 1.0 - 0.96 * exp(-pow((rf - 0.61) / 0.028, 2.0));
      float gap2 = 1.0 - 0.88 * exp(-pow((rf - 0.37) / 0.014, 2.0));
      float gap3 = 1.0 - 0.82 * exp(-pow((rf - 0.82) / 0.011, 2.0));
      // Subtle Keplerian shimmer along each ringlet.
      float shim = 0.85 + 0.25 * fbm(vec3(cos(ang - uTime * 0.06 / max(rf, 0.15)) * 4.0, sin(ang - uTime * 0.06 / max(rf, 0.15)) * 4.0, rf * 18.0));
      float tau = inSpan * vary * (0.35 + 0.45 * b1 + 0.3 * b2 + 0.15 * b3) * gap1 * gap2 * gap3 * shim;
      // Companion planet sits at ring centre; soft tapering penumbra fades away from V1400 Centauri.
      float rp = 0.22;
      float plMask = smoothstep(rp * 1.08, rp * 0.92, length(d));
      float farSide = step(0.0, e.y * sign(uRing.w));
      float plHide = plMask * farSide;
      vec2 toS = normalize(-uRing.yz + 1e-4);
      vec2 away = -toS;
      float along = dot(d, away);
      float perp = abs(d.x * away.y - d.y * away.x);
      float penW = rp * (0.96 + 0.22 * max(along, 0.0));
      float pSh = 1.0 - 0.62 * smoothstep(0.0, rp * 0.7, along) * smoothstep(penW * 1.45, penW * 0.55, perp) * exp(-max(along, 0.0) * 0.9);
      // Dense rings eclipse the star while exomoon gaps transmit starlight.
      float occ = clamp(tau * 0.8, 0.0, 0.8);
      hot *= (1.0 - occ * step(r, R)) * (1.0 - plMask);
      cool *= (1.0 - occ * step(r, R)) * (1.0 - plMask);
      // Warm starlight lights the rings; near arcs cross over the planet.
      float distS = max(length(P / R), 0.7);
      float lit = (0.42 + 0.85 / (0.35 + distS * 0.45)) * pSh * (0.8 + 0.35 * smoothstep(0.0, -0.7 * rb * k, e.y * sign(uRing.w)));
      // Thin sunlit crescent rim glows on the companion facing V1400 Centauri.
      float rim = exp(-pow((length(d) - rp * 0.98) / 0.025, 2.0)) * smoothstep(-0.1, 0.7, dot(normalize(d + 1e-4), toS));
      cool += uRing.x * uDisk.x * rim * 0.85 * (1.0 - occ * (1.0 - farSide));
      // Rings over the disk show backlit, so they glow less there.
      float front = 1.0 - 0.75 * smoothstep(R * 1.02, R * 0.98, r);
      cool += uRing.x * uRing2.y * uDisk.x * tau * lit * front * (1.0 - plHide) * (0.45 * uOff + 0.35 + 0.25 * uFar);
    } else {
      // Clumps along the belt, as Hubble and JWST show it.
      // The clumps scale with the belt, so they hold as it grows to its true size.
      float clump = 0.55 + uRing3.z * fbm(vec3(cos(ang) * 3.0, sin(ang) * 3.0, rho * 9.0 / rb));
      float belt = smoothstep(rb * 0.9, rb * 0.97, rho) * exp(-max(rho - rb * 0.97, 0.0) / (rb * uRing3.y));
      float inner = uRing2.z <= 0.0 ? 0.0 : 0.22 * exp(-pow((rho - uRing2.z) / (0.08 * rb), 2.0));
      vec2 cp = vec2(-0.45, 0.72) * rb;
      float cloud = 0.45 * uRing3.x * exp(-dot(pl - cp, pl - cp) / (0.03 * rb * rb));
      float hide = e.y * sign(uRing.w) > 0.0 && r < R ? 0.0 : 1.0;
      // Dust scatters forward: the near half glows a little brighter.
      float fwd = 0.75 + 0.5 * smoothstep(0.0, -0.8 * rb * k, e.y * sign(uRing.w));
      float L = ((belt + inner) * clump + cloud) * fwd * hide;
      cool += uRing.x * uRing2.y * uDisk.x * L * (0.5 * uOff + 0.25 + 0.3 * uFar);
      // The thin dust over the disk dims it only faintly.
      hot *= 1.0 - 0.08 * belt * hide * step(r, R);
    }
  }
  hot *= shade;
  // Beta Lyrae's partner: its disc and stream are gas in the volume pass.
  // Here only the jets: thin flows from the disc's faces, with knots that travel out.
  if (uBin.w > 0.0) {
    vec2 dq = P / R - uBin.xy;
    vec2 nx = length(uBinN.xy) > 1e-3 ? normalize(uBinN.xy) : vec2(0.0, 1.0);
    float u = dot(dq, vec2(nx.y, -nx.x)), jy = abs(dot(dq, nx));
    // The donor hides the jets behind it.
    float vis = uBin.z > 0.0 ? 1.0 : step(R, r);
    float jet = exp(-pow(u / (0.05 + 0.05 * jy), 2.0)) * smoothstep(uBinD.y, uBinD.y + 0.5, jy) * exp(-jy / 2.5);
    cool += uBinD.z * uDisk.x * uOff * 0.7 * jet * vis * (0.5 + fbm(vec3(jy * 2.0 - uTime * 0.5, u * 5.0, 1.0)));
    // The hidden star shows only as a soft glow through the gas: no hard disc of its own.
    float dd = length(dq);
    cool += vis * uDisk.x * uOff * 0.5 * exp(-dd * dd / 0.3);
  }
  // Epsilon Aurigae: vast tilted dusty disc round a hidden B5V star eclipsing the supergiant.
  // Samples a 512x96x32 polar Worley-billow volume baked once on first show (QBAKE uWhich 2).
  if (uDiscE.x > 0.0) {
    vec3 C = vec3(uDiscE.y, -0.22, 2.2);
    vec3 Cv = C * uCamM;
    float Rd = uDiscE.z * 1.12;
    vec2 offC = P / R - Cv.xy;
    float b2 = dot(offC, offC);
    if (b2 < Rd * Rd) {
      // Tilted 11 degrees toward the eye and canted across the sky, after the Spitzer view.
      vec3 nD = normalize(vec3(-0.14, 0.975, 0.19));
      vec3 uD = normalize(cross(vec3(0.0, 0.0, 1.0), nD));
      vec3 vD = cross(nD, uD);
      vec3 w0 = uCamM * vec3(P / R, 0.0);
      vec3 dir = uCamM[2];
      float zSph = sqrt(max(Rd * Rd - b2, 0.0));
      float zStar = r < R ? sqrt(max(1.0 - (r / R) * (r / R), 0.0)) : -5.0;
      float Hmax = uDiscE.w * 1.6;
      float h0 = dot(w0 - C, nD), hd = dot(dir, nD);
      float zLo = Cv.z - zSph, zHi = Cv.z + zSph;
      if (abs(hd) > 1e-4) {
        float za = (-Hmax - h0) / hd, zb = (Hmax - h0) / hd;
        zLo = max(zLo, min(za, zb));
        zHi = min(zHi, max(za, zb));
      } else if (abs(h0) > Hmax) { zHi = zLo - 1.0; }
      zLo = max(zLo, zStar);
      if (zHi > zLo + 1e-3) {
        float T = 1.0, scHot = 0.0, scCool = 0.0;
        const int ND = 40;
        float dt = (zHi - zLo) / float(ND);
        // Interleaved gradient noise breaks step bands cleanly, as in 3C 273.
        float jq = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
        for (int i = uZero; i < ND; i++) {
          float z = zHi - (float(i) + 0.5 + jq) * dt;
          vec3 w = w0 + z * dir;
          vec3 d = w - C;
          float h = dot(d, nD);
          vec2 pl = vec2(dot(d, uD), dot(d, vD));
          float rc = length(pl);
          float rf = rc / uDiscE.z;
          if (rf > 1.1 || rf < 0.06) continue;
          // Flared height: thin round the B-star cavity, thickening outward.
          float H = uDiscE.w * (0.28 + 0.72 * pow(clamp(rf, 0.0, 1.0), 1.2));
          float yu = h / max(H, 0.02);
          if (abs(yu) > 1.35) continue;
          float phi = atan(pl.y, pl.x);
          // Lookup turns smoothly with time; .r is Worley dust density, .g is baked self-shade.
          vec2 t = texture(uBandBake, vec3((phi - uTime * 0.045) / TAU, (rf - 0.06) / 1.04, clamp(yu * 0.5 + 0.5, 0.0, 1.0))).rg;
          float dd = t.x;
          if (dd < 0.004) continue;
          // Directional self-shading per billow (QBAKE style).
          float selfSh = 0.06 + exp(-1.85 * t.y);
          // Blazing supergiant at (0,0,0) backlights wispy dust rims and eclipsing edges.
          float rS = max(length(w), 0.35);
          float rim = smoothstep(0.28, 1.15, abs(yu)) * 0.9 + 0.5 * smoothstep(0.66, 1.02, rf);
          float superL = uDiscE.x * uDisk.x * (0.8 / (0.28 + rS * rS * 0.25)) * (0.25 + rim) * selfSh;
          // Hidden B5V companion at C lights the inner dust cavity in pearly blue-white.
          float bCav = uDiscE.x * uDisk.x * (0.95 / (0.08 + rf * rf * 5.2)) * exp(-yu * yu * 0.7) * selfSh;
          // Subtle warm-umber dust scatter keeps the brooding left wing readable in space.
          float amb = uDiscE.x * uDisk.x * 0.45 * (0.35 + 0.65 * smoothstep(-0.3, 0.9, yu)) * selfSh;
          float sw = T * dd * dt * 1.45;
          scHot += sw * (superL * 0.95 + amb * 0.9 + bCav * 0.25);
          scCool += sw * (superL * 0.2 + amb * 0.25 + bCav * 0.95);
          T *= exp(-dd * dt * 3.8);
          if (T < 0.015) break;
        }
        hot = hot * T + scHot;
        cool = cool * T + scCool;
        // Hidden B5V star's crisp pearly heart peeking through the central dust cavity.
        float bCore = T * uDiscE.x * uDisk.x * (0.65 * exp(-b2 / 0.008) + 0.28 * exp(-b2 / 0.06));
        hot += bCore * 0.35;
        cool += bCore * 0.95;
      }
    }
  }
  // A partner star. VFTS 352: a twin O star in contact; the envelopes merge in a neck.
  // A smooth union of the two disks draws the peanut; side on it shows, end on it hides.
  // Mothra: a small blue supergiant apart from the gold one, in the cool channel.
  if (uPair.w > 0.0) {
    // The twin's centre in the stretched plane, so it stays where it stands.
    vec2 c2 = uPair.xy * R;
    c2 -= tAx * dot(c2, tAx) * tide / (1.0 + tide);
    float r2 = length(P - c2);
    float Rt = R * uPair2.x;
    // The blend reaches across the gap between the twins, so a narrow waist forms.
    float k = 1.1 * R;
    float hm = clamp(0.5 + 0.5 * (r2 - r) / k, 0.0, 1.0);
    float du = mix(r2 - Rt, r - R, hm) - k * hm * (1.0 - hm);
    bool inTwin = r2 < Rt;
    // The twin's face: the same granules and swirls as the primary's.
    float mu2 = sqrt(max(1.0 - r2 * r2 / (Rt * Rt), 0.0));
    vec3 n2 = normalize(vec3((P - c2) / Rt, max(mu2, 0.02)));
    vec3 q2 = uToSun * n2 + vec3(3.7, 1.3, 5.1);
    if (uPair2.y > 0.0) {
      // A contact pair shares one envelope: the limb darkens to its outline only.
      if (du < 0.0) {
        float x = clamp(-du / R, 0.0, 1.0);
        float limbE = pow(max(sqrt(max(2.0 * x - x * x, 0.0)), 0.02), uTex.w);
        // Gravity darkens the waist, where the two stars meet.
        float waist = 1.0 - 0.15 * (1.0 - abs(2.0 * hm - 1.0));
        float g2 = smoothstep(-0.05, 0.9, cells(q2 * uTex.x + vec3(0.0, 0.0, tb * 7.5)));
        float t2 = fbm(q2 * uTex.y + vec3(0.0, 0.0, tb * 1.2));
        float L2 = uDisk.x * (1.0 + uDisk.y * ((g2 - 0.6) * 0.35 + (t2 - 0.5) * 1.6)) * limbE * waist;
        if (r < R) {
          // The primary's face takes the envelope's limb in place of its own.
          float muP = sqrt(max(1.0 - r * r / (R * R), 0.0));
          float hotP = hot * limbE / pow(max(muP, 0.02), uTex.w) * waist;
          // A twin in front covers it, its edge feathered so no seam shows.
          float wT = uPair.z > 0.0 ? smoothstep(Rt + 0.12 * R, Rt - 0.12 * R, r2) : 0.0;
          hot = mix(hotP, L2, wT);
        } else { hot = L2; cool *= 0.2; }
      }
    } else if (inTwin && (uPair.z > 0.0 || r >= R)) {
      // A partner apart: the primary hides it behind; in front it covers the primary.
      float tex2 = 1.0 + uDisk.y * 0.6 * (fbm(vec3((P - c2) / Rt * 6.0, tb * 3.0)) - 0.5);
      float L2 = uDisk.x * tex2 * pow(max(mu2, 0.02), uTex.w);
      if (uPair2.z > 0.0) { cool = 1.3 * L2; hot = 0.0; } else { hot = L2; cool *= 0.2; }
    }
  }
  o = vec4(max(hot, 0.0), max(cool, 0.0), 0.0, 1.0) * vec4(vec3(1.0 + uBeat.y), 1.0);
}`;

/* ---------- the disk pass in versions (Tom, 2026-11-25: it crashed Edge and Zen) ---------- */
// D3D's compiler took 45 s on SKY with every feature in it, and the GPU process died.
// Each version holds only its star's features: an unused feature uniform becomes a zero constant,
// so its branch is dead code and D3D drops it. A plain star's version compiles in about 5 s.
// Each entry: the uniform, its type, on in this frame's data, on for a star's data.
// No flare: the hot spot's uniform when it is off.
const HOT0 = new Float32Array(4);
const SKY_FEATURES: [string, string, (v: RenderFrame) => boolean, (B: StarSpec) => boolean][] = [
  ['uHole', 'vec4', v => v.hole[0] > 0, B => !!B.hole],
  ['uBeam', 'vec4', v => v.beam[3] > 0, B => B.beam > 0],
  ['uCloud', 'vec4', v => v.band.clouds[0] > 0, B => B.clouds?.[0] > 0],
  ['uYso', 'vec4', v => v.yso[3] > 0, B => B.yso?.[3] > 0],
  ['uLump', 'vec4', v => v.lump[0] > 0, B => B.lump?.[0] > 0],
  ['uBeat', 'vec4', v => v.beat[3] > 0, B => !!B.beat],
  ['uNebArc', 'float', v => (v.band.nebArc ?? 0) > 0, B => B.nebArc! > 0],
  ['uWind', 'vec4', v => v.band.wind[0] > 0 || v.band.wind[2] > 0, B => B.wind?.[0] > 0 || B.wind?.[2] > 0],
  ['uCore', 'float', v => v.band.core > 0, B => B.core > 0],
  ['uNs', 'vec4', v => v.ns[0] > 0, B => !!B.ns],
  ['uRing', 'vec4', v => v.ring[0] > 0, B => !!B.ring],
  ['uShell', 'vec4', v => v.shell[0] > 0, B => !!B.shells],
  ['uPair', 'vec4', v => v.pair[3] > 0, B => !!B.pair],
  ['uStarspot', 'vec4', v => v.band.starspot[0] > 0, B => B.starspot?.[0] > 0],
  ['uSpotSz', 'float', v => v.band.starspot[0] > 0, B => B.starspot?.[0] > 0],
  ['uDiscE', 'vec4', v => v.band.discE[0] > 0, B => B.discE?.[0] > 0],
  ['uBin', 'vec4', v => v.bin[3] > 0, B => !!B.bin],
];
// The SKY source for one set of features that are on.
function skySource(on: Set<string>) {
  // One uniform a line, so each can turn into a constant on its own.
  let src = SKY.replace(/^uniform (vec4|float) ([^;[]+);/gm, (m, t: string, names: string) => names.split(',').map(n => `uniform ${t} ${n.trim()};`).join('\n'));
  for (const [u, t] of SKY_FEATURES) if (!on.has(u)) src = src.replace(`uniform ${t} ${u};`, `const ${t} ${u} = ${t}(0.0);`);
  // A hole's version draws only the hole: the star's code after it is dead.
  if (on.has('uHole')) src = src.replace('if (uHole.x > 0.0) { o = holeTrace(P); return; }', 'o = holeTrace(P); return;');
  return src;
}
// The features a star's data turns on.
const starOn: (B: StarSpec) => Set<string> = B => new Set(SKY_FEATURES.filter(f => f[3](B)).map(f => f[0]));
const skyKey: (on: Set<string>) => string = on => SKY_FEATURES.filter(f => on.has(f[0])).map(f => f[0]).join(',');

/* ---------- strands: one camera-facing ribbon per thread ---------- */
// Kinds: 0 loop, 1 ribbon, 2 rope, 3 prominence, 4 erupting prominence.
const STRAND_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aA;
layout(location = 1) in vec4 aB;
layout(location = 2) in vec4 aC;
layout(location = 3) in vec4 aD;
uniform mat3 uRot;
// A pulsar's bent light: on, and its compactness; the crust bends the same way in the disk pass.
uniform vec2 uBend;
vec3 bendP(vec3 p) {
  if (uBend.x <= 0.0) return p;
  float rho = length(p), q = length(p.xy);
  if (q < 1e-4) return p;
  float ca = 1.0 - (1.0 - p.z / rho) * (1.0 - uBend.y);
  return vec3(p.xy * rho * sqrt(max(1.0 - ca * ca, 0.0)) / q, ca * rho);
}
uniform vec4 uView;
uniform vec2 uRes;
out float vV, vS, vI, vDrain, vPh, vKind, vHgt, vU;
out vec3 vP;
const float R = ${R.toFixed(1)};
const int N = ${NS};
float hv(float i) { i = fract(i * 0.1031); i *= i + 33.33; return fract(i * (i + i)); }
float nv(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hv(i), hv(i + 1.0), f); }
vec3 curve(float s) {
  vec3 A = aA.xyz, B = aB.xyz;
  float om = acos(clamp(dot(A, B), -1.0, 1.0));
  vec3 base = om < 1e-4 ? A : (sin((1.0 - s) * om) * A + sin(s * om) * B) / sin(om);
  vec3 side = normalize(cross(A, B) + vec3(1e-6));
  vec3 up = normalize(base * cos(aB.w) + side * sin(aB.w));
  // Steep legs, a round top: a semi-ellipse.
  float lift = aA.w * sqrt(max(4.0 * s * (1.0 - s), 0.0));
  vec3 p = base * R + up * lift;
  if (aD.x > 0.0) {
    vec3 tng = normalize(B - A + vec3(1e-6));
    // An erupting rope swells into a bulb: its upper legs bow outward.
    if (aD.w == 2.0 || aD.w == 4.0 || aD.w == 6.0) p -= tng * sin(6.2832 * s) * 0.3 * max(aA.w - 30.0, 0.0);
    vec3 ax2 = normalize(cross(up, tng));
    float a = aD.y * 6.2832 * s + aD.z;
    p += aD.x * sqrt(sin(3.14159 * s)) * (cos(a) * up + sin(a) * ax2);
  }
  return p;
}
vec2 px(vec3 p) { return ((p.xy - uView.xy) / uView.zw * 0.5 + 0.5) * uRes; }
void main() {
  int i = gl_VertexID >> 1;
  float side = (gl_VertexID & 1) == 0 ? -1.0 : 1.0;
  float s = float(i) / float(N - 1);
  float ds = 0.5 / float(N - 1);
  vec3 c = curve(s);
  vec3 p = bendP(uRot * c);
  vec3 p1 = bendP(uRot * curve(min(s + ds, 1.0))), p0 = bendP(uRot * curve(max(s - ds, 0.0)));
  vec2 sp = px(p);
  vec2 t2 = px(p1) - px(p0);
  vec2 tn = length(t2) > 1e-4 ? normalize(t2) : vec2(1.0, 0.0);
  vec2 nr = vec2(-tn.y, tn.x);
  float ppm = uRes.y / (2.0 * uView.w);
  float wpx = aC.x * ppm;
  // A plasma tube: its along coordinate counts in tube widths.
  float om = acos(clamp(dot(aA.xyz, aB.xyz), -1.0, 1.0));
  vU = s * (om * R + 1.6 * aA.w) / max(aC.x, 0.5);
  // A tube swells and pinches along its length, and thins at its feet.
  if (aD.w >= 5.0) wpx *= (0.6 + 0.75 * nv(vU * 0.35 + aC.z * 5.3)) * mix(0.55, 1.0, smoothstep(0.0, 0.18, min(s, 1.0 - s)));
  float wq = max(wpx, 1.5);
  // A thread seen along its length looks brighter: a longer path.
  vec3 t3 = normalize(p1 - p0 + vec3(1e-6));
  // Ribbons lie in the dense chromosphere, so they get no path boost.
  float los = aD.w == 1.0 || aD.w == 7.0 ? 1.0 : 1.0 / max(length(t3.xy), 0.3);
  vI = aC.y * (wpx / wq) * los;
  vV = side;
  vS = s;
  vDrain = aC.w;
  vPh = aC.z;
  vKind = aD.w;
  vHgt = length(c) - R;
  vP = p;
  vec2 q = sp + nr * side * wq * 1.6;
  gl_Position = vec4(q / uRes * 2.0 - 1.0, 0.0, 1.0);
}`;

const STRAND_FS = `${HEAD}
uniform float uTime, uRain, uGain;
in float vV, vS, vI, vDrain, vPh, vKind, vHgt, vU;
in vec3 vP;
out vec4 o;
const float R = ${R.toFixed(1)};
// A fract hash: sin of large numbers loses precision on some mobile GPUs.
float hh(float i) { i = fract(i * 0.1031); i *= i + 33.33; return fract(i * (i + i)); }
float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hh(i), hh(i + 1.0), f); }
float n2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hh(i.x + 57.0 * i.y), b = hh(i.x + 1.0 + 57.0 * i.y);
  float c = hh(i.x + 57.0 * (i.y + 1.0)), d = hh(i.x + 1.0 + 57.0 * (i.y + 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
// A plasma tube's light across and along it: braided threads, knots, a ragged edge.
float tube(float v, float u, float sd) {
  // The tube wanders sideways, and its edge frays.
  float x = v * 1.6 + 0.45 * (n1(u * 0.5 + sd * 3.1) - 0.5);
  x *= 1.0 + 0.35 * (n2(vec2(x * 2.0, u * 0.9 + sd)) - 0.5);
  float body = exp(-2.2 * x * x);
  // Two thread layers wind opposite ways, so the threads cross and merge.
  float a = n2(vec2(x * 2.6 + u * 0.32, u * 0.22 + sd * 7.0));
  float b = n2(vec2(x * 3.4 - u * 0.27, u * 0.3 + sd * 11.0));
  float th = a * b * 2.4;
  // Knots: bright blobs that ride along the tube.
  float kn = n1(u * 0.45 - uTime * 0.12 + sd * 13.0);
  return body * (0.3 + th * th) * (0.45 + 1.1 * kn * kn);
}
void main() {
  float prof = vKind >= 5.0 ? tube(vV, vU, vPh) : exp(-5.12 * vV * vV);
  // The sun hides what stands behind it.
  float r = length(vP.xy);
  float zs = sqrt(max(R * R - r * r, 0.0));
  float vis = max(smoothstep(R - 0.8, R + 0.8, r), smoothstep(-1.5, 0.8, vP.z - zs));
  // The cool chromosphere dims the feet, except on the ribbons.
  float feet = vKind == 1.0 || vKind == 7.0 ? 1.0 : mix(0.35, 1.0, smoothstep(0.0, 6.0, vHgt));
  float foot = min(vS, 1.0 - vS);
  // Upflows: faint ripples that climb from the feet.
  float rip = 1.0 + 0.22 * sin(6.2832 * (foot * 7.0 - uTime * 0.32 + vPh)) * (1.0 - smoothstep(0.08, 0.4, foot));
  float I = vI * rip * (1.0 - 0.72 * vDrain * smoothstep(0.0, 0.5, foot + 0.25 * vDrain));
  // Rain: knots fall down both legs as the loop drains.
  if (vDrain > 0.0) {
    float k = 0.0;
    for (int j = 0; j < 3; j++) {
      float u = clamp(vDrain * 1.5 - float(j) * 0.25, 0.0, 1.0);
      if (u <= 0.0 || u >= 1.0) continue;
      float at = 0.48 * u * u;
      float w = 0.012 + 0.01 * u;
      k += exp(-pow((foot - (0.5 - at)) / w, 2.0)) * (1.0 - u * 0.6);
    }
    I += vI * uRain * k * 1.6;
  }
  // An erupting rope: knots of cool plasma ride its fibres, so it reads as torn plasma, not a hose.
  if (vKind == 2.0) {
    float fr = vS * 26.0 + vPh * 7.3 - uTime * 0.15;
    float kr = n1(fr) * 0.6 + n1(fr * 2.3 + 3.0) * 0.6;
    I *= 0.25 + 1.3 * kr * kr;
  }
  // Prominences: knots of cool plasma slide down toward the feet.
  if (vKind >= 3.0 && vKind < 5.0) {
    float fl = foot * 40.0 + uTime * 0.6 + vPh * 13.0;
    float kn = n1(fl) * 0.7 + n1(fl * 2.7 + 5.0) * 0.5;
    I *= 0.35 + 1.1 * kn * kn;
  }
  float cf = vKind == 5.0 ? 0.0 : vKind == 2.0 || vKind == 6.0 ? 0.8 : vKind == 1.0 || vKind == 7.0 ? 0.5 : vKind >= 3.0 ? 1.0 : 0.0;
  float L = I * prof * vis * feet * uGain;
  o = vec4(L * (1.0 - cf), L * cf, 0.0, 1.0);
}`;

/* ---------- black hole tidal-disruption streaks (after Galaxy & Event horizon) ---------- */
// Instanced motion-aligned quads drawn into hdr before bloom; negative size flags a polar jet spark.
const TDE_VS = `${HEAD}
layout(location = 0) in vec4 aA;
layout(location = 1) in vec4 aB;
uniform mat3 uRot;
uniform vec4 uView, uHole;
uniform vec2 uRes;
uniform float uGain;
// The swirl's dot radius in device pixels; 0 draws the TDE streaks.
uniform float uFine;
out vec2 vUv, vCol, vTrail;
const float R = ${R.toFixed(1)}, BCRIT = ${BCRIT.toFixed(3)};
void main() {
  float lx = float((gl_VertexID & 1) * 2 - 1);
  float ly = float((gl_VertexID >> 1) * 2 - 1);
  float c = cos(uHole.y), s = sin(uHole.y);
  vec3 ap = aA.xyz, av = aB.xyz;
  // Each swirl copy sits at its own azimuth on the same orbit.
  if (uFine > 0.0) {
    float k = float(gl_InstanceID % ${SWIRL_COPIES});
    vec3 hq = fract(vec3(k * 0.6180339, k * 0.4142136, k * 0.7320508) + aA.w * 7.13);
    float a = k * 6.2831853 / ${SWIRL_COPIES}.0 + hq.x * 0.9;
    float ca = cos(a), sa = sin(a), rj = 1.0 + (hq.y - 0.5) * 0.12;
    ap = vec3((ca * ap.x - sa * ap.z) * rj, ap.y + (hq.z - 0.5) * 0.25, (sa * ap.x + ca * ap.z) * rj);
    av = vec3(ca * av.x - sa * av.z, av.y, sa * av.x + ca * av.z);
  }
  // Hole frame to view space, matching vFrame in holeTrace.
  vec3 pv = uRot * vec3(ap.x, c * ap.y - s * ap.z, s * ap.y + c * ap.z);
  vec3 vv = uRot * vec3(av.x, c * av.y - s * av.z, s * av.y + c * av.z);
  // Gravitational lensing bends the far side of the debris stream over and under the shadow.
  float b = length(pv.xy);
  float beh = smoothstep(1.2, -2.2, pv.z);
  float lensW = beh * smoothstep(28.0, 2.0, -pv.z);
  float bApp = 0.5 * (b + sqrt(b * b + 4.0 * BCRIT * BCRIT * lensW));
  vec2 pos2 = b > 1e-4 ? pv.xy * (bApp / b) : pv.xy;
  float occ = 1.0 - beh * smoothstep(1.35, 0.95, b);
  float sc = R / BCRIT;
  float ppr = sc * uRes.y / max(2.0 * uView.w, 1e-3);
  float sz = abs(aA.w);
  float spd = length(vv.xy);
  float radPx = clamp(sz * max(0.095 * ppr, 1.45), 1.5, 24.0);
  float lenPx = clamp(spd * ppr * 2.8, radPx, radPx * 9.5);
  // The swirl draws fixed-size dots with a short faint trail behind.
  float lead = 0.35;
  if (uFine > 0.0) {
    radPx = uFine * (0.7 + 0.3 * sz);
    lenPx = clamp(spd * ppr * 0.8, radPx, radPx * 4.0);
    lead = 1.0;
  }
  vTrail = vec2(1.0 - radPx / lenPx, lenPx / radPx);
  vec2 dir = spd > 1e-4 ? vv.xy / spd : vec2(1.0, 0.0);
  vec2 nrm = vec2(-dir.y, dir.x);
  vec2 offPx = dir * (lx * lenPx - lead * (lenPx - radPx)) + nrm * (ly * radPx);
  vec2 ndc = (pos2 * sc - uView.xy) / uView.zw + offPx * 2.0 / uRes;
  gl_Position = vec4(ndc, 0.0, 1.0);
  // Relativistic Doppler beaming shifts approaching gas toward cool blue-white.
  float jet = aA.w < 0.0 ? 1.0 : 0.0;
  float beta = clamp(vv.z * 0.95, -0.55, 0.55);
  float dop = clamp(1.0 / (1.0 - beta), 0.45, 2.4);
  float coolM = clamp(jet * 0.92 + smoothstep(-0.12, 0.52, beta) * 0.72 + smoothstep(1.1, 3.0, aB.w) * 0.35, 0.0, 1.0);
  float L = aB.w * occ * pow(dop, 1.6) * uGain * (uFine > 0.0 ? 2.0 : 1.0);
  vUv = vec2(lx, ly);
  vCol = vec2(L * (1.0 - coolM), L * coolM);
}`;
const TDE_FS = `${HEAD}
uniform float uFine;
in vec2 vUv, vCol, vTrail;
out vec4 o;
void main() {
  // The swirl: a round head at the front, a faint tail behind it.
  if (uFine > 0.0) {
    float dx = (vUv.x - vTrail.x) * vTrail.y;
    float head = exp(-3.0 * (dx * dx + vUv.y * vUv.y));
    float tail = step(dx, 0.0) * smoothstep(-1.0, vTrail.x, vUv.x) * exp(-3.0 * vUv.y * vUv.y);
    o = vec4(vCol * (head + 0.12 * tail), 0.0, 1.0);
    return;
  }
  float tail = smoothstep(-1.0, 0.45, vUv.x) * exp(-2.8 * vUv.y * vUv.y);
  float head = exp(-5.0 * (pow(vUv.x - 0.35, 2.0) + vUv.y * vUv.y));
  float g = (0.4 * tail + 0.95 * head) * smoothstep(1.0, 0.58, abs(vUv.x));
  o = vec4(vCol * g, 0.0, 1.0);
}`;

/* ---------- light rays: a march toward the sun's centre ---------- */
const RAYS = `${HEAD}
uniform sampler2D uSrc;
uniform vec2 uC;
uniform float uThr;
// The steps this frame: RAY_N at most; the slowest rung takes fewer.
uniform int uRayN;
in vec2 vUv;
out vec4 o;
void main() {
  vec2 dir = uC - vUv;
  float len = min(length(dir) * 0.5, 0.45);
  vec2 d = normalize(dir + 1e-6) * len / float(uRayN);
  // Even steps left a bright knot as dotted copies; a per-pixel offset smears them.
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec2 uv = vUv + d * j;
  vec3 s = vec3(0.0);
  float w = 1.0;
  // Fewer steps fade faster each step, so the glow keeps its reach.
  float fall = pow(0.955, float(${RAY_N}) / float(uRayN));
  for (int i = 0; i < ${RAY_N}; i++) {
    if (i >= uRayN) break;
    vec3 c = texture(uSrc, clamp(uv, 0.0, 1.0)).rgb;
    s += max(c - uThr, 0.0) * w;
    w *= fall;
    uv += d;
  }
  // A smooth glow only: no screen-fixed spokes; the volumes carry the structure.
  // 0.7 holds the mean light the spokes gave.
  o = vec4(s / float(uRayN) * 0.7, 1.0);
}`;

/* ---------- volume: raymarched dust and haze round the star ---------- */
// Orthographic rays run toward the star from in front of it.
// The march stops at the star's surface, or far behind it.
const NOISE_N = 64;
// The bake's grid: longitude, colatitude and radius in the star's frame.
const BK_W = 384, BK_H = 192, BK_D = 96;
// The haze and the corona in the star's frame, shared by the march and the bake.
// Uniforms the caller declares: uNoise, uDust, uBend, uTime.
const VOLFN = `
const float R = ${R.toFixed(1)};
const float SIG = 0.0022;
const float PI = 3.14159265, TAU = 6.2831853;
// The bake reaches 3.5 radii: past the corona's march and the giants' dust.
const float RB = 3.5 * R;
float nz(vec3 p) { return texture(uNoise, p).r; }
float fbm3(vec3 p) { return nz(p) * 0.5 + nz(p * 2.03 + 0.31) * 0.25 + nz(p * 4.01 + 0.67) * 0.125 + nz(p * 8.03 + 0.13) * 0.0625; }
// The haze's noise at q in the star's frame: the full sum, or the lite one for shadows.
// drift: the noise's slow flow; the bake holds it still.
float hazeN(vec3 q, vec3 drift, bool lite) {
  // One noise cell is about 90 units; the texture repeats every 64 cells.
  vec3 n = q / 5800.0 + drift;
  vec3 w = vec3(nz(n * 0.6), nz(n * 0.6 + 0.37), nz(n * 0.6 + 0.71)) - 0.5;
  return lite ? nz(n + w * 0.6) * 0.7 + nz(n * 2.03 + w + 0.31) * 0.3 : fbm3(n + w * 0.6);
}
// The haze's shape from its noise f at radius r: a shell, and the star's dust clouds.
float hazeF(float f, float r) {
  float h = r - R;
  float shell = exp(-h / (320.0 + 160.0 * uDust));
  float cl = smoothstep(0.48 - 0.04 * uDust, 0.76, f);
  return shell * (0.08 + 2.4 * cl) + uDust * 0.15 * cl * smoothstep(3.5 * R, R, r);
}
// The haze's shape at q, before its strength and the face cut.
float hazeQ(vec3 q, vec3 drift, bool lite) {
  float r = length(q);
  if (r < R) return 0.0;
  return hazeF(hazeN(q, drift, lite), r);
}
// The corona in 3D at q in the star's frame: optically thin, it scatters the star's light.
// Streamers gather on a warped sheet round the magnetic equator and narrow as they climb.
// They bend in a slow spiral with height; polar plumes stand at the poles; fine rays run radially.
float coronaQ(vec3 q) {
  float r = length(q);
  if (r < R) return 0.0;
  vec3 u = q / r;
  float lx = log(r / R);
  float tw = uBend * 0.5 * lx;
  float cs = cos(tw), sn = sin(tw);
  u = vec3(cs * u.x + sn * u.z, u.y, -sn * u.x + cs * u.z);
  float phi = atan(u.x, u.z);
  float sheetLat = 0.3 * sin(2.0 * phi + 0.7) + 0.12 * sin(3.0 * phi - 1.3 + uTime * 0.003);
  float w = 0.36 * pow(R / r, 0.6);
  float dl = (u.y - sheetLat) / w;
  float sheet = exp(-dl * dl);
  // Fine rays: noise on the direction alone, so it holds along each radius.
  float rays = fbm3(u * 0.45 + 0.5);
  rays = 0.15 + 2.6 * rays * rays * rays;
  // Sample round a circle, so the lumps wrap with no seam at phi = pi.
  float lumps = 0.45 + 1.1 * nz(vec3(cos(phi) * 0.12, sin(phi) * 0.12, 0.7));
  float polar = smoothstep(0.72, 0.95, abs(u.y)) * rays;
  return pow(R / r, 2.2) * (sheet * lumps * (0.5 + 0.7 * rays) + 0.1 * rays + 0.3 * polar);
}
/* ---------- K3 lighting: Fire's smoke shading (shared/fire.js, volume()) ---------- */
// A short self-shadow march toward the key, Beer plus a multiple-scatter lobe,
// the powder term, an ambient floor, and a Henyey-Greenstein phase times 4 pi.
// The key is the star itself: at each point the light comes from its centre.
const float ABSORB = 2.0, AMBIENT = 0.12, POWDER = 0.59, MULTI = 1.0, G_HG = 0.55;
float hg(float c, float g) { float g2 = g * g; return (1.0 - g2) / pow(max(1.0 + g2 - 2.0 * g * c, 1e-4), 1.5) * 0.079577; }
// The light that reaches a point through an optical depth tau.
// pw: the powder term's weight; it fades near the surface, where it left a dark band.
float k3(float tau, float pw) {
  float beer = exp(-tau);
  float ms = exp(-tau * 0.25) * 0.5;
  float base = mix(beer, beer + ms, MULTI);
  float powder = 1.0 - exp(-tau * 2.0);
  float fin = mix(base, base * powder, POWDER * pw);
  return clamp(fin + AMBIENT, 0.0, 1.0);
}
/* ---------- end K3 lighting ---------- */
`;

// The bake: one layer of the spherical grid per draw.
// It holds nothing a star changes, so it runs once at load.
// A change of the Dev row Corona bend bakes again.
const BAKE = `${HEAD}
precision highp sampler3D;
uniform sampler3D uNoise;
uniform float uTime, uDust, uBend;
// This layer's radial place: 0 at the surface, 1 at the bake's edge.
uniform float uS;
out vec4 o;
${VOLFN}
void main() {
  // Texel centres: longitude round the spin axis, colatitude from the north pole.
  float ph = gl_FragCoord.x / ${BK_W}.0 * TAU - PI, th = gl_FragCoord.y / ${BK_H}.0 * PI;
  vec3 u = vec3(sin(th) * sin(ph), cos(th), sin(th) * cos(ph));
  // Radius on a square curve: fine layers near the surface, where the haze is dense.
  vec3 q = u * (R + (RB - R) * uS * uS);
  o = vec4(hazeN(q, vec3(0.0), false), hazeN(q, vec3(0.0), true), coronaQ(q), 0.0);
}`;

// The quasar's bakes: the band's and the clouds' dust and self-shade in their turning frames.
// Angle along x, radius along y, height along the layers; made once at load.
const QB_W = 512, QB_H = 96;
const QBAKE = `${HEAD}
precision highp sampler3D;
uniform sampler3D uNoise3;
// 0 bakes the quasar band, 1 its broad-line clouds, 2 Epsilon Aurigae's dusty disc, 3 T Tauri's disk.
uniform int uWhich;
// This layer's height place, 0 at the bottom, 1 at the top.
uniform float uLayer;
out vec4 o;
const float TAU = 6.2831853;
${NOISE}
// Smooth texture noise, as the trace's hn.
float hn(vec3 p) {
  vec3 x = p * 2.0, i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return texture(uNoise3, (i + f + 0.5) / 64.0).r;
}
// Worley F1: the distance to the nearest point, over all 27 neighbour cells.
// A smaller search leaves straight seams.
float wor(vec3 p) {
  vec3 i = floor(p), f = p - i;
  float d = 9.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 g = vec3(x, y, z);
    vec3 o = vec3(h13(i + g), h13(i + g + 17.3), h13(i + g + 41.9));
    d = min(d, dot(g + o - f, g + o - f));
  }
  return sqrt(d);
}
// The torus's dust: Worley billows, with clear gaps between them.
// Texture noise erodes their edges; a second Worley scale costs too much.
// fill: 0 at the band's edges, 1 in its middle, where the gaps close.
float torusDust(vec3 q, float fill) {
  float w = 0.75 * wor(q * 0.45) + 0.25 * hn(q * 0.9 + 5.1);
  return smoothstep(0.6 + 0.3 * fill, 0.36 + 0.3 * fill, w);
}
// A band point in the dust's frame, before its turn: the trace turns the lookup.
// The radius stretches, so each billow draws out along the orbit.
// Inner gas runs ahead, so the billows lean back as trailing chevrons.
vec3 bandQ(float r, float phi, float y) {
  // Past the middle the swirl winds tighter and draws out longer, so the edge fans out.
  float ro = max(r - 30.0, 0.0);
  float pt = phi + 0.3 * (r - 30.0) + 0.01 * ro * ro;
  float rs = 30.0 + 2.2 * (r - 30.0) + 0.05 * ro * ro;
  return vec3(cos(pt) * rs, y, sin(pt) * rs);
}
// A cloud point in the broad-line layers' frame, as bandQ.
// The layer above and the layer below take different billows.
vec3 blrQ(float r, float phi, float y) {
  float pt = phi + 0.2 * (r - 18.0);
  float rs = 18.0 + 1.6 * (r - 18.0);
  return vec3(cos(pt) * rs, y + sign(y) * 37.0, sin(pt) * rs);
}
// The broad-line clouds' density: Worley billows, eroded by texture noise.
// env: the layer's shape; where it thins, the clouds break into masses.
float blrDust(vec3 q, float env) {
  float w = 0.7 * wor(q * 0.3) + 0.3 * hn(q * 0.8 + 2.7);
  return smoothstep(0.56, 0.34, w + 0.55 * (1.0 - env)) * env;
}
// Epsilon Aurigae's dusty disc point: Keplerian shear pulls billows into spiral chevrons.
vec3 epsQ(float rf, float phi, float yu) {
  float pt = phi + 2.4 * rf + 0.65 * rf * rf;
  float rs = 4.0 + 16.0 * rf;
  return vec3(cos(pt) * rs, yu * 2.2, sin(pt) * rs);
}
// Epsilon Aurigae's Worley-billow dust density: dense dark lanes, clear holes and trailing outer fingers.
float epsDust(float rf, float phi, float yu) {
  vec3 q = epsQ(rf, phi, yu);
  float w = 0.72 * wor(q * 0.52) + 0.28 * hn(q * 1.15 + 4.3);
  float lanes = 0.74 + 0.26 * sin(rf * 26.0 + 1.4 * hn(q * 0.4));
  float gap = 1.0 - 0.55 * exp(-pow((rf - 0.56) / 0.045, 2.0));
  float feather = exp(-1.9 * yu * yu) + 0.45 * exp(-0.55 * yu * yu);
  float taper = smoothstep(0.68, 1.04, rf);
  float fing = smoothstep(0.28, 0.84, 0.5 + 0.5 * sin(12.0 * atan(q.z, q.x) + 3.5 * hn(q * 0.35)));
  float fill = clamp(feather * 0.85 - 0.72 * taper, -0.4, 1.0);
  float billow = smoothstep(0.58 + 0.28 * fill, 0.32 + 0.28 * fill, w);
  return clamp(billow * lanes * gap * mix(1.0, fing, taper * 0.75) * smoothstep(0.08, 0.22, rf) * smoothstep(1.08, 0.72, rf) * feather, 0.0, 1.0);
}
// T Tauri's ringed disk, after HL Tauri's ALMA picture: x in R, yu the height over the scale height.
// The dust takes the quasar band's billows; two gaps and two bright rings run round it.
float ysoDust(float x, float phi, float yu) {
  float pt = phi + 1.2 * log(x);
  vec3 q = vec3(cos(pt) * x * 3.0, yu * 1.6, sin(pt) * x * 3.0);
  // Worley cells with clear gaps that close in the disk's middle plane.
  float feather = exp(-2.2 * yu * yu);
  float w = 0.75 * wor(q * 0.9) + 0.25 * hn(q * 1.8 + 5.1);
  float billow = smoothstep(0.6 + 0.3 * feather, 0.36 + 0.3 * feather, w);
  // Outward the dust breaks into trailing spiral fingers.
  float fing = smoothstep(0.35, 0.85, 0.5 + 0.5 * sin(14.0 * pt + 4.0 * hn(q * 0.3)));
  billow *= mix(1.0, fing, smoothstep(3.6, 5.2, x));
  // Dust from an inner rim at 1.3 radii; it thins outward.
  float sig = smoothstep(1.2, 1.5, x) * exp(-(x - 1.3) / 2.2) * smoothstep(${YB.x1.toFixed(1)}, ${(YB.x1 - 0.8).toFixed(1)}, x);
  sig *= 1.0 - 0.85 * exp(-pow((x - 2.05) / 0.09, 2.0)) - 0.7 * exp(-pow((x - 2.9) / 0.13, 2.0));
  sig *= 1.0 + 0.35 * exp(-pow((x - 2.45) / 0.15, 2.0)) + 0.25 * exp(-pow((x - 3.4) / 0.2, 2.0));
  return clamp(sig * billow * feather, 0.0, 1.0);
}
void main() {
  float a = gl_FragCoord.x / ${QB_W}.0 * TAU, fy = gl_FragCoord.y / ${QB_H}.0;
  if (uWhich == 3) {
    float x = ${YB.x0.toFixed(1)} + fy * ${(YB.x1 - YB.x0).toFixed(1)}, yu = uLayer * 2.0 - 1.0;
    // The shade: dust a step toward the star.
    o = vec4(ysoDust(x, a, yu), ysoDust(max(x - 0.25, 1.0), a, yu * 0.9), 0.0, 1.0);
  } else if (uWhich == 2) {
    float rf = 0.06 + fy * 1.04, yu = uLayer * 2.0 - 1.0;
    float dd = epsDust(rf, a, yu);
    // One step inward toward the central B5V star bakes directional self-shading.
    float sh = epsDust(max(rf - 0.06, 0.05), a, yu * 0.85);
    o = vec4(dd, sh, 0.0, 1.0);
  } else if (uWhich == 0) {
    float r = ${QB.r0.toFixed(1)} + fy * ${(QB.r1 - QB.r0).toFixed(1)}, y = (uLayer - 0.5) * ${(2 * QB.y).toFixed(2)};
    float RT = 30.0, ar = 6.0, ay = 1.5;
    vec3 q = bandQ(r, a, y);
    // Outward the band tapers to a third of its height and frays (Tom, 2026-11-24).
    float taper = smoothstep(RT, 39.0, r);
    float ayr = ay * (1.0 - 0.65 * taper);
    // The top and bottom feather off as volume (Tom, 2026-11-24).
    float feather = exp(-0.5 * y * y / (ayr * ayr));
    // The middle of the band is denser; toward the end the dust breaks into separate streaks.
    float fill = exp(-pow((r - RT) / (ar * 0.5), 2.0)) * feather - 0.9 * taper;
    float edge = smoothstep(RT - ar * 1.1, RT - ar * 0.85, r) * smoothstep(39.8, 36.0, r);
    // Past the middle the dust splits into spiral fingers that fan out and trail.
    float fing = smoothstep(0.35, 0.85, 0.5 + 0.5 * sin(14.0 * atan(q.z, q.x) + 4.0 * hn(q * 0.3)));
    float dd = torusDust(q, fill) * mix(1.0, fing, taper) * edge * feather;
    // The shade: dust a step toward the hole.
    float sh = smoothstep(0.55, 0.3, wor(bandQ(r - 0.9, a, y) * 0.45));
    o = vec4(dd, sh, 0.0, 1.0);
  } else {
    float r = ${QC.r0.toFixed(1)} + fy * ${(QC.r1 - QC.r0).toFixed(1)}, y = (uLayer - 0.5) * ${(2 * QC.y).toFixed(2)};
    // The layer rises as the disc flares.
    float hc = 2.5 + 0.15 * r;
    float env = smoothstep(8.0, 12.0, r) * smoothstep(28.0, 22.0, r) * exp(-pow((abs(y) - hc) / 2.4, 2.0));
    float cd = blrDust(blrQ(r, a, y), env);
    // The shade: cloud a step toward the hole, along the line to it.
    float k = 1.0 - 1.4 / length(vec2(r, y));
    float sh = blrDust(blrQ(r * k, a, y * k), env);
    o = vec4(cd, sh, 0.0, 1.0);
  }
}`;

// The black holes' sky pass at a lower size comes back up through Catmull-Rom.
// Nine bilinear taps keep the photon ring thin.
const UP = `${HEAD}
uniform sampler2D uSrc;
in vec2 vUv;
out vec4 o;
void main() {
  vec2 sz = vec2(textureSize(uSrc, 0));
  vec2 p = vUv * sz - 0.5, f = fract(p), t = floor(p) + 0.5;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
  vec2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
  vec2 w3 = f * f * (-0.5 + 0.5 * f);
  vec2 w12 = w1 + w2, o12 = w2 / w12;
  vec2 a = (t - 1.0) / sz, b = (t + o12) / sz, c = (t + 2.0) / sz;
  vec4 s = texture(uSrc, vec2(a.x, a.y)) * w0.x * w0.y + texture(uSrc, vec2(b.x, a.y)) * w12.x * w0.y + texture(uSrc, vec2(c.x, a.y)) * w3.x * w0.y
    + texture(uSrc, vec2(a.x, b.y)) * w0.x * w12.y + texture(uSrc, b) * w12.x * w12.y + texture(uSrc, vec2(c.x, b.y)) * w3.x * w12.y
    + texture(uSrc, vec2(a.x, c.y)) * w0.x * w3.y + texture(uSrc, vec2(b.x, c.y)) * w12.x * w3.y + texture(uSrc, vec2(c.x, c.y)) * w3.x * w3.y;
  // Catmull-Rom can ring below zero at the shadow's edge.
  o = max(s, 0.0);
}`;

// The holes' cloud bake: longitude, log radius and height in the disc's frame.
const HB_W = 512, HB_H = 128, HB_D = 32;
// The noise has five octaves; one bake at load serves every hole.
const HBAKE = `${HEAD}
precision highp sampler3D;
uniform sampler3D uNoise;
// This layer's height place: 0 at the layer's foot, 1 at its top.
uniform float uLayer;
out vec4 o;
const float TAU = 6.2831853, CB0 = 2.4, CB1 = 24.0, CREACH = 2.2;
float holeH(float r) { return 0.3 + 0.06 * r; }
// Smooth value noise: the lookup snaps to texel centres and blends on a smooth curve.
float sn(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return texture(uNoise, (i + f + 0.5) / ${NOISE_N.toFixed(1)}).r;
}
// Five octaves, each turned, so no grid lines up.
float fb5(vec3 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 5; i++) { s += a * sn(p); p = p.yzx * 2.03 + 1.7; a *= 0.5; }
  return s / 0.96875;
}
// The cloud noise at a longitude, radius and height: long along the orbit, fine across it.
float cloudN(float phi, float r, float y) {
  float lr = log(r);
  float a = fb5(vec3(cos(phi) * 3.2, sin(phi) * 3.2, lr * 7.0 + y * 0.9));
  float b = fb5(vec3(cos(phi) * 4.1 + y * 1.1, lr * 6.0 + 9.3, sin(phi) * 4.1));
  // Two lookups break each one's lines of sameness; the stretch restores the contrast.
  return clamp((0.5 * (a + b) - 0.5) * 2.2 + 0.5, 0.0, 1.0);
}
void main() {
  float phi = gl_FragCoord.x / ${HB_W}.0 * TAU;
  float r = CB0 * pow(CB1 / CB0, gl_FragCoord.y / ${HB_H}.0);
  float y = (uLayer * 2.0 - 1.0) * CREACH * holeH(r);
  float n = cloudN(phi, r, y);
  // The emboss: how much denser the cloud is a little farther out, so inner faces show.
  o = vec4(n, cloudN(phi, r * 1.03, y) - n, 0.0, 0.0);
}`;

const VOL = `${HEAD}
precision highp sampler3D;
uniform sampler3D uNoise;
// The haze and corona bake; uBaked is 1 once it holds the current star.
uniform sampler3D uBake;
uniform float uBaked;
// The share of the march's steps; below 1 on the slowest rung.
uniform float uVolK;
uniform vec4 uView;
uniform mat3 uToSun;
uniform float uTime, uDens, uDust, uLight, uCorona, uBend;
// The share of haze and corona light drawn pearl, not on the ramp.
uniform float uPearl;
// A binary's gas: the partner (centre in R, on), its disc, its axis, and the stream's path.
// uGas: on, scattered light, own heat. uPath: 12 points in R and the stream's width.
uniform vec4 uBin, uBinD, uBinN, uGas, uPath[12];
// The stream's tube, baked in the donor's frame: the box's corner and size in R, and 1 when on.
uniform highp sampler3D uStreamT;
uniform vec4 uSBox0, uSBoxL;
// A pulsar's beams through dust: the magnetic axis in the view frame, and the beams' light.
uniform vec4 uLh;
// The same flash weight: a fast spin may not strobe the forward lobe.
uniform float uFlashW;
// Dust puffs: density, turn angle, light, the cool ramp's share; and the billow noise.
uniform vec4 uVeil;
uniform sampler3D uVeilN;
// The camera's turn: the puffs hang in space.
uniform mat3 uCamM;
in vec2 vUv;
out vec4 o;
${VOLFN}
// One rigid layer of puffs, turned by angle a about the upright axis.
float veilL(vec3 w, float a, float s, vec3 o) {
  float c = cos(a), sn = sin(a);
  vec3 q = vec3(c * w.x + sn * w.z, w.y, c * w.z - sn * w.x);
  vec4 n = texture(uVeilN, q / s + o);
  // Fine Worley erodes the billows, so the edges fray.
  return smoothstep(0.64, 0.84, n.r - 0.3 * (1.0 - n.g));
}
// The puffs' density at p, in a shell from 1.2 to 3.4 radii.
// Two layers turn at their own rates, so they slide past each other.
float veil(vec3 p) {
  vec3 w = uCamM * p / R;
  float r = length(w);
  float sh = smoothstep(1.2, 1.6, r) * smoothstep(3.4, 2.6, r);
  if (sh <= 0.0) return 0.0;
  float k = smoothstep(2.0, 2.7, r), d = 0.0;
  if (k < 1.0) d += (1.0 - k) * veilL(w, uVeil.y, 3.3, vec3(0.0));
  if (k > 0.0) d += k * veilL(w, uVeil.y * 0.6, 3.7, vec3(0.37, 0.61, 0.13));
  return uVeil.x * sh * d;
}
// Less haze straight in front of the disk, so the star's face stays clear.
float face(vec3 p) { return 1.0 - 0.5 * smoothstep(0.2 * R, 1.2 * R, p.z) * smoothstep(1.1 * R, 0.6 * R, length(p.xy)); }
// The density: a shell of haze round the star, and clouds of dust in it.
float dens(vec3 p, bool lite) {
  // No haze: skip the seven noise taps.
  if (uDens <= 0.0) return 0.0;
  // The haze sits in the star's frame, so it turns with the star.
  return uDens * face(p) * hazeQ(uToSun * p, vec3(uTime * 0.00012, 0.0, uTime * 0.00006), lite);
}
float corona(vec3 p) { return coronaQ(uToSun * p); }
// The bake's place for a direction in the star's frame: longitude and colatitude.
vec2 bakeDir(vec3 q, float r) { return vec2(atan(q.x, q.z) / TAU + 0.5, acos(clamp(q.y / r, -1.0, 1.0)) / PI); }
// The bake's texel on that direction at radius r: full noise, lite noise, corona.
vec4 bakeAt(vec2 dir, float r) {
  if (r < R || r > RB) return vec4(0.0);
  return texture(uBake, vec3(dir, sqrt((r - R) / (RB - R))));
}
// The self-shadow on the bake: lite taps at 40, 110 and 260 units toward the star.
// p: the point in the view frame; r: its radius.
float lightB(vec3 p, vec2 dir, float r) {
  vec3 k = -p / r;
  float sum = 0.0;
  sum += face(p + k * 40.0) * hazeF(bakeAt(dir, r - 40.0).g, r - 40.0) * step(R, r - 40.0) * 40.0;
  sum += face(p + k * 110.0) * hazeF(bakeAt(dir, r - 110.0).g, r - 110.0) * step(R, r - 110.0) * 70.0;
  sum += face(p + k * 260.0) * hazeF(bakeAt(dir, r - 260.0).g, r - 260.0) * step(R, r - 260.0) * 150.0;
  return k3(uDens * sum * SIG * ABSORB * 0.5, smoothstep(R + 40.0, R + 300.0, r));
}
// A binary's gas, in donor radii: the partner's flared disc and the stream that feeds it.
// One noise cell is a quarter radius. Plain trilinear blending shows its cells as boxes,
// so the lookup snaps to texel centres and blends them on a smooth curve.
float gn1(vec3 p) {
  vec3 x = p * 4.0, i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return texture(uNoise, (i + f + 0.5) / ${NOISE_N.toFixed(1)}).r;
}
// Two octaves, the second turned, so no grid lines up.
float gn(vec3 p) { return 0.65 * gn1(p) + 0.35 * gn1(p.zxy * 2.07 + 5.3); }
// The disc's own frame: height h over the plane, radius s, and the angle phi from the donor.
// phi starts on the line to the donor, so the tidal arms hold still in the pair's frame.
vec3 discAt(vec3 p) {
  vec3 q = p - uBin.xyz, n = uBinN.xyz;
  float h = dot(q, n);
  vec3 pl = q - h * n;
  vec3 d0 = -uBin.xyz - dot(-uBin.xyz, n) * n;
  vec3 e1 = normalize(d0 + vec3(1e-4, 0.0, 0.0));
  return vec3(h, length(pl), atan(dot(pl, cross(n, e1)), dot(pl, e1)));
}
// Two tidal spiral arms, raised by the donor's pull, winding in toward the hidden star.
float arms(float s, float phi) {
  return pow(0.5 + 0.5 * cos(2.0 * (phi + 2.2 * log(max(s, 0.05) / uBinD.x))), 2.0);
}
// The band between the stars: a tube along the path gravity traced, broadest at the donor's neck.
// Clumps flow down it toward the disc.
${STREAM_TUBE}
float stream(vec3 p) {
  float st;
  if (uSBox0.w > 0.0) {
    // The tube holds still in the donor's frame: one lookup in the bake.
    vec3 u = (uToSun * p - uSBox0.xyz) / uSBoxL.xyz;
    if (any(lessThan(u, vec3(0.0))) || any(greaterThan(u, vec3(1.0)))) return 0.0;
    st = texture(uStreamT, u).r;
  } else st = tube(p, uPath);
  return st * (0.6 + 0.8 * gn(p * 6.0 - vec3(uTime * 0.6, 0.0, 0.0)));
}
float gas(vec3 p) {
  vec3 g = discAt(p);
  float h = g.x, s = g.y, phi = g.z, rd = uBinD.x;
  // Thin inside, flaring toward the rim, as an accretion disc does.
  float H = uBinD.y * 0.16 * (0.35 + 0.65 * pow(min(s / rd, 1.0), 1.2));
  float disc = smoothstep(rd * 1.05, rd * 0.5, s) * smoothstep(0.04, 0.2, s) * exp(-h * h / (2.0 * H * H));
  // Gas turns at the Kepler rate in streaks that shear and reset unseen.
  float x = uTime * 0.35 * pow(max(s, 0.2), -1.5) / 1.5708;
  float fa = fract(x), fb = fract(x + 0.5), wa = 1.0 - abs(2.0 * fa - 1.0);
  float pa = phi - 1.5708 * fa + 2.3 * floor(x), pb = phi - 1.5708 * fb + 2.3 * floor(x + 0.5) + 1.7;
  float ta = gn(vec3(cos(pa) * 3.0, sin(pa) * 3.0, s * 5.0 + h * 2.0));
  float tb = gn(vec3(cos(pb) * 3.0, sin(pb) * 3.0, s * 5.0 + h * 2.0 + 21.0));
  float tur = mix(tb, ta, wa);
  // The arms only ripple the disc, so it never reads as a spiral galaxy.
  disc *= (0.2 + 1.6 * tur * tur) * (0.8 + 0.4 * arms(s, phi));
  // A raised rim where the stream piles in: thicker and denser near the edge.
  float rim = exp(-pow((s - 0.86 * rd) / (0.1 * rd), 2.0)) * exp(-h * h / (2.0 * pow(H * 1.3, 2.0))) * (0.5 + tur);
  return disc + 0.9 * rim + 1.3 * stream(p);
}
// The gas's own heat: the inner disc burns hotter, brightest along the arms;
// the band glows along its length; the hot spot where it strikes the rim.
float gasHeat(vec3 p) {
  vec3 g = discAt(p);
  vec3 e = p - uPath[11].xyz;
  float inner = exp(-g.y / (0.28 * uBinD.x)) * (0.7 + 0.3 * arms(g.y, g.z));
  // The hot spot spreads along the rim: a brightening, not a glob.
  return 0.5 * inner + 0.7 * stream(p) + 0.45 * exp(-dot(e, e) / 0.18);
}

// The self-shadow toward the star: three lite taps, then the K3 shading.
float lightT(vec3 p) {
  vec3 k = -normalize(p);
  float sum = dens(p + k * 40.0, true) * 40.0 + dens(p + k * 110.0, true) * 70.0 + dens(p + k * 260.0, true) * 150.0;
  return k3(sum * SIG * ABSORB * 0.5, smoothstep(R + 40.0, R + 300.0, length(p)));
}
void main() {
  vec2 P = uView.xy + (vUv * 2.0 - 1.0) * uView.zw;
  float r = length(P);
  // The corona reaches far, so the march does too when it shows.
  // A binary's gas reaches past its partner, so the march does too, in more steps.
  bool bin = uGas.x > 0.0, lh = uLh.w > 0.0;
  float reach = bin ? 7.6 * R : lh ? 6.5 * R : uCorona > 0.0 || uVeil.x > 0.0 ? 3.4 * R : 2.2 * R;
  float z1 = r < R ? sqrt(R * R - r * r) : -reach;
  float z0 = reach;
  // The bake carries the haze and the corona: more steps, and no dither to hide.
  // A binary's gas and a pulsar's beams still march live, with the dither.
  bool bk = uBaked > 0.0 && !bin && !lh;
  int N = int(float(bk ? 72 : bin || lh ? 48 : 32) * uVolK + 0.5);
  // A ray that passes outside the reach meets nothing.
  if (r > reach) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }
  float dt = (z0 - z1) / float(N);
  // Interleaved gradient noise, stepped each frame so no pattern holds still.
  // The baked march on fewer steps takes a still dither, so no slices show.
  float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float j = bk ? (uVolK < 1.0 ? ign : 0.5) : fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + 0.618034 * floor(uTime * 30.0));
  float T = 1.0, Tp = 1.0;
  float acc = 0.0, accG = 0.0, accL = 0.0;
  for (int i = 0; i < 72; i++) {
    if (i >= N) break;
    vec3 p = vec3(P, z0 - dt * (float(i) + j));
    // A pulsar's lighthouse: two narrow beams sweep through a faint fog of dust and light it.
    // A beam aimed near the eye scatters forward hardest, so its sweep past the eye flashes.
    if (lh) {
      vec3 pr = p / R;
      float rr = length(pr);
      if (rr > 1.05) {
        vec3 u = pr / rr;
        float c = dot(u, uLh.xyz);
        float th = sqrt(max(2.0 * (1.0 - abs(c)), 0.0));
        float cone = exp(-pow(th / 0.09, 2.0)) + 0.2 * exp(-pow(th / 0.28, 2.0));
        float fog = 0.2 + 1.6 * pow(gn(pr * 2.5 + vec3(0.0, 0.0, uTime * 0.05)), 2.0);
        float fwd = mix(1.0, hg(u.z, 0.55) * 12.56637, uFlashW);
        accL += T * uLh.w * cone * fog * fwd * exp(-(rr - 1.0) / 3.5) * dt / R * 0.28;
      }
    }
    // A binary's gas: lit by the donor with the K3 shading, and glowing with its own heat.
    if (bin) {
      vec3 pr = p / R;
      float g = gas(pr);
      if (g > 0.004) {
        float rr = length(pr);
        vec3 k = -pr / rr;
        // Self-shadow: two taps toward the donor, then Beer, the scatter lobe and the powder term.
        float tau = (gas(pr + k * 0.25) * 0.25 + gas(pr + k * 0.7) * 0.45) * ABSORB * 1.3;
        float base = exp(-tau) + exp(-tau * 0.25) * 0.5;
        float lit = clamp(mix(base, base * (1.0 - exp(-tau * 2.0)), POWDER) + AMBIENT, 0.0, 1.0);
        float al = 1.0 - exp(-g * 2.6 * dt / R);
        // The donor lights the gas only a little, so the cloud stays dark.
        acc += T * al * uGas.y * lit * hg(normalize(p).z, G_HG) * 12.56637 / (rr * rr);
        // The hidden star inside lights the gas from within: its light diffuses out through the cloud.
        vec3 tc = uBin.xyz - pr;
        float dc = length(tc);
        vec3 kc = tc / max(dc, 1e-3);
        float tauC = (gas(pr + kc * min(0.2, dc * 0.4)) * min(0.2, dc * 0.4) + gas(pr + kc * dc * 0.7) * dc * 0.5) * ABSORB;
        float inner = exp(-tauC) + 0.35 * exp(-tauC * 0.3);
        // A soft falloff, so the heart glows without burning to a flat white.
        accG += T * al * (uGas.w * inner / (dc * dc + 0.35) * hg(-kc.z, 0.3) * 12.56637 + uGas.z * gasHeat(pr));
        T *= 1.0 - al;
        if (T < 0.02) break;
      }
    }
    // On the bake: the point's direction and radius in the star's frame, and its texel.
    vec3 q = uToSun * p;
    float rq = length(q);
    vec2 dir = bk ? bakeDir(q, rq) : vec2(0.0);
    vec4 b = bk ? bakeAt(dir, rq) : vec4(0.0);
    if (uCorona > 0.0) {
      // Thomson scattering: brightest seen side on, a cos squared lobe toward the eye.
      float cz = normalize(p).z;
      float cor = T * (bk ? b.b : corona(p)) * (0.75 * (1.0 + cz * cz)) * dt * 0.0009 * uCorona;
      acc += cor * (1.0 - uPearl);
      accL += cor * uPearl;
    }
    if (uVeil.x > 0.0) {
      float dp = veil(p);
      if (dp > 0.002) {
        float rr = length(p);
        // One tap toward the star shades the far side of each puff.
        float tau = veil(p * (1.0 - 0.35 * R / rr)) * 0.35 * 3.0;
        float lit = exp(-tau) + 0.3 * exp(-tau * 0.25) + 0.06;
        float al = 1.0 - exp(-dp * 5.0 * dt / R);
        // Dust scatters forward, so puffs near the line to the star glow at their edges.
        float pl = T * al * uVeil.z * R * R / (rr * rr) * lit * hg(normalize(p).z, 0.45) * 12.56637;
        // Glowing gas takes the cool ramp: hydrogen pink on WR 124.
        acc += pl * (1.0 - uVeil.w);
        accG += pl * uVeil.w;
        T *= 1.0 - al;
        Tp *= 1.0 - al;
        if (T < 0.02) break;
      }
    }
    float d = bk ? (rq > R && rq < RB ? uDens * face(p) * hazeF(b.r, rq) : 0.0) : dens(p, false);
    if (d < 0.002) continue;
    float rr = length(p);
    // The light falls with the square of the distance; it travels outward from the star.
    float Ls = uLight * R * R / (rr * rr);
    float ph = hg(normalize(p).z, G_HG) * 12.56637;
    float al = 1.0 - exp(-d * SIG * dt);
    // Dust absorbs as well as scatters: an albedo below one, so lanes darken the light.
    float lt = bk ? lightB(p, dir, rq) : lightT(p);
    float hz = T * al * 0.6 * Ls * lt * ph;
    acc += hz * (1.0 - uPearl);
    accL += hz * uPearl;
    T *= 1.0 - al;
    if (T < 0.02) break;
  }
  // Blue holds the lighthouse: the final pass keeps it over the disk, where its flash peaks.
  // With puffs on, blue holds their cover instead.
  o = vec4(acc, accG, uVeil.x > 0.0 ? 1.0 - Tp : accL, T);
}`;

// The puffs' billow noise: the shared volume noise, baked once into 64³.
const VB_N = 64;
const NO_VEIL = new Float32Array(4);
const VBAKE = `${HEAD}
uniform float uZ;
out vec4 o;
${VOL_NOISE}
void main() { o = volAt(vec3(gl_FragCoord.xy / ${VB_N}.0, uZ)); }`;

// The haze keeps a running blend of its frames, so the march's moving dither averages out (Tom, 2026-11-24).
// uW is the history's weight: high while the view rests, low while it moves.
const ACC = `${HEAD}
uniform sampler2D uCur, uHist;
uniform float uW;
in vec2 vUv;
out vec4 o;
void main() { o = mix(texture(uCur, vUv), texture(uHist, vUv), uW); }`;

// Dev picture options (Tom, 2026-11-24): motion blur from the camera's move, then frame blending.
// uMv maps this frame's uv to where that point stood last frame: uv * xy + zw.
// uBlur: the shutter, 0 to 1 of the move. uBlend: the last frame's share.
// The most motion blur taps; a long move takes all of them.
const BLUR_N = 24;
const POST = `${HEAD}
uniform sampler2D uSrc, uPrev;
uniform vec4 uMv;
uniform float uBlur, uBlend;
in vec2 vUv;
out vec4 o;
void main() {
  vec2 back = (vUv * uMv.xy + uMv.zw - vUv) * uBlur;
  // Taps stand at most 4 px apart across the move, so no copies show.
  // A still frame takes one tap.
  vec3 c = texture(uSrc, vUv).rgb;
  float px = length(back * vec2(textureSize(uSrc, 0)));
  if (uBlur > 0.0 && px > 0.5) {
    int n = int(clamp(ceil(px / 4.0), 2.0, float(${BLUR_N})));
    // Interleaved gradient noise offsets each pixel's taps; the steps dissolve.
    float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    c = vec3(0.0);
    for (int i = 0; i < ${BLUR_N}; i++) {
      if (i >= n) break;
      c += texture(uSrc, vUv + back * ((float(i) + j) / float(n) - 0.5)).rgb;
    }
    c /= float(n);
  }
  o = vec4(mix(c, texture(uPrev, vUv).rgb, uBlend), 1.0);
}`;
// Copies a texture to the screen.
const COPY = `${HEAD}
uniform sampler2D uSrc;
in vec2 vUv;
out vec4 o;
void main() { o = texture(uSrc, vUv); }`;

// A three-tap blur along one axis: it hides the march dither, as in Fire.
const BLUR = `${HEAD}
uniform sampler2D uSrc;
uniform vec2 uStep;
in vec2 vUv;
out vec4 o;
void main() {
  vec2 s = uStep / vec2(textureSize(uSrc, 0));
  o = texture(uSrc, vUv) * 0.4 + (texture(uSrc, vUv + s) + texture(uSrc, vUv - s)) * 0.2 + (texture(uSrc, vUv + 2.0 * s) + texture(uSrc, vUv - 2.0 * s)) * 0.1;
}`;

// A tiling value-noise volume, smoothed once so its cells do not show.
function noiseVolume(n: number) {
  const raw = new Float32Array(n * n * n);
  let seed = 1234567;
  for (let i = 0; i < raw.length; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; raw[i] = seed / 4294967296; }
  const out = new Uint8Array(n * n * n);
  const at = (x: number, y: number, z: number) => raw[((z + n) % n) * n * n + ((y + n) % n) * n + ((x + n) % n)];
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let sum = 0;
    for (let c = -1; c <= 1; c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) sum += at(x + a, y + b, z + c);
    // Stretch the smoothed values back toward the full range.
    out[z * n * n + y * n + x] = Math.max(0, Math.min(255, Math.round((sum / 27 - 0.5) * 3.2 * 255 + 127.5)));
  }
  return out;
}

/* ---------- the nebulae's dust, baked once on first use ---------- */
// 0 Eta Carinae, 1 V838 Monocerotis, 2 Crab, 3 Ring, 4 Gaia BH1 dust.
// 192³ matches bakeT's 7.1M voxel fidelity; baked lazily on first show.
const NB_N = 192;
const NBAKE = `${HEAD}
precision highp sampler3D;
uniform sampler3D uNoise3;
uniform int uWhich;
uniform float uLayer;
out vec4 o;
${NOISE}
// Smooth 3D texture noise, as QBAKE's hn.
float nbHn(vec3 p) {
  vec3 x = p * 2.0, i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return texture(uNoise3, (i + f + 0.5) / 64.0).r;
}
// Hash for 3D Worley cellular cavities in nebula dust and filaments.
vec3 nbHash3(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}
// Returns (F1, F2 - F1): Worley billows and lacy cell walls.
vec2 nbWorley(vec3 x) {
  vec3 n = floor(x), f = fract(x);
  float d1 = 8.0, d2 = 8.0;
  for (int k = -1; k <= 1; k++)
    for (int j = -1; j <= 1; j++)
      for (int i = -1; i <= 1; i++) {
        vec3 g = vec3(float(i), float(j), float(k));
        vec3 r = g + nbHash3(n + g) - f;
        float d = dot(r, r);
        if (d < d1) { d2 = d1; d1 = d; }
        else if (d < d2) { d2 = d; }
      }
  return vec2(sqrt(d1), sqrt(d2) - sqrt(d1));
}
// V838 Monocerotis dust cloudscape: swept Worley billows, combed vortices and dark cavities.
float v838Dust(vec3 w, out float streakOut, out float mottleOut) {
  float r3 = length(w);
  streakOut = 0.5; mottleOut = 0.5;
  if (r3 < 0.02 || r3 > 1.38) return 0.0;
  // Two-stage domain warp folds the dust into Hubble's painterly swirling vortices.
  vec3 w1 = w + 0.34 * (vec3(nbHn(w * 1.1 + 1.1), nbHn(w * 1.1 + 7.3), nbHn(w * 1.1 + 13.7)) - 0.5);
  vec3 wq = w1 + 0.16 * (vec3(nbHn(w1 * 2.8 + 4.2), nbHn(w1 * 2.8 + 9.5), nbHn(w1 * 2.8 + 15.1)) - 0.5);
  // Worley billows eroded by smooth texture noise, after 3C 273's torusDust.
  vec2 wc = nbWorley(wq * 3.1);
  float nMed = nbHn(wq * 4.2 + 2.4);
  float nFine = nbHn(wq * 9.5 + 8.1);
  // Silky combed striations along the folded dust curtains.
  float rq = length(wq);
  float comb = 0.5 + 0.5 * sin(rq * 11.0 + nMed * 6.5 + 2.4 * nbHn(wq * 2.2 + 5.7));
  float wVal = 0.68 * wc.x + 0.32 * nMed;
  float billow = smoothstep(0.72, 0.24, wVal);
  // Crisp dark cavities carve deep hollow voids between sweeping dust curtains.
  float cav = smoothstep(0.3, 0.62, nbHn(w * 1.25 + vec3(3.1, -2.4, 1.7)));
  float env = smoothstep(1.38, 0.58, r3) * smoothstep(0.02, 0.11, r3);
  streakOut = clamp(comb * 0.6 + nFine * 0.4, 0.0, 1.0);
  mottleOut = clamp(nMed * 0.6 + (1.0 - wc.x) * 0.4, 0.0, 1.0);
  return clamp(billow * (0.45 + 0.85 * comb) * (0.45 + 0.9 * nFine) * (0.08 + 0.92 * cav) * env, 0.0, 1.0);
}
// Gaia BH1 Ophiuchus molecular dust: tilted galactic band of Worley billows and dark star rifts.
float gaiaDust(vec3 w, out float wispOut, out float colOut) {
  float r3 = length(w);
  wispOut = 0.0; colOut = 0.5;
  if (r3 > 1.38) return 0.0;
  vec3 g = vec3(w.x * 0.84 + w.y * 0.54, -w.x * 0.54 + w.y * 0.84, w.z);
  vec3 wq = g + 0.34 * (vec3(nbHn(g * 1.2 + 1.5), nbHn(g * 1.2 + 6.1), nbHn(g * 1.2 + 11.3)) - 0.5);
  vec2 wc = nbWorley(wq * 2.9);
  float nMed = nbHn(wq * 3.8 + 2.0);
  float nFine = nbHn(wq * 8.5 + 8.5);
  // Galactic plane dust band carved by clear dark rifts so Ophiuchus stars shine through.
  float band = exp(-pow(wq.y / 0.62, 2.0));
  float billow = smoothstep(0.72, 0.25, 0.7 * wc.x + 0.3 * nMed);
  float rift = smoothstep(0.26, 0.58, nbHn(g * vec3(1.6, 2.8, 1.6) + vec3(3.4, -2.1, 1.9)));
  float env = smoothstep(1.38, 0.66, r3);
  // Bright lacy cirrus ridges stretch into glowing Einstein arcs behind the black hole.
  wispOut = clamp(smoothstep(0.24, 0.05, wc.y + 0.16 * (nFine - 0.5)) * (0.35 + 0.65 * band) * env, 0.0, 1.0);
  colOut = clamp(nMed * 0.65 + nFine * 0.35, 0.0, 1.0);
  return clamp(billow * (0.22 + 0.78 * band) * (0.12 + 0.88 * rift) * (0.5 + 0.8 * nFine) * env, 0.0, 1.0);
}
// Eta Carinae Homunculus dust: two Worley-cauliflower lobes and a streaked equatorial skirt.
float etaDust(vec3 w, out float mOut, out float skOut) {
  mOut = 0.5; skOut = 0.0;
  if (length(w) > 1.38) return 0.0;
  // Bipolar axis leans 41 degrees from the line of sight, matching Hubble etacar.webp.
  vec3 AX = normalize(vec3(-0.5, 0.42, 0.76));
  float a = dot(w, AX);
  vec3 pe = w - a * AX;
  float rho = length(pe);
  vec3 lc = w - sign(a) * 0.52 * AX;
  float la = dot(lc, AX);
  float sh = length(vec2(la / 0.52, length(lc - la * AX) / 0.45));
  // Cauliflower Worley billows with crisp dark crevices (3C 273 QBAKE craft).
  vec3 wq = w + 0.08 * (vec3(nbHn(w * 3.5 + 1.0), nbHn(w * 3.5 + 6.0), nbHn(w * 3.5 + 11.0)) - 0.5);
  vec2 c1 = nbWorley(wq * 5.8);
  vec2 c2 = nbWorley(wq * 12.0 + 3.7);
  float nF = nbHn(wq * 8.5 + 7.2);
  // Crisp billowing lumps separated by dark ink-like dust veins.
  float lump = smoothstep(0.76, 0.22, 0.65 * c1.x + 0.35 * c2.x) * smoothstep(0.02, 0.14, c1.y);
  float cauli = clamp(lump * (0.55 + 0.85 * nF), 0.0, 1.0);
  // Thick cauliflower lobe shell plus thinner inner dust fill so each lobe reads solid.
  float wall = exp(-pow((sh - 0.98) / 0.11, 2.0)) * (0.12 + 1.15 * cauli);
  wall += 0.32 * smoothstep(0.98, 0.48, sh) * cauli;
  // Equatorial skirt: thin sheet in the waist plane, radially streaked.
  float sk = exp(-pow(a / 0.042, 2.0)) * smoothstep(1.32, 0.32, rho) * smoothstep(0.08, 0.28, rho);
  float stk = nbHn(pe / max(rho, 1e-3) * 6.5 + vec3(0.0, 0.0, rho * 1.4));
  sk *= 0.18 + 1.35 * smoothstep(0.38, 0.76, stk);
  float dens = clamp(wall + 0.65 * sk, 0.0, 1.0);
  mOut = clamp(cauli * 0.7 + nF * 0.3, 0.0, 1.0);
  skOut = clamp(sk / max(dens, 1e-3), 0.0, 1.0);
  return dens;
}
// Ring Nebula (M57) barrel gas: radially combed Worley globules and glowing cavity fill.
float ringGas(vec3 w, out float shOut, out float fillOut) {
  shOut = 0.5; fillOut = 0.0;
  if (length(w) > 1.48) return 0.0;
  vec3 AX = normalize(vec3(0.3, 0.38, 0.87));
  vec3 U = normalize(cross(AX, vec3(0.0, 1.0, 0.0))), V = cross(AX, U);
  vec3 b = vec3(dot(w, U), dot(w, V), dot(w, AX));
  float rc = length(b.xy), sh = length(vec3(b.xy, b.z * 0.62));
  shOut = clamp(sh / 1.6, 0.0, 1.0);
  vec3 nd = b / max(length(b), 1e-3);
  // Radially stretched Worley filaments and cometary knots, after JWST ring.webp.
  vec3 rq = nd * 5.2 + vec3(0.0, 0.0, log(sh + 0.08) * 1.1);
  vec2 wc = nbWorley(rq);
  float stk = nbHn(nd * 7.5 + vec3(0.0, 0.0, log(sh + 0.06) * 1.4));
  float m = nbHn(b * 2.2 + 1.0);
  float glob = smoothstep(0.72, 0.2, 0.62 * wc.x + 0.38 * (1.0 - stk));
  float lace = smoothstep(0.24, 0.04, wc.y + 0.16 * (m - 0.5));
  float ring = exp(-pow((rc - 0.74) / 0.12, 2.0)) * exp(-pow(b.z / 0.48, 2.0));
  float wall = exp(-pow((sh - 0.82) / 0.11, 2.0)) * 0.34;
  float dens = clamp((ring + wall) * (0.28 + 1.25 * glob + 0.65 * lace) * (0.65 + 0.55 * m), 0.0, 1.0);
  // Translucent inner cavity clouds of ionized helium and oxygen.
  float fill = 0.24 * smoothstep(0.84, 0.18, sh) * (0.45 + 0.85 * nbHn(b * 2.8 + 4.3));
  fillOut = clamp(fill / 0.32, 0.0, 1.0);
  return dens;
}
// Crab Nebula (M1) filament density at w: thresholded Worley walls eroded by smooth noise.
float crabFil(vec3 w, out float eOut, out vec3 rtOut) {
  vec3 rt = vec3(0.82 * w.x + 0.57 * w.y, -0.57 * w.x + 0.82 * w.y, w.z);
  rtOut = rt;
  vec3 u = rt / vec3(1.06, 0.76, 0.78);
  vec3 nd = u / max(length(u), 1e-3);
  float bay = 0.16 * exp(-pow((nd.x + 0.7) / 0.35, 2.0) - pow((nd.y - 0.35) / 0.38, 2.0));
  float e = length(u) / (1.0 + 0.24 * (nbHn(nd * 1.4 + 5.0) - 0.5) - bay);
  eOut = e;
  if (e < 0.22 || e > 1.32) return 0.0;
  vec3 wq = w + 0.26 * (vec3(nbHn(w * 1.5 + 1.2), nbHn(w * 1.5 + 6.4), nbHn(w * 1.5 + 11.7)) - 0.5);
  vec2 c1 = nbWorley(wq * 3.8);
  vec2 c2 = nbWorley(wq * 7.2 + 4.3);
  float er1 = nbHn(wq * 3.2 + 2.1) - 0.5;
  float er2 = nbHn(wq * 6.4 + 7.3) - 0.5;
  // Thresholded cell walls keep crisp tendrils and real dark cavities between them.
  float f1 = smoothstep(0.24, 0.04, c1.y + 0.22 * er1 + 0.1 * er2);
  float f2 = smoothstep(0.18, 0.03, c2.y + 0.18 * er2) * smoothstep(0.32, 0.74, nbHn(wq * 2.2 + 1.4));
  float shell = smoothstep(0.26, 0.58, e) * smoothstep(1.16, 0.82, e);
  float outer = smoothstep(0.68, 0.92, e) * smoothstep(1.28, 0.98, e);
  return clamp((f1 * 0.92 + f2 * 0.75) * shell + f2 * 0.65 * outer, 0.0, 1.0);
}
void main() {
  vec3 w = (vec3(gl_FragCoord.xy / ${NB_N}.0, uLayer) * 2.0 - 1.0) * (uWhich == 3 ? 1.5 : 1.4);
  if (uWhich == 2) {
    float e; vec3 rt;
    float fil = crabFil(w, e, rt);
    // One step toward the pulsar bakes directional self-shading, as QBAKE does.
    float eI; vec3 rtI;
    float sh = crabFil(w - normalize(w + 1e-4) * 0.075, eI, rtI);
    // Structured Worley-eroded synchrotron billows filling the hollow interior.
    float sb = 0.62 * nbWorley(rt * 2.5 + vec3(1.5)).x + 0.38 * nbHn(rt * 3.2 + 3.1);
    float syn = smoothstep(0.76, 0.22, sb) * exp(-e * e * 1.6) * smoothstep(0.98, 0.42, e);
    // Hubble element stratification: inner/lower-left seafoam [O III], mid gold [S II], outer rust H-alpha.
    float patchN = nbHn(rt * 1.3 + vec3(4.2, -1.8, 2.5));
    float ion = clamp((e - 0.34) * 0.75 + 0.42 * (patchN - 0.44) + 0.14 * rt.y, 0.0, 1.0);
    o = vec4(fil, syn, ion, sh);
  } else if (uWhich == 3) {
    // Ring Nebula (M57): radially combed Worley globules, cavity fill and one-step inward self-shade.
    float shR, fill;
    float dens = ringGas(w, shR, fill);
    float sh2, f2;
    float shade = ringGas(w - normalize(w + 1e-4) * 0.085, sh2, f2);
    o = vec4(dens, shR, fill, shade);
  } else if (uWhich == 4) {
    // Gaia BH1 in Ophiuchus: Worley dust billows, lacy cirrus and one-step self-shade toward the star.
    float wisp, colM;
    float dens = gaiaDust(w, wisp, colM);
    float w2, c2;
    float sh = gaiaDust(w - normalize(w + 1e-4) * 0.09, w2, c2);
    o = vec4(dens, sh, wisp, colM);
  } else if (uWhich == 0) {
    // Eta Carinae Homunculus: Worley-cauliflower lobes, skirt and one-step inward self-shade.
    float m, sk;
    float dens = etaDust(w, m, sk);
    float m2, s2;
    float shade = etaDust(w - normalize(w + 1e-4) * 0.075, m2, s2);
    o = vec4(dens, m, sk, shade);
  } else {
    // V838 Monocerotis: swept Worley dust billows, combed curtains and one-step radial self-shade.
    float stk, mot;
    float dens = v838Dust(w, stk, mot);
    // One step inward toward the central star bakes directional self-shading, as QBAKE does.
    float s2, m2;
    float sh = v838Dust(w - normalize(w + 1e-4) * 0.085, s2, m2);
    o = vec4(dens, sh, mot, stk);
  }
}`;

/* ---------- static lens dirt, baked once at load (512x512 RG8) ---------- */
const DIRT_N = 512;
const DIRT = `${HEAD}
in vec2 vUv;
out vec4 o;
${NOISE}
void main() {
  float lo = smoothstep(0.5, 0.8, fbm(vec3(vUv * vec2(2.0, 1.0) * 3.0, 11.0))) * 0.7;
  float hi = smoothstep(0.78, 0.95, fbm(vec3(vUv * 18.0, 13.0)));
  o = vec4(lo, hi, 0.0, 1.0);
}`;

/* ---------- final: heat bend, grade, volume, bodies, lens, film ---------- */
const FINAL = `${HEAD}
/*BOW_DEFINE*/
uniform sampler2D uHdr, uBloom, uRays, uLut, uVol, uDirt;
// A nebula's baked dust, or the noise when no nebula shows.
uniform highp sampler3D uNeb;
uniform vec4 uSat[${MAX_FLARES}];
uniform vec4 uView, uMix, uBodyA, uBodyB, uCam, uFilm, uFx1, uFx2, uFx3, uFx4, uFx5;
uniform vec2 uBodyK;
// The Sun's egg: the ship's x, y and size in pixels and weight; heading, shield slant, glint.
uniform vec4 uShip, uShip2;
// The pale blue dot: its x and y in pixels, the ray's weight, the dot's weight.
uniform vec4 uDot;
// Two far companions as points: x, y in pixels, light, then the colour's place on the ramp.
uniform vec4 uComp, uComp2;
// Their discs' radii in pixels; 0 for a point.
uniform vec2 uCompR;
// Sagittarius A*'s nuclear star cluster at true scale: light, toy units per parsec.
uniform vec4 uCrowd;
// Pōwehi's galaxy M87 at true scale: light, toy units per kpc, the near jet's screen direction.
uniform vec4 uGal;
// The probe at the horizon: x, y and size in pixels, weight; redshift g and the beacon's blink.
uniform vec4 uProbe, uProbe2;
uniform vec3 uHal, uStreak;
// The far lens's sway with the mouse, -1 to 1 on each axis.
uniform vec2 uSway;
// A black hole: on, and the lensed stars' gain.
uniform vec2 uHoleF;
// A runaway: on, heading, size in R, kind (0 bow shock, 1 wake); and its colour.
uniform vec4 uBow;
// A lens scene's deep field: its cells' scale in R, held near the screen's own.
uniform float uDeepK;
uniform vec3 uBowC;
// A pulsar's pulse: 1 while a beam crosses the eye, 0 between; below 0 for any other star.
uniform float uPulse;
// The far flare's light: 1 for most stars, less for a star seen only through a lens.
uniform float uFarK;
// A magnetar's giant flare: the flash, the fireball's radius in R, its light, the pulsing tail.
uniform vec4 uQuake;
// CMEs: the direction in the view and the front's distance; the age in s, light and seed.
uniform vec4 uCme[${MAX_CME}], uCme2[${MAX_CME}];
// Each CME's half angle, in radians.
uniform float uCmeW[${MAX_CME}];
// A flare star's superflare: the site's direction in the view, and its light.
uniform vec4 uSuper;
// A supergiant's dust puff: the site's direction in the view, and its age in s; its weight.
uniform vec4 uPuff;
uniform float uPuffW;
// Two bursts of wind clumps: the site's direction in the view and the age in s; weight and seed.
uniform vec4 uClump[2], uClump2[2];
// A young star's accretion burst: the disk's axis in the view and the age in s; the funnels' azimuth and weight.
uniform vec4 uAcc, uAcc2;
// The camera's turn: a nebula that hangs in space turns with a drag.
uniform mat3 uCamM;
uniform vec2 uRes, uC;
uniform float uFrame, uTime, uExpo, uSc, uRow, uLens, uHaze, uFull;
// 1 while dust puffs show: the volume's blue holds their cover.
uniform float uVeilF;
// Above 0, the volume's blue holds pearl light: the Sun's pale corona.
uniform float uPearlF;
// The deep: 1 to x32, 0 at the farthest zoom; the flare dims and shrinks to a dot.
uniform float uDeep;
// The Sun's heliosphere: 0 off, 1 full.
uniform float uHelio;
// The frame's faint heat warble, in pixels; 0 is off.
uniform float uWarble;
// Device pixels per CSS pixel: screen-fixed effects keep their size in CSS pixels.
uniform float uDpr;
// The star switch's fade: 1 is full light, 0 is black.
uniform float uDip;
in vec2 vUv;
out vec4 o;
const float R = ${R.toFixed(1)};
${NOISE}
float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
// PCG3D (Jarzynski and Olano 2020): three independent 32-bit draws.
uvec3 pcg3(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
// The kernel's white core, added to the hot light before the grade.
float kern(vec2 fc) {
  float s = 0.0;
  for (int k = 0; k < ${MAX_FLARES}; k++) {
    float S = uSat[k].z;
    if (S <= 0.0) continue;
    vec2 d = (fc - uSat[k].xy) / uSc;
    s += S * (6.0 * exp(-dot(d, d) / 90.0) + 1.2 * exp(-dot(d, d) / 2400.0));
  }
  return s;
}
vec3 sig(vec2 uv, float kx) {
  vec4 v = texture(uVol, uv);
  float pc = uVeilF > 0.0 ? v.b : 0.0;
  float lb = (v.b - pc) * (1.0 - min(uPearlF, 1.0));
  // No haze over the disk, save on dusty stars: it read as blobs on every star.
  // The puffs' cover stays over the disk.
  float off = smoothstep(R * 0.97, R * 1.03, length(uView.xy + (uv * 2.0 - 1.0) * uView.zw));
  v = mix(vec4(0.0, 0.0, 0.0, 1.0 - pc), v, max(off, min(uFilm.w, 1.0)));
  // The volume dims what lies behind it and adds the star light it scatters.
  vec3 h = (texture(uHdr, uv).rgb + texture(uRays, uv).rgb * uMix.x * uFx1.y) * v.a + texture(uBloom, uv).rgb * 0.38 * uFx1.x;
  // The volume's green holds a binary's glowing gas: it takes the cool ramp.
  return vec3(h.r * uMix.y + kx + v.r + lb, h.g * uMix.z + v.r * 0.15 + v.g, v.b * min(uPearlF, 1.0));
}
// Tone curves on the scene light x; each returns a place on the ramp, 0 to 1.
// ACES: the Narkowicz fit, then display gamma.
// ACES, the house curve (Tom, 2026-11-24): its exposure and gamma are fitted to Film's shadows and mids.
// The colour ramps carry the display response, so the gamma is 1.4, not 2.2; the highlights keep ACES's roll-off.
float toneAces(float x) { x *= 0.4; return pow(clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0), 1.0 / 1.4); }
// AgX: a log2 encoding, then its default contrast curve.
float toneAgx(float x) {
  float e = clamp((log2(max(x, 1e-6)) + 12.47393) / 16.5, 0.0, 1.0);
  float e2 = e * e, e4 = e2 * e2;
  return clamp(15.5 * e4 * e2 - 40.14 * e4 * e + 31.96 * e4 - 6.868 * e2 * e + 0.4298 * e2 + 0.1191 * e - 0.00232, 0.0, 1.0);
}
// s.z is pearl light: the ramp's brightness, drawn as a pale warm grey.
vec3 grade(vec3 s) {
  float I = s.x + s.y + s.z;
  // The full view shows the whole bright disk, so it takes less exposure.
  float x = I * uExpo * uFx3.y * (1.0 - 0.15 * uLens) * (1.0 - 0.5 * uFull);
  // Real light: the exposure rises as the view pulls back, so the disk burns white.
  x *= uFx3.w;
  // uFx4.x picks the curve: 0 film, 1 ACES, 2 AgX.
  float t = uFx4.x < 0.5 ? 1.0 - exp(-x) : uFx4.x < 1.5 ? toneAces(x) : toneAgx(x);
  // The long lens presses the tones: a slightly darker, harder curve.
  t = pow(t, 1.0 + 0.15 * uLens);
  float fr = s.y / max(I, 1e-5);
  vec3 a = texture(uLut, vec2(t, (uRow * 2.0 + 0.5) / ${LUTS.length.toFixed(1)})).rgb;
  vec3 b = texture(uLut, vec2(t, (uRow * 2.0 + 1.5) / ${LUTS.length.toFixed(1)})).rgb;
  vec3 c = mix(a, b, fr);
  vec3 pale = min(vec3(dot(c, vec3(0.3, 0.55, 0.15))) * vec3(1.05, 1.0, 0.9), 1.0);
  return mix(c, pale, s.z / max(I, 1e-5));
}
vec3 grade(vec2 s) { return grade(vec3(s, 0.0)); }
// The look: a sun-glare preset, then contrast, saturation and warmth.
// uFx4.y: 0 none, 1 furnace, 2 viewing glass, 3 bleach, 4 gold haze.
vec3 look(vec3 c) {
  float k = uFx4.y;
  float con = uFx4.z, sat = uFx4.w, warm = uFx5.x;
  if (k > 0.5 && k < 1.5) {
    // Furnace: highlights burn gold to white, warm blacks crush.
    float l = dot(c, vec3(0.3, 0.55, 0.15));
    c = mix(c, vec3(1.0, 0.86, 0.55), smoothstep(0.45, 0.95, l) * 0.45);
    c = pow(c, vec3(1.15, 1.25, 1.45));
    con *= 1.25; warm += 0.35;
  } else if (k > 1.5 && k < 2.5) {
    // Viewing glass: a dark welder's filter; only the bright star shows, crisp.
    float l = dot(c, vec3(0.3, 0.55, 0.15));
    c *= smoothstep(0.35, 1.0, l) * 1.6;
    c *= vec3(1.0, 0.72, 0.38);
    con *= 1.4;
  } else if (k > 2.5 && k < 3.5) {
    // Bleach: the silver kept; colour drops, contrast climbs.
    sat *= 0.45; con *= 1.45;
  } else if (k > 3.5) {
    // Gold haze: blacks lift, the frame softens into gold.
    c = mix(vec3(0.07, 0.05, 0.02), vec3(1.0), c);
    con *= 0.8; warm += 0.45;
  }
  c = clamp((c - 0.5) * con + 0.5, 0.0, 1.0);
  float g = dot(c, vec3(0.3, 0.55, 0.15));
  c = mix(vec3(g), c, sat);
  c *= vec3(1.0 + 0.12 * warm, 1.0 + 0.02 * warm, 1.0 - 0.16 * warm);
  return c;
}
${FLARE}
// The Buoy Business anamorphic flare, in the star's own colour (Tom, 2026-11-24).
// The parts replace flBuoy: its warm pull turns blue streaks grey.
// The toy's gains: orb, streak, ghosts, on the graded frame.
const vec3 SL_FLARE = vec3(0.32, 0.55, 0.18);
// One ghost: a soft disc with a brighter rim, as an aperture ghost shows.
float ringGhost(vec2 uv, vec2 at, float asp, float r) {
  return max(flGhost(uv, at, asp, r) - 0.55 * flGhost(uv, at, asp, r * 0.7), 0.0);
}
// src is in pixels; g scales the whole flare; fall sets the orb's width.
// len sets the streak's falloff; reach, in frame heights, is where it ends.
// ob scales the orb alone.
vec3 lensFlare(vec2 src, float g, float fall, float len, float reach, float ob) {
  vec2 uv = gl_FragCoord.xy / uRes, s = src / uRes;
  float asp = uRes.x / uRes.y;
  vec2 d = flOffset(uv, s, asp, 1.0);
  vec3 orb = mix(uStreak, vec3(1.0), 0.45) * flOrb(d, fall) * SL_FLARE.x * uFx5.y * ob;
  // The streak tapers out before the frame's edge, as a real lens streak does.
  float cut = smoothstep(reach, reach * 0.45, abs(d.x));
  vec3 line = uStreak * flLine(d, FL_BB.x, len) * cut * SL_FLARE.y * uFx2.x;
  // Ghosts lie on the line through the frame's centre.
  // A light near the centre still throws them a little off axis.
  // The mouse sway moves the lens's optical centre, so the ghosts swing.
  vec2 toC = vec2(0.5) + uSway * vec2(0.025, 0.02) - s;
  toC = mix(vec2(-0.16, 0.11), toC, smoothstep(0.0, 0.15, length(toC)));
  float gh = 0.9 * ringGhost(uv, s + toC * 0.7, asp, 0.04) + 0.5 * ringGhost(uv, s + toC * 2.2, asp, 0.13);
  float gc = 0.7 * ringGhost(uv, s + toC * 1.4, asp, 0.08) + 0.4 * flGhost(uv, s - toC * 0.45, asp, 0.025);
  vec3 ghost = (mix(uStreak, uStreak * FL_ORANGE, 0.4) * gh + mix(uStreak.bgr, vec3(0.6, 0.9, 0.8), 0.5) * gc) * SL_FLARE.z * uFx5.z;
  return (orb + line + ghost) * g;
}
// A sparse starfield in two layers on a magnitude curve; yaw and pitch slide it.
vec3 starfield(vec2 fc) {
  vec3 acc = vec3(0.0);
  for (int l = 0; l < 2; l++) {
    float fine = l == 0 ? 1.0 : 0.0;
    float cell = mix(26.0, 9.0, fine) * uSc;
    // The sway slides the near layer more than the far one: a little depth.
    vec2 q = (fc - uSway * uRes.y * mix(0.008, 0.003, fine)) / cell + vec2(17.3, 5.1) * float(l) + uCam.xy * vec2(-30.0, 30.0) * mix(1.0, 0.6, fine);
    vec2 id = floor(q), f = fract(q) - 0.5;
    if (hash(id + float(l) * 13.1) > mix(0.16, 0.05, fine)) continue;
    vec2 at = (vec2(hash(id + 3.7), hash(id + 9.1)) - 0.5) * 0.8;
    float dd = length((f - at) * cell) / uSc;
    // Magnitude 0 to 5; most stars sit near the faint end.
    float m = 5.0 * pow(hash(id + 21.3), mix(0.45, 0.25, fine));
    // Five magnitudes span a factor of 100; the floor lifts the faintest over the grain.
    float b = mix(0.14, 0.08, fine) + 2.4 * pow(10.0, -0.4 * m);
    vec3 col = mix(vec3(1.0, 0.8, 0.62), vec3(0.72, 0.84, 1.0), hash(id + 5.5));
    // A bright star wears a small soft halo.
    float halo = 0.15 * smoothstep(0.4, 1.2, b) * exp(-dd * dd / 8.0);
    acc += col * (b * exp(-dd * dd / mix(1.1, 0.5, fine)) + halo);
  }
  return acc;
}
// The Sun's heliosphere, seen deep out (Tom, 2026-12-06): an egg past x32.
// Lengths in Mm: one AU is 149,600 Mm.
const float AU = 149600.0;
// A uniform shell between radii a and b, seen through at distance d: its depth.
float shellDepth(float d, float a, float b) {
  return 2.0 * (sqrt(max(b * b - d * d, 0.0)) - sqrt(max(a * a - d * d, 0.0)));
}
vec3 helio(vec2 P) {
  // The nose faces the interstellar wind, to the upper left; the tail trails down right.
  vec2 n = normalize(vec2(-0.82, 0.57));
  float d = length(P);
  float th = acos(clamp(dot(P, n) / max(d, 1.0), -1.0, 1.0));
  // The heliopause: 121 AU at the nose, as Voyager 1 found; a blunt nose, an open tail.
  float t = min(th, 2.5);
  float hp = 121.0 * AU * (t > 1e-3 ? t / sin(t) : 1.0);
  // The termination shock: 90 AU at the nose, rounder, stretched to 160 AU behind.
  float ts = AU * mix(90.0, 160.0, 0.5 - 0.5 * cos(th));
  // The hydrogen wall: a thin pile of neutral gas just past the nose.
  float hw = hp * 1.22;
  // The frame's half height in AU stands in for how far out the eye is.
  float e = uView.w / AU;
  // The sheath's glow seen whole: it gathers as the eye nears the shock.
  float near = smoothstep(45.0, 85.0, e);
  // The heliosheath: hot, turbulent gas between the shock and the heliopause.
  float sheath = shellDepth(d, ts, hp) / hp;
  float wall = shellDepth(d, hp, hw) / hp * smoothstep(0.2, 0.9, cos(th));
  // Slow turbulence breaks up the sheath; it churns over minutes.
  float turb = 0.45 + 1.1 * fbm(vec3(P / (55.0 * AU), uTime * 0.004));
  // The tail thins and fades far behind.
  float tail = exp(-max(d - 150.0 * AU, 0.0) / (260.0 * AU));
  vec3 col = (vec3(0.95, 0.7, 0.48) * sheath * turb * 0.12 * near + vec3(0.55, 0.7, 1.0) * wall * 0.35) * tail;
  // Inside the sheath, wisps stream past the eye in toward the Sun as it pulls out.
  // Log-polar flow: a wisp slides inward as the view widens; two layers give depth.
  float inside = smoothstep(55.0, 90.0, e) * smoothstep(160.0, 118.0, e);
  if (inside > 0.0) {
    vec2 q = (P - uView.xy) / uView.w;
    float rq = length(q);
    vec2 rd = q / max(rq, 1e-3);
    float u = log2(e);
    float w = 0.0;
    for (int i = 0; i < 2; i++) {
      float fi = float(i);
      // The near layer moves faster and is coarser than the far one.
      float sp = mix(2.5, 1.4, fi), ang = mix(5.0, 11.0, fi);
      float k = fbm(vec3(rd * ang + fi * 9.1, (log2(rq) + u * sp) * 1.3 + uTime * 0.02));
      w += smoothstep(0.45, 0.8, k) * mix(1.0, 0.6, fi);
    }
    // The wisps stay off the middle, where the Sun's light sits, and fill the edges.
    col += vec3(0.95, 0.72, 0.5) * w * 0.22 * inside * smoothstep(0.12, 0.7, rq);
  }
  // Crossing the heliopause, the hydrogen wall sweeps across the frame from the nose side.
  float sweep = smoothstep(105.0, 125.0, e) * smoothstep(175.0, 145.0, e);
  if (sweep > 0.0) {
    vec2 q = (P - uView.xy) / uView.w;
    float front = mix(1.6, -1.6, smoothstep(110.0, 165.0, e));
    float sheet = exp(-pow((dot(q, n) - front) / 0.35, 2.0));
    float veil = 0.6 + 0.8 * fbm(vec3(q * 3.0, uTime * 0.02));
    col += vec3(0.55, 0.7, 1.0) * sheet * veil * 0.4 * sweep;
  }
  return col;
}
// Hash without Sine, 2 in and 4 out (Dave Hoskins, MIT).
vec4 hash42(vec2 p) {
  vec4 q = fract(vec4(p.xyxy) * vec4(0.1031, 0.1030, 0.0973, 0.1099));
  q += dot(q, q.wzxy + 33.33);
  return fract((q.xxyz + q.yzzw) * q.zywx);
}
// One galaxy: an exponential profile of scale s, axis ratio e, turned by a.
float galaxy(vec2 q, float s, float e, float a) {
  vec2 r = vec2(cos(a) * q.x + sin(a) * q.y, -sin(a) * q.x + cos(a) * q.y);
  r.y /= e;
  return exp(-length(r) / s);
}
// The deep field behind the lens, in the source plane, in R: two layers of hashed galaxies.
// Far galaxies redden; nearer ones are blue spirals and pale ellipticals.
// k scales the cells to the lens: specks, small galaxies and a few large ones.
// ctr.xy: the lens axis in the source plane; ctr.z 1 clears galaxies near it.
// Near the axis, arcs grow long and line up as rings; far off, they stay short.
vec3 deepField(vec2 b, float k, vec3 ctr) {
  vec3 col = vec3(0.0);
  for (int L = 0; L < 3; L++) {
    float cell = k * (L == 0 ? 0.011 : L == 1 ? 0.04 : 0.15);
    vec2 g = floor(b / cell);
    for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
      vec2 id = g + vec2(dx, dy);
      vec4 h = hash42(id + float(L) * 71.3);
      if (h.w < (L == 0 ? 0.2 : L == 1 ? 0.5 : 0.8)) continue;
      vec2 c = (id + h.xy) * cell;
      float sz = cell * (L == 0 ? 0.03 + 0.04 * h.z : L == 1 ? 0.04 + 0.05 * h.z : 0.03 + 0.05 * h.z);
      float I = galaxy(b - c, sz, 0.25 + 0.75 * fract(h.z * 7.0), h.x * 6.283);
      I *= mix(1.0, smoothstep(12.0 * sz, 30.0 * sz, length(c - ctr.xy)), ctr.z);
      vec3 tint = mix(vec3(0.55, 0.68, 1.0), vec3(1.0, 0.42, 0.28), fract(h.y * 13.0));
      col += tint * I * (L == 0 ? 0.1 + 0.25 * fract(h.w * 31.0) : 0.15 + 0.4 * fract(h.w * 31.0));
    }
  }
  return col;
}
// A point of light: a hard core in a soft glow that falls off slowly, no spikes (Tom, 2026-11-24).
// len sets how far the glow reaches, in R.
float pip(vec2 d, float pw, float len) {
  float r = length(d);
  return exp(-r * r / (pw * pw * 2.0)) + 0.5 * exp(-r / (pw * 2.5)) + 0.12 * exp(-r / len);
}
// A strong lens round a far star (Tom, 2026-11-24): the light is traced, not drawn.
// q: the view in R, turned so the lens lies along +x; Pv: the same point unturned.
// The lens is a singular isothermal sphere uBow.z radii off; each pixel looks back to the source plane: b = t - tE t/|t|.
// uBow.x - 1 picks the field, after each object's own image (Tom, 2026-11-25):
// 0 Earendel: one giant elliptical; the star sits by the critical curve on the red Sunrise Arc and shows twice.
// 1 Mothra: MACS J0416, a merging cluster with two cores in an elongated swarm.
// 2 UHZ1: Abell 2744, three cores in a violet X-ray glow; a weak lens, one image, a purple dot.
// 3 MoM-z14: no cluster and no lens; a faint red smudge in an open deep field.
vec3 lensScene(vec2 q, vec2 Pv) {
  float sty = uBow.x - 1.0;
  float D = uBow.z, tE = (sty > 2.5 ? 0.0 : sty > 1.5 ? 0.45 : 0.86) * D;
  // The mouse sway slides the layers by depth: the foreground stars most, the cluster less, the deep field least.
  // The lens is traced from the shifted places, so the arcs flow and re-form as the view sways.
  vec2 ax = vec2(cos(uBow.y), sin(uBow.y));
  vec2 sw = vec2(dot(uSway, ax), ax.x * uSway.y - ax.y * uSway.x) * D * 0.07;
  vec2 lens = vec2(D, 0.0) + sw * 0.5;
  vec2 t = q - lens;
  float tl = max(length(t), 1e-3);
  vec2 b = t - tE * t / tl + sw * 0.35;
  float pw = max(length(fwidth(q)), 1e-3);
  // The host galaxy, round the object's own source position, in uBowC.
  // A far star's host is a clumpy disc with blue knots; a far galaxy is small and compact.
  bool gal = sty > 1.5;
  vec2 bs = vec2(-(D - tE), 0.0) + sw * 0.35;
  vec2 hq = b - bs - (gal ? vec2(0.0) : vec2(0.004, 0.006) * D);
  float host = galaxy(hq, (sty > 2.5 ? 0.016 : gal ? 0.005 : 0.011) * D, gal ? 0.6 : 0.7, 0.8);
  // Earendel's host lies long and thin across the lens axis: the Sunrise Arc.
  if (sty < 0.5) host = galaxy(hq, 0.035 * D, 0.25, 1.5708);
  // Its inner counter-image stays faint, so one long arc leads.
  float lead = sty < 0.5 ? mix(0.12, 1.0, smoothstep(0.95 * tE, 1.05 * tE, tl)) : 1.0;
  float knots = 0.0;
  for (int k = 0; k < 7; k++) {
    vec4 h = hash42(vec2(float(k), 3.7));
    knots += galaxy(hq - (h.xy - 0.5) * (gal ? 0.008 : 0.03) * D, (0.0016 + 0.002 * h.z) * D * (gal ? 0.5 : 1.0), 1.0, 0.0);
  }
  vec3 col = (uBowC * host * (gal ? 2.2 : 0.9) + (gal ? uBowC : vec3(0.7, 0.8, 1.0)) * knots * (gal ? 0.5 : 0.6)) * lead;
  // Every galaxy behind the cluster is bent too: arcs and arclets ring it.
  vec2 dk = vec2(13.7, -5.1) * uDeepK * 0.01;
  col += deepField(b + dk, uDeepK, vec3(dk + sw * 0.35, 1.0));
  // The cluster in front, gold: one giant elliptical, two cores or three, in their own halo.
  vec3 gold = vec3(1.0, 0.8, 0.52);
  if (sty < 2.5) {
    vec2 c1 = sty > 1.5 ? vec2(-0.3, 0.25) * tE : sty > 0.5 ? vec2(-0.28, 0.34) * tE : vec2(0.0);
    vec2 c2 = sty > 1.5 ? vec2(0.35, -0.2) * tE : vec2(0.3, -0.36) * tE;
    vec2 c3 = vec2(0.05, 0.6) * tE;
    float n = sty < 0.5 ? 1.0 : sty < 1.5 ? 2.0 : 3.0;
    col += gold * 1.6 * galaxy(t - c1, 0.016 * D / sqrt(n), 0.72, 0.4);
    if (n > 1.5) col += gold * 1.3 * galaxy(t - c2, 0.013 * D, 0.6, -0.7);
    if (n > 2.5) col += gold * 1.1 * galaxy(t - c3, 0.011 * D, 0.8, 1.2);
    col += gold * 0.16 * exp(-tl / (0.35 * max(tE, 0.3 * D)));
    // The members swarm round the cores; a merging cluster's swarm is long.
    vec2 st = sty > 0.5 && sty < 1.5 ? vec2(1.5, 0.6) : vec2(1.0);
    for (int k = 0; k < 48; k++) {
      vec4 h = hash42(vec2(float(k) * 1.37, 9.1));
      vec2 c = (h.xy - 0.5) * 2.6 * max(tE, 0.7 * D) * sqrt(h.z) * st;
      col += gold * galaxy(t - c, (0.0025 + 0.008 * h.w * h.w) * D, 0.45 + 0.5 * h.z, h.x * 6.283) * (0.5 + 0.8 * h.w);
    }
    // Abell 2744's hot gas, as Chandra sees it: a soft violet glow in three lobes.
    if (sty > 1.5) col += vec3(0.5, 0.36, 1.0) * 0.32 * (exp(-length(t - c1) / (0.4 * D)) + exp(-length(t - c2) / (0.35 * D)) + 0.7 * exp(-length(t - c3) / (0.3 * D)));
  }
  // A few foreground stars of our own galaxy.
  for (int k = 0; k < 3; k++) {
    vec4 h = hash42(vec2(float(k) + 41.0, 2.3));
    vec2 c = vec2((h.x - 0.2) * 2.2 * D, (h.y - 0.5) * 1.6 * D);
    col += vec3(0.85, 0.9, 1.0) * pip(q - c - sw, pw, (0.004 + 0.008 * h.z) * D) * 0.5 * h.w;
  }
  // A far galaxy has no point of light.
  // UHZ1 as Chandra shows it: a hazy neon purple oval round a light pink core.
  if (gal) {
    if (sty < 2.5) col += uBowC * 1.1 * galaxy(hq, 0.02 * D, 0.7, 0.5) + vec3(1.0, 0.75, 0.9) * pip(Pv, pw, 0.003 * D) * 0.7;
    // MoM-z14: a soft red glow round the smudge, so it reads as a galaxy.
    else col += uBowC * 0.5 * exp(-length(hq) / (0.05 * D));
    return col;
  }
  // The star itself, twice: here, burning, and its fainter counter-image past the cluster.
  // The counter-image follows the lens: it stands at b - tE b/|b| from the lens centre, b the star's source place.
  vec2 sb = -lens - tE * normalize(-lens) + sw * 0.35;
  vec2 ci = lens + sb - tE * sb / max(length(sb), 1e-3);
  col += vec3(1.0) * pip(Pv, pw, 0.012 * D) * 1.4;
  col += vec3(1.0) * pip(q - ci, pw, 0.007 * D) * 0.45;
  return col;
}
// Dense background star field in world sky coordinates, bent by Gaia BH1 or seen through nebula gaps.
vec3 ophStars(vec2 sky, float pw) {
  vec3 acc = vec3(0.0);
  for (int L = 0; L < 2; L++) {
    float cell = L == 0 ? 0.21 : 0.085;
    float fade = smoothstep(cell * 0.25, cell * 0.06, pw);
    if (fade <= 0.0) continue;
    vec2 g = floor(sky / cell);
    for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
      vec2 id = g + vec2(dx, dy);
      vec4 h = hash42(id + float(L) * 43.7 + 11.2);
      if (h.w < (L == 0 ? 0.42 : 0.52)) continue;
      vec2 c = (id + 0.12 + 0.76 * h.xy) * cell;
      float dd = length(sky - c);
      float rad = min(pw * (L == 0 ? 1.25 : 0.9), cell * 0.14);
      float b = (L == 0 ? 0.95 : 0.42) * pow(h.z, 2.2) + 0.05;
      vec3 col = mix(vec3(1.0, 0.76, 0.54), vec3(0.74, 0.86, 1.0), fract(h.x * 17.3));
      acc += col * b * fade * (exp(-dd * dd / (rad * rad * 1.4)) + 0.18 * exp(-dd / (rad * 3.5)));
    }
  }
  return acc;
}
// Eta Carinae's Homunculus, after Hubble (etacar.webp): two Worley-cauliflower lobes and waist glow.
// 64-step front-to-back march through baked 192³ dust with one-step self-shading and jq dithering.
vec3 etaNeb(vec2 pR) {
  vec2 q = pR / uBow.z;
  float pw = max(length(fwidth(q)), 1e-4);
  float vis = smoothstep(1.2, 6.0, uView.w / R);
  float d2 = dot(q, q);
  if (vis <= 0.0 || d2 > 2.2) return vec3(0.0);
  float zMax = sqrt(max(2.2 - d2, 0.0));
  vec3 acc = vec3(0.0);
  float T = 1.0;
  const int N = 64;
  float dt = 2.0 * zMax / float(N);
  float jq = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  vec3 AX = normalize(vec3(-0.5, 0.42, 0.76));
  for (int i = 0; i < N; i++) {
    // Front to back so the near dusty lobe truly hides the far lobe and waist behind it.
    float z = zMax - (float(i) + 0.5 + jq) * dt;
    vec3 w = uCamM * vec3(q, z);
    if (any(greaterThan(abs(w), vec3(1.38)))) continue;
    vec4 nb = texture(uNeb, w / 2.8 + 0.5);
    float dens = nb.r, mot = nb.g, sk = nb.b, sh = nb.a;
    float r3 = max(length(w), 0.04);
    // Electric blue-cyan UV light bursting out of Eta Carinae's pinched waist (etacar.webp).
    float waist = exp(-r3 * 5.2) * exp(-abs(dot(w, AX)) * 4.5);
    if (dens < 0.004 && waist < 0.004) continue;
    // One-step directional self-shading: warm lit cauliflower faces beside deep dark crevices.
    float selfSh = 0.07 + 1.55 * exp(-2.3 * sh);
    vec3 dustC = mix(vec3(0.38, 0.21, 0.17), vec3(0.96, 0.74, 0.62), smoothstep(0.25, 0.82, mot));
    dustC = mix(dustC, vec3(0.95, 0.86, 0.78), sk * 0.55);
    // Scattered blue-white waist light tints the inner throat of both lobes.
    dustC += vec3(0.32, 0.68, 1.0) * waist * 1.4;
    vec3 emit = dustC * (0.68 / (0.2 + r3 * r3 * 0.9)) * selfSh * dens + vec3(0.38, 0.72, 1.0) * waist * 1.65;
    acc += T * emit * dt * 1.65;
    T *= exp(-dens * dt * 4.4);
    if (T < 0.015) break;
  }
  // Faint red nitrogen outer ejecta knots and Carina stars, feathered cleanly into space.
  float d = sqrt(d2);
  float oe = exp(-pow((d - 1.28) / 0.2, 2.0)) * smoothstep(1.48, 1.3, d) * 0.14 * pow(fbm(vec3(q * 11.0, 2.0)), 3.0);
  vec2 sky = (uCamM * vec3(q, -1.0)).xy;
  float sFade = smoothstep(1.46, 0.88, d);
  return (acc + vec3(1.0, 0.28, 0.2) * oe + ophStars(sky * 1.3, pw * 1.3) * 0.35 * T * sFade) * vis;
}
// Gaia BH1's dormant black hole, orbiting uBow.z R out in Ophiuchus (after NOIRLab gaiabh1.webp).
// 56-step front-to-back march over baked 192³ Worley dust with one-step self-shading and jq dithering;
// rays behind the hole bend through its point lens into concentric star arcs and bright Einstein crescents.
vec3 dormantHole(vec2 P) {
  vec2 q = P / (R * uBow.z);
  float pw = max(length(fwidth(q)), 1e-4);
  float vis = smoothstep(1.8, 9.0, uView.w / R);
  if (vis <= 0.0) return vec3(0.0);
  // Tilted 3D 186-day orbit (about 52 degrees); uCamM turns world space into the view.
  float ang = uBow.y;
  vec3 bhW = vec3(cos(ang), sin(ang) * 0.62, sin(ang) * 0.78);
  vec3 bhV = bhW * uCamM;
  vec2 dq = q - bhV.xy;
  float rr = max(length(dq), 1e-4);
  float tE = 0.28, rSh = 0.42 * tE;
  float defl = min(tE * tE / max(rr, rSh * 0.8), 3.2);
  vec2 bend = (dq / rr) * defl;
  float sh = smoothstep(rSh * 1.04, rSh * 0.93, rr);
  // 56-step front-to-back march through the baked 192³ Ophiuchus Worley dust volume.
  vec3 acc = vec3(0.0);
  float T = 1.0;
  float d2 = dot(q, q);
  if (d2 < 2.2) {
    float zMax = sqrt(max(2.2 - d2, 0.0));
    const int N = 56;
    float dt = 2.0 * zMax / float(N);
    // Interleaved gradient noise breaks step bands cleanly, as in 3C 273.
    float jq = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
    for (int i = 0; i < N; i++) {
      float z = zMax - (float(i) + 0.5 + jq) * dt;
      // Dust behind the black hole bends through its lens and hides behind its shadow.
      float behind = smoothstep(bhV.z + 0.08, bhV.z - 0.14, z);
      vec2 qRay = q - bend * behind;
      vec3 w = uCamM * vec3(qRay, z);
      if (any(greaterThan(abs(w), vec3(1.38)))) continue;
      vec4 nb = texture(uNeb, w / 2.8 + 0.5);
      float dens = nb.r, bSh = nb.g, wisp = nb.b, colM = nb.a;
      // Faint wind and ambient dust focused round the dormant hole, never a glowing disc.
      float rBh = length(w - bhW);
      float halo = exp(-rBh / 0.22) * smoothstep(0.09, 0.17, rBh) * wisp * 0.45;
      float tot = dens + halo;
      if (tot < 0.004) continue;
      float occ = 1.0 - sh * behind;
      float rStar = max(length(w), 0.06);
      // One-step directional self-shading toward the G star (QBAKE style).
      float selfSh = 0.08 + 1.45 * exp(-2.2 * bSh);
      vec3 starC = vec3(1.0, 0.78, 0.46) * (0.48 / (0.1 + rStar * rStar * 2.6)) * selfSh;
      vec3 galC = mix(vec3(0.22, 0.3, 0.54), vec3(0.84, 0.52, 0.28), colM) * (0.18 + 0.65 * wisp) * (0.35 + 0.65 * selfSh);
      vec3 haloC = vec3(0.68, 0.8, 1.0) * halo * 1.1;
      acc += T * occ * ((starC + galC) * dens + haloC) * dt * 1.15;
      T *= exp(-(dens * 2.3 + halo * 0.8) * dt);
      if (T < 0.015) break;
    }
  }
  // Dense Ophiuchus starfield bent into concentric curved arcs round the black hole.
  vec2 skyBent = (uCamM * vec3(q - bend, -1.0)).xy;
  vec3 stars = (ophStars(skyBent, pw) + ophStars(skyBent * 2.1 + 7.3, pw * 2.1) * 0.45) * (1.0 - sh) * T;
  // NOIRLab gaiabh1.webp signature: luminous double-crescent Einstein arcs of the bent Milky Way band.
  vec2 dir = dq / rr;
  float arcAz = pow(abs(dot(dir, normalize(vec2(-0.56, 0.83)))), 2.4);
  vec3 ein = mix(vec3(0.62, 0.74, 0.96), vec3(0.95, 0.97, 1.0), arcAz);
  // Thin crescents, faint between them, so the lens never reads as a target.
  ein *= (0.03 + 0.5 * arcAz) * exp(-pow((rr - tE) / (0.04 * tE), 2.0)) * (1.0 - sh);
  // A faint photon ring, warmed subtly toward the G star.
  vec2 toStar = normalize(-bhV.xy + 1e-4);
  float side = 0.72 + 0.48 * max(dot(dir, toStar), 0.0);
  vec3 phot = mix(vec3(0.82, 0.9, 1.0), vec3(1.0, 0.86, 0.66), 0.35 * max(dot(dir, toStar), 0.0));
  phot *= 0.3 * exp(-pow((rr - rSh * 1.03) / (0.04 * rSh), 2.0)) * side;
  vec3 maskFar = -starfield(gl_FragCoord.xy) * uCam.w * sh;
  return (acc + stars + ein + phot) * vis + maskFar;
}
// The Einstein Cross (Q2237+030), after Hubble: a quasar 8 billion light years back,
// lensed into four images round the bulge of a near barred spiral, Huchra's Lens.
// p: the view in R, the lens at the centre; uBow.z sets the scene's scale.
vec3 einCross(vec2 p) {
  float D = uBow.z, tE = 0.12 * D;
  float pw = max(length(fwidth(p)), 1e-3);
  vec2 sw = uSway * D * 0.05;
  vec2 t = p - sw * 0.5;
  float tl = max(length(t), 1e-3);
  // The deep field behind, bent round the lens.
  vec3 col = deepField(t - tE * t / tl + sw * 0.35 + vec2(7.1, 3.3) * uDeepK * 0.01, uDeepK, vec3(0.0)) * 0.8;
  // The quasar's host galaxy, drawn out into a faint ring through the four images.
  col += vec3(0.75, 0.6, 1.0) * 0.1 * exp(-pow((tl - tE) / (0.1 * tE), 2.0));
  // The lens galaxy, seen near face on: a gold bulge, a short bar, blue arms with dust.
  float r = tl / D, a = atan(t.y, t.x);
  vec3 gold = vec3(1.0, 0.82, 0.58);
  col += gold * (1.5 * galaxy(t, 0.06 * D, 0.85, 0.6) + 0.5 * galaxy(t, 0.1 * D, 0.3, 0.6));
  float arms = pow(0.5 + 0.5 * cos(2.0 * a - 7.0 * log(r + 0.03)), 4.0);
  float dust = fbm(vec3(t / D * 18.0, 1.0));
  col += vec3(0.65, 0.78, 1.0) * 0.4 * exp(-r / 0.22) * arms * smoothstep(0.12, 0.25, r) * (0.4 + dust);
  col *= 1.0 - 0.35 * arms * smoothstep(0.08, 0.2, r) * smoothstep(0.55, 0.3, dust);
  // The four images on a cross, each flickering slowly as stars in the lens pass in front.
  for (int k = 0; k < 4; k++) {
    float fk = float(k);
    float ang = 0.45 + 1.5708 * fk;
    vec2 c = tE * (mod(fk, 2.0) < 0.5 ? 1.05 : 0.88) * vec2(cos(ang), sin(ang));
    // The images differ in light; a quasar burns blue-white.
    float b = (k == 0 ? 1.0 : k == 1 ? 0.55 : k == 2 ? 0.75 : 0.32) * (0.8 + 0.2 * sin(uTime * (0.05 + 0.02 * fk) + fk * 2.0));
    col += vec3(0.55, 0.72, 1.0) * pip(t - c, pw, 0.012 * D) * b * 0.9;
    col += vec3(0.45, 0.62, 1.0) * exp(-length(t - c) / (0.012 * D)) * b * b * 0.45;
  }
  return col;
}
// V838 Monocerotis's volumetric light echo, after Hubble (v838.webp, 2002 to 2006).
// 64-step front-to-back march through baked 192³ Worley dust billows with one-step self-shading
// and interleaved gradient noise; the 2002 flash sweeps through the swirling dust at tau = r - z.
vec3 v838Echo(vec2 pR) {
  vec2 q = pR / uBow.z;
  float pw = max(length(fwidth(q)), 1e-4);
  float d2 = dot(q, q);
  if (d2 > 1.96) return vec3(0.0);
  float vis = smoothstep(1.2, 6.0, uView.w / R);
  if (vis <= 0.0) return vec3(0.0);
  float cyc = fract(uTime / 150.0);
  float ct = 0.18 + 1.35 * cyc;
  float fade = smoothstep(0.0, 0.06, cyc) * smoothstep(1.0, 0.84, cyc);
  float zMax = sqrt(max(1.96 - d2, 0.0));
  vec3 acc = vec3(0.0);
  float T = 1.0;
  const int N = 64;
  float dt = 2.0 * zMax / float(N);
  // Interleaved gradient noise breaks step bands cleanly, as in 3C 273.
  float jq = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  for (int i = 0; i < N; i++) {
    // Front to back so dark foreground dust folds occlude the lit echo behind them.
    float z = zMax - (float(i) + 0.5 + jq) * dt;
    vec3 w = uCamM * vec3(q, z);
    if (any(greaterThan(abs(w), vec3(1.38)))) continue;
    vec4 nb = texture(uNeb, w / 2.8 + 0.5);
    float dens = nb.r;
    if (dens < 0.004) continue;
    float sh = nb.g, mot = nb.b, stk = nb.a;
    float r3 = max(length(w), 0.03);
    // Exact paraboloid light-travel delay facing the observer.
    float age = ct - (r3 - z);
    // Multi-peak 2002 light curve (two sharp outbursts then a warm copper-red tail).
    float pulse = smoothstep(-0.05, 0.06, age) * smoothstep(0.76, 0.16, age);
    float e = clamp(age / 0.72, 0.0, 1.0);
    float peaks = 0.65 + 0.55 * exp(-pow((e - 0.12) / 0.08, 2.0)) + 0.45 * exp(-pow((e - 0.36) / 0.1, 2.0));
    // The leading rim: the flash's front lights a thin bright shell, as in Hubble's ring.
    float rim = exp(-pow((age - 0.04) / 0.05, 2.0));
    // Hubble palette: silver-blue leading rim, warm ash-taupe folds, copper-rust interior.
    vec3 col = mix(vec3(0.76, 0.86, 0.98), vec3(0.92, 0.84, 0.74), smoothstep(0.0, 0.34, e));
    col = mix(col, vec3(0.94, 0.42, 0.18), smoothstep(0.3, 0.92, e));
    col = mix(col * 0.72, col * vec3(1.08, 0.98, 0.9), stk);
    // One-step directional self-shading per billow (QBAKE style) + forward-scattering phase.
    float billowLit = 0.07 + 1.5 * exp(-2.2 * sh);
    float phase = 0.55 + 0.95 * pow(0.5 + 0.5 * (z / r3), 2.0);
    // Warm copper glow from the central red supergiant + cool smoky outer scatter.
    vec3 starGlow = vec3(0.98, 0.44, 0.18) * (0.42 / (0.08 + r3 * r3 * 4.5));
    vec3 outerMist = mix(vec3(0.34, 0.38, 0.46), vec3(0.66, 0.56, 0.48), mot) * 0.095;
    // The echo dims gently outward, so the ring still reads as it grows.
    vec3 emit = ((col * pulse * peaks * 0.5 + vec3(0.8, 0.9, 1.0) * rim * 5.0) * fade * 1.45 / (0.3 + r3 * r3 * 0.7) + starGlow + outerMist) * billowLit * phase;
    acc += T * emit * dens * dt * 1.35;
    T *= exp(-dens * dt * 3.1);
    if (T < 0.015) break;
  }
  // Monoceros field stars shining through the dark dust cavities, feathered before the edge.
  vec2 sky = (uCamM * vec3(q, -1.0)).xy;
  acc += ophStars(sky * 1.25, pw * 1.25) * 0.52 * T * smoothstep(1.38, 0.85, sqrt(d2));
  return acc * vis;
}
// The Ring Nebula (M57), after JWST (ring.webp), S R out.
// 56-step front-to-back march over baked 192³ Worley globules with one-step self-shading and jq dithering.
// S is the shell's scale in R; vis its weight.
vec3 ringNeb(vec2 pR, float S, float vis) {
  vec2 q = pR / S;
  float pw = max(length(fwidth(q)), 1e-4);
  float d2 = dot(q, q);
  if (vis <= 0.0 || d2 > 2.4) return vec3(0.0);
  float zMax = sqrt(max(2.4 - d2, 0.0));
  vec3 acc = vec3(0.0);
  float T = 1.0;
  const int N = 56;
  float dt = 2.0 * zMax / float(N);
  float jq = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  for (int i = 0; i < N; i++) {
    // Front to back so cometary knots and ring walls occlude the cavity and far rim.
    float z = zMax - (float(i) + 0.5 + jq) * dt;
    vec3 w = uCamM * vec3(q, z);
    if (any(greaterThan(abs(w), vec3(1.48)))) continue;
    vec4 nb = texture(uNeb, w / 3.0 + 0.5);
    float dens = nb.r, sh = nb.g * 1.6, fill = nb.b * 0.32, shade = nb.a;
    if (dens < 0.004 && fill < 0.004) continue;
    // One-step directional self-shading: blazing inner faces, deeper coral-red outer knots.
    float selfSh = 0.14 + 1.35 * exp(-2.1 * shade);
    // JWST M57 palette: aqua-mint inner rim, creamy ivory-gold ring body, coral-red outer edge.
    vec3 c = mix(vec3(0.32, 0.88, 0.78), vec3(0.96, 0.92, 0.72), smoothstep(0.54, 0.72, sh));
    c = mix(c, vec3(0.96, 0.26, 0.24), smoothstep(0.7, 0.9, sh)) * (1.0 + 0.35 * smoothstep(0.7, 0.9, sh));
    // Deep turquoise-royal-blue ionized helium and oxygen interior fill.
    vec3 cavC = mix(vec3(0.12, 0.45, 0.82), vec3(0.24, 0.78, 0.76), smoothstep(0.2, 0.72, sh));
    acc += T * (c * dens * selfSh * 1.45 + cavC * fill * 1.15) * dt;
    T *= exp(-(dens * 2.2 + fill * 0.35) * dt);
    if (T < 0.015) break;
  }
  // Faint organic outer hydrogen halo wisps feathered smoothly into deep space.
  float d = sqrt(d2);
  vec3 w0 = uCamM * vec3(q, 0.0);
  float wisp = fbm(w0 * 3.6 + 2.4) * fbm(w0 * 7.2 + 5.1);
  float halo = smoothstep(0.82, 1.08, d) * smoothstep(1.5, 1.04, d) * 0.16 * smoothstep(0.12, 0.52, wisp);
  vec2 sky = (uCamM * vec3(q, -1.0)).xy;
  float sFade = smoothstep(1.48, 0.88, d);
  return (acc + vec3(0.88, 0.28, 0.3) * halo + ophStars(sky * 1.3, pw * 1.3) * 0.38 * T * sFade) * vis;
}
// The Crab Nebula (M1), uBow.z R along its long axis; it grows to its true size as the view pulls back.
// 64-step front-to-back march over baked 192³ Worley billows with one-step self-shading,
// interleaved gradient noise dithering, Doppler-beamed relativistic wisps and Chandra torus.
vec3 crabNeb(vec2 pR) {
  vec2 q = pR / uBow.z;
  float pw = max(length(fwidth(q)), 1e-4);
  float vis = smoothstep(2.0, 14.0, uView.w / R);
  float d2 = dot(q, q);
  if (vis <= 0.0 || d2 > 1.96) return vec3(0.0);
  float zMax = sqrt(max(1.96 - d2, 0.0));
  vec3 acc = vec3(0.0);
  float T = 1.0;
  const int N = 64;
  float dt = 2.0 * zMax / float(N);
  // Interleaved gradient noise breaks step bands cleanly with no white-noise grain.
  float jq = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  // Pulsar spin axis tilted northwest-southeast, matching Chandra and Hubble.
  vec3 jAx = normalize(vec3(-0.62, 0.64, 0.45));
  vec3 beamDir = normalize(vec3(-0.4, 0.55, 0.73));
  // Slow outward breathing echoes the remnant's 1,500 km/s expansion.
  float expScale = 1.0 - 0.012 * sin(uTime * 0.08);
  for (int i = 0; i < N; i++) {
    // Front to back so near shadowed filaments carve depth over the synchrotron core.
    float z = zMax - (float(i) + 0.5 + jq) * dt;
    vec3 w = uCamM * vec3(q, z);
    vec3 ws = w * expScale;
    if (any(greaterThan(abs(ws), vec3(1.38)))) continue;
    vec4 nb = texture(uNeb, ws / 2.8 + 0.5);
    float fil = nb.r, syn = nb.g, sh = nb.a;
    // Inner 3D pulsar wind nebula: termination ring, torus, half-c wisps, inner knot and jet.
    float r3 = length(w);
    vec3 pwn = vec3(0.0);
    if (r3 < 0.38) {
      float h = dot(w, jAx);
      vec3 pl = w - h * jAx;
      float rho = length(pl);
      float beam = 0.55 + 0.75 * clamp(dot(pl / max(rho, 1e-3), beamDir), -0.6, 1.0);
      float innerRing = exp(-pow((rho - 0.055) / 0.014, 2.0)) * exp(-pow(h / 0.014, 2.0)) * beam;
      float tor = exp(-pow((rho - 0.125) / 0.04, 2.0)) * exp(-pow(h / 0.022, 2.0)) * beam;
      float ph = rho * 62.0 - uTime * 2.5;
      float wisp = pow(0.5 + 0.5 * sin(ph), 3.0) * exp(-pow((rho - 0.14) / 0.11, 2.0)) * exp(-pow(h / 0.028, 2.0)) * beam;
      float knot = exp(-dot(w - jAx * 0.028, w - jAx * 0.028) / 0.0007) * (0.72 + 0.28 * sin(uTime * 1.9));
      vec3 jw = w - vec3(0.05 * h * h, 0.0, 0.0);
      float jRho = length(jw - dot(jw, jAx) * jAx);
      float jet = exp(-pow(jRho / (0.011 + 0.032 * abs(h)), 2.0)) * smoothstep(0.025, 0.075, abs(h)) * exp(-abs(h) / 0.22);
      pwn = vec3(0.7, 0.86, 1.0) * (innerRing * 2.2 + tor * 1.8 + wisp * 1.45 + jet * 1.1) + vec3(0.94, 0.97, 1.0) * knot * 1.5;
    }
    if (fil < 0.004 && syn < 0.004 && pwn.b < 0.004) continue;
    // The filaments glow by themselves; the pulsar's side burns a little brighter.
    float rimLit = 0.55 + 0.9 * exp(-2.4 * sh) / (0.35 + r3 * r3 * 1.1);
    // Hubble M1: gold sulphur inside, orange-red hydrogen alpha outside.
    vec3 filC = mix(vec3(1.0, 0.78, 0.42), vec3(1.0, 0.42, 0.2), smoothstep(0.3, 0.8, nb.b));
    // Lit inner faces burn warm white; the backsides stay warm, never grey.
    filC = mix(filC * 0.75, mix(filC, vec3(1.0, 0.9, 0.78), 0.3), clamp(rimLit * 0.55, 0.0, 1.0));
    // The synchrotron glow: a soft blue haze in the cells, under the filaments.
    vec3 synC = mix(vec3(0.3, 0.48, 1.0), vec3(0.62, 0.76, 1.0), smoothstep(0.2, 0.92, syn));
    acc += T * (filC * fil * rimLit * 2.2 + synC * syn * 0.55 + pwn) * dt * 1.05;
    T *= exp(-(fil * 1.4 + syn * 0.2) * dt);
    if (T < 0.015) break;
  }
  // Faint Taurus field stars seen through the dark gaps, feathered before the edge.
  vec2 sky = (uCamM * vec3(q, -1.0)).xy;
  acc += ophStars(sky * 1.35, pw * 1.35) * 0.42 * T * smoothstep(1.38, 0.85, sqrt(d2));
  return acc * vis;
}
// Mira's bow shock and tail, in R along its heading; s is the bow's stand-off.
// The tail runs about 66 stand-offs back.
vec3 miraTail(vec2 q, float s) {
  float d = length(q);
  // The bow: Wilkin's shape again, its apex s ahead of the star.
  float t = max(acos(clamp(q.x / max(d, 1e-4), -1.0, 1.0)), 0.02);
  float rb = s * sqrt(max(3.0 * (1.0 - t / tan(t)), 0.0)) / sin(t);
  float bw = s * (0.05 + 0.08 * t);
  float fil = 0.4 + 1.2 * fbm(vec3(q * 5.0 / s, 2.0));
  float bow = exp(-pow((d - rb) / bw, 2.0)) * exp(-t * 0.9) * fil * smoothstep(2.0, 1.2, t);
  // The tail: gas the bow sweeps back, a stream that widens and breaks into eddies.
  float back = -q.x;
  float bk = max(back, 0.0) / s;
  // The stream sways slowly as its eddies shed.
  float yc = q.y - 0.18 * s * sqrt(bk) * sin(bk * 0.5 - uTime * 0.03);
  float w = s * (0.45 + 0.05 * bk);
  float core = exp(-pow(yc / w, 2.0)) * smoothstep(-0.3, 1.2, bk) * exp(-bk / 22.0);
  // Knots drift back with the gas, very slowly; they grow as the stream ages.
  float kn = fbm(vec3(bk * 0.9 / (1.0 + 0.04 * bk) + uTime * 0.02, yc * 2.0 / s, 7.0));
  kn = 0.25 + 2.2 * kn * kn * (0.6 + 0.8 * fbm(vec3(bk * 2.5, yc * 4.0 / s, 3.0)));
  return uBowC * (bow * 1.8 + core * kn * 0.9);
}
// A runaway star's bow shock or wake, not to scale: the true arc stands millions of radii out.
// The bow shock takes Wilkin's shape: r(t) = R0 sqrt(3 (1 - t cot t)) / sin t, t from the apex.
vec3 runaway(vec2 P) {
#if BOW_KIND == 0
  vec2 ax = vec2(cos(uBow.y), sin(uBow.y));
  vec2 q = vec2(dot(P, ax), ax.x * P.y - ax.y * P.x) / R;
  float d = length(q);
  float t = acos(clamp(q.x / max(d, 1e-4), -1.0, 1.0));
  float t2 = max(t, 0.02);
  // One arc across the whole zoom; uBow.z grows to its true apex, 850,000 radii, 0.16 pc (Tom, 2026-12-06).
  float S = uBow.z;
  float rt = S * sqrt(max(3.0 * (1.0 - t2 / tan(t2)), 0.0)) / sin(t2);
  float wt = S * (0.06 + 0.1 * t);
  float shT = exp(-pow((d - rt) / wt, 2.0));
  // Filaments ripple along it, and a faint glow fills the space inside the arc.
  float filT = 0.35 + 1.3 * fbm(vec3(q * 5.0 / S, 4.0)) * (0.6 + 0.6 * fbm(vec3(q * 17.0 / S, 9.0)));
  float fillT = 0.12 * smoothstep(rt, rt * 0.6, d) * smoothstep(0.0, rt * 0.5, d);
  return uBowC * (shT * filT + fillT) * exp(-t * 0.6) * smoothstep(2.6, 1.4, t);
#elif BOW_KIND == 1
  vec2 ax = vec2(cos(uBow.y), sin(uBow.y));
  vec2 q = vec2(dot(P, ax), ax.x * P.y - ax.y * P.x) / R;
  float back = -q.x;
  float w = 0.35 + 0.035 * back;
  float tail = exp(-pow(q.y / w, 2.0)) * smoothstep(0.8, 2.5, back) * exp(-back / uBow.z);
  float kn = 0.5 + 0.9 * fbm(vec3(back * 0.15 - uTime * 0.5, q.y * 0.5, 4.0));
  return uBowC * tail * kn;
#elif BOW_KIND == 2
  vec2 ax = vec2(cos(uBow.y), sin(uBow.y));
  vec2 q = vec2(dot(P, ax), ax.x * P.y - ax.y * P.x) / R;
  return uBow.x > 4.5 ? einCross(P / R) : lensScene(q, P / R);
#elif BOW_KIND == 3
  vec2 ax = vec2(cos(uBow.y), sin(uBow.y));
  vec2 q = vec2(dot(P, ax), ax.x * P.y - ax.y * P.x) / R;
  // One tail across the whole zoom; uBow.z grows to 8,100 radii, 13 light years of tail (Tom, 2026-12-06).
  return miraTail(q, uBow.z);
#elif BOW_KIND == 4
  // uBow.z grows to the true remnant, 5.2 trillion radii, as the view pulls back (Tom, 2026-12-06).
  return crabNeb(P / R);
#elif BOW_KIND == 5
  // uBow.z grows to the true shell, 420 million radii, as the view pulls back (Tom, 2026-12-06).
  return ringNeb(P / R, uBow.z, smoothstep(1.2, 6.0, uView.w / R));
#elif BOW_KIND == 6
  return etaNeb(P / R);
#elif BOW_KIND == 7
  return v838Echo(P / R);
#elif BOW_KIND == 8
  return dormantHole(P);
#else
  return vec3(0.0);
#endif
}
// A magnetar's giant flare (SGR 1806-20, 2004): a hard flash, a fireball shell
// thrown out through the field, and a tail that pulses with the spin.
vec3 quake(vec2 P, float r) {
  vec3 hot = vec3(0.78, 0.82, 1.0);
  float flash = uQuake.x * (0.25 + 1.6 * exp(-r / (8.0 * R)));
  float rs = uQuake.y * R, w = 0.05 * rs + 0.08 * R;
  float a = atan(P.y, P.x);
  // The fireball tears as it goes: knots and gaps, brighter on one side.
  float n = fbm(vec3(cos(a) * 4.0, sin(a) * 4.0, uQuake.y * 0.6));
  float clump = 2.2 * n * n * (0.55 + 0.45 * cos(a - 2.6));
  // A thin shell seen in projection: a bright rim and a faint fill inside.
  float fill = r < rs ? 0.12 * rs / sqrt(max(rs * rs - r * r, 0.0) + w * rs) : 0.0;
  float shell = (exp(-pow((r - rs) / w, 2.0)) + fill) * uQuake.z * clump;
  float tail = uQuake.w * exp(-max(r - R, 0.0) / (3.0 * R));
  return hot * (flash + shell * 0.8) + vec3(0.7, 0.62, 1.0) * tail;
}
// 2D value noise that wraps every w along x: four hashes, no seam round a circle.
float vnw(vec2 p, float w) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float x0 = mod(i.x, w), x1 = mod(i.x + 1.0, w);
  return mix(mix(hash(vec2(x0, i.y)), hash(vec2(x1, i.y)), f.x), mix(hash(vec2(x0, i.y + 1.0)), hash(vec2(x1, i.y + 1.0)), f.x), f.y);
}
// A coronal mass ejection, after the ice-cream cone model.
// A shell on a cone from the star's centre, 0.5 rad half angle, a wide fast CME.
// It shows the three parts of a white-light CME: a bright front, a dark cavity, a bright core.
vec3 cme(vec2 P, float r) {
  vec3 acc = vec3(0.0);
  // The cloud takes the star's own hue, kept clear of the exposure's white burn.
  vec3 g = grade(vec2(0.9, 0.15));
  vec3 tint = g / max(max(g.r, g.g), max(g.b, 1e-3));
  for (int k = 0; k < ${MAX_CME}; k++) {
    float L = uCme2[k].y;
    if (L <= 0.0) continue;
    vec3 n = uCme[k].xyz;
    float F = uCme[k].w;
    // The sine of the half angle: the shell's radius over its centre's distance.
    float SW = sin(uCmeW[k]);
    float d = F / (1.0 + SW), rs = d * SW;
    vec3 C = n * d;
    vec2 q = P - C.xy;
    float p = length(q);
    if (p > rs * 1.35) continue;
    // The star hides the far side; over the disk only the near side shows.
    float vis = r < R ? smoothstep(-0.3 * rs, 0.3 * rs, C.z) : 1.0;
    if (vis <= 0.0) continue;
    float seed = uCme2[k].z, age = uCme2[k].x;
    // The column through a shell from 0.8 to 1.0 of rs, over rs: a bright rim, a dark cavity.
    float shell = (sqrt(max(rs * rs - p * p, 0.0)) - sqrt(max(0.64 * rs * rs - p * p, 0.0))) * 2.0 / rs;
    // The front frays into loops and fine streaks.
    // Cheap wrapped 2D noise keeps a sky-wide bubble light on the GPU.
    float u = atan(q.y, q.x) / 6.2831853 + 0.5;
    float fil = 0.65 * vnw(vec2(u * 6.0, p / rs * 2.5 + age * 0.08 + seed), 6.0) + 0.35 * vnw(vec2(u * 12.0, p / rs * 5.0 + seed), 12.0);
    float str = vnw(vec2(u * 24.0, p / rs * 7.0 - seed), 24.0);
    shell *= (0.25 + 1.6 * fil * fil) * (0.5 + str);
    // Seen side-on the bubble is open below: its rim fades toward the star.
    float side = length(n.xy);
    float front = side > 1e-3 ? dot(q / max(p, 1e-3), n.xy / side) : 1.0;
    shell *= mix(1.0, smoothstep(-0.75, 0.35, front), smoothstep(0.2, 0.7, side));
    // The shock runs just ahead of the front: a faint, smooth sheath.
    float shock = 0.18 * exp(-pow((p - rs * 1.12) / (0.07 * rs), 2.0)) * smoothstep(-0.5, 0.5, front);
    // The core is the lifted prominence: a knotted twist low in the cavity.
    vec2 cc = P - n.xy * (d - 0.25 * rs);
    float cr = 0.28 * rs;
    // Only pixels near the core pay for its knots.
    float cd = dot(cc, cc) / (cr * cr), core = 0.0;
    if (cd < 6.0) {
      vec2 kq = cc / cr * 1.8 + seed + age * 0.12;
      float knot = 0.65 * vnw(kq, 1e4) + 0.35 * vnw(kq * 2.03 + 7.1, 1e4);
      core = exp(-cd) * (0.4 + 1.8 * knot * knot);
    }
    // The light thins as the cloud spreads.
    float fade = L * pow(R / F, 1.1) * vis;
    // A prominence's CME carries the prominence as its core: brighter, and warm.
    float pc = uCme2[k].w;
    vec3 coreC = mix(vec3(1.0, 0.92, 0.9), vec3(1.0, 0.6, 0.48), 0.35 * min(pc, 1.0));
    acc += (tint * (shell * 0.55 + shock) + coreC * core * 0.9 * (1.0 + pc)) * fade;
  }
  return acc;
}
// A superflare's white-light flash, about 9,000 K, so blue-white on a red star.
// It floods the disk round the site, lights the whole face, and glows past the limb.
vec3 superflare(vec2 P, float r) {
  float L = uSuper.w;
  // Angular distance on the surface from the site, in radians.
  vec3 np = vec3(P, sqrt(max(R * R - r * r, 0.0))) / R;
  float ang = acos(clamp(dot(np, uSuper.xyz), -1.0, 1.0));
  float disk = (0.25 + 1.3 * exp(-ang * ang / 0.2)) * step(r, R);
  // Past the limb the glow shows only while the site faces the eye.
  float glow = 0.55 * exp(-max(r - R, 0.0) / (0.3 * R)) * smoothstep(-0.3, 0.3, uSuper.z) * step(R, r);
  return vec3(0.82, 0.9, 1.0) * (disk + glow) * L;
}
// A red supergiant's dust puff, after Betelgeuse's 2019 surface mass ejection.
// A hot plume lifts, then cools into dust that dims the disk and drifts out past the limb.
vec3 dustPuff(vec3 c, vec2 P, float r) {
  float t = uPuff.w, W = uPuffW;
  vec3 s = uPuff.xyz;
  vec3 np = vec3(P, sqrt(max(R * R - r * r, 0.0))) / R;
  float ang = acos(clamp(dot(np, s), -1.0, 1.0));
  // The patch grows over about 6 s, to 0.5 rad round the site.
  float rad = 0.12 + 0.38 * (1.0 - exp(-t / 6.0));
  vec2 tq = vec2(atan(np.y - s.y, np.x - s.x) / 6.2831853 + 0.5, ang / rad);
  float mot = 0.55 * vnw(vec2(tq.x * 7.0, tq.y * 2.5 + t * 0.05), 7.0) + 0.45 * vnw(vec2(tq.x * 15.0, tq.y * 5.0), 15.0);
  // The plume glows hot first, then the dust condenses and darkens it.
  float hot = exp(-t / 1.2) * smoothstep(0.0, 0.3, t);
  float dust = smoothstep(0.8, 4.0, t) * (1.0 - smoothstep(18.0, 32.0, t));
  // A ragged edge, set by the same mottling.
  float on = step(r, R) * smoothstep(rad, rad * 0.45, ang + (mot - 0.5) * 0.6 * rad) * (0.35 + 1.0 * mot * mot);
  c += vec3(1.0, 0.72, 0.45) * hot * on * 0.9 * W;
  // Dust takes more blue than red, so the patch reddens as it darkens.
  c *= 1.0 - min(0.75 * dust * on * W, 0.85) * vec3(0.8, 0.9, 1.0);
  // Past the limb the dust cloud rises and spreads; it shows by the starlight it scatters.
  float h = R * (1.0 + 0.6 * (1.0 - exp(-t / 8.0)));
  vec2 q = P - s.xy * h;
  float w = R * (0.25 + 0.3 * (1.0 - exp(-t / 8.0)));
  float cloud = exp(-dot(q, q) / (w * w)) * (0.4 + 0.9 * mot) * step(R, r) * smoothstep(-0.4, 0.2, s.z);
  c = mix(c, c * 0.45 + vec3(0.32, 0.16, 0.08), min(cloud * dust * 0.8 * W, 0.8));
  return c;
}
// A hot star's wind is clumpy: a tap throws a burst of dense knots out along the wind.
// Each knot speeds up on the beta law, v = v_inf (1 - R/r), and fades as it spreads.
vec3 clumps(vec2 P, float r) {
  vec3 acc = vec3(0.0);
  vec3 tint = mix(vec3(0.85, 0.92, 1.0), grade(vec2(1.2, 0.15)), 0.4);
  for (int b = 0; b < 2; b++) {
    float W = uClump2[b].x;
    if (W <= 0.0) continue;
    vec3 s = uClump[b].xyz;
    float t = uClump[b].w, seed = uClump2[b].y;
    // A frame round the site: two axes square to it.
    vec3 e1 = normalize(cross(s, abs(s.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
    vec3 e2 = cross(s, e1);
    for (int i = 0; i < 24; i++) {
      float fi = float(i);
      float h1 = hash(vec2(fi, seed)), h2 = hash(vec2(seed, fi + 3.1)), h3 = hash(vec2(fi + 7.7, seed + 1.3));
      // Knots leave over the first 1.5 s, inside a 0.55 rad cone round the site.
      float tt = t - 1.5 * h3;
      if (tt <= 0.0) continue;
      float a = 6.2831853 * h1, c = 0.55 * sqrt(h2);
      vec3 d = normalize(s + tan(c) * (cos(a) * e1 + sin(a) * e2));
      // Distance from the centre, in R: a fast start that settles to v_inf.
      float x = 1.0 + 0.9 * (tt - 0.8 * (1.0 - exp(-tt / 0.8)));
      vec3 p3 = d * x * R;
      // The star hides knots behind it.
      if (p3.z < 0.0 && length(p3.xy) < R) continue;
      vec2 q = P - p3.xy;
      vec2 rd = length(d.xy) > 1e-3 ? normalize(d.xy) : vec2(1.0, 0.0);
      float along = dot(q, rd), across = dot(q, vec2(-rd.y, rd.x));
      // A knot streaks along its path and grows as it spreads.
      float w = R * (0.025 + 0.02 * x);
      float k = exp(-(across * across) / (w * w) - (along * along) / (w * w * 6.0));
      // A knot swells out of the surface over its first second, never pops.
      float rise = smoothstep(0.0, 1.1, tt);
      acc += tint * k * (0.5 + 0.8 * h2) * W / (x * x) * rise * (1.0 - smoothstep(6.0, 9.0, tt));
    }
  }
  return acc;
}
// Magnetospheric accretion: gas leaves the disk's inner rim along dipole field lines,
// r = L sin^2(theta), and strikes the star in hot spots at mid latitudes.
vec3 accretion(vec2 P, float r) {
  // Nothing reaches past 1.6 R.
  if (r > 1.6 * R) return vec3(0.0);
  float t = uAcc.w, W = uAcc2.w;
  vec3 ax = uAcc.xyz, e1 = uAcc2.xyz, e2 = cross(ax, e1);
  // L: the field line's reach, at the disk's inner rim, in R.
  const float L = 1.35;
  float th0 = asin(sqrt(1.0 / L));
  vec3 hot = vec3(0.8, 0.88, 1.0), gas = vec3(1.0, 0.78, 0.55);
  vec3 acc = vec3(0.0);
  vec3 np = vec3(P, sqrt(max(R * R - r * r, 0.0))) / R;
  // Two funnels a side, at uneven azimuths round the tapped side, in both hemispheres.
  const vec4 PHI = vec4(-0.45, 0.3, -0.2, 0.55), GAIN = vec4(0.65, 1.0, 1.0, 0.55);
  for (int k = 0; k < 4; k++) {
    float hemi = k < 2 ? 1.0 : -1.0;
    float phi = PHI[k];
    vec3 u = cos(phi) * e1 + sin(phi) * e2;
    vec3 a3 = R * (sin(th0) * u + hemi * cos(th0) * ax);
    for (int i = 1; i <= 12; i++) {
      float th = mix(th0, 1.5708, float(i) / 12.0);
      float rr = L * sin(th) * sin(th);
      vec3 b3 = R * rr * (sin(th) * u + hemi * cos(th) * ax);
      // The star hides a piece behind it.
      vec3 m3 = 0.5 * (a3 + b3);
      if (!(m3.z < 0.0 && length(m3.xy) < R)) {
        vec2 ab = b3.xy - a3.xy;
        float h = clamp(dot(P - a3.xy, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
        vec2 dv = P - a3.xy - ab * h;
        // Knots of gas run down the funnel, from the rim to the star.
        float s = (float(i) - 1.0 + h) / 12.0;
        float flow = 0.45 + 0.55 * pow(0.5 + 0.5 * sin(6.2831853 * (s * 2.5 + t * 0.9 + float(k) * 0.37)), 3.0);
        // The stream is broad at the disk and narrows as it falls; a soft sheath blurs its edge.
        float w = R * mix(0.075, 0.03, s);
        float e = dot(dv, dv) / (w * w);
        acc += gas * (exp(-e) * flow * 0.45 + exp(-e * 0.2) * 0.08) * GAIN[k];
      }
      a3 = b3;
    }
    // The hot spot where the funnel meets the star.
    vec3 f = sin(th0) * u + hemi * cos(th0) * ax;
    float ang = acos(clamp(dot(np, f), -1.0, 1.0));
    acc += hot * exp(-ang * ang / 0.012) * 1.3 * GAIN[k] * step(r, R);
  }
  // The burst lights the whole face a little.
  acc += hot * 0.12 * step(r, R);
  return acc * W;
}
// A CME's shock runs across the disk as a wave, after EIT and Moreton waves.
// A bright, patchy front spreads from the site; the corona dims a little behind it.
vec3 ripple(vec3 c, vec2 P, float r) {
  vec3 np = vec3(P, sqrt(max(R * R - r * r, 0.0))) / R;
  vec3 tint = mix(vec3(1.0), grade(vec2(0.9, 0.15)), 0.35);
  for (int k = 0; k < ${MAX_CME}; k++) {
    float L = uCme2[k].y, t = uCme2[k].x;
    if (L <= 0.0 || t > 10.0) continue;
    vec3 n = normalize(uCme[k].xyz);
    float ang = acos(clamp(dot(np, n), -1.0, 1.0));
    // The front's angle from the site: fast at first, then it slows and fades.
    float a = 1.7 * (1.0 - exp(-t / 3.0));
    float w = 0.05 + 0.05 * a;
    float d = (ang - a) / w;
    if (d > 3.0) continue;
    // Azimuth round the site, for a patchy front.
    vec3 e1 = normalize(cross(n, abs(n.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
    vec3 tq = np - n * dot(np, n);
    float u = atan(dot(tq, cross(n, e1)), dot(tq, e1)) / 6.2831853 + 0.5;
    float pch = 0.3 + 0.9 * vnw(vec2(u * 8.0 + uCme2[k].z, ang * 4.0), 8.0);
    float fade = L * smoothstep(0.0, 0.4, t) * (1.0 - smoothstep(4.0, 10.0, t));
    c += tint * exp(-d * d) * pch * 0.6 * fade;
    c *= 1.0 - 0.12 * fade * smoothstep(0.5, -2.0, d) * smoothstep(-12.0, -4.0, d);
  }
  return c;
}
// The star's own light at a point: full on the disk, falling off above it.
float starLight(vec2 P) {
  // A black hole's shadow gives no light; its disc, round the shadow, lights the glass.
  if (uHoleF.x > 0.0) return 0.6 * exp(-max(length(P) - R, 0.0) / (3.0 * R));
  float h = length(P) - R;
  return h < 0.0 ? 1.0 : exp(-h / 240.0) * 0.8 + 0.05;
}
// One scale body: b is x, y, radius in pixels, and weight.
// Kind 0: bare rock, the only kind left.
vec3 body(vec3 c, vec2 fc, vec4 b, float kind) {
  if (b.w <= 0.0) return c;
  vec2 e = fc - b.xy;
  float r = max(b.z, 0.7);
  float d = length(e) / r;
  float disc = smoothstep(1.0, 1.0 - 1.5 / r, d);
  // The star stands behind the body: a crescent of light on its near side.
  vec2 to = normalize(uC * uRes - b.xy + 1e-4);
  vec3 L = normalize(vec3(to * 0.95, -0.28));
  vec3 n = vec3(e / r, sqrt(max(1.0 - d * d, 0.0)));
  float lam = max(dot(n, L), 0.0);
  vec3 q = vec3(e / r * 3.0, 0.0);
  // Mercury: grey rock, pitted.
  vec3 alb = vec3(0.17) * (0.75 + 0.5 * fbm(q * 3.0));
  vec3 light = grade(vec2(2.5, 0.0)) * 1.3;
  vec3 lit = alb * light * lam;
  // Bare rock has only its sunlit edge.
  float rim = exp(-pow((d - 0.98) / 0.025, 2.0)) * pow(0.5 + 0.5 * dot(normalize(e + 1e-4), to), 3.0);
  vec3 rimC = light * 0.6;
  return c * (1.0 - disc * b.w) + (lit * disc + rimC * rim * 0.8) * b.w;
}
float sdBox(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
float sdSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
// A ship in transit, black on the disk: a slanted sunshield, a spine, modules and a payload block.
// The shield's rim catches the light round its edge; a glint flashes as it turns.
vec3 ship(vec3 c, vec2 fc) {
  if (uShip.w <= 0.0) return c;
  float s = uShip.z;
  vec2 e = (fc - uShip.xy) / s;
  float ca = cos(uShip2.x), sa = sin(uShip2.x);
  vec2 p = vec2(ca * e.x + sa * e.y, -sa * e.x + ca * e.y);
  // The shield is a disc seen at a slant: an ellipse, its long axis across the heading.
  float tl = uShip2.y;
  float dS = (length(p / vec2(tl, 1.0)) - 1.0) * tl;
  // The spine trails behind the shield; two modules ride it; the payload is the block at its end.
  float dP = sdSeg(p, vec2(0.0), vec2(3.4, 0.0)) - 0.045;
  dP = min(dP, sdBox(p - vec2(1.1, 0.0), vec2(0.12, 0.18)));
  dP = min(dP, sdBox(p - vec2(1.8, 0.0), vec2(0.08, 0.3)));
  dP = min(dP, sdBox(p - vec2(3.05, 0.0), vec2(0.42, 0.34)) - 0.03);
  float d = min(dS, dP);
  float aa = 1.0 / s;
  float cov = smoothstep(aa, -aa, d);
  vec3 gold = grade(vec2(2.5, 0.0)) * vec3(1.25, 1.0, 0.6);
  float rim = exp(-pow(dS / (1.6 / s + 0.015), 2.0)) * (0.35 + 6.0 * uShip2.z);
  // The glint throws a short cross of light off the rim.
  float star4 = uShip2.z * (exp(-abs(e.y) * 40.0) * exp(-abs(e.x) * 1.5) + exp(-abs(e.x) * 40.0) * exp(-abs(e.y) * 1.5));
  return c * (1.0 - cov * uShip.w) + gold * (rim * 0.5 + star4 * 1.5) * uShip.w;
}
// The nuclear star cluster's stars per square parsec, 1 at the centre.
// A shallow core to 0.3 pc, then a fall past 5 pc (Schödel et al. 2014).
float crowdSigma(vec2 pc) {
  // The cluster flattens along the galactic plane, axis ratio 0.71, at PA 31 degrees.
  vec2 a = vec2(-0.52, 0.85);
  vec2 e = vec2(dot(pc, a), dot(pc, vec2(a.y, -a.x)) / 0.71);
  float r2 = dot(e, e);
  return pow(1.0 + r2 / 0.09, -0.4) / (1.0 + r2 / 25.0);
}
// One star at most in a cell sized to the pixels: its light and two colour draws.
// pos and pp share one unit; dens is stars per unit squared.
// k 0 is the finer cell size, k 1 the coarser; the two cross-fade through the zoom.
vec4 cellStar(vec2 pos, float pp, float dens, int k) {
  float lv = log2(5.0 * max(uDpr, 1.0) * pp), l = floor(lv) + float(k);
  float cs = exp2(l), w = k == 0 ? 1.0 - fract(lv) : fract(lv);
  vec2 q = pos / cs, id = floor(q) + vec2(l) * 31.7, f = fract(q) - 0.5;
  if (hash(id) > min(1.0, dens * cs * cs)) return vec4(0.0);
  vec2 at = (vec2(hash(id + 3.7), hash(id + 9.1)) - 0.5) * 0.8;
  float dd = length((f - at) * cs) / pp / max(uDpr, 1.0);
  float m = 5.0 * pow(hash(id + 21.3), 0.35);
  float b = 0.3 + 4.0 * pow(10.0, -0.4 * m);
  return vec4(w * b * exp(-dd * dd / 1.1), hash(id + 5.5), hash(id + 7.7), 0.0);
}
// The cluster's stars as points, in parsec cells sized to the pixels.
vec3 crowd(vec2 P, vec2 fc) {
  vec2 pc = P / uCrowd.y;
  float pp = 2.0 * uView.w / uRes.y / uCrowd.y;
  float sig = crowdSigma(pc);
  vec3 acc = vec3(0.0);
  for (int k = 0; k < 2; k++) {
    // About 400 bright giants a square parsec at the centre.
    vec4 st = cellStar(pc, pp, 400.0 * sig, k);
    if (st.x <= 0.0) continue;
    // Most are old red giants; young blue stars gather inside half a parsec.
    float blue = step(st.y, length(pc) < 0.5 ? 0.3 : 0.04);
    vec3 col = blue > 0.0 ? vec3(0.72, 0.84, 1.0) : mix(vec3(1.0, 0.66, 0.42), vec3(1.0, 0.84, 0.66), st.z);
    acc += col * st.x;
  }
  // The unresolved light of the faint majority: a warm haze that follows the crowd.
  return acc + vec3(1.0, 0.62, 0.38) * 0.12 * sig * smoothstep(0.004, 0.02, pp);
}
// M87, Pōwehi's galaxy, at true scale: a giant elliptical, its jet, its clusters.
vec3 m87(vec2 P) {
  vec2 kp = P / uGal.y;
  float pp = 2.0 * uView.w / uRes.y / uGal.y;
  // The galaxy shows whole only far out; up close its even light would wash the frame.
  float far = smoothstep(1e-4, 4e-3, pp);
  if (far <= 0.0) return vec3(0.0);
  vec2 ja = uGal.zw;
  // The major axis stands 45 degrees from the jet; the axis ratio is 0.9.
  vec2 mj = vec2(ja.x - ja.y, ja.x + ja.y) * 0.70711;
  vec2 e = vec2(dot(kp, mj), dot(kp, vec2(-mj.y, mj.x)) / 0.9);
  // A Sersic n = 4 profile, half-light radius 8 kpc, with a flat core to 0.6 kpc.
  float I = exp(-7.67 * (pow(sqrt(dot(e, e) + 0.36) / 8.0, 0.25) - 1.0));
  vec3 c = vec3(1.0, 0.86, 0.68) * 0.09 * log(1.0 + 2.0 * I);
  // The jet runs 1.6 kpc on the near side, with the knots HST-1, D, A, B and C.
  float s = dot(kp, ja), t = dot(kp, vec2(-ja.y, ja.x));
  float w = max(0.8 * pp, 0.02 + 0.03 * max(s, 0.0)), kw = max(0.05, pp);
  float kn = 0.25 + 1.2 * exp(-pow((s - 0.07) / kw, 2.0)) + 0.5 * exp(-pow((s - 0.25) / kw, 2.0))
           + 0.5 * exp(-pow((s - 0.85) / kw, 2.0)) + 1.0 * exp(-pow((s - 1.0) / kw, 2.0))
           + 0.8 * exp(-pow((s - 1.15) / kw, 2.0)) + 0.5 * exp(-pow((s - 1.45) / kw, 2.0));
  c += vec3(0.7, 0.82, 1.0) * 0.6 * kn * smoothstep(0.0, 0.05, s) * smoothstep(1.7, 1.5, s) * exp(-t * t / (w * w));
  // About 12,000 globular clusters, spread wider than the light.
  float gs = 40.0 / (1.0 + dot(kp, kp) / 9.0);
  for (int k = 0; k < 2; k++) {
    vec4 g = cellStar(kp, pp, gs, k);
    c += mix(vec3(1.0, 0.85, 0.65), vec3(0.85, 0.9, 1.0), g.y) * g.x * 0.35;
  }
  return c * far;
}
// A far companion star: a hard point with a small glow, as a telescope sees it (Tom, 2026-12-06).
// rad: its disc's radius in pixels; a near giant shows as a lit disc.
vec3 compStar(vec3 c, vec2 fc, vec4 s, float rad) {
  if (s.z <= 0.0) return c;
  if (rad > 1.5) {
    // A blue supergiant: a white-hot face, dark to the limb, in a soft glow.
    float d = length(fc - s.xy) / rad;
    float disc = smoothstep(1.0, 1.0 - 1.5 / rad, d);
    float limb = pow(max(1.0 - d * d, 0.0), 0.25);
    vec3 bc = vec3(0.74, 0.85, 1.0);
    float glow = exp(-max(d - 1.0, 0.0) * 5.0) * (1.0 - disc) * 0.35;
    // Its wind falls on the hole in a focused stream (Gies and Bolton 1986).
    // The stream trails the orbit, narrows as it falls, and heats near the hole.
    vec2 hb = uC * uRes, ab = hb - s.xy;
    float L = length(ab);
    vec2 ax = ab / max(L, 1e-3), nx = vec2(-ax.y, ax.x);
    vec2 e = fc - s.xy;
    float t = dot(e, ax) / max(L, 1e-3);
    float pe = dot(e, nx) - 0.22 * L * sin(3.14159 * clamp(t, 0.0, 1.0));
    float w = mix(rad * 0.55, max(2.0 * uDpr, L * 0.012), smoothstep(0.0, 1.0, t));
    float clump = 0.55 + 0.9 * vn(vec3(t * 14.0 - uTime * 0.4, pe / w * 1.5, 2.0));
    float flow = exp(-pe * pe / (w * w)) * smoothstep(0.0, 0.25, t) * smoothstep(1.02, 0.94, t) * clump;
    vec3 sc = mix(bc * 0.8, vec3(0.92, 0.95, 1.0), smoothstep(0.5, 1.0, t)) * (0.18 + 0.5 * t * t);
    // Zoomed in on the hole, the stream's end outgrows the frame: it fades out.
    float near = smoothstep(3.0 * uRes.y, 1.2 * uRes.y, L);
    c += sc * flow * near * s.z * max(1.0 - c, 0.0);
    return mix(c, bc * (0.6 + 0.6 * limb), disc * s.z) + bc * glow * s.z * max(1.0 - c, 0.0);
  }
  vec2 q = (fc - s.xy) / max(1.0, uDpr);
  float d2 = dot(q, q);
  vec3 col = grade(vec2(s.w, 0.1));
  return c + col * (exp(-d2 / 1.2) * 1.4 + exp(-d2 / 30.0) * 0.18) * s.z * max(1.0 - c, 0.0);
}
// The pale blue dot: a long, soft band of scattered light at a slant, and one pale blue pixel in it.
vec3 blueDot(vec3 c, vec2 fc) {
  if (uDot.z <= 0.0) return c;
  const float A = -0.36;
  vec2 d = vec2(cos(A), sin(A)), n = vec2(-d.y, d.x);
  vec2 e = (fc - uDot.xy) / uRes.y;
  float across = dot(e, n), along = dot(e, d);
  // Wide and soft across, faintly banded along its length, fading toward the frame's ends.
  float band = exp(-pow(across / 0.045, 2.0)) * (0.75 + 0.25 * vn(vec3(along * 9.0, across * 40.0, 3.0)));
  band *= smoothstep(1.1, 0.2, abs(along + 0.1));
  c += grade(vec2(0.9, 0.1)) * band * 0.11 * uDot.z * max(1.0 - c, 0.0);
  // One CSS pixel, pale blue, with a breath of glow.
  vec2 q = (fc - uDot.xy) / max(1.0, uDpr);
  float px = step(abs(q.x), 0.5) * step(abs(q.y), 0.5);
  float glow = exp(-dot(q, q) / 4.0) * 0.7;
  return c + vec3(0.55, 0.72, 1.0) * (px * 1.6 + glow) * uDot.w;
}
// The probe: a dark speck against the ring's light, its beacon reddening and fading with g.
vec3 probe(vec3 c, vec2 fc) {
  if (uProbe.w <= 0.0) return c;
  vec2 q = (fc - uProbe.xy) / uProbe.z;
  float body = smoothstep(1.2, 0.8, length(q * vec2(1.0, 1.6)));
  c *= 1.0 - 0.85 * body * uProbe.w;
  float g = uProbe2.x;
  vec3 lamp = mix(vec3(1.0, 0.12, 0.04), vec3(0.75, 0.9, 1.0), smoothstep(0.25, 0.9, g));
  float glow = exp(-dot(q, q) / 0.6) + 0.25 * exp(-dot(q, q) / 6.0);
  return c + lamp * glow * (0.3 + 0.7 * g) * (0.35 + 1.6 * uProbe2.y) * uProbe.w;
}
void main() {
  // Gate weave: the frame drifts a fraction of a pixel, as film does in a gate.
  vec2 weave = uFilm.y > 0.0 ? (vec2(vn(vec3(uFrame * 0.37, 1.0, 0.0)), vn(vec3(uFrame * 0.37, 5.0, 0.0))) - 0.5) * uFilm.y / uRes : vec2(0.0);
  vec2 uv = vUv + weave;
  // The heliopause crossing, felt first hand (Tom, 2026-12-06).
  // xh is 0 as the eye passes the heliopause's nose, in steps of 14 AU.
  float xh = uHelio > 0.0 ? (uView.w / AU - 121.0) / 14.0 : 9.0;
  float hit = uHelio * exp(-xh * xh);
  // A shock ripple runs out through the frame as the boundary passes.
  if (hit > 0.01) {
    vec2 qr = uv - 0.5;
    uv += qr * sin(length(qr) * 38.0 - xh * 7.0) * 0.006 * hit;
  }
  // Inside the sheath the gas veils the far stars; past it they come clear.
  float hIn = uHelio * smoothstep(55.0, 90.0, uView.w / AU) * smoothstep(1.0, -0.4, xh);
  // A faint heat warble over the whole frame, at every zoom (Tom, 2026-12-06).
  // Two slow screen layers bend the frame by about a pixel; the fine one rises.
  if (uWarble > 0.0) {
    vec2 sp = gl_FragCoord.xy / (uDpr * 170.0);
    vec2 w1 = vec2(vn(vec3(sp, uTime * 0.12)), vn(vec3(sp + 4.7, uTime * 0.12))) - 0.5;
    vec2 sp2 = gl_FragCoord.xy / (uDpr * 55.0) - vec2(0.0, uTime * 0.05);
    vec2 w2 = vec2(vn(vec3(sp2, uTime * 0.2)), vn(vec3(sp2 + 9.1, uTime * 0.2))) - 0.5;
    uv += (w1 * 1.4 + w2 * 0.6) * uWarble * uDpr / uRes;
  }
  vec2 P = uView.xy + (uv * 2.0 - 1.0) * uView.zw;
  float r = length(P);
  // Massive-scale, slow, two-layer thermal distortion over the limb and corona (Tom, 2026-11-24).
  // Both layers ride the star and drift slowly outward along the radius; far out they fade.
  float shimK = uMix.w * uFx3.z * (1.0 - uCam.w);
  if (shimK > 1e-4) {
    float hr = r - R;
    float hzL = (0.75 * exp(-abs(hr) / 75.0) + 0.65 * exp(-max(hr, 0.0) / 340.0)) * smoothstep(-160.0, 20.0, hr);
    float hzM = exp(-abs(hr) / 36.0) + 0.35 * exp(-max(hr, 0.0) / 150.0);
    if (hzL + hzM > 0.004) {
      vec2 rad = P / max(r, 1.0);
      // Layer 1: huge slow convective swells (~115 CSS px) rolling across the limb and deep corona.
      float levL = log2(115.0 * uDpr * 2.0 * uView.z / uRes.x);
      float kL = floor(levL), fL = fract(levL);
      vec2 pL0 = P / exp2(kL) - rad * uTime * 0.06, pL1 = P / exp2(kL + 1.0) - rad * uTime * 0.04 + 3.1;
      vec2 wL0 = vec2(vn(vec3(pL0, uTime * 0.055)), vn(vec3(pL0 + 7.7, uTime * 0.055))) - 0.5;
      vec2 wL1 = vec2(vn(vec3(pL1, uTime * 0.055)), vn(vec3(pL1 + 7.7, uTime * 0.055))) - 0.5;
      vec2 swell = (wL0 * (1.0 - fL) + wL1 * fL) / sqrt((1.0 - fL) * (1.0 - fL) + fL * fL);
      // Layer 2: mid-scale slow eddies (~42 CSS px) hugging the blazing limb and inner loops.
      float levM = log2(42.0 * uDpr * 2.0 * uView.z / uRes.x);
      float kM = floor(levM), fM = fract(levM);
      vec2 pM0 = P / exp2(kM) - rad * uTime * 0.14 + 11.3, pM1 = P / exp2(kM + 1.0) - rad * uTime * 0.09 + 14.4;
      vec2 wM0 = vec2(vn(vec3(pM0, uTime * 0.11)), vn(vec3(pM0 + 5.3, uTime * 0.11))) - 0.5;
      vec2 wM1 = vec2(vn(vec3(pM1, uTime * 0.11)), vn(vec3(pM1 + 5.3, uTime * 0.11))) - 0.5;
      vec2 ripple = (wM0 * (1.0 - fM) + wM1 * fM) / sqrt((1.0 - fM) * (1.0 - fM) + fM * fM);
      vec2 wob = swell * hzL * 1.65 + ripple * hzM * 0.85;
      uv += wob * shimK / uRes;
    }
  }
  // The lens splits colour toward the frame's edge.
  vec2 ca = (uv - 0.5) * (0.0025 + 0.0015 * uLens) * uFx1.z;
  float kx = kern(gl_FragCoord.xy);
  vec3 c;
  c.r = grade(sig(uv + ca, kx)).r;
  c.g = grade(sig(uv, kx)).g;
  c.b = grade(sig(uv - ca * 1.4, kx)).b;
  vec3 bl = texture(uBloom, uv).rgb;
  float bll = bl.r * uMix.y + bl.g * uMix.z;
  // Halation: the film's red glow round bright light.
  c += uHal * (1.0 - exp(-bll * 0.8)) * 0.45 * uFx1.w;
  // The disk's centre and radius on screen, in pixels.
  vec2 src = uC * uRes;
  float rp = R / uView.w * 0.5 * uRes.y;
  float dl = length(gl_FragCoord.xy - src);
  // Zoomed out, the stars come through behind the star; never over its disk.
  // Round a black hole the stars come from the trace, bent by its pull.
  if (uHoleF.x > 0.0) {
    vec4 hs = texture(uHdr, uv);
    c += mix(vec3(0.72, 0.84, 1.0), vec3(1.0, 0.8, 0.62), clamp(hs.a, 0.0, 1.0)) * hs.b;
  } else if (uCam.w > 0.0) {
    // The stars show clearly only at the deepest zoom (Tom, 2026-12-06).
    // At x32 they hold 0.3 of their light; the deep lifts them to full.
    float sk = uCam.w * uCam.w * uCam.w * mix(0.3, 1.0, smoothstep(1.0, 0.0, uDeep));
    // A lens scene's deep field is the far sky: the stars give way to it.
#if BOW_KIND >= 0
    if (uBow.x > 0.0 && uBow.w > 1.5 && uBow.w < 2.5) sk *= 1.0 - smoothstep(24.0 * uSc, 5.0 * uSc, rp);
#endif
    c += starfield(gl_FragCoord.xy) * 0.8 * sk * smoothstep(R, R * 1.04, r) * (1.0 - 0.7 * hIn);
  }
  if (uCrowd.x > 0.0) c += crowd(P, gl_FragCoord.xy) * uCrowd.x;
  if (uGal.x > 0.0) c += m87(P) * uGal.x;
  // The Sun's heliosphere grows in deep out.
  if (uHelio > 0.0) c += helio(P) * uHelio + vec3(0.55, 0.7, 1.0) * 0.06 * hit;
  // A runaway's bow shock grows in as the view pulls back; a wake shows from the full star.
  // A lensed arc shows at every zoom: the far star is a pip on it (Tom, 2026-11-24).
  // A lensed far star's scene comes in as the star shrinks to a pip, and draws over it with no seam.
#if BOW_KIND >= 0
  if (uBow.x > 0.0) c += runaway(P) * (uBow.w > 3.5 ? smoothstep(R, R * 1.5, r) : uBow.w > 1.5 && uBow.w < 2.5 ? 0.9 * smoothstep(24.0 * uSc, 5.0 * uSc, rp) : (uBow.w > 2.5 ? mix(0.45, 0.8, smoothstep(0.0, 0.35, uCam.w)) : uBow.w < 0.5 ? smoothstep(0.0, 0.35, uCam.w) * 0.8 : 0.25 + 0.35 * uCam.w) * smoothstep(R, R * 1.1, r));
#endif
  if (uQuake.x + uQuake.z + uQuake.w > 0.0) c += quake(P, r);
  c += cme(P, r);
  if (r < R && uCme2[0].y + uCme2[1].y + uCme2[2].y + uCme2[3].y > 0.0) c = ripple(c, P, r);
  if (uSuper.w > 0.0) c += superflare(P, r);
  if (uPuffW > 0.0) c = dustPuff(c, P, r);
  if (uClump2[0].x + uClump2[1].x > 0.0) c += clumps(P, r);
  if (uAcc2.w > 0.0) c += accretion(P, r);
  // The lens: each saturated core throws the anamorphic flare.
  vec3 fl = vec3(0.0);
  for (int k = 0; k < ${MAX_FLARES}; k++) {
    float S = uSat[k].z;
    if (S <= 0.0) continue;
    // A stronger core throws a longer streak.
    fl += lensFlare(uSat[k].xy, min(S, 1.5), FL_BB.z, FL_BB.y * (1.2 + 1.6 * min(S, 1.5)), 0.3 + 0.2 * min(S, 1.5), 1.0);
  }
  // The glare is white at its heart and takes the star's own colour farther out.
  vec3 gc = grade(vec2(3.0, 0.2)), gw = grade(vec2(0.9, 0.15));
  // Real light: the star's glare spreads past the limb and covers the corona.
  if (uFx5.w > 0.0) {
    float past = max(dl - rp, 0.0);
    // The far glow takes over from the wide glare, so one soft glow shows.
    float wide = 1.0 - smoothstep(0.0, 0.5, uCam.w);
    fl += (gc * 0.6 * exp(-past / (rp * 0.35 + 8.0 * uSc)) + gw * 0.45 * wide * exp(-past / (rp * 1.5 + 40.0 * uSc))) * uFx5.w;
  }
  // The far star: the disk shrinks to a hard core; the flare grows in round it.
  if (uCam.w > 0.0) {
    // A black hole's glow stays off its shadow until the shadow is a few pixels wide.
    float hm = uHoleF.x > 0.0 ? mix(smoothstep(rp * 0.9, rp * 1.6, dl), 1.0, smoothstep(24.0 * uSc, 6.0 * uSc, rp)) : 1.0;
    // A pulsar strobes far out: dim between beams, a blinding burst as one crosses the eye.
    hm *= uPulse < 0.0 ? 1.0 : 0.12 + 5.0 * uPulse;
    hm *= uFarK;
    // The glare takes its size from the star's brightness, not its disk (Tom, 2026-12-06).
    // Far out it stands larger than the disk; near in the disk outgrows it.
    float ra = max(rp, uCam.z * uRes.y);
    // In the deep the glow's floor shrinks to a pixel; the wide halo fades out.
    float q = uDeep;
    // Coming in, the flare swells and burns hotter, to 1.6 times by x4 (Tom, 2026-12-06).
    // It holds its reach until then and gives way to the disk only near the full star.
    float hold = smoothstep(0.1, 0.4, uCam.w);
    float swell = hold * (1.0 + 1.0 * (1.0 - uCam.w));
    // A round, globular glow, the eye's bloom on a point of light.
    fl += hm * (gc * 0.8 * exp(-dl / (ra * 1.6 + max(14.0 * q, 1.0) * uSc)) + gw * 0.5 * q * exp(-dl / (ra * 6.0 + 70.0 * q * uSc))) * swell;
    // The orb spans about twice the glare, at half strength over the far glow.
    float fall = uRes.y / (ra * 2.2 + max(10.0 * q, 1.0) * uSc);
    // The streak reaches farther as the glare grows; it still ends inside the frame.
    float grow = min(0.35, ra / uRes.y * 0.9);
    // The lens's orb, streak and ghosts dim and shorten in the deep; none at the end.
    fl += hm * lensFlare(src, 1.6 * swell * q * q, fall, FL_BB.y * (1.0 + 2.6 * hold) * (1.0 + 2.0 * grow) * mix(0.3, 1.0, q), 0.42 + 0.2 * hold + grow, 0.5);
  }
  // Screen blend: the flare washes the frame; light past white stays as it is.
  c += min(fl, vec3(1.0)) * max(1.0 - c, 0.0);
  // The scale bodies.
  vec2 fc = uv * uRes;
  c = body(c, fc, uBodyA, uBodyK.x);
  c = body(c, fc, uBodyB, uBodyK.y);
  c = ship(c, fc);
  c = blueDot(c, fc);
  c = compStar(c, fc, uComp, uCompR.x);
  c = compStar(c, fc, uComp2, uCompR.y);
  c = probe(c, fc);
  float sl = starLight(P);
  vec3 hc = grade(vec2(0.5 + 1.6 * sl + bll * 0.6, 0.1 + 0.3 * sl));
  // Lens dirt: baked once into uDirt so no pixel runs 3D fbm per frame.
  float dirt = texture(uDirt, vec2(vUv.x * min(uRes.x / uRes.y, 2.0) * 0.5, vUv.y)).r
             + texture(uDirt, vUv).g;
  // Over the disk the smudges stay faint: they sat in the same place on every star.
  dirt *= 0.25 + 0.75 * smoothstep(R * 1.0, R * 1.15, r);
  c += hc * dirt * (1.0 - exp(-(bll * 0.6 + sl * 0.8))) * 0.35 * uFilm.z * uFx2.y;
  // Highlights roll off to white, as on film.
  float lum = dot(c, vec3(0.3, 0.55, 0.15));
  c = mix(c, vec3(1.0, 0.98, 0.94), smoothstep(0.75, 1.02, lum) * 0.35 * uFx2.z);
  vec2 v = vUv - 0.5;
  c *= clamp(1.0 - (0.6 + 0.25 * uLens) * uFx2.w * pow(length(v * vec2(1.0, 0.9)) * 1.35, 2.2), 0.15, 1.0);
  c = look(c);
  // Film grain: even gaussian noise, one CSS pixel per grain, one strength over the whole frame (Tom, 2026-11-24).
  // A new frame of it 24 times a second; it holds still while the toy sleeps.
  vec2 gi = floor(gl_FragCoord.xy / max(1.0, uDpr));
  // An integer hash per grain and frame keeps full precision, so no pattern repeats.
  uvec3 gh = pcg3(uvec3(uvec2(gi), uint(floor(uTime * 24.0))));
  // Box-Muller turns two uniform draws into one true gaussian of unit spread.
  vec2 gu = (vec2(gh.xy >> 8u) + 0.5) / 16777216.0;
  float gr = clamp(sqrt(-2.0 * log(gu.x)) * cos(6.2831853 * gu.y), -4.0, 4.0);
  c += gr * uFilm.x * 0.9 * uFx3.x;
  o = vec4(clamp(c, 0.0, 1.0) * uDip, 1.0);
}`;

// opts.fluid: the fluid probe (?fluid) builds its programs and grid.
// Resolves when the GPU has run all work sent so far; the main thread stays free.
async function settled(gl: WebGL2RenderingContext) {
  const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)!;
  gl.flush();
  try {
    while (!gl.isContextLost() && gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED) await nextFrame();
  } finally { gl.deleteSync(f); }
}

// opts.step: called once per load phase, for the intro's load line.
export async function makeRender(gl: WebGL2RenderingContext, opts: RenderOptions = {}) {
  const step = opts.step || (() => {});
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float targets');
  // The disk pass's versions: compiled on demand, the first star's before the first frame.
  const par: { COMPLETION_STATUS_KHR: number } | null = gl.getExtension('KHR_parallel_shader_compile');
  const skies = new Map<string, ProgEntry>();
  function skyStart(on: Set<string>): ProgEntry {
    const k = skyKey(on);
    if (!skies.has(k)) skies.set(k, { q: program(gl, TRI_VS, opts.portrait ? scenePortraitSky(on) : skySource(on)), ready: false });
    return skies.get(k)!;
  }
  // True once a version links; it never blocks while the driver still compiles.
  function skyReady(e: ProgEntry) {
    if (e.ready) return true;
    if (par && !gl.getProgramParameter(e.q.p, par.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(e.q.p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(e.q.f) || gl.getProgramInfoLog(e.q.p) || 'sky link failed');
    uniforms(gl, e.q);
    return (e.ready = true);
  }
  // Each star's features; a feature its frame data turns on joins them for good.
  const bandOn = new WeakMap<StarSpec, Set<string>>();
  const lastSky = new WeakMap<StarSpec, ProgEntry>();
  function skyFor(v: RenderFrame) {
    let on = bandOn.get(v.band);
    if (!on) bandOn.set(v.band, (on = starOn(v.band)));
    for (const f of SKY_FEATURES) if (!on.has(f[0]) && f[2](v)) on.add(f[0]);
    const e = skyStart(on);
    if (skyReady(e)) { lastSky.set(v.band, e); return e.q; }
    // While a new feature's version compiles, the star keeps its last one.
    const was = lastSky.get(v.band);
    return was && skyReady(was) ? was.q : null;
  }
  const first = skyStart(starOn(STARS[opts.star!] || STARS.sun));
  // FINAL specialized by bow.kind: plain stars drop all 64-step 3D nebula marchers so D3D11 keeps high occupancy.
  const finals = new Map<number, ProgEntry>();
  const finalKindOf: (B: StarSpec) => number = B => B?.bow ? Math.round(B.bow.kind ?? 0) : -1;
  function finalStart(kind: number): ProgEntry {
    if (!finals.has(kind)) finals.set(kind, { q: program(gl, TRI_VS, opts.portrait ? scenePortraitFinal(kind) : FINAL.replace('/*BOW_DEFINE*/', `#define BOW_KIND ${kind}`)), ready: false });
    return finals.get(kind)!;
  }
  function finalReady(e: ProgEntry) {
    if (e.ready) return true;
    if (par && !gl.getProgramParameter(e.q.p, par.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(e.q.p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(e.q.f) || gl.getProgramInfoLog(e.q.p) || 'final link failed');
    uniforms(gl, e.q);
    return (e.ready = true);
  }
  const baseFinal = finalStart(-1);
  const firstFinal = finalStart(finalKindOf(STARS[opts.star!] || STARS.sun));
  function finalFor(v: RenderFrame) {
    const kind = v.bow[0] > 0 ? Math.round(v.bow[3]) : -1;
    const e = finalStart(kind);
    if (finalReady(e)) return e.q;
    if (opts.portrait) return null;
    return finalReady(baseFinal) ? baseFinal.q : null;
  }
  const P = await linked(gl, {
    strand: program(gl, STRAND_VS, STRAND_FS),
    tde: program(gl, TDE_VS, TDE_FS),
    rays: program(gl, TRI_VS, RAYS),
    vol: program(gl, TRI_VS, VOL),
    up: program(gl, TRI_VS, UP),
    bake: program(gl, TRI_VS, BAKE),
    sbake: program(gl, TRI_VS, SBAKE),
    gbake: program(gl, TRI_VS, GBAKE),
    wbake: program(gl, TRI_VS, WBAKE),
    hbake: program(gl, TRI_VS, HBAKE),
    qbake: program(gl, TRI_VS, QBAKE),
    nbake: program(gl, TRI_VS, NBAKE),
    vbake: program(gl, TRI_VS, VBAKE),
    dirt: program(gl, TRI_VS, DIRT),
    blur: program(gl, TRI_VS, BLUR),
    acc: program(gl, TRI_VS, ACC),
    ...(opts.fluid ? fluidPrograms(gl) : {}),
  });
  step();
  const empty = gl.createVertexArray();
  const dirtT = target(gl, DIRT_N, DIRT_N, { format: gl.RG8 });
  gl.useProgram(P.dirt.p);
  tri(gl, dirtT, empty);
  gl.deleteProgram(P.dirt.p);
  const bloom = bloomChain(gl, { max: 5 });
  // A knee of 1 lifts the threshold by this share.
  const KNEE_LIFT = 0.12;
  const fluid = opts.fluid ? makeFluid(gl, P as unknown as FluidPrograms, empty) : null;
  // The strand data: four vec4 per instance.
  const data = new Float32Array(MAX_STRANDS * STRIDE);
  const vbo = gl.createBuffer();
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  for (let i = 0; i < 4; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STRIDE * 4, i * 16);
    gl.vertexAttribDivisor(i, 1);
  }
  gl.bindVertexArray(null);
  // Tidal-disruption particles for black holes and quasars: two vec4 per instance.
  // div > 1 repeats each particle as div instances.
  const particles = (max: number, div = 1): ParticleGeo => {
    const vbo = gl.createBuffer();
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, max * TDE_STRIDE * 4, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 2; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, TDE_STRIDE * 4, i * 16);
      gl.vertexAttribDivisor(i, div);
    }
    gl.bindVertexArray(null);
    return { vbo, vao, div };
  };
  const tdeGeo = particles(MAX_TDE);
  // The black hole swirl (stimming-840x) shares the TDE layout and pass.
  const swirlGeo = particles(MAX_INFALL, SWIRL_COPIES);
  // The colour ramps: one row per band and channel.
  const lut = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, lut);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, LUT_W, LUTS.length, 0, gl.RGBA, gl.UNSIGNED_BYTE, lutPixels());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const lutT = { tex: lut } as Target;
  // The noise volume the march samples.
  const noise = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_3D, noise);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, NOISE_N, NOISE_N, NOISE_N, 0, gl.RED, gl.UNSIGNED_BYTE, noiseVolume(NOISE_N));
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  // The haze and corona bake: a spherical grid in the star's frame, in half floats.
  // Longitude wraps; colatitude and radius stop at their ends.
  const bakeT = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_3D, bakeT);
  gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA16F, BK_W, BK_H, BK_D);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const bakeFb = gl.createFramebuffer();
  // The corona's bend is the one value the bake holds that can change.
  let bakedBend = NaN;
  function rebake(v: { bend: number }) {
    if (v.bend === bakedBend) return;
    bakedBend = v.bend;
    const b = P.bake;
    gl.useProgram(b.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_3D, noise);
    gl.uniform1i(b.u.uNoise, 0);
    // The bake holds the haze's slow drift and the sheet's slow warp still.
    gl.uniform1f(b.u.uTime, 0);
    gl.uniform1f(b.u.uBend, v.bend);
    gl.bindFramebuffer(gl.FRAMEBUFFER, bakeFb);
    gl.viewport(0, 0, BK_W, BK_H);
    gl.bindVertexArray(empty);
    for (let k = 0; k < BK_D; k++) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, bakeT, 0, k);
      gl.uniform1f(b.u.uS, (k + 0.5) / BK_D);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, null, 0, 0);
  }
  // The bake runs during the load, at the house bend, so no star waits for it.
  rebake({ bend: 1 });
  // The star surface's still fields: one cube map, baked again for each star's scale.
  const surfT = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, surfT);
  gl.texStorage2D(gl.TEXTURE_CUBE_MAP, 1, gl.RGBA16F, SB_N, SB_N);
  gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  let surfY = NaN;
  function surfBake(texY: number) {
    if (texY === surfY) return;
    surfY = texY;
    const b = P.sbake;
    gl.useProgram(b.p);
    gl.uniform1f(b.u.uTexY, texY);
    gl.bindFramebuffer(gl.FRAMEBUFFER, bakeFb);
    gl.viewport(0, 0, SB_N, SB_N);
    gl.bindVertexArray(empty);
    for (let f = 0; f < 6; f++) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, surfT, 0);
      gl.uniform1i(b.u.uFace, f);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X, null, 0);
  }
  // A binary's stream tube in the donor's frame, baked when its path first shows.
  let gasT: WebGLTexture | null = null, gasPath: Float32Array | null = null;
  const gasBox = new Float32Array(4), gasSize = new Float32Array(4);
  function gasBake(pathD: Float32Array) {
    if (gasPath && pathD.every((x, i) => x === gasPath![i])) return;
    gasPath = pathD.slice();
    const lo = [Infinity, -SG_PAD, Infinity], hi = [-Infinity, SG_PAD, -Infinity];
    for (let k = 0; k < 12; k++) for (const a of [0, 2]) {
      lo[a] = Math.min(lo[a], pathD[k * 4 + a] - SG_PAD);
      hi[a] = Math.max(hi[a], pathD[k * 4 + a] + SG_PAD);
    }
    const n = [0, 1, 2].map(a => Math.ceil((hi[a] - lo[a]) / SG_STEP));
    if (gasT) gl.deleteTexture(gasT);
    gasT = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, gasT);
    gl.texStorage3D(gl.TEXTURE_3D, 1, gl.R16F, n[0], n[1], n[2]);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, w, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gasBox.set([...lo, 1]);
    gasSize.set([hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], 0]);
    const b = P.gbake;
    gl.useProgram(b.p);
    gl.uniform4fv(b.u.uPathD, pathD);
    gl.uniform3f(b.u.uBox0, lo[0], lo[1], lo[2]);
    gl.uniform3f(b.u.uBoxL, gasSize[0], gasSize[1], gasSize[2]);
    gl.uniform3f(b.u.uRes, n[0], n[1], n[2]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, bakeFb);
    gl.viewport(0, 0, n[0], n[1]);
    gl.bindVertexArray(empty);
    for (let k = 0; k < n[2]; k++) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gasT, 0, k);
      gl.uniform1f(b.u.uZ, (k + 0.5) / n[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, null, 0, 0);
  }
  // A pulsar's striped wind, baked when its light cylinder or tilt first shows.
  let windT: WebGLTexture | null = null, windKey = '';
  function windBake(rl: number, tilt: number) {
    const key = `${rl}:${tilt}`;
    if (key === windKey) return;
    windKey = key;
    if (!windT) {
      windT = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_3D, windT);
      gl.texStorage3D(gl.TEXTURE_3D, 1, gl.R16F, WB_N, WB_N, WB_N);
      for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, w, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }
    const b = P.wbake;
    gl.useProgram(b.p);
    gl.uniform2f(b.u.uWb, rl, tilt);
    gl.bindFramebuffer(gl.FRAMEBUFFER, bakeFb);
    gl.viewport(0, 0, WB_N, WB_N);
    gl.bindVertexArray(empty);
    for (let k = 0; k < WB_N; k++) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, windT, 0, k);
      gl.uniform1f(b.u.uZ, (k + 0.5) / WB_N);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, null, 0, 0);
  }
  // Each bake finishes on the GPU before the next starts, so the intro keeps its frames.
  await settled(gl); step();
  // The holes' cloud bake: made once at load; no hole changes it.
  const holeB = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_3D, holeB);
  gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RG16F, HB_W, HB_H, HB_D);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  {
    const b = P.hbake;
    gl.useProgram(b.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_3D, noise);
    gl.uniform1i(b.u.uNoise, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, bakeFb);
    gl.viewport(0, 0, HB_W, HB_H);
    gl.bindVertexArray(empty);
    for (let k = 0; k < HB_D; k++) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, holeB, 0, k);
      gl.uniform1f(b.u.uLayer, (k + 0.5) / HB_D);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, null, 0, 0);
  }
  await settled(gl); step();

  // The quasar's bakes: the band and the clouds, each made once at load.
  function qbakeTex(depth: number, which: number) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, t);
    gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RG8, QB_W, QB_H, depth);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const b = P.qbake;
    gl.useProgram(b.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_3D, noise);
    gl.uniform1i(b.u.uNoise3, 0);
    gl.uniform1i(b.u.uWhich, which);
    gl.bindFramebuffer(gl.FRAMEBUFFER, bakeFb);
    gl.viewport(0, 0, QB_W, QB_H);
    gl.bindVertexArray(empty);
    for (let k = 0; k < depth; k++) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, k);
      gl.uniform1f(b.u.uLayer, (k + 0.5) / depth);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, null, 0, 0);
    return t;
  }
  const bandB = qbakeTex(QB.d, 0), blrB = qbakeTex(QC.d, 1);
  // Epsilon Aurigae's polar Worley disc bakes lazily on first show.
  let epsB: WebGLTexture | null = null;
  // T Tauri's disk bakes lazily on first show.
  let ysoB: WebGLTexture | null = null;
  await settled(gl); step();

  let hdr: Target | null = null, rays: Target | null = null, volA: Target | null = null, volB: Target | null = null, volH: Target | null = null, volO: Target | null = null, W = 0, H = 0;
  // Black hole detail: below 1 the holes' sky pass draws to holeT, made on first use.
  // A nebula's dust bakes in idle slices or on first show: 4 Crab, 5 Ring, 6 Eta Carinae, 7 V838, 8 Gaia BH1.
  const NEB_KIND: Record<number, number> = { 6: 0, 7: 1, 4: 2, 5: 3, 8: 4 };
  const nebT: Record<number, WebGLTexture> = {}, nebProg: Record<number, { t: WebGLTexture | null; which: number; next: number }> = {};
  function nebStep(nk: number, slices: number) {
    if (nebT[nk]) return nebT[nk];
    let p = nebProg[nk];
    if (!p) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_3D, t);
      gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, NB_N, NB_N, NB_N);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      p = nebProg[nk] = { t, which: NEB_KIND[nk], next: 0 };
    }
    const end = Math.min(NB_N, p.next + slices);
    const b = P.nbake;
    gl.useProgram(b.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_3D, noise);
    gl.uniform1i(b.u.uNoise3, 0);
    gl.uniform1i(b.u.uWhich, p.which);
    gl.bindFramebuffer(gl.FRAMEBUFFER, bakeFb);
    gl.viewport(0, 0, NB_N, NB_N);
    gl.bindVertexArray(empty);
    for (let k = p.next; k < end; k++) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, p.t, 0, k);
      gl.uniform1f(b.u.uLayer, (k + 0.5) / NB_N);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, null, 0, 0);
    p.next = end;
    if (p.next >= NB_N) { nebT[nk] = p.t!; delete nebProg[nk]; return p.t; }
    return null;
  }
  // The puffs' noise bakes once, on the first star that has puffs.
  let veilT: WebGLTexture | null = null;
  function veilTex() {
    if (veilT) return veilT;
    veilT = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, veilT);
    gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, VB_N, VB_N, VB_N);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const b = P.vbake;
    gl.useProgram(b.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, bakeFb);
    gl.viewport(0, 0, VB_N, VB_N);
    gl.bindVertexArray(empty);
    for (let k = 0; k < VB_N; k++) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, veilT, 0, k);
      gl.uniform1f(b.u.uZ, (k + 0.5) / VB_N);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, null, 0, 0);
    return veilT;
  }
  // Lazy on-demand compilation/baking only: eager background warming saturated Windows D3D11 FXC and 3D Worley bakes.
  function warm(order?: string[], wait?: () => boolean): Promise<void>;
  function warm() { return Promise.resolve(); }
  let holeS = 1, holeT: Target | null = null;
  // The holes' frame blend: two history frames at the hole pass's size.
  let holeH: [Target, Target] | null = null, holeOk = false;
  // On a hole, the light rays read the frame before the tap's particles draw.
  let raySrc: Target | null = null;
  // The haze history is empty until a first frame fills it.
  let histOk = false;
  // The post targets: the final picture and two history frames, made only while a post option is on.
  let post: { src: Target; h: [Target, Target]; i: number; fresh: boolean } | null = null;
  // The post programs compile on first use: an option at 0 costs nothing, not even a compile.
  let postP: { post: Prog; copy: Prog } | null = null;
  function postProgs() {
    if (!postP) {
      postP = { post: program(gl, TRI_VS, POST), copy: program(gl, TRI_VS, COPY) };
      uniforms(gl, postP.post); uniforms(gl, postP.copy);
    }
    return postP;
  }
  function freePost() { if (post) { free(gl, post.src); free(gl, post.h[0]); free(gl, post.h[1]); post = null; } }
  function postTargets() {
    if (!post) {
      const mk = () => target(gl, W, H, { format: gl.RGBA8, clear: true });
      post = { src: mk(), h: [mk(), mk()], i: 0, fresh: true };
    }
    return post;
  }
  // shift: the volume's size as a power of two below the frame; 1 is half size.
  // hs: the holes' sky pass size against the frame; 1 draws straight to the frame.
  function resize(w: number, h: number, shift = 1, hs = 1) {
    W = Math.max(2, w); H = Math.max(2, h);
    holeS = hs;
    free(gl, holeT);
    holeT = null;
    freeHoleH();
    gl.canvas.width = W; gl.canvas.height = H;
    freePost();
    free(gl, hdr); free(gl, rays); free(gl, volA); free(gl, volB); free(gl, volH); free(gl, volO);
    hdr = target(gl, W, H);
    rays = target(gl, Math.max(2, W >> 1), Math.max(2, H >> 1));
    free(gl, raySrc);
    raySrc = null;
    // The volume marches at half size, a quarter on slow machines; the blur hides the dither.
    volA = target(gl, Math.max(2, W >> shift), Math.max(2, H >> shift));
    volB = target(gl, Math.max(2, W >> shift), Math.max(2, H >> shift));
    volH = target(gl, Math.max(2, W >> shift), Math.max(2, H >> shift));
    volO = target(gl, Math.max(2, W >> shift), Math.max(2, H >> shift));
    histOk = false;
  }
  function freeHoleH() { if (holeH) { free(gl, holeH[0]); free(gl, holeH[1]); holeH = null; } holeOk = false; }
  // Clears a target to one colour: a skipped pass leaves it neutral.
  function clearTo(t: Target, r: number, g: number, b: number, a: number) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.viewport(0, 0, t.w ?? W, t.h ?? H);
    gl.clearColor(r, g, b, a);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
  // v: view, rot, toSun, time, band (the star), regs, flares, sat, count, bloom, frame, centre, bodies, lens.
  function frame(v: RenderFrame) {
    if (!hdr) return;
    // A nebula's dust bakes once, the first time its star shows.
    if (v.band.discE[0] > 0 && !epsB) epsB = qbakeTex(32, 2);
    if (v.yso[3] > 0 && !ysoB) ysoB = qbakeTex(32, 3);
    const nk = v.bow[0] > 0 ? Math.round(v.bow[3]) : 0;
    if (NEB_KIND[nk] !== undefined && !nebT[nk]) {
      const baked = nebStep(nk, opts.portrait ? 8 : NB_N);
      if (opts.portrait && !baked) return false;
    }
    gl.disable(gl.BLEND);
    if (fluid && v.fluid) fluid.step(v.fluid.step);
    // The star's disk version; a frame waits while it still compiles.
    const s = skyFor(v);
    if (!s) return false;
    const surfOn = v.surfBake ?? 1;
    if (surfOn) surfBake(v.band.tex[1]);
    const windOn = v.ns[0] > 0 && v.ns[2] > 0 && (v.windBake ?? 1) > 0 ? 1 : 0;
    if (windOn) windBake(v.ns[3], v.nsV[3]);
    gl.useProgram(s.p);
    gl.uniform4fv(s.u.uView, v.view);
    gl.uniformMatrix3fv(s.u.uToSun, false, v.toSun);
    gl.uniform1f(s.u.uTime, v.time % 9600);
    gl.uniform4fv(s.u.uDisk, v.band.disk);
    gl.uniform4fv(s.u.uDisk2, v.band.disk2);
    gl.uniform4fv(s.u.uTex, v.band.tex);
    gl.uniform1f(s.u.uDust, v.band.dust);
    gl.uniform1f(s.u.uFull, v.full);
    gl.uniform4fv(s.u.uBeam, v.beam);
    gl.uniform4fv(s.u.uGrav, v.band.grav);
    gl.uniform4fv(s.u.uStarspot, v.band.starspot);
    gl.uniform1f(s.u.uSpotSz, v.band.spotSz ?? 1);
    gl.uniform4fv(s.u.uDiscE, v.band.discE);
    gl.uniform4fv(s.u.uCloud, v.band.clouds);
    gl.uniform4fv(s.u.uYso, v.yso);
    gl.uniform4fv(s.u.uLump, v.lump);
    gl.uniform4fv(s.u.uBeat, v.beat);
    gl.uniform1f(s.u.uFar, v.far);
    gl.uniform1f(s.u.uOff, v.off);
    gl.uniform4fv(s.u.uReg, v.regs);
    gl.uniform4fv(s.u.uSpot, v.spots);
    gl.uniform4fv(s.u.uFl, v.fl);
    gl.uniform4fv(s.u.uFlB, v.flB);
    gl.uniform4fv(s.u.uEgg, v.egg);
    gl.uniform4fv(s.u.uDim, v.dim);
    gl.uniform4fv(s.u.uHole, v.hole);
    gl.uniform4fv(s.u.uHoleV, v.holeV);
    gl.uniform1f(s.u.uRiaf, v.riaf ?? 0);
    gl.uniform4fv(s.u.uHot, v.hot ?? HOT0);
    gl.uniform4fv(s.u.uHoleQ, v.holeQ);
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_3D, noise);
    gl.uniform1i(s.u.uNoise3, 5);
    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_3D, holeB);
    gl.uniform1i(s.u.uHoleBake, 6);
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_3D, v.band.discE[0] > 0 ? epsB : v.yso[3] > 0 ? ysoB : bandB);
    gl.uniform1i(s.u.uBandBake, 7);
    gl.activeTexture(gl.TEXTURE8);
    gl.bindTexture(gl.TEXTURE_3D, blrB);
    gl.uniform1i(s.u.uBlrBake, 8);
    gl.activeTexture(gl.TEXTURE9);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, surfT);
    gl.uniform1i(s.u.uSurf, 9);
    gl.uniform1f(s.u.uSurfOn, surfOn);
    gl.uniform4fv(s.u.uWind, v.band.wind);
    gl.uniform1f(s.u.uNebArc, v.band.nebArc ?? 0);
    gl.uniformMatrix3fv(s.u.uCamM, false, v.camM);
    gl.uniform1f(s.u.uCore, v.band.core);
    gl.uniform4fv(s.u.uNs, v.ns);
    gl.uniform4fv(s.u.uNsU, v.nsU);
    gl.uniform4fv(s.u.uNsV, v.nsV);
    gl.activeTexture(gl.TEXTURE10);
    gl.bindTexture(gl.TEXTURE_3D, windT);
    gl.uniform1i(s.u.uWindBake, 10);
    gl.uniform1f(s.u.uWindOn, windOn);
    gl.uniform1f(s.u.uFlashW, v.flashW);
    gl.uniform4fv(s.u.uRing, v.ring);
    gl.uniform4fv(s.u.uRing2, v.ring2);
    gl.uniform4fv(s.u.uRing3, v.ring3);
    gl.uniform4fv(s.u.uShell, v.shell);
    gl.uniform4fv(s.u.uPair, v.pair);
    gl.uniform4fv(s.u.uPair2, v.pair2);
    gl.uniform4fv(s.u.uBin, v.bin);
    gl.uniform4fv(s.u.uBinD, v.binD);
    gl.uniform4fv(s.u.uBinN, v.binN);
    gl.uniform2fv(s.u.uHoleSky, v.holeSky);
    gl.uniform1f(s.u.uJet, v.jet);
    gl.uniform1i(s.u.uZero, 0);
    // A hole below full detail draws small, then comes up sharp; a star never does.
    // The frame blend also needs the hole in its own target.
    const blendH = v.hole[0] > 0 && (v.holeHold ?? 0) > 0;
    gl.uniform1f(s.u.uHoleJ, blendH ? (v.frameNo ?? 0) % 64 : 0);
    gl.uniform4fv(s.u.uHit, v.hit);
    gl.uniform1f(s.u.uHitCore, v.hitCore ?? 1);
    if (v.hole[0] > 0 && (holeS < 1 || blendH)) {
      const hw = Math.max(2, Math.round(W * holeS)), hh = Math.max(2, Math.round(H * holeS));
      holeT ??= target(gl, hw, hh);
      // The lensed stars keep their screen size: a pixel is wider here.
      gl.uniform2f(s.u.uHoleSky, v.holeSky[0] / holeS, v.holeSky[1]);
      tri(gl, holeT, empty);
      let src = holeT;
      if (blendH) {
        holeH ??= [target(gl, hw, hh), target(gl, hw, hh)];
        // This frame mixes with the last blend; the result is the next history.
        const ap = P.acc;
        gl.useProgram(ap.p);
        bind(gl, ap, 'uCur', 0, holeT);
        bind(gl, ap, 'uHist', 1, holeH[0]);
        gl.uniform1f(ap.u.uW, holeOk ? v.holeHold! : 0);
        tri(gl, holeH[1], empty);
        holeH.reverse();
        holeOk = true;
        src = holeH[0];
      } else freeHoleH();
      gl.useProgram(P.up.p);
      bind(gl, P.up, 'uSrc', 0, src);
      tri(gl, hdr, empty);
    } else {
      // Off a hole, the small target and the history go, so they hold no memory.
      if (holeT) { free(gl, holeT); holeT = null; }
      freeHoleH();
      tri(gl, hdr, empty);
    }

    // A hole's rays come from its disc and clouds, never from debris or sparks.
    const holeRays = v.hole[0] > 0 && v.band.rays > 0;
    if (holeRays) {
      raySrc ??= target(gl, Math.max(2, W >> 1), Math.max(2, H >> 1));
      const cp = postProgs().copy;
      gl.useProgram(cp.p);
      bind(gl, cp, 'uSrc', 0, hdr);
      tri(gl, raySrc, empty);
    } else if (raySrc) { free(gl, raySrc); raySrc = null; }

    if (v.count > 0) {
      const p = P.strand;
      gl.useProgram(p.p);
      gl.uniformMatrix3fv(p.u.uRot, false, v.rot);
      gl.uniform4fv(p.u.uView, v.view);
      gl.uniform2f(p.u.uRes, W, H);
      gl.uniform1f(p.u.uTime, v.time % 9600);
      gl.uniform2fv(p.u.uBend, v.nsBend);
      gl.uniform1f(p.u.uRain, v.band.rain);
      gl.uniform1f(p.u.uGain, (1 + 0.9 * v.lens) * v.off);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, v.data, 0, v.count * STRIDE);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindVertexArray(vao);
      to(gl, hdr);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, NS * 2, v.count);
      gl.bindVertexArray(null);
      gl.disable(gl.BLEND);
    }

    // Tidal-disruption breakup particles draw into hdr before bloom, so they glow and lens.
    // The swirl draws first, so a falling star's debris reads over it.
    for (const [geo, buf, n, fine] of [[swirlGeo, v.swirlBuf, v.swirlCount, 1.1 * (v.dpr ?? 1)], [tdeGeo, v.tdeBuf, v.tdeCount, 0]] as [ParticleGeo, Float32Array | null | undefined, number | undefined, number][]) {
      if (!(n! > 0 && buf)) continue;
      const p = P.tde;
      gl.useProgram(p.p);
      gl.uniformMatrix3fv(p.u.uRot, false, v.rot);
      gl.uniform4fv(p.u.uView, v.view);
      gl.uniform4fv(p.u.uHole, v.hole);
      gl.uniform2f(p.u.uRes, W, H);
      gl.uniform1f(p.u.uGain, Math.max(0.15, 1 - 0.85 * v.far));
      gl.uniform1f(p.u.uFine, fine);
      gl.bindBuffer(gl.ARRAY_BUFFER, geo.vbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf, 0, n! * TDE_STRIDE);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindVertexArray(geo.vao);
      to(gl, hdr);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n! * geo.div);
      gl.bindVertexArray(null);
      gl.disable(gl.BLEND);
    }

    // The fluid probe's plasma joins the light before bloom, so it glows.
    if (fluid && v.fluid) fluid.draw(v.fluid, W, H, hdr);
    // Falloff weights the tight levels over the wide ones, so the glow stays close.
    // The knee eases light into the glow; the threshold rises with it, so the total holds.
    const knee = v.bloomKnee ?? 0.5;
    const bt = bloom.render(hdr.tex, W, H, { threshold: 0.9 * (1 + KNEE_LIFT * knee), cap: 6, levels: v.bloomLevels, falloff: v.bloomFall ?? 0.4, knee });
    // Light rays only where the star has them; else the target holds black.
    const r = P.rays;
    if (v.band.rays > 0) {
      gl.useProgram(r.p);
      bind(gl, r, 'uSrc', 0, holeRays ? raySrc! : hdr);
      gl.uniform2fv(r.u.uC, v.centre);
      gl.uniform1f(r.u.uThr, 0.45);
      gl.uniform1i(r.u.uRayN, Math.round(RAY_N * (v.march ?? 1)));
      tri(gl, rays, empty);
    } else clearTo(rays!, 0, 0, 0, 0);

    // The volume only when something lives in it: haze, corona, gas or beams.
    const veilOn = v.veil?.[0]! > 0;
    const volOn = v.volDens > 0 || v.corona > 0 || v.gas[0] > 0 || v.lh[3] > 0 || veilOn;
    const vp = P.vol;
    if (volOn) {
    rebake(v);
    if (veilOn) veilTex();
    const gasOn = v.gas[0] > 0 && (v.gasBake ?? 1) > 0;
    if (gasOn) gasBake(v.pathD);
    gl.useProgram(vp.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_3D, noise);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_3D, bakeT);
    gl.uniform1i(vp.u.uBake, 1);
    gl.uniform1f(vp.u.uBaked, 1);
    gl.uniform1f(vp.u.uVolK, v.march ?? 1);
    gl.uniform1i(vp.u.uNoise, 0);
    gl.uniform4fv(vp.u.uView, v.view);
    gl.uniform1f(vp.u.uTime, v.time % 9600);
    gl.uniform1f(vp.u.uDens, v.volDens);
    gl.uniform1f(vp.u.uDust, v.band.dust);
    gl.uniform1f(vp.u.uLight, v.volLight);
    gl.uniformMatrix3fv(vp.u.uToSun, false, v.toSun);
    gl.uniform1f(vp.u.uCorona, v.corona);
    gl.uniform1f(vp.u.uPearl, v.band.pearl ?? 0);
    gl.uniform1f(vp.u.uBend, v.bend);
    gl.uniform4fv(vp.u.uBin, v.bin);
    gl.uniform4fv(vp.u.uBinD, v.binD);
    gl.uniform4fv(vp.u.uBinN, v.binN);
    gl.uniform4fv(vp.u.uGas, v.gas);
    gl.uniform4fv(vp.u.uPath, v.path);
    gl.uniform4fv(vp.u.uSBox0, gasOn ? gasBox : NO_VEIL);
    gl.uniform4fv(vp.u.uSBoxL, gasSize);
    if (gasOn) {
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_3D, gasT);
      gl.uniform1i(vp.u.uStreamT, 3);
    }
    gl.uniform4fv(vp.u.uLh, v.lh);
    gl.uniform1f(vp.u.uFlashW, v.flashW);
    gl.uniform4fv(vp.u.uVeil, veilOn ? v.veil! : NO_VEIL);
    if (veilOn) {
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_3D, veilTex());
      gl.uniform1i(vp.u.uVeilN, 2);
      gl.uniformMatrix3fv(vp.u.uCamM, false, v.camM);
    }
    tri(gl, volA, empty);
    const bp = P.blur;
    gl.useProgram(bp.p);
    bind(gl, bp, 'uSrc', 0, volA!);
    gl.uniform2f(bp.u.uStep, 1, 0);
    tri(gl, volB, empty);
    bind(gl, bp, 'uSrc', 0, volB!);
    gl.uniform2f(bp.u.uStep, 0, 1);
    tri(gl, volA, empty);
    // Blend this frame with the haze's history; the result becomes the new history.
    const ap = P.acc;
    gl.useProgram(ap.p);
    bind(gl, ap, 'uCur', 0, volA!);
    bind(gl, ap, 'uHist', 1, volH!);
    gl.uniform1f(ap.u.uW, histOk ? v.volHold ?? 0 : 0);
    tri(gl, volO, empty);
    [volH, volO] = [volO, volH];
    histOk = true;
    } else { clearTo(volH!, 0, 0, 0, 1); histOk = false; }

    const f = finalFor(v);
    if (!f) return false;
    gl.useProgram(f.p);
    bind(gl, f, 'uHdr', 0, hdr);
    bind(gl, f, 'uBloom', 1, bt);
    bind(gl, f, 'uRays', 2, rays!);
    bind(gl, f, 'uLut', 3, lutT);
    bind(gl, f, 'uVol', 4, volH!);
    if (f.u.uNeb) {
      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_3D, nebT[nk] || noise);
      gl.uniform1i(f.u.uNeb, 5);
    }
    bind(gl, f, 'uDirt', 6, dirtT);
    const B = v.band;
    gl.uniform4fv(f.u.uSat, v.sat);
    gl.uniform4fv(f.u.uView, v.view);
    gl.uniform4f(f.u.uMix, B.rays, B.hotW, B.coolW, v.shimmer);
    gl.uniform4fv(f.u.uBodyA, v.bodyA);
    gl.uniform4fv(f.u.uBodyB, v.bodyB);
    gl.uniform2fv(f.u.uBodyK, v.bodyK);
    if (v.ship) { gl.uniform4fv(f.u.uShip, v.ship); gl.uniform4fv(f.u.uShip2, v.ship2!); }
    if (v.dot) gl.uniform4fv(f.u.uDot, v.dot);
    gl.uniform4fv(f.u.uComp, v.comp ?? [0, 0, 0, 0]);
    gl.uniform4fv(f.u.uCrowd, v.crowd ?? [0, 0, 0, 0]);
    gl.uniform4fv(f.u.uGal, v.gal ?? [0, 0, 0, 0]);
    gl.uniform4fv(f.u.uComp2, v.comp2 ?? [0, 0, 0, 0]);
    gl.uniform2fv(f.u.uCompR, v.compR ?? [0, 0]);
    if (v.probe) { gl.uniform4fv(f.u.uProbe, v.probe); gl.uniform4fv(f.u.uProbe2, v.probe2!); }
    gl.uniform1f(f.u.uLens, v.lens);
    gl.uniform1f(f.u.uFull, v.full);
    gl.uniform1f(f.u.uVeilF, v.veil?.[0]! > 0 ? 1 : 0);
    gl.uniform1f(f.u.uPearlF, v.band.pearl ?? 0);
    gl.uniform4fv(f.u.uCam, v.cam);
    gl.uniform1f(f.u.uDeep, v.deep ?? 1);
    gl.uniform1f(f.u.uHelio, v.helio ?? 0);
    gl.uniform1f(f.u.uWarble, v.warble ?? 0);
    gl.uniform2fv(f.u.uSway, v.sway);
    gl.uniform2fv(f.u.uHoleF, v.holeF);
    gl.uniform4fv(f.u.uBow, v.bow);
    gl.uniform3fv(f.u.uBowC, v.bowC);
    gl.uniform1f(f.u.uPulse, v.pulse);
    gl.uniform1f(f.u.uFarK, v.farK ?? 1);
    gl.uniform1f(f.u.uDeepK, v.deepK ?? v.bow?.[2] ?? 1);
    gl.uniform4fv(f.u.uQuake, v.quake);
    gl.uniform4fv(f.u.uCme, v.cme);
    gl.uniform4fv(f.u.uCme2, v.cme2);
    gl.uniform1fv(f.u.uCmeW, v.cmeW);
    gl.uniform4fv(f.u.uSuper, v.sup);
    gl.uniform4fv(f.u.uPuff, v.puff);
    gl.uniform1f(f.u.uPuffW, v.puffW);
    gl.uniform4fv(f.u.uClump, v.clump);
    gl.uniform4fv(f.u.uClump2, v.clump2);
    gl.uniform4fv(f.u.uAcc, v.acc);
    gl.uniform4fv(f.u.uAcc2, v.acc2);
    gl.uniformMatrix3fv(f.u.uCamM, false, v.camM);
    gl.uniform4fv(f.u.uFilm, v.film);
    gl.uniform4fv(f.u.uFx1, v.fx1);
    gl.uniform4fv(f.u.uFx2, v.fx2);
    gl.uniform4fv(f.u.uFx3, v.fx3);
    gl.uniform4fv(f.u.uFx4, v.fx4);
    gl.uniform4fv(f.u.uFx5, v.fx5);
    gl.uniform1f(f.u.uHaze, Math.min(1, 0.4 + 0.6 * v.lens + 0.3 * v.band.dust));
    gl.uniform3fv(f.u.uHal, B.hal);
    gl.uniform3fv(f.u.uStreak, B.streak);
    gl.uniform2f(f.u.uRes, W, H);
    gl.uniform2fv(f.u.uC, v.centre);
    gl.uniform1f(f.u.uFrame, v.frameNo % 64);
    gl.uniform1f(f.u.uTime, v.time % 9600);
    gl.uniform1f(f.u.uExpo, B.expo);
    gl.uniform1f(f.u.uSc, v.sc);
    gl.uniform1f(f.u.uDpr, v.dpr);
    gl.uniform1f(f.u.uDip, v.dip ?? 1);
    gl.uniform1f(f.u.uRow, B.row);
    // v.post: blur, blend and the move map; with both off the final pass draws to the screen.
    // With both options at 0, main sends no post: no pass, no target, no program.
    if (!v.post && post) freePost();
    const pp = v.post ? postTargets() : null;
    tri(gl, pp ? pp.src : null, empty);
    if (!pp) return true;
    const PP = postProgs(), q = PP.post, prev = pp.h[pp.i], next = pp.h[1 - pp.i];
    gl.useProgram(q.p);
    bind(gl, q, 'uSrc', 0, pp.src);
    bind(gl, q, 'uPrev', 1, prev);
    gl.uniform4fv(q.u.uMv, v.post!.mv);
    gl.uniform1f(q.u.uBlur, v.post!.blur);
    // The first frame has no history to blend.
    gl.uniform1f(q.u.uBlend, pp.fresh ? 0 : v.post!.blend);
    tri(gl, next, empty);
    const c = PP.copy;
    gl.useProgram(c.p);
    bind(gl, c, 'uSrc', 0, next);
    tri(gl, null, empty);
    pp.i = 1 - pp.i;
    pp.fresh = false;
  }
  // The first star's sky and final versions link before the first frame, so the intro never lifts on black.
  while (!gl.isContextLost() && (!skyReady(first) || !finalReady(firstFinal) || !finalReady(baseFinal))) await nextFrame();
  step();
  return { resize, frame, data, warm, ready: () => skyReady(first) && finalReady(firstFinal) };
}

// Replace one shader block without changing the live scene source.
function portraitBlock(source: string, signature: string, body: string) {
  const start = source.indexOf(signature);
  if (start < 0) throw new Error(`Missing portrait shader block: ${signature}`);
  const open = source.indexOf('{', start);
  let end = open + 1, depth = 1;
  for (; end < source.length && depth; end++) {
    if (source[end] === '{') depth++;
    if (source[end] === '}') depth--;
  }
  if (depth) throw new Error('Unclosed portrait shader block');
  return source.slice(0, open + 1) + body + source.slice(end - 1);
}

export function scenePortraitSky(on: Set<string>) {
  let source = skySource(on);
  source = portraitBlock(source, '} else {\n    float h = r - R;', ' hot = 0.0; cool = 0.0; ');
  source = source.replace('return vec4(hot, cool, st.x, st.y / max(st.x, 1e-6));', 'return vec4(hot, cool, 1.0 - tr, gone);');
  source = source.replace('o = vec4(max(hot, 0.0), max(cool, 0.0), 0.0, 1.0)', `
  float cover = clamp((R - r) / max(fwidth(r), 0.0001) + 0.5, 0.0, 1.0);
  if (uPair.w > 0.0) {
    vec2 c2 = uPair.xy * R;
    c2 -= tAx * dot(c2, tAx) * tide / (1.0 + tide);
    float r2 = length(P - c2), Rt = R * uPair2.x;
    float h = clamp(0.5 + 0.5 * (r2 - r) / (1.1 * R), 0.0, 1.0);
    float d = mix(r2 - Rt, r - R, h) - 1.1 * R * h * (1.0 - h);
    cover = max(cover, max(step(r2, Rt), uPair2.y * step(d, 0.0)));
  }
  float solid = cover;
  cover = max(cover, 1.0 - exp(-max(hot + cool, 0.0)));
  o = vec4(max(hot, 0.0), max(cool, 0.0), cover, solid)`);
  source = source.replace('float L = uJet *', 'float L = (1.0 - smoothstep(16.0, 32.0, d)) * uJet *');
  source = source.replace('float d = env * puff * strata', 'float d = (1.0 - smoothstep(CB1 * 0.7, CB1, r)) * env * puff * strata');
  source = source.replace('sig *= 1.0 - 0.75', 'sig *= 1.0 - smoothstep(6.0, 9.0, x);\n    sig *= 1.0 - 0.75');
  source = source.replace('float knots = 0.35 + 1.6', 'jet *= 1.0 - smoothstep(3.5, 7.5, d);\n    float knots = 0.35 + 1.6');
  return source;
}

export function scenePortraitFinal(kind: number) {
  let source = FINAL.replace('/*BOW_DEFINE*/', `#define BOW_KIND ${kind}`);
  source = portraitBlock(source, 'vec3 starfield(vec2 fc)', ' return vec3(0.0); ');
  source = portraitBlock(source, 'vec3 deepField(vec2 b, float k, vec3 ctr)', ' return vec3(0.0); ');
  source = portraitBlock(source, 'vec3 ophStars(vec2 sky, float pw)', ' return vec3(0.0); ');
  const cluster = source.indexOf('  // The cluster in front, gold:');
  const halo = source.indexOf('    col += gold * 0.16 * exp(-tl', cluster);
  const afterField = source.indexOf('  // A far galaxy has no point of light.', halo);
  if (cluster < 0 || halo < 0 || afterField < 0) throw new Error('Lens portrait boundary is missing');
  source = source.slice(0, cluster) + source.slice(afterField);
  return portraitBlock(source, 'void main()', `
    vec2 P = uView.xy + (vUv * 2.0 - 1.0) * uView.zw;
    vec4 surface = texture(uHdr, vUv), volume = texture(uVol, vUv);
    vec2 light = surface.rg * vec2(uMix.y, uMix.z) * volume.a;
    light += vec2(volume.r + volume.b, volume.r * 0.15 + volume.g);
#if BOW_KIND == 2
    light = vec2(0.0);
    surface = vec4(0.0);
    volume = vec4(0.0, 0.0, 0.0, 1.0);
#else
    if (uHoleF.x < 0.5) light += texture(uBloom, vUv).rg * vec2(uMix.y, uMix.z) * 0.3;
#endif
    vec3 colour = grade(max(light, 0.0));
    if (uHoleF.x < 0.5) {
      float lum = dot(colour, vec3(0.3, 0.55, 0.15));
      colour = mix(colour, vec3(1.0, 0.98, 0.94), smoothstep(0.75, 1.02, lum) * 0.35);
    }
    float cover = max(surface.b, 1.0 - volume.a);
#if BOW_KIND >= 0
    if (uBow.x > 0.0) colour += max(runaway(P), 0.0);
#endif
    colour = clamp(colour, 0.0, 1.0);
    float emission = max(max(colour.r, colour.g), colour.b);
    float feather = smoothstep(0.0, 0.12, emission);
    cover = clamp(max(surface.a, uHoleF.x > 0.5 ? emission : max(cover, emission)), 0.0, 1.0);
    float alpha = max(surface.a, cover * feather);
    o = vec4(cover > 0.00001 ? colour / cover : vec3(0.0), alpha);
  `);
}
