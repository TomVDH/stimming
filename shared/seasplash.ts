// Sea splash: where the sea throws spray, drawn with shared/splash.ts.
// After Storm Passage's spray emitters (github.com/heldeneye/storm-passage, MIT, src/atmosphere/spray.ts).
// Three sources:
//   crests   white, high cells round the eye throw plumes and drops (Storm Passage's breakers)
//   gale     in a gale the wind tears long spindrift off the crests further out
//   legs     water that runs at a leg or climbs it bursts up the leg's sea side
// A free module: the host gives the sea as callbacks and steps it after the sea runs.
import type { PerspectiveCamera, WebGLRenderer } from 'three';
import { createSplash } from './splash.js';

export interface SeaSplashSea {
  /** Sea time in seconds. */
  time(): number;
  /** The wind, in m/s, down the line (0.939, 0.343). */
  wind(): number;
  /** How hard the crests break, 0 to 1. */
  breaking(): number;
  /** How white the crests stand at a point, 0 to 1; r is its distance from the camera. */
  cap(x: number, z: number, r: number): number;
  /** The surface height at a point. */
  height(x: number, z: number): number;
  /** The water's speed at a point, in m/s; it fills out x and z. */
  flow(x: number, z: number, out: { x: number; z: number }): void;
  /** The significant wave height, in metres. */
  hs(): number;
  /** The crest cells round the eye: height, shift x, shift z and foam memory per cell, four floats each. */
  cells: SeaCells;
}

/** A square of sea cells round the eye, read back from the GPU. */
export interface SeaCells {
  N: number;
  step: number;
  data: Float32Array;
  /** The cell at a world point, as an index into data, or -1 outside. */
  index(x: number, z: number): number;
  /** A cell's centre in world x and z. */
  centre(id: number, out: { x: number; z: number }): void;
}

/** A solid round post the sea strikes: centre x and z, radius, all in metres. */
export interface SeaPost { x: number; z: number; r: number }

// The wind and the rollers run down this line.
const DX = 0.939, DZ = 0.343;
// Ring stations round each post, where the water is tested.
const STATIONS = 16;
const TAU = Math.PI * 2;
const smooth = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

export function createSeaSplash(sea: SeaSplashSea, { detail = 1 } = {}) {
  const S = createSplash({ plumes: 3072, drops: 49152 });
  let seed = 69927, lastT = -1, carry = 0, carryG = 0;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let posts: SeaPost[] = [];
  // The water height at each station last frame, and the burst it still carries.
  let lastH = new Float32Array(0), slam = new Float32Array(0);
  const fl = { x: 0, z: 0 };
  const carryP = new Float32Array(64);

  // Breaking crests round the eye: Storm Passage's breakers(), number for number.
  // A cell throws when its whitecap is 0.35 or more and it stands 0.47 m up.
  const at = { x: 0, z: 0 };
  // Storm Passage throws along its breeze (-6.4, 6.8); this turns that frame onto our wind.
  const BL = Math.hypot(6.4, 6.8), BX = -6.4 / BL, BZ = 6.8 / BL;
  const RC = BX * DX + BZ * DZ, RS = BX * DZ - BZ * DX;
  const turn = (vx: number, vz: number, out: { x: number; z: number }) => { out.x = vx * RC + vz * RS; out.z = -vx * RS + vz * RC; return out; };
  const v = { x: 0, z: 0 };
  function crests(t: number, dt: number, cx: number, cz: number) {
    const C = sea.cells, d = C.data;
    carry += 8200 * dt * detail;
    const n = Math.floor(carry);
    carry -= n;
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, r = 7 + rnd() * 107;
      const id = C.index(cx + Math.cos(a) * r, cz + Math.sin(a) * r);
      if (id < 0) continue;
      C.centre(id, at);
      // Our rollers break too; Storm Passage has none, so their crests join its test.
      const roll = sea.cap(at.x, at.z, r);
      const white = Math.max(d[id + 3], roll);
      if (white < 0.35 || (d[id] < 0.47 && roll < 0.35)) continue;
      const x = at.x + d[id + 1] + (rnd() - 0.5) * C.step, z = at.z + d[id + 2] + (rnd() - 0.5) * C.step;
      const h = sea.height(x, z);
      // A peak stands above the water either side of it along the crest.
      turn(0.77, -2.76, v);
      const peak = h - Math.max(sea.height(x + v.x, z + v.z), sea.height(x - v.x, z - v.z));
      if (peak < -0.38) continue;
      const power = (0.31 + 0.69 * smooth(-0.35, 1.17, peak)) * white;
      turn(-1.86 - rnd() * 3.7, 2.58 + rnd() * 4, v);
      S.plume(x, h - 0.13, z, t - rnd() * dt, v.x, 1.58 + rnd() * 2.3 * power, v.z,
        0.55 + rnd() * 0.96, 1.95 + rnd() * 4.76, 0.31 + 1.46 * power, rnd() * 0.92 - 0.05, 0.68 + rnd() * 0.32);
      if (r < 58) for (let k = 0; k < 12; k++) {
        turn(-1.94 - rnd() * 4, rnd() * 6, v);
        S.drop(x + rnd() - 0.5, h, z + rnd() - 0.5, t, v.x, rnd() * 5.25 * power, v.z,
          0.69 + rnd() * 0.51, 0.009 + rnd() * 0.038, 0.54, 0.88);
      }
    }
  }

  // Gale spindrift: in a gale the wind tears light plumes off the whitest crests.
  function gale(t: number, dt: number, cx: number, cz: number) {
    const C = sea.cells, d = C.data, wind = sea.wind(), g = smooth(15, 30, wind);
    if (g <= 0) return;
    carryG += 1600 * g * dt * detail;
    const n = Math.floor(carryG);
    carryG -= n;
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, r = 15 + rnd() * 140;
      const id = C.index(cx + Math.cos(a) * r, cz + Math.sin(a) * r);
      if (id < 0) continue;
      C.centre(id, at);
      const x0 = at.x + (rnd() - 0.5) * C.step, z0 = at.z + (rnd() - 0.5) * C.step;
      const white = Math.max(d[id + 3], sea.cap(x0, z0, r));
      if (white < 0.5) continue;
      const x = x0 + d[id + 1], z = z0 + d[id + 2], h = sea.height(x, z);
      const gust = (0.2 + rnd() * 0.25) * wind, size = 3 + rnd() * 7 * g;
      S.plume(x, h + size * 0.25, z, t - rnd() * dt, DX * gust, 2 + rnd() * 5 * g, DZ * gust,
        0.8 + rnd() * 0.8, size, (0.15 + 0.4 * rnd()) * g * Math.min(1, white), rnd() * 2 - 1, 0.3 + 0.5 * rnd());
    }
  }

  // Posts: the water bursts up the side it runs at, when it rises fast or a crest arrives.
  function strike(t: number, dt: number) {
    for (let p = 0; p < posts.length; p++) {
      const { x: px, z: pz, r } = posts[p];
      for (let j = 0; j < STATIONS; j++) {
        const a = j / STATIONS * TAU, nx = Math.cos(a), nz = Math.sin(a);
        const x = px + nx * r * 1.05, z = pz + nz * r * 1.05, s = p * STATIONS + j;
        const h = sea.height(x, z);
        sea.flow(x, z, fl);
        // The water runs into the post on the side whose normal faces against the flow.
        const into = Math.max(0, -(fl.x * nx + fl.z * nz));
        const rise = Number.isFinite(lastH[s]) ? (h - lastH[s]) / Math.max(1e-3, dt) : 0;
        lastH[s] = h;
        // A slam: the water climbs fast on the side it runs at; it rings down over a fifth of a second.
        slam[s] = Math.max(slam[s] * Math.exp(-dt * 5), smooth(0.35, 2.2, rise) * smooth(0.1, 1, into));
        // A wash: a breaking crest runs at the post.
        const wash = sea.cap(x, z, 0) * smooth(0.4, 2, into);
        // A push: a fast sea piles up white on the post's weather side.
        const push = smooth(1.5, 6, into) * 0.55;
        const force = Math.min(1.5, Math.max(slam[s], wash * 0.8, push));
        if (force < 0.08) continue;
        const c = s % 64;
        carryP[c] += dt * 14 * force * detail;
        const clusters = Math.floor(carryP[c]);
        carryP[c] -= clusters;
        for (let k = 0; k < clusters; k++) {
          // A slam throws a sheet high up the post; a wash only heaps white at its foot.
          const up = 2.5 + (3 + rnd() * 5) * force + slam[s] * (7 + rnd() * 11);
          const out = 0.6 + (0.8 + rnd() * 1.6) * force;
          // The sheet leaves the post sideways and is carried on with the water.
          const vx = nx * out + fl.x * 0.4, vz = nz * out + fl.z * 0.4;
          const life = 0.6 + 0.09 * up + rnd() * 0.4, birth = t - dt * rnd();
          const size = (1.6 + rnd() * 2.4) * (0.7 + force * 0.6) * Math.min(2, Math.max(1, r / 3));
          // The plume starts above the water, so the swell does not cut its sprite.
          S.plume(x, h + size * 0.3, z, birth, vx, up, vz, life, size, (0.8 + force * 0.7) * (0.6 + rnd() * 0.6), rnd() - 0.5, 0.5 + rnd() * 0.4);
          const count = Math.floor((6 + force * 22) * detail + rnd());
          for (let i = 0; i < count; i++) {
            const f = 0.34 + rnd() * 0.94;
            S.drop(x + rnd() * 0.6 - 0.3, h + rnd() * 0.3, z + rnd() * 0.6 - 0.3, birth,
              vx * f + rnd() * 2.6 - 1.3, up * (0.4 + rnd() * 1.1) + rnd() * 0.8, vz * f + rnd() * 2 - 1,
              life * (0.6 + rnd() * 0.8), 0.008 + rnd() ** 3 * 0.035, 0.5 + rnd() * 0.45, rnd() * 0.5);
          }
        }
      }
    }
  }

  let crestsOn = false;
  return {
    group: S.group, U: S.U,
    /** Turns the crest and gale spray on or off; posts splash either way. */
    set crests(v: boolean) { crestsOn = v; },
    get crests() { return crestsOn; },
    /** The posts the sea strikes; an empty list stops their spray. */
    setPosts(list: SeaPost[]) {
      posts = list.slice(0, 4);
      lastH = new Float32Array(posts.length * STATIONS).fill(NaN);
      slam = new Float32Array(posts.length * STATIONS);
    },
    /** Throws this frame's spray and uploads it; call it after the sea runs. */
    step(renderer: WebGLRenderer, camera: PerspectiveCamera) {
      const t = sea.time(), dt = lastT < 0 ? 0 : t - lastT;
      lastT = t;
      S.U.uTime.value = t;
      S.U.uRes.value.set(renderer.domElement.width, renderer.domElement.height);
      const wind = sea.wind();
      S.U.uWind.value.set(DX * wind * 0.25, -0.4, DZ * wind * 0.25);
      // A jump in time, back or far ahead, leaves no spray in flight.
      if (dt < 0 || dt > 0.5) { S.clear(); lastH.fill(NaN); return; }
      if (dt === 0) return;
      const cx = camera.position.x, cz = camera.position.z;
      if (crestsOn) { crests(t, dt, cx, cz); gale(t, dt, cx, cz); }
      strike(t, dt);
      S.flush();
    },
    dispose: S.dispose,
  };
}
