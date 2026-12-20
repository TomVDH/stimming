// The frame's data and the tables both draw paths shared; only the WebGPU path is left (Tom, 2026-12-20).
import type { StarSpec } from './sun.ts';

// The swirl's copies of each particle.
export const SWIRL_COPIES = 6;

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
// What main.ts asks of a renderer.
export interface Renderer {
  resize(w: number, h: number, shift?: number, hs?: number): void;
  frame(v: RenderFrame): void;
  data: Float32Array;
  warm(...a: unknown[]): unknown;
  ready(): boolean;
}

/* ---------- colour ramps: two per star, hot then cool ---------- */
// Each stop is an sRGB colour and its place on the tone axis.
export const LUTS: [string, number][][] = [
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
export const LUT_W = 256;
export function lutPixels() {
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

// No flare: the hot spot's uniform when it is off.
export const SKY_FEATURES: [string, string, (v: RenderFrame) => boolean, (B: StarSpec) => boolean][] = [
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
// The features a star's data turns on.
export const starOn: (B: StarSpec) => Set<string> = B => new Set(SKY_FEATURES.filter(f => f[3](B)).map(f => f[0]));

// The volume noise's size on each side.
export const NOISE_N = 64;
// A tiling value-noise volume, smoothed once so its cells do not show.
export function noiseVolume(n: number) {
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
