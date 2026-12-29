export type Vec2 = [number, number];
export type Vec3 = [number, number, number];
export type NoteTuple = [number, number, number, number];
export interface Shape { loop: Float32Array; perim: number; off: Vec2; flat: boolean; grow0: number; }
export interface Knot { a: number; b: number; }
export interface Voice { src: AudioBufferSourceNode; gain: GainNode; pitch: number; }
export interface Chain { ac: AudioContext; in: BiquadFilterNode; duck: GainNode; }
export type SynthKind = 'saws' | 'smooth' | 'rhodes' | 'scifi' | 'bit' | 'square' | 'saw8' | 'sine8' | 'tri' | 'fart' | 'bass' | 'strings' | 'wah' | 'vibe' | 'xylo' | 'steel' | 'kick' | 'tom' | 'clap' | 'hat' | 'open' | 'snare';
export type SampleFullSpec = ['sample', number, number, number, number?, Record<number, number>?, Record<number, number>?];
export type FullSpec = SampleFullSpec | [SynthKind, number];
export interface PartSpec {
  tracks: string[]; tone?: string; drum?: string; env: string; decay?: number; lv?: number; lag?: number;
  keys?: number[]; skip?: number[]; range?: [number, number]; sweep?: [number, number, number]; poly?: number;
}
export interface PartWithNotes extends PartSpec { notes: NoteTuple[]; }
export interface SongArt { rows: string[]; at: number; hold: number; }
export interface SongSpec {
  url: string; mp3?: string; kit?: string; velDiv?: number; off?: number; octUp?: number; snap?: boolean;
  drop?: string[]; from?: number; loop?: [number, number]; startFull?: boolean; mainVol?: number;
  title: string; artist: string; aside?: string; art?: SongArt; year: number | string; label: string;
  main: PartSpec; pos?: Vec2[]; parts: PartSpec[]; full?: Record<string, FullSpec>;
}
export interface LoadedSong {
  dur: number; n: number; parts: PartWithNotes[];
  all: { t: number; e: number; k: number; v: number; tr: string }[];
  trackPart: Record<string, number>; kit?: string; pos: Vec2[]; title: string; artist: string;
  aside?: string; art?: SongArt; year: number | string; label: string; full?: Record<string, FullSpec>;
  mp3?: string; startFull?: boolean; off?: number; main: PartWithNotes;
}
export interface PartSlot { note: NoteTuple | null; f: number; target: number; a: number; ph: number; ph2: number; vel: number; h?: Vec3; }
export interface PartState {
  p: PartWithNotes; q: number; act: NoteTuple[]; minEnd: number; lv: number; kD: number; kS: number;
  noise: number; lx: number; ly: number; H: number[]; norm: number; slots: PartSlot[];
  x: number; y: number; isMain?: boolean; spin?: number;
}
export interface TapeChunk {
  L: Float32Array<ArrayBuffer>; R: Float32Array<ArrayBuffer>; AL: Float32Array<ArrayBuffer>; AR: Float32Array<ArrayBuffer>;
  M: [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>][]; K: Uint8Array[]; rate: number; played?: AudioContext | null;
}
export interface FullChunk { AL?: Float32Array<ArrayBuffer>; AR?: Float32Array<ArrayBuffer>; rate?: number; played?: AudioContext | null; }
export interface TapeWork {
  i: number; L: Float32Array<ArrayBuffer>; R: Float32Array<ArrayBuffer>; AL: Float32Array<ArrayBuffer>; AR: Float32Array<ArrayBuffer>;
  M: [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>][]; K: Uint8Array[];
}
export interface TapeBus { ac: AudioContext; scope: GainNode; mix: GainNode; sNorm: GainNode; mNorm: GainNode; }
export interface TapeLive { on: boolean; t: number; last: number; }
export interface Tape {
  id: string; t0: number; fullOn: boolean; mainVol: number; mainVolT?: number; next: number; lastC: number;
  work: TapeWork | null; chunks: Map<number, TapeChunk>; srcs: Set<AudioBufferSourceNode>;
  anchor: { ac: AudioContext; a0: number } | null; prev: Vec2 | null; mprev: (Vec2 | undefined)[];
  mpk: number[]; mg: number[]; mlit: number[]; live: (TapeLive | undefined)[]; lastRead: string[];
  full: Map<number, FullChunk>; bus: TapeBus | null; vol: number[]; volT: number[]; rate: number;
  wasMuted?: boolean | null; song?: LoadedSong; k?: { A: number; R: number; K: number };
  main?: PartState; mainK?: number; mainPk?: number; parts?: PartState[];
  loud?: Record<string, number>; norm?: Record<string, number>; mg0?: GainNode; pg?: GainNode[];
  solo?: { f: number; mix: number[] } | null;
  quiet?: string; reads?: string[]; hover?: number; volTimer?: ReturnType<typeof setTimeout>;
}
export type Trace = { kind: 'pen'; s: Shape; perim: number; born: number; dieAt: number } | { kind: 'knot'; a: number; b: number; perim: number; born: number; dieAt: number };
export interface Prog { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null>; }
export interface Target { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number; }
