export type Vec2 = [number, number];
export type Vec3 = [number, number, number];
export type Vec4 = [number, number, number, number];
export type GlassKind = 'annealed' | 'tempered' | 'laminated' | 'armored' | 'reeded' | 'dichroic' | 'shuttle' | 'stained' | 'rice' | 'ice' | 'obsidian' | 'mirror' | 'molten' | 'crystal' | 'gold';
export type BreakMode = 'annealed' | 'tempered' | 'laminated' | 'armored' | 'rice';
export type ToolKind = 'hammer' | 'gun' | 'brick' | 'fork' | 'ball' | 'trace' | 'cut' | 'magnet' | 'brush';
export type RadialPt = [number, number, number, number];
export type Branch = [number, number, number, number, number];
export interface WebInfo { x: number; y: number; end: number; ticks: number[]; rNext: number; }
export interface Body {
  p: Vec3; q: Vec4; v: Vec3; w: Vec3; im: number; ii: Vec3;
  cp: Float32Array; poly: number[]; size: number; cx: number; cy: number; edge: boolean;
  iw: Float64Array; rel: number; hit: number; still: number; lain: number; sleep: boolean;
  hang?: boolean; brick?: false; layer: number; sweep?: number;
}
export interface BrickBody {
  p: Vec3; q: Vec4; v: Vec3; w: Vec3; im: number; ii: Vec3;
  cp: Float32Array; size: number; iw: Float64Array; rel: number; hit: number; still: number; lain: number; sleep: boolean;
  brick: true; flying: boolean; t: number; acc: number; steps: number; trk: Float32Array[]; ri: number; rr: number; power?: number;
}
export interface Contact { rx: number; ry: number; rz: number; nx: number; ny: number; nz: number; d: number; kn: number; kt: number; tgt: number; jn: number; jx: number; jy: number; jz: number; }
export interface SimState { t: number; acc: number; steps: number; active: boolean; }
export interface HeightField { nx: number; nz: number; h: Float32Array; }
export interface PendingShatter { at: number; x: number; y: number; push?: number; stage?: number; polys?: number[][]; drop?: number; }
export type RewindState = { phase: 'A'; s: number; t: number; rate: number } | { phase: 'B'; rate: number; c0: number } | { phase: 'fade'; t: number };
export interface BulgeState { x: number; y: number; k: number; web: WebInfo; acc: number; pops: number; }
export interface FlashState { t0: number; x: number; y: number; z: number; s: number; }
export interface UseState { at: { x: number; y: number }; t0: number; wind?: boolean; }
export interface LookSpec { face: Vec3; side: Vec3; abs: Vec3; quench: number; hold: string; armor?: number; reed?: number; dich?: number; craze?: boolean; stain?: number; rice?: number; }
/* ---------- pendulum ---------- */
export interface Swing {x:number;y:number;angle:number;speed:number;released:boolean;hit:boolean}
