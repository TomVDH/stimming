import type { BufferGeometry } from 'three';
import { PART_KEYS, SetBuild, face, merge, skids, legs, type Ear, type PartKey } from './parts.ts';
import type { TvKind } from './kind.ts';
import { classic } from './classic.ts';
import { portable } from './portable.ts';
import { wide } from './wide.ts';
import { orb } from './orb.ts';
import { cube } from './cube.ts';
import { cabinet } from './cabinet.ts';
import { TRIALS } from './trials/index.ts';
import type { Vec3 } from '../../util.ts';

/* ---------- the sets: cheerful little televisions ---------- */
export const KINDS = { classic, portable, wide, orb, cube, cabinet } satisfies Record<string, TvKind>;
// Every kind the toy can build: the tree's own, then the trials.
export const ALL_KINDS: Record<string, TvKind> = { ...KINDS, ...TRIALS };
// The tall trials stay off the tree for now (Tom, 2026-12-06).
export const TALL = ['tower', 'radio', 'arch', 'deck', 'tripod', 'cart', 'doors'];
// The tree deals its sets from this pool.
export const TREE_POOL = Object.keys(ALL_KINDS).filter(k => !TALL.includes(k));

// A set hangs from a branch, or sits in a fork (branch -1).
export interface HangDef { b: number; t: number; L: number; kind: string; s: number; yaw: number }
export interface SeatDef { b: -1; seat: Vec3; wedge?: [number, number]; roll?: number; w: number; al: number; kind: string; s: number; yaw: number }
export type SetDef = HangDef | SeatDef;
export const isHang = (def: SetDef): def is HangDef => def.b >= 0;

// What a built set gives the scene: merged parts, the screen and its anchor points.
export interface SetInfo {
  geo: Partial<Record<PartKey, BufferGeometry>>;
  screen: BufferGeometry;
  ears: Ear[] | null;
  w: number; h: number; d: number; attach: number; low: number;
  sw: number; sh: number; sx: number; sy: number; sz: number;
  // A collision capsule runs along the set's width.
  hx: number; rc: number;
}

// The def names its kind; the viewer can pass a kind in by itself.
export function buildSet(def: SetDef, kind: TvKind = ALL_KINDS[def.kind]): SetInfo {
  const b = new SetBuild(kind.spec, def.s);
  kind.body(b);
  const screen = face(b);
  kind.top(b);
  kind.details?.(b);
  const wedged = 'wedge' in def && !!def.wedge;
  if (kind.legs && !wedged) legs(b);
  else if (def.b < 0 && !wedged && !kind.stand) skids(b);
  const geo: Partial<Record<PartKey, BufferGeometry>> = {};
  for (const k of PART_KEYS) if (b.parts[k].length) geo[k] = merge(b.parts[k], k === 'cloth' ? ['uv'] : []);
  const { w, h, d } = b;
  return {
    geo, screen, ears: b.ears, w, h, d, attach: b.attach, low: b.low,
    sw: b.sw, sh: b.sh, sx: b.sx, sy: b.sy, sz: b.sz,
    hx: kind.round ? 0 : Math.max(0, w / 2 - h * 0.45), rc: kind.round ? w * 0.48 : h * 0.48,
  };
}
