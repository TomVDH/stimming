// The zoom: one value z, four stops, two critically damped followers.
// K: the followers, magnets and sticky stops come from starchart/main.js.
// z counts doublings outward: 0 is the long lens, 7 is x32.

export const LONG = 0, WIDE = 1, FULL = 2, OUT = 7;
// A second push goes past the long lens, four times closer (Tom, 2026-12-06).
export const CLOSE = -2;
// The web goes on past x32 to x128: the edge of what we can see (Tom, 2026-12-06).
export const EDGE = 9;
// A third push goes on through the hall of mirrors to x1024.
export const MIRROR = 12;
// A fourth push goes on to a threshold beyond, at x8192.
export const BEYOND = 15;
// The glide in from x32 to the full view, as Star Chart.
export const GLIDE_MS = 6500;
// Each follower's time constant at Zoom weight 1; the house weight is 2.
const ZOOM_T = 0.22, WEIGHT = 2;
// Zooming in is gently heavier than zooming out.
const ZOOM_IN = 1.18;
// A pause near a stop settles the zoom on it.
const NOTCH_REACH = 0.4, MAGNETS = [LONG, WIDE, FULL];
// Sticky stops: the full view both ways; the long lens on the way in.
// x32, the edge and the mirrors catch the way out.
// Each entry: the stop, then the travel it catches (-1 in, +1 out).
const STICKY: [number, number][] = [[LONG, -1], [FULL, -1], [FULL, 1], [OUT, 1], [EDGE, 1], [MIRROR, 1]];
// A pause of GAP ms ends a gesture; PUSH is the travel that leaves a stop.
const GAP = 220, PUSH = 0.25;
// A hand gesture leads the view by three quarters of a stop at most.
const LEAD = 0.75;

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// One critically damped step toward X (the SmoothDamp integral); T is its time constant.
// Firm: the step never passes X.
export function follow(x: number, X: number, v: number, T: number, dt: number, firm = false): [number, number] {
  const w = 2 / T, k = w * dt, e = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k);
  const c = x - X;
  if (firm && c * (v + w * c) < 0) v = -w * c;
  const tmp = (v + w * c) * dt;
  const nx = X + (c + tmp) * e, nv = (v - w * tmp) * e;
  if (firm && (X - x) * (nx - X) > 0) return [X, 0];
  return [nx, nv];
}

// The smootherstep of the glide, and its slope.
export function glideAt(k: number): [number, number] {
  k = clamp(k);
  return [k * k * k * (k * (6 * k - 15) + 10), 30 * k * k * (k - 1) * (k - 1)];
}

export type Zoom = ReturnType<typeof createZoom>;

// now: a clock in ms; later: a timer, for the magnets. Both are stand-ins in tests.
// max: the farthest z for the object shown.
export function createZoom(opts: { calm: () => boolean; max?: () => number; now?: () => number; later?: (fn: () => void, ms: number) => unknown; cancel?: (id: unknown) => void }) {
  const now = opts.now ?? (() => performance.now());
  const later = opts.later ?? ((fn, ms) => setTimeout(fn, ms));
  const cancel = opts.cancel ?? (id => clearTimeout(id as number));
  const max = opts.max ?? (() => OUT);
  const cam = { z: OUT, aim: OUT, to: OUT, v: 0, va: 0, moving: false, snap: false, glide: null as null | { from: number; t0: number } };
  const stick = { at: null as number | null, dir: 0, armed: false, push: 0, last: 0 };
  let settle: unknown = null;

  function springTo(z: number) {
    z = clamp(z, CLOSE, max());
    cam.glide = null;
    cam.snap = false;
    cam.to = z;
    // A turn back drops the hidden follower's speed; the view's own speed stays.
    if ((z - cam.aim) * cam.va < 0) cam.va = 0;
    if (opts.calm()) { cam.z = cam.aim = z; cam.v = cam.va = 0; cam.moving = false; }
    else cam.moving = true;
  }
  function zoomBy(dz: number) {
    if (!dz) return;
    const t = now(), fresh = t - stick.last > GAP, dir = Math.sign(dz);
    stick.last = t;
    if (stick.at === cam.to && stick.dir === dir) {
      // Trackpad momentum from the catching gesture stays absorbed.
      if (fresh) stick.armed = true;
      if (!stick.armed || (stick.push += Math.abs(dz)) < PUSH) return;
      dz = dir * stick.push;
    } else {
      const hit = STICKY.find(([n, d]) => d === dir && (cam.to - n) * d < 0 && (cam.to + dz - n) * d >= 0);
      if (hit) {
        Object.assign(stick, { at: hit[0], dir, armed: false, push: 0 });
        return springTo(hit[0]);
      }
    }
    stick.at = null;
    const lead = Math.max(LEAD, Math.abs(cam.to - cam.z));
    springTo(clamp(cam.to + dz, cam.z - lead, cam.z + lead));
    if (settle != null) cancel(settle);
    settle = later(() => {
      // A magnet pulls ahead, so it never undoes an inward step.
      const m = MAGNETS.find(n => Math.abs(cam.to - n) < NOTCH_REACH && ((n - cam.to) * dz >= 0 || (n === FULL && dz > 0)));
      if (m != null && cam.to !== m) { springTo(m); cam.snap = true; }
    }, 160);
  }
  // L: long lens to full, full or farther to wide, wide to long lens.
  function toggleLens() {
    springTo(cam.to < 0.5 ? FULL : cam.to > 1.5 ? WIDE : LONG);
  }
  // Every visit opens at x32 and glides in to the full view.
  function glideIn() {
    Object.assign(cam, { z: OUT, aim: OUT, to: FULL, v: 0, va: 0, snap: false });
    if (opts.calm()) { cam.z = cam.aim = FULL; cam.moving = false; return; }
    cam.glide = { from: OUT, t0: now() };
    cam.moving = true;
  }
  // Steps the zoom; true while it moves.
  function step(dt: number) {
    if (!cam.moving) return false;
    if (cam.glide) {
      const { from, t0 } = cam.glide, k = clamp((now() - t0) / GLIDE_MS);
      const [s, ds] = glideAt(k);
      cam.z = cam.aim = from + (cam.to - from) * s;
      // The followers take over at this speed if a hand zoom interrupts.
      cam.v = cam.va = (cam.to - from) * ds / (GLIDE_MS / 1000);
      if (k >= 1) { cam.z = cam.aim = cam.to; cam.v = cam.va = 0; cam.moving = false; cam.glide = null; }
      return true;
    }
    const T = ZOOM_T * WEIGHT * (cam.to < cam.z ? ZOOM_IN : 1) * (cam.snap ? 0.5 : 1);
    [cam.aim, cam.va] = follow(cam.aim, cam.to, cam.va, T, dt, true);
    [cam.z, cam.v] = follow(cam.z, cam.aim, cam.v, T, dt, true);
    cam.z = clamp(cam.z, CLOSE, max());
    if (Math.abs(cam.to - cam.z) < 2e-4 && Math.abs(cam.v) < 2e-3 && Math.abs(cam.va) < 2e-3) {
      cam.z = cam.aim = cam.to; cam.v = cam.va = 0; cam.moving = false;
    }
    return true;
  }
  return { cam, springTo, zoomBy, toggleLens, glideIn, step };
}

// A frame: the point the camera aims at, in the object's frame, and the half width it shows.
export type Frame = { at: [number, number, number]; hw: number };

// The frame at z: the stops blend in log width.
// Past the full view and inside the long lens, the width doubles per step.
export function frameAt(z: number, stops: { long: Frame; wide: Frame; full: Frame }): Frame {
  const seg = (a: Frame, b: Frame, k: number): Frame => ({
    at: [a.at[0] + (b.at[0] - a.at[0]) * k, a.at[1] + (b.at[1] - a.at[1]) * k, a.at[2] + (b.at[2] - a.at[2]) * k],
    hw: a.hw * Math.pow(b.hw / a.hw, k),
  });
  if (z < LONG) return { at: stops.long.at, hw: stops.long.hw * Math.pow(2, z - LONG) };
  if (z <= WIDE) return seg(stops.long, stops.wide, clamp(z - LONG, 0, 1));
  if (z <= FULL) return seg(stops.wide, stops.full, clamp(z - WIDE, 0, 1));
  return { at: stops.full.at, hw: stops.full.hw * Math.pow(2, z - FULL) };
}
