// A star's light by temperature: Planck's law through the CIE 1931 observer.
// The output is linear sRGB; the Sun's light is the white.
// K: the CIE 1931 fit is Wyman, Sloan and Shirley (2013), the multi-lobe fit.

// The Sun's effective temperature: its light is the scene's white.
export const SUN_K = 5772;

export type RGB = [number, number, number];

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

