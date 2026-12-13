import { BoxGeometry, Color, LinearSRGBColorSpace, Mesh, Vector3, type Group, type Intersection, type MeshBasicMaterial, type MeshStandardMaterial, type Raycaster } from 'three';
import { clamp, rnd } from '../util.ts';
import { reduce, panel } from '../setup.ts';
import { state } from '../state.ts';
import { LEAD, MAXV, burst, bus, level, live, voices } from '../sound/audio.ts';
import { buildRemote } from '../models/remote.ts';
import { sets } from '../world/sets.ts';
import { party } from '../screens/party.ts';
import { watch } from '../screens/watch.ts';
import { changeChannel } from '../screens/channels.ts';
import { wake } from '../loop.ts';
import { camera, ndcOf, view } from '../view/camera.ts';

/* ---------- the remote: it lies in the grass, front right of the trunk ---------- */
// One button's motion: lift is hover, press counts down the sink.
interface Btn { m: Mesh<any, MeshStandardMaterial>; y0: number; y: number; lift: number; press: number; dim: number; base: Color }
export const remote: { x: number; z: number; group: Group | null; led: Mesh<any, MeshBasicMaterial> | null; hit: Mesh | null; btns: Btn[]; hover: Btn | null; blink: number; blinks: number; idle: number } =
  { x: 0.9, z: 1.5, group: null, led: null, hit: null, btns: [], hover: null, blink: -1, blinks: 0, idle: rnd(90, 180) };
let runAct: (act: string) => void = () => {};
// The acts live in acts.ts, which imports input.ts; it hands them in.
export function setRemoteActs(fn: (act: string) => void) { runAct = fn; }
export function initRemote() {
  const { group, buttons, led } = buildRemote();
  // A box slightly larger than the remote makes it easy to hit.
  const hit = new Mesh(new BoxGeometry(0.15, 0.08, 0.38));
  hit.visible = false;
  hit.position.y = 0.01;
  group.add(hit);
  // It sits large enough to read from the full view.
  group.scale.setScalar(1.9);
  group.position.set(remote.x, 0.13, remote.z);
  rest.copy(group.position);
  // Yaw first, then the tilt: the tip props up toward the sky.
  group.rotation.set(0.35, -0.4, 0, 'YXZ');
  remote.btns = buttons.map(m => ({ m, y0: m.position.y, y: 0, lift: 0, press: 0, dim: 1, base: m.material.color.clone() }));
  Object.assign(remote, { group, led, hit });
  paintLed();
  return group;
}
function paintBtn(b: Btn) {
  const m = b.m.material, k = b.dim;
  m.color.copy(b.base).multiplyScalar(k * (1 + 0.15 * b.lift));
  m.emissive.copy(b.base).multiplyScalar(k * 0.35 * b.lift);
}
// The LED idles as a dim ember and flashes on a blink.
function paintLed(on = 0) {
  const k = 0.35 + 2.2 * on;
  remote.led?.material.color.setRGB(0.9 * k, 0.04 * k, 0.03 * k, LinearSRGBColorSpace);
}
function blink(n: number) { remote.blink = 0; remote.blinks = n; wake(); }
// Each blink is 0.07 s on in a 0.16 s beat.
function stepLed(dt: number) {
  if (remote.blink < 0) return false;
  remote.blink += dt;
  const i = Math.floor(remote.blink / 0.16);
  if (i >= remote.blinks) { remote.blink = -1; paintLed(); return false; }
  paintLed(remote.blink - i * 0.16 < 0.07 ? 1 : 0);
  return true;
}
// A soft plastic click.
function click() {
  const a = live();
  if (!a || state.quiet || voices >= MAXV - 2) return;
  const t = a.currentTime + LEAD, g = level(), d = bus(a, clamp(remote.x / 2, -1, 1));
  burst(a, d, t, 'highpass', 4200, 0.7, 0.16 * g, 0.004, 0.03);
  setTimeout(() => d.disconnect(), 400);
}
// A ray takes a button, or else the nearest button to a hit on the remote.
export function pickRemote(ray: Raycaster) {
  if (!remote.group || !remote.hit) return null;
  const hit: Intersection[] = ray.intersectObjects(remote.btns.map(b => b.m), false);
  if (hit.length) return hit[0].object as Mesh;
  const box = ray.intersectObject(remote.hit, false)[0];
  if (!box) return null;
  const p = remote.group.worldToLocal(box.point.clone());
  let best: Btn | null = null, bd = Infinity;
  for (const b of remote.btns) {
    const d = Math.hypot(b.m.position.x - p.x, b.m.position.z - p.z);
    if (d < bd) { bd = d; best = b; }
  }
  return best ? best.m : null;
}
const find = (m: Mesh | null) => remote.btns.find(b => b.m === m) || null;
export function hoverRemote(m: Mesh | null) {
  const b = find(m);
  if (b === remote.hover) return;
  remote.hover = b;
  panel.title = b ? b.m.userData.label : '';
  panel.classList.toggle('grab', !!b);
  wake();
}
export function pressRemote(m: Mesh) {
  const b = find(m);
  if (!b) return;
  b.press = 0.12;
  blink(1);
  click();
  runAct(b.m.userData.act);
  wake();
}
// Every 90 to 180 s of calm, the LED blinks twice and one lit set changes channel.
function spooky(dt: number, still: boolean) {
  if (reduce || !state.ready || !still || party.phase !== 'idle' || watch.on) return;
  const lit = sets.filter(s => s.power);
  if (!lit.length) return;
  remote.idle -= dt;
  if (remote.idle > 0) return;
  remote.idle = rnd(90, 180);
  blink(2);
  changeChannel(lit[Math.floor(Math.random() * lit.length)]);
}
// Returns true while a button or the LED moves.
// A near cursor lifts the remote toward the camera, so it reads.
const rest = new Vector3(), toCam = new Vector3();
let near = 0;
// A sleeping loop wakes when the cursor comes near or goes.
export function nearRemote(px: number, py: number) {
  if (!remote.group) return false;
  const n = ndcOf(rest.x, rest.y, rest.z);
  return near > 0 || Math.hypot((px - n.x) * view.A, py - n.y) < 0.36;
}
function stepNear(dt: number, px: number, py: number, on: boolean) {
  const g = remote.group!, n = ndcOf(rest.x, rest.y, rest.z);
  const d = Math.hypot((px - n.x) * view.A, py - n.y), goal = on ? (remote.hover ? 1 : clamp((0.34 - d) / 0.2, 0, 1)) : 0;
  // A cursor anywhere on the lifted remote holds it up.
  const k = near + (goal - near) * Math.min(1, dt * (reduce ? 30 : 7));
  if (Math.abs(k - near) < 1e-4 && Math.abs(goal - near) < 1e-4) return false;
  near = Math.abs(goal - k) < 1e-4 ? goal : k;
  const e = near * near * (3 - 2 * near);
  // It slides along the camera ray, so it grows but keeps its place.
  toCam.copy(camera.position).sub(rest).multiplyScalar(0.38 * e);
  g.position.copy(rest).add(toCam);
  g.position.y += 0.16 * e;
  // The face tips up toward the viewer.
  g.rotation.x = 0.35 + 0.6 * e;
  return true;
}
export function stepRemote(dt: number, still = true, px = 0, py = 0, pin = false) {
  if (!remote.group) return false;
  const moved = stepNear(dt, px, py, pin);
  spooky(dt, still);
  let busy = stepLed(dt) || moved;
  for (const b of remote.btns) {
    const goal = b === remote.hover ? 1 : 0, sunk = b.press > 0;
    if (sunk) b.press -= dt;
    const to = sunk ? -0.003 : goal * 0.002, l = b.lift + (goal - b.lift) * Math.min(1, dt * 12);
    const y = b.y + (to - b.y) * Math.min(1, dt * 30);
    if (Math.abs(l - b.lift) + Math.abs(y - b.y) < 1e-5 && !sunk && Math.abs(to - y) < 1e-5) continue;
    b.lift = l;
    b.y = y;
    b.m.position.y = b.y0 + y;
    paintBtn(b);
    busy = true;
  }
  return busy;
}
