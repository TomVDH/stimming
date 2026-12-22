// Seconds in the recording, before playback speed changes.
export const PASS_SECONDS = 12.024;

/** Turn from behind the viewer into either street. */
export function turnAt(t: number, toFront: boolean) {
  if (t <= 0 || t >= PASS_SECONDS) return null;
  // A quarter circle joins two straight lanes at constant speed.
  const r = 6, lane = 8.6, speed = 3.05;
  const distance = (t - 3) * speed;
  const angle = Math.min(Math.PI / 2, Math.max(0, distance / r));
  const s = Math.sin(angle), c = Math.cos(angle);
  const x = lane - r + r * c - Math.max(0, distance - r * Math.PI / 2);
  const z = lane + r - r * s - Math.min(0, distance);
  const fade = (v: number) => {
    const u = Math.min(1, Math.max(0, v));
    return u * u * (3 - 2 * u);
  };
  const white = fade((t - 1) / 2.5) * fade((9 - t) / 3);
  const red = fade((t - 5.9) / 1.8) * fade((11.7 - t) / 2.6);
  return toFront ? { x, z, dx: -s, dz: -c, white, red }
    : { x: z, z: x, dx: -c, dz: -s, white, red };
}
