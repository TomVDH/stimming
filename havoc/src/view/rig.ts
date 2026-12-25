// Camera rig: damped orbit, zoom and pan; smooth fly-to; decaying shake; tilt-shift focus.
import { clampOrbit, damp, marchHeightfield, focusDistance, ORBIT } from './rigmath.ts';
import { heightAt } from '../sim/terrain.ts';
import { HALF } from '../sim/grid.ts';
import type * as THREE from 'three/webgpu';
import type { Orbit } from './rigmath.ts';
import type { Triple } from './slab.ts';
import type { World } from '../sim/world.ts';

export interface CamView extends Orbit {
  target: Triple;
}

const DEG = Math.PI / 180;
const DAMP = 7;
const SHAKE_DECAY = 1.5;
const SHAKE_MAX = 1.2 * DEG;
// Isometric: a long, narrow lens at the classic 35.26 degree elevation.
const NORMAL_FOV = 28, ISO_FOV = 3;
const ISO_POLAR = Math.acos(1 / Math.sqrt(3));
// Keeps the framing when the lens changes: same view height at the target.
const ISO_K = Math.tan((NORMAL_FOV / 2) * DEG) / Math.tan((ISO_FOV / 2) * DEG);
const QUARTER = Math.PI / 2;
const snapCorner = (az: number) => Math.round((az - QUARTER / 2) / QUARTER) * QUARTER + QUARTER / 2;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

type Pose = Orbit & { tx: number; ty: number; tz: number };
const POSE_KEYS = ['tx', 'ty', 'tz', 'polar', 'az', 'dist'] as const;
interface Tween {
  from: Pose;
  to: Pose;
  t: number;
  seconds: number;
}

export function createRig(camera: THREE.PerspectiveCamera, dom: HTMLElement, getWorld: () => World) {
  const ground = (x: number, z: number) => heightAt(getWorld().terrain, x, z);
  const cur = { tx: 0, ty: 0, tz: 0, polar: 50 * DEG, az: 0, dist: 1900 };
  const goal = { ...cur };
  let tween: Tween | null = null;
  let trauma = 0;
  let clock = 0;
  let focus = 1900;
  let mode = 'tiltshift';
  const iso = () => mode === 'iso';

  function named(name: string) {
    const s = getWorld().skeleton;
    const at = (x: number, z: number): Triple => [x, Math.max(0, ground(x, z)), z];
    // The field camera looks at the middle of the field patchwork.
    const fieldsCentre = () => {
      const f = getWorld().layout?.fields ?? [];
      if (!f.length) return at(s.plateau.x - 260, s.plateau.z - 320);
      return at(f.reduce((a, q) => a + q.cx, 0) / f.length, f.reduce((a, q) => a + q.cz, 0) / f.length);
    };
    const cams: Record<string, CamView> = {
      home: { target: at(s.plateau.x, s.plateau.z), dist: 1900, polar: 52 * DEG, az: 35 * DEG },
      village: { target: at(s.plateau.x, s.plateau.z), dist: 380, polar: 50 * DEG, az: 20 * DEG },
      fields: { target: fieldsCentre(), dist: 650, polar: 55 * DEG, az: 330 * DEG },
      coast: { target: at(s.mouth.x, s.mouth.z - 40), dist: 700, polar: 60 * DEG, az: 10 * DEG },
      // The sea camera looks over open water south of the river mouth.
      sea: { target: at(s.mouth.x, s.mouth.z + 250), dist: 700, polar: 62 * DEG, az: 0 },
      shallows: { target: at(s.mouth.x, s.mouth.z), dist: 260, polar: 58 * DEG, az: 20 * DEG },
      hills: { target: at(s.volcano.x, s.volcano.z), dist: 1100, polar: 55 * DEG, az: 160 * DEG },
      windmill: (() => {
        const L = getWorld().layout, m = L?.buildings.find((b) => b.kind === 'windmill');
        const p = m ?? s.ridge;
        return { target: [p.x, ground(p.x, p.z) + 9, p.z], dist: 110, polar: 62 * DEG, az: (m?.yaw ?? 0) + 25 * DEG };
      })(),
    };
    const c = cams[name];
    if (!c) throw new Error(`unknown camera "${name}"`);
    return c;
  }

  function setGoal({ target, dist, polar, az }: CamView) {
    const o = clampOrbit({ polar, dist, az });
    Object.assign(goal, { tx: target[0], ty: target[1], tz: target[2], ...o });
  }

  function flyTo(view: CamView, seconds = 1) {
    setGoal(view);
    if (seconds <= 0) {
      Object.assign(cur, goal);
      tween = null;
      return;
    }
    // Take the short way round in azimuth.
    let daz = goal.az - cur.az;
    if (daz > Math.PI) daz -= 2 * Math.PI;
    if (daz < -Math.PI) daz += 2 * Math.PI;
    tween = { from: { ...cur }, to: { ...goal, az: cur.az + daz }, t: 0, seconds };
  }

  // Slides the target by a drag of dx, dy pixels.
  function pan(dx: number, dy: number) {
    const k = goal.dist * 0.0012;
    const cx = Math.cos(goal.az), sx = Math.sin(goal.az);
    goal.tx = Math.max(-HALF, Math.min(HALF, goal.tx - (dx * cx - dy * sx) * k));
    goal.tz = Math.max(-HALF, Math.min(HALF, goal.tz - (-dx * sx - dy * cx) * k));
    goal.ty = Math.max(0, ground(goal.tx, goal.tz));
  }
  const zoom = (k: number) => { goal.dist = Math.min(ORBIT.distMax, Math.max(ORBIT.distMin, goal.dist * k)); };

  // Input: left drag orbits, right drag pans, wheel zooms.
  // Two fingers slide and pinch; one finger orbits.
  let drag: { x: number; y: number; button: number } | null = null;
  const fingers = new Map();
  const pinch = () => {
    const [a, b] = [...fingers.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
  };
  let two: { x: number; y: number; gap: number } | null = null;
  // A grab ends a flight where the camera is now.
  // Without this the camera still ran on to the flight's goal.
  const grab = () => { if (tween) { Object.assign(goal, cur); tween = null; } };
  const lift = (e: PointerEvent) => { fingers.delete(e.pointerId); two = null; };
  dom.addEventListener('contextmenu', (e) => e.preventDefault());
  dom.addEventListener('pointerdown', (e) => {
    grab();
    // A synthetic pointer has no capture.
    try { dom.setPointerCapture(e.pointerId); } catch { /* keep the drag */ }
    if (e.pointerType === 'touch') fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 2) { drag = null; two = pinch(); return; }
    drag = { x: e.clientX, y: e.clientY, button: e.button };
  });
  dom.addEventListener('pointercancel', (e) => { lift(e); drag = null; });
  dom.addEventListener('pointerup', (e) => {
    lift(e);
    // Isometric settles on the nearest corner view.
    if (iso() && drag && drag.button !== 2) flyTo({ target: [goal.tx, goal.ty, goal.tz], dist: goal.dist, polar: ISO_POLAR, az: snapCorner(goal.az) }, 0.5);
    drag = null;
    if (dom.hasPointerCapture(e.pointerId)) dom.releasePointerCapture(e.pointerId);
  });
  dom.addEventListener('pointermove', (e) => {
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (two && fingers.size === 2) {
      const was = two;
      two = pinch();
      pan(two.x - was.x, two.y - was.y);
      zoom(was.gap / two.gap);
      return;
    }
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    if (drag.button === 2) {
      pan(dx, dy);
    } else {
      Object.assign(goal, clampOrbit({ polar: iso() ? ISO_POLAR : goal.polar - dy * 0.004, dist: goal.dist, az: goal.az - dx * 0.005 }));
      if (iso()) goal.polar = ISO_POLAR;
    }
  });
  dom.addEventListener('wheel', (e) => {
    e.preventDefault();
    grab();
    zoom(Math.exp(e.deltaY * 0.0012));
  }, { passive: false });

  function place() {
    const sp = Math.sin(cur.polar);
    // The iso lens stands far back, so near and far hug the slab.
    const d = iso() ? cur.dist * ISO_K : cur.dist;
    const fov = iso() ? ISO_FOV : NORMAL_FOV;
    const near = iso() ? Math.max(10, d - 3500) : 10, far = iso() ? d + 3500 : 9000;
    if (camera.fov !== fov || camera.near !== near || camera.far !== far) {
      camera.fov = fov;
      camera.near = near;
      camera.far = far;
      camera.updateProjectionMatrix();
    }
    camera.position.set(cur.tx + d * sp * Math.sin(cur.az), cur.ty + d * Math.cos(cur.polar), cur.tz + d * sp * Math.cos(cur.az));
    camera.lookAt(cur.tx, cur.ty, cur.tz);
    if (trauma > 0) {
      const s = trauma * trauma * SHAKE_MAX;
      camera.rotateY(s * (Math.sin(clock * 23.1) + 0.5 * Math.sin(clock * 41.7)) / 1.5);
      camera.rotateX(s * (Math.sin(clock * 19.3 + 1.7) + 0.5 * Math.sin(clock * 37.9)) / 1.5);
    }
    camera.updateMatrixWorld();
  }

  function measureFocus() {
    const dir: Triple = [0, 0, -1];
    const e = camera.matrixWorld.elements;
    // Camera forward is -Z in its local frame.
    dir[0] = -e[8]; dir[1] = -e[9]; dir[2] = -e[10];
    const hit = marchHeightfield(ground, [camera.position.x, camera.position.y, camera.position.z], dir, 6000, 8);
    return focusDistance(hit && hit > 0 ? hit : null, cur.dist);
  }

  return {
    named,
    flyTo,
    shake(amount: number) { trauma = Math.min(1, trauma + amount); },
    // Ends any flight and shake where they were going.
    settle() { trauma = 0; if (tween) { Object.assign(cur, tween.to); Object.assign(goal, cur); tween = null; } },
    focusDistance: () => focus,
    target: (): [number, number] => [cur.tx, cur.tz],
    get mode() { return mode; },
    // How much farther the camera stands than its apparent distance.
    lensShift: () => (iso() ? cur.dist * (ISO_K - 1) : 0),
    apparentDist: () => cur.dist,
    // Modes: default and tiltshift share the normal lens; iso snaps to a corner.
    setMode(next: string) {
      mode = next;
      if (iso()) flyTo({ target: [goal.tx, goal.ty, goal.tz], dist: goal.dist, polar: ISO_POLAR, az: snapCorner(goal.az) }, 0.6);
    },
    // Turns the iso view a quarter turn; dir is +1 or -1.
    turn(dir: number) {
      if (!iso()) return;
      flyTo({ target: [goal.tx, goal.ty, goal.tz], dist: goal.dist, polar: ISO_POLAR, az: snapCorner(goal.az) + dir * QUARTER }, 0.6);
    },
    jump(view: CamView) { flyTo(view, 0); place(); focus = measureFocus(); },
    update(dt: number) {
      clock += dt;
      if (tween) {
        tween.t = Math.min(1, tween.t + dt / tween.seconds);
        const k = ease(tween.t);
        for (const key of POSE_KEYS) cur[key] = tween.from[key] + (tween.to[key] - tween.from[key]) * k;
        if (tween.t >= 1) { tween = null; Object.assign(goal, cur); }
      } else {
        for (const key of POSE_KEYS) cur[key] = damp(cur[key], goal[key], DAMP, dt);
      }
      trauma = Math.max(0, trauma - SHAKE_DECAY * dt);
      place();
      focus = damp(focus, measureFocus(), 5, dt);
    },
  };
}

export type Rig = ReturnType<typeof createRig>;
