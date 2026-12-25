// The fixed composition: coast south, hills north, river to the sea, village on a plateau.
import { createNoise } from './noise.ts';
import { fsin } from './fmath.ts';
import type { Point } from './grid.ts';
import type { Rng } from './rng.ts';

export interface RiverPoint extends Point { w: number }

// The fixed composition that every later step builds on.
export interface Skeleton {
  coastZ(x: number): number;
  river: RiverPoint[];
  estuaryStart: number;
  mouth: Point;
  plateau: Point & { r: number; h: number };
  volcano: Point & { r: number; h: number };
  ridge: Point & { h: number; angle: number };
  harbor: Point;
  // The terrain build adds the isle.
  isle?: Point & { r: number };
}

const TAU = 6.283185307179586;
const sq = (v: number) => v * v;
const RIVER_POINTS = 70;
const PLATEAU_R = 170;
// The plateau keeps this gap from the river channel.
const PLATEAU_CLEAR = PLATEAU_R + 40;

export function planSkeleton(rng: Rng): Skeleton {
  const n = createNoise(rng.fork('coast'));
  // The coast sits 370 m south of centre, leaving about 400 m of sea.
  const coastZ = (x: number) => 370 + 40 * n.n2(x / 300, 0.5);

  const src = { x: -150 + rng.range(-60, 60), z: -700 };
  const mx = 80 + rng.range(-60, 60);
  const mouth = { x: mx, z: coastZ(mx) };
  const phase = rng.range(0, TAU);

  const river: RiverPoint[] = [];
  for (let i = 0; i <= RIVER_POINTS; i++) {
    const u = i / RIVER_POINTS;
    // The taper is zero at both ends, so the source and mouth stay fixed.
    const taper = 4 * u * (1 - u);
    const x = src.x + (mouth.x - src.x) * u + 70 * fsin(TAU * 2.2 * u + phase) * taper + 15 * n.n2(u * 6, 3.7) * taper;
    river.push({ x, z: src.z + (mouth.z - src.z) * u, w: 10 });
  }

  // The plateau sits east of the river point about 300 m north of the mouth.
  let bend = 0;
  for (let i = 0; i < river.length; i++) if (Math.abs(river[i].z - (mouth.z - 300)) < Math.abs(river[bend].z - (mouth.z - 300))) bend = i;
  const plateau = { x: river[bend].x + 190, z: river[bend].z, r: PLATEAU_R, h: 9 };
  const minDist = () => Math.min(...river.map((p) => Math.sqrt(sq(p.x - plateau.x) + sq(p.z - plateau.z))));
  for (let step = 0; step < 24 && minDist() < PLATEAU_CLEAR; step++) plateau.x += 5;

  // The estuary starts a little upstream of the point nearest the plateau.
  let near = 0;
  river.forEach((p, i) => {
    const d = sq(p.x - plateau.x) + sq(p.z - plateau.z);
    const dn = sq(river[near].x - plateau.x) + sq(river[near].z - plateau.z);
    if (d < dn) near = i;
  });
  const estuaryStart = Math.max(1, near - 6);
  for (let i = estuaryStart; i < river.length; i++) river[i].w = 28;

  return {
    coastZ,
    river,
    estuaryStart,
    mouth,
    plateau,
    volcano: { x: 380 + rng.range(-40, 40), z: -520 + rng.range(-40, 40), r: 220, h: 160 },
    ridge: { x: -450 + rng.range(-30, 30), z: -50 + rng.range(-30, 30), h: 35, angle: rng.range(0, Math.PI) },
    harbor: { x: mouth.x - 160, z: coastZ(mouth.x - 160) },
  };
}
