// Load order: channels deal the first lineup before the pointer listens.
import './screens/channels.ts';
import { Vector3, type Mesh } from 'three';
import { clamp, rnd } from './util.ts';
import { CAT, EYE } from './lib.ts';
import { panel } from './setup.ts';
import { state } from './state.ts';
import { HREF } from './models/tree.ts';
import { sets, type TvSet } from './world/sets.ts';
import { sway, wob } from './world/physics.ts';
import { changeChannel, powerSet } from './screens/channels.ts';
import { startWatch } from './screens/watch.ts';
import { passPicture } from './screens/pass.ts';
import { lantern, toggleLantern } from './play/lantern.ts';
import { hoverRemote, nearRemote, pickRemote, pressRemote } from './play/remote.ts';
import { baseCam, camera, hitV, inv, ndc, ndcOf, plane, ray, view, zoom, zoomOnto, zoomTo } from './view/camera.ts';
import { raf, wake } from './loop.ts';
import { party } from './screens/party.ts';

/* ---------- input: pointer, keys, wheel and pinch ---------- */
// A press on the stage: its pointer, its set and what it has become.
interface Held {
  id: number; s: TvSet | null; x0: number; y0: number; drag: boolean; long: boolean; t0: number;
  lantern: boolean; remote: Mesh | null; gx: number; gy: number; gk: number; s0: [number, number];
  // The grab offset keeps the gripped spot under the hand.
  ox: number; oy: number;
}
// A point on the page, from an event or a pinch centre.
interface PointLike { clientX: number; clientY: number; pointerType?: string }
// Key handlers skip typing fields and focused controls.
const inside = (e: Event, sel: string) => !!(e.target as Element | null)?.closest?.(sel);
export let held: Held | null = null, kbd = false, picked = -1, enterT = 0, enterAt = 0, enterFired = false;
let holdT = 0, shakeDir = 1;
// A drag starts after 8 px.
// A hold takes 450 ms, past the standard 260 ms (Tom, 2026-12-06).
export const DRAG_PX = 8, HOLD_MS = 450;
// A drag moves the tree less than the hand, so it feels heavy.
const DRAG_GAIN = 0.55;
export let pointerIn = false, pointerAt = -1e9, hover: TvSet | null = null;
let taps: number[] = [];
export const pointer = { x: 0, y: 0 };
function toNdc(e: PointLike) {
  const r = panel.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  ray.setFromCamera(ndc, camera);
  return r;
}
function planeHit(e: PointLike, z: number) {
  toNdc(e);
  plane.constant = -z;
  return ray.ray.intersectPlane(plane, hitV) ? hitV : null;
}
// A press near a set takes it; the margin is in set units.
const NEAR = 0.1;
// A ray tests each set's box; a near miss tests a wider box.
// Touch also takes the nearest set.
// The skip set is the one in hand; a drop never lands on itself.
function pick(e: PointLike, skip: TvSet | null = null, near = 0) {
  const r = toNdc(e);
  let best = hitBox(skip, 0.03);
  if (!best && near) best = hitBox(skip, near);
  if (!best && e.pointerType !== 'mouse') {
    let bd = 30;
    for (const s of sets) {
      if (s === skip) continue;
      const p = ndcOf(s.sx, s.sy, s.sz, s.group.matrixWorld), dx = ((p.x - ndc.x) / 2) * r.width, dy = ((p.y - ndc.y) / 2) * r.height;
      const dd = Math.hypot(dx, dy);
      if (dd < bd) { bd = dd; best = s; }
    }
  }
  return best;
}
// A carried set drops onto the set under its own screen.
// The hand may be far off, past the cord's reach.
function under(s: TvSet, pointerType: string) {
  const p = ndcOf(s.sx, s.sy, s.sz, s.group.matrixWorld), r = panel.getBoundingClientRect();
  return pick({ clientX: r.left + ((p.x + 1) / 2) * r.width, clientY: r.top + ((1 - p.y) / 2) * r.height, pointerType }, s);
}
// The ray must be set first; m widens each box.
function hitBox(skip: TvSet | null, m: number) {
  const o = new Vector3(), d = new Vector3();
  let best: TvSet | null = null, bt = Infinity;
  for (const s of sets) {
    if (s === skip) continue;
    inv.copy(s.group.matrixWorld).invert();
    o.copy(ray.ray.origin).applyMatrix4(inv);
    d.copy(ray.ray.direction).transformDirection(inv);
    const lo = [-s.w / 2 - m, s.low - m, -s.d / 2 - m], hi = [s.w / 2 + m, s.h / 2 + 0.02 + m, s.d / 2 + m];
    let t0 = -Infinity, t1 = Infinity;
    for (let k = 0; k < 3; k++) {
      const ok = o.getComponent(k), dk = d.getComponent(k);
      if (Math.abs(dk) < 1e-9) { if (ok < lo[k] || ok > hi[k]) { t0 = Infinity; break; } continue; }
      let a = (lo[k] - ok) / dk, b = (hi[k] - ok) / dk;
      if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a);
      t1 = Math.min(t1, b);
    }
    if (t0 <= t1 && t1 > 0 && t0 < bt) { bt = t0; best = s; }
  }
  return best;
}
// A sphere round the lantern body takes the tap.
function lanternHit(e: PointLike) {
  toNdc(e);
  hitV.set(lantern.x, 0.2, lantern.z);
  return ray.ray.distanceSqToPoint(hitV) < 0.2 * 0.2;
}
function showRing() { sets.forEach((s, i) => { s.ring.visible = kbd && i === picked; }); }
panel.addEventListener('pointerdown', e => {
  if (!state.ready || held || (e.pointerType === 'mouse' && e.button !== 0)) return;
  kbd = false;
  showRing();
  try { panel.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
  // The remote takes the press before any set.
  toNdc(e);
  const rb = pickRemote(ray), s = rb ? null : pick(e, null, NEAR);
  held = { id: e.pointerId, s, x0: e.clientX, y0: e.clientY, drag: false, long: false, t0: performance.now(), lantern: false, remote: rb, gx: 0, gy: 0, gk: 1, s0: [0, 0], ox: 0, oy: 0 };
  if (s) {
    const g = planeHit(e, s.c[2]);
    if (g) { held.ox = s.c[0] - g.x; held.oy = s.c[1] - g.y; }
    // Holding still long enough marks the press as a hold.
    holdT = window.setTimeout(() => {
      if (held && held.s === s && !held.drag) held.long = true;
    }, HOLD_MS);
  } else if (rb) hoverRemote(rb);
  else if (lanternHit(e)) held.lantern = true;
  else {
    const p = planeHit(e, 0) || hitV.set(0, 1.5, 0);
    held.gx = p.x;
    held.gy = p.y;
    held.gk = clamp(p.y / HREF, 0.5, 1.6) ** 2;
    held.s0 = [sway.p[0], sway.p[1]];
    sway.tgt = [sway.p[0], sway.p[1]];
  }
  panel.classList.add('held');
  wake();
});
panel.addEventListener('pointermove', e => {
  const r = panel.getBoundingClientRect();
  pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  pointer.y = 1 - ((e.clientY - r.top) / r.height) * 2;
  pointerIn = true;
  pointerAt = performance.now();
  if (!state.ready) return;
  // A watching eye or cat wakes the loop, even when nothing else moves.
  if (!raf && state.ready && nearRemote(pointer.x, pointer.y)) wake();
  if (!raf && sets.some(s => s.power && (s.ch === EYE || s.ch === CAT || (s.sync > 0.5 && party.kind === 0)))) wake();
  if (!held) {
    if (e.pointerType === 'mouse') {
      toNdc(e);
      const rb = pickRemote(ray), h = rb ? null : pick(e, null, NEAR);
      hoverRemote(rb);
      panel.classList.toggle('grab', !!h || !!rb);
      panel.classList.toggle('lamp', !h && !rb && lanternHit(e));
      if (h !== hover) { hover = h; wake(); }
    }
    return;
  }
  if (e.pointerId !== held.id) return;
  if (!held.drag && Math.hypot(e.clientX - held.x0, e.clientY - held.y0) > DRAG_PX) { held.drag = true; clearTimeout(holdT); }
  if (!held.drag || held.lantern || held.remote) return;
  const s = held.s;
  if (s) {
    // The set under a carried set lights, so the drop shows.
    const h = under(s, e.pointerType);
    if (h !== hover) hover = h;
    const p = planeHit(e, s.c[2]);
    if (p) s.drag = [p.x + held.ox, p.y + held.oy, s.c[2]];
  } else {
    const p = planeHit(e, 0);
    // The tree follows at 55 percent of the hand, within a smaller range.
    if (p) sway.tgt = [clamp(held.s0[0] + ((p.x - held.gx) * DRAG_GAIN) / held.gk, -0.3, 0.3), clamp(held.s0[1] - ((p.y - held.gy) * 0.6 * DRAG_GAIN) / held.gk, -0.22, 0.22)];
  }
  wake();
});
panel.addEventListener('pointerleave', () => { pointerIn = false; hover = null; hoverRemote(null); wake(); });
function lift(e: PointerEvent) {
  if (!held || e.pointerId !== held.id) return;
  clearTimeout(holdT);
  const s = held.s;
  if (s) {
    // A still hold switches the set on release; a tap changes its channel.
    if (!held.drag && e.type === 'pointerup') { if (held.long) powerSet(s, !s.power); else changeChannel(s); }
    // A set let go over another set passes its picture across.
    else if (held.drag && e.type === 'pointerup') { const t = under(s, e.pointerType); if (t) passPicture(s, t); }
    s.drag = null;
    hover = null;
  } else if (held.remote) {
    if (!held.drag && e.type === 'pointerup') pressRemote(held.remote);
  } else if (held.lantern) {
    if (!held.drag && e.type === 'pointerup') toggleLantern();
  } else {
    sway.tgt = null;
    // A tap on the wood gives the tree a small knock.
    // Three quick taps wake the watchers.
    if (!held.drag && e.type === 'pointerup') {
      sway.v[0] += rnd(-0.5, 0.5);
      sway.v[1] += rnd(-0.3, 0.3);
      const now = performance.now();
      taps = taps.filter(t => now - t < 1200).concat(now);
      if (taps.length >= 3) { taps = []; startWatch(); }
    }
  }
  held = null;
  panel.classList.remove('held');
  wake();
}
(['pointerup', 'pointercancel', 'lostpointercapture'] as const).forEach(t => panel.addEventListener(t, lift));
panel.addEventListener('contextmenu', e => e.preventDefault());

export function shake() {
  sway.v[0] += shakeDir * 1.7;
  sway.v[1] += rnd(-0.6, 0.6);
  shakeDir = -shakeDir;
  for (const W of wob) { W.v[0] += rnd(-0.8, 0.8); W.v[1] += rnd(-0.5, 0.5); }
  wake();
}
// Arrow keys hop to the nearest set in that direction.
function pickDir(dir: [number, number]) {
  const pos = sets.map(s => { const p = ndcOf(s.sx, s.sy, s.sz, s.group.matrixWorld); return [p.x * view.A, p.y]; });
  const from = picked >= 0 ? pos[picked] : [0, 0];
  let best = -1, bs = Infinity;
  pos.forEach((p, i) => {
    if (i === picked) return;
    const dx = p[0] - from[0], dy = p[1] - from[1], along = dx * dir[0] + dy * dir[1], dist = Math.hypot(dx, dy);
    if ((dir[0] || dir[1]) && along <= 0.02) return;
    const score = dir[0] || dir[1] ? dist + 2 * Math.abs(dx * dir[1] - dy * dir[0]) : dist;
    if (score < bs) { bs = score; best = i; }
  });
  if (best >= 0) picked = best;
}
function nudge(s: TvSet, dir: [number, number]) {
  if (s.hang) {
    s.v[0] += dir[0] * 1.4;
    s.v[2] -= dir[1] * 1.1;
    s.twv += dir[0] * 0.8;
  } else {
    s.ov[1] += 1.3;
    s.ov[0] += dir[0] * 0.6;
  }
}
const ARROWS: Record<string, [number, number] | undefined> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
  if (inside(e, 'input, textarea, select, [contenteditable]')) return;
  const k = e.key, dir = ARROWS[k];
  if (k === ' ') {
    if (inside(e, 'button, a')) return;
    e.preventDefault();
    if (!e.repeat && state.ready) shake();
  } else if (dir) {
    e.preventDefault();
    if (!state.ready) return;
    kbd = true;
    if (e.shiftKey && picked >= 0) nudge(sets[picked], dir);
    else pickDir(dir);
    showRing();
    wake();
  } else if (k === 'Enter') {
    if (inside(e, 'button, a')) return;
    e.preventDefault();
    if (e.repeat || !state.ready) return;
    kbd = true;
    if (picked < 0) pickDir([0, 0]);
    showRing();
    enterFired = false;
    enterAt = performance.now();
    clearTimeout(enterT);
    enterT = window.setTimeout(() => { enterFired = true; }, HOLD_MS);
    wake();
  }
});
addEventListener('keyup', e => {
  if (e.key !== 'Enter' || !enterT) return;
  clearTimeout(enterT);
  enterT = 0;
  const s = sets[picked];
  if (s) { if (enterFired) powerSet(s, !s.power); else changeChannel(s); }
});
panel.addEventListener('focus', () => {
  if (!state.ready || !panel.matches(':focus-visible')) return;
  if (picked < 0) pickDir([0, 0]);
  kbd = true;
  showRing();
  wake();
});
panel.addEventListener('blur', () => { kbd = false; showRing(); wake(); });

/* ---------- zoom: the wheel and a pinch lean in toward a point ---------- */
// At a zoom limit the wheel scrolls the page as usual.
panel.addEventListener('wheel', e => {
  if (!state.ready) return;
  const goal = zoom.goal * Math.exp(-e.deltaY * 0.0016), s = e.deltaY < 0 ? pick(e, null, NEAR) : null;
  // A wheel in over a set leans onto that set.
  if (s) {
    if (zoomOnto(goal, s.c[0], s.c[1] - baseCam.cy)) e.preventDefault();
    return;
  }
  const p = planeHit(e, 0);
  if (p && zoomTo(goal, p.x, p.y - baseCam.cy)) e.preventDefault();
}, { passive: false });
const touches = new Map<number, [number, number]>();
let pinch: { d: number; k: number } | null = null;
const spread = () => { const [a, b] = [...touches.values()]; return [Math.hypot(a[0] - b[0], a[1] - b[1]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
panel.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch') return;
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (touches.size !== 2) return;
  // A second finger turns the touch into a pinch.
  if (held) {
    clearTimeout(holdT);
    if (held.s) held.s.drag = null;
    else sway.tgt = null;
    held = null;
    panel.classList.remove('held');
  }
  pinch = { d: spread()[0], k: zoom.goal };
});
panel.addEventListener('pointermove', e => {
  if (!touches.has(e.pointerId)) return;
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (!pinch || touches.size !== 2) return;
  const [d, mx, my] = spread(), p = planeHit({ clientX: mx, clientY: my }, 0);
  if (p && pinch.d > 0) zoomTo(pinch.k * (d / pinch.d), p.x, p.y - baseCam.cy);
});
(['pointerup', 'pointercancel'] as const).forEach(t => panel.addEventListener(t, e => {
  touches.delete(e.pointerId);
  if (touches.size < 2) pinch = null;
}));
