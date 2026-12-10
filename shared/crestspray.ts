// Spindrift: in a gale the wind tears spray off the breaking crests.
// A free module: the host gives it the sea (time, wind, the crest cover and the height) as callbacks.
// Flare stack is the reference. It draws with shared/spray.ts.
import type { Mesh, PerspectiveCamera, WebGLRenderer } from 'three';
import { emit, makeSpray, sprayMesh, stepSpray } from './spray.js';

export interface CrestSpraySea {
  /** Sea time in seconds. */
  time(): number;
  /** The wind, in m/s, down the line (0.939, 0.343). */
  wind(): number;
  /** How white the crests stand at a point, 0 to 1; r is its distance from the camera. */
  cap(x: number, z: number, r: number): number;
  /** The surface height at a point. */
  height(x: number, z: number): number;
}

const MAX = 5000;
// The wind runs down this line.
const DX = 0.939, DZ = 0.343;
// Spray starts at a strong gale and is full in a hurricane.
const W0 = 17, W1 = 32;
// Tries a second at full wind; each one checks one point of the sea in view.
const TRIES = 7000;

export function createCrestSpray(sea: CrestSpraySea) {
  const S = makeSpray(MAX);
  const draw = sprayMesh(MAX);
  // Spindrift is thin: a veil, not a cloud.
  draw.U.uAlpha.value = 0.55;
  let lastT = -1, seed = 11, carry = 0;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return {
    mesh: draw.mesh as Mesh, U: draw.U,
    /** Throws spray off the crests in view, moves it and uploads it; call it after the sea runs. */
    step(renderer: WebGLRenderer, camera: PerspectiveCamera) {
      const t = sea.time(), dt = lastT < 0 ? 0 : Math.max(0, Math.min(0.1, t - lastT));
      lastT = t;
      draw.U.uRes.value.set(renderer.domElement.width, renderer.domElement.height);
      if (dt === 0) return;
      const wind = sea.wind(), g = Math.min(1, Math.max(0, (wind - W0) / (W1 - W0)));
      carry += TRIES * g * g * dt;
      const n = Math.floor(carry);
      carry -= n;
      if (n > 0) {
        // The camera's bearing and the half width of its view.
        const cx = camera.position.x, cz = camera.position.z;
        const yaw = Math.atan2(-camera.matrixWorld.elements[8], -camera.matrixWorld.elements[10]);
        const half = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect) * 1.1;
        for (let i = 0; i < n; i++) {
          // Near water gets more tries: it is larger on screen.
          const a = yaw + (rnd() - 0.5) * 2 * half, u = rnd(), r = 80 + 900 * u * u;
          const x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r;
          if (rnd() > sea.cap(x, z, r)) continue;
          const y = sea.height(x, z) + 0.3, up = 2 + 4 * rnd() * g;
          // The crest's top is thrown forward; the wind takes it from there.
          emit(S, 1, x, y, z, DX * 0.35 * wind, up, DZ * 0.35 * wind, 1.5, 1, 1.5 + 2 * g);
          if (rnd() < 0.6) emit(S, 2, x, y, z, DX * 0.5 * wind, up * 1.3, DZ * 0.5 * wind, 2.5, 0, 0.15);
        }
      }
      stepSpray(S, dt, DX * wind, DZ * wind);
      draw.upload(S);
    },
  };
}
