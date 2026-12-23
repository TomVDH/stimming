import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { type Vec2, type Vec3 } from './values.ts';
export type Vec4 = [number, number, number, number];
export interface PathPoint { x: number; z: number }
export interface History extends PathPoint { t: number; ph: number; face: number }
export interface Smoke { period: number; draw: number; ph0: number; clock: number; exhaleIn: number; tick?: number }
export interface QueueSpot extends PathPoint { who: Person | null }
export interface RackSlot extends PathPoint { bike: Person | null }
export interface ParkSpot extends PathPoint { park: number }
export interface Person {
  kind: number; x: number; z: number; y: number; face: number; ph: number; gait: number;
  path: PathPoint[]; speed: number; state: string; t: number; hold: number; ember: number;
  hist: History[]; alpha: number; gone: boolean; umb: boolean; build: number; seed: number; walkPose: number;
  task?: string; standPose?: number; smk?: Smoke | null; spot?: QueueSpot; ride?: number;
  slot?: RackSlot | null; pk?: ParkSpot; left?: boolean; owner?: Person; hangT?: number;
  smokes?: boolean; box?: Person; can?: Person; trolley?: Person; kicker?: Person; run?: boolean;
  couple?: boolean; staffer?: Person; youth?: boolean; gang?: boolean; vmax?: number;
  dud?: boolean; wheelie?: boolean; thing?: number; role?: string; partner?: Person;
  delay?: number; wh?: number; tx?: number; accel?: number; fleeHold?: number;
  started?: boolean; shiftT?: number; swapT?: number; scale?: number; sx?: number; sz?: number;
  parked?: Person;
}
export interface Sitter { x: number; seat: number; up: number; a: number; state: string; t: number; lean: number; ph: number }
export interface LateWindow { x: number; y: number; z: number; tv: boolean; on: boolean; k: number; tall?: boolean }
export interface Press {
  id: number; x: number; y: number; at: number; drag: boolean; hold: boolean; hit: boolean;
  yaw: number; pitch: number; timer?: number;
}
export interface OrderRun { w: Well; sauce: string; rest: number; shook: boolean; tick?: number }
export interface Well {
  x: number; crown: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>; g: THREE.Group;
  fries: THREE.Group; friesMat: THREE.ShaderMaterial;
  boil: number; foam: number; fry: number; stage: number; inOil: boolean; t: number;
  y: number; vy: number; shake: number; dip: number; steamAcc?: number;
}
export interface Materials {
  paint: THREE.ShaderMaterial; trim: THREE.ShaderMaterial; plinth: THREE.ShaderMaterial;
  steelOut: THREE.ShaderMaterial; awning: THREE.ShaderMaterial; inWall: THREE.ShaderMaterial;
  inPlain: THREE.ShaderMaterial; steel: THREE.ShaderMaterial; dark: THREE.ShaderMaterial;
  gable: THREE.ShaderMaterial; cooler: THREE.MeshBasicMaterial;
  village: THREE.ShaderMaterial; menu: THREE.ShaderMaterial;
}
export interface WeatherSpec { n: number; fall: number; wet: number; haze: number; dens: number }
export interface Engine { o: OscillatorNode; o2: OscillatorNode; e: GainNode; pn: StereoPannerNode; tyre: AudioBufferSourceNode; base: number; px: number; bike: boolean }
export interface Act {
  order(): void; sign(v: string): void; sauce(v: string): void; drop(): void; shake(): void;
  fill(): void; neon(v: string): void; tilt(v: number): void; traffic(on: boolean): void;
  moths(on: boolean): void; people(v: string): void; weather(v: string): void;
  camcorder(on: boolean): void; reset(): void;
}
export type TiltPass = ShaderPass & { dir?: Vec2 };
export interface SoundBed { g: GainNode; flt: BiquadFilterNode }
export interface SoundGraph {
  ac: AudioContext; bus: GainNode; verb: ConvolverNode; humG: GainNode;
  fry: SoundBed; road: SoundBed; rainB: SoundBed; windB: SoundBed; crowd: SoundBed;
  nextBeat: number; engines: Map<Person, Engine>; crackAcc: number;
}
export interface GradeOptions { bloom: Vec3; tint: Vec3; vig: number; vigIn: number; grain: number }
