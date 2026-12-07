// The rubber ball: hollow, pumped hard. It squashes and springs back,
// until the skin gives: then it bursts and lies flat.
// Units: scene units (1 is 100 mm).

// Tuning, edited by the Dev sheet.
// r: radius. burst: crush depth where the skin tears, as a part of the height.
// skin: two layers of burst rubber, flat on the bed.
export const BALL = { r: 0.5, burst: 0.58, skin: 0.035 };

const H = () => 2 * BALL.r;
// The depth where the ball bursts.
export const burstAt = () => BALL.burst * H();
// A burst ball once the ram has gone past the burst depth.
export const isBurst = (dmax: number) => dmax >= burstAt();

// Force against crush depth. Air pressure climbs as the ball flattens;
// past the burst there is nothing, until the ram meets the flat skin.
export function ballLoad(d: number, dmax = 0) {
  if (d <= 0) return 0;
  const flat = H() - BALL.skin;
  if (!isBurst(dmax) && d < burstAt()) return 0.9 * (d / burstAt()) ** 1.8;
  if (d < flat) return 0;
  return (d - flat) / 0.003;
}
// Before the burst the ball keeps no dent.
export const ballElastic = (dmax: number) => !isBurst(dmax);

// A point of the whole ball, squashed between plates a gap g apart.
// y: height on the unit sphere, -1 to 1. Returns [height above the bed, radial scale].
export function squash(y: number, g: number, out: number[]) {
  const R = BALL.r, s = Math.min(1, g / H());
  // Flatter caps the harder it presses; the waist bulges out to keep the skin.
  const flat = 1 + 0.6 * (1 - s);
  out[0] = Math.max(-g / 2, Math.min(g / 2, R * y * s * flat)) + g / 2;
  out[1] = 1 + 0.55 * (1 - s) * (1 - y * y) ** 0.7;
  return out;
}

// A point of the burst skin: the top half lies over the bottom half.
// t: polar angle from the top, 0 to pi. g: the gap. Returns [height, distance out].
export function skin(t: number, g: number, out: number[]) {
  const R = BALL.r, spread = R * 1.35;
  const top = t < Math.PI / 2;
  const f = top ? t / (Math.PI / 2) : (Math.PI - t) / (Math.PI / 2);
  // The rim folds over between the two layers.
  const layer = top ? Math.max(BALL.skin, g) - 0.008 : 0.008;
  const rim = smoothRim(f);
  out[0] = layer + (Math.max(BALL.skin, g) / 2 - layer) * rim;
  out[1] = spread * f;
  return out;
}
const smoothRim = (f: number) => { const x = Math.max(0, (f - 0.85) / 0.15); return x * x * (3 - 2 * x); };
