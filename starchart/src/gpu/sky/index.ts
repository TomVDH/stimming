// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// The star features, by their SKY_FEATURES uniform: K, ../../render.ts.
// A feature with no maker here is not ported yet: its star draws without it.
import type { SkyFeatureMaker } from './feature.ts';
import { beam } from './beam.ts';
import { beat } from './beat.ts';
import { ns } from './ns.ts';
import { bin } from './bin.ts';
import { cloud } from './cloud.ts';
import { pair } from './pair.ts';
import { core } from './core.ts';
import { discE } from './disce.ts';
import { hole } from './hole.ts';
import { nebArc } from './nebarc.ts';
import { ring } from './ring.ts';
import { shell } from './shell.ts';
import { starspot } from './starspot.ts';
import { wind } from './wind.ts';
import { yso } from './yso.ts';
import { lump } from './lump.ts';

export const SKY_MAKERS: Record<string, SkyFeatureMaker> = {
  uHole: hole,
  uCloud: cloud,
  uLump: lump,
  uNs: ns,
  uYso: yso,
  uBeam: beam,
  uBeat: beat,
  uNebArc: nebArc,
  uWind: wind,
  uCore: core,
  uShell: shell,
  uRing: ring,
  uPair: pair,
  uBin: bin,
  uDiscE: discE,
  uStarspot: starspot,
};
