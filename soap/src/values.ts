import type * as THREE_NS from 'three';
export type Vec3 = [number, number, number];
export type Quat = [number, number, number, number];
export interface TipSpec { foot: Vec3; axis: Vec3; hc: number; d: number; k2: number; tall: number; w: number; }
export interface TipState extends TipSpec { th: number; bounced: boolean; }
export interface HeldState { ring: number; base: Vec3 | null; sink: number; to: number; t: number; at: number; chip: boolean; }
export interface Piece {
  id: number; cells: number[]; mesh: THREE_NS.Mesh | null;
  start: number; n: number; ncell: number;
  q: Quat; c0: Vec3; c: Vec3;
  awake: boolean; dead: boolean; still: number; age: number; impact: number; snd: number;
  frozen?: boolean; held?: HeldState | null; kin?: TipState | null; release?: boolean; soft?: boolean;
  slow?: boolean; wind?: number; blow?: boolean; gk?: number; lc?: Vec3 | null; lq?: Quat | null; pops?: number;
}
export const TAU = Math.PI * 2, D2R = Math.PI / 180;
/* ---------- the bar: a grid of soap cells ---------- */
// One cell is two thirds of a world unit, about four millimetres.
// The stage group scales cells to the world.
export const K = 2 / 3;
export const NX = 24, NY = 12, NZ = 15, NC = NX * NY * NZ, SY = NX, SZ = NX * NY;
export const OX = NX / 2, OZ = NZ / 2;
// A score is a fixed two cells deep; only a slice cuts through.
export const SCORE = 2;
