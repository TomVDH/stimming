// The far worlds' stars, and the colour of light by temperature.
// Stars: the NASA Exoplanet Archive's composite table (pscomppars), December 2026.
// Colour: Planck's law through the CIE 1931 observer, then linear sRGB.
// K: the CIE 1931 fit is Wyman, Sloan and Shirley (2013), the multi-lobe fit.

export type StarId = 'kelt9' | 'tres2' | 'ltt9779' | 'wasp12';

export interface Star {
  id: StarId;
  name: string;
  // Effective temperature, in kelvin.
  tK: number;
  // Radius, in the Sun's.
  rSun: number;
}

export const STARS: Record<StarId, Star> = {
  kelt9: { id: 'kelt9', name: 'KELT-9', tK: 9270, rSun: 2.418 },
  tres2: { id: 'tres2', name: 'TrES-2', tK: 5850, rSun: 1.12 },
  ltt9779: { id: 'ltt9779', name: 'LTT 9779', tK: 5443, rSun: 0.949 },
  wasp12: { id: 'wasp12', name: 'WASP-12', tK: 6265, rSun: 1.69 },
};

// The Sun's effective temperature: its light is the scene's white.
export const SUN_K = 5772;
// The Sun's radius in AU.
export const R_SUN_AU = 0.00465047;

type RGB = [number, number, number];

// One lobe of the fit: a Gaussian with a different width on each side.
const lobe = (l: number, mu: number, s1: number, s2: number) => {
  const t = (l - mu) / (l < mu ? s1 : s2);
  return Math.exp(-0.5 * t * t);
};

// The CIE 1931 colour matching functions at a wavelength in nm.
export function cmf(l: number): RGB {
  const x = 1.056 * lobe(l, 599.8, 37.9, 31) + 0.362 * lobe(l, 442, 16, 26.7) - 0.065 * lobe(l, 501.1, 20.4, 26.2);
  const y = 0.821 * lobe(l, 568.8, 46.9, 40.5) + 0.286 * lobe(l, 530.9, 16.3, 31.1);
  const z = 1.217 * lobe(l, 437, 11.8, 36) + 0.681 * lobe(l, 459, 26, 13.8);
  return [x, y, z];
}

// Planck's law: spectral radiance at a wavelength in nm, in W sr⁻¹ m⁻² nm⁻¹.
export function planck(l: number, tK: number) {
  const m = l * 1e-9;
  return 2 * 6.62607e-34 * 2.99792458e8 ** 2 / m ** 5 / Math.expm1(0.0143877688 / (m * tK)) * 1e-9;
}

// A black body's radiance as linear sRGB, in W sr⁻¹ m⁻² (Y is luminance over 683).
export function blackbody(tK: number): RGB {
  let X = 0, Y = 0, Z = 0;
  for (let l = 380; l <= 780; l += 5) {
    const b = planck(l, tK) * 5, [x, y, z] = cmf(l);
    X += b * x; Y += b * y; Z += b * z;
  }
  return [
    3.2406 * X - 1.5372 * Y - 0.4986 * Z,
    -0.9689 * X + 1.8758 * Y + 0.0415 * Z,
    0.0557 * X - 0.204 * Y + 1.057 * Z,
  ];
}

const SUN_RGB = blackbody(SUN_K);

// A black body's light with the Sun's light as white: each channel over the Sun's.
// The Sun's own light gives equal channels.
export function balanced(tK: number): RGB {
  const c = blackbody(tK);
  return [c[0] / SUN_RGB[0], c[1] / SUN_RGB[1], c[2] / SUN_RGB[2]];
}

// The light's hue: the balanced colour with its top channel at 1.
export function hue(tK: number): RGB {
  const c = balanced(tK), top = Math.max(...c);
  return [c[0] / top, c[1] / top, c[2] / top];
}

// The distance from the Sun with the same light as the star gives a AU out.
export const starAu = (s: Star, au: number) => au / (s.rSun * (s.tK / SUN_K) ** 2);

// The star's angular radius from a world a AU out, in radians.
export const starAngle = (s: Star, au: number) => Math.asin(Math.min(1, s.rSun * R_SUN_AU / au));
