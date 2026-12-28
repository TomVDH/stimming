// A diorama's camera: its turn, tilt and zoom round the block, and the canvas size.
import { MathUtils, Vector3 } from 'three';
import type { PerspectiveCamera, WebGLRenderer } from 'three';
import { detail } from '../detail.js';
import { reduced } from '../stim.js';
import { floorHit, refocus, share } from './focus.js';
import type { Floor } from './focus.js';
import { LEVEL } from './level.js';

/** The view. az and el are its bearing and pitch in degrees, dist its distance, lx, ly and lz its look-at point, and fov its lens. */
export interface Cam {
  az: number; el: number; zoom: number; dist: number; lx: number; ly: number; lz: number; fov: number;
  /** The hand's limits: the least and the most pitch, and the zoom in and out. */
  low: number; high: number; near: number; far: number;
  /** How far the look-at point sinks at the least pitch, into the underground. */
  dip: number;
  /** How far the look-at point moves in depth from lz to the side that faces the camera. */
  slide: number;
  /** The half width that stays in view, and its value on a phone held upright. */
  fit: number; narrow: number;
  /** The extra distance for a view along the lines, where the block runs at the lens. */
  end: number;
}
export type CamKey = keyof Cam;
const rad = Math.PI / 180, AXES = ['az', 'el', 'zoom'] as const;
// The camera closes the gap at this rate a second.
const EASE = 9;
/** Makes the view. It starts at cam, and moves cam's own numbers. floors are what a close view can look at.
 * middle is the point that the farthest view looks at, for a view that starts at one part of the block.
 * rail lets the view travel along x between two places, for a long street: then a drag travels, and does not turn. */
export function makeView({ renderer, stage, camera, cam: CAM, floors, ends, middle, rail }: { renderer: WebGLRenderer; stage: HTMLElement; camera: PerspectiveCamera; cam: Cam; floors: readonly Floor[]; ends: readonly [number, number]; middle?: readonly [number, number, number]; rail?: readonly [number, number] }) {
  let settled = () => {};
  /** Runs fn when the picture's size changes for the speed. */
  const onRung = (fn: () => void) => { settled = fn; };
  const D = detail({ steps: 1, settle: 2, onChange: () => settled(), tier: () => LEVEL.now });
  LEVEL.on(() => D.reset());

  /** The look-at point. */
  const look = new Vector3();
  const START = { ...CAM }, all = middle && new Vector3(...middle);
  // The block's own look-at point for a bearing and a pitch.
  const base = (az: number, el: number, to: Vector3) => to.set(CAM.lx, CAM.ly - CAM.dip * MathUtils.clamp((START.el - el) / (START.el - CAM.low), 0, 1), CAM.lz + CAM.slide * Math.cos(az * rad));
  // A close view looks at the focus instead.
  const focus = base(CAM.az, CAM.el, new Vector3()), next = focus.clone(), own = new Vector3(), ray = new Vector3();
  function aim() {
    const a = CAM.az * rad, e = CAM.el * rad;
    look.lerpVectors(focus, base(CAM.az, CAM.el, own), share(CAM.zoom, CAM.near));
    if (all) look.lerp(all, MathUtils.smoothstep(CAM.zoom, 1, CAM.far));
    camera.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar((CAM.dist + CAM.end * Math.sin(a) ** 2) * CAM.zoom).add(look);
    camera.lookAt(look);
    // A far view needs no near plane at the lens. A longer way to it keeps close faces apart.
    camera.near = MathUtils.clamp((camera.position.distanceTo(look) - 60) * 0.12, 0.5, 40);
    // A narrow stage widens the lens until the fit width shows.
    const fit = MathUtils.lerp(CAM.narrow, CAM.fit, MathUtils.smoothstep(camera.aspect, 0.6, 1));
    const tall = 2 * Math.atan(fit / CAM.dist / camera.aspect) / rad;
    camera.fov = Math.max(CAM.fov, Math.min(80, tall));
    camera.updateProjectionMatrix();
  }

  // The view that the camera eases to: bearing and pitch in degrees, and the zoom.
  const goal = { az: CAM.az, el: CAM.el, zoom: CAM.zoom, lx: CAM.lx };
  /** Turns the view round the block by deg degrees. */
  function turn(deg: number) { goal.az += deg; }
  /** Travels along the rail by some metres. */
  function travel(metres: number) { if (rail) goal.lx = MathUtils.clamp(goal.lx + metres, rail[0], rail[1]); }
  /** Travels by a part of the picture's height, to the right of the picture. The street under the pointer follows it, unless the view looks along the street. */
  function slide(part: number) {
    const side = Math.cos(CAM.az * rad), tall = 2 * camera.position.distanceTo(look) * Math.tan(camera.fov * rad / 2);
    travel(part * tall * (side < 0 ? -1 : 1) / Math.max(0.4, Math.abs(side)));
  }
  /** Tilts the view by deg degrees. A low view looks into the underground. */
  function tilt(deg: number) { goal.el = MathUtils.clamp(goal.el + deg, CAM.low, CAM.high); }
  /** Moves the camera out by a factor over 1, or in by one under 1. x and y are the pointer on the canvas, -1 to 1.
   * Going in, the floor under the pointer keeps its place. Going out, the view returns to the block. */
  function zoom(by: number, x = 0, y = 0) {
    const from = goal.zoom;
    goal.zoom = MathUtils.clamp(from * by, CAM.near, CAM.far);
    if (goal.zoom >= from) return;
    const hit = floorHit(camera.position, ray.set(x, y, 0.5).unproject(camera), floors, ends);
    if (hit) next.copy(refocus(hit, base(goal.az, goal.el, own), next, from, goal.zoom, CAM.near) as Vector3);
  }
  /** Takes the view back to the start, the short way round. */
  function home() {
    goal.az = CAM.az + ((START.az - CAM.az) % 360 + 540) % 360 - 180;
    goal.el = START.el;
    goal.zoom = 1;
    goal.lx = START.lx;
  }
  /** Sets one camera value at once. */
  function put(id: CamKey, v: number) {
    CAM[id] = v;
    if (id === 'az' || id === 'el' || id === 'zoom' || id === 'lx') goal[id] = v;
    aim();
  }
  /** Eases the camera on by dt seconds. Returns true while it moves. */
  function step(dt: number): boolean {
    let moving = false, moved = false;
    for (const k of AXES) {
      const left = goal[k] - CAM[k];
      if (!left) continue;
      // Reduced motion moves with no ease.
      CAM[k] = reduced() || Math.abs(left) < (k === 'zoom' ? 0.0005 : 0.02) ? goal[k] : goal[k] - left * Math.exp(-EASE * dt);
      moved = true;
      moving ||= CAM[k] !== goal[k];
    }
    if (goal.lx !== CAM.lx) {
      const was = CAM.lx, left = goal.lx - was;
      CAM.lx = reduced() || Math.abs(left) < 0.01 ? goal.lx : goal.lx - left * Math.exp(-EASE * dt);
      // A close view keeps its own point in view on the way.
      focus.x += CAM.lx - was;
      next.x += CAM.lx - was;
      moved = true;
      moving ||= CAM.lx !== goal.lx;
    }
    if (!focus.equals(next)) {
      if (reduced() || focus.distanceTo(next) < 0.01) focus.copy(next); else focus.lerp(next, 1 - Math.exp(-EASE * dt));
      moved = true;
      moving ||= !focus.equals(next);
    }
    if (moved) aim();
    return moving;
  }

  /** Fits the canvas to the stage. */
  function resize() {
    const r = stage.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    renderer.setPixelRatio(D.dpr(w, h));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    aim();
  }
  return { cam: CAM, look, D, rail, travel, slide, onRung, aim, turn, tilt, zoom, home, put, step, resize };
}
export type View = ReturnType<typeof makeView>;
