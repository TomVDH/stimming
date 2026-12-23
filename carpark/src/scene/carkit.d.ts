// The types of shared/cars.js, whose own notes are too loose for strict.
import type { Color, Group, MeshPhysicalMaterial } from 'three';
export const CARS: Readonly<Record<string, { label: string }>>;
export function makeCar(
  keep: <T>(o: T) => T,
  o?: { kind?: string; paint?: number | Color; seed?: number },
): { group: Group; length: number; width: number; height: number; body: MeshPhysicalMaterial };
