import type * as THREE_NS from 'three';
import type { RoomEnvironment as RoomEnvironmentT } from 'three/addons/environments/RoomEnvironment.js';
import { initPage, sound, onQuality, pixelRatio, stage as loadStage, idle } from '../../shared/stim.js';
import { type Vec2 } from './types.ts';
import { bindFace, follow, makeStroke } from './strokes.ts';
import { game } from './state.ts';
import { failed, start } from './start.ts';
import { audio, unlock } from './sound.ts';
import { CLEAR_MIN, onPlane, rayAt } from './scene.ts';
import { setHover } from './preview.ts';
import { gridPlan, pressPlan, seedAt, startPress } from './press.ts';
import { newBar } from './newbar.ts';
import { wake } from './loop.ts';
import { enter, release } from './input.ts';
import { bounds, hitAny } from './frames.ts';
import { setSoap, SOAPS, swatchCss } from './colour.ts';
import { blow } from './blow.ts';
import { COORD } from './bar.ts';
import { NC, NX, NY, SZ } from './values.ts';
import { finishAuto, nextCut } from './autocut.ts';

loadStage('libs');
export const panel = document.getElementById('table')!;
const RM = matchMedia('(prefers-reduced-motion: reduce)');
export let reduce = RM.matches;
RM.addEventListener?.('change', e => { reduce = e.matches; });
export const nowS = () => performance.now() / 1000;

game.soapAt = Math.floor(Math.random() * SOAPS.length);
const coarse = matchMedia('(pointer: coarse)').matches;
export const ui = initPage({ id: 'soap', bar: {
  choice: { label: 'Soap', value: String(game.soapAt),
    options: SOAPS.map((v, i) => ({ value: String(i), label: v.name, key: String(i + 1), dot: swatchCss(v) })),
    onPick: v => setSoap(+v) },
  actions: [
    { verb: 'new', label: 'New', key: 'N', onPress: () => newBar() },
    { verb: 'blow', label: 'Blow', key: 'B', onPress: () => blow() },
  ],
  quality: true,
  keys: coarse
    ? [['drag', 'score the soap'], ['drag from the mat', 'slice through the soap'], ['tap a cube', 'pop a scored cube'], ['hold a cube', 'spread the crack']]
    : [['drag', 'score the soap'], ['shift + drag', 'slice through the soap'], ['ctrl + click', 'pop the whole grid'], ['space', 'make the next cut']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['drag', 'Score the soap'], ['drag back and forth', 'Cut a score deeper'], ['drag from the mat', 'Slice through the soap'],
    ['shift + drag', 'Slice through the soap'], ['click', 'Pop a scored cube'], ['hold', 'Spread the crack'], ['release', 'Pop the cracked cubes'],
    ['ctrl + click', 'Pop the whole grid'], ['space', 'Make the next cut'], ['enter', 'Pop the whole grid'],
    ['B', 'Blow the small pieces off the mat'], ['N', 'Start a new bar'], ['1 2 3 4 5 6', 'Change the soap']],
} });

// Touchend is the gesture iOS needs.
['pointerdown', 'pointerup', 'keydown', 'touchend'].forEach(t => addEventListener(t, unlock, { capture: true, passive: true }));

for (let id = 0; id < NC; id++) { COORD[0][id] = id % NX; COORD[1][id] = ((id / NX) | 0) % NY; COORD[2][id] = (id / SZ) | 0; }

// The last fit's strips show if a bar change needs a refit.
game.clearTop = CLEAR_MIN;
game.clearFoot = CLEAR_MIN;

/* ---------- preview: a line shows where each cut will land ---------- */
// Scores draw dashed; slices draw solid and drop down both ends.
export let kbFocus = false;

export const GUST_DUR = 1.5, GUST_DIR: Vec2 = (() => { const l = Math.hypot(0.94, 0.34); return [0.94 / l, -0.34 / l]; })();

/* ---------- one loop, only while something moves ---------- */
export let onScreen = true;

/* ---------- input ---------- */
panel.addEventListener('pointerdown', e => {
  // A Mac reports Ctrl-click as the right button.
  if (!game.ready || game.sweep || game.press || (e.pointerType === 'mouse' && e.button !== 0 && !(e.ctrlKey && e.button === 2))) return;
  if (game.stroke) { if (game.stroke.kind !== 'auto') return; finishAuto(); }
  game.hover = null;
  const rs = rayAt(e.clientX, e.clientY), h = hitAny(rs), st = makeStroke('user');
  st.id = e.pointerId;
  st.outside = !h;
  st.deep = e.shiftKey;
  st.ray = rs;
  if (h) {
    st.pc = h.pc;
    st.box = bounds(h.pc);
    bindFace(st, h.hit, null);
    const q = onPlane(h.r, st.a, st.F);
    if (q) st.pts.push(q);
    // A press on a scored cube of the bar's top may pop it.
    const id = q && h.pc === game.bar && st.a === 1 && st.sg > 0 ? seedAt(q, st.F) : -1, rings = id >= 0 ? pressPlan(id) : null;
    // Ctrl-click pops the whole grid from that cube.
    if (rings && e.ctrlKey) { startPress(rings, 'auto'); wake(); return; }
    if (rings) st.press = { rings, x: e.clientX, y: e.clientY, t0: nowS() };
  }
  game.stroke = st;
  try { panel.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
  wake();
});
panel.addEventListener('pointermove', e => {
  const st = game.stroke;
  if (!st) { if (e.pointerType === 'mouse') setHover(e.clientX, e.clientY); return; }
  if (st.kind !== 'user' || e.pointerId !== st.id) return;
  if (e.shiftKey) st.deep = true;
  // A real move turns a press into a drag.
  if (st.press && Math.hypot(e.clientX - st.press.x, e.clientY - st.press.y) > 9) st.press = null;
  const list = e.getCoalescedEvents?.() || [];
  for (const c of list.length ? list : [e]) {
    const rs = rayAt(c.clientX, c.clientY);
    if (st.a < 0) { enter(st, rs, c.clientX, c.clientY); if (st.a < 0) continue; }
    follow(st, rs);
  }
  wake();
});
panel.addEventListener('contextmenu', e => e.preventDefault());
panel.addEventListener('pointerleave', e => { if (!game.stroke && e.pointerType === 'mouse') setHover(null, null); });
panel.addEventListener('pointerup', release);
panel.addEventListener('pointercancel', release);
panel.addEventListener('lostpointercapture', release);
// Keyboard focus shows where Space will cut next.
panel.addEventListener('focus', () => { kbFocus = panel.matches(':focus-visible'); wake(); });
panel.addEventListener('blur', () => { kbFocus = false; wake(); });

/* ---------- keys: the shell binds N, B and 1 to 6 ---------- */
addEventListener('keydown', e => {
  if (!game.ready || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
  // Buttons, links and the Settings sheet keep their own keys.
  if (e.target instanceof Element && e.target.closest('button, a, input, select, textarea')) return;
  if (e.key === ' ') { e.preventDefault(); if (!e.repeat) nextCut(); }
  else if (e.key === 'Enter') {
    // Enter pops the whole grid from its middle.
    const rings = !e.repeat && !game.press && !game.sweep && !game.stroke ? gridPlan() : null;
    if (rings) startPress(rings, 'auto');
  }
});
sound.onChange(on => {
  if (on) audio();
  else if (game.ac) game.ac.suspend()?.catch(() => {});
});
new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) wake(); }).observe(panel);
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

start().catch(err => { console.error(err); failed(); });
