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

/** Reads a pack from tools/bakedlight, after gzip. */
export function readPack(raw: ArrayBuffer): PackData {
  const bad = (why: string) => new Error(`Baked light: ${why}.`);
  if (raw.byteLength < 4) throw bad('the pack is empty');
  const size = new DataView(raw).getUint32(0, true);
  if (4 + size > raw.byteLength) throw bad('this is no pack');
  const head: PackHead = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, size)));
  const { verts: n, index, lo, hi, groups, peak } = head, k = groups?.length ?? 0;
  if (!k || k > MOST_GROUPS || peak.length !== k) throw bad(`a pack holds 1 to ${MOST_GROUPS} light groups`);
  let at = 4 + size;
  if (raw.byteLength !== at + index * 4 + n * (9 + k + 1)) throw bad('the pack has the wrong length');
  const order = new Uint32Array(raw, at, index); at += index * 4;
  const place = new Uint16Array(raw, at, n * 3); at += n * 6;
  const way = new Int8Array(raw, at, n * 3); at += n * 3;
  const rest = new Uint8Array(raw, at, n * (k + 1));
  const position = new Float32Array(n * 3), normal = new Float32Array(n * 3), light = new Uint8Array(n * k), surface = new Uint8Array(n);
  for (let i = 0; i < n * 3; i++) {
    position[i] = lo[i % 3] + place[i] / 65535 * (hi[i % 3] - lo[i % 3]);
    normal[i] = way[i] / 127;
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < k; j++) light[i * k + j] = rest[i * (k + 1) + j];
    surface[i] = rest[i * (k + 1) + k];
  }
  return { head, index: order, position, normal, light, surface };
}
