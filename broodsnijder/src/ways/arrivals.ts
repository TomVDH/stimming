/* ---------- arrivals ---------- */
// What an arrival adds to the loaf's pose: a stretch, and an offset for each slice.
import { puffAt } from './grave.ts';
import { DEV, S, tween } from '../util.ts';
import { vars } from '../state.ts';
import { arrivePick, frozen, SMOKE } from '../main.ts';
import { REST } from '../layout.ts';
import { markTwinkle } from '../fx/screen.ts';
import { V } from '../fx/crumbs.ts';
import { ARRIVALS, type ArrivalStage } from '../arrivals.ts';
export const arr: { sx: number; sy: number; sz: number; slice: ((i: number) => [number, number]) | null } = { sx: 1, sy: 1, sz: 1, slice: null };
// The loaf's centre is this far above its base; a turn about the centre must shift the base.
export const MID_H = 0.118;

/** Plays one arrival for the loaf in play: a new loaf comes to its mark. */
export async function arrive(ep: number) {
  const g = vars.loaf.group;
  g.rotation.order = 'ZYX';
  const pickA = DEV.spawn !== '' ? DEV.spawn : arrivePick;
  let n = pickA === 'random' ? Math.floor(Math.random() * ARRIVALS.length) : +pickA;
  // Never the same one twice in a row; reduced motion gets the plain slide.
  if (pickA === 'random' && n === vars.lastArrival) n = (n + 1) % ARRIVALS.length;
  if (frozen) n = 0;
  vars.lastArrival = n;
  const [, sec, play] = ARRIVALS[n], fired = new Set<number>();
  const c: ArrivalStage & { k: number } = {
    at: (dx, dy, dz) => g.position.set(REST.x + dx, REST.y + dy, REST.z + dz),
    rx: a => { g.rotation.x = a; g.position.y += MID_H * (1 - Math.cos(a)); g.position.z -= MID_H * Math.sin(a); },
    ry: a => { g.rotation.y = a; },
    rz: a => { g.rotation.z = a; g.position.x += MID_H * Math.sin(a); g.position.y += MID_H * (1 - Math.cos(a)); },
    size: v => { S.grow = v; },
    stretch: (x, y, z) => { arr.sx = x; arr.sy = y; arr.sz = z; },
    show: on => { S.loafOn = on ? 1 : 0; },
    slices: fn => { arr.slice = fn; },
    once: (t, fn) => { if (!fired.has(t) && c.k >= t) { fired.add(t); fn(); } },
    puff: (count, kick) => puffAt(REST.x, 0.05, REST.z, count, kick, SMOKE, 0.5, 1.5),
    twinkle: dy => { markTwinkle(V.set(REST.x, REST.y + dy, REST.z)); tween(0.4, t => { S.tw = t; }, v => v).then(() => { S.tw = 0; }); },
    jolt: v => { S.jolt = Math.max(S.jolt, v); },
    crumbs: count => puffAt(REST.x, 0.03, REST.z, count, 0.9, null, 0.5, 1),
    k: 0,
  };
  const pose = (k: number) => {
    // Each frame starts from the loaf at rest; the arrival then moves it.
    g.position.copy(REST); g.rotation.set(0, 0, 0);
    S.grow = 1; S.loafOn = 1; arr.sx = arr.sy = arr.sz = 1; arr.slice = null;
    c.k = k;
    play(k, c);
  };
  pose(0);
  await tween(sec, pose, v => v);
  // The loaf ends at rest, whole, whatever the arrival did.
  if (ep !== vars.epoch) return false;
  g.position.copy(REST); g.rotation.set(0, 0, 0);
  S.grow = 1; S.loafOn = 1; arr.sx = arr.sy = arr.sz = 1; arr.slice = null;
  return true;
}
