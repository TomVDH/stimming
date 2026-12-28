// The front of Baked light: the knobs of bakedlight-tsl.ts and the reader of its pack, and no renderer.
import type { FxSpec } from './fx-spec.js';

const D = { gain: 1, relief: 1, bounce: 0.3 };
export const BAKEDLIGHT_FX = {
  id: 'bakedlight', role: 'effect', group: 'Baked light', defaults: D,
  takes: { lamps: 'take(): the lamp groups', ambient: 'take(): the sky group' },
  partners: ['screenlight'],
  neutral: { gain: 0, relief: 0, bounce: 0 },
  units: { gain: [1, '×', 2], relief: [1, '×', 2], bounce: [100, ' %', 0] },
  rows: [
    ['gain', 'Intensity', 0, 2, 0.01, D.gain, 'Level of all the baked light. 0 is dark.'],
    ['relief', 'Relief', 0, 2, 0.01, D.relief, 'How much bumps catch each light. 0 is flat.'],
    ['bounce', 'Bounce share', 0, 1, 0.01, D.bounce, 'How much the surface adds to the bounced light on screen.'],
  ],
  sections: [['Light', ['gain', 'relief']], ['Bounce', ['bounce']]],
  // One file draws on both backends.
  backends: { webgl2: 'bakedlight-tsl.js', webgpu: 'bakedlight-tsl.js' },
} as const satisfies FxSpec;
export type BakedLightValues = { -readonly [K in keyof typeof D]: number };

/** The place of one group in a sheet: left, foot, width and height, 0 to 1. */
export type Tile = readonly [x: number, y: number, w: number, h: number];
/** The first part of a pack. A toy adds fields of its own. */
export interface PackHead {
  form: number;
  verts: number; index: number;
  /** The corners of the box that holds each vertex, in metres. */
  lo: readonly number[]; hi: readonly number[];
  /** The names of the light groups, in order. */
  groups: readonly string[];
  /** The brightest value of each group. */
  peak: readonly number[];
  /** The image with the light of a flat wall: one tile and one peak for each group. */
  sheet?: { tiles: readonly Tile[]; peak: readonly number[] };
  [more: string]: unknown;
}
export interface PackData {
  head: PackHead;
  index: Uint32Array; position: Float32Array; normal: Float32Array;
  /** Each group's share at each vertex, as the square root of value / peak, 0 to 255. */
  light: Uint8Array;
  /** Each vertex's surface: a number that the toy reads. */
  surface: Uint8Array;
}
/** The most light groups in one pack: two vertex attributes hold them. */
export const MOST_GROUPS = 8;
/** The form of the pack that this file reads and tools/bakedlight/kit.py writes. */
const FORM = 2;

/**
 * Reads a pack from tools/bakedlight, after gzip.
 * Bytes of one kind lie together, each as its difference from the one before: gzip then finds more to fold.
 */
export function readPack(raw: ArrayBuffer): PackData {
  const bad = (why: string) => new Error(`Baked light: ${why}.`);
  if (raw.byteLength < 4) throw bad('the pack is empty');
  const size = new DataView(raw).getUint32(0, true);
  if (4 + size > raw.byteLength) throw bad('this is no pack');
  const head: PackHead = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, size)));
  const { verts: n, index: m, lo, hi, groups, peak } = head, k = groups?.length ?? 0;
  if (head.form !== FORM) throw bad(`the pack has form ${head.form ?? 1}, not ${FORM}`);
  if (!k || k > MOST_GROUPS || peak.length !== k) throw bad(`a pack holds 1 to ${MOST_GROUPS} light groups`);
  if (raw.byteLength !== 4 + size + m * 3 + n * (9 + k + 1)) throw bad('the pack has the wrong length');
  const b = new Uint8Array(raw, 4 + size), index = new Uint32Array(m);
  // 0 is a new point. Another number says how far back a known point lies.
  for (let i = 0, next = 0; i < m; i++) {
    const back = b[i] | b[m + i] << 8 | b[2 * m + i] << 16;
    index[i] = back ? next - back : next++;
  }
  let at = m * 3;
  const position = new Float32Array(n * 3), normal = new Float32Array(n * 3), light = new Uint8Array(n * k), surface = new Uint8Array(n);
  for (let c = 0; c < 3; c++, at += n * 2) {
    const wide = hi[c] - lo[c];
    for (let i = 0, v = 0; i < n; i++) {
      const step = b[at + i] | b[at + n + i] << 8;
      // The lowest bit holds the sign.
      v = v + (step >> 1 ^ -(step & 1)) & 65535;
      position[i * 3 + c] = lo[c] + v / 65535 * wide;
    }
  }
  /** One column of bytes, as sums of its differences. */
  const column = (put: (i: number, v: number) => void) => {
    for (let i = 0, v = 0; i < n; i++) put(i, v = v + b[at + i] & 255);
    at += n;
  };
  for (let c = 0; c < 3; c++) column((i, v) => { normal[i * 3 + c] = (v << 24 >> 24) / 127; });
  for (let g = 0; g < k; g++) column((i, v) => { light[i * k + g] = v; });
  column((i, v) => { surface[i] = v; });
  return { head, index, position, normal, light, surface };
}
