// The far worlds: each one's star and the look its measured light gives.
// No map of any far world exists: each look is procedural, from what is measured.
// Sources: the NASA Exoplanet Archive's composite table, and the Wikipedia article in facts.ts.
import type { Group, Vector3 } from 'three/webgpu';
import { WORLDS, axisOf, type WorldId } from './bodies.ts';
import { STARS, type Star, type StarId } from './stars.ts';
import { makeLocked, type Locked } from './locked.ts';
import { makeOutflow, type Outflow } from './outflow.ts';

export type FarId = 'kelt9b' | 'tres2b' | 'ltt9779b' | 'wasp12b';

type Far = { star: StarId; day: number; night: number; albedo: number; jet: number; egg?: [number, number, number]; outflow?: boolean };

// day, night: the day side's mean and the night side's temperature, in kelvin.
// jet: the equator's wind in km/s; none is measured, so a hot Jupiter's usual.
export const FAR: Record<FarId, Far> = {
  // Day side 4,579 K, night side about 2,400 K; albedo under 0.14.
  kelt9b: { star: 'kelt9', day: 4579, night: 2400, albedo: 0.05, jet: 4 },
  // Day side: the star's heat with none carried round, from its 1,466 K equilibrium.
  // Night side: not measured; a hot Jupiter's usual.
  // Albedo: the best fit is 0.04%, the limit under 1% (Kipping and Spiegel, 2011).
  tres2b: { star: 'tres2', day: 1873, night: 1000, albedo: 0.0004, jet: 4 },
  // Day side 2,260 K; night side under 1,330 K. Albedo 0.73: silicate clouds (CHEOPS, 2025).
  ltt9779b: { star: 'ltt9779', day: 2260, night: 1000, albedo: 0.73, jet: 4 },
  // Day side 3,128 K (TESS, Owens 2021); night side under 2,529 K, so a hot Jupiter's usual.
  // Albedo: 0.086 and 0.01 in two bands; no clouds (CHEOPS, Akinsanmi 2024).
  // Egg: Love number h2 1.55 (Akinsanmi 2024); axes 1 + 3q/2, 1 - q/2, 1 - q (Correia 2014).
  // q = h2/2 (M star / M planet)(R/a)³ = 0.0473.
  wasp12b: { star: 'wasp12', day: 3128, night: 1500, albedo: 0.05, jet: 4, egg: [1.071, 0.976, 0.953], outflow: true },
};

export const isFar = (id: WorldId): id is FarId & WorldId => id in FAR;
// The star a world circles; null for the Sun.
export const starOf = (id: WorldId): Star | null => isFar(id) ? STARS[FAR[id].star] : null;

export function makeFar(sunDir: Vector3) {
  const looks = {} as Record<FarId, Locked>;
  const flows = {} as Partial<Record<FarId, Outflow>>;
  for (const id of Object.keys(FAR) as FarId[]) {
    const w = WORLDS[id], f = FAR[id];
    looks[id] = makeLocked({ star: STARS[f.star], au: w.au, day: f.day, night: f.night, albedo: f.albedo, rKm: w.rKm, jet: f.jet, egg: f.egg }, sunDir, axisOf(w));
    if (f.outflow) flows[id] = makeOutflow(STARS[f.star], sunDir, axisOf(w), Math.sign(w.dayH));
  }
  return {
    looks,
    material: (id: WorldId) => isFar(id) ? looks[id].material : undefined,
    // Moves a far world's winds on to its true time s, in seconds.
    update(id: WorldId, s: number) { if (isFar(id)) { looks[id].update(s); flows[id]?.update(s); } },
    // Hangs each outflow on its globe's group, which holds the axis but does not turn.
    attach(groups: (id: FarId) => Group) { for (const id of Object.keys(flows) as FarId[]) groups(id).add(flows[id]!.mesh); },
  };
}
