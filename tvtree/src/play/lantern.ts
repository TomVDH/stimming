import { LinearSRGBColorSpace, type BufferGeometry, type Mesh, type MeshBasicMaterial, type MeshPhysicalMaterial, type PointLight, type Group } from 'three';
import { clamp } from '../util.ts';
import { WARM } from '../colour.ts';
import { reduce } from '../setup.ts';
import { LEAD, MAXV, burst, bus, level, live, voices } from '../sound/audio.ts';
import { buildLantern } from '../models/lantern.ts';
import { treeU } from '../world/scenery.ts';
import { wake } from '../loop.ts';

/* ---------- the lantern: a small warm light at the foot of the trunk ---------- */
// It stands front left, by the roots, and lights the front of the tree.
export const lantern: { on: boolean; fade: number; t: number; x: number; z: number; group: Group | null; glass: Mesh<BufferGeometry, MeshBasicMaterial> | null; globe: MeshPhysicalMaterial | null; light: PointLight | null } =
  { on: false, fade: 0, t: 0, x: -0.4, z: 0.4, group: null, glass: null, globe: null, light: null };
export function initLantern() {
  const { group, glass, globe, light } = buildLantern(lantern.x, lantern.z);
  Object.assign(lantern, { group, glass, globe, light });
  return group;
}
// The flame flickers on two slow beats; reduced motion holds it steady.
export function stepLantern(dt: number) {
  const goal = lantern.on ? 1 : 0;
  lantern.fade += (goal - lantern.fade) * Math.min(1, dt * 5);
  if (Math.abs(goal - lantern.fade) < 0.002) lantern.fade = goal;
  lantern.t += dt;
  const f = lantern.fade * (reduce ? 0.95 : 0.86 + 0.08 * Math.sin(lantern.t * 11.3) + 0.06 * Math.sin(lantern.t * 23.7 + 1.3));
  // A dark lantern keeps a faint ember in its glass, so it can be found.
  const TU = treeU, k = 0.32 + 2.48 * f;
  TU.uLanP.value.set(lantern.x, 0.22, lantern.z);
  TU.uLanC.value.set(WARM[0], WARM[1], WARM[2]).multiplyScalar(f * 0.55);
  if (lantern.light) lantern.light.intensity = f * 1.6;
  lantern.glass?.material.color.setRGB(WARM[0] * k, WARM[1] * k, WARM[2] * k, LinearSRGBColorSpace);
  // The glass picks up a third of the flame colour.
  lantern.globe?.emissive.setRGB(WARM[0] * k * 0.35, WARM[1] * k * 0.35, WARM[2] * k * 0.35, LinearSRGBColorSpace);
  return lantern.fade > 0;
}
// A match strikes and the wick catches.
function strike() {
  const a = live();
  if (!a || voices >= MAXV - 2) return;
  const t = a.currentTime + LEAD, g = level(), d = bus(a, clamp(lantern.x / 2, -1, 1));
  burst(a, d, t, 'highpass', 3200, 0.7, 0.3 * g, 0.012, 0.07);
  burst(a, d, t + 0.06, 'bandpass', 900, 0.8, 0.2 * g, 0.09, 0.35);
  setTimeout(() => d.disconnect(), 1200);
}
// The old Settings row's key keeps each visitor's choice.
const LANTERN_KEY = 'stimming.tvtree.lantern';
export function toggleLantern() {
  lantern.on = !lantern.on;
  try { localStorage.setItem(LANTERN_KEY, lantern.on ? '1' : '0'); } catch { /* storage is optional */ }
  if (lantern.on) strike();
  wake();
}
// The stored Lantern choice lights the lantern at once, without the match.
export function restoreLantern() {
  try { lantern.on = localStorage.getItem(LANTERN_KEY) === '1'; } catch { lantern.on = false; }
  lantern.fade = lantern.on ? 1 : 0;
}
