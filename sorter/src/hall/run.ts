// The hall's boot, camera, bar and frame loop.
import { PerspectiveCamera } from 'three';
import { initPage, onQuality, onReducedChange, pixelRatio, reduced, whenVisible } from '../../../shared/stim.js';
import { canvas, fail, held, markReady, qs, renderer, stage, TOY, wait } from '../setup.ts';
import { scene } from './build.ts';
import { beltMap } from './surfaces.ts';
import { setRuns } from './parcels.ts';
import { lightHall } from './env.ts';
import { swingArms } from './arms.ts';
import { applyDay, clock, fitShadow, GAIN, isTime, TIMES, type TimeId } from './daylight.ts';
import { SPEEDS } from './flow.ts';
import { frame, nextCut, NUDGE, pickCut, recut, SHOTS } from './cuts.ts';
import { boxAt, buildRide, endRide, ride, startRide, stepRide } from './ride.ts';

stage.setAttribute('aria-label', 'A huge automated sorting hall. Parcels ride belts and drop into pits by colour. Tap a box, or press F, to ride it.');
// The hall's shadows are still, so they draw on a change only.
renderer.shadowMap.autoUpdate = false;
// The shader error check stalls the first frame, so only Dev has it.
renderer.debug.checkShaderErrors = qs.has('dev');

const camera = new PerspectiveCamera(54, 16 / 9, 1, 600);

// Frames slower than 1/38 s for 2 s drop the pixel ratio once.
const slow = { low: false, avg: 1 / 60, over: 0, t: 0 };
function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  renderer.setPixelRatio(pixelRatio(w, h, { low: slow.low }));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  frame(camera, 0, reduced());
}
function slowStep(dt: number) {
  slow.t += dt;
  if (slow.low || slow.t < 4) return;
  slow.avg += (dt - slow.avg) * 0.1;
  slow.over = slow.avg > 1 / 38 ? slow.over + dt : 0;
  if (slow.over > 2) { slow.low = true; resize(); }
}

const SLEEP = +(qs.get('sleep') ?? '') || 60000;
// Milliseconds the belts take to stop.
const EASE = 2000;
const loopState = { raf: 0, last: 0, input: performance.now(), visible: true, ready: false };
window.addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || !/^[0-7]$/.test(e.key)) return;
  const id = e.key === '0' ? 'auto' : SHOTS[+e.key - 1].id;
  ui.setting?.('view')?.set(id, true);
  pickCut(id);
  show();
});
// QA can open one view with ?view=<id>.
if (qs.get('view')) pickCut(qs.get('view')!);
// Metres of belt so far; a large start fills every lane.
let belt = 4000;
// The bar restores a saved pace but does not call back, so read it here.
const savedPace = (() => { try { return localStorage.getItem(`stimming.${TOY}.beltPace`); } catch { return null; } })();
let pace: keyof typeof SPEEDS = savedPace && savedPace in SPEEDS ? savedPace as keyof typeof SPEEDS : 'busy';

// The time of day and the pace persist per browser; storage is optional.
const TIME_KEY = `stimming.${TOY}.time`;
// QA can open one hour with ?time=<id>.
const stored = qs.get('time') ?? (() => { try { return localStorage.getItem(TIME_KEY); } catch { return null; } })();
const time0: TimeId = isTime(stored) ? stored : 'dusk';
clock.to(TIMES[time0]);
clock.snap();
function pickTime(id: string) {
  if (!isTime(id)) return;
  try { localStorage.setItem(TIME_KEY, id); } catch { /* storage is optional */ }
  clock.to(TIMES[id]);
  if (reduced() || !loopState.ready) { clock.snap(); applyDay(); if (loopState.ready) draw(); }
  wake();
}

function draw() { renderer.render(scene, camera); }
function loop(now: number) {
  loopState.raf = 0;
  if (!loopState.visible) return;
  const gap = (now - (loopState.last || now)) / 1000;
  const dt = Math.min(0.05, gap);
  loopState.last = now;
  const run = Math.max(0, Math.min(1, 1 - (now - loopState.input - SLEEP) / EASE));
  // The belts wait while the intro holds.
  const sdt = held ? 0 : dt * run;
  belt += SPEEDS[pace] * sdt;
  beltMap.offset.y = (belt / 0.5) % 1;
  setRuns(belt);
  swingArms(belt, sdt);
  // The hour eases to a new pick, with shadows following.
  if (clock.moving) { clock.step(dt); applyDay(); }
  if (ride.on) {
    // A ride keeps the hall awake until it ends.
    loopState.input = now;
    if (!stepRide(camera, belt, sdt, reduced())) leaveRide();
  } else if (frame(camera, sdt, reduced())) fitShadow();
  draw();
  if (!held) slowStep(Math.min(0.25, gap));
  if (run > 0 || clock.moving) loopState.raf = requestAnimationFrame(loop);
}
function wake() {
  loopState.input = performance.now();
  if (loopState.ready && loopState.visible && !loopState.raf) { loopState.last = performance.now(); loopState.raf = requestAnimationFrame(loop); }
}
const stop = () => { cancelAnimationFrame(loopState.raf); loopState.raf = 0; };

buildRide(scene);
function leaveRide() {
  if (!ride.on) return;
  endRide();
  recut();
  if (frame(camera, 0, reduced())) fitShadow();
}
function goRide(box?: { j: number, slot: number }) {
  startRide(camera, belt, box);
  wake();
}
// A tap on a bus box rides it; a tap elsewhere ends the ride.
const under = (e: PointerEvent) => {
  const r = canvas.getBoundingClientRect();
  return boxAt(e.clientX - r.left, e.clientY - r.top, r.width, r.height, camera, belt);
};
let press = { x: 0, y: 0 };
canvas.addEventListener('pointerdown', e => { press = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', e => {
  if (e.button !== 0 || Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) return;
  const box = under(e);
  if (box) goRide(box);
  else if (ride.on) { leaveRide(); wake(); }
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') canvas.classList.toggle('over', !!under(e));
});
window.addEventListener('keydown', e => { if (e.key === 'Escape' && ride.on) { leaveRide(); wake(); } });

const camRow = (id: keyof typeof NUDGE, label: string, group?: string) => ({
  id: `hall-cam-${id}`, label, type: 'slider' as const, min: -30, max: 30, step: 0.25, value: 0, group,
  onInput: (v: number) => { NUDGE[id] = v; resize(); wake(); },
});
const reset = () => { leaveRide(); belt = 4000; pickCut('auto'); ui.setting?.('view')?.set('auto', true); wake(); };
// The still view redraws at once when nothing else will.
function show() {
  leaveRide();
  if (frame(camera, 0, reduced())) fitShadow();
  if (loopState.ready) draw();
  wake();
}
const RIDE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h9v9H5z"/><path d="M15 12h5M17 9l3 3-3 3"/></svg>';
const VIEW_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h11v9H3z"/><path d="M14 11l6-3v9l-6-3"/></svg>';
const gain = (id: keyof typeof GAIN, label: string, max: number, group?: string) => ({
  id: `hall-${id}`, label, type: 'slider' as const, min: 0, max, step: max / 200, value: GAIN[id], group,
  onInput: (v: number) => { GAIN[id] = v; applyDay(); wake(); },
});
const ui = initPage({ id: TOY, silent: true, bar: {
  choice: {
    label: 'Time', value: time0, display: 'segments',
    options: [{ value: 'dawn', label: 'Dawn' }, { value: 'day', label: 'Day' }, { value: 'dusk', label: 'Dusk' }, { value: 'night', label: 'Night' }],
    onPick: pickTime,
  },
  settings: [{
    id: 'view', label: 'View', type: 'choice' as const, display: 'stepper' as const, value: 'auto',
    options: [{ value: 'auto', label: 'Cuts' }, ...SHOTS.map(s => ({ value: s.id, label: s.name }))],
    onPick: (id: string) => { pickCut(id); show(); },
  }, {
    id: 'beltPace', label: 'Pace', type: 'choice' as const, display: 'stepper' as const, value: pace, persist: true,
    options: [{ value: 'calm', label: 'Calm' }, { value: 'busy', label: 'Busy' }, { value: 'rush', label: 'Rush' }],
    onPick: (id: string) => { pace = id as keyof typeof SPEEDS; wake(); },
  }],
  actions: [
    { verb: 'ride', key: 'F', label: `Ride${RIDE_SVG}`, onPress: () => goRide() },
    { verb: 'view', key: 'V', label: `View${VIEW_SVG}`, onPress: () => { ui.setting?.('view')?.set(nextCut(), true); show(); } },
  ],
  help: [['tap a box', 'Ride it into its pit'], ['F', 'Ride one picked for you'], ['Esc', 'Get off'], ['watch', 'The hall sorts by itself'], ['V', 'Hold the next view'], ['1 to 7', 'Hold one view'], ['0', 'Let the cuts run'], ['time', 'Pick the time of day'], ['pace', 'Set the belt speed, in Settings']],
  quality: true,
  reset,
  dev: [
    gain('sun', 'Sun', 10, 'Light'),
    gain('fill', 'Room fill', 4),
    gain('shafts', 'Sun shafts', 0.3),
    gain('glass', 'Sky glass', 3),
    camRow('x', 'Eye across', 'Camera'),
    camRow('y', 'Eye height'),
    camRow('z', 'Eye along'),
    camRow('lx', 'Look across'),
    camRow('ly', 'Look height'),
    camRow('lz', 'Look along'),
    camRow('lens', 'Lens'),
  ],
} });

onQuality(() => { resize(); wake(); });
onReducedChange(() => wake());
whenVisible(stage, (v: boolean) => {
  loopState.visible = v;
  if (v) { if (loopState.ready) draw(); wake(); } else { stop(); loopState.last = 0; }
});
new ResizeObserver(() => { resize(); if (loopState.ready) draw(); }).observe(stage);
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); });
canvas.addEventListener('webglcontextrestored', () => { lightHall(scene); applyDay(); draw(); wake(); });
for (const type of ['pointerdown', 'pointermove', 'keydown'] as const) window.addEventListener(type, wake);

(async () => {
  resize();
  applyDay();
  setRuns(belt);
  swingArms(belt, 1);
  // A hidden tab never polls the compile, so a timeout caps the wait.
  await Promise.race([renderer.compileAsync(scene, camera), wait(4000)]);
  draw();
  loopState.ready = true;
  markReady();
  requestAnimationFrame(() => canvas.classList.add('on'));
  wake();
})().catch(err => { console.error(err); fail(); markReady(); });
