// The types of shared/cars.js and shared/carsprings.js, whose own notes are too loose for strict.
import type { Color, Group, Matrix4, MeshPhysicalMaterial } from 'three';
export const CARS: Readonly<Record<string, { label: string }>>;
export function makeCar(
  keep: <T>(o: T) => T,
  o?: { kind?: string; paint?: number | Color; seed?: number; rig?: boolean; far?: boolean },
): { group: Group; length: number; width: number; height: number; body: MeshPhysicalMaterial; wb: number; track: number };
/** Runs make() and gives a car's sides the right faces on this three.js. */
export function capped<R>(make: () => R): R;
/** Gives a car from makeCar() node materials that read the rig, and returns the paint. */
export function rigCar(T: any, G: any, car: { group: Group; body: MeshPhysicalMaterial }, o?: { place?: any; ride?: any }): any;
export interface Sway { y: number; pitch: number; roll: number; vy: number; vp: number; vr: number }
export function swayMatrix(out: Matrix4, s: Sway): Matrix4;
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
