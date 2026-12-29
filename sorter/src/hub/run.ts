// The hub's boot, camera, bar and frame loop.
import { PerspectiveCamera } from 'three';
import { initPage, onQuality, onReducedChange, pixelRatio, reduced, whenVisible, type SettingRow } from '../../../shared/stim.js';
import { canvas, fail, held, markReady, qs, renderer, stage, TOY, wait } from '../setup.ts';
import { scene } from './build.ts';
import { setRun, shown } from './parcels.ts';
import { packHall } from './pack.ts';
import { lightHall } from '../hall/env.ts';
import { applyDay, clock, fitShadow, GAIN, isTime, TIMES, type TimeId } from './day.ts';
import { LAP, SPEEDS } from './flow.ts';
import { bakeSkins, setSkin, SKIN } from './skins.ts';
import { AIR, SHAFT } from './air.ts';
import { bakeShade, LAMPLIGHT } from './lamplight.ts';
import { drawHall, GLOW, sizeGlow, warmGlow } from './glow.ts';
import { drawFilm, dropLook, filmGap, filmHolds, filmNow, filmOwes, lookRow, makeLook } from './film.ts';
import { filmRows } from '../../../shared/film-dev.js';
import { moduleRows, readRows } from '../../../shared/devrows.js';
import { clearFall, runFall, seek } from './fallbox.ts';
import { END } from './fall.ts';
import { clearWalk, runWalk, seekLegs } from './walkbox.ts';
import { WALK } from './walk.ts';
import { PET, runCat } from './catskin.ts';
import { catWay } from './cat.ts';
import { clearSneeze, runSneeze, seekAchoo } from './sneezebox.ts';
import { HOP, SNEEZE } from './sneeze.ts';
import { clearHouse, runHouse, seekHome } from './housebox.ts';
import { END as HOUSE_END, PRE } from './house.ts';
import { BILLOW, DUST, DUSTLIGHT, setDustLook } from './dust.ts';
import { frame, freshCut, holdEvents, mayStop, nextCut, NUDGE, pickCut, recut, setRide, SHOTS } from './cuts.ts';
import { boxUnder, buildRide, endRide, ride, rideEye, rideOn, seekRide, startRide } from './ride.ts';
import { RIG } from './trip.ts';

// The hall's shadows are still, so they draw on a change only.
renderer.shadowMap.autoUpdate = false;
// The shader error check stalls the first frame, so only Dev has it.
renderer.debug.checkShaderErrors = qs.has('dev');

const camera = new PerspectiveCamera(54, 16 / 9, 1, 1700);

// Frames slower than 1/38 s for 2 s drop the pixel ratio once.
const slow = { low: false, avg: 1 / 60, over: 0, t: 0 };
function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  renderer.setPixelRatio(pixelRatio(w, h, { low: slow.low }));
  renderer.setSize(w, h, false);
  sizeGlow();
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (ride.on) rideEye(camera, 0, reduced()); else frame(camera, 0, reduced());
}
function slowStep(dt: number) {
  slow.t += dt;
  if (slow.low || slow.t < 4) return;
  slow.avg += (dt - slow.avg) * 0.1;
  slow.over = slow.avg > 1 / 38 ? slow.over + dt : 0;
  // A new size clears the canvas, so the frame draws again.
  if (slow.over > 2) { slow.low = true; resize(); draw(); }
}

// The run the hub opens at and resets to.
const START = 4000;
const SLEEP = +(qs.get('sleep') ?? '') || 60000;
// Milliseconds the belts take to stop.
const EASE = 2000;
const loopState = { raf: 0, last: 0, input: performance.now(), visible: true, ready: false };
window.addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || !/^[0-9]$/.test(e.key) || +e.key > SHOTS.length) return;
  const id = e.key === '0' ? 'auto' : SHOTS[+e.key - 1].id;
  ui.setting?.('view')?.set(id, true);
  pickCut(id);
  show();
});
// QA can open one view with ?view=<id>.
if (qs.get('view')) pickCut(qs.get('view')!);
// Carrier metres so far; a large start fills the whole chain.
let belt = START;
// The seconds of the cat's sleep so far.
let nap = 0;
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

const clearSmall = () => { clearFall(); clearWalk(); clearSneeze(); };
const clearAll = () => { clearSmall(); clearHouse(); };
// A frame from outside the loop counts as a cut.
function draw(cut = true) { packHall(camera, shown.run); drawHall(scene, camera); drawFilm(camera, cut); }
function loop(now: number) {
  loopState.raf = 0;
  if (!loopState.visible) return;
  if (filmHolds(now)) { loopState.raf = requestAnimationFrame(loop); return; }
  const slot = filmGap(), gap = (now - (loopState.last || now)) / 1000;
  const dt = Math.min(Math.max(0.05, slot * 1.5), gap);
  loopState.last = now;
  const run = Math.max(0, Math.min(1, 1 - (now - loopState.input - SLEEP) / EASE));
  // The belts wait while the intro holds.
  const sdt = held ? 0 : dt * run;
  // The house-size box stops every belt while it passes.
  belt += runHouse(sdt, belt, SPEEDS[pace], !ride.on && mayStop(reduced(), clearSmall), freshCut(), nap);
  if (ride.on) {
    // A ride keeps the hall awake until it ends.
    loopState.input = now;
    holdEvents();
    const next = rideOn(belt, clearAll);
    if (next === null) leaveRide(); else belt = next;
  }
  setRun(belt);
  runFall(sdt, belt, SPEEDS[pace]);
  runWalk(sdt, belt, SPEEDS[pace]);
  runSneeze(sdt, belt, SPEEDS[pace]);
  // The hour eases to a new pick, with shadows following.
  if (clock.moving) { clock.step(dt); applyDay(); }
  nap += sdt;
  setRide(belt, nap);
  let cut: boolean;
  if (ride.on) cut = rideEye(camera, sdt, reduced());
  else if (cut = frame(camera, sdt, reduced())) fitShadow();
  runCat(belt, nap, reduced(), camera);
  draw(cut);
  // The time that Film holds a frame back is not a slow frame.
  if (!held) slowStep(Math.min(0.25, slot ? Math.max(0, gap - slot) + 1 / 60 : gap));
  const moves = run > 0 || clock.moving;
  if (filmOwes(moves) || moves) loopState.raf = requestAnimationFrame(loop);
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
}
function goRide(p?: ReturnType<typeof boxUnder>) {
  belt = startRide(camera, belt, clearAll, p ?? undefined);
  wake();
}
// A tap on a box rides it; a tap elsewhere ends the ride.
const under = (e: PointerEvent) => {
  const r = canvas.getBoundingClientRect();
  return boxUnder(e.clientX - r.left, e.clientY - r.top, r.width, r.height, camera, belt);
};
let press = { x: 0, y: 0 };
canvas.addEventListener('pointerdown', e => { press = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', e => {
  if (e.button !== 0 || Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) return;
  const p = under(e);
  if (p) goRide(p); else if (ride.on) show();
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') canvas.classList.toggle('over', !!under(e));
});
window.addEventListener('keydown', e => { if (e.key === 'Escape' && ride.on) show(); });

const camRow = (id: keyof typeof NUDGE, label: string, group?: string) => ({
  id: `hall-cam-${id}`, label, type: 'slider' as const, min: -30, max: 30, step: 0.25, value: 0, group,
  onInput: (v: number) => { NUDGE[id] = v; resize(); wake(); },
});
const reset = () => { leaveRide(); belt = START; clearAll(); pickCut('auto'); ui.setting?.('view')?.set('auto', true); wake(); };
// The still view redraws at once when nothing else will.
function show() {
  leaveRide();
  setRide(belt, nap);
  if (frame(camera, 0, reduced())) fitShadow();
  runCat(belt, nap, reduced(), camera);
  if (loopState.ready) draw();
  wake();
}
const RIDE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h9v9H5z"/><path d="M15 12h5M17 9l3 3-3 3"/></svg>';
const VIEW_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h11v9H3z"/><path d="M14 11l6-3v9l-6-3"/></svg>';
const gain = (id: keyof typeof GAIN, label: string, max: number, group?: string) => ({
  id: `hall-${id}`, label, type: 'slider' as const, min: 0, max, step: max / 200, value: GAIN[id], group,
  onInput: (v: number) => { GAIN[id] = v; applyDay(); wake(); },
});
const rigRow = (id: keyof typeof RIG, label: string, min: number, max: number, group?: string) => ({
  id: `hub-ride-${id}`, label, type: 'slider' as const, min, max, step: (max - min) / 100, value: RIG[id], group,
  onInput: (v: number) => { RIG[id] = v; wake(); },
});
const skin = (id: keyof typeof SKIN, label: string, max: number, group?: string) => ({
  id: `hub-skin-${id}`, label, type: 'slider' as const, min: 0, max, step: max / 100, value: SKIN[id], group,
  onInput: (v: number) => { setSkin(id, v); draw(); wake(); },
});
const airRow = (id: keyof typeof AIR, label: string, max: number, group?: string) => ({
  id: `hub-air-${id}`, label, type: 'slider' as const, min: 0, max, step: max / 100, value: AIR[id], group,
  onInput: (v: number) => { AIR[id] = v; applyDay(); draw(); wake(); },
});
const lampRow = (id: keyof typeof LAMPLIGHT, label: string, max: number, group?: string) => ({
  id: `hub-lamp-${id}`, label, type: 'slider' as const, min: 0, max, step: max / 100, value: LAMPLIGHT[id], group,
  onInput: (v: number) => { LAMPLIGHT[id] = v; applyDay(); draw(); wake(); },
});
const dustRow = (id: keyof typeof DUST, label: string, max: number, group?: string) => ({
  id: `hub-dust-${id}`, label, type: 'slider' as const, min: 0, max, step: max / 100, value: DUST[id], group,
  onInput: (v: number) => { DUST[id] = v; draw(); wake(); },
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
  }, lookRow(() => { if (loopState.ready) draw(); wake(); })],
  actions: [
    { verb: 'ride', key: 'F', label: `Ride${RIDE_SVG}`, onPress: () => goRide() },
    { verb: 'view', key: 'V', label: `View${VIEW_SVG}`, onPress: () => { ui.setting?.('view')?.set(nextCut(), true); show(); } },
  ],
  help: [['tap a box', 'Ride it to its van'], ['F', 'Ride one picked for you'], ['Esc', 'Get off'], ['watch', 'Each box goes from a dock door to a van'], ['V', 'Hold the next view'], ['1 to 9', 'Hold one view'], ['0', 'Let the cuts run'], ['time', 'Pick the time of day'], ['pace', 'Set the belt speed, in Settings']],
  quality: true,
  reset,
  dev: [
    gain('sun', 'Sun', 10, 'Light'),
    gain('fill', 'Room fill', 4),
    gain('glass', 'Sky glass', 3),
    lampRow('gain', 'Strength', 4, 'Lamps'),
    lampRow('bounce', 'Bounce', 1),
    lampRow('shade', 'Shade', 1),
    skin('chips', 'Paint chips', 1, 'Surfaces'),
    skin('wear', 'Concrete wear', 1),
    skin('stain', 'Stains', 1),
    skin('relief', 'Relief', 2),
    skin('card', 'Card detail', 1),
    skin('reach', 'Detail reach, m', 400),
    airRow('streaks', 'Beams in a shaft', 1, 'Air'),
    airRow('cones', 'Lamp cones', 3),
    airRow('reach', 'Shaft reach, m', 1000),
    camRow('x', 'Eye across', 'Camera'),
    camRow('y', 'Eye height'),
    camRow('z', 'Eye along'),
    camRow('lx', 'Look across'),
    camRow('ly', 'Look height'),
    camRow('lz', 'Look along'),
    camRow('lens', 'Lens'),
    rigRow('back', 'Behind the box, m', 1.8, 6, 'Ride'),
    rigRow('up', 'Over the loop, m', 1.7, 4),
    rigRow('lens', 'Ride lens', 35, 75),
    {
      id: 'hub-ride-at', label: 'Go to share of trip', type: 'slider' as const, min: 0, max: 1, step: 0.002, value: 0,
      // The belts go to that metre of the trip, so the events start again.
      onInput: (v: number) => { if (!ride.on) goRide(); clearAll(); belt = seekRide(v); setRun(belt); wake(); },
    },
    ...moduleRows('clouds', SHAFT, () => { applyDay(); draw(); wake(); }, { only: ['gain'] }) as SettingRow[],
    {
      id: 'hub-fall-at', label: 'Go to, s', type: 'slider' as const, min: 0, max: Math.floor(END), step: 0.25, value: 0, group: 'Falling box',
      onInput: (v: number) => { seek(v, belt, SPEEDS[pace]); show(); },
    },
    {
      id: 'hub-walk-at', label: 'Go to second', type: 'slider' as const, min: -WALK.stand, max: 35, step: 0.1, value: 0, group: 'Box with legs',
      onInput: (v: number) => { seekLegs(v, belt, SPEEDS[pace]); show(); },
    },
    {
      id: 'hub-cat-at', label: 'Go to metre', type: 'slider' as const, min: 0, max: Math.floor(LAP), step: 1, value: Math.round(catWay(START)), group: 'Cat on a carrier',
      // The whole belt moves on, so the events start again.
      onInput: (v: number) => { belt += (v - catWay(belt) + LAP) % LAP; clearSmall(); clearHouse(); setRun(belt); show(); },
    },
    { id: 'hub-cat-size', label: 'Size', type: 'slider' as const, min: 0.7, max: 1.5, step: 0.01, value: PET.size, onInput: (v: number) => { PET.size = v; show(); } },
    {
      id: 'hub-sneeze-at', label: 'Seconds from the sneeze', type: 'slider' as const, min: SNEEZE.own, max: 8, step: 0.02, value: 0, group: 'Sneezing box',
      onInput: (v: number) => { seekAchoo(v, belt, SPEEDS[pace]); show(); },
    },
    { id: 'hub-sneeze-hop', label: 'Hop height, m', type: 'slider' as const, min: 0.05, max: 0.8, step: 0.01, value: HOP.high, onInput: (v: number) => { HOP.high = v; show(); } },
    { id: 'hub-sneeze-wave', label: 'Wave speed, m/s', type: 'slider' as const, min: 4, max: 40, step: 0.5, value: HOP.wave, onInput: (v: number) => { HOP.wave = v; show(); } },
    {
      id: 'hub-house-at', label: 'Seconds from the stop', type: 'slider' as const, min: Math.ceil(-PRE), max: Math.floor(HOUSE_END), step: 0.1, value: 0, group: 'House-size box',
      // The belts go to the metres of that second, so the other events start again.
      onInput: (v: number) => { clearSmall(); belt = seekHome(v, belt, SPEEDS[pace]); setRun(belt); show(); },
    },
    dustRow('thick', 'Extinction, 1/m', 3, 'Landing dust'),
    dustRow('spread', 'Reach, m', 14),
    dustRow('high', 'Height, m', 9),
    dustRow('last', 'Lasts, s', 32),
    ...moduleRows('post3', GLOW, () => { draw(); wake(); }, { only: ['strength', 'radius', 'threshold', 'dirt'] }) as SettingRow[],
    ...filmRows(filmNow, TOY, () => { if (loopState.ready) draw(); wake(); }) as SettingRow[],
    ...moduleRows('smoke', DUSTLIGHT, () => { setDustLook(); draw(); wake(); }) as SettingRow[],
    ...moduleRows('volnoise', BILLOW, () => { setDustLook(); draw(); wake(); }) as SettingRow[],
  ],
} });
readRows(ui, 'clouds', SHAFT);
readRows(ui, 'post3', GLOW);
readRows(ui, 'smoke', DUSTLIGHT);
readRows(ui, 'volnoise', BILLOW);
setDustLook();

onQuality(() => { resize(); wake(); });
onReducedChange(() => wake());
whenVisible(stage, (v: boolean) => {
  loopState.visible = v;
  if (v) { if (loopState.ready) draw(); wake(); } else { stop(); loopState.last = 0; }
});
new ResizeObserver(() => { resize(); if (loopState.ready) draw(); }).observe(stage);
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); dropLook(); });
canvas.addEventListener('webglcontextrestored', () => { makeLook(); lightHall(scene); bakeSkins(); bakeShade(renderer, scene); applyDay(); draw(); wake(); });
for (const type of ['pointerdown', 'pointermove', 'keydown'] as const) window.addEventListener(type, wake);

(async () => {
  setRide(belt, nap);
  resize();
  bakeShade(renderer, scene);
  applyDay();
  setRun(belt);
  runCat(belt, nap, reduced(), camera);
  warmGlow();
  // A hidden tab never polls the compile, so a timeout caps the wait.
  await Promise.race([renderer.compileAsync(scene, camera), wait(4000)]);
  draw();
  loopState.ready = true;
  markReady();
  requestAnimationFrame(() => canvas.classList.add('on'));
  wake();
})().catch(err => { console.error(err); fail(); markReady(); });
