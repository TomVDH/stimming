// The Planck ramp: a star's light picks its colour by brightness temperature.
// A darker patch of the face is a cooler patch, so it is redder.
// Light h is over the face's mean; h = 1 takes the star's own temperature.
import { balanced } from '../stars.ts';
import { toneY } from './tone.ts';

type RGB = [number, number, number];

// The ramp spans h from 0 to H_MAX in N steps.
export const H_MAX = 4, N = 256;

// Linear sRGB luminance, with the Sun's light as white.
export const lum = (c: readonly number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

// A log grid of temperatures: each one's balanced colour and luminance.
const T_LO = 800, T_HI = 80000, G = 512;
let grid: { t: number[]; y: number[] } | null = null;
function table() {
  if (grid) return grid;
  const t: number[] = [], y: number[] = [];
  for (let i = 0; i < G; i++) {
    const tk = T_LO * (T_HI / T_LO) ** (i / (G - 1));
    t.push(tk); y.push(lum(balanced(tk)));
  }
  return (grid = { t, y });
}

// The temperature whose light is h times the light at tK.
export function brightnessTemp(h: number, tK: number) {
  const g = table(), want = h * lum(balanced(tK));
  if (want <= g.y[0]) return T_LO;
  let i = 1;
  while (i < G - 1 && g.y[i] < want) i++;
  const f = Math.min(1, (want - g.y[i - 1]) / (g.y[i] - g.y[i - 1]));
  return g.t[i - 1] * (g.t[i] / g.t[i - 1]) ** f;
}

// The colour at that temperature, its luminance at 1.
export function rampColour(h: number, tK: number): RGB {
  const c = balanced(brightnessTemp(Math.max(h, 1e-4), tK)), y = lum(c);
  return [c[0] / y, c[1] / y, c[2] / y];
}

// Two rows for a texture, N wide.
// Row 0: the colour, at h = i / (N - 1) * H_MAX. Row 1: Star Chart's tone, at x = i / (N - 1).
export function rampData(tK: number) {
  const out = new Float32Array(N * 2 * 4);
  for (let i = 0; i < N; i++) {
    const c = rampColour(i / (N - 1) * H_MAX, tK), y = toneY(i / (N - 1));
    out.set([c[0], c[1], c[2], 1], i * 4);
    out.set([y, y, y, 1], (N + i) * 4);
  }
  return out;
}
