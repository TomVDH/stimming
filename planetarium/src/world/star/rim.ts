// A far star's rim as numbers: the billboard's reach and the chromosphere's colour.
// Heights are in Mm above the limb, as Star Chart's rim takes them.
import { blackbody, cmf, SUN_K } from '../stars.ts';

type RGB = [number, number, number];

// The Sun's radius in Mm.
export const MM = 696;
// The corona fades out this far above the limb, in Mm.
export const REACH = 1440;
// The billboard never reaches past this angle from the star's centre.
export const CAP = 75 * Math.PI / 180;

// The billboard's half-width, as a tangent, for a star sinA wide.
export function reachTan(sinA: number, rSun: number) {
  const b = 1 + REACH / (rSun * MM);
  return Math.tan(Math.min(Math.asin(Math.min(1, b * sinA)), CAP));
}

// The height above the limb where a ray passes, theta from the star's centre.
export function heightMm(theta: number, sinA: number, rSun: number) {
  return (Math.sin(theta) / sinA - 1) * rSun * MM;
}

// The chromosphere's lines and their light: an optically thick Balmer decrement.
// H-alpha is about five times H-beta, as in prominence spectra; He I D3 is faint.
const LINES: [number, number][] = [[656.28, 5], [486.13, 1], [434.05, 0.24], [587.56, 0.3]];

// The chromosphere's colour: pink-red, its luminance 1, the Sun's light as white.
export function chromoColour(): RGB {
  const s = blackbody(SUN_K);
  let X = 0, Y = 0, Z = 0;
  for (const [l, w] of LINES) { const c = cmf(l); X += w * c[0]; Y += w * c[1]; Z += w * c[2]; }
  const rgb = [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z];
  // A line colour sits outside sRGB: negative parts clip to 0.
  const c = rgb.map((v, i) => Math.max(0, v / s[i]));
  const y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  return [c[0] / y, c[1] / y, c[2] / y];
}
