// The camera rig: a plain orbit and zoom, or the crest views.
// The crest views zoom through four stops, with the night-side swing and the sway.
// Every input sets a target; two critically damped followers carry the view, as Star Chart.
import { reduced } from '../../../shared/stim.js';
import { FIT_Z, HOME, NOTCH, Z_MAX, clamp, distanceFor, ease, eyeDir, follow, glide, orbitScale, pullBack, sinkTo, weights } from './zoom.ts';
import type { View } from './view.ts';

// One framing: the phase angle and lens in degrees.
// size is the world's radius in short half-sides of the open stage.
// across and up move its centre, in half-widths and half-heights.
// sink runs from 0, the orbit plane, to 1, the equator plane opened by the blade angle.
export type Stop = { phase: number; lens: number; size: number; across: number; up: number; sink: number };
export type Stops = { long: Stop; wide: Stop; full: Stop; blade: number; weight: number };

// Every visit opens far out and glides in to the full view.
export const GLIDE_MS = 6500;
// Magnet notches: a pause near a stop settles the zoom on it.
const NOTCH_REACH = 0.4, MAGNETS = [0, 1, NOTCH];
// Sticky stops: the full view on the way in, the wide view both ways.
// Each entry: the stop, then the travel that it catches (-1 in, +1 out).
const STICKY: [number, number][] = [[NOTCH, -1], [1, -1], [1, 1]];
// A pause of GAP ms ends a gesture; PUSH is the travel that leaves a stop.
const GAP = 220, PUSH = 0.15;
// A hand gesture leads the view by one stop at most.
const LEAD = 1;
// Each follower's time constant at Zoom weight 1.
const ZOOM_T = 0.16;
// Zooming in is gently heavier than zooming out.
const ZOOM_IN = 1.18;
// The drag orbits the eye: half a turn per stage height.
// The eye stays within 83 degrees of the orbit plane, so it never flips at a pole.
const ORBIT_K = Math.PI, PITCH_MAX = 1.45, DRAG_T = 0.08, HOME_T = 0.65;
// Zoomed in, the orbit's height stays near the stop's eye, clear of the poles.
// The limit in radians: 0.2 at the long lens, 0.35 wide, free from the full view.
const crestLimit = (z: number) => z >= NOTCH ? PITCH_MAX : z >= 1 ? 0.35 + (PITCH_MAX - 0.35) * ease(z - 1) : 0.2 + 0.15 * z;
// The plain orbit keeps 63 degrees of height at the nearest zoom.
const orbitLimit = (z: number) => z >= NOTCH ? PITCH_MAX : 1.1 + (PITCH_MAX - 1.1) * ease(z / NOTCH);
// The plain zoom's follower time constant, in seconds.
const ORBIT_ZOOM_T = 0.12;
// Close in, a drag turns slower, so the ground keeps up with the hand.
const ORBIT_SLOW = 0.04;
// The sway: a slow drift of the view, a share of the short half-side.
// Full on the long lens, half on the wide view, none from the full view out.
const SWAY_A = 0.006;
const swayWeight = (z: number) => z <= 1 ? 1 - 0.5 * ease(clamp(z)) : 0.5 * (1 - ease(clamp(z - 1)));
const DEG = Math.PI / 180;

export type Rig = ReturnType<typeof makeRig>;

export function makeRig(o: {
  view: View;
  stops: () => Stops;
  // The picked world's axis, before the drag turns it.
  axis: () => [number, number, number];
  // The full view's world radius in pixels, from the world's box.
  fullRadius: () => number;
  // The plain orbit's lens in degrees, from the player's setting.
  lens: () => number;
  // True for the plain orbit and zoom; false for the crest views.
  orbit: () => boolean;
  onMove?: (z: number, to: number) => void;
  onArrive?: (from: number) => void;
}) {
  const z0 = reduced() ? FIT_Z : Z_MAX;
  const cam = {
    z: z0, aim: z0, to: z0, from: z0,
    v: 0, va: 0, moving: false,
    glide: null as null | { from: number; t0: number; ms: number },
    snap: false, arrived: true,
    // The eye's distance and the full view's, in radii.
    d: 2, dFull: 2,
    // The orbit's lens in degrees, where First light sets one; 0 is the full view's.
    tele: 0,
  };
  const pitchLimit = (z: number) => o.orbit() ? orbitLimit(z) : crestLimit(z);
  // The orbit's offsets from the stop's own eye, in radians.
  const turn = { pitch: 0, yaw: 0, vp: 0, vy: 0, goalP: 0, goalY: 0, goalP0: 0, goalY0: 0, dragging: false, homing: false, moving: false, e: 0, roll: 0 };
  const sway = { t: 0, x: 0, y: 0 };
  const stick = { at: null as number | null, dir: 0, armed: false, push: 0, last: 0 };
  let settle: ReturnType<typeof setTimeout> | undefined;

  const mode = () => cam.z < 0.5 ? 'long' : cam.z < 1.5 ? 'wide' : 'full';
  // The orbit works at every zoom.
  const canTurn = () => true;

  function springTo(z: number) {
    z = clamp(z, 0, Z_MAX);
    cam.glide = null;
    cam.snap = false;
    if (!cam.moving) { cam.from = cam.z; cam.arrived = false; }
    cam.to = z;
    // A turn back drops the hidden follower's speed; the view's own speed stays.
    if ((z - cam.aim) * cam.va < 0) cam.va = 0;
    // Reduced motion jumps straight to the target.
    if (reduced()) {
      cam.z = cam.aim = z; cam.v = cam.va = 0; cam.moving = false;
      arrive();
    } else cam.moving = true;
    o.onMove?.(cam.z, cam.to);
  }

  // The wheel, a pinch and the - and = keys move the zoom by dz.
  function zoomBy(dz: number) {
    if (!dz) return;
    // The plain zoom has no stops, magnets or sticky views.
    if (o.orbit()) { springTo(cam.to + dz); return; }
    const now = performance.now(), fresh = now - stick.last > GAP, dir = Math.sign(dz);
    stick.last = now;
    if (stick.at === cam.to && stick.dir === dir) {
      // Trackpad momentum from the catching gesture stays absorbed.
      if (fresh) stick.armed = true;
      if (!stick.armed || (stick.push += Math.abs(dz)) < PUSH) return;
      dz = dir * stick.push;
    } else {
      const hit = STICKY.find(([n, d]) => d === dir && (cam.to - n) * d < 0 && (cam.to + dz - n) * d >= 0);
      if (hit) {
        Object.assign(stick, { at: hit[0], dir, armed: false, push: 0 });
        springTo(hit[0]);
        return;
      }
    }
    stick.at = null;
    // A lead that is already longer, from L or the rail, stays.
    const lead = Math.max(LEAD, Math.abs(cam.to - cam.z));
    springTo(clamp(cam.to + dz, cam.z - lead, cam.z + lead));
    clearTimeout(settle);
    settle = setTimeout(() => {
      // A magnet pulls ahead, so it never undoes an inward step.
      const m = MAGNETS.find(n => Math.abs(cam.to - n) < NOTCH_REACH && ((n - cam.to) * dz >= 0 || (n === NOTCH && dz > 0)));
      if (m != null && cam.to !== m) { springTo(m); cam.snap = true; }
    }, 160);
  }

  function arrive() {
    if (cam.arrived || cam.moving) return;
    cam.arrived = true;
    o.onArrive?.(cam.from);
  }

  function stepZoom(dt: number) {
    if (!cam.moving) return false;
    if (cam.glide) {
      const [s, ds] = glide((performance.now() - cam.glide.t0) / cam.glide.ms), { from, ms } = cam.glide;
      cam.z = cam.aim = from + (cam.to - from) * s;
      // The followers take over at this speed if a hand zoom interrupts.
      cam.v = cam.va = (cam.to - from) * ds / (ms / 1000);
      if (performance.now() - cam.glide.t0 >= ms) { cam.z = cam.aim = cam.to; cam.v = cam.va = 0; cam.moving = false; cam.glide = null; }
    } else {
      const T = o.orbit() ? ORBIT_ZOOM_T : ZOOM_T * o.stops().weight * (cam.to < cam.z ? ZOOM_IN : 1) * (cam.snap ? 0.5 : 1);
      [cam.aim, cam.va] = follow(cam.aim, cam.to, cam.va, T, dt, true);
      [cam.z, cam.v] = follow(cam.z, cam.aim, cam.v, T, dt, true);
      if (Math.abs(cam.to - cam.z) < 2e-4 && Math.abs(cam.v) < 2e-3 && Math.abs(cam.va) < 2e-3) {
        cam.z = cam.aim = cam.to; cam.v = cam.va = 0; cam.moving = false;
      }
    }
    arrive();
    o.onMove?.(cam.z, cam.to);
    return true;
  }

  // The orbit follows the hand and stays where it is left.
  function stepTurn(dt: number) {
    // A zoom in pulls a steep orbit back inside the limit.
    const lim = pitchLimit(cam.z);
    if (Math.abs(turn.goalP) > lim) { turn.goalP = clamp(turn.goalP, -lim, lim); turn.moving = true; }
    const tp = turn.goalP, ty = turn.goalY;
    if (!turn.dragging && !turn.moving) return false;
    if (reduced()) { turn.pitch = tp; turn.yaw = ty; turn.vp = turn.vy = 0; turn.moving = turn.homing = false; return false; }
    const T = turn.homing ? HOME_T : DRAG_T;
    [turn.pitch, turn.vp] = follow(turn.pitch, tp, turn.vp, T, dt, true);
    [turn.yaw, turn.vy] = follow(turn.yaw, ty, turn.vy, T, dt, true);
    const still = Math.abs(turn.pitch - tp) + Math.abs(turn.yaw - ty) + Math.abs(turn.vp) + Math.abs(turn.vy) < 1e-4;
    if (still) { turn.pitch = tp; turn.yaw = ty; turn.vp = turn.vy = 0; turn.moving = turn.homing = false; }
    return !still;
  }

  // L and the rail bring the stop's own eye back, the short way round.
  function home() {
    const wrap = Math.round(turn.yaw / (2 * Math.PI)) * 2 * Math.PI;
    turn.yaw -= wrap;
    Object.assign(turn, { goalP: 0, goalY: 0, homing: true, moving: true });
  }

  // The sway runs with the drift clock; pace eases it out asleep.
  function stepSway(dt: number, pace: number) {
    const a = reduced() || o.orbit() ? 0 : SWAY_A * swayWeight(cam.z) * pace;
    sway.t += dt;
    const T = sway.t * 2 * Math.PI;
    sway.x = a * (0.6 * Math.sin(T / 13.7) + 0.4 * Math.sin(T / 7.9 + 1.3));
    sway.y = a * (0.6 * Math.sin(T / 11.3 + 0.7) + 0.4 * Math.sin(T / 6.1 + 2.1));
  }

  // Stands the camera for the zoom, the swing, the sway and the orbit.
  function place() {
    const S = o.stops(), [wl, ww, wf] = weights(cam.z);
    if (o.orbit()) {
      // The plain orbit: the full view's eye and lens, nearer or farther.
      const { h, offset } = o.view.frame();
      const L = cam.tele || o.lens() || S.full.lens;
      cam.dFull = distanceFor(o.fullRadius(), h, L);
      cam.d = distanceFor(o.fullRadius() * orbitScale(cam.z, o.view.globeRadius() / o.fullRadius()), h, L);
      turn.e = 0;
      const dir = eyeDir(turn.yaw, clamp(turn.pitch, -PITCH_MAX, PITCH_MAX));
      o.view.place({ eye: [dir[0] * cam.d, dir[1] * cam.d, dir[2] * cam.d], lens: L, shift: [0, offset], roll: turn.roll });
      return;
    }
    const mix = (k: keyof Stop) => wl * S.long[k] + ww * S.wide[k] + wf * S.full[k];
    const { w, h, open, offset } = o.view.frame();
    const W = w / 2, H = open / 2, side = Math.min(W * 1.25, H);
    // Sizes blend on a log scale; the full view's comes from the world's box.
    const rpx = Math.exp(wl * Math.log(S.long.size * side) + ww * Math.log(S.wide.size * side) + wf * Math.log(o.fullRadius())) / pullBack(cam.z);
    const lens = Math.exp(wl * Math.log(S.long.lens) + ww * Math.log(S.wide.lens) + wf * Math.log(S.full.lens));
    // The swing: round toward the night side, and down toward the equator plane.
    const psi = (mix('phase') - S.full.phase) * DEG;
    const e = mix('sink') * sinkTo(psi, o.axis(), S.blade * DEG);
    turn.e = e;
    const d = distanceFor(rpx, h, lens);
    const dir = eyeDir(psi + turn.yaw, clamp(e + turn.pitch, -PITCH_MAX, PITCH_MAX));
    const dx = mix('across') * W + sway.x * side, dy = mix('up') * H + sway.y * side;
    o.view.place({ eye: [dir[0] * d, dir[1] * d, dir[2] * d], lens, shift: [dx, dy + offset], roll: turn.roll });
  }

  return {
    cam, turn,
    get mode() { return mode(); },
    canTurn,
    springTo, zoomBy, home,
    // L steps long lens, full, wide, then round again, from the stop's own eye.
    // In the plain orbit, L goes back to the full view.
    lens() { home(); springTo(o.orbit() || cam.to < 0.5 ? NOTCH : cam.to > 1.5 ? 1 : 0); },
    // Glides in to the home stop, or to z, on an even S-curve over ms.
    glideIn(ms = GLIDE_MS, z = HOME) {
      springTo(z);
      if (cam.moving) cam.glide = { from: cam.z, t0: performance.now(), ms };
    },
    // Steps the rig; true while the zoom or the drag needs every frame.
    step(dt: number, pace: number) {
      const zooming = stepZoom(dt), turning = stepTurn(dt);
      stepSway(dt, pace);
      place();
      return zooming || turning;
    },
    busy: () => cam.moving || turn.dragging || turn.moving,
    // A drag right swings the eye left, so the world turns with the hand.
    drag(dxPx: number, dyPx: number, cssH: number) {
      const near = o.orbit() ? clamp((cam.d - 1) / (cam.dFull - 1), ORBIT_SLOW, 1) : 1;
      const k = ORBIT_K * near / Math.max(320, cssH);
      const lim = pitchLimit(cam.z);
      turn.goalP = clamp(turn.goalP0 + dyPx * k, Math.max(-lim, -PITCH_MAX - turn.e), Math.min(lim, PITCH_MAX - turn.e));
      turn.goalY = turn.goalY0 - dxPx * k;
      turn.moving = true;
    },
    grab(on: boolean) {
      turn.dragging = on;
      if (on) { turn.homing = false; turn.goalP0 = turn.goalP; turn.goalY0 = turn.goalY; }
    },
  };
}
