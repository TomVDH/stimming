// The parts of shared/vehicles/ that this toy uses.
import type { BufferGeometry, Color, Group, Matrix4, MeshPhysicalMaterial, Vector2, Vector3 } from 'three';
export const CARS: Readonly<Record<string, { label: string }>>;
export function makeCar(
  keep: <T>(o: T) => T,
  o?: { kind?: string; paint?: number | Color; seed?: number; rig?: boolean; far?: boolean; round?: boolean; finish?: 'gloss' | 'metal' | 'pearl' },
): { group: Group; length: number; width: number; height: number; body: MeshPhysicalMaterial; wb: number; track: number };
/** The street paints of the cars: one list for every toy. */
export const CAR_PAINTS: readonly { id: string; label: string; hex: number; share: number }[];
/** The place in CAR_PAINTS for a number from 0 to 1. */
export function carPaint(at: number): number;
/** Rolls the dice for a page: the kind of the rare car, or null. */
export function rareCar(): string | null;
/** The inside of a car, and its driver's eye. */
export function makeCabin(o?: { kind?: string; round?: boolean }): { eye: Vector3; geometry: BufferGeometry };
export function swayMatrix(out: Matrix4, s: Sway): Matrix4;
/** Runs make() and gives a car's sides the right faces on this three.js. */
export function capped<R>(make: () => R): R;
/** The light of the left and the right indicators at t seconds. steady: no blinks. */
export function blink(out: Vector2, way: 'off' | 'left' | 'right' | 'both', t: number, steady?: boolean): Vector2;
/** Gives a car from makeCar() node materials that read the rig, and returns the paint. lamps: the lamps glow, brake and blink. */
export function rigCar(T: any, G: any, car: { group: Group; body: MeshPhysicalMaterial }, o?: { place?: any; ride?: any; lamps?: { level?: any; stop?: any; turn?: any; power?: any; head?: Color; tail?: Color; brake?: Color } | null }): any;
export interface Sway { y: number; pitch: number; roll: number; vy: number; vp: number; vr: number }
export function stillSway(s: Sway): void;
export const SPRINGS: { rate: number; damp: number; high: number };
export interface Size { wb: number; track: number }
export interface Pose { x: number; y: number; z: number; h: number }
export type Bump = (x: number, z: number) => number;
export interface Ride { sway: Sway; fresh: boolean }
export interface Track { time: number; data: Float32Array }
export function makeRide(): Ride;
export function stepRide(r: Ride, size: Size, dt: number, to: Pose, bump?: Bump | null): boolean;
export function bakeRide(size: Size, time: number, pose: (t: number) => Pose, bump?: Bump | null): Track;
export function addTrack(s: Sway, k: Track, t: number): void;
