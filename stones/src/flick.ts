// Reads a throw from the pointer path.
import type { Throw } from './skip.ts';

// t in ms, x and y in CSS pixels.
export interface Sample { t: number; x: number; y: number }

export const FLICK = {
  // The speed comes from this last part of the path.
  window: 80,
  // m/s for one stage height a second.
  gain: 6,
  min: 3,
  max: 22,
  // Each throw leaves this many degrees up from level.
  pitch: 4,
};
const MAX_HEADING = 35 * Math.PI / 180;

// The stone heads for the far shore straight above x.
// x and the sizes are in stage pixels; fov is the lens, top to bottom, in degrees.
export function aimAt(x: number, width: number, height: number, fov: number) {
  const focal = height / 2 / Math.tan(fov * Math.PI / 360);
  return Math.max(-MAX_HEADING, Math.min(MAX_HEADING, Math.atan((x - width / 2) / focal)));
}

// Pointer velocity over the last window, in pixels a second.
export function velocity(path: Sample[]) {
  const end = path[path.length - 1];
  const from = end.t - FLICK.window;
  let i = path.length - 1;
  while (i > 0 && path[i].t > from) i--;
  const a = path[i], b = path[i + 1] ?? a;
  // The window's start falls between two samples.
  const k = b.t > a.t ? Math.max(0, (from - a.t) / (b.t - a.t)) : 0;
  const x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k;
  const dt = (end.t - Math.max(from, a.t)) / 1000;
  return dt > 0 ? { x: (end.x - x) / dt, y: (end.y - y) / dt } : { x: 0, y: 0 };
}

// Up the screen is forward.
// The release point does not matter, so a long swipe never lobs.
export function flick(path: Sample[], height: number, heading: number): Throw | null {
  if (path.length < 2) return null;
  const v = velocity(path);
  const speed = Math.min(FLICK.max, Math.hypot(v.x, v.y) / height * FLICK.gain);
  if (v.y >= 0 || speed < FLICK.min) return null;
  return {
    speed,
    pitch: FLICK.pitch * Math.PI / 180,
    heading,
  };
}
