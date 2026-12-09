// The live wave transform: one inverse FFT per cascade, on the GPU.
// The shared engine lives in shared/ocean.ts; this file supplies Flare stack's cascades.
// Each output texel holds the sea's shift and height: R = dx, G = dz, B = height.
import * as THREE from 'three';
import { createOcean } from '../../../shared/ocean.js';
import type { Ocean } from '../../../shared/ocean.js';
import { CASCADES } from './spectrum.ts';
import type { Cascade } from './spectrum.ts';

/** The ocean for this renderer, with defs and derivative maps. */
export function createFFT(renderer: any, defs: Cascade[] = CASCADES, derivs = false): Ocean {
  return createOcean(THREE, renderer, { cascades: defs, derivs });
}
