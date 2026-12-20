// Jet hover: a jet holds in the hover at blue hour; the hand works the throttle.
// three.js 0.186 WebGPU: Fire's gas for steam and exhaust, a long lens, heat bend, bloom, grade.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { snoise, snoiseVec3 } from 'three/addons/tsl/math/curlNoise.js';
import { initPage, whenVisible, pageReady, stage as mark, reduced, onReducedChange, audioKit, sound } from '../shared/stim.js';
import { intro as playIntro } from '../shared/intro.js';
import { detail } from '../shared/detail.js';
import { HOURS, dayClock } from '../shared/daytime.js';
import { buildScene, VEHICLES, EYE, TIMES, plateReady } from './scene.js';
import { loadModels } from './models.js';
import { makePlumes, makePost } from './fx.js';
import { createJet } from '../shared/jet.js';
import { makeToyFilm } from '../shared/film-tsl.js';
import { filmClock } from '../shared/film.js';
import { filmRows } from '../shared/film-dev.js';
import { createHeat2D } from './heat2d.js';
import { jetSound } from './sound.js';
mark('libs');

const ID = 'jethover';
const stage = document.getElementById('stage');
const fail = stage.querySelector('.fail');
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const saved = k => { try { return localStorage.getItem(`stimming.${ID}.${k}`); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem(`stimming.${ID}.${k}`, String(v)); } catch { /* storage is optional */ } };
const BASE0 = 0.45;
// Lowest wheel on the level Harrier, measured from the model origin.
const HARRIER_GEAR = 2.822;
// The vehicle: the jet, or the carryall with its four thrusters.
// Flight is the jet in level flight: a scene of its own.
// ?scene=flight picks a scene for one load and stores nothing.
const vehSaved = new URLSearchParams(location.search).get('scene') || saved('vehicle');
// A switch swaps these in place: the page does not reload.
let veh = VEHICLES[vehSaved] ? vehSaved : 'jet';
let V = VEHICLES[veh];
let FLY = !!V.flight;
// The Craft tray picks the scene; V steps the craft, F hover or flight.
// The bomber has no hover: both its scenes are flight.
const SCENE = { jet: ['jet', 'flight'], carry: ['carry', 'carryfly'], bomber: ['bomber', 'bomber'], tu160: ['tu160', 'tu160'], tu95: ['tu95', 'tu95'] };
const CRAFTS = Object.keys(SCENE);
const craftOf = v => CRAFTS.find(c => SCENE[c].includes(v)) ?? 'jet';
const otherCraft = () => CRAFTS[(CRAFTS.indexOf(craftOf(veh)) + 1) % CRAFTS.length];
// Move: a drag steers the craft. Off, the stage takes no drag.
// In flight the drag range grows with the craft's distance from the eye.
const moveK = () => (FLY ? Math.max(1.6, V.distK) : 1);
// The drag reaches further than the exhaust box is tall.
const reachK = () => (FLY ? Math.max(2.5, V.distK * 1.5) : 1);
// Fore and aft: 6 m in the hover, eight reach steps in flight.
const reachX = () => (FLY ? 8 : 6) * reachK();
let moveOn = saved('move') !== 'off';
const baseSaved = Number(saved('throttle'));
let frozen = reduced();

/* ---------- the engine and the craft ---------- */
// rpm lags the throttle: it spools up fast and runs down slow.
const eng = { base: saved('throttle') != null && baseSaved >= 0 && baseSaved <= 1 ? baseSaved : BASE0, rpm: 0, hand: false, key: false, blip: 0, climb: 0 };
eng.rpm = eng.base;
let HOVER_Y = V.hoverY;
// The nose points at the camera, turned a little off the axis.
// In flight the craft is side-on: the nose points right.
let YAW0 = FLY ? 0 : -Math.PI / 2 + 0.32;
// Flight adds pit (path pitch), aoa, ax (fore-aft push) and dem (power asked).
const craft = { y: HOVER_Y, vy: 0, x: 0, vx: 0, tx: 0, ty: HOVER_Y, yaw: 0, vec: 0, pit: 0, aoa: 0, ax: 0, dem: 0, hv: 0, tz: 0, sw: 0 };
// The nozzles stand under the craft's centre, near world z -3.1.
let NOZ_DY = V.nozDY;
const NOZ_Z = -3.1;

/* ---------- time of day ---------- */
const timeSaved = saved('time');
const time0 = TIMES.includes(timeSaved) ? timeSaved : 'dusk';
// The clock eases the hour over about two seconds.
const clockT = dayClock({ hour: HOURS[time0], tau: 0.6 });
let timeNow = time0;
function pickTime(v) {
  timeNow = v;
  clockT.to(v);
  save('time', v);
  ui.action('time')?.tray?.sync();
  if (frozen) clockT.snap();
  if (ready) applyTime();
  touch();
}

/* ---------- the lens ---------- */
// Wide: the long shot of the craft. Tight: the plumes against the far country.
const lens = { tight: saved('lens') === 'tight', k: 0 };
lens.k = lens.tight ? 1 : 0;
// Top: the eye stands over the craft and looks straight down.
// Bottom: the eye stands under the craft and looks straight up.
// Chase: the eye rides behind the tail and looks along the flight.
// Orbit: a drag turns the eye round the craft; Ctrl and a drag sway it.
// side 1 is the top view, -1 the bottom view, 2 chase, 3 orbit, 0 the side view.
const topView = { side: ({ on: 1, bottom: -1, chase: 2, orbit: 3 })[saved('top')] ?? 0, k: 0, ck: 0, get on() { return this.side === 1 || this.side === -1; } };
const freeEye = v => v === 2 || v === 3;
topView.k = freeEye(topView.side) ? 0 : topView.side;
topView.ck = freeEye(topView.side) ? 1 : 0;
const orbit = { az: 0.7, el: 0.25 }, eyeAt = new THREE.Vector3(), eyeLook = new THREE.Vector3();
// T steps side, top, bottom, chase, orbit.
function toggleTop(to = ({ 0: 1, 1: -1, '-1': 2, 2: 3, 3: 0 })[topView.side]) {
  topView.side = to;
  save('top', ({ 1: 'on', '-1': 'bottom', 2: 'chase', 3: 'orbit', 0: 'off' })[to]);
  if (frozen) { topView.k = freeEye(to) ? 0 : to; topView.ck = freeEye(to) ? 1 : 0; }
  craft.tz = 0;
  ui.action('view').tray?.sync();
  touch();
}
function toggleLens() {
  lens.tight = !lens.tight;
  save('lens', lens.tight ? 'tight' : 'wide');
  if (frozen) { lens.k = lens.tight ? 1 : 0; if (ready) frame3(); }
  ui.action('view').tray?.sync();
  touch();
}

/* ---------- dev tuning (?dev) ---------- */
// Each row scales one value; 1 keeps today's look. The values persist.
const TUNE0 = {
  bendK: 2, capK: 1.5, heatBlur: 0.5, heatK: 1, hSpeed: 1, hFlow: 1, shim: 1, shimSize: 1, flute: 1, fluteW: 1, fluteLen: 0.4,
  gasBlur: 1, gasK: 1, occK: 1, exSmoke: 1, exHeat: 1, speedK: 1, sunK: 2,
  expo: 1, bloom: 1, grain: 1,
  reach: 3, feather: 0.5, fSwirl: 1, fLift: 1, fCool: 1, fDrag: 1, fJet: 1, fHeat: 1,
  sLife: 1.5, sDark: 1, sGlow: 1, viewHeat: false,
  xBright: 1, xDia: 5, xTurb: 0.5, xLit: 1,
  // The first exhaust, the drawn plume, blended over the fluid flame.
  xRibbon: 0.5,
  // Tom's Dev values for the jet (2026-12-06: "new defaults for jet").
  xLen: 3, xR: 0.53, xSpread: 0, xFeather: 1, xSpeed: 6, xRibW: 0.16,
  xSoot: 1.4, sDark: 0.4, sLife: 4.2, xSSpeed: 1.45, sGlow: 4.3,
  heatK: 5.65, bendK: 2.75, capK: 20, heatBlur: 0.9, shimSize: 0.1, flute: 3.2, fluteLen: 0.65,
};
// Every vehicle starts from the jet's values (Tom, 2026-12-06).
function defaultsFor(v) {
  const d = { ...TUNE0 };
  const W = VEHICLES[v];
  // Flight: Tom's Dev values for the jet, for every craft (2026-12-06).
  if (W.flight) Object.assign(d, { xLen: 20, xSoot: 3.65, sDark: 0.54, sLife: 10, xSSpeed: 1.75, sGlow: 2.05, xLit: 10 });
  // The carryall burns the jet's exhaust; only the flame is wider (Tom, 2026-12-06).
  if (W.dirty) d.xR = W.r;
  if (W.tune) Object.assign(d, W.tune);
  return d;
}
const tune = defaultsFor(veh);
// Each vehicle keeps its own stored values, under its own key.
const devKey = v => ({ jet: 'dev3', flight: 'dev3f', carry: 'dev5c', carryfly: 'dev5cf', bomber: 'dev5b', tu160: 'dev6t', tu95: 'dev6p' })[v];
const slider = (id, group, label, min, max, step) => ({
  type: 'slider', id, group, label, min, max, step, value: tune[id],
  onInput: v => { tune[id] = v; save(`${devKey(veh)}.${id}`, v); applyTune(); touch(); },
});
// Each group holds what one part of the shot answers to.
// The ids are the stored keys, so a regroup keeps Tom's values.
// The row names match the bench's.
const DEV_ROWS = [
  // The shape rows act on the fluid flame and the first plume alike.
  slider('xLen', 'Flame and plume shape', 'Length (m)', 0.5, 20, 0.1),
  slider('xR', 'Flame and plume shape', 'Nozzle radius', 0.1, 2, 0.01),
  slider('xSpread', 'Flame and plume shape', 'Spread', 0, 1, 0.005),
  slider('xFeather', 'Flame and plume shape', 'Tail feather', 0, 1, 0.01),
  // The fluid flame alone.
  slider('xBright', 'Flame', 'Brightness', 0, 10, 0.05),
  slider('exHeat', 'Flame', 'Heat', 0, 10, 0.05),
  slider('xSpeed', 'Flame', 'Flow speed', 0, 6, 0.05),
  slider('xTurb', 'Flame', 'Turbulence', 0, 6, 0.05),
  slider('xDia', 'Flame', 'Diamonds', 0, 20, 0.05),
  // The drawn plume from the first build; its height follows the throttle.
  slider('xRibbon', 'First plume', 'Brightness', 0, 3, 0.05),
  slider('xRibW', 'First plume', 'Width', 0.1, 2, 0.01),
  slider('xSoot', 'Soot', 'Amount', 0, 10, 0.05),
  slider('sDark', 'Soot', 'Darkness', 0, 4, 0.01),
  slider('sLife', 'Soot', 'Lifetime', 0.1, 10, 0.05),
  slider('xSSpeed', 'Soot', 'Speed', 0.1, 4, 0.05),
  slider('xLit', 'Soot', 'Lamp light', 0, 10, 0.05),
  slider('sGlow', 'Soot', 'Hot glow', 0, 10, 0.05),
  // Both gases: how they draw, take light and run.
  slider('gasK', 'Gas', 'Brightness', 0, 6, 0.05),
  slider('gasBlur', 'Gas', 'Smoothing', 0, 8, 0.05),
  slider('occK', 'Gas', 'Smoke dimming', 0, 10, 0.05),
  slider('sunK', 'Gas', 'Sunlight', 0, 6, 0.05),
  slider('speedK', 'Gas', 'Gas speed', 0.1, 4, 0.05),
  slider('reach', 'Gas', 'Pad gas reach (m)', 0.5, 20, 0.1),
  slider('heatK', 'Heat haze', 'Heat to shimmer', 0, 10, 0.05),
  slider('bendK', 'Heat haze', 'Bend strength', 0, 12, 0.05),
  slider('capK', 'Heat haze', 'Bend limit', 0.1, 20, 0.05),
  slider('heatBlur', 'Heat haze', 'Smoothing', 0.5, 8, 0.05),
  slider('hFlow', 'Heat haze', 'Speed', 0, 3, 0.05),
  slider('shimSize', 'Heat haze', 'Flicker size', 0.1, 10, 0.05),
  slider('flute', 'Heat haze', 'Ribs', 0, 5, 0.05),
  slider('fluteW', 'Heat haze', 'Rib width', 0.3, 4, 0.05),
  slider('fluteLen', 'Heat haze', 'Rib length', 0.1, 1, 0.05),
  { type: 'toggle', id: 'viewHeat', group: 'Heat haze', label: 'Show heat', value: false, onToggle: v => { tune.viewHeat = v; applyTune(); touch(); } },
  slider('expo', 'Look', 'Exposure', 0.2, 4, 0.01),
  slider('bloom', 'Look', 'Bloom', 0, 6, 0.05),
  slider('grain', 'Look', 'Grain', 0, 6, 0.05),
];
// The frame readout: smoothed frame time and the quality rung.
// The shell gives a button row no text handle, so the toy finds its button.
const FRAME_TEXT = /^[\d.]+ ms, rung \d$/;
let frameBtn = null;
const DEV = new URLSearchParams(location.search).has('dev');
function showFrame() {
  if (!frameBtn?.isConnected) frameBtn = [...document.querySelectorAll('button.sg-word')].find(b => FRAME_TEXT.test(b.textContent)) ?? null;
  if (frameBtn) frameBtn.textContent = `${(D.frameTime * 1000).toFixed(1)} ms, rung ${D.rung}`;
}
DEV_ROWS.unshift({ type: 'button', id: 'devFrame', group: 'Frame', label: 'Frame time', text: '0.0 ms, rung 0', onClick: () => D.reset() });
// Reset puts every slider back to its default.
const DEV_SLIDERS = DEV_ROWS.filter(r => r.type === 'slider');
// Copy puts every row's value on the clipboard and in the console, as JSON.
DEV_ROWS.push({ type: 'button', id: 'devCopy', group: 'Look', label: 'All rows', text: 'Copy JSON',
  onClick: () => {
    const t = JSON.stringify({ scene: veh, ...Object.fromEntries(DEV_SLIDERS.map(r => [r.id, tune[r.id]])) }, null, 2);
    console.info(t);
    navigator.clipboard?.writeText(t).catch(() => { /* the console copy stands */ });
  } });
DEV_ROWS.push({ type: 'button', id: 'devReset', group: 'Look', label: 'All rows', text: 'Reset',
  onClick: () => { const d = defaultsFor(veh); for (const r of DEV_SLIDERS) ui.setting(r.id)?.set(d[r.id], true); } });

/* ---------- bar ---------- */
// Tray glyphs: line drawings on a 32-unit square.
const ico = d => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICO = {
  dawn: ico('<path d="M4 25 H28"/><path d="M9 25 A7 7 0 0 1 23 25"/><path d="M16 6 V13 M12.5 9.5 L16 6 L19.5 9.5"/>'),
  day: ico('<circle cx="16" cy="16" r="5"/><path d="M16 4 V7 M16 25 V28 M4 16 H7 M25 16 H28 M7.5 7.5 L9.6 9.6 M22.4 22.4 L24.5 24.5 M7.5 24.5 L9.6 22.4 M22.4 9.6 L24.5 7.5"/>'),
  dusk: ico('<path d="M4 25 H28"/><path d="M9 25 A7 7 0 0 1 23 25"/><path d="M16 6 V13 M12.5 9.5 L16 13 L19.5 9.5"/>'),
  night: ico('<path d="M21 6 A10 10 0 1 0 26 21 A8 8 0 0 1 21 6 Z"/>'),
  hover: ico('<path d="M5 12 H27 M11 12 L8 8 M21 12 L24 8"/><path d="M11 16 V19 M11 23 V27 M21 16 V19 M21 23 V27"/>'),
  flight: ico('<path d="M10 16 H27 L23 12"/><path d="M15 16 L11 9 M15 16 L11 23"/><path d="M3 16 H7"/>'),
  prop: ico('<path d="M6 16 H25"/><path d="M14 16 L10 8 M14 16 L10 24"/><path d="M28 10 V22"/>'),
  tight: ico('<rect x="9" y="9" width="14" height="14"/><path d="M4 9 V4 H9 M23 4 H28 V9 M28 23 V28 H23 M9 28 H4 V23"/>'),
  wide: ico('<rect x="4" y="8" width="24" height="16"/><path d="M12 16 H20"/>'),
  top: ico('<circle cx="16" cy="16" r="11"/><path d="M16 9 V23 M10 16 H22"/>'),
  bottom: ico('<circle cx="16" cy="16" r="11"/><path d="M10 16 H22"/><circle cx="16" cy="16" r="3"/>'),
  chase: ico('<path d="M4 18 H28"/><path d="M16 18 V10"/><path d="M12 22 H20"/>'),
  orbit: ico('<ellipse cx="16" cy="16" rx="12" ry="5"/><circle cx="16" cy="16" r="3"/>'),
};
// The craft tray: one tile per scene, grouped by craft.
const SCENE_TILES = [
  { value: 'jet', label: 'Hover', group: 'Jet', preview: ICO.hover },
  { value: 'flight', label: 'Flight', group: 'Jet', preview: ICO.flight },
  { value: 'carry', label: 'Hover', group: 'Carryall', preview: ICO.hover },
  { value: 'carryfly', label: 'Flight', group: 'Carryall', preview: ICO.flight },
  { value: 'bomber', label: 'Flight', group: 'Bomber', preview: ICO.flight },
  { value: 'tu160', label: 'Flight', group: 'Swing-wing', preview: ICO.flight },
  { value: 'tu95', label: 'Flight', group: 'Turboprop', preview: ICO.prop },
];
const viewNow = () => ({ 1: 'top', '-1': 'bottom', 2: 'chase', 3: 'orbit' })[topView.side] ?? (lens.tight ? 'tight' : 'wide');
// A tile in the View tray sets the lens, the eye, or both.
function pickView(v) {
  toggleTop(({ top: 1, bottom: -1, chase: 2, orbit: 3 })[v] ?? 0);
  if ((v === 'tight' || v === 'wide') && (v === 'tight') !== lens.tight) toggleLens();
}
// Film, the shared look: Settings > Look turns it on.
let film = null, filmOn = saved('look') === 'film';
const beat = filmClock(30);
// Reduced motion draws no Film.
const filmHeld = () => !!film?.on && !frozen;
function setLook(v) {
  filmOn = v === 'film';
  save('look', v);
  film?.set(filmOn ? film.look : null);
  beat.reset();
  touch();
}
function setMove(on) {
  moveOn = on;
  save('move', on ? 'on' : 'off');
  ui.setting('move')?.set(on, false);
  touch();
}
const TIME_TILES = [
  { value: 'dawn', label: 'Dawn', preview: ICO.dawn },
  { value: 'day', label: 'Day', preview: ICO.day },
  { value: 'dusk', label: 'Dusk', preview: ICO.dusk },
  { value: 'night', label: 'Night', preview: ICO.night },
];
// Keys with no button on the bar: they stay hidden actions.
const KEYS_ONLY = ['flight', 'lens', 'top', 'move', ...TIME_TILES.map(t => t.value)];
const ui = initPage({ id: ID, bar: {
  actions: [
    { verb: 'time', label: 'Time',
      tray: { title: 'Time', hint: 'Pick a time of day; 1 to 4 pick one too', ribbon: true,
        get: () => timeNow, options: TIME_TILES, onPick: v => pickTime(v) } },
    // V steps to the next craft; a click on the button opens the tray.
    { verb: 'vehicle', label: 'Craft', key: 'V', onPress: () => switchVeh(SCENE[otherCraft()][FLY ? 1 : 0]),
      tray: { title: 'Craft', hint: 'Pick a craft and a scene; V steps to the next craft', ribbon: true,
        get: () => veh, options: SCENE_TILES, onPick: v => switchVeh(v) } },
    { verb: 'view', label: 'View', onPress: () => toggleLens(),
      tray: { title: 'View', hint: 'Pick a lens, or the top, bottom, chase or orbit view', ribbon: true, get: viewNow,
        options: [
          { value: 'tight', label: 'Tight', preview: ICO.tight },
          { value: 'wide', label: 'Wide', preview: ICO.wide },
          { value: 'top', label: 'Top', preview: ICO.top },
          { value: 'bottom', label: 'Bottom', preview: ICO.bottom },
          { value: 'chase', label: 'Chase', preview: ICO.chase },
          { value: 'orbit', label: 'Orbit', preview: ICO.orbit },
        ], onPick: v => pickView(v) } },
    { verb: 'flight', label: 'Flight', key: 'F', onPress: () => switchVeh(SCENE[craftOf(veh)][FLY ? 0 : 1]) },
    { verb: 'lens', label: 'Lens', key: 'L', onPress: () => toggleLens() },
    { verb: 'top', label: 'Top', key: 'T', onPress: () => toggleTop() },
    { verb: 'move', label: 'Move', key: 'M', onPress: () => setMove(!moveOn) },
    ...TIME_TILES.map((t, i) => ({ verb: t.value, label: t.label, key: String(i + 1), onPress: () => pickTime(t.value) })),
  ],
  slider: { label: 'Throttle', min: 0, max: 1, step: 0.01, value: eng.base, onInput: v => { eng.base = v; save('throttle', v); touch(); } },
  settings: [
    { type: 'choice', id: 'look', label: 'Look', hint: 'Film: 30 frames a second, a light blur and a film finish.', value: filmOn ? 'film' : 'lively',
      options: [{ value: 'lively', label: 'Lively' }, { value: 'film', label: 'Film' }], onPick: v => setLook(v) },
    { type: 'toggle', id: 'move', label: 'Move', hint: 'A drag moves the craft.', value: moveOn, onToggle: on => setMove(on) },
  ],
  quality: true,
  dev: [...DEV_ROWS, ...filmRows(() => film, ID, () => touch())],
  reset: () => { eng.base = BASE0; save('throttle', BASE0); ui.slider?.set?.(BASE0); craft.tx = 0; craft.ty = HOVER_Y; touch(); },
  keys: [['drag', 'move the craft'], ['1 2 3 4', 'change the time of day'], ['L', 'change the lens'], ['T', 'side, top, bottom, chase or orbit view'], ['V', 'change the craft'], ['F', 'hover or flight'], ['M', 'move on or off']],
  help: [
    ['drag', 'Drag to move the craft, while Move is on'],
    ['1 2 3 4', 'Change the time of day'],
    ['L', 'Change the lens: tight in the hover, far in flight'],
    ['V', 'Change the craft: jet, carryall, bomber, swing-wing, turboprop'],
    ['F', 'Switch between the hover and level flight'],
    ['T', 'Step through the side, top, bottom, chase and orbit views'],
    ['Ctrl drag', 'In the orbit view, sway the craft'],
    ['M', 'Turn Move on or off'],
  ],
} });
// The vehicle's stored Dev values replace its defaults.
function loadDev() {
  const d = defaultsFor(veh);
  for (const r of DEV_SLIDERS) {
    const raw = saved(`${devKey(veh)}.${r.id}`), n = Number(raw);
    tune[r.id] = raw != null && raw !== '' && Number.isFinite(n) && n >= r.min && n <= r.max ? n : d[r.id];
    ui.setting(r.id)?.set(tune[r.id], false);
  }
}
loadDev();
for (const v of KEYS_ONLY) ui.action(v).hidden = true;
const introDone = playIntro({ ready: pageReady() });
const kit = audioKit({ keys: new Set([' ']), sleepMs: 1500 });
const snd = jetSound(kit);

/* ---------- three ---------- */
let renderer = null, post = null, S = null, camera = null, P = null, gas = null, vol = null, gasF = null, volF = null, heat2 = null;
// The swivel pivot for each slot; the carryall has none.
let PIV = [];
let volScene = null, heatScene = null, planeScene = null, volLamps = null;
// Ready once setup has finished; until then nothing draws.
let ready = false;
let cssW = 1, cssH = 1;
const AIM = new THREE.Vector3(0, V.aimY, -1.5);
const D = detail({ maxDpr: 1.5, budget: 2.2e6, steps: 3, settle: 2, onChange: () => resize(true) });

// The gas box: 28 m square and 14 m tall, its floor on the apron.
const BOX = [28, 14, 28], CENTER = [0, 7, -2.5];
// The exhaust box: tight round the hot nozzles, from the pad up; setup sizes it.
// It follows the nozzles sideways, so its cells stay small.
let FBOX = [7, 12, 5], FCENTER = [0, 6, 0];
// The hot jet slots, and all four slots: [place, kind].
let SLOTS = V.slots, HOT = SLOTS.map((sl, i) => (sl[1] === 'hot' ? i : -1)).filter(i => i >= 0);
// Each built craft, by its build function; a switch reuses it.
const crafts = new Map();

async function setup() {
  if (!navigator.gpu) throw new Error('no WebGPU');
  renderer = new THREE.WebGPURenderer({ antialias: false });
  await renderer.init();
  // WebGPURenderer can fall back to WebGL 2; this toy does not.
  if (!renderer.backend.isWebGPUBackend) throw new Error('no WebGPU backend');
  // The renderer's own frame loop never runs: this page owns every frame.
  renderer._animation.stop();
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas);
  camera = new THREE.PerspectiveCamera(9, 1.6, 2, 40000);
  // The craft models load before the scene builds.
  await loadModels(['harrier', 'su57', ...(V.models ?? [])]);
  S = buildScene(veh);
  crafts.set(V.build, S.craft);
  // Up to four jets: hot nozzles, and cold fan nozzles on the Harrier.
  // One drawn plume per slot: the first exhaust, from the Lab build.
  P = makePlumes(4);
  P.forEach(p => S.scene.add(p.mesh));
  // The gas and its heat each draw in a scene of their own, at half size.
  volScene = new THREE.Scene();
  heatScene = new THREE.Scene();
  planeScene = new THREE.Scene();
  volLamps = [0, 1, 2, 3, 4].map(() => { const l = new THREE.PointLight(0xff7a30, 0, 40, 2); volScene.add(l); return l; });
  post = makePost({ renderer, scene: S.scene, camera, volScene, heatScene, planeScene });
  // Film: the shared look, from the central presets table.
  film = makeToyFilm(TSL, THREE, renderer, { toy: ID, camera, depth: post.depth, reduced: () => frozen, look: filmOn ? {} : null });
  gas = createJet({ THREE, TSL, curl: { snoise, snoiseVec3 }, renderer, grid: [96, 48, 96], size: BOX, center: CENTER, pressure: 12, emitMax: 1 });
  const u = gas.u;
  // No point emitters: the jets and the damp floor feed the gas.
  u.emitTemperature.value = 0;
  u.buoyancy.value = 0.35; u.weight.value = -0.05;
  u.turbFrequency.value = 10.0;
  u.velDamping.value = 0.35;
  // The pad gas glows orange, never white: its heat caps low.
  u.tMax.value = 2.5;
  u.intensity.value = 1.2; u.glowSpread.value = 2.8; u.glowGain.value = 1.0; u.glowAge.value = 2.0;
  u.startColor.value.setRGB(1.0, 0.86, 0.62); u.midColor.value.setRGB(1.0, 0.42, 0.1); u.endColor.value.setRGB(0.22, 0.05, 0.05);
  u.smokeTint.value.setRGB(0.9, 0.86, 0.8);
  u.ambient.value.setRGB(0.035, 0.05, 0.09);
  u.shadowAbsorption.value = 2.2; u.shadowAmbient.value = 0.15; u.asymmetry.value = 0.35;
  u.heatGain.value = 5;
  u.skyShadow.value = 1.2;
  // Pale steam sends most sunlight back; its billows are metres across.
  u.sunAlbedo.value.setRGB(0.85, 0.82, 0.78); u.sunStep.value = 0.8;
  vol = gas.volume({ steps: 16, lift: 0, sceneZ: post.sceneZ });
  volScene.add(vol.mesh);
  heatScene.add(vol.heatMesh);
  useExhaust(await exhaustFor(veh));
  dress();
  // The hot air: a 2D sim in the nozzle plane, after Schlieren candle.
  // 18 x 15 m; 192 x 160 velocity cells, heat four times finer.
  heat2 = createHeat2D({ THREE, TSL, renderer, size: [18, 15], origin: [-10.2, 0], z: NOZ_Z, grid: [192, 160] });
  planeScene.add(heat2.mesh);
  // The volume model runs only with a light in the scene; this one gives none.
  heatScene.add(new THREE.PointLight(0x000000, 0, 1, 2));
  await gas.compile();
  await heat2.compile();
  await plateReady;
}

// Builds the exhaust gas for a vehicle; its box fits the hot nozzles.
// It touches no live state: useExhaust puts it in the scenes.
function makeExhaust(nv) {
  const fly = !!nv.flight, yaw0 = fly ? 0 : -Math.PI / 2 + 0.32, slots = nv.slots;
  const hot = slots.map((sl, i) => (sl[1] === 'hot' ? i : -1)).filter(i => i >= 0);
  const mk = fly ? Math.max(1.6, nv.distK) : 1;
  let box, center;
  // The exhaust: Fire's gas again, fine, fed at the nozzle exits.
  // The box spans the hot nozzles as the craft stands, plus three radii each side.
  const yawM = new THREE.Matrix4().makeRotationY(yaw0), q = new THREE.Vector3();
  let ex = 0, ez = 0;
  for (const i of hot) for (const k of hot) { q.copy(slots[i][0]).sub(slots[k][0]).applyMatrix4(yawM); ex = Math.max(ex, Math.abs(q.x)); ez = Math.max(ez, Math.abs(q.z)); }
  const fh = Math.ceil(nv.hoverY - nv.nozDY + 6);
  // The box runs wide across the view, so the soot spreads and no wall shows.
  box = [ex + 19 * nv.r + 2, fh, ez + 7 * nv.r + 2]; center = [0, fh / 2, 0];
  // Flight: a long box along the fuselage, centred on the jets.
  // It is tall, so the trail can lag above or below the craft.
  // A craft that stands further off gets a longer trail and more room to move.
  if (fly) { box = [ex + 56 * nv.distK, 5 + 4 * mk + 2 * nv.r, ez + 3 + 2 * nv.r]; center = [0, 0, 0]; }
  // About 420,000 cells, whatever the box: 0.12 m for the jet.
  // Flight steps no pad gas, so its exhaust takes 800,000 cells.
  // The long boxes of the big craft take 1,200,000.
  const cell = Math.max(0.08, Math.cbrt(box[0] * box[1] * box[2] / (fly ? (nv.distK > 1 ? 1200000 : 800000) : 420000)));
  const g = createJet({ THREE, TSL, curl: { snoise, snoiseVec3 }, renderer, grid: box.map(m => Math.round(m / cell)), size: box, center: center, pressure: 8, emitMax: 1, diaJets: hot.length });
  const f = g.u, u = gas.u;
  // The bench recipe (bench.js, stage 5): Fire's fluid makes the flame and the soot.
  // No point emitter: its gas piles up at the nozzle.
  f.emitTemperature.value = 0; f.emitDensity.value = 0; f.emitGain.value = 0;
  // Each hot jet feeds heat and smoke inside its driven core, just under the nozzle.
  f.feed.value.set(0, 0);
  f.sootWin.value.set(0.05, 0.9); f.sootR.value.set(0.3, 0.85);
  // The exhaust smoke fades in a round column, so no box wall shows.
  f.roundFade.value = fly ? 0 : 1;
  // Flight: the air streams aft through the box.
  if (fly) f.streamK.value = 2;
  f.jetSpread.value = 0;
  // Little lift: the soot rushes down with the jet.
  f.buoyancy.value = 0.15; f.weight.value = 0.05;
  // The jets run free past their drive and pull the still air in.
  f.freeJet.value = 1; f.entrain.value = 0.6;
  f.turbulence.value = 0.75; f.turbFrequency.value = 10.0; f.vorticity.value = 2.0;
  f.velDamping.value = 0.25;
  f.skyShadow.value = 1.2;
  // The soot column is about a metre across: short shadow steps.
  f.sunStep.value = 0.3;
  // A low heat cap: the flame runs from pale to orange to dark red.
  f.tMax.value = 1.2;
  // The post chain draws the gas at 0.32, so the glow runs 3.1 times the bench's.
  f.intensity.value = 31; f.glowSpread.value = 4.375; f.glowGain.value = 1.0; f.glowAge.value = 0.5;
  f.startColor.value.copy(u.startColor.value); f.midColor.value.copy(u.midColor.value); f.endColor.value.copy(u.endColor.value);
  f.smokeTint.value.copy(u.smokeTint.value);
  f.ambient.value.copy(u.ambient.value);
  f.shadowAbsorption.value = 2.2; f.shadowAmbient.value = 0.15; f.asymmetry.value = 0.35;
  f.heatGain.value = 5;
  const vf = g.volume({ steps: 14, lift: 0, sceneZ: post.sceneZ, flowHaze: true });
  return { gasF: g, volF: vf, box, center };
}

// Built exhausts by scene: the two newest stay, so a switch back is instant.
const exhausts = new Map();
async function exhaustFor(v) {
  let e = exhausts.get(v);
  if (!e) { e = makeExhaust(VEHICLES[v]); await e.gasF.compile(); }
  exhausts.delete(v); exhausts.set(v, e);
  // The live exhaust is always one of the two newest, so it stays.
  while (exhausts.size > 2) { const [k, old] = exhausts.entries().next().value; exhausts.delete(k); old.gasF.dispose(); }
  return e;
}

// Puts an exhaust in the scenes and makes it the live one.
function useExhaust(e) {
  if (volF) { volScene.remove(volF.mesh); heatScene.remove(volF.heatMesh); }
  gasF = e.gasF; volF = e.volF; FBOX = e.box; FCENTER = e.center;
  volScene.add(volF.mesh); heatScene.add(volF.heatMesh);
}

// Fits the craft, the plumes and the pad gas to the vehicle.
function dress() {
  PIV = SLOTS.map(([pt]) => S.craft.nozzles?.find(z => z.at === pt) || null);
  P.forEach((p, i) => {
    p.mesh.visible = !!SLOTS[i][1];
    const fan = SLOTS[i][1] === 'fan';
    p.U.cold.value = fan ? 1 : 0;
    if (fan) p.U.r.value = 0.6;
  });
  // Flight: no pad gas, and the gear is up.
  vol.mesh.visible = vol.heatMesh.visible = !FLY;
  // Clear the Harrier's wash before it blankets the landing gear.
  gas.u.cooling.value = veh === 'jet' ? 3.2 : 1.6;
  gas.u.dissipation.value = veh === 'jet' ? 0.85 : 0.32;
  gas.u.turbulence.value = veh === 'jet' ? 8 : 4;
  gas.u.vorticity.value = veh === 'jet' ? 12 : 7;
  if (S.craft.gear) S.craft.gear.visible = !FLY;
}

// Swaps the vehicle in place: the craft, the exhaust box, the camera, the Dev values.
let switching = false;
async function switchVeh(v) {
  if (!ready || switching || !VEHICLES[v] || v === veh) return;
  switching = true;
  try {
    // The old scene runs on while the new exhaust compiles.
    // A bomber's model loads the first time its scene is picked.
    const [ex] = await Promise.all([exhaustFor(v), loadModels(VEHICLES[v].models ?? [])]);
    ready = false;
    halt();
    save('vehicle', v);
    S.scene.remove(S.craft.grp);
    veh = v; V = VEHICLES[v]; FLY = !!V.flight;
    HOVER_Y = V.hoverY; NOZ_DY = V.nozDY; YAW0 = FLY ? 0 : -Math.PI / 2 + 0.32;
    SLOTS = V.slots; HOT = SLOTS.map((sl, i) => (sl[1] === 'hot' ? i : -1)).filter(i => i >= 0);
    AIM.y = V.aimY;
    if (!crafts.has(V.build)) crafts.set(V.build, V.build());
    S.craft = crafts.get(V.build);
    S.scene.add(S.craft.grp);
    Object.assign(craft, { y: HOVER_Y, vy: 0, x: 0, vx: 0, tx: 0, ty: HOVER_Y, yaw: 0, vec: 0, pit: 0, aoa: 0, ax: 0, dem: 0, hv: 0, tz: 0, sw: 0 });
    boxAt.y = -1e9; boxV.set(0, 0);
    useExhaust(ex);
    dress();
    gas.clear();
    loadDev();
    ui.action('vehicle').tray?.sync();
    gasScale = -1;
    ready = true;
    applyTune();
    resize(true);
    // Half a second of gas, so the first frame is not empty; the rest builds live.
    for (let i = 0; i < 30; i++) step(1 / 60);
    touch();
  } catch (err) {
    console.error(err);
    fail.removeAttribute('hidden');
    ui.hideControls?.();
  }
  switching = false;
}

// The lens: long, from a standing eye far out on the apron, as Villeneuve shoots scale.
// Wide: the craft sits small in the middle; the far ranges loom behind it in the haze.
// Tight: from the same place, the frame holds the plumes and the pad blast.
let gasScale = -1;
function frame3() {
  const asp = cssW / cssH;
  const wide = asp < 1 ? 17 : 9;
  const hHalf = Math.atan(Math.tan((wide * Math.PI) / 360) * asp);
  // Landscape stands 150 m off; a tall stage backs off until 30 m of width fits.
  const dist = (asp < 1 ? 15 / Math.tan(hHalf) : 150) * V.distK;
  // The tight frame is TIGHT_W metres across at the plumes, 6 m on a tall stage.
  // Flight: the second lens is far, 38 m across, for the jet and its trail.
  const TIGHT_W = FLY ? V.farW ?? 38 : V.tightW;
  const tw = asp < 1 ? TIGHT_W * 0.6 : TIGHT_W;
  // Flight's far lens moves the eye back and keeps the lens.
  // A wider lens shows the side edges of the photo plate.
  const tight = FLY ? wide : (2 * Math.atan(tw / 2 / dist / asp) * 180) / Math.PI;
  const distL = FLY ? dist + (Math.max(dist, tw / 2 / Math.tan(hHalf)) - dist) * lens.k : dist;
  const vfov = wide + (tight - wide) * lens.k;
  camera.fov = vfov;
  // The heat bend grows with the zoom; so does its cap.
  const zoom = wide / vfov;
  post.U.bend.value = 45 * Math.sqrt(zoom) * tune.bendK;
  // The exhaust gas's own heat makes the bend now; the 2D heat plane is off.
  post.U.bendT.value = 0;
  post.U.cap.value = 3 * zoom ** 0.75 * tune.capK;
  post.U.tap.value = 3 * zoom;
  // The gas fills the tight frame, so it marches fewer steps there.
  // A change of pass size rebuilds the post chain; the size stays fixed.
  const rs = lens.k > 0.5 ? 1 : 0;
  if (gasScale !== rs) {
    gasScale = rs;
    // The marches step only inside their boxes, so few steps do.
    gas.setSteps(D.rung >= 3 ? 12 : 16);
    gasF.setSteps(D.rung >= 3 ? 10 : 14);
  }
  camera.aspect = asp;
  camera.updateProjectionMatrix();
  base.set(AIM.x + distL * 0.05, EYE, AIM.z + distL);
}
const base = new THREE.Vector3(0, EYE, 150);
const look = new THREE.Vector3(), topEye = new THREE.Vector3(), chaseEye = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

let W = 0, H = 0;
function resize(force = false) {
  if (!ready) return;
  const r = stage.getBoundingClientRect();
  cssW = Math.max(1, r.width); cssH = Math.max(1, r.height);
  const dpr = D.dpr(cssW, cssH);
  const w = Math.round(cssW * dpr), h = Math.round(cssH * dpr);
  if (!force && w === W && h === H) return;
  W = w; H = h;
  renderer.setPixelRatio(dpr);
  renderer.setSize(cssW, cssH, false);
  gasScale = -1;
  post.U.res.value.set(w, h);
  post.U.amp.value = dpr * Math.max(0.6, Math.min(1.4, cssW / 1280));
  post.U.asp.value = cssW / cssH;
  frame3();
  wake();
}

/* ---------- state ---------- */
// The drawn plumes' gain for the hour.
let plumeK = 1;
let clock = 0, lastInput = performance.now(), timeK = 1, shake = 0, flick = 1;
let visible = true, raf = 0, timer = 0, last = 0, frameNo = 0;
let simAcc = 0;
const SIM_DT = 1 / 60;
// The gas runs slow, as Fire's smoke does: heavy rolls, a long-lens feel.
const GAS_K = 0.55;
let gasClock = 0;
const tmp = new THREE.Vector3(), axis = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0), lean = new THREE.Vector3(), invQ = new THREE.Quaternion();
const jets = [0, 1, 2, 3].map(() => ({ n: new THREE.Vector3(), c: new THREE.Vector3(), a: new THREE.Vector3(0, -1, 0) }));
// The Throttle slider sets the power; its top is full reheat.
const throttle = () => eng.base;
// The flight airspeed in m/s, and the surge ahead of the eye.
const speed = { v: 60 * (0.45 + 0.85 * BASE0), surge: 0 };
// The drag asks the engine for power over or under the setting.
// The slider runs from cut to the craft's full power: reheat on a jet.
function demand() {
  if (veh === 'jet' && !eng.hand) return throttle();
  return clamp(throttle() + (FLY ? craft.dem : craft.hv), 0, 1);
}
// Where the flight exhaust box stood last frame, and its speed.
const boxAt = new THREE.Vector3(0, -1e9, 0), boxV = new THREE.Vector2();
let poseDt = 0;

// Flight follows the hand as an aircraft does.
// The nose turns first; the climb follows the nose.
// A move fore or aft asks the engine for power; thrust limits it.
// agile scales every rate: 1 for the fighter, less for heavy craft.
function fly(dt) {
  // Heavy craft stay slower, but not by as much as agile says.
  const ag = 0.35 + 0.65 * (V.agile ?? 1);
  // The airspeed matches the ground's slide.
  const air = speed.v;
  // The height error asks for a climb rate, 9 m/s at most.
  const want = clamp((craft.ty - craft.y) * 1.4 * ag, -9 * ag, 9 * ag);
  // The nose turns to that flight path, 0.6 rad/s at most.
  const gam = Math.atan2(want, air);
  craft.pit += clamp((gam - craft.pit) * 6 * ag, -0.6 * ag, 0.6 * ag) * dt;
  // The climb follows the nose, about 0.2 s behind.
  const vy0 = craft.vy;
  craft.vy += (air * Math.sin(craft.pit) - craft.vy) * (1 - Math.exp(-dt * 5 * ag));
  craft.y += craft.vy * dt;
  // A pull-up raises the angle of attack; a push-over lowers it.
  const acc = dt > 1e-4 ? (craft.vy - vy0) / dt : 0;
  craft.aoa += (clamp(acc * 0.006, -0.06, 0.06) - craft.aoa) * (1 - Math.exp(-dt * 8));
  // Fore and aft: the error asks for a speed, 12 m/s at most.
  // Thrust gives 5 m/s2 forward; drag gives 4 back.
  const wantX = clamp((craft.tx - craft.x) * 1.6 * ag, -12 * ag, 12 * ag);
  craft.ax = clamp((wantX - craft.vx) * 3, -4 * ag, 5 * ag);
  craft.vx += craft.ax * dt;
  craft.x += craft.vx * dt;
  // A full push asks 0.35 throttle over the setting.
  craft.dem = clamp(craft.ax / (5 * ag), -0.6, 1) * 0.35;
}

function step(dt) {
  const live = dt;
  const amb = frozen ? 0 : dt * timeK;
  // The engine: spool toward the throttle.
  // In flight a push forward asks for power; a pull back asks for less.
  const tgt = demand();
  // While the hand drags, the Throttle shows what the drag asks.
  const shown = eng.hand ? tgt : eng.base;
  if (ui.slider && Math.abs(ui.slider.value - shown) > 0.01) ui.slider.set(shown);
  const tau = tgt > eng.rpm ? 0.55 : 1.1;
  eng.rpm += (tgt - eng.rpm) * (1 - Math.exp(-live / tau));
  // The hover: extra thrust climbs, and the craft rides a soft spring.
  if (FLY) fly(live);
  else {
    // A climb asks for power; a sink asks for less.
    // A steady throttle offset is not a drag request.
    const trim = veh === 'jet' ? (eng.base - BASE0) * 5 : 0;
    craft.hv = clamp((craft.ty + trim - craft.y) * 0.15, -0.3, 0.35);
    // Under 0.2 power the craft settles toward the pad.
    const low = clamp(1 - eng.rpm / 0.2, 0, 1);
    const targetY = craft.ty + (eng.rpm - BASE0) * 5;
    const floor = veh === 'jet' ? HARRIER_GEAR : NOZ_DY + 1;
    const hy = veh === 'jet' ? Math.max(floor, targetY) : targetY;
    craft.vy += ((hy + (floor - hy) * low - craft.y) * 2.2 - craft.vy * 2.4) * live;
    craft.y += craft.vy * live;
    if (veh === 'jet' && craft.y < floor) {
      craft.y = floor;
      craft.vy = 0;
    }
  }
  // The climb asks for more power: 2 m/s up is full climb.
  const cl = clamp(craft.vy / 2, 0, 1);
  eng.climb += (cl - eng.climb) * (1 - Math.exp(-live / (cl > eng.climb ? 0.25 : 0.9)));
  const push = FLY ? craft.ax : (craft.tx - craft.x) * 0.9 - craft.vx * 1.6;
  if (!FLY) { craft.vx += push * live; craft.x += craft.vx * live; }
  // The nozzles lean against the push, 8 degrees at most.
  craft.vec += (clamp(-push * 0.05, -0.14, 0.14) - craft.vec) * (1 - Math.exp(-live / 0.25));
  craft.yaw += ((FLY ? 0 : clamp(craft.tx * 0.05, -0.22, 0.22)) - craft.yaw) * (1 - Math.exp(-live * 1.2));
  // Sway: from above or below, a drag across the craft banks and turns it.
  craft.sw += (clamp(-craft.tz / (4 * reachK()), -1, 1) - craft.sw) * (1 - Math.exp(-live * 2.5));
  // Flight: the ground slides aft, faster with the throttle.
  // The airspeed builds and bleeds slowly, so more power reads as a surge.
  // Cut power settles at half the cruise; full reheat runs half again.
  if (FLY) {
    const v0 = speed.v;
    speed.v += (60 * (0.45 + 0.85 * eng.rpm) - speed.v) * (1 - Math.exp(-live * 0.4 * (0.35 + 0.65 * (V.agile ?? 1))));
    const acc = live > 1e-4 ? (speed.v - v0) / live : 0;
    // The craft runs ahead of the eye while it gains speed.
    speed.surge += (clamp(acc * 0.35, -2.5, 4) - speed.surge) * (1 - Math.exp(-live * 1.5));
    S.U.scroll.value.x += live * speed.v;
  }
  // Time for the flame runs while the scene drifts or the hand acts.
  // The hour eases toward the picked time of day.
  const dawning = clockT.step(live);
  if (dawning) applyTime();
  // The lens zooms over about a second.
  const lt = lens.tight ? 1 : 0;
  const zooming = Math.abs(lt - lens.k) > 0.001;
  if (zooming) { lens.k += (lt - lens.k) * (1 - Math.exp(-live / 0.3)); if (Math.abs(lt - lens.k) <= 0.001) lens.k = lt; frame3(); }
  // The eye swings to the top view over about a second.
  const tt = freeEye(topView.side) ? 0 : topView.side, ct = freeEye(topView.side) ? 1 : 0;
  const swinging = Math.abs(tt - topView.k) > 0.001 || Math.abs(ct - topView.ck) > 0.001;
  if (swinging) {
    const e = 1 - Math.exp(-live / 0.35);
    topView.k += (tt - topView.k) * e; topView.ck += (ct - topView.ck) * e;
    if (Math.abs(tt - topView.k) <= 0.001) topView.k = tt;
    if (Math.abs(ct - topView.ck) <= 0.001) topView.ck = ct;
  }
  const busy = dawning || zooming || swinging || eng.hand || Math.abs(tgt - eng.rpm) > 0.015 || Math.abs(craft.vx) + Math.abs(craft.vy) > 0.006;
  const tdt = busy ? live : amb;
  clock += tdt;
  flick = frozen && !busy ? 1 : 0.92 + 0.08 * Math.sin(clock * 37.0) * Math.sin(clock * 23.0 + 1.3) + 0.04 * Math.sin(clock * 61.0);
  shake = Math.max(0, eng.rpm - 0.8) * (frozen ? 0 : 1);
  poseDt = live;
  // Power over the hover setting runs the exhaust faster and sootier.
  const over = Math.max(0, eng.rpm + 0.4 * eng.climb - BASE0);
  pose(over);
  if (veh === 'jet' && !frozen) post.nozzle.advance(gasF.u, tdt);
  const flowK = 1 + 0.7 * over;
  // The box rides with the craft, so the air also streams against the craft's own moves.
  // A climb leaves the trail below; a dive leaves it above.
  if (FLY) {
    const simK = Math.max(0.2, tune.speedK * tune.xSSpeed * flowK);
    gasF.u.stream.value.set(-14 * (speed.v / 60) * Math.sqrt(V.distK) - boxV.x / simK, -boxV.y / simK, 0);
  }
  // A fast exhaust takes two half steps, so its jets do not break into puffs.
  const subs = flowK > 1.15 ? 2 : 1;
  // The gas steps on a fixed clock, two steps a frame at most.
  simAcc = Math.min(simAcc + tdt, SIM_DT * 2);
  while (simAcc >= SIM_DT) {
    const gk = GAS_K * tune.speedK;
    gasClock = (gasClock + SIM_DT * gk) % 1000;
    gas.u.time.value = gasClock;
    // No pad gas in flight: nothing lands on the ground.
    if (!FLY) gas.step(SIM_DT * gk);
    gasF.u.time.value = gasClock;
    // The exhaust runs at real time, so the flame and soot rush with the jets.
    for (let k = 0; k < subs; k++) gasF.step(SIM_DT * tune.speedK * tune.xSSpeed * flowK / subs);
    simAcc -= SIM_DT;
  }
  snd.update(eng.rpm, clamp(craft.x / 8, -1, 1), dt, eng.hand);
  return busy;
}

// Hands the Dev values to the post chain and both gas sims.
function applyTune() {
  if (!ready) return;
  const U = post.U;
  // Under 0.5 the march's dither reaches the bend and the haze turns to grain.
  U.heatBlur.value = Math.max(0.5, tune.heatBlur); U.gasBlur.value = tune.gasBlur;
  U.vol.value = 0.32 * tune.gasK; U.occ.value = 0.6 * tune.occK;
  post.glow.strength.value = 0.55 * tune.bloom;
  // The low apron view magnifies broad ripples into floor warping.
  const harrier = veh === 'jet';
  gas.u.heatGain.value = 0;
  // Subpixel cells turn into grain on the wide lens.
  gasF.u.heatGain.value = 5 * tune.heatK;
  gasF.u.shimSize.value = (harrier ? 0.14 : 0) + 0.25 * tune.shimSize;
  gasF.u.shimSpeed.value = -6 * tune.hSpeed;
  // The shimmer cells ride the exhaust flow; Speed scales their drift.
  // At 0 the cells stand still and only flicker.
  gasF.u.shimFlow.value = tune.hFlow;
  // Fluted glass in the hot jet cores.
  gasF.u.flute.value = tune.flute; gasF.u.fluteW.value = 0.2 * tune.fluteW; gasF.u.fluteLen.value = tune.fluteLen;
  const h2 = heat2.u;
  h2.curlK.value = 6 * tune.fSwirl; h2.lift.value = 14 * tune.fLift; h2.cool.value = 0.5 * tune.fCool; h2.damp.value = 0.15 * tune.fDrag;
  h2.flute.value = 0.12 * tune.flute; h2.fluteW.value = 0.14 * tune.fluteW;
  h2.shim.value = 0.6 * tune.shim; h2.shimSize.value = 0.25 * tune.shimSize; h2.shimSpeed.value = 9 * tune.hSpeed;
  U.viewHeat.value = tune.viewHeat ? 1 : 0;
  // Soot: Fire's smoke in the exhaust gas, pale steam toward black.
  const sd = Math.min(1, 0.75 * tune.sDark);
  gasF.u.smokeTint.value.setRGB(0.9 + (0.05 - 0.9) * sd, 0.86 + (0.045 - 0.86) * sd, 0.8 + (0.04 - 0.8) * sd);
  // Black soot still sends a fifth of the sun back, so it reads grey in daylight.
  gasF.u.sunAlbedo.value.setRGB(0.85 + (0.22 - 0.85) * sd, 0.82 + (0.2 - 0.82) * sd, 0.78 + (0.18 - 0.78) * sd);
  // The same lifetime scale as the bench.
  gasF.u.dissipation.value = 1.1 / tune.sLife;
  gasF.u.glowGain.value = tune.sGlow;
  // Thick soot darkens what lies behind it, as Fire's shadow pass does.
  gasF.u.occFloor.value = 1; gasF.u.occMin.value = 0.06; gasF.u.occGain.value = 7 * tune.sDark;
  // The smoke enters with the heat; the flame cools to soot on its way down.
  gasF.u.tailSoot.value = 0;
  // The Exhaust rows shape the gas, as on the bench.
  gasF.u.jetSpread.value = tune.xSpread;
  gasF.u.turbulence.value = 1.5 * tune.xTurb; gasF.u.vorticity.value = 4 * tune.xTurb;
  gasF.u.glowSpread.value = 5.5 - 2.5 * tune.xFeather;
  gasF.u.intensity.value = 31 * tune.xBright;
  frame3();
  applyTime();
}

// Hands the hour to the sky, exposure, grade, gas light and plumes.
function applyTime() {
  const k = S.tod(clockT.hour);
  renderer.toneMappingExposure = k.expo * tune.expo;
  post.U.key.value.setRGB(...k.key);
  post.U.pull.value = k.pull;
  gas.u.ambient.value.setRGB(...k.smoke);
  // The exhaust smoke takes more sky light, so its billows read against the plate.
  gasF.u.ambient.value.setRGB(...k.smoke).multiplyScalar(1.8);
  // The sun of the hour lights both gases, as the rim light lights the craft.
  const sunDir = tmpSun.copy(S.rim.position).normalize();
  for (const g of [gas, gasF]) {
    g.u.sunDir.value.copy(sunDir);
    g.u.sunCol.value.copy(S.rim.color).multiplyScalar(S.rim.intensity * tune.sunK);
  }
  plumeK = k.plume;
}
const tmpSun = new THREE.Vector3();

// Places the craft, then the jets, pools and lamps from its nozzles.
function pose(over) {
  const g = S.craft.grp;
  const harrier = veh === 'jet';
  // Settle the wheels level and still on the concrete.
  const airborne = harrier ? THREE.MathUtils.smoothstep(craft.y, HARRIER_GEAR, HARRIER_GEAR + 1.5) : 1;
  const bob = frozen ? 0 : Math.sin(clock * 0.9) * 0.05 + Math.sin(clock * 2.3 + 1) * 0.02;
  g.position.set(craft.x + (FLY ? speed.surge : 0), craft.y + bob * airborne, 0);
  // Light buffet in flight, stronger with power; none with reduced motion.
  const buf = FLY && !frozen ? 0.5 + eng.rpm : 0;
  const roll = FLY
    ? (Math.sin(clock * 2.3) * 0.6 + Math.sin(clock * 4.1 + 1) * 0.4) * 0.005 * buf
    : clamp(-craft.vx * 0.05, -0.12, 0.12) + (frozen ? 0 : Math.sin(clock * 0.7) * 0.006);
  // In flight the nose is the flight path plus the angle of attack.
  // A craft with tilt leans its nose down as the throttle drives it on.
  const tilt = FLY && V.tilt ? -V.tilt * (0.5 + 0.5 * clamp((eng.rpm - 0.2) / 0.8, 0, 1)) : 0;
  const fp = FLY ? craft.pit + craft.aoa + (Math.sin(clock * 3.1) * 0.6 + Math.sin(clock * 5.7 + 2) * 0.4) * 0.003 * buf : 0;
  const pitch = 0.035 + tilt + (frozen ? 0 : Math.sin(clock * 0.53 + 2) * 0.006) + fp;
  // A sway toward the far side yaws the nose there and drops that wing.
  g.rotation.set((roll - craft.sw * (FLY ? 0.6 : 0.12)) * airborne, YAW0 + craft.yaw + craft.sw * (FLY ? 0.1 : 0.2), pitch * airborne, 'YZX');
  // The swivel nozzles take the lean, plus a slow trim fore and aft.
  invQ.copy(g.quaternion).invert();
  lean.set(craft.vec, 0, 0).applyQuaternion(invQ);
  lean.set(lean.x + (frozen ? 0 : Math.sin(clock * 0.7) * 0.026), -1, lean.z).normalize();
  // In flight the nozzles lie aft, in line with the fuselage.
  // The carryall's ducts point straight down; its tilt drives it on.
  if (FLY) lean.set(V.leanX ?? -1, V.leanY ?? -0.04, 0).normalize();
  for (const z of PIV) z?.pivot.quaternion.setFromUnitVectors(DOWN, lean);
  // Props turn with the engine; the two discs of each engine turn opposite ways.
  // The swing wing sweeps back as the airspeed builds: 45 degrees at most.
  if (S.craft.wings) {
    const sw = clamp((speed.v - 45) / 30, 0, 1);
    for (const w of S.craft.wings) w.obj.rotation.y = w.dir * 0.785 * sw * sw * (3 - 2 * sw);
  }
  // The real props turn about 12 times a second: too fast for the frame.
  // The blades turn at a rate the eye can follow, and a blur disc stands in.
  if (S.craft.spin) {
    const pr = frozen ? 0 : clamp(eng.rpm / 0.6, 0, 1);
    for (const sp of S.craft.spin) sp.obj.rotation.x += sp.dir * (3 + 14 * pr) * poseDt;
    for (const m of S.craft.blurs) m.opacity = 0.35 * pr;
  }
  g.updateMatrixWorld(true);
  axis.set(0, -1, 0).transformDirection(g.matrixWorld);
  const thr = eng.rpm * flick;
  const u = gas.u;
  // The core goes dark before the fan stops turning.
  const burn = harrier ? THREE.MathUtils.smoothstep(eng.rpm, 0.06, BASE0) : 1;
  const rh = clamp((eng.rpm - BASE0) / (1 - BASE0), 0, 1);
  const liftLength = 0.28 + 0.72 * burn + 0.65 * rh;
  const FL = tune.xLen * (harrier ? liftLength : FLY ? 0.4 + 0.6 * rh : 1);
  const JET_R = tune.xR;
  // Above 40 m/s the gas skips cells and breaks into puffs.
  const flow = harrier ? 40 * eng.rpm / (0.3 + 0.7 * eng.rpm) / 6 : 16 * (0.35 + 0.75 * eng.rpm);
  const JSPEED = Math.min(40, flow * tune.xSpeed);
  // Slow gas spends longer in the nozzle. Reduce its feed.
  const feed = harrier ? burn * (0.3 + 0.7 * JSPEED / 40) : 1;
  gasF.u.coreSoot.value = 2400 * tune.xSoot * (1 + 1.5 * over) * feed;
  // The Harrier's downwash reaches beyond its luminous plume.
  const washReach = tune.reach * (harrier ? 1 + 1.3 * eng.rpm : 1);
  jets.forEach((j, i) => {
    const [pt, kind] = SLOTS[i];
    // An empty slot parks its jet under the ground.
    if (!pt) {
      for (const g2 of [u, gasF.u]) { g2.jetP[i].value.set(0, -100, 0); g2.jetK[i].value.set(0, 0, 0, 0.4); }
      S.U.hot[i].value.set(0, 0, 0, 0); S.U.noz[i].value.set(0, -100, 0, 0);
      return;
    }
    const fan = kind === 'fan';
    // A swivel nozzle aims its own jet; the fan jet keeps the body axis.
    const z = PIV[i];
    if (z) { j.n.copy(z.exit).applyMatrix4(z.pivot.matrixWorld); j.a.copy(DOWN).transformDirection(z.pivot.matrixWorld); }
    else { j.n.copy(pt).applyMatrix4(g.matrixWorld); j.a.copy(axis); }
    const lenG = j.n.y / Math.max(0.2, -j.a.y);
    j.c.copy(j.n).addScaledVector(j.a, lenG);
    const len = Math.min(lenG, tune.reach);
    const p = P[i];
    // The first plume runs the fluid flame's length and width; First plume blends it in.
    p.U.thr.value = fan ? eng.rpm : thr;
    p.U.time.value = clock;
    p.U.gain.value = plumeK * (fan ? 1 : tune.xRibbon) * burn;
    // A craft with no flame shows no drawn plume.
    p.mesh.visible = fan || (tune.xRibbon > 0 && V.flame !== false);
    // Flight: the Diamonds row also lifts the beads of the drawn plume.
    p.U.dia.value = FLY && !fan ? Math.min(2, tune.xDia / 5) : 0;
    if (!fan) { p.U.fl.value = FL; p.U.r.value = JET_R; p.U.feather.value = tune.xFeather; p.U.spread.value = 0.11 + tune.xSpread; p.U.wide.value = 4.5 * tune.xRibW; }
    p.lay(j.n, j.a, fan ? len : Math.min(lenG, FL), camera.position);
    // The gas: each jet drives its core down; the hot ones heat it.
    u.jetP[i].value.copy(j.n);
    const speed = (fan ? 9 : 16) * (0.35 + 0.75 * eng.rpm);
    const heat = fan ? 0 : (6 + 26 * eng.rpm) * flick * burn;
    const radius = fan ? 0.75 : Math.max(0.5, V.r);
    u.jetA[i].value.set(j.a.x, j.a.y, j.a.z, Math.min(lenG, washReach));
    if (harrier) {
      // Faster flow spreads the wash. Limit steam at full lift.
      const steam = (fan ? 10 : 40) * eng.rpm / (1 + eng.rpm * 0.4);
      u.jetK[i].value.set((fan ? 17 : 26) * eng.rpm, heat * 0.48, steam, radius);
    } else {
      u.jetK[i].value.set(speed, heat, (fan ? 1.2 : 11) * (0.4 + eng.rpm), radius);
    }
    // The exhaust sim: the hot jets drive most of the flame's length.
    gasF.u.jetP[i].value.copy(j.n);
    if (!fan) {
      gasF.u.jetA[i].value.set(j.a.x, j.a.y, j.a.z, Math.min(FL * 0.8, lenG));
      gasF.u.jetK[i].value.set(JSPEED, heat, 0, JET_R);
    } else {
      // Keep the fan's visible column independent of the floor jet.
      gasF.u.jetA[i].value.set(j.a.x, j.a.y, j.a.z, len);
      gasF.u.jetK[i].value.set(harrier ? 10 * eng.rpm : speed, 0, 0, radius);
    }
    // The apron: a hot pool under each nozzle; the fan's pool is cold.
    const hot = fan || FLY ? 0 : (0.25 + 1.5 * thr * thr) * clamp(1.4 - j.n.y / 10, 0.3, 1);
    S.U.hot[i].value.set(j.c.x, 0, j.c.z, hot * burn);
    S.U.noz[i].value.set(j.n.x, j.n.y, j.n.z, fan ? 0 : (2 + 6 * thr) * burn);
    // A lamp under each hot nozzle.
    S.lamps[i].position.copy(j.n).addScaledVector(j.a, 0.7);
    S.lamps[i].intensity = fan || V.flame === false ? 0 : (3 + 16 * thr) * flick * V.lampK * burn;
  });
  // One bounce lamp off the apron, between the hot pools; the gas has its own twins.
  tmp.set(0, 0, 0);
  for (const i of HOT) tmp.add(jets[i].c);
  tmp.multiplyScalar(1 / HOT.length);
  S.lamps[4].position.set(tmp.x, 0.6, tmp.z + 0.6);
  S.lamps[4].intensity = FLY ? 0 : (2 + 14 * thr * thr) * flick * V.lampK * burn;
  // Low gas lamps: bright ones put an orange hot spot in the soot.
  for (let i = 0; i < 5; i++) { volLamps[i].position.copy(S.lamps[i].position); volLamps[i].intensity = S.lamps[i].intensity * 0.3 * tune.xLit; }
  S.craft.uGlow.value = (0.5 + 1.6 * thr) * flick * burn;
  u.lightPos.value.set(tmp.x, 0.8, tmp.z);
  gasF.u.lightPos.value.copy(u.lightPos.value);
  // The exhaust box rides with the nozzles, sideways only.
  tmp.set(0, 0, 0);
  for (const i of HOT) tmp.add(jets[i].n);
  tmp.multiplyScalar(1 / HOT.length);
  gasF.u.origin.value.set(tmp.x, 0, tmp.z);
  volF.mesh.position.set(tmp.x, FCENTER[1], tmp.z);
  // In flight the box lies aft of the nozzles and rides at their height.
  if (FLY) {
    // Its front wall stands 1.5 m ahead of the foremost nozzle.
    let fx = -1e9;
    for (const i of HOT) fx = Math.max(fx, jets[i].n.x);
    tmp.x = fx + 1.5 - FBOX[0] / 2;
    // A jet that points down needs the box lower.
    tmp.y -= V.boxDrop ?? 0;
    // The box's own speed, eased, for the air stream.
    if (boxAt.y > -1e8 && poseDt > 0) {
      boxV.x += ((tmp.x - boxAt.x) / poseDt - boxV.x) * 0.25;
      boxV.y += ((tmp.y - boxAt.y) / poseDt - boxV.y) * 0.25;
    }
    boxAt.copy(tmp);
    gasF.u.origin.value.copy(tmp);
    volF.mesh.position.copy(tmp);
  }
  volF.heatMesh.position.copy(volF.mesh.position);
  // The gas cools over the flame's length; heat and diamonds follow the throttle.
  // Residual heat must still decay when the flow stops.
  const cooling = (0.55 + 0.5 * tune.xFeather) * JSPEED / FL;
  gasF.u.cooling.value = harrier ? Math.max(2, cooling) : cooling;
  // A craft with no flame feeds soot only: no heat, no diamonds.
  const flame = V.flame === false ? 0 : 1;
  gasF.u.coreHeat.value = 60 * (0.5 + 0.6 * thr) * tune.exHeat * (FLY ? 0.3 + 0.7 * rh : 1) * flame * feed;
  gasF.u.dia.value.set(12 * tune.xDia * (0.3 + 0.7 * thr) * flame * burn, JET_R * 2.2 * (thr * 0.6 + 0.7), JET_R);
}

function render() {
  // The tight lens magnifies the shake and the sway; they shrink with it.
  const calm = FLY ? 1 : 1 - 0.75 * lens.k;
  const sh = shake * 0.4 * calm;
  const sway = frozen ? 0 : calm;
  // Flight's far lens moves the eye aft, so the jet sits right of the trail.
  // The eye moves and does not turn: the backdrop's edge stays out of view.
  // A tall stage frames 0.6 of the width, so the eye moves 0.6 as far aft.
  const aft = FLY ? (V.farAft ?? 8) * lens.k * (cssW < cssH ? 0.6 : 1) : 0;
  camera.position.set(
    base.x - aft + craft.x * 0.2 + Math.sin(clock * 0.21) * 0.25 * sway + (Math.random() - 0.5) * sh,
    base.y + Math.sin(clock * 0.17 + 1) * 0.04 * sway + (Math.random() - 0.5) * sh * 0.5,
    base.z,
  );
  // Wide aims past the craft; tight aims at the midpoint of the two hot pools.
  let px = 0, pz = 0;
  const k = FLY ? 0 : lens.k;
  for (const i of HOT) { px += S.U.hot[i].value.x / HOT.length; pz += S.U.hot[i].value.z / HOT.length; }
  look.set(
    AIM.x + craft.x * 0.7 - aft + (px - AIM.x - craft.x * 0.7) * k,
    AIM.y + (craft.y - HOVER_Y) * 0.5 + (2.4 - AIM.y - (craft.y - HOVER_Y) * 0.5) * k,
    AIM.z + (pz - AIM.z) * k,
  );
  // The top view: the eye swings up over the craft, as far off as the side eye.
  // Screen up turns to the far side, so the nose still points right.
  // The bottom view looks up; screen up turns to the near side.
  const ak = Math.abs(topView.k), sgn = Math.sign(topView.k) || 1;
  const tk = ak * ak * (3 - 2 * ak);
  if (tk > 0) {
    const far = camera.position.distanceTo(look);
    look.y += (craft.y - look.y) * tk; look.z *= 1 - tk;
    topEye.set(look.x, look.y + far * sgn, look.z + 0.01 * sgn);
    camera.position.lerp(topEye, tk);
  }
  camera.up.set(0, 1 - tk, -tk * sgn).normalize();
  // Chase: the eye sits behind and above the tail.
  // Orbit: the eye circles the craft at the side eye's distance.
  const ck = topView.ck * topView.ck * (3 - 2 * topView.ck);
  if (ck > 0) {
    const far = camera.position.distanceTo(look), cx = craft.x + (FLY ? speed.surge : 0);
    if (topView.side === 3) {
      const c = Math.cos(orbit.el);
      chaseEye.set(cx + far * Math.sin(orbit.az) * c, craft.y + far * Math.sin(orbit.el), far * Math.cos(orbit.az) * c);
      eyeLook.set(cx, craft.y, 0);
    } else if (topView.side === 2) {
      // The whole craft fills about two thirds of the frame, span or length.
      const L = S.craft.len ??= (b => Math.max(b.x, b.z))(new THREE.Box3().setFromObject(S.craft.grp).getSize(new THREE.Vector3()));
      const D = (L * 0.75) / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) / Math.min(1, camera.aspect);
      chaseEye.set(cx - D * 0.97, craft.y + D * 0.22, 0);
      eyeLook.set(cx, craft.y, 0);
    }
    // The eye glides from one free eye to the next.
    if (topView.side === 2 || topView.side === 3) eyeAt.lerp(chaseEye, ck < 0.999 && eyeAt.lengthSq() ? 1 - Math.exp(-poseDt / 0.3) : 1);
    camera.position.lerp(eyeAt, ck);
    look.lerp(eyeLook, ck);
    camera.up.lerp(UP, ck).normalize();
  }
  camera.lookAt(look);
  const shear = veh === 'jet' ? THREE.MathUtils.smoothstep(eng.rpm, 0.06, 0.85) * tune.bendK / 2.75 : 0;
  post.nozzle.project(camera, post.U.res.value, gasF.u, shear);
  post.U.time.value = clock;
  post.U.seed.value = frozen ? 0 : frameNo % 97;
  // Film brings its own grain, so the toy's grain stops.
  const filming = filmHeld();
  post.U.grain.value = frozen || filming ? 0 : tune.grain;
  // With the renderer's loop stopped, each frame ticks the node clock by hand.
  renderer._animation.nodes.nodeFrame.update();
  if (!filming) film?.reset();
  const ms = performance.now(), target = filming ? film.frame(ms) : null;
  renderer.setRenderTarget(target);
  post.pipe.render();
  if (target) film.render(ms);
}

/* ---------- frame loop ---------- */
// Lively while the hand acts or the engine spools; the hover drifts at 30 fps.
function frame(now) {
  raf = 0;
  const t0 = performance.now();
  if (!visible || !ready) return;
  // Film holds its own rate: a frame not due draws nothing.
  if (filmHeld()) { beat.fps = film.look.fps; if (!beat.due(now)) { schedule(0); return; } }
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = Math.max(last, now);
  let again = true, lively = true;
  try {
    const idle = (now - lastInput) / 1000;
    timeK = idle < 60 ? 1 : Math.max(0, 1 - (idle - 60) / 2);
    lively = step(dt);
    render();
    // Drift frames run at 30 fps by design, so they never count as slow.
    if (lively) D.frame(dt);
    frameNo++;
    if (DEV && frameNo % 20 === 0) showFrame();
    again = lively || snd.busy || (timeK > 0 && !frozen);
  } finally {
    // A thrown error still leaves the loop able to wake.
    if (!again) snd.rest();
    else schedule(lively ? 0 : Math.max(0, 31 - (performance.now() - t0)));
  }
}
// One frame at most is ever pending, so loops never stack.
function schedule(delay) {
  if (raf || timer || !visible || !ready) return;
  if (delay > 0) timer = setTimeout(() => { timer = 0; raf = requestAnimationFrame(frame); }, delay);
  else raf = requestAnimationFrame(frame);
}
function wake() {
  if (timer) { clearTimeout(timer); timer = 0; }
  if (!raf) last = performance.now();
  schedule(0);
}
function halt() { cancelAnimationFrame(raf); raf = 0; clearTimeout(timer); timer = 0; }
function touch() { lastInput = performance.now(); timeK = 1; wake(); }

/* ---------- gestures ---------- */
// A press opens the throttle at once; a tap leaves a short burst.
let ty0 = 0, lastP = [0, 0], down = false, pid = null, at0 = null, moved = false, held = false, holdT = 0, pressT = 0;
const local = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
// The emitter follows the pointer in the plane of the nozzles.
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
const nozPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -NOZ_Z);
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
function steer(x, y) {
  ndc.set((x / cssW) * 2 - 1, 1 - (y / cssH) * 2);
  ray.setFromCamera(ndc, camera);
  // From the chase eye the drag only sways the craft: bank, turn and pitch.
  if (freeEye(topView.side)) {
    craft.tz = clamp((x - at0[0]) / cssW * 8 * reachK(), -4 * reachK(), 4 * reachK());
    const up = (at0[1] - y) / cssH * 2;
    craft.ty = FLY ? clamp(ty0 + up * 9 * reachK(), Math.max(6, HOVER_Y - 7 * reachK()), HOVER_Y + 9 * reachK()) : clamp(ty0 + up * 4, 2 + NOZ_DY, FBOX[1] - 1 + NOZ_DY);
    return;
  }
  // From above or below the drag moves the craft fore and aft, and sways it.
  if (topView.on) {
    floorPlane.constant = -craft.y;
    if (ray.ray.intersectPlane(floorPlane, hit)) {
      craft.tx = clamp(hit.x + 1.0, -reachX(), reachX());
      craft.tz = clamp(hit.z, -4 * reachK(), 4 * reachK());
    }
    return;
  }
  if (!ray.ray.intersectPlane(nozPlane, hit)) return;
  craft.tx = clamp(hit.x + 1.0, -reachX(), reachX());
  // The nozzles run from 2 m to 14 m over the pad.
  craft.ty = FLY ? clamp(hit.y + NOZ_DY, Math.max(6, HOVER_Y - 7 * reachK()), HOVER_Y + 9 * reachK()) : clamp(hit.y + NOZ_DY, 2 + NOZ_DY, FBOX[1] - 1 + NOZ_DY);
}
stage.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !ready || (e.target !== renderer.domElement && e.target !== stage)) return;
  try { stage.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
  pid = e.pointerId; at0 = local(e); lastP = at0; ty0 = craft.ty; moved = false; held = false; down = true; pressT = performance.now();
  clearTimeout(holdT);
  holdT = setTimeout(() => { held = true; }, 260);
  // In the orbit view a plain drag turns the eye, not the craft.
  eng.hand = moveOn && (topView.side !== 3 || e.ctrlKey);
  touch();
});
stage.addEventListener('pointermove', e => {
  if (!down || e.pointerId !== pid) return;
  const p = local(e);
  if (topView.side === 3 && !e.ctrlKey) {
    orbit.az -= (p[0] - lastP[0]) * 0.008;
    orbit.el = clamp(orbit.el + (p[1] - lastP[1]) * 0.006, -0.6, 1.3);
    lastP = p; moved = true;
    touch();
    return;
  }
  lastP = p;
  if (!moveOn) return;
  if (!moved && Math.hypot(p[0] - at0[0], p[1] - at0[1]) < 8) return;
  moved = true;
  steer(p[0], p[1]);
  touch();
});
function end(e) {
  if (!down || (e && e.pointerId !== pid)) return;
  clearTimeout(holdT);
  down = false; pid = null; eng.hand = false;
  // The sway eases back once the hand lets go.
  craft.tz = 0;
  if (freeEye(topView.side)) craft.ty = ty0;
  // The emitter stays where the hand left it.
  touch();
}
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => stage.addEventListener(t, end));
/* ---------- life cycle ---------- */
whenVisible(stage, on => {
  visible = on;
  if (on) wake();
  else { halt(); snd.hide(); }
});
onReducedChange(on => { frozen = on; wake(); });
sound.onChange(on => { if (on) touch(); });
new ResizeObserver(() => resize()).observe(stage);
// ?qa hands the state to a test script.
if (new URLSearchParams(location.search).has('qa')) globalThis.__jet = { eng, craft, tune, applyTune: () => applyTune(), plumes: () => P, gas: () => gas, gasF: () => gasF, post: () => post, renderer: () => renderer, D, get frames() { return frameNo; } };

mark('build');
try {
  await setup();
  ready = true;
  applyTune();
  resize(true);
  // The gas runs for five seconds, so the first frame is a picture.
  for (let i = 0; i < Math.round(300 / GAS_K); i++) step(1 / 60);
  await renderer.compileAsync(S.scene, camera);
  render();
  render();
  renderer.domElement.classList.add('on');
  mark('first-frame');
  wake();
} catch (err) {
  console.error(err);
  ready = false;
  fail.removeAttribute('hidden');
  ui.hideControls?.();
  mark('first-frame');
}
void introDone;
