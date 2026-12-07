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
  // This rise above the press, in stage heights, gives the full pitch.
  rise: 0.4,
};
const MAX_PITCH = 30 * Math.PI / 180;
const MAX_HEADING = 35 * Math.PI / 180;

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
// A release high above the press lobs the stone; a low one keeps it flat.
export function flick(path: Sample[], press: { x: number; y: number }, height: number): Throw | null {
  if (path.length < 2) return null;
  const v = velocity(path);
  const speed = Math.min(FLICK.max, Math.hypot(v.x, v.y) / height * FLICK.gain);
  if (v.y >= 0 || speed < FLICK.min) return null;
  const rise = (press.y - path[path.length - 1].y) / height;
  return {
    speed,
    pitch: Math.max(0, Math.min(1, rise / FLICK.rise)) * MAX_PITCH,
    heading: Math.max(-MAX_HEADING, Math.min(MAX_HEADING, Math.atan2(v.x, -v.y))),
  };
}
