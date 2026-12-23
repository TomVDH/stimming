// Seconds in the recording, before playback speed changes.
export const PASS_SECONDS = 12.024;

function fade(v: number) {
  const u = Math.min(1, Math.max(0, v));
  return u * u * (3 - 2 * u);
}

// Integrate a smooth speed change without depending on the frame rate.
function ramp(t: number, start: number, span: number) {
  const u = Math.min(1, Math.max(0, (t - start) / span));
  return span * u ** 3 * (1 - .5 * u) + Math.max(0, t - start - span);
}

/** The rear axle follows the bend. The nose swings wider. */
export function turnAt(t: number, toFront: boolean) {
  if (t <= 0 || t >= PASS_SECONDS) return null;
  // Brake to a crawl, wait for the crossing, then pull away.
  const r = 5.6, lane = 8.6, end = r * Math.PI / 2;
  const distance = 3.1 * (t - 2) - 2.84 * ramp(t, 1.35, 1.3)
    + 3.4 * ramp(t, 3.18, 1.65);
  const arc = Math.max(0, Math.min(distance, end)) / r;
  // Ease the wheel in. Unwind the last few degrees after the bend.
  const angle = (ramp(distance, -.75, 1.5) - ramp(distance, end - .85, 1.7)) / r
    + .047 * fade((distance - end + 1.7) / 2.6) * fade((end + 5 - distance) / 4.1);
  const s = Math.sin(angle), c = Math.cos(angle);
  const x = lane - r + r * Math.cos(arc) - Math.max(0, distance - end);
  const z = lane + r - r * Math.sin(arc) - Math.min(0, distance);
  const white = fade((t - .65) / 2.25) * fade((6.45 - t) / 1.25);
  const red = fade((t - 6.45) / 1.35) * fade((11.7 - t) / 2.6);
  return toFront ? { x, z, dx: -s, dz: -c, white, red }
    : { x: z, z: x, dx: -c, dz: -s, white, red };
}
