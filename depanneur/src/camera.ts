// The camera's moves: it leans after the cursor, sways as if hand-held, and zooms with the wheel.
// The sway is Sonder's, at the same size on the screen.
import type { PerspectiveCamera } from 'three/webgpu';

/** The camera's values; the Dev rows change them. */
export const CAM: Record<'sway' | 'lean' | 'rise' | 'ease' | 'zoom', number> = {
  /** The hand-held sway: Sonder runs at 0.6. */
  sway: 0.6,
  /** Metres the eye goes aside and up as the cursor crosses the stage. */
  lean: 0.9, rise: 0.35,
  /** Seconds that the eye takes to follow. */
  ease: 2.2,
  /** The closest zoom. */
  zoom: 2.2,
};
/** The zoom settles over this many seconds. */
const ZOOM_EASE = 0.5;
/** The aim follows the eye by this share, as in Sonder. */
const ASIDE = 0.25;
const DEG = Math.PI / 180;
/** Sonder's frame: its width in degrees at 250 mm, and in metres at the tower. */
const SONDER = { wide: 2 * Math.atan(36 / 2 / 250) / DEG, span: 36 * 190 / 250 };

/** Three slow sines: no repeat shows. */
export const swing = (t: number, a: number, b: number, c: number) => Math.sin(t * a) * 0.6 + Math.sin(t * b + 1.7) * 0.3 + Math.sin(t * c + 4.1) * 0.1;

/** loose is the share of the lean that this view takes: close views take less. */
export interface Pose { pos: [number, number, number]; aim: [number, number, number]; fov: number; loose?: number }
export interface Rig {
  /** The cursor's place on the stage, -1 to 1 each way. */
  point(x: number, y: number): void;
  /** The eye stays where it is while the hand shovels. */
  hold(on: boolean): void;
  /** Zooms by a factor: over 1 goes closer. */
  zoom(by: number): void;
  /** A cut: the zoom opens and the eye goes to its place, both at once. */
  cut(): void;
  /** Sets the camera. True while it still moves to its place; the sway does not count. */
  place(camera: PerspectiveCamera, pose: Pose, dt: number): boolean;
}

/** still: no sway and no lean, and the zoom jumps. */
export function createRig(still: boolean): Rig {
  const at = { x: 0, y: 0, z: 0 }, pace = { x: 0, y: 0, z: 0 }, to = { x: 0, y: 0, z: 0 }, hand = { x: 0, y: 0 };
  let held = false, t = 0;
  // A critically damped pull: a soft start, a soft stop, no overshoot.
  const pull = (k: 'x' | 'y' | 'z', ease: number, dt: number) => {
    if (still) { at[k] = to[k]; return; }
    const o = 2 / Math.max(0.03, ease), off = at[k] - to[k], e = Math.exp(-o * dt), v = (pace[k] + o * off) * dt;
    pace[k] = (pace[k] - o * v) * e;
    at[k] = to[k] + (off + v) * e;
  };
  const follow = () => { if (!still && !held) { to.x = hand.x; to.y = hand.y; } };
  return {
    point(x, y) { hand.x = Math.max(-1, Math.min(1, x)); hand.y = Math.max(-1, Math.min(1, y)); follow(); },
    hold(on) {
      held = on;
      if (on) { to.x = at.x; to.y = at.y; pace.x = pace.y = 0; } else follow();
    },
    // z is the zoom's logarithm: each notch feels the same.
    zoom(by) { to.z = Math.max(0, Math.min(Math.log(CAM.zoom), to.z + Math.log(by))); },
    cut() {
      to.z = 0;
      for (const k of ['x', 'y', 'z'] as const) { at[k] = to[k]; pace[k] = 0; }
    },
    place(camera, { pos, aim, fov, loose = 1 }, dt) {
      t += dt;
      pull('x', CAM.ease, dt); pull('y', CAM.ease, dt); pull('z', ZOOM_EASE, dt);
      const close = Math.exp(at.z), dx = aim[0] - pos[0], dz = aim[2] - pos[2], flat = Math.hypot(dx, dz), far = Math.hypot(flat, aim[1] - pos[1]);
      // Right of the view, along the ground.
      const rx = -dz / flat, rz = dx / flat, side = at.x * CAM.lean * loose, up = at.y * CAM.rise * loose;
      camera.fov = 2 * Math.atan(Math.tan(fov / 2 * DEG) / close) / DEG;
      const wide = 2 * Math.atan(Math.tan(camera.fov / 2 * DEG) * camera.aspect) / DEG, span = 2 * far * Math.tan(wide / 2 * DEG);
      // The share of the frame that each sine crosses is Sonder's.
      const w = still ? 0 : CAM.sway, turn = w * DEG * Math.min(wide, 60) / SONDER.wide;
      camera.position.set(pos[0] + rx * side, pos[1] + up + w * 0.2 * Math.min(span, 20) / SONDER.span * swing(t, 0.21, 0.47, 0.83), pos[2] + rz * side);
      camera.lookAt(aim[0] + rx * side * ASIDE, aim[1] + up * ASIDE, aim[2] + rz * side * ASIDE);
      camera.rotateX(turn * 0.06 * swing(t, 0.17, 0.39, 0.71));
      camera.rotateY(turn * 0.08 * swing(t, 0.13, 0.31, 0.62));
      // A roll turns the picture by the same angle at any lens.
      camera.rotateZ(w * 0.12 * DEG * swing(t, 0.11, 0.27, 0.53));
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      return Math.abs(at.x - to.x) + Math.abs(at.y - to.y) + Math.abs(at.z - to.z) > 1e-3;
    },
  };
}
