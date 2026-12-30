// Load order: glass/step runs first.
import '../glass/step.ts';
import { reduced } from '../../../shared/stim.js';
import { state } from '../state.ts';
import { ARCHES } from '../place.ts';
import { odd } from './strange.ts';

// Lamp levels each frame: old tubes that stutter, the neon, the bulbs, far lightning.
export const lamps: { arch: Float32Array; out: Float32Array; neon: Float32Array; chase: number; flash: number; flashAz: number; nextFlash: number; pulses: number[] } = { arch: new Float32Array(9).fill(1), out: new Float32Array([1, 1, 1, 0.6]), neon: new Float32Array([1, 1, 0, 1]), chase: 0, flash: 0, flashAz: -1, nextFlash: 5, pulses: [] };
// A failing lamp: on, then now and then one or two short dips, at least 0.36 s apart.
function failer(lo: number, hi: number, depth: number) {
  const f: { at: number; dips: [number, number][] } = { at: lo + Math.random() * (hi - lo), dips: [] };
  return (now: number) => {
    if (now >= f.at) {
      let s = now;
      f.dips = [];
      for (let i = Math.random() < 0.55 ? 1 : 2; i > 0; i--) { const len = 0.06 + Math.random() * 0.1; f.dips.push([s, s + len]); s += len + 0.36 + Math.random() * 0.3; }
      f.at = s + lo + Math.random() * (hi - lo);
    }
    for (const [a, b] of f.dips) if (now >= a && now < b) return depth;
    return 1;
  };
}
const foamTube = failer(3, 8, 0.12), openNeon = failer(5, 12, 0.3), hTube = failer(12, 26, 0);
// The arch whose tube stutters: foam, until the first Proceed.
let stutterAt = 1;
// At Proceed: the soak, foam or rinse arch, never the last run's.
export function pickLamp() {
  const from = [0, 1, 5].filter((k) => k !== stutterAt);
  stutterAt = from[Math.floor(Math.random() * from.length)];
}
// Moths circle the arch lamps; bugs circle the sodium head and the canopy bulbs.
export const moths = new Float32Array(75);
function stepMoths() {
  for (let k = 0; k < 9; k++) for (let m = 0; m < 2; m++) {
    const ph = (k * 2 + m) * 2.17, i = (k * 2 + m) * 3;
    moths[i] = Math.sin(state.time * (1.3 + 0.4 * m) + ph) * 0.42 + 0.035 * Math.sin(state.time * 17 + ph);
    moths[i + 1] = 2.66 + Math.sin(state.time * 2.3 + ph * 1.7) * 0.12 + 0.035 * Math.sin(state.time * 13 + ph * 2);
    moths[i + 2] = ARCHES[k] + Math.cos(state.time * (1.1 + 0.3 * m) + ph) * 0.3 + 0.035 * Math.sin(state.time * 19 + ph * 3);
  }
  const at = [[4.2, 5.7, -8], [4.2, 5.7, -8], [4.2, 5.7, -8], [4.2, 5.7, -8], [-1.3, 3.45, -2.4], [-1.3, 3.45, -2.4], [1.3, 3.5, -2.9]];
  at.forEach((a, j) => {
    const ph = j * 1.9, sz = j < 4 ? 0.45 + 0.12 * j : 0.25, i = (18 + j) * 3;
    moths[i] = a[0] + Math.sin(state.time * (2.1 + 0.3 * j) + ph) * sz + 0.04 * Math.sin(state.time * 23 + ph);
    moths[i + 1] = a[1] + Math.sin(state.time * 3.1 + ph * 2.3) * 0.2 + 0.04 * Math.sin(state.time * 29 + ph);
    moths[i + 2] = a[2] + Math.cos(state.time * (1.7 + 0.25 * j) + ph) * sz * 0.8 + 0.04 * Math.sin(state.time * 31 + ph);
  });
}
export function stepLights() {
  stepMoths();
  const calm = reduced();
  lamps.arch.fill(1);
  // One old tube stutters; the wax arch's tube runs dim.
  lamps.arch[stutterAt] = calm ? 1 : foamTube(state.time);
  lamps.arch[6] = 0.6;
  // The OPEN tubes buzz and drop out now and then; the H is dead, but tries.
  lamps.neon[0] = calm ? 1 : openNeon(state.time);
  lamps.neon[2] = calm ? 0 : (1 - hTube(state.time)) * 0.35;
  lamps.chase = calm ? 0 : state.time * 0.45;
  lamps.out[2] = 0.6 + 0.4 * lamps.arch[0];
  // A strange dark takes every lamp in the tunnel.
  if (odd.light < 1) { for (let k = 0; k < 9; k++) lamps.arch[k] *= odd.light; lamps.out[2] *= odd.light; }
  // Heat lightning, far off: one or two soft pulses every several seconds.
  if (calm) { lamps.flash = 0; return; }
  if (state.time >= lamps.nextFlash) {
    lamps.pulses = [state.time, ...(Math.random() < 0.5 ? [state.time + 0.45 + Math.random() * 0.2] : [])];
    lamps.flashAz = (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 1.6);
    lamps.nextFlash = state.time + 7 + Math.random() * 10;
  }
  lamps.flash = lamps.pulses.reduce((s, p, i) => s + (state.time >= p ? (i ? 0.6 : 1) * Math.exp(-(state.time - p) / 0.14) : 0), 0);
}
