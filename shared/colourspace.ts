// Colour spaces: chromaticities, 3 by 3 matrices, white adaptation and the sRGB curve.
// Plain maths for the colour modules (tonemap.ts, aces2.ts, gradelut.ts). It reads no other file.

/** A colour. */
export type Rgb = readonly [number, number, number];
type V3 = [number, number, number];
/** A 3 by 3 matrix, row by row. */
export type M3 = readonly number[];
/** Chromaticities: red, green, blue and white, as x and y. */
export type Primaries = readonly [number, number, number, number, number, number, number, number];

export const AP0: Primaries = [0.7347, 0.2653, 0, 1, 0.0001, -0.077, 0.32168, 0.33767];
export const AP1: Primaries = [0.713, 0.293, 0.165, 0.83, 0.128, 0.044, 0.32168, 0.33767];
export const REC709: Primaries = [0.64, 0.33, 0.3, 0.6, 0.15, 0.06, 0.3127, 0.329];

export const mul3 = (m: M3, v: readonly number[]): V3 => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];
export const times3 = (a: M3, b: M3): M3 => Array.from({ length: 9 }, (_, i) => {
  const r = i - i % 3, c = i % 3;
  return a[r] * b[c] + a[r + 1] * b[c + 3] + a[r + 2] * b[c + 6];
});
export function invert3(m: M3): M3 {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, k = 1 / (a * A + b * B + c * C);
  return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map(x => x * k);
}
/** Linear RGB to CIE XYZ, with the white at Y 1. */
export function toXYZ([rx, ry, gx, gy, bx, by, wx, wy]: Primaries): M3 {
  const p = [rx, gx, bx, ry, gy, by, 1 - rx - ry, 1 - gx - gy, 1 - bx - by], s = mul3(invert3(p), [wx / wy, 1, (1 - wx - wy) / wy]);
  return p.map((x, i) => x * s[i % 3]);
}

/** Adapts a white to another by the Bradford cone responses. */
export function bradford(from: readonly [number, number], to: readonly [number, number]): M3 {
  const B: M3 = [0.8951, 0.2664, -0.1614, -0.7502, 1.7135, 0.0367, 0.0389, -0.0685, 1.0296];
  const cone = ([x, y]: readonly [number, number]) => mul3(B, [x / y, 1, (1 - x - y) / y]), a = cone(from), b = cone(to);
  return times3(invert3(B), B.map((x, i) => x * b[(i - i % 3) / 3] / a[(i - i % 3) / 3]));
}

/** Linear light to sRGB. It mirrors below 0, so a table reads smoothly there. */
export const toSrgb = (x: number): number => (x < 0 ? -toSrgb(-x) : x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
export const fromSrgb = (x: number): number => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
export const luma = (c: Rgb) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
