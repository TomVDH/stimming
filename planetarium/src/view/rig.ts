// The camera rig: one zoom through four stops, the night-side swing, the sway, the drag.
// Every input sets a target; two critically damped followers carry the view, as Star Chart.
import { Quaternion, Vector3, type Group } from 'three/webgpu';
import { reduced } from '../../../shared/stim.js';
import { NOTCH, Z_MAX, clamp, distanceFor, ease, eyeDir, follow, glide, pullBack, sinkTo, weights } from './zoom.ts';
import type { View } from './view.ts';

// One framing: the phase angle and lens in degrees.
// size is the world's radius in short half-sides of the open stage.
// across and up move its centre, in half-widths and half-heights.
// sink runs from 0, the orbit plane, to 1, the equator plane opened by the blade angle.
export type Stop = { phase: number; lens: number; size: number; across: number; up: number; sink: number };
export type Stops = { long: Stop; wide: Stop; full: Stop; blade: number; weight: number };

// Every visit opens far out and glides in to the full view.
const GLIDE_MS = 6500;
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
// The drag turns the world up to 0.32 rad, about 18 degrees.
const TURN_MAX = 0.32, DRAG_T = 0.08, BACK_T = 0.65;
// The sway: a slow drift of the view, a share of the short half-side.
// Full on the long lens, half on the wide view, none from the full view out.
const SWAY_A = 0.006;
const swayWeight = (z: number) => z <= 1 ? 1 - 0.5 * ease(clamp(z)) : 0.5 * (1 - ease(clamp(z - 1)));
const DEG = Math.PI / 180;

export type Rig = ReturnType<typeof makeRig>;

export function makeRig(o: {
  view: View;
  turner: Group;
  stops: () => Stops;
  // The picked world's axis, before the drag turns it.
  axis: () => [number, number, number];
  // The full view's world radius in pixels, from the world's box.
  fullRadius: () => number;
  onMove?: (z: number, to: number) => void;
  onArrive?: (from: number) => void;
}) {
  const z0 = reduced() ? NOTCH : Z_MAX;
  const cam = {
    z: z0, aim: z0, to: z0, from: z0,
    v: 0, va: 0, moving: false,
    glide: null as null | { from: number; t0: number },
    snap: false, arrived: true,
  };
  const turn = { pitch: 0, yaw: 0, vp: 0, vy: 0, goalP: 0, goalY: 0, goalP0: 0, goalY0: 0, dragging: false };
  const sway = { t: 0, x: 0, y: 0 };
  const stick = { at: null as number | null, dir: 0, armed: false, push: 0, last: 0 };
  let settle: ReturnType<typeof setTimeout> | undefined;

  const mode = () => cam.z < 0.5 ? 'long' : cam.z < 1.5 ? 'wide' : 'full';
  // The long lens holds still; far out the drag no longer turns the world.
  const canTurn = () => mode() !== 'long' && cam.z < 4;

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
      const [s, ds] = glide((performance.now() - cam.glide.t0) / GLIDE_MS), { from } = cam.glide;
      cam.z = cam.aim = from + (cam.to - from) * s;
      // The followers take over at this speed if a hand zoom interrupts.
      cam.v = cam.va = (cam.to - from) * ds / (GLIDE_MS / 1000);
      if (performance.now() - cam.glide.t0 >= GLIDE_MS) { cam.z = cam.aim = cam.to; cam.v = cam.va = 0; cam.moving = false; cam.glide = null; }
    } else {
      const T = ZOOM_T * o.stops().weight * (cam.to < cam.z ? ZOOM_IN : 1) * (cam.snap ? 0.5 : 1);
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

  // The drag follows the hand; released, the world eases home in about 2 s.
  function stepTurn(dt: number) {
    const dragging = turn.dragging && canTurn();
    const tp = dragging ? turn.goalP : 0, ty = dragging ? turn.goalY : 0;
    if (!dragging && !turn.pitch && !turn.yaw) return false;
    if (reduced()) { turn.pitch = tp; turn.yaw = ty; turn.vp = turn.vy = 0; return false; }
    const T = dragging ? DRAG_T : BACK_T;
    [turn.pitch, turn.vp] = follow(turn.pitch, tp, turn.vp, T, dt, true);
    [turn.yaw, turn.vy] = follow(turn.yaw, ty, turn.vy, T, dt, true);
    const still = Math.abs(turn.pitch - tp) + Math.abs(turn.yaw - ty) + Math.abs(turn.vp) + Math.abs(turn.vy) < 1e-4;
    if (still) { turn.pitch = tp; turn.yaw = ty; turn.vp = turn.vy = 0; }
    return !still;
  }

  // The sway runs with the drift clock; pace eases it out asleep.
  function stepSway(dt: number, pace: number) {
    const a = reduced() ? 0 : SWAY_A * swayWeight(cam.z) * pace;
    sway.t += dt;
    const T = sway.t * 2 * Math.PI;
    sway.x = a * (0.6 * Math.sin(T / 13.7) + 0.4 * Math.sin(T / 7.9 + 1.3));
    sway.y = a * (0.6 * Math.sin(T / 11.3 + 0.7) + 0.4 * Math.sin(T / 6.1 + 2.1));
  }

  const qa = new Quaternion(), qb = new Quaternion(), up = new Vector3(), right = new Vector3();
  // Stands the camera for the zoom, the swing, the sway and the drag.
  function place() {
    const S = o.stops(), [wl, ww, wf] = weights(cam.z);
    const mix = (k: keyof Stop) => wl * S.long[k] + ww * S.wide[k] + wf * S.full[k];
    const { w, h, open, offset } = o.view.frame();
    const W = w / 2, H = open / 2, side = Math.min(W * 1.25, H);
    // Sizes blend on a log scale; the full view's comes from the world's box.
    const rpx = Math.exp(wl * Math.log(S.long.size * side) + ww * Math.log(S.wide.size * side) + wf * Math.log(o.fullRadius())) / pullBack(cam.z);
    const lens = Math.exp(wl * Math.log(S.long.lens) + ww * Math.log(S.wide.lens) + wf * Math.log(S.full.lens));
    // The swing: round toward the night side, and down toward the equator plane.
    const psi = (mix('phase') - S.full.phase) * DEG;
    const e = mix('sink') * sinkTo(psi, o.axis(), S.blade * DEG);
    const d = distanceFor(rpx, h, lens);
    const dir = eyeDir(psi, e);
    const dx = mix('across') * W + sway.x * side, dy = mix('up') * H + sway.y * side;
    o.view.place({ eye: [dir[0] * d, dir[1] * d, dir[2] * d], lens, shift: [dx, dy + offset] });
    // The drag turns the world round the eye's own axes.
    const cm = o.view.camera.matrixWorld.elements;
    right.set(cm[0], cm[1], cm[2]); up.set(cm[4], cm[5], cm[6]);
    o.turner.quaternion.copy(qa.setFromAxisAngle(up, turn.yaw).multiply(qb.setFromAxisAngle(right, turn.pitch)));
  }

  return {
    cam, turn,
    get mode() { return mode(); },
    canTurn,
    springTo, zoomBy,
    // L steps long lens, full, wide, then round again.
    lens() { springTo(cam.to < 0.5 ? NOTCH : cam.to > 1.5 ? 1 : 0); },
    // Glides in to the full view on an even S-curve.
    glideIn() {
      springTo(NOTCH);
      if (cam.moving) cam.glide = { from: cam.z, t0: performance.now() };
    },
    // Steps the rig; true while the zoom or the drag needs every frame.
    step(dt: number, pace: number) {
      const zooming = stepZoom(dt), turning = stepTurn(dt);
      stepSway(dt, pace);
      place();
      return zooming || turning;
    },
    busy: () => cam.moving || turn.dragging || !!turn.pitch || !!turn.yaw,
    drag(dxPx: number, dyPx: number, cssH: number) {
      const k = 0.75 / Math.max(320, cssH);
      turn.goalP = clamp(turn.goalP0 + dyPx * k, -TURN_MAX, TURN_MAX);
      turn.goalY = clamp(turn.goalY0 + dxPx * k, -TURN_MAX, TURN_MAX);
    },
    grab(on: boolean) {
      turn.dragging = on;
      if (on) { turn.goalP0 = turn.pitch; turn.goalY0 = turn.yaw; }
    },
  };
}
