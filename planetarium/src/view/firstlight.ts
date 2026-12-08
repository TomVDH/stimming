// First light: a world's glide in, seen through the probe that first imaged it.
// The picture holds after the glide, then dissolves into the live view.
// Tom, 2026-12-06: "emulate the first good image made of it with the probe that made it".
// A world with a pose shows its live globe as a famous photo framed it.
// Tom, 2026-12-07: "the actual 3d planet on the same posish as the photo".
import { Vector3, type Object3D } from 'three/webgpu';
import type { BandNumbers, ProbeNumbers } from '../../../shared/probecam.js';
import type { WorldId } from '../world/bodies.ts';
import type { Post } from './post.ts';
import { GLIDE_MS } from './rig.ts';
import { FULL_LENS } from './view.ts';
import { FIT_Z, eyeDir } from './zoom.ts';

const DEG = Math.PI / 180;

// A photo's framing, in degrees: the eye's azimuth, elevation and roll, then the facing longitude.
// yaw counts from the full view's eye; the Sun is at -60.
// lens is the glide's lens in degrees, where it is not the default.
export type Pose = { yaw: number; pitch: number; roll: number; lon: number; lens?: number };

// Each world's first good image: a camera and a band from the shared module.
// glide is the glide in's time in ms, where it differs.
export const FIRST: Partial<Record<WorldId, { camera: string | null; band: string | null; pose?: Pose; glide?: number }>> = {
  // Mariner 10, 5 February 1974: Venus's cloud markings, first seen in UV.
  // The probe stood about 720,000 km out, the Sun to the left; a 1 degree lens puts the eye there.
  venus: { camera: 'mariner10', band: 'uv', pose: { yaw: -25, pitch: 0, roll: 0, lon: 0, lens: 1 }, glide: 10000 },
  // Luna 3, 7 October 1959: the first picture of the far side, on film.
  // The probe stood about 65,000 km out, the Sun behind it; a 3 degree lens puts the eye there.
  // The Moon's map sits 180 degrees round: lon -60 faces 120 east.
  moon: { camera: 'luna3', band: null, pose: { yaw: -60, pitch: 5, roll: 0, lon: -60, lens: 3 }, glide: 10000 },
  // Voyager 1, 9 January 1979 (PIA01509): a 26 degree phase, the Sun to the right.
  // The eye sits 5 degrees south; the Great Red Spot sits below the centre.
  // Apollo 17, 7 December 1972 (AS17-148-22727): the Blue Marble, the Sun behind the camera.
  // The crew stood about 5.5 radii out; a 21 degree lens puts the eye there.
  // The Hasselblad on Ektachrome (Tom, 2026-12-07: 'Yes, build it').
  earth: { camera: 'apollo', band: null, pose: { yaw: -60, pitch: -24, roll: 0, lon: 220, lens: 21 }, glide: 10000 },
  jupiter: { camera: 'voyager', band: null, pose: { yaw: -86, pitch: 3, roll: -13, lon: 131 }, glide: 10000 },
};

// After the glide, the old picture holds this long.
const HOLD_MS = 1500;
const FADE_MS = 2500;
// A posed world fades over 4 s.
const POSE_FADE_MS = 4000;
// After the fade, a posed eye turns back to the full view's over 8 s.
const RETURN_MS = 8000;
// A posed world's lens by default, in degrees: the eye stands about 750 radii out.
// Tom, 2026-12-07: "realistic sizes here and camera behaviour".
const TELE = 0.2;
// Reduced motion has no glide: the picture holds longer instead.
const HOLD_STILL_MS = 3000;

// An even S-curve from 0 to 1.
const ease = (k: number) => k * k * (3 - 2 * k);

// On while a posed globe stands still for its photo.
// off turns a locked moon away from its lock, in radians.
export const posed = { on: false, off: 0 };

// Where a visit lands: the whole disc, for every world.
export const landOf = (_id: WorldId) => FIT_Z;

// The glide in's time for a world.
export const glideOf = (id: WorldId) => FIRST[id]?.glide ?? GLIDE_MS;

// Turns the globe so the pose's longitude faces the eye.
// The sphere's UV puts longitude a at (-cos a, sin a) in x and z.
const p = new Vector3(), c = new Vector3(), eye = new Vector3();
function face(spin: Object3D, pose: Pose) {
  const a = pose.lon * DEG, b = pose.pitch * DEG;
  eye.set(...eyeDir(pose.yaw * DEG, b));
  let best = 0, top = -2;
  for (let i = 0; i < 720; i++) {
    spin.rotation.y = i / 720 * 2 * Math.PI;
    spin.updateWorldMatrix(true, false);
    spin.getWorldPosition(c);
    p.set(-Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)).applyMatrix4(spin.matrixWorld).sub(c).normalize();
    const d = p.dot(eye);
    if (d > top) { top = d; best = spin.rotation.y; }
  }
  spin.rotation.y = best;
}

export function makeFirstLight(o: {
  post: Post;
  probeOf: (cam: string) => ProbeNumbers | null;
  bandOf: (id: string) => BandNumbers | null;
  world: () => WorldId;
  // The world's turning globe.
  spin: (id: WorldId) => Object3D;
  // True for a moon that keeps one face to its world.
  locked: (id: WorldId) => boolean;
  // Sets the eye's azimuth, elevation and roll in radians; false while the player turns the view.
  aim: (yaw: number, pitch: number, roll: number) => boolean;
  // Sets the orbit's lens in degrees; 0 gives the player's lens back.
  lens: (deg: number) => void;
  // The player's orbit lens in degrees.
  open: () => number;
  // Puts the player's own camera and filter back.
  restore: () => void;
  request: () => void;
}) {
  let on: WorldId | null = null, timer = 0, raf = 0, back = 0;
  // Ends First light; restore puts the player's settings back.
  const end = (restore: boolean) => {
    if (!on) return;
    on = null;
    posed.on = false;
    posed.off = 0;
    o.lens(0);
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    o.post.fade(1);
    if (restore) o.restore();
  };
  // The eye turns back from the pose; a drag or a world change stops it.
  // The globe turns with the eye, so its face holds still and only the light moves.
  // A locked moon turns back to its lock instead.
  const turnBack = (id: WorldId, yaw: number, pitch: number, roll: number, off: number) => {
    const t0 = performance.now(), spin = o.spin(id), a0 = spin.rotation.y;
    posed.on = true;
    posed.off = off;
    let free = false;
    const tick = () => {
      if (o.world() !== id) { posed.on = false; posed.off = 0; o.lens(0); return; }
      const k = Math.min(1, (performance.now() - t0) / RETURN_MS);
      const r = 1 - ease(k);
      // The lens opens to the player's as the eye comes in; the size holds.
      o.lens(Math.exp(r * Math.log(FIRST[id]?.pose?.lens ?? TELE) + (1 - r) * Math.log(o.open() || FULL_LENS)));
      // A drag frees the eye; the lens still opens.
      if (!free && !o.aim(yaw * r, pitch * r, roll * r)) { free = true; posed.on = false; }
      if (off) posed.off = off * r;
      else if (!free) spin.rotation.y = a0 + yaw * r - yaw;
      o.request();
      if (k < 1) back = requestAnimationFrame(tick);
      else { posed.on = false; posed.off = 0; o.lens(0); }
    };
    tick();
  };
  const dissolve = (ms: number) => {
    const t0 = performance.now();
    const tick = () => {
      if (on !== o.world()) { end(true); return; }
      const k = Math.min(1, (performance.now() - t0) / ms);
      o.post.fade(1 - ease(k));
      o.request();
      if (k < 1) raf = requestAnimationFrame(tick);
      else { const id = on, f = id && FIRST[id], off = posed.off; end(true); if (f && f.pose) turnBack(id, f.pose.yaw * DEG, f.pose.pitch * DEG, f.pose.roll * DEG, off); }
    };
    tick();
  };
  // Puts the probe's picture and the pose on, with no timer.
  const prime = (id: WorldId) => {
    const f = FIRST[id], cam = f?.camera ? o.probeOf(f.camera) : null;
    if (!f || (f.camera && !cam)) return null;
    on = id;
    cancelAnimationFrame(back);
    posed.on = false;
    o.lens(0);
    // The eye and the globe stand as the photo saw them.
    if (f.pose) {
      o.lens(f.pose.lens ?? TELE);
      o.aim(f.pose.yaw * DEG, f.pose.pitch * DEG, f.pose.roll * DEG);
      const s = o.spin(id), a = s.rotation.y - posed.off;
      face(s, f.pose);
      // A locked moon keeps the turn as an offset from its lock, the short way round.
      posed.off = o.locked(id) ? Math.atan2(Math.sin(s.rotation.y - a), Math.cos(s.rotation.y - a)) : 0;
      posed.on = true;
    }
    o.post.probe(cam);
    o.post.band(f.band ? o.bandOf(f.band) : null);
    o.post.fade(1);
    o.request();
    return f;
  };
  return {
    // Primes at boot, so the first frame already shows the probe's picture.
    // Tom, 2026-12-07: "preloads properly so that filter can init immediately".
    prime: (id: WorldId) => { prime(id); },
    // Starts at the glide; glideMs is 0 under reduced motion.
    start(id: WorldId, glideMs: number) {
      const f = prime(id);
      if (!f) return;
      const ms = f.pose ? POSE_FADE_MS : FADE_MS;
      timer = window.setTimeout(() => dissolve(ms), glideMs ? glideMs + HOLD_MS : HOLD_STILL_MS);
    },
    // A world change or a new setting ends it at once.
    stop: () => end(true),
    cancel: () => end(false),
  };
}
