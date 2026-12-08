// Load order: loop runs first.
import './loop.ts';
import { reduced } from '../../shared/stim.js';
import { state } from './state.ts';
import { clamp } from './util.ts';
import { stage } from './bar.ts';
import { canvas } from './gl.ts';
import { WS } from './place.ts';
import { car } from './run/car.ts';
import { asp, HZ, F, cam, sway, SWAY_YAW, SWAY_PITCH } from './view/camera.ts';
import { PARK, TOPA, wip, instantWipe } from './run/wipers.ts';
import { wake, proceed } from './loop.ts';

// A tap proceeds from the shot; on the run it flicks the wipers once.
// A press that moves 8 px takes the wipers by hand, on the run only.
let ptr: { id: number; x: number; y: number; drag: boolean } | null = null;
// The glass point under the pointer, in glass metres, as the shaders find it.
const paneAt = (e: PointerEvent) => {
  const r = stage.getBoundingClientRect();
  const u = (e.clientX - r.left) / r.width, v = 1 - (e.clientY - r.top) / r.height;
  const s0 = [(u - 0.5) * asp, v - HZ, -F], R = cam.rot, o = cam.eye;
  const d = [0, 1, 2].map(i => R[i] * s0[0] + R[3 + i] * s0[1] + R[6 + i] * s0[2]);
  const dn = d[1] * WS.ru - d[2] * WS.ry, c = (WS.cy - o[1]) * WS.ru + (WS.cu + o[2]) * WS.ry;
  if (dn <= 1e-4) return [0, 0];
  const t = c / dn, P = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
  return [P[0] - 0.36, (P[1] - WS.cy) * WS.ry + (P[2] + WS.cu) * WS.ru];
};
// The blade angle that points at glass point p, round the driver's pivot.
const angleAt = (p: number[]) => clamp(Math.atan2(p[1] - 0.012, p[0] + 0.4), PARK, TOPA);
canvas.addEventListener('pointerdown', e => {
  if (ptr || e.button > 0) return;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* A synthetic pointer has no capture. */ }
  ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, drag: false };
});
canvas.addEventListener('pointermove', e => {
  if (!ptr || e.pointerId !== ptr.id) return;
  if (!ptr.drag && Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y) > 8) { ptr.drag = true; if (state.phase === 'run') wip.mode = 'hand'; }
  if (ptr.drag && state.phase === 'run') { wip.target = angleAt(paneAt(e)); state.stillFor = 0; wake(); }
});
// A mouse over the glass turns the head toward it; leaving lets it settle.
canvas.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || state.phase !== 'run' || reduced()) return;
  const r = canvas.getBoundingClientRect();
  // A positive yaw turns left, so the mouse's x flips.
  sway.tx = clamp(1 - ((e.clientX - r.left) / r.width) * 2, -1, 1) * SWAY_YAW;
  sway.ty = clamp(1 - ((e.clientY - r.top) / r.height) * 2, -1, 1) * SWAY_PITCH;
  wake();
});
canvas.addEventListener('pointerleave', () => { sway.tx = sway.ty = 0; wake(); });
function release(e: PointerEvent) {
  if (!ptr || (e && e.pointerId !== ptr.id)) return;
  const tap = !ptr.drag && e?.type === 'pointerup';
  if (ptr.drag && state.phase === 'run') { wip.mode = 'rest'; if (reduced()) instantWipe(); }
  ptr = null;
  if (!tap) { wake(); return; }
  if (state.phase === 'run' && car.mode === 'rolling' && !reduced()) { wip.mode = 'cycle'; wip.t = 0; wip.held = false; state.stillFor = 0; wake(); }
  else proceed();
}
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('lostpointercapture', release);
stage.addEventListener('keydown', e => {
  if (e.target !== stage || (e.key !== ' ' && e.key !== 'Enter')) return;
  e.preventDefault();
  proceed();
});
