// The far worlds' stars, and the colour of light by temperature.
// Stars: the NASA Exoplanet Archive's composite table (pscomppars), December 2026.
// Colour: Planck's law through the CIE 1931 observer, then linear sRGB.
// K: the CIE 1931 fit is Wyman, Sloan and Shirley (2013), the multi-lobe fit.
import { SUN_K, balanced, type RGB } from '../../../shared/star/light.js';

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

// Light by temperature lives in the shared star kit.
export { SUN_K, cmf, planck, blackbody, balanced } from '../../../shared/star/light.js';
// The Sun's radius in AU.
export const R_SUN_AU = 0.00465047;

// The light's hue: the balanced colour with its top channel at 1.
export function hue(tK: number): RGB {
  const c = balanced(tK), top = Math.max(...c);
  return [c[0] / top, c[1] / top, c[2] / top];
}

// The distance from the Sun with the same light as the star gives a AU out.
export const starAu = (s: Star, au: number) => au / (s.rSun * (s.tK / SUN_K) ** 2);

// The star's angular radius from a world a AU out, in radians.
export const starAngle = (s: Star, au: number) => Math.asin(Math.min(1, s.rSun * R_SUN_AU / au));
