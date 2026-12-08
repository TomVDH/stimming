import { Vector3, type Group, type Mesh, type Sprite } from 'three';
import { clamp, sstep } from '../util.ts';
import { reduce } from '../setup.ts';
import { LEAD, MAXV, burst, bus, level, live, tone, track, voices } from '../sound/audio.ts';
import { clunk } from '../sound/voices.ts';
import { buildSpark, SPARK_N } from '../models/spark.ts';
import type { TvSet } from '../world/sets.ts';
import { panOf } from '../world/physics.ts';
import { wake } from '../loop.ts';
import { picked } from '../input.ts';
import { sets } from '../world/sets.ts';
import { changeChannel, powerSet, shown } from './channels.ts';

/* ---------- passing a picture: drop one set on another ---------- */
// A spark carries the picture on an arc from screen to screen.
const SPARK_T = 0.32;
export const pass: {
  on: boolean; from: TvSet | null; to: TvSet | null; ch: number; k: number;
  group: Group | null; dots: Mesh[]; halo: Sprite | null; a: Vector3; b: Vector3; c: Vector3;
} = { on: false, from: null, to: null, ch: 0, k: 0, group: null, dots: [], halo: null, a: new Vector3(), b: new Vector3(), c: new Vector3() };
// The spark builds once and waits, hidden, between passes.
export function initSpark() {
  const { group, dots, halo } = buildSpark();
  Object.assign(pass, { group, dots, halo });
  return group;
}
// The spark lifts with a soft rising chirp.
function sendSound(x: number) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t = a.currentTime + LEAD, g = level(), d = bus(a, x);
  burst(a, d, t, 'highpass', 4200, 0.7, 0.07 * g, 0.05, 0.25);
  const [o, og] = tone(a, d, t, 520, 1560, SPARK_T, 0.07 * g, 'triangle');
  track(o, og, d);
}
// The source keeps its picture; the target takes a copy.
export function passPicture(a: TvSet, b: TvSet) {
  if (!a.power || pass.on || a === b) return;
  const ch = shown(a);
  // A target on that channel already only gets a knock.
  if (b.power && shown(b) === ch) { b.twv += 0.8; clunk(panOf(b)); wake(); return; }
  Object.assign(pass, { on: true, from: a, to: b, ch, k: reduce ? 1 : 0 });
  if (!reduce) sendSound(panOf(a));
  wake();
}
// A dark target switches on and shows the picture.
function land() {
  const b = pass.to;
  pass.on = false;
  if (pass.group) pass.group.visible = false;
  if (!b) return;
  if (b.power) changeChannel(b, pass.ch, true);
  else { b.next = pass.ch; b.hand = true; powerSet(b, true); }
}
const scrAt = (s: TvSet, out: Vector3) => out.set(s.sx, s.sy, s.sz).applyMatrix4(s.group.matrixWorld);
export function stepPass(dt: number) {
  if (!pass.on) return false;
  pass.k += dt / SPARK_T;
  if (pass.k >= 1) { land(); return true; }
  const { from, to, group, halo } = pass;
  if (!from || !to || !group || !halo) return false;
  const A = scrAt(from, pass.a), B = scrAt(to, pass.b), C = pass.c;
  // The arc bows up and toward the viewer.
  C.addVectors(A, B).multiplyScalar(0.5);
  C.y += 0.2 + 0.12 * A.distanceTo(B);
  C.z += 0.35;
  pass.dots.forEach((o, i) => {
    const t = pass.k - i * 0.02, u = sstep(0, 1, clamp(t));
    o.visible = t > 0;
    const w = 1 - u;
    o.position.set(w * w * A.x + 2 * w * u * C.x + u * u * B.x, w * w * A.y + 2 * w * u * C.y + u * u * B.y, w * w * A.z + 2 * w * u * C.z + u * u * B.z);
    o.scale.setScalar((1 - i / SPARK_N) ** 1.4 * 1.2);
  });
  halo.position.copy(pass.dots[0].position);
  halo.scale.setScalar(0.32);
  group.visible = true;
  return true;
}
// Keyboard: C lifts the picked set's picture; C on another set drops it.
export let carried: TvSet | null = null;
export function carry() {
  const s = sets[picked];
  if (!s) return;
  if (!carried) {
    if (!s.power) return;
    carried = s;
    s.twv += 0.6;
    clunk(panOf(s));
  } else {
    if (s !== carried) passPicture(carried, s);
    carried = null;
  }
  wake();
}
// Escape lets go of a carried picture.
export function dropCarried() { carried = null; }
