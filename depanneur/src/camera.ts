// The camera moves round the corner and along each shop window. The lens stays fixed.
// The sway is Sonder's, at the same size on the screen.
import type { PerspectiveCamera } from 'three/webgpu';
import { CUT } from './measures.ts';

/** The camera's values; the Dev rows change them. */
export const CAM = {
  /** The hand-held sway: Sonder runs at 0.6. */
  sway: 0.6,
  /** Metres the eye goes aside and up as the cursor crosses the stage. */
  lean: 0.9, rise: 0.35,
  /** Seconds that the eye takes to follow. */
  ease: 2.2,
  /** The drag's damping time and the closest distance from the door. */
  weight: .32, distance: 3.6,
  /** The highest eye that a pan reaches, in metres. A view above it stays put. */
  top: 10,
};
const DOOR = -CUT / 2, TURN = Math.PI / 2;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** The aim follows the eye by this share, as in Sonder. */
const ASIDE = 0.25;
const DEG = Math.PI / 180;
/** Sonder's frame: its width in degrees at 250 mm, and in metres at the tower. */
const SONDER = { wide: 2 * Math.atan(36 / 2 / 250) / DEG, span: 36 * 190 / 250 };

/** Three slow sines: no repeat shows. */
export const swing = (t: number, a: number, b: number, c: number) => Math.sin(t * a) * 0.6 + Math.sin(t * b + 1.7) * 0.3 + Math.sin(t * c + 4.1) * 0.1;

/** loose is the share of the lean that this view takes: close views take less. fixed: no pan and no zoom. roll: radians that the head tilts. */
export interface Pose { pos: [number, number, number]; aim: [number, number, number]; fov: number; loose?: number; fixed?: boolean; roll?: number }
export interface Rig {
  /** The cursor's place on the stage, -1 to 1 each way. */
  point(x: number, y: number): void;
  /** The eye stays where it is while the hand shovels. */
  hold(on: boolean): void;
  /** Drag in fractions of the frame. */
  pan(dx: number, dy: number): void;
  /** Moves the eye by a distance ratio. Over 1 goes closer. */
  zoom(by: number): void;
  readonly focus: number;
  /** A cut: the zoom opens and the eye goes to its place, both at once. */
  cut(): void;
  /** Sets the camera. True while it still moves to its place; the sway does not count. */
  place(camera: PerspectiveCamera, pose: Pose, dt: number): boolean;
}

/** still: no sway and no lean, and the zoom jumps. */
export function createRig(still: boolean): Rig {
  const at = { x: 0, y: 0, z: 0, turn: 0, lift: 0 }, pace = { ...at }, to = { ...at }, hand = { x: 0, y: 0 };
  let held = false, stays = false, t = 0, bearing = 0, travel = 0, focus = 18, head = 9;
  // A critically damped pull: a soft start, a soft stop, no overshoot.
  const pull = (k: keyof typeof at, ease: number, dt: number) => {
    if (still) { at[k] = to[k]; return; }
    const o = 2 / Math.max(0.03, ease), off = at[k] - to[k], e = Math.exp(-o * dt), v = (pace[k] + o * off) * dt;
    pace[k] = (pace[k] - o * v) * e;
    at[k] = to[k] + (off + v) * e;
  };
  const follow = () => { if (!still && !held) { to.x = hand.x; to.y = hand.y; } };
  return {
    get focus() { return focus; },
    point(x, y) { hand.x = Math.max(-1, Math.min(1, x)); hand.y = Math.max(-1, Math.min(1, y)); follow(); },
    hold(on) {
      held = on;
      if (on) {
        Object.assign(to, at);
        for (const k of Object.keys(pace) as (keyof typeof pace)[]) pace[k] = 0;
      } else follow();
    },
    pan(dx, dy) {
      if (held || stays) return;
      to.turn = clamp(to.turn - dx * 1.85, -.62 - bearing, TURN + .62 - bearing);
      to.lift = clamp(to.lift + dy * clamp(focus * .7, 3.5, 12), -4, head);
    },
    zoom(by) { if (!held && !stays) to.z = clamp(to.z + Math.log(by), 0, travel); },
    cut() {
      to.z = to.turn = to.lift = 0;
      for (const k of Object.keys(at) as (keyof typeof at)[]) { at[k] = to[k]; pace[k] = 0; }
    },
    place(camera, { pos, aim, fov, loose = 1, fixed = false, roll = 0 }, dt) {
      stays = fixed;
      const x = pos[0] - DOOR, z = pos[2] - DOOR, radius = Math.hypot(x, z);
      bearing = Math.atan2(x, z);
      travel = Math.max(0, Math.log(radius / CAM.distance));
      to.z = Math.min(to.z, travel);
      head = Math.max(0, (CAM.top - pos[1]) / .72);
      to.lift = Math.min(to.lift, head);
      if (!held) t += dt;
      pull('x', CAM.ease, dt); pull('y', CAM.ease, dt);
      pull('turn', CAM.weight, dt); pull('lift', CAM.weight, dt); pull('z', CAM.weight * 1.25, dt);
      const distance = radius * Math.exp(-at.z), near = (radius - distance) / Math.max(.01, radius - CAM.distance);
      // On approach the arc straightens into two tracks parallel to the windows.
      const angle = bearing + at.turn, arc = clamp(angle, 0, TURN), end = angle - arc;
      const theta = angle - end * near, right = Math.cos(theta), back = Math.sin(theta);
      const slide = end * 7.5 * near;
      const side = at.x * CAM.lean * loose * (1 - near * .8), up = at.y * CAM.rise * loose;
      const ex = DOOR + back * distance + right * (slide + side);
      const ez = DOOR + right * distance - back * (slide + side);
      const ey = Math.min(Math.max(pos[1], CAM.top), Math.max(.45, pos[1] + (2.1 - pos[1]) * near + at.lift * .72 + up));
      // A preset's initial composition gives way to the door as the eye moves in.
      const keep = (1 - near) * Math.exp(-Math.abs(at.turn) * 2);
      const across = slide + side * ASIDE + at.turn * (1 - near) * 1.5;
      const ax = DOOR + (aim[0] - DOOR) * keep + right * across;
      const az = DOOR + (aim[2] - DOOR) * keep - back * across;
      const ay = clamp(aim[1] + (1.95 - aim[1]) * near + at.lift + up * ASIDE, Math.min(0, aim[1]), 11);
      focus = Math.hypot(ax - ex, ay - ey, az - ez);
      camera.fov = fov;
      const wide = 2 * Math.atan(Math.tan(fov / 2 * DEG) * camera.aspect) / DEG, span = 2 * focus * Math.tan(wide / 2 * DEG);
      // The share of the frame that each sine crosses is Sonder's.
      const w = still ? 0 : CAM.sway, turn = w * DEG * Math.min(wide, 60) / SONDER.wide;
      camera.position.set(ex, ey + w * 0.2 * Math.min(span, 20) / SONDER.span * swing(t, 0.21, 0.47, 0.83), ez);
      camera.lookAt(ax, ay, az);
      camera.rotateX(turn * 0.06 * swing(t, 0.17, 0.39, 0.71));
      camera.rotateY(turn * 0.08 * swing(t, 0.13, 0.31, 0.62));
      // A roll turns the picture by the same angle at any lens.
      camera.rotateZ(roll + w * 0.12 * DEG * swing(t, 0.11, 0.27, 0.53));
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      return Math.abs(at.x - to.x) + Math.abs(at.y - to.y) + Math.abs(at.z - to.z) + Math.abs(at.turn - to.turn) + Math.abs(at.lift - to.lift) > 1e-3;
    },
  };
}
