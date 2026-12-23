import type * as THREE_NS from 'three';
import { type Piece, type TipSpec, type Vec3 } from './values.ts';
export type Vec2 = [number, number];
export interface SoapBase {
  name: string; hard: number; a: Vec3; sub: Vec3; rough: number; spec: number; sheen: number;
  trans: number; wrap: number; chalk: number; ink: Vec3;
  glass?: number; wax?: number; glow?: number; clear?: number;
}
export type SoapSpeck = { speck?: undefined; sp?: undefined } | { speck: Vec2; sp: Vec3 };
export type SoapSpec = ((SoapBase & { mode: 0; b?: Vec3; c?: Vec3 }) | (SoapBase & { mode: 1 | 2; b: Vec3; c: Vec3 })) & SoapSpeck;
export interface Box3I { lo: Vec3; hi: Vec3; }
export interface LaunchField { nx: number; ny: number; nz: number; push: number; wx: number; wy: number; wz: number; fx: number; fy: number; fz: number; tip?: TipSpec; }
export interface Shaving {
  mesh: THREE_NS.Mesh; geo: THREE_NS.BufferGeometry; dir: number;
  T: Vec3; N: Vec3; W: Vec3; Tl: Vec3; Nl: Vec3; Wl: Vec3; O: Vec3; Or: Vec3;
  L: number; Lmax: number; R: number; Wd: number; th: number; cup: number; drift: number;
  seed: number; side: number; growing: boolean; rest: boolean; fade: number; calm: number;
  cx: number; cy: number; Rout: number;
  v?: THREE_NS.Vector3; axis?: THREE_NS.Vector3; ang?: number; w?: number; reach?: number;
  blow?: boolean; gk?: number;
}
export interface StageRay { o: Vec3; d: Vec3; }
export interface VoxelHit { a: number; sg: number; F: number; t: number; }
export interface StrokeFront { ray: StageRay | null; x: number; y: number; pc: Piece; a: number; }
export interface StrokePress { rings: number[][][]; x: number; y: number; t0: number; }
export interface StrokeBase {
  pc: Piece; box: Box3I; outside: boolean; a: number; sg: number; F: number; t: number; p: number; c: number;
  lo: number; hi: number; s: number; s0: number; smin: number; smax: number;
  pts: Vec3[]; ray: StageRay | null; cols: Uint8Array; worn: Uint8Array; surf: Int8Array;
  done: boolean; dead: boolean; mode: string; shave: Shaving | null; gap: number;
  moved: number; speed: number; dirT: number; id: number; front: StrokeFront | null; born: number;
  deep: boolean; cut: number; cutAny?: boolean; held?: boolean;
}
export interface UserStroke extends StrokeBase { kind: 'user'; press?: StrokePress | null; }
export interface AutoStroke extends StrokeBase { kind: 'auto'; press?: undefined; from?: number; to?: number; t0?: number; dur?: number; }
export interface PeekStroke extends StrokeBase { kind: 'peek'; press?: undefined; }
export type Stroke = UserStroke | AutoStroke | PeekStroke;
export type PlanStep = ['top' | 'front', number, number, number] | ['press'];
export interface PressState {
  rings: number[][][]; mode: 'tap' | 'hold' | 'auto'; ring: number; next: number;
  go: boolean; goAt: number; sched: boolean; held: Piece[]; center: Vec3 | null; rung: number;
}
export interface PreviewCfg { pc: Piece; a: number; sg: number; F: number; t: number; p: number; c: number; thru: boolean; faint: boolean; }
export interface HoverState { pc: Piece; a: number; sg: number; F: number; q: Vec3; }
export interface SweepState { t0: number; old: THREE_NS.Group | null; mats: THREE_NS.Material[]; dur: number; inAt: number; }
export interface GustState { t0: number; }
