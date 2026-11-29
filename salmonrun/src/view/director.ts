// Load order: play/year runs first.
import '../play/year.ts';
import { reduced } from '../../../shared/stim.js';
import { camHooks, fishHooks } from '../setup.ts';
import type { CamKey } from '../setup.ts';
import { SHOTS, blend } from '../keeper/shots.ts';
import { stepAt } from '../keeper/steps.ts';
import type { Shot, ShotId } from '../keeper/shots.ts';
import type { YearState } from '../keeper/year.ts';
import { fish, onLeap, redds, showLineup } from '../fish/school.ts';
import { DX, LENGTH, WIDTH } from '../sim/bed.ts';
import { bed, sample } from '../sim/solve.ts';
import { surfaceAt } from '../water/surface.ts';
import { year } from '../play/year.ts';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { camera, renderer, yearHooks } from '../setup.ts';
import { setShot, viewHooks } from './camera.ts';

// A move between shots lasts this many seconds.
const MOVE = 3.5;
// A leap cut holds this long, at most once a minute.
const LEAP_HOLD = 4000;
const LEAP_GAP = 60000;
// The follow shot's aim settles over about this many seconds.
const FOLLOW_EASE = 2;
// Fish are counted in squares this many metres wide to find the densest group.
const BIN = 3;

const copy = (s: Shot): Shot => ({ eye: [...s.eye], look: [...s.look], fov: s.fov });
let want: ShotId = stepAt(year.at()).shot;
let from = copy(SHOTS[want]);
let cur = copy(SHOTS[want]);
let k = 1;
// The Dev rows edit this shot and hold the camera on it; null runs the director.
let editing: ShotId | null = null;

// The follow shot aims at the densest group of fish.
const focus: [number, number, number] = [...SHOTS.follow.look];
function densest(): [number, number] | null {
  const bins = new Map<string, { n: number; x: number; z: number }>();
  for (const f of fish) {
    if (f.mode === 'jump' || f.mode === 'off' || f.mode === 'dead') continue;
    const key = `${Math.floor(f.x / BIN)},${Math.floor(f.z / BIN)}`;
    const b = bins.get(key) ?? { n: 0, x: 0, z: 0 };
    b.n++; b.x += f.x; b.z += f.z;
    bins.set(key, b);
  }
  let best: { n: number; x: number; z: number } | null = null;
  for (const b of bins.values()) if (!best || b.n > best.n) best = b;
  return best ? [best.x / best.n, best.z / best.n] : null;
}

// A leap cut: aimed at the fish as it leaves the water.
let leapAt: [number, number, number] | null = null;
let leapUntil = 0, lastLeap = -Infinity;
onLeap((x, y, z) => {
  const now = performance.now();
  if (reduced() || now - lastLeap < LEAP_GAP || want === 'plan') return;
  lastLeap = now;
  leapUntil = now + LEAP_HOLD;
  leapAt = [x, y, z];
});

// The shot an id asks for now; follow and leap move with the fish.
const offset = (s: Shot, at: number[]): Shot => ({
  eye: [at[0] + s.eye[0] - s.look[0], at[1] + s.eye[1] - s.look[1], at[2] + s.eye[2] - s.look[2]],
  look: [at[0], at[1], at[2]],
  fov: s.fov,
});
// The gravel shot: under the water, 15 cm off the bed, a metre below a live redd, looking upstream at it.
// With no live redd it falls back to the shallows shot.
function gravelShot(): Shot {
  const r = redds.all().find(q => q.alive && q.eggs > 0);
  if (!r) return SHOTS.shallows;
  const x = r.ys - LENGTH / 2, z = r.xs - WIDTH / 2;
  const ci = (z + 0.2 + WIDTH / 2) / DX, cj = (x + 1.1 + LENGTH / 2) / DX;
  const top = surfaceAt(x + 1.1, z + 0.2);
  // 15 cm off the bed, but always under the surface.
  const eyeY = Math.min(sample(bed.z, ci, cj) + 0.15, top - 0.06);
  // A slight upward tilt puts the surface and its bright window in the top of the frame.
  return { eye: [x + 1.1, eyeY, z + 0.2], look: [x - 0.5, eyeY + 0.4, z], fov: SHOTS.gravel.fov };
}

function target(id: ShotId): Shot {
  if (id === 'follow') return offset(SHOTS.follow, focus);
  if (id === 'gravel') return gravelShot();
  if (id === 'redd') {
    // Close on a digging female, or one pairing, or the run.
    const f = fish.find(g => g.mode === 'dig') ?? fish.find(g => g.mode === 'pair' && g.sex === 1);
    return f ? offset(SHOTS.redd, [f.x, f.y, f.z]) : offset(SHOTS.follow, focus);
  }
  if (id === 'forest') {
    // The bear when it comes; else the nearest carcass; else the run.
    const b = focusOverride?.();
    if (b) return offset(SHOTS.forest, [b[0], 0.4, b[1]]);
    const c = fish.find(g => g.mode === 'dead');
    return c ? offset(SHOTS.forest, [c.x, c.y, c.z]) : offset(SHOTS.follow, focus);
  }
  if (id === 'leap' && leapAt) return offset(SHOTS.leap, leapAt);
  return SHOTS[id];
}

// A later module may take the follow shot's aim: bear/walk while the bear wades.
let focusOverride: (() => [number, number] | null) | null = null;
export function setFocusOverride(fn: () => [number, number] | null): void { focusOverride = fn; }

// dt: real seconds since the last frame.
export function aimCamera(s: YearState, dt: number): void {
  if (orbit.enabled) { orbit.update(); return; }
  if (editing) { setShot(SHOTS[editing]); return; }
  const c = focusOverride?.() ?? densest();
  if (c) {
    const e = Math.min(1, dt / FOLLOW_EASE);
    focus[0] += (c[0] - focus[0]) * e;
    focus[2] += (c[1] - focus[2]) * e;
  }
  const id: ShotId = performance.now() < leapUntil ? 'leap' : stepAt(s).shot;
  if (id !== want) {
    from = copy(cur);
    // A leap cuts in; every other change moves.
    k = id === 'leap' ? 1 : 0;
    want = id;
  }
  k = reduced() ? 1 : Math.min(1, k + dt / MOVE);
  cur = blend(from, target(want), k);
  setShot(cur);
}

/* ---------- Dev: edit one shot at a time ---------- */
const AXES: Record<CamKey, (s: Shot, v: number) => void> = {
  ex: (s, v) => { s.eye[0] = v; }, ey: (s, v) => { s.eye[1] = v; }, ez: (s, v) => { s.eye[2] = v; },
  lx: (s, v) => { s.look[0] = v; }, ly: (s, v) => { s.look[1] = v; }, lz: (s, v) => { s.look[2] = v; },
  fov: (s, v) => { s.fov = v; },
};
camHooks.shot = (id: string) => {
  editing = id === 'auto' ? null : (id as ShotId);
  if (editing) setShot(SHOTS[editing]);
  viewHooks.draw?.();
};
camHooks.set = (key: CamKey, v: number) => {
  const id = editing ?? want;
  AXES[key](SHOTS[id], v);
  editing = id;
  setShot(SHOTS[id]);
  viewHooks.draw?.();
};
// Copy gives the shot's line for keeper/shots.ts.
camHooks.copy = () => {
  const id = editing ?? want;
  const s = SHOTS[id];
  const r = (v: number) => Math.round(v * 100) / 100;
  const line = `${id}: { eye: [${s.eye.map(r).join(', ')}], look: [${s.look.map(r).join(', ')}], fov: ${r(s.fov)} },`;
  void navigator.clipboard?.writeText(line).catch(() => {});
  console.info(line);
};

// The lineup stands where the camera looks now.
fishHooks.lineup = (on: boolean) => { showLineup(on ? [cur.look[0], cur.look[2]] : null); viewHooks.draw?.(); };

/* ---------- free look ---------- */
// The viewer turns, zooms and pans; the director waits, then eases back from wherever the camera is.
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enabled = false;
orbit.enableDamping = true;
orbit.dampingFactor = 0.08;
orbit.minDistance = 0.5;
orbit.maxDistance = 40;
// Never under the bed: the camera stays above the horizon of its target.
orbit.maxPolarAngle = Math.PI * 0.49;
orbit.addEventListener('change', () => viewHooks.draw?.());
export const freeLook = (): boolean => orbit.enabled;
yearHooks.look = () => {
  orbit.enabled = !orbit.enabled;
  if (orbit.enabled) {
    orbit.target.set(cur.look[0], cur.look[1], cur.look[2]);
    orbit.update();
  } else {
    // Hand back: ease from the camera as it stands.
    from = { eye: [camera.position.x, camera.position.y, camera.position.z], look: [orbit.target.x, orbit.target.y, orbit.target.z], fov: camera.fov };
    k = 0;
  }
};

setShot(cur);
