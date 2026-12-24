// Rose window: sun through a Gothic rose, coloured light on stone and dust.
// Scrub the sun across the day; the shafts swing and the patches crawl.
import { initPage, whenVisible, pageReady, stage as mark, reduced, onReducedChange, audioKit, sound, CAMERA } from '../shared/stim.js';
import { intro as playIntro } from '../shared/intro.js';
import { onContextLoss } from '../shared/gl.js';
import { detail } from '../shared/detail.js';
import { dayAt, localHour, wrapHour } from '../shared/daytime.js';
import { fxValues, fxRows } from '../shared/fxrows.js';
import { PROBEGI_FX } from '../shared/probegi-fx.js';
import { RAYGI_FX } from '../shared/raygi-fx.js';
import { makeRenderer } from './render.js';
import { makeSound } from './sound.js';
import { REST, makeCam } from './views.js';
import { makeCandles } from './candles.js';
import cathedral from './rooms/cathedral.js';
mark('libs');

const ID = 'rosewindow';
const stage = document.getElementById('stage');
const fail = stage.querySelector('.fail');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const QUERY = new URLSearchParams(location.search), QA = QUERY.has('qa');
// Each theme is one room; only the open room's file loads.
const THEMES = [{ value: 'cathedral', label: 'Cathedral' }, { value: 'cafe', label: 'Parisian café' }];
const THEME_KEY = `stimming.${ID}.theme`;
// ?theme= wins over the stored pick and never changes it.
function themeNow() {
  let stored = null;
  try { stored = localStorage.getItem(THEME_KEY); } catch { /* storage is optional */ }
  return [QUERY.get('theme'), stored].find(id => THEMES.some(t => t.value === id)) || 'cathedral';
}
const ROOM = themeNow() === 'cafe' ? (await import('./rooms/cafe.js')).default : cathedral;
const VIEWS = ROOM.views, LAMPS = ROOM.lamps.length;
if (ROOM.about) stage.setAttribute('aria-label', ROOM.about);
const viewOf = id => VIEWS.find(v => v.id === id) || VIEWS[0];

// Each room keeps its own last view.
const VIEW_ROW = ROOM === cathedral ? 'view' : `view-${ROOM.id}`;

/* ---------- light ---------- */
// The scrub runs from before dawn to the blue hour.
const H_MIN = 5.9, H_MAX = 19.6;
// The sun's strength through the air, and the sky's behind the glass.
const SUN_I = 11.0, SKY_I = 1.7;
const FILL_T = ROOM.light.fill;
const SUN_UP = [6.6, 18.2];

// daytime.js swings the sun 69 degrees each way; the toy narrows it.
// A narrow swing keeps the light in the nave, as under a winter sun.
const SWING = 0.55;
function sunDir(d) {
  const [x, y, z] = d.sun;
  const h = Math.hypot(x, z), az = Math.atan2(x, -z) * SWING;
  return [Math.sin(az) * h, y, -Math.cos(az) * h];
}
// Every light value at one hour.
function lightAt(hour) {
  const d = dayAt(hour);
  const sun = sunDir(d);
  const k = d.level * d.sunUp * SUN_I * ROOM.light.sun;
  const sunC = d.light.map(c => c * k);
  const glow = 0.12 + 0.88 * d.day;
  // The south sky behind the glass: the band, the mid sky, and the zenith's blue at dusk.
  const sky = d.sky.mid.map((m, i) => (m * 0.4 + d.sky.band[i] * 0.45 + d.ambient[i] * 1.2) * SKY_I * ROOM.light.sky * glow + [0.004, 0.006, 0.014][i]);
  // Fill from the high windows: cool, weak, gone at night.
  const amb = d.ambient.map((z, i) => (z * 0.01 + [0.02, 0.018, 0.0148][i]) * ROOM.light.amb * Math.pow(d.day, 1.3) + 0.0006);
  const cosi = Math.max(0, -sun[2]);
  const win = FILL_T.map((t, i) => t * (sky[i] + sunC[i] * 0.1 * cosi) * ROOM.light.win);
  return { sun, sunC, sky, amb, win, day: d.day };
}

/* ---------- the midnight moon ---------- */
// In the hour from midnight, an untouched toy shows a full moon.
const MOON_END = 1;
// Moonlight on the glass, the moonlit sky, and the room's fill.
const MOON_C = [1.9, 3.9, 8.4], MOON_SKY = [0.09, 0.165, 0.36], MOON_AMB = [0.0058, 0.0095, 0.0175];
// The eye sees little colour by moonlight, so the glass pales.
const MOON_PALE = 0.72, GLASS_PALE = 0.5;
// The full moon stands where the sun stands twelve hours later.
function moonAt(hour) {
  const sun = sunDir(dayAt(hour + 12)), cosi = Math.max(0, -sun[2]);
  const win = FILL_T.map((t, i) => t * (MOON_SKY[i] + MOON_C[i] * 0.1 * cosi) * 0.14);
  return { sun, sunC: MOON_C, sky: MOON_SKY, amb: MOON_AMB, win, day: 0 };
}
// One light goes dark before the other rises, so two patches never cross.
function mixLight(day, moon, k) {
  const up = k > 0.5 ? moon : day, on = Math.abs(2 * k - 1);
  const mix = (a, b) => a.map((v, i) => v + (b[i] - v) * k);
  return {
    sun: up.sun, sunC: up.sunC.map(c => c * on * on), pale: k > 0.5 ? MOON_PALE : 0, glassPale: GLASS_PALE * k,
    sky: mix(day.sky, moon.sky), amb: mix(day.amb, moon.amb), win: mix(day.win, moon.win), day: day.day * (1 - k),
  };
}

/* ---------- the candle order ---------- */
// Candles lit from the back to the rose make the window glow by itself.
// Seconds: the wait for the last flame, the rise, the hold, the fall.
const INNER = { wait: 0.7, rise: 2.2, hold: 4.5, fall: 3 };
// The glass's own light, and the share that falls into the room.
const INNER_C = [1.5, 1.32, 1.1], INNER_WIN = 2.4;
// The glow's reach at full rise, in metres: past the rim.
const INNER_R = 5.6;
const ease = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
// t: seconds since the last candle. Returns the strength and the rise, 0 to 1.
function innerAt(t) {
  if (t < 0) return [0, 0];
  const { wait, rise, hold, fall } = INNER;
  const up = clamp((t - wait) / rise, 0, 1);
  return [ease(up * 1.6) * (1 - ease((t - wait - rise - hold) / fall)), up];
}

/* ---------- state ---------- */
// ?hour= sets the toy's clock; it runs on from there.
const askH = parseFloat(QUERY.get('hour') ?? '');
let clockOff = Number.isFinite(askH) ? askH - localHour() : 0;
const nowH = () => wrapHour(localHour() + clockOff);
const midnight = () => ROOM.eggs && nowH() < MOON_END;
// The resting hour: the real time while the sun is up, else mid-afternoon.
const restHour = () => { const h = nowH(); return h > SUN_UP[0] && h < SUN_UP[1] ? h : 15.5; };
const sim = {
  hour: restHour(), target: 0, follow: true, run: false,
  // Drift time for the dust; it stops while asleep.
  time: 0, stir: [0, 0, -1, 99], litHour: -1,
  // rest: no hand has moved the sun. moon: 0 the day, 1 the moon.
  rest: true, moon: midnight() ? 1 : 0, moonH: nowH(), litMoon: -1,
  // inner: seconds since the candle order ended, or -1.
  inner: -1, litInner: -1,
};
sim.target = sim.hour;
sim.follow = nowH() > SUN_UP[0] && nowH() < SUN_UP[1];

let gl = null, R = null, raf = 0, timer = 0, clockT = 0, visible = true, last = 0, frameNo = 0, calm = reduced();
let cssW = 1, cssH = 1, dpr = 1, started = false, lastInput = 0, frozen = false, drifting = 1, cam = null;
let qaOver = {};
// True while rays still add light to the picture.
let gathering = false;
// True when the last frame asked for the next one at once.
let atFull = false;

const candles = makeCandles();
// The bounced light's numbers: the module's, then the toy's preset, then the Dev sheet.
const giValues = fxValues(PROBEGI_FX, ID), rayValues = Object.assign(fxValues(RAYGI_FX, ID), ROOM.rays);
// ?gi=probes or ?gi=rays picks the model. Touch screens keep the probes: no phone has a measured time.
const GI_MODELS = [{ value: 'rays', label: 'Ray traced' }, { value: 'probes', label: 'Probes' }];
const giModel = GI_MODELS.find(m => m.value === QUERY.get('gi'))?.value ?? (matchMedia('(pointer: coarse)').matches ? 'probes' : 'rays');

/* ---------- bar ---------- */
const WORDS = ROOM.words, LAMP = `<svg viewBox="0 0 16 16" aria-hidden="true">${WORDS.icon}</svg>`;
const fmt = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
// The Dev offsets of the camera; a new view sets them back.
let off = { ...REST };
const camRow = (key, label, min, max, step) => ({
  type: 'slider', id: `cam-${key}`, group: 'Camera', label, min, max, step, value: REST[key],
  onInput: v => { off[key] = v; resize(true); poke(); },
});
const restCam = () => { off = { ...REST }; for (const k of Object.keys(REST)) ui.setting(`cam-${k}`)?.set(REST[k]); };
const ui = initPage({ id: ID, bar: {
  actions: [
    { verb: 'day', key: 'Space', onPress: () => toggleRun() },
    { verb: 'now', key: 'N', onPress: () => toNow() },
    ...(VIEWS.length > 1 ? [{ verb: 'view', label: 'View', icon: CAMERA, key: 'V', onPress: () => nextView() }] : []),
    { verb: 'candles', label: WORDS.label, icon: LAMP, key: WORDS.key, onPress: () => allCandles() },
  ],
  slider: { label: 'Sun', min: H_MIN, max: H_MAX, step: 0.01, value: sim.hour, onInput: v => aim(v, 'slider') },
  settings: [
    { type: 'choice', id: 'theme', label: 'Theme', value: ROOM.id, options: THEMES, onPick: id => openTheme(id) },
    ...(VIEWS.length < 2 ? [] : [{
      type: 'choice', id: VIEW_ROW, label: 'View', value: VIEWS[0].id, persist: true,
      options: VIEWS.map(v => ({ value: v.id, label: v.label })), onPick: id => showView(id),
    }]),
  ],
  dev: [
    camRow('x', 'Side (m)', -6, 6, 0.05), camRow('y', 'Height (m)', -8, 8, 0.05), camRow('z', 'Depth (m)', -20, 7, 0.1),
    camRow('pitch', 'Pitch', -30, 30, 0.5), camRow('yaw', 'Yaw', -60, 60, 0.5), camRow('width', 'Width', 0.5, 1.8, 0.01),
    { type: 'button', id: 'cam-reset', group: 'Camera', label: 'Camera', text: 'Reset', onClick: () => { restCam(); resize(true); poke(); } },
    ...(ROOM.wgsl ? [
      { type: 'choice', id: 'gi-model', group: 'Bounced light', label: 'Model', options: GI_MODELS, value: giModel, persist: false, onPick: id => R?.use(id).then(poke) },
      ...fxRows(RAYGI_FX, rayValues, (key, v) => { R?.tuneRays(key, v); poke(); }),
    ] : []),
    ...fxRows(PROBEGI_FX, giValues, (key, v) => { R?.tuneGI(key, v); poke(); }),
  ],
  quality: true,
  keys: [['drag', 'move the sun'], ['click', `${WORDS.short}, or stir the dust`], ['arrows', 'quarter hour']],
  help: [
    ['drag', `Drag across the ${ROOM.place} to move the sun through the day`],
    ['click', WORDS.tap],
    ['click', 'Tap anywhere else to stir the dust in the light'],
    ['Space', 'Press Space to run the day on to dusk'],
    ['arrows', 'Press the arrows to move the sun a quarter hour'],
    ['N', 'Go to the time now'],
    ...(VIEWS.length > 1 ? [['V', 'Go to the next view']] : []),
    [WORDS.key, WORDS.all],
  ],
} });
const introDone = playIntro({ ready: pageReady() });
const kit = audioKit({ keys: new Set([' ', 'ArrowLeft', 'ArrowRight', 'n', 'N', 'v', 'V', WORDS.key, WORDS.key.toLowerCase()]), sleepMs: 4000 });
const snd = makeSound(kit, ROOM.sound);

/* ---------- GL ---------- */
const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
stage.prepend(canvas);
// Rungs: the pixel ratio, then fewer haze steps, then fewer motes and a smaller bloom.
// A slow machine leaves the rays first.
const D = detail({ maxDpr: 2, budget: 2.2e6, steps: 3, settle: 2, onChange: (_, rung) => { if (rung && R?.model === 'rays') R.use('probes').then(poke); resize(true); } });

function norm(v) { const l = Math.hypot(...v); return v.map(x => x / l); }

let view = viewOf(ui.setting(VIEW_ROW)?.value), cutT = 0;
// The stone marches again for a new view, so the picture dips to dark round the cut.
function showView(id) {
  const next = viewOf(id);
  clearTimeout(cutT);
  const cut = () => {
    view = next;
    restCam();
    // A puff belongs to the old eye's ray.
    sim.stir = [0, 0, -1, 99];
    resize(true);
    canvas.classList.remove('cut');
    poke();
  };
  if (calm || !started) { cut(); return; }
  canvas.classList.add('cut');
  cutT = setTimeout(cut, 260);
  poke();
}
// A new theme needs its own shaders, words and keys, so the page loads again.
function openTheme(id) {
  if (id === ROOM.id) return;
  const to = new URL(location.href);
  to.searchParams.delete('theme');
  to.hash = '';
  // Without storage, the address carries the pick.
  try { localStorage.setItem(THEME_KEY, id); } catch { to.searchParams.set('theme', id); }
  snd.quiet();
  canvas.classList.add('cut');
  setTimeout(() => location.replace(to), calm ? 0 : 260);
}
const nextView = () => {
  const row = ui.setting(VIEW_ROW), at = VIEWS.indexOf(viewOf(row.value));
  row.set(VIEWS[(at + 1) % VIEWS.length].id, true);
};
let sizeKey = '';
function resize(force = false) {
  if (!gl || !R) return;
  const r = stage.getBoundingClientRect();
  cssW = Math.max(1, r.width); cssH = Math.max(1, r.height);
  dpr = D.dpr(cssW, cssH);
  const key = [cssW, cssH, dpr].map(v => Math.round(v * 100)).join();
  if (!force && key === sizeKey) return;
  sizeKey = key;
  spots = null;
  cam = makeCam(view, cssW / cssH, off);
  R.resize(Math.round(cssW * dpr), Math.round(cssH * dpr), cam);
  sim.litHour = -1;
  draw();
}

/* ---------- candles ---------- */
let spots = null;
// Each sconce on the stage: its place, its reach for a finger, and whether stone hides it.
function findSpots() {
  const out = [];
  for (let i = 0; i < LAMPS; i++) {
    const v = ROOM.lamps[i].map((c, a) => c - (a === 1 ? ROOM.tap.drop : 0) - cam.pos[a]);
    const [x, y, z] = [cam.R, cam.U, cam.F].map(a => a[0] * v[0] + a[1] * v[1] + a[2] * v[2]);
    if (z < 0.3) continue;
    const sx = (x / (z * cam.tanX) + 1) / 2, sy = (1 - y / (z * cam.tanY)) / 2;
    if (sx < 0 || sx > 1 || sy < 0 || sy > 1) continue;
    if (R.depthAt(sx * canvas.width, (1 - sy) * canvas.height) < Math.hypot(...v) - 0.6) continue;
    out.push({ i, x: sx * cssW, y: sy * cssH, r: Math.max(24, ROOM.tap.size * cssH / (2 * cam.tanY * z)) });
  }
  return out;
}
// The sconce under a point, or -1.
function sconceUnder(x, y) {
  if (!R || !cam) return -1;
  spots ??= findSpots();
  let best = -1, near = Infinity;
  for (const s of spots) {
    const d = Math.hypot(x - s.x, y - s.y);
    if (d < s.r && d < near) { near = d; best = s.i; }
  }
  return best;
}
function showCandles() {
  const a = ui.action('candles');
  if (a) a.pressed = candles.on;
  poke();
}
// The back row with both sconces in reach, or -1.
function backRow() {
  spots ??= findSpots();
  const seen = new Set(spots.map(s => s.i));
  let row = -1;
  while (seen.has(2 * row + 2) && seen.has(2 * row + 3)) row++;
  return row;
}
function tapSconce(i) { if (candles.toggle(i, backRow()) && ROOM.eggs) sim.inner = 0; showCandles(); }
function allCandles() { candles.setAll(!candles.on); showCandles(); }

/* ---------- the sun ---------- */
// Sets the hour the sun eases to. A touch stops the clock and the run.
function aim(h, from = 'drag') {
  sim.target = clamp(h, H_MIN, H_MAX);
  sim.follow = sim.rest = false;
  if (from !== 'run' && sim.run) setRun(false);
  if (from !== 'slider') ui.slider?.set?.(sim.target);
  poke();
}
function toNow() {
  sim.follow = sim.rest = true;
  setRun(false);
  sim.target = clamp(nowH(), H_MIN, H_MAX);
  if (calm) sim.hour = sim.target;
  ui.slider?.set?.(sim.target);
  poke();
}
function setRun(on) {
  sim.run = on;
  const day = ui.action('day');
  if (day) day.pressed = on;
}
function toggleRun() {
  if (sim.run) { setRun(false); poke(); return; }
  // Past dusk the run starts again from dawn.
  if (sim.target > H_MAX - 0.4) { sim.target = H_MIN; sim.hour = H_MIN; }
  sim.follow = sim.rest = false;
  setRun(true);
  poke();
}
// The run crosses the day to dusk in about 30 s; reduced motion steps in quarter hours.
const RUN_RATE = 0.45;
let runStep = 0;
function stepSun(dt) {
  if (sim.run) {
    if (calm) {
      runStep += dt;
      if (runStep > 0.6) { runStep = 0; sim.target = Math.min(H_MAX, Math.floor(sim.target * 4 + 1) / 4); sim.hour = sim.target; }
    } else sim.target = Math.min(H_MAX, sim.target + RUN_RATE * dt);
    ui.slider?.set?.(sim.target);
    if (sim.target >= H_MAX) setRun(false);
  }
  if (sim.follow) sim.target = clamp(nowH(), H_MIN, H_MAX);
  const was = sim.hour;
  // A short ease: the sun follows the hand closely.
  const tau = sim.run ? 0.05 : 0.14;
  sim.hour += (sim.target - sim.hour) * (1 - Math.exp(-dt / tau));
  if (Math.abs(sim.target - sim.hour) < 1e-4) sim.hour = sim.target;
  return sim.hour - was;
}

// The moon rises slowly and leaves at a touch. Returns true while it changes.
function stepMoon(dt) {
  const want = sim.rest && midnight() ? 1 : 0;
  // Six seconds of clock move the patch a few millimetres.
  if (want) sim.moonH = Math.floor(nowH() * 600) / 600;
  if (sim.moon === want) return false;
  const step = calm ? 1 : dt / (want ? 5 : 1.2);
  sim.moon = want ? Math.min(1, sim.moon + step) : Math.max(0, sim.moon - step);
  return sim.moon !== want;
}

/* ---------- frame state ---------- */
const lightNow = () => {
  const day = { ...lightAt(sim.hour), pale: 0, glassPale: 0 };
  const l = sim.moon > 0 ? mixLight(day, moonAt(sim.moonH), sim.moon) : day;
  const [k, up] = innerAt(sim.inner);
  // With reduced motion the whole window fades in; nothing spreads.
  l.inner = [...INNER_C.map(c => c * k), calm ? 99 : INNER_R * up];
  if (k > 0) {
    const spread = calm ? 1 : up * up;
    l.win = l.win.map((w, i) => w + FILL_T[i] * INNER_C[i] * INNER_WIN * k * spread);
    l.glassPale *= 1 - k;
  }
  return l;
};
let L = lightNow();
// Returns true while the window glows by itself.
function stepInner(dt) {
  if (sim.inner < 0) return false;
  sim.inner += dt;
  if (sim.inner > INNER.wait + INNER.rise + INNER.hold + INNER.fall) sim.inner = -1;
  return true;
}
function state() {
  const lv = D.rung;
  return {
    ...L,
    steps: lv >= 2 ? 22 : 36,
    dens: ROOM.light.dens,
    drift: [sim.time * 0.011, sim.time * 0.004, -sim.time * 0.007],
    time: sim.time, stir: sim.stir, dpr,
    motes: Math.round((lv >= 3 ? 3000 : 6000) * ROOM.light.motes),
    candles, sway: drifting,
    // Only the clock moves the light: too slowly to see.
    clock: !sim.run && (sim.moon === 1 || sim.follow),
    bloomLevels: lv >= 3 ? 4 : 6, bloomK: 0.3,
    // The eye closes a little as more lamps burn.
    expo: (ROOM.light.expo + 1.6 * (1 - L.day)) / (1 + ROOM.light.adapt * candles.level.reduce((a, k) => a + k, 0)),
    frameNo,
    ...qaOver,
  };
}
function draw() {
  if (!R) return;
  const h = sim.moon > 0.5 ? sim.moonH : sim.hour;
  if (Math.abs(h - sim.litHour) > 1e-4 || sim.moon !== sim.litMoon || sim.inner !== sim.litInner) {
    L = lightNow();
    R.relight(L.sun, L.pale);
    sim.litHour = h;
    sim.litMoon = sim.moon;
    sim.litInner = sim.inner;
  }
  candles.flicker(sim.time, ROOM.glow.steady ? 0 : drifting);
  gathering = R.frame(state());
}

/* ---------- frame loop ---------- */
// Lively while the sun moves, the dust swirls or the run plays; drifting at 30 fps; asleep after 60 s.
function frame(now) {
  raf = 0;
  if (!visible || !gl || !started) return;
  const t0 = performance.now();
  const dt = frozen ? 0 : Math.max(0, Math.min(1 / 15, (now - last) / 1000));
  last = Math.max(last, now);
  let again = true, lively = true;
  try {
    const idleFor = (t0 - lastInput) / 1000;
    drifting = calm ? 0 : idleFor > 60 ? Math.max(0, 1 - (idleFor - 60) / 2) : 1;
    const dh = stepSun(dt), turning = stepMoon(dt), glowing = stepInner(dt);
    sim.time += dt * drifting;
    if (sim.stir[3] < 9) sim.stir[3] += dt;
    const catching = candles.step(dt, calm);
    const moving = Math.abs(dh) > 1e-5 || Math.abs(sim.target - sim.hour) > 1e-4;
    snd.frame({ dh, dt, hour: sim.hour, light: L, moving, drifting });
    draw();
    // The drift runs at 30 fps on purpose, so the slow-frame watch skips it.
    if (atFull) D.frame(dt);
    frameNo++;
    lively = moving || turning || glowing || catching || sim.run || sim.stir[3] < 3.5 || gathering;
    again = lively || drifting > 0;
  } finally {
    // A thrown error still leaves the loop able to wake.
    atFull = lively;
    if (again) schedule(lively ? 0 : t0 + 33 - performance.now()); else rest();
  }
}
let audioT = 0;
// The context sleeps once the last echo dies; a long bell waits its turn.
function restAudio() {
  clearTimeout(audioT);
  kit.rest(() => !raf && !timer && !snd.busy);
  if (snd.busy) audioT = setTimeout(() => { if (!raf && !timer) restAudio(); }, 2000);
}
function rest() {
  snd.quiet();
  restAudio();
  // An untouched toy looks at the clock once a minute.
  clearTimeout(clockT);
  if (sim.rest) clockT = setTimeout(tick, 60000);
}
function tick() {
  clockT = 0;
  if (raf || timer || !visible || !started) return;
  // Midnight, or its end: the loop wakes for the change.
  if (midnight() !== sim.moon > 0) { last = performance.now(); schedule(); return; }
  if (sim.follow || sim.moon) { stepSun(60); stepMoon(60); draw(); }
  // New light needs more rays, so the loop runs until they are done.
  if (gathering) { last = performance.now(); schedule(); return; }
  rest();
}
// One frame at most is ever pending, so loops never stack.
function schedule(delay = 0) {
  if (raf || timer || !visible || !gl || !started) return;
  if (delay > 4) timer = setTimeout(() => { timer = 0; schedule(); }, delay - 2);
  else raf = requestAnimationFrame(frame);
}
function poke() {
  lastInput = performance.now();
  if (!raf && !timer) last = performance.now();
  if (timer) { clearTimeout(timer); timer = 0; }
  clearTimeout(clockT);
  schedule();
}
function halt() { cancelAnimationFrame(raf); raf = 0; clearTimeout(timer); timer = 0; clearTimeout(clockT); }

/* ---------- pointer ---------- */
// A press becomes a drag after 8 px, or a hold after 260 ms; otherwise a tap.
// A drag across the full stage moves the sun ten hours.
const pointer = { id: null, x0: 0, y0: 0, lastX: 0, drag: false, at: 0 };
const local = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const onNave = e => e.target === canvas || e.target === stage;
function rayAt(x, y) {
  const sx = (x / cssW * 2 - 1) * cam.tanX, sy = (1 - y / cssH * 2) * cam.tanY;
  return norm(cam.F.map((f, i) => f + sx * cam.R[i] + sy * cam.U[i]));
}
function stir(x, y) {
  const d = rayAt(x, y);
  sim.stir = [d[0], d[1], d[2], 0];
  snd.stir({ pan: clamp(x / cssW * 2 - 1, -1, 1) });
  poke();
}
stage.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !R || pointer.id !== null || !onNave(e)) return;
  try { stage.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
  const [x, y] = local(e);
  Object.assign(pointer, { id: e.pointerId, x0: x, y0: y, lastX: x, drag: false, at: performance.now() });
  poke();
});
stage.addEventListener('pointermove', e => {
  if (pointer.id === null && e.pointerType === 'mouse') stage.style.cursor = onNave(e) && sconceUnder(...local(e)) >= 0 ? 'pointer' : '';
  if (e.pointerId !== pointer.id) return;
  const [x, y] = local(e);
  if (!pointer.drag && Math.hypot(x - pointer.x0, y - pointer.y0) > 8) { pointer.drag = true; pointer.lastX = x; }
  if (!pointer.drag) return;
  const dx = x - pointer.lastX;
  pointer.lastX = x;
  aim(sim.target + dx / cssW * 10);
});
function endPointer(e) {
  if (e.pointerId !== pointer.id) return;
  const tap = !pointer.drag && e.type === 'pointerup' && performance.now() - pointer.at < 260;
  pointer.id = null;
  if (tap) {
    const i = sconceUnder(pointer.x0, pointer.y0);
    if (i < 0) stir(pointer.x0, pointer.y0); else tapSconce(i);
  }
  poke();
}
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => stage.addEventListener(t, endPointer));
stage.addEventListener('wheel', e => {
  if (!R) return;
  e.preventDefault();
  aim(sim.target + clamp(e.deltaY || e.deltaX, -120, 120) / 120 * 0.2);
}, { passive: false });
stage.addEventListener('keydown', e => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault();
  const q = Math.round(sim.target * 4) / 4;
  aim(e.key === 'ArrowRight' ? q + 0.25 : q - 0.25);
});

/* ---------- life cycle ---------- */
whenVisible(stage, on => {
  visible = on;
  if (on) { last = performance.now(); schedule(); }
  else { halt(); snd.quiet(true); }
});
onReducedChange(on => { calm = on; poke(); });
sound.onChange(on => { if (on) poke(); else snd.quiet(true); });
new ResizeObserver(() => resize()).observe(stage);

// ?qa hands the state to a test script.
if (QA) globalThis.__rose = {
  get busy() { return !!(raf || timer); }, get hour() { return sim.hour; }, get rung() { return D.rung; },
  // Sets the toy's clock, as the real one would.
  clock(h) { clockOff = h - localHour(); }, tick, get moon() { return sim.moon; }, get inner() { return sim.inner; }, tap: tapSconce,
  innerTo(t) { sim.inner = t; draw(); },
  setHour(h) { sim.follow = sim.rest = false; sim.moon = 0; sim.target = sim.hour = h; draw(); },
  stir: (x, y) => stir(x, y), over(o) { qaOver = o; draw(); }, freeze(on) { frozen = on; if (!on) poke(); },
  run(sec) { for (let s = 0; s < sec; s += 1 / 30) { sim.time += 1 / 30; if (sim.stir[3] < 9) sim.stir[3] += 1 / 30; } draw(); },
  // Draws until the rays hold still, or n frames.
  gather(n = 400) { let i = 0; do draw(); while (gathering && ++i < n); return R.samples; }, get model() { return R.model; }, use: id => R.use(id), tune: (k, v) => R.tuneRays(k, v),
  fmt, candles, spots: () => (spots ??= findSpots()),
};

async function setup() {
  gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl2');
  R = await makeRenderer(gl, ROOM, { giValues, rayValues, model: giModel, onModel: id => { ui.setting('gi-model')?.set(id); poke(); } });
  sizeKey = '';
}
onContextLoss(canvas, {
  lost: () => { halt(); R?.drop(); gl = null; R = null; },
  restored: async () => { await setup(); resize(true); poke(); },
  failed: () => fail.removeAttribute('hidden'),
});

mark('build');
try {
  await setup();
  sim.time = 40;
  resize(true);
  draw();
  gl.finish();
  canvas.classList.add('on');
  mark('first-frame');
  await introDone;
  started = true;
  poke();
} catch (err) {
  console.error(err);
  fail.removeAttribute('hidden');
  ui.hideControls?.();
}
