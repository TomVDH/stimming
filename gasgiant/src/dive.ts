// S 4417 b: press to fall from orbit into the Furnace. Hold to speed up.
// Both renderers use the same simulation and frame inputs.
import './benchmode.js';
import { initPage, whenVisible, pageReady, stage as mark, reduced, onReducedChange, audioKit, sound, idle, pixelRatio, quality } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { detail } from '../../shared/detail.js';
import { TRI_VS, program, linked, target, bind, tri, free, onContextLoss } from '../../shared/gl.js';
import { bloomChain } from '../../shared/glow.js';
import { loadWatch } from '../../shared/loadwatch.js';
import { pruneGLSL } from '../../shared/glsl-prune.js';
import { startGPU, type Values, type Frame, type Strip } from './gpu.js';
import { R, SUN_AZ, SUN_EL, sunDir, ALT_TOP, ALT_DEEP, DISPLAY_SHORT, BROWN_TOP, BROWN_BASE, WATER_BASE, PIT_BASE, paneRain, cycloneTrack, entryChar, levelHull, stepHull, crushView, frameBend, furnaceLoad, diveSpeed, LAYERS, DEPTH_STOPS, trackPosition, airLoad, bar, gasKelvin, meterState, lightAt, lightTable, luma, LUT_N } from './world.js';
import { companion, stormPosition, writeWake, ARRIVALS, SHEDDING, LOSSES, WAKE_GROUPS, WAKE_STEPS } from './world.js';
import { FUNNEL_FS, MAP_FS, MAP_START } from './map.js';
import { makeClimb } from './climb.js';
import { advanceApproach, boarding, approachView, BELTS_FS, BELT_WIDTH } from './orbit.js';
import { moduleRows } from '../../shared/devrows.js';
import { BURNIN_FX } from '../../shared/burnin-fx.js';
import { fxRows } from '../../shared/fxrows.js';
import { TITLES, WORDS, MUSIC, FRAME, HAZE } from './words.js';
import { filmClock } from '../../shared/film.js';
import { filmRows } from '../../shared/film-dev.js';
import { makeFilm, type FilmCamera, type FilmGl } from '../../shared/film-gl.js';
import type { ToyFilm } from '../../shared/film-tsl.js';
import { SM_FIRE } from '../../shared/smoke.js';
import { fxPreset, fxStored } from '../../shared/fx-presets.js';
import { nudge } from '../../shared/nudge.js';
import { inputHTML } from '../../shared/signal.js';
import { makeBrief, CUTS, INTRO, SHIP_TRIALS } from './brief.js';
import { scopes } from './scope.js';
import { BAKE_FS, SWIRL_FS, marchFS, zoneFor } from './clouds.js';
import { BANK_FS, BANK_SIZE } from './ammonia.js';
import { SHELF_FS, SHELF_SIZE } from './shelves.js';
import { WALL_FS, WALL_W, WALL_H, WALL_N, TW_MAX, nearCount, twisterUniforms, CARD_BAKE_FS, CARD_MS, loadBook, bakeCards } from '../twisters.js';
import { COMPOSITE_FS, FINAL_FS, BOKEH_FS, HIST_FS } from './post.js';
import { makePort, slitMask, PORT_FS } from './port.js';
import { cabinTransfer, GI_W, GI_H } from './bulkhead.js';
import { RUSH, rushUniforms } from '../../shared/fogvolume.js';
import { CABIN_FS, LIGHT_FS, PORT_W, PORT_H } from './cabin.js';
import { bladeHang, makeMeter, stepBlades, stepShafts } from './meter.js';
import { makeBolts, stepBolts, stepBands, clearBands, flashUniform, bandUniform, busyBolts, type BandView } from './bolts.js';
import { playScore } from './score.js';
import { diveSound, readMix, MIX_KEY } from './sound.js';
import type { SettingRow } from '../../shared/stim.js';
import type { Vec2, Vec3 } from './world.js';
import type { Zone } from './clouds.js';

type Prog = ReturnType<typeof program> & { u: Record<string, WebGLUniformLocation> };
type ProgSet = Record<string, Prog>;
type Target = ReturnType<typeof target>;
type MarchTarget = Target & { cover: Target };
interface Targets {
  map: Target; march: MarchTarget; marchS: MarchTarget; scene: Target; cabin: Target; bok: Target; hist: Target[];
  portMarch: MarchTarget; portView: Target; portLight: Target; aftLight: Target;
}
interface BakeJob { f: number; k: number; p: number; roll: boolean; gen: number; time: number }
interface BakeState {
  N: number; tex: WebGLTexture | null; texD: WebGLTexture | null; bTex: WebGLTexture | null; bTexD: WebGLTexture | null;
  dummy: WebGLTexture | null; fb: WebGLFramebuffer | null; ok: boolean; alt: number; near: number; gen: number;
  done: number; at: number; job: BakeJob | null; fade: number;
}
interface Resume { alt: number; approach?: number; yaw: number; pitch: number; lean: number; at: number }
interface GG {
  detail?: () => { rung: number; width: number; height: number; scale: number };
  backend?: string; gpuBench?: (n: number) => Promise<number>;
  S: typeof S; B: typeof B; gl?: WebGL2RenderingContext; tune?: typeof tune; swirlTex?: () => WebGLTexture | null; BK?: BakeState;
  link?: Record<string, number>; cards?: { fmt: string; mb: number; bakeMs: number; encMs: number; precomputed: boolean };
  brief?: ReturnType<typeof makeBrief>; CUTS?: typeof CUTS; WORDS?: typeof WORDS; MUSIC?: typeof MUSIC; FRAME?: typeof FRAME; HAZE?: typeof HAZE; scope?: ReturnType<typeof scopes>; setLook?: typeof setLook; film?: () => typeof film; dbg?: number; noTw?: boolean; twOnly?: number; noRoll?: boolean; bench?: (n: number) => number;
}
declare global { var __gg: GG; }

mark('libs');

const ID = 'gasgiant';
const stage = document.getElementById('stage') as HTMLElement;
const fail = stage.querySelector('.fail') as HTMLElement;
const doors = document.getElementById('doors') as HTMLElement;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const QS = new URLSearchParams(location.search);
Object.assign(INTRO[0], SHIP_TRIALS[Number(QS.get('ship')) - 1]);
// ?bench: the timing run in bench.js. It uses the ?qa hooks, a fixed frame size and a held loop.
const BENCH = QS.has('bench'), QA = QS.has('qa') || BENCH;
let benchHold = false;
let frozen = reduced();
let film: FilmGl | ToyFilm | null = null;
const filmBeat = filmClock(30);
let exposureTime = 0;
// The briefing's shot now, or -1.
let cut = -1;
// The player's Look. The briefing plays in Film with either one.
let filmPicked = false;
// The briefing's film stock: 500T on Super 16, with a small gate weave and flicker.
const REEL = { body: 1, stock: 2, gauge: 1, weave: 0.8, flicker: 0.03 };
let stock: FilmGl['medium'] | null = null;
function setReel(on: boolean) {
  if (!film || on === !!stock) return;
  const own = stock ?? { ...film.medium };
  film.setMedium(on ? REEL : own);
  stock = on ? own : null;
}
function setFilm(on: boolean) {
  if (!film || film.on === on) return;
  film.set(on ? film.look : null);
  filmBeat.reset();
}
function setLook(value: string) {
  filmPicked = value === 'film';
  setFilm(filmPicked || cut >= 0);
  exposureTime = 0;
  touch();
}

/* ---------- state ---------- */
const S = {
  approach: QS.has('alt') || BENCH ? 1 : 0,
  alt: ALT_TOP, v: 0, diving: false, slideTo: null as number | null,
  hull: levelHull(),
  walk: [0,0,0,0], soot: 0,
  losses: LOSSES.map(() => -1),
  chipAt: 0, chipAge: -1,
  yaw: 0, pitch: 0, tMap: MAP_START, tC: 0, lum: 1, shake: 0, wipe: 0, tWipe: 0, tGlass: 0, melt: 0,
  wispY: 0, crush: -1, crackLvl: 0, damage: 0, peakBar: 0, folds: [0, 0, 0], paneK: 165, linerK: 165,
  // Dev previews: a crush with no return to the top, and an entry burn.
  crushDev: -1, entryDev: 0,
  // The head, after Window seat: hover sway (hx, hy to targets thx, thy) and the lean to the glass (lean to leanT).
  hx: 0, hy: 0, thx: 0, thy: 0, lean: 0, leanT: 0,
};
const B = makeBolts();
const trial = makeMeter();
const trialWords = new Float32Array(trial.at.length);
const stepMeter = (dt: number) => (TUNE.meter === 'shafts' ? stepShafts : stepBlades)(trial, dt, {
  lean: -Math.tan((0.92 * S.hull.pitch + 0.38 * S.hull.bank) * Math.PI / 180), shake: S.shake,
  hull: bar(S.alt), kelvin: gasKelvin(S.alt), peak: S.peakBar, cheek: S.folds[1], short: shortAge, dead: meter >= 4, soft: frozen,
});
// The wet pane's runs: they flow, and the air slants them.
let port: ReturnType<typeof makePort>;
let transfer: WebGLTexture;
let slitTexture: WebGLTexture;
if (QA) globalThis.__gg = { S, B };
// ?alt=-70 starts at that height, for checks.
if (QS.get('alt') && Number.isFinite(Number(QS.get('alt')))) S.alt = clamp(Number(QS.get('alt')), ALT_DEEP, ALT_TOP);

/* ---------- resume ---------- */
// A reload or a lost GPU context puts the eye back where it was, within 30 minutes.
// The spot lives in this tab only: a new visit starts at the top.
const RESUME = 'stimming.gasgiant.resume';
function saveSpot() {
  try { sessionStorage.setItem(RESUME, JSON.stringify({ alt: S.alt, approach: S.approach, yaw: S.yaw, pitch: S.pitch, lean: S.leanT, at: Date.now() })); } catch { /* storage blocked */ }
}
function loadSpot() {
  try {
    const r = JSON.parse(sessionStorage.getItem(RESUME) || 'null') as Resume | null;
    if (r && Date.now() - r.at < 1.8e6 && Number.isFinite(r.alt)) return r;
  } catch { /* storage blocked */ }
  return null;
}
if (!QS.has('alt') && !BENCH && !QS.has('planet')) {
  const r = loadSpot();
  if (r) { S.alt = clamp(r.alt, ALT_DEEP, ALT_TOP); S.yaw = clamp(+r.yaw || 0, -25, 25); S.pitch = clamp(+r.pitch || 0, -15, 15); S.lean = S.leanT = clamp(+r.lean || 0, 0, 1); }
  if (r) S.approach = S.alt < ALT_TOP ? 1 : clamp(r.approach ?? 0, 0, 1);
}
addEventListener('pagehide', saveSpot);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveSpot(); });
S.lum = luma(lightAt(S.alt));
S.linerK = S.paneK = gasKelvin(S.alt);

const depthOf = (alt: number) => (ALT_TOP - alt) / (ALT_TOP - ALT_DEEP);
const lastStop = DEPTH_STOPS.length - 1;

/* ---------- dev tuning ---------- */
// The far view's bake state (see bakeStrips); Dev changes start a new bake.
// tex and texD are the front pair the march reads; bTex and bTexD the back pair a job builds.
// fade runs from 0 to 1 as the view moves from the old bake to the new one.
const BK: BakeState = { N: 896, tex: null, texD: null, bTex: null, bTexD: null, dummy: null, fb: null, ok: false, alt: 0, near: 0, gen: 0, done: -1, at: -1e9, job: null, fade: 1 };
// The rolling rebake (Tom, 2026-11-24): one strip a frame, so the baked clouds keep drifting.
// A full pass takes 96 frames; the swap cross-fades over 1.5 s.
const BK_FADE_S = 1.5;
// ?dev shows the Dev sheet: jump to a layer, render sharper, tune the light and the window.
const TUNE_DEF = {
  cabin: 'on', devPitch: 0, devYaw: 0, cant: 8, gi: 1, reflection: 1,
  rainRate: 30, sprayRate: 260, crosswind: 0.13, dropScale: 0.34, slipstream: 1,
  slitSide: 'centre', slitLight: 1.45, slitAngle: 0, slitWidth: 36, slitOffset: 0,
  crackStart: 25,
  // The pressure meter, and what to add to the seat's turn towards it.
  meter: 'display', meterTurn: 0,
  pix: 'auto', march: 'half', steps: '1',
  sunAz: SUN_AZ, sunEl: SUN_EL,
  expo: 1, gainMax: 8,
  ms: 0.38, amb: 1, bounce: 0.3, haze: 1, rays: 1,
  flash: 1,
  near: 1, wet: 1, fogK: 1, cracks: 'depth',
  // Each window effect: by depth, off, or full.
  fxFrost: 'auto', fxEntry: 'auto', fxWipe: 'auto', fxIce: 'auto', fxWet: 'auto', fxFog: 'auto', fxHeat: 'auto', fxNear: 'auto',
  // Window timings, in seconds or as rates.
  // The far view bakes from this many km out; 0 marches every ray in full.
  bake: 25,
  // The upper void's twisters: marched near and cards far by default (Tom, 2026-11-24).
  // The relief march and all cards stay in Dev.
  twMode: 'mixed', cardK: 3, twMix: 60, rimK: 1,
  // The briefing's last fade, and its sun's flare.
  briefFade: 1, briefShake: 1, sunVeil: 4.5, sunStreak: 0.12, sunGhost: 0, sunSpike: 0.4,
  echoLevel: 1, tapLevel: 1, tuneLevel: 1,
  tCrush: 4.8, tWipe: 0.6, wipeSpeed: 1, melt: 0.8, frostBack: 0.2, jolt: 0.8, rushK: 1,
};
// An effect's level: its depth value, none, or full.
const fx = (id: string, v: number) => (TUNE[id] === 'off' ? 0 : TUNE[id] === 'on' ? 1 : v);
const TUNE: typeof TUNE_DEF & Record<string, string | number> = { ...TUNE_DEF };
let sunV = sunDir(TUNE.sunAz, TUNE.sunEl);
// Render rows change the targets, so they resize.
const RESIZE = new Set(['pix', 'march', 'cabin']);
const tune = (id: string, v: string | number) => {
  TUNE[id] = v;
  if (id === 'twMode' && (v === 'cards' || v === 'mixed' || v === 'funnelsMix')) makeCards();
  if (id === 'meter') stepMeter(0);
  if (id === 'sunAz' || id === 'sunEl') sunV = sunDir(TUNE.sunAz, TUNE.sunEl);
  if (RESIZE.has(id) && ready) resize(true);
  if (['sunAz', 'sunEl', 'ms', 'amb', 'bounce', 'haze', 'rays', 'steps', 'twMode', 'rimK', 'cardK', 'twMix'].includes(id)) BK.gen++;
  touch();
};
const cabinOff = () => QS.has('out') || TUNE.cabin === 'off';
const meterOn = () => TUNE.meter !== 'display';
// Each layer's middle; a void's view sits a third of the way down.
const GOTO = DEPTH_STOPS.slice(0, -1).map(({ name, alt }, i) => ({
  value: i ? LAYERS[i - 1].id : 'top', label: `${name} · ${alt} km`,
}));
function goTo(id: string) {
  film?.reset();
  S.crush = S.crushDev = -1;
  S.approach = 1;
  S.alt = DEPTH_STOPS[LAYERS.findIndex(x => x.id === id) + 1].alt;
  S.hull = levelHull();
  S.v = S.shake = 0; S.slideTo = null; S.diving = false; B.strokes.length = 0; snd.cancel();
  S.lum = luma(lightAt(S.alt));
  S.linerK = S.paneK = gasKelvin(S.alt);
  S.damage = S.crackLvl = 0;
  S.walk.fill(0);
  S.soot = 0;
  S.losses.fill(-1);
  S.chipAge = -1;
  meter = alarmAge = 0;
  shortAge = alarmPreview = -1;
  S.peakBar = bar(S.alt);
  const { rail, cheek, slip } = frameBend(S.peakBar, S.peakBar);
  S.folds = [rail, cheek, slip];
  stepMeter(0);
  showDepth(trackPosition(S.alt));
  touch();
}
const slider = (group: string, id: string, label: string, min: number, max: number, step: number) => ({ type: 'slider' as const, group, id: 'gg_' + id, label, min, max, step, value: (TUNE_DEF as Record<string, string | number>)[id] as number, persist: true, onInput: (v: number) => tune(id, v) });
const choice = (group: string, id: string, label: string, options: [string, string][]) => ({ type: 'choice' as const, group, id: 'gg_' + id, label, value: (TUNE_DEF as Record<string, string | number>)[id] as string, persist: true, options: options.map(([value, l]) => ({ value, label: l })), onPick: (v: string) => tune(id, v) });
const flareKeys = ['size', 'veil', 'streak', 'ghost'];
const glint = { size: 1, veil: 0.4, streak: 0.6, ghost: 0.04, ...fxPreset(ID, 'flare'), ...fxStored(ID, 'flare', flareKeys) };
// Use the shared Window seat curtains, with Gas Giant's own controls.
const rush = { ...RUSH, ...fxPreset('window', 'rushfog'), ...fxPreset(ID, 'rushfog'), ...fxStored(ID, 'rushfog', Object.keys(RUSH)) };
// The briefing's telescope.
const scope = scopes(ID, () => touch());
const smoke = { ...SM_FIRE, ...fxPreset(ID, 'smoke'), ...fxStored(ID, 'smoke', Object.keys(SM_FIRE)) };
// An effect that follows the depth, with its off and full.
const depth = (group: string, id: string, label: string) => choice(group, id, label, [['auto', 'By depth'], ['off', 'Off'], ['on', 'Full']]);
// The groups run from the sky inward to the seat, then the costs.
const DEV = [
  { type: 'choice', group: 'Preview', id: 'gg_goto', label: 'Jump to', value: 'top', options: GOTO, onPick: goTo },
  { type: 'button', id: 'gg_playEntry', group: 'Preview', label: 'Entry burn', text: 'Play', onClick: () => { S.entryDev = 1; touch(); } },
  { type: 'button', id: 'gg_playJolt', group: 'Preview', label: 'Fracture jolt', text: 'Play', onClick: () => { S.shake += TUNE.jolt; touch(); } },
  { type: 'button', id: 'gg_playAlarm', group: 'Preview', label: 'Master alarm', text: 'Play', onClick: () => {
    alarmPreview = 0;
    snd.masterAlarm();
    touch();
  } },
  { type: 'button', id: 'gg_playCrush', group: 'Preview', label: 'Crush', text: 'Play', onClick: () => { S.crushDev = 0; snd.failure('breach'); touch(); } },
  { type: 'button', id: 'gg_playMeter', group: 'Preview', label: 'Meter break', text: 'Play', onClick: () => { if (meterOn()) trial.dev = 0; touch(); } },
  { type: 'button', id: 'gg_playBrief', group: 'Preview', label: 'Briefing', text: 'Play', onClick: () => toOrbit() },
  { type: 'link', id: 'gg_audio', group: 'Preview', label: 'Sound lab', href: './sound.html', text: 'Open' },
  slider('Briefing', 'briefFade', 'Fade length', 0.25, 5, 0.05),
  slider('Briefing', 'briefShake', 'Camera shake', 0, 4, 0.05),
  slider('Briefing', 'sunVeil', 'Sun glare', 0, 10, 0.05),
  slider('Briefing', 'sunStreak', 'Sun streak', 0, 1, 0.01),
  slider('Briefing', 'sunGhost', 'Sun ghosts', 0, 0.5, 0.005),
  slider('Briefing', 'sunSpike', 'Sun spikes', 0, 3, 0.01),
  slider('Briefing', 'echoLevel', 'Creepy echo', 0, 3, 0.05),
  slider('Briefing', 'tapLevel', 'Synth taps', 0, 3, 0.05),
  slider('Briefing', 'tuneLevel', 'Synth melody', 0, 3, 0.05),
  ...fxRows(BURNIN_FX, TITLES, () => touch()),
  ...scope.rows,
  // Off takes away the whole window: wall, bezel, liner, panes and the pane's weather.
  choice('View', 'cabin', 'Window frame', [['on', 'On'], ['off', 'Off']]),
  slider('View', 'devPitch', 'Pitch (°)', -60, 60, 1),
  slider('View', 'devYaw', 'Yaw (°)', -180, 180, 1),
  slider('View', 'cant', 'Roll (°)', -25, 25, 1),
  slider('Sky', 'sunAz', 'Sun azimuth (°)', -180, 180, 0.1),
  slider('Sky', 'sunEl', 'Sun elevation (°)', 2, 60, 1),
  slider('Sky', 'expo', 'Exposure', 0.25, 4, 0.01),
  slider('Sky', 'gainMax', 'Eye gain cap', 1, 30, 0.5),
  slider('Sky', 'flash', 'Lightning', 0, 3, 0.01),
  ...moduleRows('flare', glint, () => touch(), { only: flareKeys }),
  slider('Clouds', 'ms', 'Light into cloud', 0, 1.2, 0.01),
  slider('Clouds', 'amb', 'Ambient from above', 0, 3, 0.01),
  slider('Clouds', 'bounce', 'Floor bounce', 0, 1.5, 0.01),
  slider('Clouds', 'haze', 'Haze reach', 0.2, 4, 0.01),
  slider('Clouds', 'rays', 'God rays', 0, 4, 0.01),
  choice('Twisters', 'twMode', 'Draw as', [['live', 'Live march'], ['cards', 'Flipbook cards'], ['mixed', 'Marched near, cards far'], ['funnels', 'Ceiling funnels'], ['funnelsMix', 'Funnels near, cards far']]),
  slider('Twisters', 'twMix', 'Near within, km', 0, 400, 5),
  slider('Twisters', 'cardK', 'Card light', 0, 12, 0.1),
  slider('Twisters', 'rimK', 'Funnel rim', 0, 3, 0.05),
  slider('Cabin light', 'gi', 'Indirect light', 0, 3, 0.01),
  slider('Cabin light', 'reflection', 'Glass reflection', 0, 3, 0.01),
  choice('Cabin light', 'slitSide', 'Rear slit', [['left', 'Left'], ['centre', 'Centre'], ['right', 'Right']]),
  slider('Cabin light', 'slitLight', 'Slit brightness', 0, 3, 0.01),
  slider('Cabin light', 'slitAngle', 'Slit angle (°)', -90, 90, 1),
  slider('Cabin light', 'slitWidth', 'Slit width (mm)', 5, 80, 1),
  slider('Cabin light', 'slitOffset', 'Slit height (cm)', -20, 20, 0.1),
  depth('Rain on the glass', 'fxWet', 'Rain and drops'),
  slider('Rain on the glass', 'wet', 'Drop strength', 0, 2, 0.01),
  slider('Rain on the glass', 'dropScale', 'Drop scale', 0.24, 1, 0.01),
  slider('Rain on the glass', 'rainRate', 'Rain rate', 0, 120, 1),
  slider('Rain on the glass', 'sprayRate', 'Spray rate', 0, 900, 5),
  slider('Rain on the glass', 'crosswind', 'Crosswind', -1, 1, 0.01),
  slider('Rain on the glass', 'slipstream', 'Vertical airflow', 0, 2, 0.01),
  depth('Fog on the glass', 'fxFog', 'Pane fog'),
  slider('Fog on the glass', 'fogK', 'Pane mist', 0, 2, 0.01),
  depth('Fog on the glass', 'fxFrost', 'Seal condensation'),
  slider('Fog on the glass', 'frostBack', 'Condensation rate', 0.05, 1, 0.01),
  slider('Fog on the glass', 'melt', 'Clearing rate', 0.1, 3, 0.05),
  depth('Fog on the glass', 'fxIce', 'White deck dew'),
  depth('Fog on the glass', 'fxWipe', 'Wipes'),
  slider('Fog on the glass', 'tWipe', 'Wipe rise (s)', 0.1, 3, 0.05),
  slider('Fog on the glass', 'wipeSpeed', 'Wipe speed', 0.2, 3, 0.05),
  depth('Near fog', 'fxNear', 'Near fog'),
  slider('Near fog', 'near', 'Fog density', 0, 2, 0.01),
  slider('Near fog', 'rushK', 'Fog speed', 0.2, 3, 0.05),
  ...moduleRows('rushfog', rush, () => touch()),
  depth('Entry and heat', 'fxEntry', 'Entry glow'),
  depth('Entry and heat', 'fxHeat', 'Heat shimmer'),
  choice('Pressure', 'cracks', 'Cracks', [['depth', 'By depth'], ['off', 'Off'], ['full', 'Full']]),
  slider('Pressure', 'crackStart', 'First crack (km down)', 5, 560, 5),
  slider('Pressure', 'jolt', 'Fracture jolt', 0, 3, 0.05),
  slider('Pressure', 'tCrush', 'Crush (s)', 0.5, 8, 0.1),
  ...moduleRows('smoke', smoke, () => touch()),
  choice('Instrument', 'meter', 'Pressure meter', [['display', 'Display'], ['blades', 'Blades'], ['shafts', 'Shafts']]),
  slider('Instrument', 'meterTurn', 'Turn further to the meter (°)', -20, 20, 1),
  choice('Render', 'pix', 'Pixels', [['auto', 'Auto'], ['native', 'Native']]),
  choice('Render', 'march', 'Clouds', [['half', 'Half size'], ['full', 'Full size']]),
  choice('Render', 'steps', 'Steps', [['1', '1x'], ['1.5', '1.5x'], ['2', '2x']]),
  slider('Render', 'bake', 'Bake past, km (0 off)', 0, 200, 5),
];

/* ---------- bar ---------- */
const HOLD_MS = 260;
let keyAt: number | null = null, slideAt = -1e9;
// After the storm shuts, one line asks for the next dive.
let asked = false;
function askAgain() {
  const touchScreen = matchMedia('(pointer: coarse)').matches;
  // The keycap stands between the words. The line waits for a press.
  nudge('again', touchScreen ? 'Press Sink to continue diving' : 'to continue diving', { box: 'fade', when: 'event', once: false, holdMs: 60000,
    glyph: touchScreen ? null : `<span>Press</span><span class="sg-input">${inputHTML('space', false)}</span>` }).show();
}
// Back to Orbit, where the splash screen stands.
function toOrbit() {
  brief.show(false);
  film?.reset();
  S.diving = false;
  keyAt = null;
  S.approach = 0;
  S.alt = ALT_TOP;
  S.v = 0;
  S.crush = S.crushDev = -1;
  S.slideTo = null;
  S.yaw = 0;
  S.pitch = 0;
  S.lean = S.leanT = 0;
  B.strokes.length = 0;
  snd.cancel();
  showDepth(0);
  saveSpot();
  touch();
}
const ui = initPage({ id: ID, bar: {
  actions: [{ verb: 'dive', label: 'Sink', key: 'Space', hold: true, onDown: press, onUp: release }],
  slider: { label: 'Depth', min: 0, max: lastStop, step: 0.001, value: trackPosition(S.alt), onInput: v => {
    if (S.crush >= 0 || (brief.at() >= 0 && !brief.splash())) { showDepth(trackPosition(S.alt)); return; }
    const i = Math.round(v);
    S.approach = 1;
    S.slideTo = DEPTH_STOPS[i].alt;
    slideAt = performance.now();
    showDepth(i);
    touch();
  } },
  // Detail replaces the site's Quality row, as in Star Chart.
  quality: false,
  performance: [{
    type: 'choice', id: 'look', label: 'Look', value: 'lively', persist: true,
    hint: 'Film blends frames and adds grain at 30 fps. WebGPU also adds shutter blur.',
    options: [{ value: 'lively', label: 'Lively' }, { value: 'film', label: 'Film' }],
    onPick: setLook,
  }, {
    type: 'choice', id: 'detail', label: 'Detail', value: quality() === 'high' ? 'high' : 'std', persist: true,
    hint: 'The clouds and the pixels, all at once.',
    options: [{ value: 'low', label: 'Low' }, { value: 'std', label: 'Standard' }, { value: 'high', label: 'High' }],
    onPick: () => {
      // A pick wins over sizes pinned in the Dev sheet.
      for (const id of ['pix', 'march', 'steps'] as const) if (TUNE[id] !== TUNE_DEF[id]) ui.setting?.('gg_' + id)?.set(TUNE_DEF[id], true);
      climb.reset();
      D.reset();
      touch();
    },
  }],
  dev: [...DEV, ...filmRows(() => film, ID, () => touch())] as SettingRow[],
  reset: toOrbit,
  keys: [['click', 'sink'], ['hold', 'speed up'], ['drag', 'look'], ['scroll', 'lean'], ['space', 'sink']],
  help: [
    ['click', 'Press Sink to skip the intro, and to start descending at 0.85×. After the intro, press the view too.'],
    ['hold', 'Hold to speed up to 1.35×. Let go to keep sinking at 0.85×.'],
    ['drag', 'Drag to look round'],
    ['scroll', 'Scroll to lean to the glass, or back into the seat'],
    ['space', 'Press Space to sink or hold it to speed up. Use Depth to jump between layers.'],
  ],
} });
// Signal draws the range twice: in the bar and in Settings on a narrow stage.
const depthInputs = '.sg-main .sg-slider input, .sg-slider.sg-row--main input';
document.documentElement.style.setProperty('--gg-intervals', String(lastStop));
let shownStop = -1;
function showDepth(position: number) {
  ui.slider?.set(position);
  const i = position === lastStop ? lastStop : Math.min(lastStop - 1, Math.round(position));
  if (i === shownStop) return;
  const inputs = document.querySelectorAll<HTMLInputElement>(depthInputs);
  if (!inputs.length) return;
  shownStop = i;
  for (const input of inputs) {
    input.setAttribute('aria-valuetext', DEPTH_STOPS[i].name);
    input.title = DEPTH_STOPS[i].name;
  }
}
// The fine step is for following the capsule. Keys select whole layers.
window.addEventListener('keydown', e => {
  if (!(e.target instanceof HTMLInputElement) || !e.target.matches(depthInputs)) return;
  const up = ['ArrowRight', 'ArrowUp', 'PageUp'].includes(e.key);
  if (!up && !['ArrowLeft', 'ArrowDown', 'PageDown'].includes(e.key)) return;
  e.preventDefault();
  const v = e.target.valueAsNumber;
  ui.slider?.set(clamp(up ? Math.floor(v) + 1 : Math.ceil(v) - 1, 0, lastStop), true);
}, true);
// Saved dev values hold from the last visit.
for (const id of Object.keys(TUNE_DEF)) { const v = ui.setting?.('gg_' + id)?.value; if (v != null && typeof v === typeof (TUNE_DEF as Record<string, string | number>)[id]) TUNE[id] = v as string | number; }
sunV = sunDir(TUNE.sunAz, TUNE.sunEl);
const introDone = playIntro({ ready: pageReady() });
// The briefing's first shot stands under the intro and starts when it clears.
const brief = makeBrief(() => frozen);
if (QA) Object.assign(globalThis.__gg, { brief, sound, playScore, CUTS, WORDS, MUSIC, FRAME, HAZE, scope, setLook, film: () => film });
let scoped = false;
const kit = audioKit({ sleepMs: 1500, noiseSeconds: 6, keys: new Set([' ']) });
const mix = readMix();
const snd = diveSound(kit, mix);
if (sound.on && S.approach === 0) kit.wake();
addEventListener('storage', e => {
  if (e.key === MIX_KEY) { Object.assign(mix, readMix()); snd.tunePod(); }
});

/* ---------- GL ---------- */
let canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
stage.prepend(canvas);
const watch = loadWatch(ID, canvas);
let gl: WebGL2RenderingContext;
let gpu: Awaited<ReturnType<typeof startGPU>> = null;
let ready = false, gpuCards = false;
let P: ProgSet = null as unknown as ProgSet, vao: WebGLVertexArrayObject | null = null, T = {} as Targets, bloom: ReturnType<typeof bloomChain> = null as unknown as ReturnType<typeof bloomChain>, lut: WebGLTexture | null = null, swirl: Target | null = null, wall: WebGLTexture | null = null;
let vol: WebGLTexture | null = null, funnel: WebGLTexture | null = null, bank: WebGLTexture | null = null;
let shelf: WebGLTexture | null = null;
let belts: Target;
// The first approach starts the distant cards.
let cards: Awaited<ReturnType<typeof bakeCards>> | null = null, cardsJob: Promise<void> | null = null;
// The march settles over frames: each frame blends into the last one.
// Thin and far things then read whole instead of boiling into grain.
// The history is full size; the march shifts its rays a sub-pixel each frame, so detail builds up.
// Eight sub-pixel shifts in the march's own pixels, Halton 2 and 3.
const halton = (i: number, b: number) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };
const JIT: Vec2[] = Array.from({ length: 8 }, (_, i) => [halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5]);
// The far view's bake: a cube map round the eye, marched from the near reach out.
// It builds in strips over a few frames once the eye hangs still, and again when the eye moves.
// Each strip averages a few jittered passes, so the bake holds no grain.
// Each frame draws one strip, including the first build after a stop.
const BK_STRIP = 112, BK_PASS = 2;
// Cube faces as GL samples them: the major axis, then the s and t axes.
const FACES: [Vec3, Vec3, Vec3][] = [
  [[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[-1, 0, 0], [0, 0, 1], [0, -1, 0]],
  [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, -1]],
  [[0, 0, 1], [1, 0, 0], [0, -1, 0]], [[0, 0, -1], [-1, 0, 0], [0, -1, 0]],
];
function cubeTex(n: number, fmt: number) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, t);
  gl.texStorage2D(gl.TEXTURE_CUBE_MAP, 1, fmt, n, n);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_CUBE_MAP, k, v);
  return t;
}
// Runs a few strips of the bake with the march program M, its uniforms already set for this frame.
function bakeStrips(M: Prog, f: Frame) {
  const N = BK.N;
  gl.bindFramebuffer(gl.FRAMEBUFFER, BK.fb);
  gl.viewport(0, 0, N, N);
  gl.enable(gl.SCISSOR_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE);
  gl.blendColor(0, 0, 0, 1 / BK_PASS);
  // The bake must not read itself.
  for (const unit of [6, 7, 9, 10]) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_CUBE_MAP, BK.dummy); }
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  for (const strip of f.strips) {
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + strip.face, BK.bTex, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_CUBE_MAP_POSITIVE_X + strip.face, BK.bTexD, 0);
    if (strip.clear) {
      gl.scissor(0, 0, N, N);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.scissor(0, strip.y, N, strip.height);
    valuesGL(M, strip.values);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.disable(gl.BLEND);
  gl.disable(gl.SCISSOR_TEST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  if (f.swap) {
    // The new bake goes to the front; a rolling one cross-fades from the old.
    [BK.tex, BK.bTex] = [BK.bTex, BK.tex];
    [BK.texD, BK.bTexD] = [BK.bTexD, BK.texD];
  }
}
// The last frame's view, for how much new march to take.
const lastView = { fwd: [0, 0, -1], right: [1, 0, 0], up: [0, 1, 0], alt: 0, fresh: true };
const twA = new Float32Array(TW_MAX * 4), twB = new Float32Array(TW_MAX * 4), twC = new Float32Array(TW_MAX * 4);
let W = 1, H = 1, cssW = 1, cssH = 1;
const D = detail({ maxDpr: 1.5, budget: 2.4e6, steps: 3, settle: 2, onChange: () => resize(true) });
const climb = makeClimb(D);
// Settings > Detail. Low starts two rungs down the slow-frame ladder.
const picked = () => BENCH ? 'std' : ui.setting?.('detail')?.value;
const rungNow = () => Math.min(3, D.rung + (picked() === 'low' ? 2 : 0));
const levelNow = () => Math.max(0, (picked() === 'high' ? 2 : 1) - rungNow());
const flash = new Float32Array(16), bandFlash = new Float32Array(16);
// The eye and the globe's share of the last frame, for the storms in the bands.
let globeEye: Vec3 = [0, ALT_TOP, 0], globeShare = 0, bandView: BandView | undefined, stormy = true;
const link: Record<string, number> = {};

// The march's size and steps by quality and the slow-frame rung.
function marchCut() {
  const r = rungNow();
  // The dev sheet can pin the clouds at full size and scale the steps.
  // Bound the ray count on high-DPI displays independently of the sharp pane.
  const budget = levelNow() >= 2 ? Math.min(0.7, Math.sqrt(720000 / (W * H))) : Math.min(0.5, Math.sqrt(360000 / (W * H)));
  const scale = TUNE.march === 'full' ? 1 : r >= 2 ? Math.min(0.34, budget) : budget;
  // Low marches smaller again on the move; the history sharpens it at rest.
  const travelScale = scale === 1 ? 1 : picked() === 'low' ? 0.7 : Math.min(1, 0.7 * budget / scale);
  const steps = (r >= 3 ? 96 : levelNow() >= 2 ? 190 : 150) * Number(TUNE.steps);
  return { scale, travelScale, steps, fine: r >= 3 && TUNE.march !== 'full' ? 0 : 1 };
}

// The march programs by zone; the deeper ones link after the first frame.
const MZ: Record<Zone, Prog | null> = { tops: null, top: null, mid: null, deep: null };
// Links the other zones in the background, nearest first, one at a time.
async function linkRest() {
  const order = { tops: ['top', 'mid', 'deep'], top: ['tops', 'mid', 'deep'], mid: ['top', 'tops', 'deep'], deep: ['mid', 'top', 'tops'] }[zoneFor(S.alt)] as Zone[];
  for (const z of order) {
    if (MZ[z]) continue;
    await idle(2000);
    if (gl.isContextLost()) return;
    const a = performance.now();
    MZ[z] = (await linked(gl, { m: program(gl, TRI_VS, pruneGLSL(marchFS(z))) })).m;
    link['march_' + z] = Math.round(performance.now() - a);
  }
  watch.step('zones');
}

async function setup() {
  const start = performance.now();
  watch.step('link');
  // Keep the GL canvas unclaimed until the WebGPU start succeeds.
  const candidate = canvas.cloneNode(false) as HTMLCanvasElement;
  const recovery = QS.has('recoverGL');
  if (recovery) {
    // Consume the device-loss retry. A normal reload tries WebGPU again.
    const url = new URL(location.href);
    url.searchParams.delete('recoverGL');
    history.replaceState(history.state, '', url);
  }
  gpu = await startGPU(candidate, BENCH || QS.has('legacy') || recovery);
  if (gpu) {
    film = gpu.film;
    canvas.replaceWith(candidate);
    canvas = candidate;
  }
  const backend = canvas.dataset.backend = gpu ? 'webgpu' : 'webgl2';
  if (QA) Object.assign(globalThis.__gg, { backend, tune, BK, link,
    detail: () => ({ rung: rungNow(), width: W, height: H, scale: marchCut().scale }) });
  if (gpu) {
    const { device } = gpu;
    link.all = Math.round(performance.now() - start);
    device.addEventListener('uncapturederror', e => console.error(e.error.message));
    addEventListener('pagehide', e => { if (!e.persisted) gpu?.dispose(); });
    void device.lost.then(info => {
      if (info.reason === 'destroyed') return;
      ready = false;
      halt();
      saveSpot();
      const url = new URL(location.href);
      url.searchParams.delete('gpu');
      url.searchParams.set('recoverGL', '');
      url.searchParams.delete('alt');
      location.replace(url);
    });
    if (QA) globalThis.__gg.gpuBench = async n => {
      benchHold = true;
      halt();
      try {
        await device.queue.onSubmittedWorkDone();
        const t = performance.now();
        for (let i = 0; i < n; i++) {
          render(1 / 60);
          await device.queue.onSubmittedWorkDone();
        }
        return (performance.now() - t) / n;
      } finally { benchHold = false; wake(); }
    };
    return;
  }
  gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' }) as WebGL2RenderingContext;
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new Error('no float targets');
  film = makeFilm(gl, { toy: ID, look: null });
  gl.getExtension('OES_texture_float_linear');
  vao = gl.createVertexArray();
  port = makePort(gl);
  const t0 = performance.now();
  // Only the march zone the eye starts in links before the first frame.
  const zone = zoneFor(S.alt);
  const src = {
    bank: BANK_FS, shelf: SHELF_FS, port: PORT_FS, light: LIGHT_FS,
    bake: BAKE_FS, belts: BELTS_FS, funnel: FUNNEL_FS, swirl: SWIRL_FS, wall: WALL_FS, hist: HIST_FS, map: MAP_FS, march: marchFS(zone), comp: COMPOSITE_FS, bok: BOKEH_FS, cabin: CABIN_FS, fin: FINAL_FS,
  };
  const set: ProgSet = {};
  for (const [k, fs] of Object.entries(src)) set[k] = program(gl, TRI_VS, pruneGLSL(fs));
  // ?qa links one at a time, to time each pass.
  if (QA) {
    for (const [k, p] of Object.entries(set)) { const a = performance.now(); await linked(gl, { [k]: p }); link[k] = Math.round(performance.now() - a); }
    P = set;
  } else P = await linked(gl, set);
  port.finish();
  slitTexture = (await slitMask(gl)).far.tex;
  transfer = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, transfer);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, GI_W, GI_H, 0, gl.RGBA, gl.UNSIGNED_BYTE, cabinTransfer());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  link.all = Math.round(performance.now() - t0);
  // ?qa: the GL context, the swirl tile and the bake state, for checks.
  if (QA) Object.assign(globalThis.__gg, { gl, tune, swirlTex: () => swirl, BK });
  MZ[zone] = P.march;
  if (QA) globalThis.__gg.bench = bench;
  watch.step('bake');
  vol = bakeVolume(P.bake, 64, 64, 64);
  bank = bakeVolume(P.bank, ...BANK_SIZE, vol);
  shelf = bakeVolume(P.shelf, ...SHELF_SIZE, vol);
  funnel = bakeVolume(P.funnel, 384, 160, 24, vol);
  belts = bakeTile(P.belts, BELT_WIDTH, BELT_WIDTH / 2, true);
  swirl = bakeTile(P.swirl, 1024, 1024, false);
  bakeWall();
  lut = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, lut);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, LUT_N, 1, 0, gl.RGBA, gl.FLOAT, lightTable());
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  T.map = target(gl, 1024, 1024);
  T.portMarch = marchTarget(PORT_W, PORT_H);
  T.portView = target(gl, PORT_W, PORT_H);
  T.portLight = target(gl, 2, 1);
  T.aftLight = target(gl, 2, 1);
  bloom = bloomChain(gl);
}

// Start in the approach to the lid, before the funnels appear.
function stageCards() {
  if (cards || gpuCards || cardsJob) return;
  const target = S.slideTo ?? S.alt;
  if (target < -218 && target > PIT_BASE) return makeCards();
  if (TUNE.twMode === 'live' || TUNE.twMode === 'funnels') return;
  if ((S.alt < 12 && S.alt > BROWN_BASE - 5) || (S.diving && S.alt < 70 && S.alt > BROWN_TOP)
    || (target < 12 && target > BROWN_BASE - 5)) makeCards();
}

function makeCards() {
  if (cards || gpuCards || cardsJob || !ready) return;
  cardsJob = (async () => {
    const data = await loadBook();
    if (gpu) {
      const stats = await gpu.cards(data);
      if (QA) globalThis.__gg.cards = { ...stats, precomputed: !!data };
      gpuCards = true;
    } else {
      const pr: ProgSet = data ? {} : await linked(gl, { bake: program(gl, TRI_VS, CARD_BAKE_FS) });
      gl.bindVertexArray(vao);
      const r = await bakeCards(gl, pr, { raw: true, data, wait: () => new Promise(res => requestAnimationFrame(res)) });
      for (const q of Object.values(pr)) gl.deleteProgram(q.p);
      cards = r;
      if (QA) globalThis.__gg.cards = { fmt: r.fmt, mb: +(r.bytes / 1048576).toFixed(1), bakeMs: Math.round(r.bakeMs), encMs: 0, precomputed: !!data };
    }
    // Only ceiling funnels change the distant cloud density after warmup.
    if (TUNE.twMode === 'funnelsMix') BK.gen++;
    touch();
  })();
}

// Noise tiles everywhere. The cyclone only tiles in angle and radius.
function bakeVolume(pass: Prog, w: number, h: number, depth: number, noise?: WebGLTexture) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_3D, tex);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, w, h, depth, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_WRAP_R, noise ? gl.CLAMP_TO_EDGE : gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.viewport(0, 0, w, h);
  gl.useProgram(pass.p);
  if (noise) {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_3D, noise);
    gl.uniform1i(pass.u.uVol, 0);
  }
  gl.bindVertexArray(vao);
  for (let z = 0; z < depth; z++) {
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, 0, z);
    gl.uniform1f(pass.u.uZ, (z + 0.5) / depth);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(fb);
  return tex;
}

// The planetary atlas wraps only in longitude.
function bakeTile(pass: Prog, w: number, h: number, wrapLongitude: boolean) {
  const tile = target(gl, w, h, { format: gl.RGBA8, mips: true });
  gl.useProgram(pass.p);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_3D, vol);
  gl.uniform1i(pass.u.uVol, 0);
  tri(gl, tile, vao);
  gl.bindTexture(gl.TEXTURE_2D, tile.tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapLongitude ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);
  return tile;
}

// The twisters' unrolled walls: one layer per variety, angle across, height up.
function bakeWall() {
  wall = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, wall);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, WALL_W, WALL_H, WALL_N);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.viewport(0, 0, WALL_W, WALL_H);
  gl.useProgram(P.wall.p);
  gl.bindVertexArray(vao);
  for (let v = 0; v < WALL_N; v++) {
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, wall, 0, v);
    gl.uniform1i(P.wall.u.uV, v);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(fb);
}

function resize(force = false) {
  if (!ready) return;
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  if (!force && w === cssW && h === cssH) return;
  cssW = w; cssH = h;
  // Native pixels skip the budget, for dev work.
  // ?bench draws 1.5 MP on every screen.
  const dpr = BENCH ? Math.sqrt(1.5e6 / (w * h)) : TUNE.pix === 'native' ? (window.devicePixelRatio || 1)
    : pixelRatio(w, h, { maxDpr: 1.5, budget: 2.4e6, low: rungNow() > 0, quality: picked() === 'high' ? 'high' : 'standard' });
  W = Math.max(1, Math.round(w * dpr)); H = Math.max(1, Math.round(h * dpr));
  const m = marchCut();
  const mw = Math.max(1, Math.round(W * m.scale)), mh = Math.max(1, Math.round(H * m.scale));
  lastView.fresh = true;
  if (gpu) {
    gpu.resize(W, H, mw, mh, m.travelScale, levelNow() > 0 ? 5 : 3);
    wake();
    return;
  }
  canvas.width = W; canvas.height = H;
  if (T.marchS && T.marchS !== T.march) { free(gl, T.marchS.cover); free(gl, T.marchS); }
  if (T.march) free(gl, T.march.cover);
  free(gl, T.march); free(gl, T.scene); free(gl, T.cabin); free(gl, T.bok);
  for (const h of T.hist || []) free(gl, h);
  T.march = marchTarget(mw, mh);
  // A dive marches at 0.7 of that size; the history sharpens it once the capsule stops.
  T.marchS = m.travelScale < 1 ? marchTarget(Math.max(1, Math.round(mw * m.travelScale)), Math.max(1, Math.round(mh * m.travelScale))) : T.march;
  T.hist = [target(gl, W, H), target(gl, W, H)];
  T.scene = target(gl, W, H);
  T.cabin = target(gl, W, H);
  // The view through fog on the pane: the scene in discs, at half size.
  T.bok = target(gl, Math.max(1, W >> 1), Math.max(1, H >> 1));
  wake();
}

/* ---------- camera ---------- */
// The capsule holds its own frame; the drag turns the eye in it and moves the head a little.
const DEG = Math.PI / 180;
// How far the seat turns to bring a meter inside the picture's edge. Right is positive.
function meterTurnTo(asp: number, wide: number, seat: number) {
  const right = TUNE.meter === 'shafts';
  const edge = (right ? 0.86 : 0.8) * Math.max(Math.tan(29 * DEG) * asp, Math.tan(25 * DEG));
  const across = Math.atan(edge) / DEG, x = right ? 0.447 : 0.438, z = right ? 0.035 : 0.056;
  let turn = 0;
  // The eye moves against the turn, so the angle needs more than one pass.
  for (let i = 0; i < 5; i++) {
    const eye = -0.16 * wide - 0.0025 * turn;
    turn = right ? clamp(Math.atan2(x - eye, seat + z) / DEG - across - 18 * wide, 0, 34)
      : -clamp(Math.atan2(x + eye, seat + z) / DEG - across + 18 * wide, 0, 34);
  }
  return turn;
}
function basis() {
  // A narrow stage eases the angle and brings the eye forward.
  const wide = cabinOff() ? 0 : smooth(0.6, 1.4, W / H);
  // Keep the eye inside the port as the seat moves inboard.
  const orbit = smooth(36, 260, S.alt);
  // Keep the closest funnel inside the narrow port.
  const voidAim = cabinOff() ? 0 : smooth(6, -6, S.alt) * smooth(BROWN_TOP - 4, BROWN_TOP + 8, S.alt);
  // Clear the upper rim of the port as the opening rises above the probe.
  const riftAim = voidAim * smooth(-3, -17, S.alt) * smooth(BROWN_TOP + 9, -22, S.alt);
  const pit = cycloneTrack(S.alt, frozen);
  const { bank, pitch, yaw, rollRate } = S.hull;
  const reveal = smooth(-249, -271, S.alt);
  // Let the eye travel across the port during capture.
  const drift = frozen ? 0 : 22 * pit.drift;
  const yawC = ((1 - wide) * (11 * orbit + 13 * voidAim) + (6 - 5 * wide) * riftAim
    + reveal * (-18 * wide + drift) + yaw) * DEG + reveal * (pit.heading - 0.03);
  const well = frozen ? 0 : smooth(-218, -250, S.alt) * (1 - reveal);
  const lookDown = frozen ? 0 : 24 * smooth(-320, -383, S.alt) * smooth(-450, -394, S.alt)
    - 8 * smooth(-404, -455, S.alt) * smooth(-495, -455, S.alt);
  const pitchC = (-3 - 10 * (1 - smooth(-60, 160, S.alt)) - 5 * orbit + (9 - 2 * wide) * riftAim - 20 * well - lookDown + pitch) * DEG;
  const ca = Math.cos(yawC), sa = Math.sin(yawC);
  // Capsule axes in the world: X right, Y up, Z back.
  const cb = Math.cos(bank * DEG), sb = Math.sin(bank * DEG);
  const right = [ca, 0, sa];
  const up = [-sa * Math.sin(pitchC), Math.cos(pitchC), ca * Math.sin(pitchC)];
  const X = right.map((x, i) => cb*x + sb*up[i]);
  const Y = up.map((y, i) => cb*y - sb*right[i]);
  const Z = [-sa * Math.cos(pitchC), -Math.sin(pitchC), ca * Math.cos(pitchC)];
  // Leaning in turns the angled view straight out through the port; the aim follows the sway a third of the way.
  const near = S.lean * S.lean * (3 - 2 * S.lean);
  const asp = W / H, seat = 0.215 + 0.19 * smooth(0.46, 0.94, asp) - 0.058 * smooth(1.65, 2.25, asp);
  const turn = S.yaw + (meterOn() && !cabinOff() ? (meterTurnTo(asp, wide, seat) - (TUNE.meter === 'blades' ? TUNE.meterTurn : -TUNE.meterTurn)) * (1 - near) : 0);
  const ly = (turn + 18 * wide * (1 - near) + TUNE.devYaw + S.hx * 1.5) * DEG, lp = (S.pitch - 3 - TUNE.devPitch + S.hy * 1.0) * DEG;
  const cy = Math.cos(ly), sy = Math.sin(ly), cp = Math.cos(lp), sp = Math.sin(lp);
  const look = [cy, 0, -sy, sy * sp, cp, cy * sp, sy * cp, -sp, cy * cp];
  const col = (i: number): Vec3 => [look[i], look[3 + i], look[6 + i]];
  const world = (v: Vec3) => [0, 1, 2].map(k => X[k] * v[0] + Y[k] * v[1] + Z[k] * v[2]);
  // A narrow stage keeps 50 degrees across.
  let ty = Math.tan(29 * DEG), tx = ty * asp;
  if (tx < Math.tan(25 * DEG)) { tx = Math.tan(25 * DEG); ty = tx / asp; }
  if (S.approach === 1 && !cabinOff()) {
    tx *= 1 + near * 0.19;
    ty *= 1 + near * 0.19;
  }
  // The seat carries the observer into a bank a fraction behind the hull.
  const roll = cabinOff() ? 0 : DEG * (TUNE.cant * (1 - near) * (0.68 + 0.32 * wide) - 0.11 * rollRate);
  const cr = Math.cos(roll), sr = Math.sin(roll);
  const r0 = col(0), u0 = col(1), z = col(2);
  const r: Vec3 = [0, 1, 2].map(i => cr * r0[i] + sr * u0[i]) as Vec3;
  const u: Vec3 = [0, 1, 2].map(i => cr * u0[i] - sr * r0[i]) as Vec3;
  const fwd = world([-z[0], -z[1], -z[2]]);
  // The head sways 2 cm with the mouse; leaning in moves it to the port's centre, 2 cm off the wall.
  // In portrait, lean closer until the rings clear the rim.
  const rest = [-0.16 * wide - 0.0025 * turn + 0.0008 * rollRate, 0.009 + 0.002 * S.pitch, seat];
  const eye = [rest[0] * (1 - near) + S.hx * 0.02, rest[1] * (1 - near) + S.hy * 0.015, rest[2] + (0.02 - rest[2]) * near];
  // GLSL takes a mat3 by columns: the look's columns are its axes in capsule space.
  const lookM = new Float32Array([r[0], r[1], r[2], u[0], u[1], u[2], z[0], z[1], z[2]]);
  return { fwd, right: world(r).map(v => v * tx), up: world(u).map(v => v * ty), tan: [tx, ty], eye, lookM, X, Y, Z, pit };
}
// The shutter follows head turns and lean. Use rotation only: the cabin
// travels with the probe, so descent must not smear the instruments.
function filmCamera(b: Pick<ReturnType<typeof basis>, 'right' | 'up' | 'fwd'>): FilmCamera {
  const x = Math.hypot(...b.right), y = Math.hypot(...b.up);
  const [rx, ry, rz] = b.right.map(v => v / x);
  const [ux, uy, uz] = b.up.map(v => v / y);
  const [zx, zy, zz] = b.fwd.map(v => -v);
  // Infinite far plane. WebGPU clips at zero.
  const z = -1;
  return {
    world: [rx,ry,rz,0, ux,uy,uz,0, zx,zy,zz,0, 0,0,0,1],
    view: [rx,ux,zx,0, ry,uy,zy,0, rz,uz,zz,0, 0,0,0,1],
    proj: [1/x,0,0,0, 0,1/y,0,0, 0,0,-1,-1, 0,0,z,0],
    projInv: [x,0,0,0, 0,y,0,0, 0,0,0,1/z, 0,0,-1,-1/z],
    dist: 10,
  };
}
// Where the view's aim meets the deck, for the lightning.
function aimOnDeck(b: ReturnType<typeof basis>): Vec2 {
  const down = Math.max(0.08, -b.fwd[1]);
  const d = Math.min(3000, Math.max(30, (S.alt + 75) / down));
  return [b.fwd[0] * d, b.fwd[2] * d];
}

/* ---------- step ---------- */
let timeK = 1, lastInput = performance.now(), saveT = 0;
let meter = 0, shortAge = -1, alarmPreview = -1, alarmAge = 0;
function step(dt: number, elapsed = dt) {
  const sdt = dt * timeK;
  // The fall: fast through the empty sky, slow in the decks, a glide through the voids.
  const free = 2.4 + 7.5 * smooth(10, 90, S.alt) + 2.6 * (1 - deckAt(S.alt)) * (1 - smooth(-10, 10, S.alt));
  const vMax = diveSpeed(S.alt, free, frozen);
  const boost = mode === 'hold' || (keyAt !== null && performance.now() - keyAt >= HOLD_MS);
  const rate = boost ? 1.35 : 0.85;
  if (S.slideTo != null) {
    const gap = S.slideTo - S.alt;
    // Slow the glide for the final pressure kicks.
    const limit = S.slideTo === ALT_DEEP && gap > -100 ? 10 : 22;
    const want = clamp(gap * 1.6, -limit, limit);
    S.v += (-want - S.v) * (1 - Math.exp(-dt / 0.25));
    if (Math.abs(gap) < 0.05 && performance.now() - slideAt > 400) { S.alt = S.slideTo; S.slideTo = null; S.v = 0; }
  } else {
    const want = S.diving ? vMax * rate : 0;
    S.v += (want - S.v) * (1 - Math.exp(-dt / (S.diving ? 1.1 : 1.0)));
    if (Math.abs(S.v) < 0.002) S.v = 0;
  }
  if (S.approach < 1 && (S.v > 0 || boarding(S.approach))) {
    S.approach = frozen ? 1 : advanceApproach(S.approach, dt, S.v / vMax);
    // The camera arrives at a stationary capsule.
    if (S.approach === 1 && !frozen) S.v = 0;
  }
  brief.show(ready && S.approach === 0 && !S.diving && S.v === 0 && S.slideTo == null);
  if (doors.hidden === (brief.splash() && !brief.wait)) doors.hidden = !doors.hidden;
  const previousAlt = S.alt;
  const next = S.approach < 1 ? ALT_TOP : clamp(S.alt - S.v * dt, ALT_DEEP, ALT_TOP);
  // A zone whose program has not linked yet holds the capsule at its edge.
  if (gpu || MZ[zoneFor(next)] || !ready) S.alt = next;
  else S.v = 0;
  if (S.alt <= ALT_DEEP && S.v > 0) S.v = 0;
  stepHull(S.hull, S.alt, S.v, dt, frozen);
  if (S.slideTo == null) showDepth(trackPosition(S.alt));
  saveT += dt;
  if (saveT > 2 && S.v !== 0) { saveT = 0; saveSpot(); }
  // Keep the broad belts slow even from orbit.
  const k = 1.5 + 6 * smooth(-20, 120, S.alt);
  S.tMap += sdt * k * (frozen && !S.diving && !S.v ? 0 : 1);
  S.tC += sdt * (frozen && !S.diving ? 0 : 1);
  // The eye adapts slowly, and never fully.
  const lum = luma(lightAt(S.alt));
  S.lum += (lum - S.lum) * (1 - Math.exp(-dt / 2.0));
  // Load rises quickly at a cloud edge and settles more slowly.
  const load = S.approach < 1 || S.crush >= 0 ? 0 : airLoad(S.alt, S.v);
  const sh = frozen ? 0 : load;
  S.shake += (sh - S.shake) * (1 - Math.exp(-dt / (sh > S.shake ? 0.09 : 0.3)));
  // The wipes: veils rush up the glass in the air, faster with the fall.
  const inAir = smooth(40, 10, S.alt) * (1 - smooth(-100, -130, S.alt));
  const wp = inAir * (0.3 + 0.6 * clamp(S.v / 6, 0, 1)) * (frozen ? 0.4 : 1);
  S.wipe += (wp - S.wipe) * (1 - Math.exp(-dt / TUNE.tWipe));
  S.tWipe += sdt * (frozen ? 0 : 0.08 + 0.45 * clamp(S.v / 5, 0, 1)) * TUNE.wipeSpeed;
  S.tGlass += sdt * (frozen ? 0 : 1);
  const heat = entryHeat();
  S.soot = entryChar(S.soot, S.alt, heat, dt);
  // The laminate lags the gas. The thin exposed film responds to entry first.
  S.paneK += (gasKelvin(S.alt) + 480 * heat - S.paneK) * (1 - Math.exp(-dt / 4));
  S.linerK += (S.paneK - S.linerK) * (1 - Math.exp(-dt / 8));
  S.melt = S.alt > 245 && !S.diving ? Math.max(0, S.melt - dt * TUNE.frostBack) : Math.min(1, S.melt + heat * dt * TUNE.melt);
  // The head eases toward its targets, so moves feel bodily.
  const kh = 1 - Math.exp(-dt / 0.25);
  S.hx += (S.thx - S.hx) * kh; S.hy += (S.thy - S.hy) * kh;
  S.lean += (S.leanT - S.lean) * (1 - Math.exp(-dt / 0.35));
  if (Math.abs(S.leanT - S.lean) < 1e-4) S.lean = S.leanT;
  // The flow reverses when the Depth slider lifts the capsule.
  if (!frozen) S.wispY += sdt * (1.5 + 22 * clamp(S.v / 5, -1, 1)) * TUNE.rushK;
  // Unloading relaxes the bow but cannot heal the laminate.
  const stress = stressAt(S.alt);
  const pressure = bar(S.alt);
  const loading = S.v > 0 && S.approach === 1 && !cabinOff() && S.crush < 0;
  // Start each groan just before its joint yields.
  if (loading && S.peakBar < 545 && pressure >= 545) snd.strain(false);
  if (loading && S.peakBar < 660 && pressure >= 660) snd.strain(true);
  if (loading && S.peakBar < 758 && pressure >= 758) snd.failure('rail');
  if (loading && S.peakBar < 861 && pressure >= 861) snd.failure('cheek');
  if (loading && !frozen) {
    for (const threshold of [665, 770, 870, 917]) {
      if (S.peakBar < threshold && pressure >= threshold) S.shake += TUNE.jolt * (threshold < 770 ? 0.5 : 1.6);
    }
  }
  S.peakBar = S.alt >= ALT_TOP ? 0 : Math.max(S.peakBar, pressure);
  // A joint gives most of its fold at once, then creaks shut.
  const joints = frameBend(pressure, S.peakBar);
  S.folds = [joints.rail, joints.cheek, joints.slip].map((to, i) => {
    const at = S.folds[i];
    return to ? at + (1 - at) * (1 - Math.exp(-dt / (at < 0.7 ? 0.045 : 1.1))) : 0;
  });
  let lvl = -S.alt >= TUNE.crackStart ? 1 : 0;
  while (lvl > 0 && lvl <= BREAKS.length && stress >= BREAKS[lvl - 1]) lvl++;
  const runTime = 0.42 - 0.28 * stress;
  if (S.alt >= ALT_TOP) S.damage = S.crackLvl = 0;
  if (lvl > S.crackLvl) {
    if (loading && TUNE.cracks === 'depth') snd.split(lvl, runTime);
    if (!frozen && TUNE.cracks === 'depth' && S.v > 0) S.shake += TUNE.jolt * (0.22 + 0.78 * stress);
    S.crackLvl = lvl;
  }
  // A depth jump restores the earlier splits without replaying them.
  S.damage = frozen || (S.v === 0 && Number.isInteger(S.damage)) ? S.crackLvl
    : Math.min(S.crackLvl, Math.max(S.damage, S.crackLvl - 1) + dt / runTime);
  // Release the arrested part of a split in a later gap between decks.
  for (let i=0; i<walks.length; i++) {
    const run = walks[i];
    if (S.alt >= ALT_TOP) {
      if (S.walk[i]) run.depth = run.from + Math.random()*run.span;
      S.walk[i] = 0;
    } else if (S.walk[i] < 1 && S.damage >= run.step && -S.alt >= run.depth) {
      if (S.walk[i] === 0 && loading && TUNE.cracks === 'depth') snd.walk(run.step, i, run.duration);
      S.walk[i] = frozen || (!loading && !S.walk[i]) ? 1 : Math.min(1, S.walk[i] + elapsed/run.duration);
    }
  }
  if (S.crush < 0 && S.alt <= ALT_DEEP + 0.01) {
    if (!cabinOff()) snd.failure('breach');
    if (!frozen && !cabinOff()) S.shake += 4.2 * TUNE.jolt;
    S.crush = 0;
    S.slideTo = null; S.diving = false; S.v = 0;
    lastView.fresh = true;
  }
  if (S.crush >= 0) {
    const before = crushView(S.crush);
    S.crush += dt / Math.max(frozen ? 3.8 : 0.5, TUNE.tCrush);
    const after = crushView(S.crush);
    if (!before.silent && after.silent) snd.hide(true);
    if (!before.orbit && after.orbit) {
      film?.reset();
      S.approach = 0; S.alt = ALT_TOP; S.lum = luma(lightAt(S.alt)); S.melt = 0;
      S.yaw = S.pitch = S.lean = S.leanT = 0;
      S.peakBar = S.crackLvl = S.damage = 0; S.linerK = S.paneK = gasKelvin(ALT_TOP);
      B.strokes.length = 0; snd.cancel(); showDepth(0); saveSpot();
      brief.lose(); asked = false;
    }
    if (S.crush >= 1) S.crush = -1;
  }
  // Dev previews run on their own clocks and leave the dive alone.
  if (S.crushDev >= 0) { S.crushDev += dt / TUNE.tCrush; if (S.crushDev >= 1) S.crushDev = -1; }
  if (brief.over() && !asked) { asked = true; askAgain(); }
  S.entryDev = Math.max(0, S.entryDev - dt / 4);
  const b = basis();
  const liveFall = S.v>0 && S.diving && S.slideTo==null && !cabinOff();
  if (!liveFall || frozen) S.chipAge = -1;
  else {
    if (S.chipAge>=0) S.chipAge += dt;
    for (const at of SHEDDING) {
      if (previousAlt>at && S.alt<=at) {
        S.chipAt = at;
        S.chipAge = (at-S.alt)/S.v;
      }
    }
  }
  for (let i=0; i<LOSSES.length; i++) {
    const at = LOSSES[i];
    if (S.alt > at) S.losses[i] = -1;
    else if (previousAlt > at && liveFall) {
      S.losses[i] = Math.min(dt,(at-S.alt)/S.v);
      const eye = stormPosition(at,frozen);
      const delta = companion(i,at,frozen).map((x,j)=>x-eye[j]);
      const km = Math.hypot(...delta);
      const pan = delta.reduce((sum,v,j) => sum+v*b.X[j],0)/km;
      snd.thunder(km, [0.42,0.54,1.12][i], pan, { take: i===2 ? 'split' : 'clap' });
    } else if (S.losses[i]>=0) S.losses[i] += dt;
  }
  const bearing: Vec2 = S.alt > 0 ? aimOnDeck(b) : [-b.Z[0], -b.Z[2]];
  stepBolts(B, dt, { alt: S.alt, aim: bearing, soft: frozen, live: timeK > 0 && TUNE.flash > 0 && globeShare < 1, deck: deckAt(S.alt) });
  stepBands(B, dt, { cam: globeEye, sun: sunV as Vec3, t: S.tC, soft: frozen,
    live: timeK > 0 && TUNE.flash > 0 && globeShare > 0 && stormy, view: bandView });
  for (const hd of B.heard.splice(0)) {
    if (S.crush >= 0) continue;
    const side = hd.pos[0] * b.X[0] + (hd.pos[1] - S.alt) * b.X[1] + hd.pos[2] * b.X[2];
    snd.thunder(hd.distance, hd.level, clamp(side / hd.distance, -1, 1), { returning: hd.returning, wall: hd.wall });
  }
  // Air loads the hull during entry, then buffets it in clouds.
  const speed = S.approach < 1 ? 0 : Math.abs(S.v);
  const inCabin = S.approach === 1 && !cabinOff() && S.crush < 0;
  alarmAge = meter >= 3 && meter < 4 ? alarmAge + elapsed : 0;
  const nextMeter = meterState(S.alt, alarmAge, meter);
  if (loading && nextMeter > meter && nextMeter <= 2) snd.prewarn(nextMeter);
  if (loading && previousAlt > -390 && S.alt <= -390) snd.prewarn(3);
  if (inCabin && nextMeter >= 3 && nextMeter < 4 && meter < 3) snd.masterAlarm();
  if (alarmPreview >= 0) {
    const before = alarmPreview;
    alarmPreview += elapsed;
    if (alarmPreview >= DISPLAY_SHORT + 2.5 || !inCabin || S.diving || S.slideTo != null) alarmPreview = -1;
    if (before < DISPLAY_SHORT && alarmPreview >= DISPLAY_SHORT) snd.shortCircuit();
  }
  if (alarmPreview < 0 && (!inCabin || nextMeter < 3 || nextMeter >= 4)) snd.silenceAlarm();
  if (nextMeter < 4) shortAge = -1;
  else if (meter >= 3 && meter < 4 && inCabin) {
    shortAge = 0;
    snd.shortCircuit();
  }
  else if (shortAge >= 0) shortAge += dt;
  meter = nextMeter;
  const turning = meterOn() && stepMeter(dt);
  const orbit = (1 - 0.55 * smooth(0.35, 1, S.approach)) * smooth(40, ALT_TOP, S.alt);
  if (!crushView(S.crush).silent) snd.update(speed, depthOf(S.alt), inCabin ? load : 0, inCabin ? (frozen ? load : S.shake) : 0,
    undefined, S.alt, orbit);
  // The track outlasts the briefing. It fades as the pod starts down.
  const above = S.approach < 1 || S.alt >= ALT_TOP;
  snd.score(!above ? -1 : brief.at() >= 0 ? brief.at() : Infinity, brief.wait || brief.splash(), { echo: +TUNE.echoLevel, tap: +TUNE.tapLevel, tune: +TUNE.tuneLevel });
  return turning || brief.playing() || alarmPreview >= 0 || (meter >= 3 && meter < 4) || (shortAge >= 0 && shortAge < 2.1)
    || S.walk.some(x => x > 0 && x < 1) || S.folds.some(x => x > 0 && x < 0.995) || S.diving || S.v !== 0 || boarding(S.approach) || S.slideTo != null || busyBolts(B) || S.shake > 0.01 || S.crush >= 0 || S.crushDev >= 0 || S.entryDev > 0 || !!BK.job
    || Math.abs(S.thx - S.hx) + Math.abs(S.thy - S.hy) > 0.002 || S.lean !== S.leanT;
}

// Compression peaks below orbit, before the shield cools.
const entryHeat = () => S.approach < 1 ? 0 : smooth(215, 175, S.alt) * smooth(87, 131, S.alt)
  * smooth(2, 6.4, S.v);
// The outer laminate crazes before the pressure window fails.
const stressAt = (h: number) => Math.pow(clamp((-TUNE.crackStart - h) / (-TUNE.crackStart - ALT_DEEP), 0, 1), 1.2);
// The sill split extends in Brown. The rail cracks in Water.
const BREAKS = [0.034, 0.075, 0.155, 0.296, 0.44, 0.593, 0.724, 0.837, 0.922, 0.971, 0.992];
const walks = [[1,35,15,0.92],[3,168,47,1.33],[5,266,34,1.04],[7,505,22,1.19]]
  .map(([step,from,span,duration]) => ({ step, from, span, duration, depth: from + Math.random()*span }));
// The eye's gain: it opens as the light fails, up to 8 times.
const gainAt = (lum: number) => clamp(Math.pow(Math.max(lum, 1e-7), -0.5), 1, TUNE.gainMax);
// How deep in a deck the eye is: 0 in the air and the voids, 1 inside cloud.
// Light crosses the boundaries from the water deck through Indigo over
// several kilometres. Keep the shorter response for wind, rain and speed.
function bump(a: number, b: number, x: number, optical: boolean) {
  const wide = (edge: number) => optical && edge <= WATER_BASE && edge >= PIT_BASE;
  const enter = wide(a) ? smooth(a - 7, a + 7, x) : smooth(a - 1, a + 2, x);
  const leave = wide(b) ? smooth(b - 7, b + 7, x) : smooth(b - 2, b + 1, x);
  return enter * (1 - leave);
}
// Decks and the veil count whole; sheets count in part.
const DECK_K: Record<string, number> = { deck: 1, haze: 1, sheets: 0.4 };
const deckAt = (h: number, optical = false) => Math.min(1, LAYERS.reduce((a, l) => a + (DECK_K[l.kind] || 0) * bump(l.bot + (l.id === 'ammonia' ? 2 : 0), l.top, h, optical), 0));

/* ---------- render ---------- */
// ?qa: __gg.bench(n) renders n frames and waits for the GPU each time; it returns ms a frame.
const bench = (n: number) => { const t0 = performance.now(); const px = new Uint8Array(4); for (let i = 0; i < n; i++) { render(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - t0) / n; };
let lately = false, frameNo = 0, mapAge = 1e9, spun = false, archive = false;
let lastKick = -1;
function render(dt: number) {
  const b = basis();
  const approach = S.approach < 1 ? approachView(S.approach, b.tan, S.yaw, S.pitch, S.lean) : null;
  const path = approach?.exterior;
  const cam = path?.cam ?? [0, S.alt, 0];
  if (path) { b.fwd = path.fwd; b.right = path.right; b.up = path.up; }
  globeEye = cam as Vec3;
  globeShare = path?.globe ?? 0;
  const zone = zoneFor(S.alt);
  const travelling = S.diving || Math.abs(S.v) >= 0.05 || S.slideTo != null;
  // The deep march resolves the chamber behind the downdraft in one pass.
  const settled = S.alt < 42 && zone !== 'deep' && !travelling;
  const rebuild = !BK.ok || Math.abs(S.alt - BK.alt) > 0.1 || BK.done !== BK.gen || BK.near !== TUNE.bake;
  // Keep the descent target until the first cube can take the far march.
  const moving = travelling || (settled && TUNE.bake > 0 && rebuild);
  mapAge += dt;
  // Below the ammonia only the slow, large-scale weather needs this map.
  const updateMap = frameNo === 0 || (mapAge >= (S.alt < -4 ? 0.25 : 1 / 30) && S.approach > 0.06 && S.alt > WATER_BASE);
  if (updateMap) mapAge = 0;
  const m = marchCut();
  const march: Values = { uSun: sunV, uGlobe: path?.globe ?? 0, uArchive: 0 };
  // Match the march's distant fog. Fade out the sky inside the ammonia.
  const [r, g, blue, direct] = lightAt(S.alt - 33);
  const scatter = 1 - 0.5 * direct;
  march.uGasTail = [0.74 * r * scatter, 0.8 * g * scatter, 0.82 * blue * scatter, smooth(12, 0, S.alt)];
  march.uProbe = path?.probe ?? [0, 0, 0];
  march.uGlint = [glint.size, glint.veil, glint.streak, glint.ghost];
  const available = !!cards || gpuCards;
  if (!available) stageCards();
  march.uTune = [TUNE.ms, TUNE.amb, TUNE.bounce, TUNE.haze];
  march.uRays = TUNE.rays;
  march.uDbg = globalThis.__gg?.dbg || 0;
  if (zone === 'top' || zone === 'mid') {
    twisterUniforms(S.tC, twA, twB, twC, BROWN_TOP);
    // Cards, marched twisters and ceiling funnels have the cards' girth: the wall cloud and dust widen to match.
    const wide = TUNE.twMode !== 'live';
    if (wide) for (let i = 0; i < TW_MAX; i++) { twC[i * 4 + 2] *= CARD_MS; twC[i * 4 + 3] *= CARD_MS; }
    // ?qa: __gg.noTw = true hides them, to time the march without them.
    if (globalThis.__gg?.noTw) { twB.fill(0); twC.fill(0); }
    // ?qa: __gg.twOnly = i shows only twister i.
    const only = globalThis.__gg?.twOnly;
    if (only != null) for (let i = 0; i < TW_MAX; i++) if (i !== only) { twB[i * 4 + 1] = 0; twC.fill(0, i * 4, i * 4 + 4); }
    march.uTwA = twA;
    march.uTwB = twB;
    march.uTwC = twC;
    march.uTwLo = 0;
    // Ceiling funnels live in the cloud density, so no twister layer draws.
    march.uTwHi = TUNE.twMode === 'funnels' || (TUNE.twMode === 'funnelsMix' && !available) ? 0 : TW_MAX;
    // The close volumes never wait for the distant cards.
    const mode = TUNE.twMode === 'mixed' ? (available ? 2 : -1)
      : TUNE.twMode === 'funnelsMix' ? (available ? 4 : 3)
      : TUNE.twMode === 'funnels' ? 3 : TUNE.twMode === 'cards' && available ? 1 : 0;
    march.uTwCard = mode;
    march.uFunnelCount = mode === 3 ? TW_MAX : nearCount(TUNE.twMix);
    march.uCardK = TUNE.cardK;
    march.uRimK = TUNE.rimK;
  }
  const scale = moving ? m.travelScale : 1;
  const dim = (n: number) => Math.max(1, Math.round(Math.round(n * m.scale) * scale));
  const TM = { w: dim(W), h: dim(H) };
  march.uCam = cam;
  const phase = Math.max(S.crush, S.crushDev);
  const ending = crushView(phase);
  // The Dev preview returns to the seat in the dark.
  const cr = ending.orbit ? -1 : phase;
  // Film must not carry the fractured pane across the blackout.
  const kick = cr < 0 ? -1 : ending.fold;
  if (kick !== lastKick && film?.on) film.reset();
  lastKick = kick;
  if (zone === 'deep') {
    march.uPit = b.pit.centre;
    // Use the pane's Rushing fog settings in the storm's spiral frame.
    Object.assign(march, rushUniforms(rush));
    march.uRfFlow = [1, 0, 0];
    march.uRfTravel = frozen ? 0 : 0.36 * S.tC * TUNE.rushK;
    march.uRfBank = 0.55 * rush.bank;
    march.uInflow = 0.125 * fx('fxNear', 1) * TUNE.near;
    march.uCardK = available ? TUNE.cardK : 0;
    march.uRimK = TUNE.rimK;
    march.uFall = frozen || ending.orbit ? 0 : ending.fold;
  }
  // The broken window exposes the whole field.
  march.uEye = cabinOff() || path || cr >= 0 ? [0, 0, 0] : b.eye;
  march.uTan = b.tan;
  march.uLook = b.lookM;
  march.uFwd = b.fwd; march.uRight = b.right; march.uUp = b.up;
  march.uPixA = 2 * Math.hypot(...b.up) / Math.hypot(...b.fwd) / (path ? H : TM.h);
  march.uT = S.tC;
  march.uTMap = S.tMap;
  const inDeck = deckAt(S.alt, true);
  // Shift both the breakup site and the older wake samples into eye space.
  // The port light and the main view see the same volume.
  const pilots = new Float32Array(12);
  const wakes = new Float32Array(12*WAKE_STEPS);
  const bounds = new Float32Array(12*WAKE_GROUPS);
  const ranges: number[] = [];
  march.uChip = [0,0,0,-1];
  march.uCourse = [0,-1,0];
  if (!path && S.alt < ALT_TOP && S.alt > -395) {
    const eye = stormPosition(S.alt,frozen);
    const funnel: Vec2 = [twA[0],twA[1]];
    // Debris keeps the launch tangent, even as the older smoke drifts.
    const rupture = (i: number, at: number) => {
      const from = companion(i,at+0.1,frozen);
      const site = companion(i,at,frozen);
      march.uCourse = site.map((v,k)=>v-from[k]);
      return site.map((v,k)=>v-eye[k]);
    };
    if (S.chipAge>=0 && S.chipAge<0.85 && S.alt>LOSSES[2])
      march.uChip = [...rupture(2,S.chipAt),S.chipAge];
    for (let i=0; i<LOSSES.length; i++) {
      const age = S.losses[i];
      if (age>=2.6 || (age<0 && S.alt<=LOSSES[i])) continue;
      const at = Math.max(S.alt,LOSSES[i]);
      const site = companion(i,at,frozen,funnel);
      const delta = site.map((v,k)=>v-eye[k]);
      const vis = smooth(ARRIVALS[i],ARRIVALS[i]-4,at)*smooth(2.6,1.2,age);
      if (vis<0.003) continue;
      ranges.push(Math.hypot(...delta));
      pilots.set([...delta,vis],i*4);
      if (age>=0) rupture(i,at);
      writeWake(wakes,bounds,i,at,eye,age,frozen,funnel);
    }
  }
  march.uPilots = pilots;
  // Sample transmission along each ray at the active probe distances.
  // Once the others are gone, use their channels for near and far smoke.
  if (ranges.length===1) ranges.push(ranges[0]*0.45);
  if (ranges.length===2) ranges.push(210);
  march.uRanges = ranges.length ? ranges.sort((a,b)=>a-b) : [0,0,0];
  march.uWakeBounds = bounds;
  march.uWakes = wakes;
  march.uStorm = stormPosition(S.alt,frozen);
  march.uLamp = [1/H,1/gainAt(S.lum)];
  march.uFailures = [...S.losses, frozen ? -1 : S.tC];
  march.uSmoke = [smoke.absorb, smoke.multi, smoke.powder, smoke.ambient];
  march.uSmokeG = smoke.g;
  // The downdraft is open through Indigo. Keep the Nave's full sightline.
  const vk = Math.max(1 - inDeck, zone === 'deep' ? smooth(-488, -470, S.alt) : 0)
    * (1 - smooth(-6, 0, S.alt)) * smooth(-505, -495, S.alt);
  const steps = march.uSteps = Math.min(400, Math.round(m.steps * (1 + 0.3 * vk)));
  march.uFine = m.fine;
  // In a void the eye sees to the horizon, 1,600 km; in a deck, 220 km.
  // Over the tops the window opens as wide as in a void.
  march.uWin = 220 + 1380 * Math.max(vk, smooth(14, 30, S.alt));
  march.uSeed = frameNo % 64;
  // The sub-pixel shift; none when the march runs at full size.
  const js = TM.w < W ? JIT[frameNo % 8] : [0, 0];
  const jit = [js[0] / TM.w, js[1] / TM.h];
  march.uJit = jit;
  flashUniform(B, flash);
  // Deep down the eye opens wider; the flashes dim to match, as they show at the water deck.
  const fk = Math.min(1, 2.2 / gainAt(S.lum)) * TUNE.flash;
  for (let i = 3; i < 16; i += 4) flash[i] *= fk;
  march.uFlash = flash;
  bandUniform(B, bandFlash, +TUNE.flash);
  march.uBandBolt = bandFlash;
  // The bake: start one when the eye hangs still and the old one no longer fits; stop it when the eye moves.
  // The rolling cube would freeze rotating arms in separate strips.
  // A move stops any job; a rolling one leaves the front bake in use.
  if (BK.job && (!settled || TUNE.bake <= 0 || BK.job.gen !== BK.gen)) { if (!BK.job.roll) BK.ok = false; BK.job = null; }
  BK.fade = Math.min(1, BK.fade + dt / BK_FADE_S);
  if (TUNE.bake > 0 && settled && !BK.job) {
    if (rebuild) {
      BK.job = { f: 0, k: 0, p: 0, roll: false, gen: BK.gen, time: S.tC }; BK.ok = false; BK.fade = 1; BK.alt = S.alt; BK.near = TUNE.bake;
    // ?qa: __gg.noRoll = true holds the rolling rebake, to time it.
    } else if (BK.fade >= 1 && !globalThis.__gg?.noRoll) BK.job = { f: 0, k: 0, p: 0, roll: true, gen: BK.gen, time: S.tC };
  }
  const baked = settled && TUNE.bake > 0 && BK.ok && (!BK.job || BK.job.roll) && Math.abs(S.alt - BK.alt) < 0.4;
  const fading = baked && BK.fade < 1;
  march.uMode = baked ? 1 : 0;
  march.uNear = BK.near;
  march.uFarMix = fading ? BK.fade * BK.fade * (3 - 2 * BK.fade) : 1;
  // Pass 3b: blend into the last frame. A turn, a fast fall or a flash takes more of the new frame.
  const fwl = Math.hypot(...b.fwd), fw = b.fwd.map(x => x / fwl);
  const dA = Math.acos(clamp(fw[0] * lastView.fwd[0] + fw[1] * lastView.fwd[1] + fw[2] * lastView.fwd[2], -1, 1));
  const flashing = Math.max(flash[3], flash[7], flash[11], flash[15]) > 0.02;
  // Shorten the history where the turning cloud tops would smear.
  const fresh = 0.15 + 0.045 * smooth(42, 140, S.alt);
  // Nearby banks cross the window faster than the horizon.
  const passage = smooth(BROWN_TOP, BROWN_TOP - 3, S.alt) * smooth(-150, -134, S.alt);
  const pitView = smooth(-248, -262, S.alt) * smooth(PIT_BASE, -445, S.alt);
  const parallax = Math.max(passage, pitView, smooth(-8, 2, S.alt) * smooth(45, 22, S.alt));
  const travel = Math.abs(S.alt - lastView.alt) * (0.8 + 2.8 * parallax);
  const hk = lastView.fresh || (path && moving) ? 1 : Math.min(1, Math.max(fresh + dA * 4 + travel, flashing ? 0.6 : 0, ending.fold));
  const history = { uK: hk, uJit: jit, uFwd: fw, uRight: b.right, uUp: b.up,
    uOldFwd: lastView.fwd, uOldRight: lastView.right, uOldUp: lastView.up };
  lastView.fwd = fw; lastView.right = b.right; lastView.up = b.up;
  lastView.alt = S.alt; lastView.fresh = path?.globe === 1;
  const cabin: Values = { uSun: sunV, ...rushUniforms(rush), uRfFlow: [1, 0, 0], uRfTravel: S.wispY };
  // The window clears under the ammonia ceiling, before the distant haze.
  const upperAir = smooth(BROWN_TOP, BROWN_TOP + 7, S.alt);
  const banks = Math.max(passage, smooth(-6, 2, S.alt));
  const lid = smooth(15, 20, S.alt) * smooth(25, 21, S.alt);
  // Keep the long sightline through the upper void.
  const speed = clamp(Math.abs(S.v) / 5, 0, 1);
  const opening = Math.max(smooth(-134,-146,S.alt)*smooth(-169,-161,S.alt),
    smooth(-224,-239,S.alt)*smooth(-264,-258,S.alt));
  const mist = 0.09 - 0.055 * Math.max(upperAir, passage) + 0.32 * (1 - banks) * inDeck * (1 - 0.8 * opening) + 0.09 * lid + 0.085 * speed;
  const air = smooth(40, 24, S.alt) * smooth(-505, -495, S.alt);
  // In the chamber the storm carries the fog, not the pane.
  const density = fx('fxNear', mist * air * (frozen ? 0.6 : 1)) * TUNE.near * (1 - pitView);
  cabin.uNear = density;
  cabin.uRfPuff = rush.puff * density;
  cabin.uRfDrift = rush.drift * density;
  cabin.uRfCurtain = rush.curtain * density;
  cabin.uRfBank = rush.bank * density * (0.3 + 0.7 * inDeck);
  // Only a nearby stroke lights the mist against the pane.
  let brightest = 0, fogFlash = 0;
  for (let i = 0; i < flash.length; i += 4) {
    const km = Math.hypot(flash[i], flash[i + 1] - S.alt, flash[i + 2]);
    const light = flash[i + 3] * Math.exp(-km / 8) * (1 - smooth(10, 19, km));
    if (light > fogFlash) { brightest = i; fogFlash = light; }
  }
  const fd = [flash[brightest], flash[brightest + 1] - S.alt, flash[brightest + 2]], fl = Math.hypot(...fd) || 1;
  const fc = (k: 'X' | 'Y' | 'Z') => (fd[0] * b[k][0] + fd[1] * b[k][1] + fd[2] * b[k][2]) / fl * 25;
  cabin.uFlashP = [fc('X'), fc('Y'), fc('Z')];
  // The cold seal collects condensation in orbit and the white deck.
  cabin.uCabin = [TUNE.gi, TUNE.reflection];
  cabin.uSlit = [TUNE.slitSide === 'left' ? -1 : TUNE.slitSide === 'right' ? 1 : 0, TUNE.slitAngle * DEG, TUNE.slitWidth / 1000, TUNE.slitOffset / 100];
  cabin.uSlitLight = TUNE.slitLight;
  cabin.uPortGain = 0.35 * gainAt(S.lum);
  const pressure = bar(S.alt);
  const load = furnaceLoad(S.paneK, S.linerK, pressure);
  cabin.uGauge = [pressure, -S.alt, 1 / gainAt(S.lum), gasKelvin(S.alt)];
  cabin.uLoad = [fx('fxHeat', load.glass), fx('fxHeat', load.seal), frozen ? 0 : load.pinch];
  cabin.uBend = frozen ? [0, 0, 0, 0] : [frameBend(pressure, S.peakBar).bow, ...S.folds];
  cabin.uMeter = alarmPreview < 0 ? meter : meterState(-409, alarmPreview, 3);
  const contactAge = meter > 3 && meter < 4 ? alarmAge - DISPLAY_SHORT : shortAge;
  cabin.uShort = [alarmPreview < 0 ? contactAge : alarmPreview - DISPLAY_SHORT, frozen ? 0 : 1, smoke.g,
    alarmPreview < 0 ? alarmAge : alarmPreview];
  if (TUNE.meter === 'blades') { cabin.uMeter = 0; cabin.uShort[0] = -1; }
  const shafts = TUNE.meter === 'shafts';
  // The preview folds the cheek that the shafts stand in.
  if (shafts) cabin.uBend[2] = Math.max(cabin.uBend[2], trial.tear);
  if (shafts) trialWords.set([...trial.level, trial.tilt]);
  cabin.uBlade = shafts ? trialWords : trial.at;
  cabin.uBladeIs = [shafts ? 2 : meterOn() ? 1 : 0, trial.bend, trial.tear, trial.glow];
  cabin.uBladeHang = bladeHang(trial);
  cabin.uSmoke = [smoke.absorb, smoke.multi, smoke.powder, smoke.ambient];
  const cold = 1 - smooth(245, 305, S.paneK);
  cabin.uFog = fx('fxFog', cold * (0.22 + 0.42 * inDeck) * smooth(65, 12, S.alt)
    + 0.42 * S.melt * smooth(92, 142, S.alt) * smooth(167, 143, S.alt)) * TUNE.fogK;
  cabin.uIce = fx('fxIce', (0.14 + 0.15 * lid) * smooth(-1, 2, S.alt) * (1 - smooth(20, 23, S.alt)));
  cabin.uStress = TUNE.cracks === 'full' ? 1 : pressure / bar(ALT_DEEP);
  cabin.uDamage = TUNE.cracks === 'off' ? 0 : TUNE.cracks === 'full' ? 12 : S.damage;
  cabin.uWalk = TUNE.cracks === 'full' || cr >= 0 ? [1,1,1,1] : S.walk;
  cabin.uCrush = frozen ? 0 : Math.max(0, cr);
  cabin.uFold = frozen || ending.orbit ? 0 : ending.fold;
  cabin.uEye = b.eye;
  cabin.uLook = b.lookM;
  cabin.uTan = b.tan;
  cabin.uBloomK = 0.55 * (1 - (path?.globe ?? 0));
  // With no frame the clouds fill the screen; bloom and shake stay.
  cabin.uFrame = cabinOff() || path ? 0 : 1;
  cabin.uTime = S.tGlass;
  cabin.uWipe = fx('fxWipe', S.wipe);
  cabin.uFlowTime = S.tWipe;
  // Entry heat clears the seal until the return to orbit.
  cabin.uFrost = fx('fxFrost', smooth(40, 120, S.alt) * (1 - S.melt));
  cabin.uWet = fx('fxWet', paneRain(S.alt)) * TUNE.wet;
  cabin.uSoot = fx('fxEntry', S.soot);
  cabin.uHeat = fx('fxHeat', smooth(345, 1160, S.paneK));
  cabin.uAsp = W / H;
  // Entry: the plasma glows while the capsule falls fast, high up.
  const preview = smooth(1, 0.62, S.entryDev) * smooth(0, 0.43, S.entryDev);
  cabin.uEntry = fx('fxEntry', Math.max(preview, entryHeat()));
  cabin.uFlash = Math.min(0.6, fogFlash * 0.32);
  const a = approach || frozen ? 0 : S.shake * 0.0035, ph = performance.now() / 1000;
  cabin.uShake = [a * (Math.sin(ph * 37) + 0.5 * Math.sin(ph * 61)), a * (Math.sin(ph * 41 + 1) + 0.5 * Math.sin(ph * 73))];
  const strips: Strip[] = [];
  const j = BK.job;
  if (j) {
    const n = BK.N;
    const [uFwd, uRight, uUp] = FACES[j.f];
    const shift = JIT[(j.p * 3 + 1) % JIT.length];
    // The first cavity sees up to 1,600 km. Spread its long rays over
    // more frames without changing the cube resolution or sample count.
    const rows = BK.alt < 0 && BK.alt > BROWN_TOP ? BK_STRIP / 2 : BK_STRIP;
    const y = j.k * rows;
    strips.push({ face: j.f, y, height: Math.min(n - y, rows), clear: !j.k && !j.p, weight: 1 / BK_PASS,
      // Freeze the moving plumes across all six faces, not the live near march.
      values: { uFwd, uRight, uUp, uT: S.alt < -135 && S.alt > -270 ? j.time : S.tC,
        uMode: 2, uTwHi: 0, uFlash: new Float32Array(16),
        uSteps: Math.min(400, Math.round(steps * 1.5)), uJit: shift.map(x => x / n), uSeed: j.p * 23 + j.k * 7 + j.f * 3 } });
    if (++j.p >= BK_PASS) { j.p = 0; if (++j.k >= Math.ceil(n / rows)) { j.k = 0; j.f++; } }
  }
  const swap = !!j && j.f === 6;
  // Positive velocity means descent. Pane coordinates count down from above.
  const windY = -clamp(S.v / 5 * TUNE.slipstream, -1, 1);
  const rain = {
    active: cabin.uFrame > 0 && cabin.uWet > 0.001,
    scale: TUNE.dropScale,
    dt: frozen ? 0 : Math.min(0.05, dt * timeK), reduce: frozen,
    rain: TUNE.rainRate * cabin.uWet, mist: TUNE.sprayRate * cabin.uWet,
    wind: Math.min(1, Math.hypot(TUNE.crosswind, windY)), windDir: Math.atan2(windY, TUNE.crosswind),
    // Keep the approved drop field separate from seal condensation.
    fog: Math.min(1, fx('fxFog', (0.25 - 0.16 * banks) * inDeck * smooth(22, 18, S.alt)) * TUNE.fogK),
  };
  // The capsule axes precede head rotation, roll, lean and sway.
  const portView = cabin.uFrame ? {
    ...march, uFwd: b.Z.map(v => -v), uRight: b.X.map(v => v * 1.025), uUp: b.Y.map(v => v * 0.5325),
    uEye: [0, 0, 0], uJit: [0, 0], uSeed: 0, uPixA: 1.065 / PORT_H, uLamp: [0,0],
    uMode: 0, uFine: 0, uSteps: 190, uDbg: 0,
  } : undefined;
  // Keep left and right in cabin coordinates when looking aft.
  const aftView = portView && TUNE.slitLight > 0 ? {
    ...portView, uFwd: b.Z, uRight: b.X.map(v => v * 0.84), uUp: b.Y.map(v => v * 0.24),
    uPixA: 0.48 / PORT_H,
  } : undefined;
  // Warm the full cloud and bloom path under the title.
  const globeOnly = frameNo > 0 && march.uGlobe === 1;
  const f: Frame = { zone, moving, globeOnly, levels: levelNow() > 0 ? 5 : 3, updateMap, march, portView, aftView, baked, strips, swap, rain,
    history, cabin, final: { uLight: (approach?.light ?? 1)*(1-ending.black),
      uExp: 0.3 * gainAt(S.lum) * TUNE.expo, uSeed: frameNo % 97, uAsp: W / H } };
  // The briefing cuts to its own cameras: the planet alone, no hull.
  const shot = globeOnly && S.approach === 0 ? brief.frame(sunV, W / H) : null;
  let turned = false;
  if (shot) {
    Object.assign(march, shot.eye, { uProbe: [0, 0, 0], uPilots: new Float32Array(12) });
    f.final.uExp = Number(f.final.uExp) * shot.gain;
    f.brief = shot;
    // A probe's picture can have its own daylight, so the weather map draws again at its cut.
    if (shot.sun !== sunV) { march.uSun = shot.sun; turned = true; f.updateMap ||= shot.cut !== cut; }
    f.flare = [TUNE.sunVeil, TUNE.sunStreak, TUNE.sunGhost, TUNE.sunSpike].map(Number);
  }
  // The far planet's shot and the sun's shot at the rim show the storms in the bands.
  stormy = !shot || !!shot.storms;
  bandView = shot && stormy ? { fwd: shot.eye.uFwd, right: shot.eye.uRight, up: shot.eye.uUp, small: shot.storms!, streak: shot.globe?.streak } : undefined;
  if (shot) globeEye = shot.eye.uCam;
  march.uClear = shot?.globe?.clear ? 1 : 0;
  march.uStreak = shot?.globe?.streak ? 1 : 0;
  march.uMelt = shot?.melt ? 1 : 0;
  march.uPupil = shot?.globe?.eye != null ? 1 : 0;
  // The jets shear this storm away in minutes, so its picture holds the clock.
  march.uT = shot?.globe?.eye ?? march.uT;
  // Film keeps no frame across a cut.
  if (cut !== (cut = shot?.cut ?? -1)) { film?.reset(); clearBands(B); bandFlash.fill(0); }
  // The first frame builds Film's and the telescope's passes, so no cut stalls.
  setFilm(filmPicked || cut >= 0 || (globeOnly && !scoped));
  setReel(cut >= 0);
  if (globeOnly && !scoped) f.scope = scope.shots[0];
  else if (shot?.scope != null) f.scope = scope.shots[shot.scope];
  scoped ||= globeOnly;
  f.still = frozen;
  // The dip between the briefing and the live view.
  brief.fade = Number(TUNE.briefFade);
  brief.shake = Number(TUNE.briefShake);
  f.final.uLight = Number(f.final.uLight) * brief.light();
  // A briefing shot runs the storm's clock fast. The map then returns to the dive's own time.
  const spin = shot ? shot.spin : 0;
  const shut = march.uShut = shot?.shut ?? 0;
  const plain = march.uPlain = shot?.globe?.plain ? 1 : 0;
  if (spin || shut || plain || spun || (lately && !turned) || archive !== !!march.uArchive) {
    march.uTMap = S.tMap + spin;
    f.updateMap = true;
  }
  lately = turned;
  archive = !!march.uArchive;
  spun = spin !== 0 || shut !== 0 || plain > 0;
  if (gpu) gpu.render(f, BK.N, film?.on ? filmCamera(shot ? { right: shot.eye.uRight, up: shot.eye.uUp, fwd: shot.eye.uFwd } : b) : undefined);
  else {
    renderGL(f);
    // The GL shutter darkens moving pixels in a crosshatch. Without a
    // camera the shared pass still blends frames and applies the finish.
    if (film?.on) film.render(performance.now());
  }
  if (swap && j) {
    BK.fade = j.roll ? 0 : 1;
    BK.job = null; BK.ok = true; BK.done = BK.gen;
  }
  frameNo++;
}

function valuesGL(p: Prog, values: Values) {
  gl.useProgram(p.p);
  for (const [key, value] of Object.entries(values)) {
    const loc = p.u[key];
    if (!loc) continue;
    if (typeof value === 'number') gl.uniform1f(loc, value);
    else if (key === 'uLook') gl.uniformMatrix3fv(loc, false, value);
    else if (value.length === 2) gl.uniform2fv(loc, value);
    else if (value.length === 3) gl.uniform3fv(loc, value);
    else gl.uniform4fv(loc, value);
  }
}

function renderGL(f: Frame) {
  const { baked } = f, fading = baked && BK.fade < 1;
  const TM = f.moving ? T.marchS : T.march;
  gl.bindVertexArray(vao);
  gl.disable(gl.BLEND);
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_3D, funnel);
  if (f.updateMap) {
    valuesGL(P.map, { uT: f.march.uTMap, uSun: sunV, uShut: f.march.uShut, uPlain: f.march.uPlain, uArchive: f.march.uArchive });
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_3D, vol);
    gl.uniform1i(P.map.u.uVol, 0);
    gl.uniform1i(P.map.u.uFunnel, 3);
    tri(gl, T.map, vao);
  }
  if (f.globeOnly) {
    compositeGL(f.march, T.hist[1], T.scene, TM.cover);
    valuesGL(P.fin, f.final);
    bind(gl, P.fin, 'uScene', 0, T.scene);
    tri(gl, null, vao);
    return;
  }
  const M = MZ[f.zone] || P.march;
  valuesGL(M, f.march);
  const u = M.u;
  bind(gl, M, 'uMap', 0, T.map);
  bind(gl, M, 'uLut', 1, { tex: lut });
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_3D, vol);
  gl.uniform1i(u.uVol, 2);
  if (u.uFunnel) gl.uniform1i(u.uFunnel, 3);
  if (u.uBank) {
    gl.activeTexture(gl.TEXTURE11);
    gl.bindTexture(gl.TEXTURE_3D, bank);
    gl.uniform1i(u.uBank, 11);
  }
  if (u.uShelf) {
    gl.activeTexture(gl.TEXTURE12);
    gl.bindTexture(gl.TEXTURE_3D, shelf);
    gl.uniform1i(u.uShelf, 12);
  }
  if (u.uSwirl) bind(gl, M, 'uSwirl', 4, swirl as Target);
  if (u.uWall) {
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, wall);
    gl.uniform1i(u.uWall, 5);
  }
  if (u.uBook) {
    gl.activeTexture(gl.TEXTURE8);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, cards ? cards.tex : wall);
    gl.uniform1i(u.uBook, 8);
  }
  if (!BK.dummy) BK.dummy = cubeTex(1, gl.RGBA16F);
  if (BK.job && !BK.tex) {
    BK.tex = cubeTex(BK.N, gl.RGBA16F); BK.texD = cubeTex(BK.N, gl.R16F);
    BK.bTex = cubeTex(BK.N, gl.RGBA16F); BK.bTexD = cubeTex(BK.N, gl.R16F);
    BK.fb = gl.createFramebuffer();
  }
  gl.activeTexture(gl.TEXTURE6);
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, baked ? BK.tex : BK.dummy || null);
  gl.uniform1i(u.uFar, 6);
  gl.activeTexture(gl.TEXTURE7);
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, baked ? BK.texD : BK.dummy || null);
  gl.uniform1i(u.uFarD, 7);
  // The old bake, while the view cross-fades to the new one.
  gl.activeTexture(gl.TEXTURE9);
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, fading ? BK.bTex : BK.dummy || null);
  gl.uniform1i(u.uFarO, 9);
  gl.activeTexture(gl.TEXTURE10);
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, fading ? BK.bTexD : BK.dummy || null);
  gl.uniform1i(u.uFarDO, 10);
  tri(gl, TM, vao);
  if (f.strips.length) bakeStrips(M, f);
  for (const view of [f.portView, f.aftView]) {
    if (!view) continue;
    const aft = view === f.aftView;
    valuesGL(M, view);
    if (aft) {
      // The forward composite used both of these texture units.
      bind(gl, M, 'uMap', 0, T.map);
      bind(gl, M, 'uLut', 1, { tex: lut });
    }
    tri(gl, T.portMarch, vao);
    compositeGL(view, T.portMarch, T.portView, T.portMarch.cover);
    valuesGL(P.light, { uAft: aft ? 1 : 0 });
    bind(gl, P.light, 'uPortView', 0, T.portView);
    tri(gl, aft ? T.aftLight : T.portLight, vao);
  }
  valuesGL(P.hist, f.history);
  bind(gl, P.hist, 'uCur', 0, TM);
  bind(gl, P.hist, 'uPrev', 1, T.hist[1]);
  tri(gl, T.hist[0], vao);
  T.hist.reverse();
  // Pass 4: the composite.
  compositeGL(f.march, T.hist[1], T.scene, TM.cover);
  // The scene in discs at half size, for the view through fog or soft glass.
  if (f.cabin.uFrame && (f.cabin.uFog || (f.cabin.uLoad as number[])[0])) {
    gl.useProgram(P.bok.p);
    bind(gl, P.bok, 'uScene', 0, T.scene);
    gl.uniform2f(P.bok.u.uRad, 0.012 * H / W, 0.012);
    tri(gl, T.bok, vao);
  }
  // Pass 5: bloom on the outside, then the cabin, then the grade to the screen.
  const bl = bloom.render(T.scene.tex, W, H, { threshold: 1.1, cap: 8, levels: f.levels });
  if (f.rain.active) {
    valuesGL(P.port, f.cabin);
    bind(gl, P.port, 'uScene', 0, T.scene);
    tri(gl, port.sharp, vao);
    port.draw(f.rain);
  }
  gl.bindVertexArray(vao);
  valuesGL(P.cabin, f.cabin);
  const c = P.cabin.u;
  bind(gl, P.cabin, 'uScene', 0, T.scene);
  bind(gl, P.cabin, 'uBloom', 1, { tex: bl });
  bind(gl, P.cabin, 'uBok', 2, T.bok);
  bind(gl, P.cabin, 'uPane', 4, port.wet ?? T.scene);
  bind(gl, P.cabin, 'uBounceMap', 5, { tex: transfer });
  bind(gl, P.cabin, 'uSlitMask', 6, { tex: slitTexture });
  bind(gl, P.cabin, 'uPortLight', 7, T.portLight);
  bind(gl, P.cabin, 'uAftLight', 8, T.aftLight);
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_3D, vol);
  gl.uniform1i(c.uVol, 3);
  tri(gl, T.cabin, vao);
  valuesGL(P.fin, f.final);
  bind(gl, P.fin, 'uScene', 0, T.cabin);
  tri(gl, null, vao);
}

// The second attachment holds the same half-cover distance as WebGPU.
function marchTarget(w: number, h: number): MarchTarget {
  const cover = target(gl,w,h);
  const colour = target(gl,w,h);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.TEXTURE_2D,cover.tex,0);
  gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);
  return {...colour,cover};
}
function compositeGL(view: Values, clouds: Target, scene: Target, cover: Target) {
  valuesGL(P.comp, view);
  bind(gl, P.comp, 'uClouds', 0, clouds);
  bind(gl, P.comp, 'uBelts', 1, belts);
  bind(gl, P.comp, 'uMap', 2, T.map);
  gl.activeTexture(gl.TEXTURE5);
  gl.bindTexture(gl.TEXTURE_3D, vol);
  gl.uniform1i(P.comp.u.uVol, 5);
  bind(gl, P.comp, 'uCover', 6, cover);
  bind(gl, P.comp, 'uLut', 7, { tex: lut });
  bind(gl, P.comp, 'uSwirl', 4, swirl as Target);
  tri(gl, scene, vao);
}

/* ---------- frame loop ---------- */
let visible = true, raf = 0, timer = 0, last = 0, paced = false;
function frame(now: number) {
  raf = 0;
  if (!visible || !ready || benchHold) return;
  const elapsed = Math.max(0, (now - last) / 1000);
  const dt = Math.min(0.05, elapsed);
  last = Math.max(last, now);
  let again = true, lively = true;
  try {
    // The intro and the automatic descent keep the weather running.
    if (S.diving || S.slideTo != null || S.crush >= 0 || (brief.at() >= 0 && !brief.splash())) lastInput = now;
    const idle = (now - lastInput) / 1000;
    timeK = idle < 60 ? 1 : Math.max(0, 1 - (idle - 60) / 2);
    lively = step(dt, elapsed) || down || keyAt !== null;
    const drifting = !frozen && timeK > 0;
    again = lively || drifting || (frozen && timeK > 0 && busyBolts(B));
    // Keep simulation, sound and the alarm on the live clock.
    exposureTime += dt;
    if (film?.on) filmBeat.fps = film.look.fps;
    if (!film?.on || filmBeat.due(now) || !again) {
      render(exposureTime);
      exposureTime = 0;
    }
    // A deliberate wait for the next 30 Hz drift frame is not GPU load.
    if (!paced && !film?.on) { D.frame(dt); climb.frame(dt); }
  } finally {
    // A thrown error still leaves the loop able to wake.
    if (!again) snd.rest();
    else schedule(lively || film?.on ? 0 : Math.max(0, 31 - (performance.now() - now)));
  }
}
function schedule(delay: number) {
  if (raf || timer || !visible || !ready) return;
  paced = delay > 0;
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
// Delay a stage tap until release so a drag or pinch cannot start the dive.
let down = false, pid: number | null = null, mode = '', px = 0, py = 0, holdT = 0;
// Two fingers pinch to lean, as the wheel does; a pinch never dives.
const touches = new Map<number, Vec2>();
let pinch0 = 0, lean0 = 0;
const spread = () => { const [a, b] = [...touches.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
function sink() {
  if (S.crush >= 0) return;
  S.diving = true; S.slideTo = null;
  touch();
}
// The splash screen's two buttons.
doors.addEventListener('click', e => {
  const door = (e.target as Element).closest('button');
  if (!door || !brief.splash()) return;
  stage.focus({ preventScroll: true });
  if (door.name === 'descend') return sink();
  brief.play();
  touch();
  askSink();
});
// The picture holds still, so a flash must wake it.
for (const type of ['pointerover', 'pointerout', 'pointerdown', 'pointerup']) doors.addEventListener(type, touch);
// A key on a button is the button's, not Sink's.
doors.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') e.stopPropagation(); });
// Only the Sink button and its key skip the briefing.
function tapSink() { if (brief.at() < 0) sink(); }
function press() {
  if (S.crush >= 0) return;
  keyAt = performance.now();
  sink();
}
function release() {
  keyAt = null;
}
// Signal handles the first press. Browsers scroll on every repeat.
document.addEventListener('keydown', e => {
  if (e.key !== ' ' || e.defaultPrevented) return;
  if (keyAt !== null) e.preventDefault();
  else if (!e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey &&
    e.target instanceof HTMLInputElement && e.target.matches('.sg-main .sg-slider input')) {
    // The Depth slider keeps focus after a drag.
    e.preventDefault();
    press();
  }
});
window.addEventListener('blur', () => {
  release();
  clearTimeout(holdT);
  down = false; mode = ''; pid = null; touches.clear();
});
stage.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !ready || (e.target !== canvas && e.target !== stage)) return;
  if (e.pointerType === 'touch') touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (touches.size === 2) {
    clearTimeout(holdT);
    mode = 'pinch'; pinch0 = spread(); lean0 = S.leanT;
    try { stage.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
    return;
  }
  try { stage.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
  pid = e.pointerId; down = true; mode = 'press'; px = e.clientX; py = e.clientY;
  clearTimeout(holdT);
  holdT = setTimeout(() => { if (down && mode === 'press') { mode = 'hold'; tapSink(); } }, HOLD_MS);
  touch();
});
stage.addEventListener('pointermove', e => {
  // Hover sways the head on mouse devices, as in Window seat; reduced motion keeps it still.
  if (e.pointerType === 'mouse' && !frozen) {
    const r = stage.getBoundingClientRect();
    S.thx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1);
    S.thy = -clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1);
    wake();
  }
  if (mode === 'pinch' && touches.has(e.pointerId)) {
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (touches.size === 2) { S.leanT = clamp(lean0 + (spread() - pinch0) / Math.max(1, Math.min(cssW, cssH)) * 1.5, 0, 1); touch(); }
    return;
  }
  if (!down || e.pointerId !== pid) return;
  const dx = e.clientX - px, dy = e.clientY - py;
  if (mode === 'press' && Math.hypot(dx, dy) > 8) { mode = 'drag'; clearTimeout(holdT); }
  if (mode === 'drag' || mode === 'hold') {
    px = e.clientX; py = e.clientY;
    const k = 70 / Math.max(cssH, 1);
    S.yaw = clamp(S.yaw - dx * k, -25, 25);
    S.pitch = clamp(S.pitch + dy * k, -15, 15);
    touch();
  }
});
function end(e: PointerEvent) {
  if (e && e.pointerType === 'touch') touches.delete(e.pointerId);
  if (mode === 'pinch') { if (touches.size < 2) { mode = ''; down = false; pid = null; } return; }
  if (!down || (e && e.pointerId !== pid)) return;
  down = false; pid = null; clearTimeout(holdT);
  if (mode === 'press' && e.type === 'pointerup') tapSink();
  mode = '';
  touch();
}
(['pointerup', 'pointercancel', 'lostpointercapture'] as const).forEach(t => stage.addEventListener(t, end));
stage.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { S.thx = 0; S.thy = 0; wake(); } });
// The wheel leans toward the glass or back into the seat.
stage.addEventListener('wheel', e => {
  if (e.target !== canvas && e.target !== stage) return;
  e.preventDefault();
  S.leanT = clamp(S.leanT - e.deltaY * 0.0012, 0, 1);
  touch();
}, { passive: false });

/* ---------- life cycle ---------- */
whenVisible(stage, on => {
  visible = on;
  if (on) wake();
  else { halt(); snd.hide(); }
});
onReducedChange(on => { frozen = on; wake(); });
sound.onChange(on => { if (on) touch(); else snd.hide(); });
new ResizeObserver(() => resize()).observe(stage);
// A lost context saves the spot; the reload resumes there.
onContextLoss(canvas, { lost: () => { saveSpot(); halt(); }, restored: () => location.reload(), failed: () => { fail.hidden = false; } });

async function finishFrame() {
  if (gpu) await gpu.device.queue.onSubmittedWorkDone();
  else gl.finish();
}

mark('build');
try {
  await setup();
  if (!BENCH && ui.setting('look')?.value === 'film') setLook('film');
  ready = true;
  resize(true);
  watch.step('first-frame');
  step(0);
  render(1);
  await finishFrame();
  canvas.classList.add('on');
  mark('first-frame');
  watch.done();
  wake();
  const zones = gpu ? Promise.resolve() : linkRest().catch(err => console.error(err));
  // ?bench: every zone links first; then the loop holds and the parts run.
  if (BENCH) zones.then(() => { benchHold = true; halt(); return import('./bench.js'); }).then(m => m.run({ canvas, gl, S, BK, render, tune, flags: globalThis.__gg }));
} catch (err) {
  console.error(err);
  watch.fail(err);
  fail.hidden = false;
  mark('first-frame');
}
await introDone;
brief.wait = false;
if (ready) touch();
function askSink() {
  const touchScreen = matchMedia('(pointer: coarse)').matches;
  nudge('approach', touchScreen ? 'Press Sink' : 'Press Space to sink', { box: 'fade' });
}
