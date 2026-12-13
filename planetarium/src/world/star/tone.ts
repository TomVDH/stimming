// Star Chart's tone for its Sun: how bright each place on its ramp shows.
// The Planck ramp gives the colour; this gives the light, as Star Chart's does.
// K: starchart/render.js LUTS row 0 (the Sun's hot ramp) and lutPixels.

// Each stop: an sRGB colour and its place on the tone axis.
const STOPS: [string, number][] = [['000000', 0], ['0c0503', 0.08], ['2e1004', 0.22], ['7a2f06', 0.4], ['cf6a0c', 0.58], ['ffa22c', 0.74], ['ffd47a', 0.87], ['fff3d6', 0.96], ['ffffff', 1]];

const RGB = STOPS.map(([h, at]) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), at]);
const decode = (b: number) => { const c = b / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };

// The ramp's linear luminance at tone x, 0 to 1.
export function toneY(x: number) {
  let k = 1;
  while (k < RGB.length - 1 && RGB[k][3] < x) k++;
  const a = RGB[k - 1], b = RGB[k];
  let t = Math.min(1, Math.max(0, (x - a[3]) / Math.max(1e-6, b[3] - a[3])));
  // Smooth steps between stops: no kinks in the gradient.
  t = t * t * (3 - 2 * t);
  const c = [0, 1, 2].map(i => decode(a[i] + (b[i] - a[i]) * t));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
