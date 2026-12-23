import * as THREE from 'three';
export type Vec3 = [number, number, number];
export interface BreadSpec {
  finish: string;
  finishes?: string[];
  bite: [number, number];
  cutsAt: [number, number, number];
  gates?: number[];
  hot?: boolean;
  alive?: boolean;
  party?: boolean;
  icy?: boolean;
  jelly?: boolean;
  balloon?: boolean;
  ghost?: boolean;
  heavy?: boolean;
  sparky?: boolean;
  clock?: boolean;
  moss?: boolean;
  spongy?: boolean;
  magnet?: boolean;
  rice?: boolean;
  drop?: number;
  [k: string]: unknown;
}
export interface SpecialSpec {
  weight: number;
  finish: string;
  flyIn?: boolean;
  orbitIn?: boolean;
  westernIn?: boolean;
  ufoIn?: boolean;
  pigeonsIn?: boolean;
  bitIn?: boolean;
  clawIn?: boolean;
  risenIn?: boolean;
  magicIn?: boolean;
  ringIn?: boolean;
  stare?: boolean;
  cards?: boolean;
  move?: number;
  scene?: string;
  cutting?: string;
  toBag?: string;
  inBag?: string;
  wrap?: string;
  arena?: boolean;
  limelight?: boolean;
  night?: boolean;
  pixel?: boolean;
  sepia?: boolean;
  [k: string]: unknown;
}
export interface ShotSpec {
  from: Vec3; to: Vec3; at: Vec3; fov: number; roll: number; shake: number;
  calm?: boolean; rel?: boolean; ground?: Vec3; streak?: number; scroll?: number;
  stars?: boolean; trail?: boolean; follow?: boolean;
  ride?: [number, number, number, number, number, number];
  watch?: boolean; knob?: boolean; whip?: [Vec3, Vec3];
  twist?: boolean; spin?: boolean; dock?: boolean; zoom?: [number, number]; turn?: number;
}
export interface Sparks {
  im: THREE.InstancedMesh; n: number; head: number; live: number;
  p: Float32Array; v: Float32Array; life: Float32Array;
}
export interface Crumbs {
  im: THREE.InstancedMesh; n: number; head: number; air: number; sweep: number;
  p: Float32Array; v: Float32Array; s: Float32Array; on: Uint8Array; spin: Float32Array;
}
export interface WorkBit {
  m: THREE.Mesh; v: THREE.Vector3; w: THREE.Vector3; on: number; r: number;
  to?: THREE.Vector3; wait?: number; sp?: number;
}
export interface Bird {
  g: THREE.Group; wings: THREE.Group[]; folds: THREE.Group[]; legs: THREE.Group[];
  ph: number; off: THREE.Vector3; perch: THREE.Vector3; away: THREE.Vector3;
}
export interface PlaceFn { (): void; flat?: number; }
export interface StepFn { (dt: number): boolean; a?: number; owed?: number; modeWas?: string; bite?: number; }
export interface TraitFn {
  (k: 'move'): number;
  (k: 'finish' | 'scene' | 'cutting' | 'toBag' | 'inBag' | 'wrap'): string;
  (k: string): boolean;
}
