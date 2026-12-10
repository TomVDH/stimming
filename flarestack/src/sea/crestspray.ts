// Spindrift: in a gale the wind tears spray off the breaking crests.
// The module is shared/crestspray.ts; this file gives it Flare stack's sea.
import type { PerspectiveCamera, WebGLRenderer } from 'three';
import { createCrestSpray } from '../../../shared/crestspray.js';
import { crestCap, seaHeight, seaU, windSpeed } from './sea.ts';

const spray = createCrestSpray({ time: () => seaU.uTime.value, wind: windSpeed, cap: crestCap, height: seaHeight });
export const crestMesh = spray.mesh, crestU = spray.U;

// Throws spray off the crests in view, moves it and uploads it; call it after runSea.
export const stepCrest = (renderer: WebGLRenderer, camera: PerspectiveCamera) => spray.step(renderer, camera);
