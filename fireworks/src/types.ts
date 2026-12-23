import * as THREE from 'three';
export type Vec = THREE.Vector3;
export type ShellFunction = (pos: Vec, t0: number, cal: number, s: number) => [number, number];
export type Cue = [number, number, number, string, number, string, string];
export interface Uniforms {
  [uniform: string]: THREE.IUniform;
  uL: { value: THREE.Vector4[] };
  uLC: { value: THREE.Vector3[] };
  uLN: { value: number };
  uCool: { value: THREE.Vector3 };
  uHaze: { value: number };
  uHazeH: { value: number };
  uMist: { value: THREE.Vector2 };
  uTime: { value: number };
  uCloud: { value: THREE.Vector4 };
  uCloudO: { value: THREE.Vector2 };
  uDome: { value: THREE.Vector3 };
  uDomeC: { value: THREE.Vector3 };
  uMoon: { value: THREE.Vector4 };
}
export interface StoredLight { pos: Vec; col: number[]; t0: number; k: number; flick: boolean; seed: number }
export interface LiveLight { pos: Vec; col: number[]; I: number; eye: number; st: number; gh: number; wide?: boolean }
export interface Press { id: number; x: number; y: number; at: number; ndc: THREE.Vector2; charge: number; seed: Vec | null; moved: boolean; step: number; pulse: number }
export interface Fuse { n: AudioBufferSourceNode; bp: BiquadFilterNode; g: GainNode }
export interface Shower { t0: number }
export interface Bolt { pos: Vec; t0: number; pulses: [number, number][]; end: number }
export interface Show { t0: number; cues: Cue[]; i: number; crown?: number; end?: number }
export interface Orb { pos: Vec; size: number; color: number[]; k: number }
export interface DotSet { pos: number[]; col: number[]; k: number[]; str: number[] }
export interface ZzFxModule { ZZFX: { audioContext?: { close?: () => Promise<void> }; buildSamples: (...params: number[]) => number[]; sampleRate: number } }
/* ---------- places ---------- */
// Each place builds once, on first use, into its own group.
export interface PlaceData { group: THREE.Group; fires: Vec[]; tex: THREE.DataTexture }
// Look keys a shared devrows module drives, by the module's root.
// A scale converts the module's unit to the toy's.
export interface FxBase { mod: 'flare' | 'glow' | 'grade' | 'clouds' | 'sky'; map: Record<string, string>; range?: Record<string, [number, number, number]>; scale?: Record<string, number> }
export interface FxMod extends FxBase { vals: Record<string, number> }
