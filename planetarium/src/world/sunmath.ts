// The Sun as a world sees it: its size, its glare, and the light past the world.
// Angles are in radians; the world is a unit sphere in its own space.

type V3 = readonly [number, number, number];

// The Sun's angular radius at 1 AU.
export const SUN_R = 0.0046524;
export const sunAngle = (au: number) => SUN_R / au;

// The light that arrives falls with the square of the distance.
// The glare's radius in frame heights, and the flare's gain, follow it more gently.
export const glareOf = (au: number) => 0.05 * au ** -0.6;
export const gainOf = (au: number) => au ** -0.5;

// The Sun's light past the world, red, green, blue, 0 to 1.
// Strips across the disc each pass at their own height; through(r) is the air's light there.
// Close to a world, the disc spans more height than the air, so it sets strip by strip.
export function sunLight(c: V3, s: V3, a: number, through: (r: number) => readonly number[], strips = 24): [number, number, number] {
  const b = c[0] * s[0] + c[1] * s[1] + c[2] * s[2], cc = Math.hypot(c[0], c[1], c[2]);
  if (b >= 0) return [1, 1, 1];
  const p = Math.sqrt(Math.max(0, cc * cc - b * b)), rho = Math.tan(a) * -b;
  const out: [number, number, number] = [0, 0, 0];
  let sum = 0;
  for (let k = 0; k < strips; k++) {
    const y = -1 + (2 * k + 1) / strips, w = Math.sqrt(1 - y * y), r = p + y * rho;
    sum += w;
    if (r < 1) continue;
    const T = through(r);
    for (let i = 0; i < 3; i++) out[i] += w * T[i];
  }
  return [out[0] / sum, out[1] / sum, out[2] / sum];
}
