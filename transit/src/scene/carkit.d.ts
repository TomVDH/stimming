// The parts of the shared cars that Transit hub uses.
import type { Group, MeshPhysicalMaterial } from 'three';

export function makeCar(keep: <T>(o: T) => T, o?: { kind?: string; paint?: number; seed?: number; rig?: boolean; far?: boolean; lamps?: { value: number } }):
  { group: Group; length: number; width: number; height: number; body: MeshPhysicalMaterial; wb: number; track: number };
export const SPRINGS: { rate: number; damp: number; high: number };
export interface Sway { y: number; pitch: number; roll: number; vy: number; vp: number; vr: number }
export function makeSway(): Sway;
export function stepSway(s: Sway, size: { wb: number; track: number }, dt: number, ahead: number, up: number, side: number, road?: number[] | null, feel?: typeof SPRINGS): boolean;
