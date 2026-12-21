// @ts-check
// Sonder: Vancouver glass towers at night, every window a home.
// three.js 0.170: interior-mapped rooms, one room book, a slow window life.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, FogExp2, Vector2, Vector3,
  HemisphereLight, DirectionalLight, HalfFloatType, WebGLRenderTarget,
} from 'three';
import * as THREE from 'three';
import '../shared/flashguard-three.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { initPage, whenVisible, pageReady, stage as mark, buildSteps, idle as rest, pixelRatio, onQuality, quality, reduced, onReducedChange } from '../shared/stim.js';
import { loadWatch } from '../shared/loadwatch.js';
import { FLASHGUARD } from '../shared/flashguard.js';
import { intro as playIntro } from '../shared/intro.js';
import { bloomPass, bokehPass, filmGrade, GRADE_DEFAULTS } from '../shared/three-post.js';
import { moduleRows, readRows } from '../shared/devrows.js';
import { makeFilm } from '../shared/film-gl.js';
import { filmRows } from '../shared/film-dev.js';
import { makeRoomBook, roomParty, setClock, GLASS, glassSync, DIM, glassU } from '../shared/megacity/near/rooms.js';
import { makeFolk } from '../shared/megacity/near/folk.js';
import { makeTv } from './tv.js';
import { makeLife } from './life.js';
import { makeField, NEAR } from './field.js';
import { WATERV } from './northshore.js';
import { WET_PANE, WET_GLASS, PANE, wetPanePass, wetTile } from './wetpane.js';
import { loadBuild } from './van-build-tower.js';
import { pickWindow } from './pick.js';
import { makeEggs } from './eggs.js';
import { makeLives } from './lives.js';
import { makeSky } from './sky.js';
import { OUTPUT } from '../shared/output.js';
import { slowTV } from '../shared/slowtv.js';
import { makeArticle } from '../shared/catalog/article.js';
import { makeCutter, rareRooms } from './shots.js';
import { makeSound, MIX } from './sound.js';
import { dayAt } from '../shared/daytime.js';
import { weather } from '../shared/weather.js';
import { makePrecip, RAIN, SNOW } from './precip.js';
import { makeStreet, STREET } from './street.js';
mark('libs');

const ID = 'sonder';
const stage = document.getElementById('stage');
const fail = stage.querySelector('.fail');
const qs = new URLSearchParams(location.search);
// `?psx`: the console look, loaded only with the flag.
const psx = qs.has('psx') ? (await import('./psx.js')).makePsx(THREE, { ShaderPass }) : null;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- look ---------- */
// Every live setting; each has a Dev row.
const CURVES = ['aces', 'soft', 'agx'];
// Edge smoothing on the finished picture: SMAA is the sharper, FXAA the softer, none leaves only the MSAA of the scene.
const AA = { mode: 'smaa' };
const aaRow = () => ({ id: 'aa', label: 'Edges', hint: 'How the finished picture is smoothed.', type: 'choice', value: AA.mode, persist: true,
  options: [{ value: 'smaa', label: 'SMAA' }, { value: 'fxaa', label: 'FXAA' }, { value: 'off', label: 'Off' }], onPick: v => { AA.mode = v; applyAA(); wake(); } });
function applyAA() { if (smaa) smaa.enabled = AA.mode === 'smaa'; if (fxaa) fxaa.enabled = AA.mode === 'fxaa'; }
const OUTPUT_FS = `uniform sampler2D tDiffuse; uniform float uExposure; uniform int uCurve; varying vec2 vUv;
${OUTPUT}
void main() {
  vec3 c = max(texture2D(tDiffuse, vUv).rgb, 0.0);
  // The dither waits for the last pass: edge smoothing would take its noise for edges.
  c = uCurve == 2 ? ouSrgb(ouAgx(c * uExposure)) : uCurve == 1 ? ouSrgb(ouAces(c * uExposure)) : ouSrgb(ouAcesFit(c * uExposure / 0.6));
  gl_FragColor = vec4(c, 1.0);
}`;
const DITHER_FS = `uniform sampler2D tDiffuse; varying vec2 vUv;
${OUTPUT}
void main() { gl_FragColor = vec4(ouDither(texture2D(tDiffuse, vUv).rgb, gl_FragCoord.xy), 1.0); }`;
const LOOK = { curve: 0, busy: 0.3, expo: 1.5, bloom: 0.45, threshold: 1.2, glow: 1, cloudGlow: 2, amb: 1, sheen: 1, grain: 0.03, shadows: 1, fov: 0, fps: 30, res: 0, folkMs: 60, hour: 21.8, storm: 0, snow: 0, fogK: 0, veil: 0.2, dimmer: 1 };
const SHADOW_TINT = /** @type {[number, number, number]} */ ([0.0006, 0.0008, 0.0016]);
// The shared sky module's values: its Dev rows write here.
const SKYV = { skCover: 0.6, stars: 1, hazeD: 0.0013, hazeH: 180 };
// A long lens faces the hero tower from across the street (Tom, 2026-12-13).
// The hand scans it up and down: y is the scan height.
// mm: the lens, as on a 36 mm wide frame; it sets the width seen at the hero.
// stop: the f-number; focus: metres past the hero's face.
// yaw: degrees round the look point; the hand turns it a little.
// ease: seconds the view takes to settle; wobble: the handheld sway.
// rise: how far the eye drops under its aim; at 1 the horizon leaves the picture.
// lean: metres the eye shifts as the mouse crosses the page.
// pitch: degrees the lens looks above its aim.
// zoomK, dragK: hand speeds; bokeh: times a real lens's blur. turnK: side drag speed; glide: seconds of travel after a release.
// pan: how far the tower leaves the centre at a full swing, a share of the width.
const CAM = { x: 0, y: 42, dist: 190, mm: 250, stop: 2, bokeh: 4, blades: 0, punch: 4, focus: 0, roll: 0, yaw: 0, pitch: 0, ease: 0.8, wobble: 0.6, rise: 0.88, lean: 5, zoomK: 1, dragK: 1, turnK: 1, glide: 0.35, pan: 0.38 };
// The side pan: degrees where it is full, starts back, and is gone.
const PAN = [34, 120, 180], MM = [70, 1200];
// Metres seen across at the hero's face.
const spanOf = () => 36 * CAM.dist / CAM.mm;
// The view the camera shows: it has weight, and follows CAM.
// side: the mouse's place, -1 to 1.
const VIEW = { y: CAM.y, yaw: CAM.yaw, span: spanOf(), side: 0, px: 0, py: 0 };
const SPEED = { y: 0, yaw: 0, span: 0, side: 0, px: 0, py: 0 };
// The hand: its place, and its speed in metres and degrees a second.
// px, py: metres the right hand shifts the picture.
// home: true while that shift drifts back, after a turn begins.
const HAND = { side: 0, px: 0, py: 0, home: false, vy: 0, vyaw: 0, at: 0 };
const HERO = NEAR[0];
// Each visit starts on the next kind of tower; `?tower=` picks one.
let VISIT = Number(qs.get('tower') ?? NaN);
if (!(VISIT >= 0)) { VISIT = 0; try { VISIT = (Number(localStorage.getItem(`stimming.${ID}.visit`)) || 0) % 5; localStorage.setItem(`stimming.${ID}.visit`, String(VISIT + 1)); } catch { /* storage is off */ } }

const camRow = (id, label, min, max, step, group) => ({
  id: `cam.${id}`, label, type: 'slider', min, max, step, value: CAM[id], persist: true, ...(group ? { group } : {}),
  onInput: v => { CAM[id] = v; aim(); wake(); },
});
// One kind of fall: its amount and light, then the shared module's own rows.
const fallRows = (id, group, v) => [
  ...[['amount', 'Amount', 0, 1.6], ['light', 'Light on them', 0, 4]].map(([k, label, min, max]) => ({ id: `${id}.${k}`, label, type: 'slider', min, max, step: 0.01, value: v[k], persist: true, group, onInput: x => { v[k] = x; wake(); } })),
  ...moduleRows('precip', v, wake, { range: { radius: [0, 0.01, 0.0001] } }).map(r => ({ ...r, id: r.id.replace('precip', id), group })),
];
const streetRow = (id, label, group = 'Night light') => ({ id: `street.${id}`, label, type: 'slider', min: 0, max: 3, step: 0.01, value: STREET[id], persist: true, group, onInput: v => { STREET[id] = v; dirtyLook = true; wake(); } });
const mixRow = (id, label, group = 'Sound') => ({ id: `mix.${id}`, label, type: 'slider', min: 0, max: 1.5, step: 0.01, value: MIX[id], persist: true, group, onInput: v => { MIX[id] = v; } });
// Vancouver's towers wear low-e glass with a teal cast.
GLASS.teal = 0.6;
const glassRow = (id, label, min, max, step, group = 'Window glass') => ({
  id: `pane.${id}`, label, type: 'slider', min, max, step, value: GLASS[id], persist: true, ...(group ? { group } : {}),
  onInput: v => { GLASS[id] = v; glassSync(); wake(); },
});
const lookRow = (id, label, min, max, step, group) => ({
  id, label, type: 'slider', min, max, step, value: LOOK[id], persist: true, ...(group ? { group } : {}),
  onInput: v => { LOOK[id] = v; dirtyLook = true; wake(); },
});
/* ---------- focus ---------- */
// What the lens holds sharp; the focus travels there.
const FOCUS = { on: 'tower', at: CAM.dist, speed: 0, aim: CAM.dist, next: 0, centre: null, centreAt: 0 };
const focusRow = () => ({ type: 'choice', id: 'focusOn', label: 'Focus', value: 'tower',
  options: [{ value: 'tower', label: 'Tower' }, { value: 'near', label: 'Neighbour' }, { value: 'far', label: 'Far towers' }, { value: 'city', label: 'City' }, { value: 'point', label: 'Pointer' }, { value: 'all', label: 'All sharp' }],
  onPick: v => { FOCUS.on = v; poke(); } });
const depthOf = v => (v.x - camera.position.x) * AHEAD.x + (v.y - camera.position.y) * AHEAD.y + (v.z - camera.position.z) * AHEAD.z;
const AHEAD = new THREE.Vector3();
// The distance to the thing in focus, in metres.
function focusAim(now) {
  camera.getWorldDirection(AHEAD);
  const tower = t => depthOf(t.group.position) - 12;
  if (FOCUS.on === 'near' && field.near[1]) return tower(field.near[1]);
  if (FOCUS.on === 'far') return CAM.dist + 330;
  if (FOCUS.on === 'city') return CAM.dist + 1500;
  if (FOCUS.on === 'point') {
    // A ray is dear, so the pointer is read five times a second.
    if (now < FOCUS.next || HAND.x === undefined) return FOCUS.aim;
    FOCUS.next = now + 200;
    const r = stage.getBoundingClientRect();
    NDC.set(((HAND.x - r.left) / r.width) * 2 - 1, -((HAND.y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(NDC, camera);
    const hit = ray.intersectObjects(field.pickables, false)[0];
    return hit ? depthOf(hit.point) : CAM.dist + 1500;
  }
  // The tower: the face at the middle of the picture, read five times a second; the tower's own middle if the ray misses.
  if (now >= FOCUS.centreAt) {
    FOCUS.centreAt = now + 200;
    ray.setFromCamera(CENTRE, camera);
    const hit = ray.intersectObjects(field.pickables, false)[0];
    FOCUS.centre = hit ? depthOf(hit.point) : null;
  }
  return FOCUS.centre ?? depthOf(field.near[0].group.position) - 10;
}

/* ---------- Film: the shared look, off by default (Tom, 2026-12-15: it brought moire) ---------- */
let film = null, filmOn = false;
try { filmOn = localStorage.getItem(`stimming.${ID}.look`) === 'film'; } catch { /* storage is off */ }
const filmRow = () => ({ type: 'choice', id: 'look', label: 'Look', hint: '30 frames a second, with grain.', value: filmOn ? 'film' : 'lively', persist: true,
  options: [{ value: 'lively', label: 'Lively' }, { value: 'film', label: 'Film' }], onPick: v => { filmOn = v === 'film'; film?.set(filmOn ? film.look : null); dirtyLook = true; wake(); } });
// A new context needs a new Film; a lost one is already dead.
function filmMake() {
  try { film?.dispose(); } catch { /* the context is gone */ }
  film = makeFilm(renderer.getContext(), { look: null, toy: ID });
  film.set(filmOn ? film.look : null);
}
// Reduced motion draws no Film.
const filmLive = () => !!film?.on && !reduced() && !psx;
const filmV = new THREE.Vector3();
// Film filters the screen in place; the eye is CAM.dist from the hero's face.
function filmPass() {
  if (!filmLive()) return;
  const e = camera.matrixWorld.elements;
  filmV.set(-e[8], -e[9], -e[10]);
  film.render(performance.now(), { proj: camera.projectionMatrix.elements, projInv: camera.projectionMatrixInverse.elements, view: camera.matrixWorldInverse.elements, world: e, dist: CAM.dist });
  renderer.resetState();
}

// Each row's own value is the start value, so a reset reads it back.
let DEV_LIST = [];
const BAR_START = { focusOn: 'tower', busy: LOOK.busy, light: 1 };
const rowsWithValue = () => DEV_LIST.filter(r => 'value' in r);
function resetAll() {
  for (const [id, v] of Object.entries(BAR_START)) ui.setting(id)?.set(v, true);
  // The roof row reloads the page, so it goes last and only on a change.
  for (const r of rowsWithValue()) if (r.id !== 'roof') ui.setting(r.id)?.set(r.value, true);
  if (ui.setting('roof')?.value) ui.setting('roof').set(false, true);
  dirtyLook = true;
  aim();
  wake();
}
async function copyAll() {
  const all = { toy: ID, tower: VISIT };
  for (const id of [...Object.keys(BAR_START), ...rowsWithValue().map(r => r.id)]) all[id] = ui.setting(id)?.value;
  const textOut = JSON.stringify(all, null, 1);
  try { await navigator.clipboard.writeText(textOut); } catch {
    // No clipboard permission: select a field and copy it.
    const t = Object.assign(document.createElement('textarea'), { value: textOut });
    document.body.append(t);
    t.select();
    document.execCommand('copy');
    t.remove();
  }
}

/* ---------- slow TV ---------- */
// Left alone, the toy cuts from shot to shot; a touch gives the view back where it is.
// k: 1 in a shot, falling to 0 after it; low: 1 with the eye at the street.
const SHOT = { on: false, k: 0, low: 0, cut: false, t: 0, now: null, next: null, focus: 'tower' };
// A press in slow TV works a window; the cuts go on.
// Only a long, hard drag shakes the view loose: `pull` is that effort in pixels.
const HANDOVER = { until: 0 };
const TUG = { pull: 0, x: 0, y: 0, loose: 550 };
const inCuts = e => SHOT.on && slow.state === 'calm' && (e.target === stage || e.target === renderer?.domElement);
// These run before slow TV's own listeners, so it never sees the press.
addEventListener('pointerdown', e => {
  if (!inCuts(e)) return;
  e.stopImmediatePropagation();
  if (stroke || e.button) return;
  const hit = windowAt(e.clientX, e.clientY);
  stroke = { id: e.pointerId, hit, path: [[e.clientX, e.clientY]], kind: 'tap', t0: performance.now(), held: false, x: e.clientX, y: e.clientY, last: hit };
  TUG.pull = 0;
  try { stage.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer has no capture */ }
}, { capture: true });
addEventListener('pointermove', e => {
  if (!stroke || stroke.id !== e.pointerId || !e.buttons || !inCuts(e)) return;
  e.stopImmediatePropagation();
  const dx = e.clientX - stroke.x, dy = e.clientY - stroke.y, [x0, y0] = stroke.path[0];
  stroke.x = e.clientX; stroke.y = e.clientY;
  if (stroke.kind === 'tap' && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) stroke.kind = 'tug';
  if (stroke.kind !== 'tug') return;
  TUG.pull += Math.hypot(dx, dy);
  // The picture gives a little under the hand.
  TUG.x -= dx * perPixel() * 0.18; TUG.y += dy * perPixel() * 0.18;
  if (TUG.pull < TUG.loose) return;
  Object.assign(stroke, { kind: 'look', way: undefined });
  HAND.vy = HAND.vyaw = 0; HAND.at = performance.now();
  slow.touch();
}, { capture: true, passive: true });
addEventListener('wheel', e => { if (inCuts(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true, passive: false });
// The bar and its sheets never break off the opening: a visitor can open Settings while it plays.
// These run before slow TV's own listeners; they only note the moment, so the bar still gets its click.
let chromeAt = -1e9;
const onChrome = e => {
  const el = e.target;
  if (!(el instanceof Element)) return false;
  return e.type === 'keydown' ? !!el.closest('.stim-bar, .sg-bar, .sg-sheet, input, select, textarea, button, [role="dialog"]') : !stage.contains(el);
};
for (const t of ['pointerdown', 'keydown', 'wheel', 'pointermove']) addEventListener(t, e => { if (onChrome(e)) chromeAt = performance.now(); }, { capture: true, passive: true });
const slow = slowTV({ toy: ID, el: stage,
  onCalm: () => startCuts(), onWake: () => {
    if (SHOT.on && SHOT.now?.kind === 'opening' && performance.now() - chromeAt < 40) { queueMicrotask(() => slow.jump('calm')); return; }
    endCuts(); tv.play(visible && !reduced()); air.show(visible); poke(); },
  onSleep: () => { tv.play(false); air.show(false); } });
// The toy's name shows once, halfway through the opening.
const word = document.getElementById('word');
// The opening fades to black, then the next shot fades in from it.
const dip = document.getElementById('dip'), DIP_S = 1.05;
// The rare rooms of a tower never change: one look per tower.
const RARE = new WeakMap();
// Slow TV finds the impossible room as one more rare room.
const withEgg = r => eggs?.rare ? { ...r, rare: [eggs.rare, ...r.rare] } : r;
function startCuts() {
  // The cuts look into rooms, so they wait for the full ones.
  if (!started || reduced() || SHOT.on || NOTE.on || field.lite) return;
  const t = field.near[0];
  t.group.updateMatrixWorld();
  SHOT.next = makeCutter({ tower: t, top: scanTop(), low: t.podiumH + 12, hx: heroX(), hz: HERO.z, life, rooms: withEgg(RARE.get(t) ?? (RARE.set(t, rareRooms(t.homes)), RARE.get(t))), dist: CAM.dist, rise: CAM.rise,
    // The picture's size in metres, for a lens of one millimetre.
    frame: () => { const h = tall(36 * CAM.dist, W / H); return { w: h * W / H, h }; } });
  SHOT.on = true; SHOT.k = 1; SHOT.now = null; SHOT.focus = FOCUS.on;
  wake();
}
function endCuts() {
  if (!SHOT.on) return;
  SHOT.on = false;
  SHOT.now?.restore?.();
  // The name leaves quickly, and the view takes its time giving itself over to the hand.
  word.style.transition = 'opacity 0.35s ease';
  setTimeout(() => { word.style.transition = ''; }, 500);
  HANDOVER.until = performance.now() + 2400;
  word.classList.remove('on');
  dip.classList.remove('on');
  TUG.x = TUG.y = TUG.pull = 0;
  FOCUS.on = SHOT.focus;
  HAND.home = true;
  aim();
}
/* ---------- the article ---------- */
// The i key twice: the view glides to the roof and the article opens beside it.
const NOTE = { on: false, at: -1e9, was: null, ease: 1.5 };
/** @type {ReturnType<typeof makeArticle> | null} */
let article = null;
function openNote() {
  if (!started || NOTE.on) return;
  endCuts();
  article ??= makeArticle({ stage, toy: 'Sonder', base: new URL('./', import.meta.url).href, load: () => import('./article.js') });
  NOTE.was = { y: CAM.y, yaw: CAM.yaw, mm: CAM.mm, px: HAND.px, py: HAND.py, focus: FOCUS.on };
  NOTE.on = true;
  noteView();
  article.setView('wide');
  article.open({ id: 'sonder', name: 'Sonder', type: '', place: null, latin: null, rows: [], wiki: null, colour: null, compare: null });
}
// The roof at the upper left, open sky on the right; a phone holds it in the middle, high up.
function noteView() {
  const slim = W <= 640;
  FOCUS.on = 'tower';
  CAM.mm = MM[0]; CAM.yaw = 28;
  const span = spanOf(), high = tall(span, W / H), own = Math.sin(CAM.yaw / PAN[0] * Math.PI / 2) * CAM.pan * span * Math.min(1, W / H);
  CAM.y = scanTop() - high * (slim ? 0.36 : 0.22);
  HAND.home = false; HAND.py = 0;
  HAND.px = (slim ? 0 : 0.265) * span - own;
  aim();
  poke();
}
// back: the view returns to where it was; a drag keeps it where it is.
function closeNote(back = true) {
  if (!NOTE.on) return;
  NOTE.on = false;
  article?.close();
  const { focus, px, py, ...cam } = NOTE.was;
  FOCUS.on = focus;
  if (back) { Object.assign(CAM, cam); HAND.px = px; HAND.py = py; NOTE.at = -1e9; }
  aim();
  poke();
}
stage.addEventListener('click', e => { if (e.target?.closest?.('.a-hint')) closeNote(); });
// The article's line in the ? sheet opens it too; a phone has no i key.
const READ = 'Read the article';
// The bar builds its sheets late, so this runs once the page has started.
const noteRow = () => { for (const row of document.querySelectorAll('.sg-how-row')) {
  if (row.lastElementChild?.textContent !== READ) continue;
  row.classList.add('note-row');
  row.setAttribute('role', 'button');
  row.tabIndex = 0;
  const go = () => { dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); openNote(); };
  row.addEventListener('click', go);
  row.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
} };

// Moves the shot on. The end of one is a straight cut to the next.
function cuts(dt) {
  if (!SHOT.on) { if (SHOT.k) { SHOT.k *= Math.exp(-dt / 0.7); SHOT.low *= Math.exp(-dt / 0.7); if (SHOT.k < 0.002) SHOT.k = SHOT.low = 0; } return; }
  // In the run-out before sleep the last shot slows to a stop.
  const pace = slow.state === 'settle' ? Math.max(0, 1 - slow.outMs / 15000) : 1;
  SHOT.t += dt * pace;
  if (!SHOT.now || SHOT.t >= SHOT.now.secs && pace === 1) { SHOT.now?.restore?.(); SHOT.now = SHOT.next(); SHOT.t = 0; SHOT.cut = true; }
  dip.classList.toggle('on', SHOT.now.kind === 'opening' && SHOT.t > SHOT.now.secs - DIP_S);
  // A pull fades out over a second and a half, and the picture springs back.
  TUG.pull *= Math.exp(-dt / 1.5);
  for (const k of ['x', 'y']) TUG[k] *= Math.exp(-dt / 0.5);
  const { from: a, to: b, secs, rack, ease, light, mark } = SHOT.now, u = Math.min(1, SHOT.t / secs), own = ease?.(SHOT.t);
  if (light && !light.done && SHOT.t >= light.at) { light.done = true; light.on(); }
  const sparks = SHOT.now.sparks;
  while (sparks?.length && SHOT.t >= sparks[0].at) sparks.shift().on();
  word.classList.toggle('on', !!mark && SHOT.t > mark[0] && SHOT.t < mark[1]);
  const at = k => k === 'mm' && own ? own.mm : (a[k] ?? 0) + ((b[k] ?? 0) - (a[k] ?? 0)) * (own ? k === 'yaw' ? own.turn : own.aim : u);
  FOCUS.on = rack ? (u < 0.4 ? 'city' : 'tower') : 'tower';
  CAM.y = VIEW.y = at('y'); CAM.yaw = VIEW.yaw = at('yaw'); CAM.mm = at('mm'); VIEW.span = spanOf();
  HAND.px = VIEW.px = at('px') + TUG.x; HAND.py = VIEW.py = TUG.y; VIEW.side = 0; SHOT.low = a.low ?? 0;
  for (const k of Object.keys(SPEED)) SPEED[k] = 0;
}
const heroX = () => HERO.x + CAM.x + field.near[0].cx * Math.cos(field.near[0].group.rotation.y);
const ui = initPage({ id: ID, bar: {
  actions: [{ verb: 'lives', key: 'L', onPress: () => { ui.action('lives').pressed = lives.toggle(); poke(); } }],
  settings: [focusRow(), { id: 'busy', label: 'Light changes', hint: 'How often windows turn on and off.', type: 'slider', min: 0, max: 1, step: 0.01, value: LOOK.busy, persist: true, onInput: v => { LOOK.busy = v; life?.busy(v); wake(); } }, { id: 'light', label: 'Window light', type: 'slider', min: 0.1, max: 1.5, step: 0.01, value: 1, persist: true, onInput: v => { GLASS.light = v; glassSync(); dirtyLook = true; wake(); } }],
  quality: true,
  performance: [filmRow(), aaRow()],
  dev: DEV_LIST = [
    { id: 'copyAll', label: 'All settings', type: 'button', text: 'Copy JSON', hint: 'Copies every setting.', onClick: copyAll, group: 'Save and reset' },
    { id: 'resetAll', label: 'Start values', type: 'button', text: 'Reset all', hint: 'Puts every setting back.', onClick: resetAll, group: 'Save and reset' },
    // Groups: the world, what lights it, the lens, the hand, the picture, the sound.
    { id: 'viewer', label: 'Tower model viewer', type: 'link', href: './viewer.html', group: 'Tower' },
    { id: 'roof', label: 'Roof terrace (reloads)', type: 'toggle', group: 'Tower', value: false, persist: true, onToggle: () => location.reload() },
    { id: 'cutsNow', label: 'Slow TV', type: 'button', text: 'Start now', hint: 'Starts the cuts. A long, hard drag or a key ends them.', onClick: () => slow.jump('calm'), group: 'Slow TV' },
    ...slow.devRows(),
    ...(psx?.rows(() => { dirtyLook = true; wake(); }) ?? []),
    { id: 'res', label: 'Render scale (%)', hint: '0 is automatic. 100 draws one pixel for each pixel of the screen.', type: 'slider', min: 0, max: 200, step: 5, value: LOOK.res, persist: true, group: 'Picture', onInput: v => { LOOK.res = v; resize(); } },
    lookRow('folkMs', 'Figures redraw (ms)', 15, 250, 5, 'Picture'),
    lookRow('veil', 'Darken the rest', 0, 0.7, 0.01, 'Tower'),
    lookRow('dimmer', 'Room dimmer', 0, 1, 0.01, 'Night light'),
    lookRow('hour', 'Hour', 0, 24, 0.05, 'Time and weather'),
    lookRow('storm', 'Rain', 0, 1, 0.01, 'Time and weather'),
    lookRow('snow', 'Snow', 0, 1, 0.01, 'Time and weather'),
    lookRow('fogK', 'Fog', 0, 1, 0.01, 'Time and weather'),
    ...fallRows('rain', 'Rain drops', RAIN),
    ...fallRows('snow', 'Snowflakes', SNOW),
    // The inlet past the city: calm values; the storm adds to them.
    ...moduleRows('water', WATERV, () => { dirtyLook = true; wake(); }),
    // The wet glass trial's own rows, with ?pane=sim or ?pane=lens.
    ...(WET_PANE || WET_GLASS ? [['grow', 'Drop scale', 0.5, 6], ['rain', 'Rain on glass', 0, 3], ...(WET_PANE ? [['fog', 'Fog on glass', 0, 1]] : [['tile', 'Tile size, m', 0.5, 8], ['bend', 'Bend', 0, 4], ['slant', 'Wind slant', 0, 4]])].map(([k, label, min, max]) => ({ id: `pane.sim.${k}`, label, type: 'slider', min, max, step: 0.01, value: PANE[k], persist: true, group: 'Wet window', onInput: v => { PANE[k] = v; wake(); } })) : []),
    lookRow('glow', 'City glow', 0, 3, 0.01, 'Night light'),
    streetRow('spill', 'Street glow'),
    lookRow('cloudGlow', 'City glow on clouds', 0, 5, 0.05, 'Night light'),
    lookRow('amb', 'Sky light', 0, 4, 0.01, 'Night light'),
    lookRow('sheen', 'Glass sheen', 0, 4, 0.01, 'Night light'),
    ...moduleRows('sky', SKYV, () => { dirtyLook = true; wake(); }, { only: ['skCover', 'stars', 'hazeD', 'hazeH'], range: { hazeD: [0, 0.004, 0.00005], hazeH: [20, 600, 1] } }),
    glassRow('shine', 'Shine', 0, 4, 0.01, 'Window glass'),
    glassRow('city', 'Mirrored city', 0, 3, 0.01, 'Window glass'),
    glassRow('ghost', 'Double pane', 0, 1, 0.01, 'Window glass'),
    glassRow('lean', 'Pane lean', 0, 4, 0.01, 'Window glass'),
    glassRow('wave', 'Uneven glass', 0, 3, 0.01, 'Window glass'),
    glassRow('fuzz', 'Fuzziness', 0, 1, 0.01, 'Window glass'),
    glassRow('dust', 'Dust', 0, 1, 0.01, 'Window glass'),
    glassRow('fog', 'Fogged panes', 0, 1, 0.01, 'Window glass'),
    glassRow('teal', 'Teal glass', 0, 1, 0.01, 'Window glass'),
    glassRow('far', 'Far window light', 0, 3, 0.01, 'Window glass'),
    glassRow('bounce', 'Light bounce in rooms', 0, 3, 0.01, 'Night light'),
    glassRow('porch', 'Balcony light', 0, 3, 0.01, 'Night light'),
    camRow('mm', 'Lens (mm)', MM[0], MM[1], 1, 'Lens and blur'),
    camRow('stop', 'Aperture (f)', 0.3, 16, 0.1, 'Lens and blur'),
    camRow('focus', 'Focus offset (m)', -60, 400, 0.5, 'Lens and blur'),
    camRow('bokeh', 'Bokeh size', 0, 12, 0.1, 'Lens and blur'),
    camRow('punch', 'Bright discs', 0, 12, 0.1, 'Lens and blur'),
    camRow('blades', 'Blades (0 round)', 0, 9, 1, 'Lens and blur'),
    camRow('y', 'Height (m)', 2, 130, 0.1, 'Camera place'),
    camRow('yaw', 'Orbit (deg)', -180, 180, 0.1, 'Camera place'),
    camRow('dist', 'Distance (m)', 80, 400, 0.5, 'Camera place'),
    camRow('x', 'Across (m)', -40, 40, 0.1, 'Camera place'),
    camRow('pitch', 'Look up (deg)', -8, 8, 0.05, 'Camera place'),
    camRow('roll', 'Roll (deg)', -15, 15, 0.1, 'Camera place'),
    camRow('rise', 'Eye below aim', -1.2, 1.2, 0.01, 'Camera place'),
    camRow('turnK', 'Turn speed', 0.2, 3, 0.05, 'Hand and weight'),
    camRow('dragK', 'Drag speed', 0.2, 3, 0.05, 'Hand and weight'),
    camRow('zoomK', 'Zoom speed', 0.2, 3, 0.05, 'Hand and weight'),
    camRow('ease', 'Weight (s)', 0.05, 2, 0.01, 'Hand and weight'),
    camRow('glide', 'Glide (s)', 0, 1.2, 0.01, 'Hand and weight'),
    camRow('pan', 'Off centre', -0.5, 0.5, 0.01, 'Hand and weight'),
    camRow('lean', 'Mouse lean (m)', 0, 20, 0.1, 'Hand and weight'),
    camRow('wobble', 'Handheld sway', 0, 2, 0.01, 'Hand and weight'),
    { id: 'curve', label: 'Tone curve', type: 'choice', display: 'segments', value: 'aces', persist: true, group: 'Picture', options: [{ value: 'aces', label: 'ACES' }, { value: 'soft', label: 'Soft' }, { value: 'agx', label: 'AgX' }], onPick: v => { LOOK.curve = CURVES.indexOf(v); dirtyLook = true; wake(); } },
    lookRow('expo', 'Exposure', 0.3, 4, 0.01, 'Picture'),
    lookRow('bloom', 'Bloom', 0, 1.5, 0.01, 'Picture'),
    lookRow('threshold', 'Bloom threshold', 0, 4, 0.01, 'Picture'),
    lookRow('grain', 'Grain', 0, 0.3, 0.005, 'Picture'),
    ...(!psx ? [lookRow('shadows', 'Night shadows', 0, 2, 0.05, 'Picture')] : []),
    ...filmRows(() => film, ID),
    mixRow('volume', 'City volume', 'Sound'),
    mixRow('street', 'Street traffic'),
    mixRow('road', 'Road'),
    mixRow('night', 'Night air'),
    mixRow('roof', 'Rooftop rumble'),
    mixRow('concert', 'Distant concert'),
  ],
  keys: [['click', 'shutter'], ['hold', 'light'], ['double-click', 'party'], ['drag', 'look'], ['right-drag', 'shift'], ['scroll', 'zoom']],
  help: [['click', 'Click: shutter'], ['hold', 'Hold: light'], ['double-click', 'Twice: party. Three times: light show'], ['drag', 'Drag: move and turn'], ['right-drag', 'Right-drag: shift the view'], ['shift + drag', 'Shift-drag: a wave of lights'], ['scroll', 'Scroll or pinch: zoom'], ['arrows', 'Arrows: move and turn'], ['L', 'Show names and lives'], [matchMedia('(pointer: coarse)').matches ? 'tap' : 'i i', 'Read the article']],
} });
for (const k of Object.keys(LOOK)) if (k !== 'curve') LOOK[k] = ui.setting?.(k)?.value ?? LOOK[k];
LOOK.curve = Math.max(0, CURVES.indexOf(ui.setting?.('curve')?.value ?? 'aces'));
AA.mode = ui.setting?.('aa')?.value ?? AA.mode;
// Stored camera rows count only in Dev; a player gets the set view.
if (qs.has('dev')) for (const k of Object.keys(CAM)) CAM[k] = ui.setting?.(`cam.${k}`)?.value ?? CAM[k];
readRows(ui, 'sky', SKYV);
readRows(ui, 'water', WATERV);
for (const k of Object.keys(MIX)) MIX[k] = ui.setting?.(`mix.${k}`)?.value ?? MIX[k];
for (const [id, v] of [['rain', RAIN], ['snow', SNOW]]) for (const k of Object.keys(v)) v[k] = ui.setting?.(`${id}.${k}`)?.value ?? v[k];
for (const k of Object.keys(STREET)) STREET[k] = ui.setting?.(`street.${k}`)?.value ?? STREET[k];
const air = makeSound();
// The sound plays by default, quietly, from the intro on (Tom, 2026-12-15); a stored choice wins.
try { if (localStorage.getItem(`stimming.${ID}.sound`) === null) ui.sound.set(true); } catch { /* storage is optional */ }
for (const k of Object.keys(GLASS)) GLASS[k] = ui.setting?.(`pane.${k}`)?.value ?? GLASS[k];
if (WET_PANE || WET_GLASS) for (const k of Object.keys(PANE)) PANE[k] = ui.setting?.(`pane.sim.${k}`)?.value ?? PANE[k];
GLASS.light = ui.setting?.('light')?.value ?? 1;
FOCUS.on = ui.setting?.('focusOn')?.value ?? 'tower';
// Only the Dev sheet changes the hour.
if (!qs.has('dev')) LOOK.hour = 21.8;
glassSync();
const introDone = playIntro({ ready: pageReady() });

/* ---------- the lives layer ---------- */
const lives = makeLives({ stage, reduced, wake: () => wake(), cover: () => ui.cover(), state: (s, f, c) => life.state(s, f, c), bare: (s, f, c) => life.bare(s, f, c), go: lookIn });
ui.action('lives').pressed = false;
// Moves the view to one window, and with null back to where it was.
let lookWas = null;
function lookIn(at) {
  endCuts();
  if (!at) { if (lookWas) { const { px, py, ...cam } = lookWas; Object.assign(CAM, cam); HAND.px = px; HAND.py = py; } lookWas = null; }
  else {
    lookWas ??= { y: CAM.y, yaw: CAM.yaw, mm: CAM.mm, px: HAND.px, py: HAND.py };
    CAM.mm = 620; CAM.y = at.y;
    CAM.yaw = at.yaw + Math.round((CAM.yaw - at.yaw) / 360) * 360;
    aim();
    // The swing's own pan comes off, so the window lands in the middle.
    const a = CAM.yaw * DEG, arc = Math.abs(CAM.yaw), k = clamp((arc - PAN[1]) / (PAN[2] - PAN[1]), 0, 1), own = Math.sign(CAM.yaw) * Math.sin(Math.min(1, arc / PAN[0]) * Math.PI / 2) * (1 - k * k * (3 - 2 * k)) * CAM.pan * spanOf() * Math.min(1, W / H);
    HAND.px = (at.x - heroX()) * Math.cos(a) - (at.z - HERO.z) * Math.sin(a) - own; HAND.py = 0;
  }
  HAND.home = false;
  aim();
  poke();
}

/* ---------- three ---------- */
let output = null;
let renderer = null, composer = null, bloom = null, grade = null, fxaa = null, smaa = null, scene = null, camera = null, sky = null, field = null, hemi = null, moon = null;
/** @type {ReturnType<typeof makeLife> | null} */
let life = null;
/** @type {ReturnType<typeof makeEggs> | null} */
let eggs = null;
// A window in the picture, at a random place.
function anyWindow() {
  const r = stage.getBoundingClientRect();
  for (let k = 0; k < 24; k++) { const h = windowAt(r.left + r.width * (0.2 + 0.6 * Math.random()), r.top + r.height * (0.2 + 0.6 * Math.random())); if (h?.slot === field.near[0].slot && h.floor > 3) return h; }
  return null;
}
function hatch() {
  let storage = null;
  try { storage = localStorage; } catch { /* storage is off */ }
  eggs = makeEggs({ tower: field.near[0], life, book, folk: book.folkU, keep, rng: Math.random, storage, force: qs.get('egg'), seen: anyWindow,
    // An event needs the tower in the picture, and no opening shot.
    calm: () => !reduced() && !NOTE.on && VIEW.span > 26 && !SHOT.now?.mark && clock > PARTY.end });
}
const trash = [];
const keep = o => { trash.push(o); return o; };
const U = {
  uFogC: { value: new Vector3() }, uSky: { value: new Vector3() }, uCam: { value: new Vector3() },
  uAmb: { value: new Vector3() }, uSheen: { value: new Color() },
  uHazeD: { value: SKYV.hazeD }, uHazeH: { value: SKYV.hazeH }, uRoomT: { value: 0 },
};
const book = makeRoomBook(1024);
// The TVs play four of our toys' loops.
const tv = makeTv('../shared/loops/');
book.tvU.value = tv.texture;
let dirtyLook = true, folk = null, dof = null, precip = null, street = null;
let sceneTarget = null;
// The city seen from the tower, for the glass to mirror.
let veil = null;
let cube = null, cubeCam = null, envDirty = true, envAt = 0, envSeen = '';

// The model that stands as the main tower, or null for our own.
let MAIN = null;
function build() {
  renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  folk = makeFolk(renderer);
  book.folkU.value = folk.texture;
  renderer.domElement.addEventListener('webglcontextrestored', () => { filmMake(); folk?.dispose(); folk = makeFolk(renderer); book.folkU.value = folk.texture; envDirty = true; wake(); });
  filmMake();
  stage.appendChild(renderer.domElement);
  scene = new Scene();
  scene.fog = new FogExp2(0x000000, 0.0012);
  camera = new PerspectiveCamera(46, 1, 10, 12000);
  hemi = new HemisphereLight(0xffffff, 0x101010, 1);
  moon = new DirectionalLight(0xb8c8ff, 0.1);
  moon.position.set(300, 400, -500);
  scene.add(hemi, moon);
  sky = makeSky(keep, U);
  scene.add(sky.mesh);
  life = makeLife(book, seeded(7), { reduced });
  life.busy(LOOK.busy);
  field = makeField(U, keep, book, life, { visit: VISIT, main: MAIN, terrace: ui.setting?.('roof')?.value === true });
  scene.add(field.group);
  life.watch(() => field.inView(camera));
  hatch();
  // A thin veil behind the hero: everything past it darkens a little.
  veil = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1)), keep(new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, depthWrite: false, fog: false, toneMapped: false })));
  veil.renderOrder = 5;
  veil.frustumCulled = false;
  scene.add(veil);
  // Only the scene needs edge samples and a depth texture.
  sceneTarget = keep(new WebGLRenderTarget(2, 2, { type: HalfFloatType, samples: psx ? 0 : 4, depthTexture: new THREE.DepthTexture(2, 2) }));
  composer = new EffectComposer(renderer, new WebGLRenderTarget(2, 2, { type: HalfFloatType, depthBuffer: false }));
  precip = makePrecip(keep, U);
  scene.add(precip.group);
  const pod = field.near[0].podium;
  street = makeStreet({ group: field.near[0].group, half: [pod.w / 2, pod.d / 2], mid: [pod.cx, pod.cz] });
  scene.add(street.group);
  dof = keep(bokehPass(THREE, { Pass, FullScreenQuad }, camera));
  // A pixel of Inf or NaN (half floats, some Windows drivers) must not reach the blur, the grade or the film: scrub it here, once.
  const guard = keep(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv; ${FLASHGUARD} void main() { vec4 t = texture2D(tDiffuse, vUv); gl_FragColor = vec4(fgSafe(t.rgb), t.a); }` }));
  // Bloom reads in place. Feed it without a fullscreen copy.
  composer.addPass(new class extends Pass {
    needsSwap = false;
    setSize(w, h) {
      sceneTarget.setSize(w, h);
      dof.setSize(w, h);
    }
    render(r, write, read) {
      r.setRenderTarget(sceneTarget);
      r.render(scene, camera);
      if (dof.enabled) dof.render(r, write, sceneTarget);
      guard.render(r, read, dof.enabled ? write : sceneTarget);
    }
  }());
  bloom = bloomPass(THREE, UnrealBloomPass, { strength: LOOK.bloom, radius: 0.55, threshold: LOOK.threshold, renderer, dirt: 0.6 });
  composer.addPass(bloom);
  grade = filmGrade(THREE, ShaderPass, { tint: SHADOW_TINT, vig: 0.5, vigIn: 0.4, grain: LOOK.grain });
  composer.addPass(grade);
  // Trial, ?pane=lens: the view through a wet lens, Rain on glass's pane.
  if (WET_PANE) composer.addPass(wetPanePass(() => { const w = weather(LOOK.storm, { fog: LOOK.fogK }); return { rain: Math.max(w.air, LOOK.snow * 0.3), wind: w.wind, fog: LOOK.fogK }; }));
  // The shared tone curve: ACES, then sRGB and a dither against bands.
  output = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uExposure: { value: 1 }, uCurve: { value: LOOK.curve } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: OUTPUT_FS });
  composer.addPass(output);
  // Room interiors are drawn in a shader, so MSAA misses their edges: SMAA or FXAA smooths the finished picture (the Edges setting), then the dither.
  smaa = new SMAAPass(1, 1);
  composer.addPass(smaa);
  fxaa = new ShaderPass(FXAAShader);
  composer.addPass(fxaa);
  composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: DITHER_FS }));
  applyAA();
  psx?.build({ composer, renderer, bloom, grade, off: [dof, output, smaa, fxaa] });
}
function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// The night runs 0 at dusk to 1 at 3 a.m.; a day hour counts as dusk.
const nightAt = h => h > 5 && h < 19.6 ? 0 : Math.min(1, ((h - 19.6 + 24) % 24) / 7.4);
// The night sets the sky, the lights, the haze and the lit share.
function applyLook() {
  dirtyLook = false;
  const h = LOOK.hour % 24, D = dayAt(h), day = D.day, w = weather(LOOK.storm, { fog: LOOK.fogK });
  // The night runs 0 at dusk to 1 at 3 a.m.; a day hour counts as dusk.
  const n = nightAt(h);
  const wetSky = w.clouds * Math.min(1, LOOK.storm * 3 + LOOK.snow);
  // Rain and snow bring more cloud than the slider's own.
  const s = sky.set(n, { glow: LOOK.glow, stars: SKYV.stars * (1 - wetSky), cover: Math.max(SKYV.skCover, wetSky, LOOK.snow * 0.8), cloudGlow: LOOK.cloudGlow }, h);
  // Daylight drowns the lamps behind the glass.
  DIM.day = 1 - 0.85 * day;
  glassSync();
  street.set(day);
  life.night(n, day);
  life.dimmer(LOOK.dimmer);
  // String lights and lamps go out as the day comes.
  const dusk = 1 - Math.min(1, day * 1.6);
  for (const t of field.near) for (const o of t.group.children) {
    if (o.name === 'halos') o.visible = dusk > 0.3;
    else if (o.name === 'bulbs') o.material.color.setScalar(0.06 + 0.94 * dusk);
  }
  // The haze takes the low sky and the city's glow.
  const glow = sky.u.uGlow.value;
  U.uFogC.value.fromArray(s.anti).multiplyScalar(0.9).add(glow.clone().multiplyScalar(0.7));
  scene.fog.color.setRGB(U.uFogC.value.x, U.uFogC.value.y, U.uFogC.value.z);
  U.uHazeD.value = SKYV.hazeD + w.fogD * 0.5 + 0.0012 * Math.max(LOOK.storm, LOOK.snow * 0.8);
  U.uHazeH.value = SKYV.hazeH;
  field.shore.water(w);
  psx?.haze(U, scene);
  // Sky light on the towers: the zenith, and the city glow from below.
  U.uAmb.value.fromArray(s.zen).multiplyScalar((2.2 - 1.3 * day) * LOOK.amb).add(glow.clone().multiplyScalar(1.4 * LOOK.amb));
  U.uSky.value.copy(U.uAmb.value);
  U.uSheen.value.setRGB(s.anti[0] + glow.x * 2, s.anti[1] + glow.y * 2, s.anti[2] + glow.z * 2).multiplyScalar(LOOK.sheen);
  hemi.color.setRGB(s.zen[0], s.zen[1], s.zen[2]).multiplyScalar((10 - 8.2 * day) * LOOK.amb);
  hemi.groundColor.setRGB(glow.x, glow.y, glow.z).multiplyScalar(5 * LOOK.amb);
  hemi.intensity = 1;
  // The key light: the sun by day, brought round to the front; the moon by night.
  if (day > 0.02) { moon.color.setRGB(...D.light); moon.intensity = 2.4 * D.level * day * w.sunK; moon.position.set(D.sun[0] * 500, Math.max(0.15, D.sun[1]) * 500, 320); }
  else { moon.color.set(0xb8c8ff); moon.intensity = 0.1; moon.position.set(300, 400, -500); }
  // The mirrored city shows the sky and the towers: only a change in them redraws it.
  const envKey = JSON.stringify([LOOK.hour, LOOK.storm, LOOK.snow, LOOK.glow, LOOK.cloudGlow, LOOK.amb, LOOK.sheen, LOOK.fogK, LOOK.busy, GLASS.light, SKYV, STREET]);
  if (envKey !== envSeen) { envSeen = envKey; envDirty = true; }
  output.uniforms.uExposure.value = LOOK.expo * (1 - 0.4 * day);
  output.uniforms.uCurve.value = LOOK.curve;
  bloom.strength = LOOK.bloom;
  bloom.threshold = LOOK.threshold;
  // Ease the night grade before ACES closes the deepest shadows.
  const lift = psx ? 0 : (1 - day) * LOOK.shadows;
  grade.uniforms.uCon.value = GRADE_DEFAULTS.con - 0.08 * lift;
  grade.uniforms.uTint.value.fromArray(SHADOW_TINT).addScalar(0.0015 * lift);
  // Film brings its own grain, so the grade's grain stops.
  grade.uniforms.uGrain.value = filmLive() ? 0 : LOOK.grain;
  if (field.city) {
    field.city.u.uCityFog.value = U.uHazeD.value * 1.2;
    field.city.u.uWinK.value = (1 - 0.5 * n) * DIM.day * GLASS.light;
    field.city.u.uLampK.value = 1;
  }
}

/* ---------- camera ---------- */
let W = 1, H = 1, rung = 0;
// The lens by shape: a tall phone sees more sky, a wide one less.
// The lens fits the span across; a wide screen still sees ten floors.
const tall = (span, aspect) => Math.max(span / aspect, span * 0.65);
const lensFor = aspect => LOOK.fov || 2 * Math.atan(tall(VIEW.span, aspect) / 2 / CAM.dist) * 180 / Math.PI;
const scanTop = () => field ? field.near[0].top : 110;
function aim() {
  for (const [k, v] of [['y', 42], ['yaw', 0], ['mm', 250]]) if (!Number.isFinite(CAM[k])) CAM[k] = v;
  CAM.mm = clamp(CAM.mm, MM[0], MM[1]);
  // The picture's lower edge stays above the podium: no street.
  const half = tall(spanOf(), W / H) / 2, low = (field?.near[0].podiumH ?? 10) + half * 0.92, high = scanTop() + half * 0.1;
  CAM.y = low > high ? (low + high) / 2 : clamp(CAM.y, low, high);
  // The view goes all the way round; both angles wrap together.
  const lap = Math.round(CAM.yaw / 360) * 360;
  CAM.yaw -= lap;
  VIEW.yaw -= lap;
  if (!started) place(0, true);
}
// A handheld sway: three slow sines per axis, never a repeat in view.
// Slow sines only: a long lens turns fast ones into a judder.
const sway = (t, a, b, c) => Math.sin(t * a) * 0.6 + Math.sin(t * b + 1.7) * 0.3 + Math.sin(t * c + 4.1) * 0.1;
const DEG = Math.PI / 180;
// Eases the view after CAM, adds the sway, and places the camera.
// Returns true while the view still moves towards CAM.
function place(dt, snap) {
  // A critically damped pull: it starts slowly, lands softly, never overshoots.
  const pull = (key, to, ease) => {
    if (snap || reduced()) { VIEW[key] = to; SPEED[key] = 0; return; }
    const o = 2 / Math.max(0.03, ease), off = VIEW[key] - to, e = Math.exp(-o * dt), v = (SPEED[key] + o * off) * dt;
    SPEED[key] = (SPEED[key] - o * v) * e;
    VIEW[key] = to + (off + v) * e;
  };
  const slowly = NOTE.on ? NOTE.ease : performance.now() < HANDOVER.until ? Math.max(CAM.ease, 1.5) : CAM.ease;
  pull('y', CAM.y, slowly);
  // Under the hand the swing follows closely; let go, it settles with weight.
  pull('yaw', CAM.yaw, slowly * (stroke && stroke.kind !== 'tap' ? 0.35 : 0.75));
  pull('span', spanOf(), slowly);
  if (HAND.home) {
    const left = Math.exp(-dt / 2.6);
    HAND.px *= left; HAND.py *= left;
    if (Math.abs(HAND.px) + Math.abs(HAND.py) < 0.02) { HAND.px = HAND.py = 0; HAND.home = false; }
  }
  pull('px', HAND.px, slowly * 0.6);
  pull('py', HAND.py, CAM.ease * 0.6);
  pull('side', reduced() || SHOT.on || NOTE.on ? 0 : HAND.side, 2.2);
  camera.fov = lensFor(W / H);
  // Nothing stands between the eye and the hero: the lens cuts it away.
  camera.near = Math.max(10, CAM.dist - 62);
  camera.updateProjectionMatrix();
  const top = scanTop(), up = clamp((VIEW.y - top + 24) / 24, 0, 1), lv = clamp((VIEW.y - top + 60) / 36, 0, 1),
    // Near the roof the eye rises to the aim's height, so the rooms there are seen level.
    drop = CAM.rise * tall(VIEW.span, W / H) / 2 * (1 - lv * lv * (3 - 2 * lv)),
    // At the top the eye climbs over the edge and looks down on the roof.
    own = Math.max(4, VIEW.y - drop * (1 - up) + 46 * up * up * (3 - 2 * up)), eye = own + (7 - own) * SHOT.low, lean = VIEW.side * CAM.lean + VIEW.px * 0.3;
  const yaw = VIEW.yaw * DEG, w = reduced() ? 0 : CAM.wobble, t = clock;
  const hx = heroX();
  camera.position.set(hx + Math.sin(yaw) * CAM.dist + Math.cos(yaw) * lean, Math.max(4, eye + VIEW.py * 0.3) + w * 0.2 * sway(t, 0.21, 0.47, 0.83), HERO.z + Math.cos(yaw) * CAM.dist - Math.sin(yaw) * lean);
  // The view pans with the swing from the first degree: the tower leaves the centre.
  // It comes back to the centre at the tower's far side.
  const arc = VIEW.yaw - Math.round(VIEW.yaw / 360) * 360, ramp = (p, q) => { const x = clamp((Math.abs(arc) - p) / (q - p), 0, 1); return x * x * (3 - 2 * x); };
  const pan = Math.sign(arc) * Math.sin(Math.min(1, Math.abs(arc) / PAN[0]) * Math.PI / 2) * (1 - ramp(PAN[1], PAN[2])) * CAM.pan * VIEW.span * Math.min(1, W / H) * (1 - SHOT.k);
  if (field.face(yaw)) envDirty = true;
  const aside = VIEW.side * CAM.lean * 0.25 + pan + VIEW.px;
  camera.lookAt(hx + Math.cos(yaw) * aside, VIEW.y + VIEW.py, HERO.z - Math.sin(yaw) * aside);
  camera.rotateX(CAM.pitch * DEG + w * 0.06 * DEG * sway(t, 0.17, 0.39, 0.71));
  camera.rotateY(w * 0.08 * DEG * sway(t, 0.13, 0.31, 0.62));
  camera.rotateZ((CAM.roll + w * 0.12 * sway(t, 0.11, 0.27, 0.53)) * DEG);
  camera.updateMatrixWorld();
  U.uCam.value.copy(camera.position);
  // The veil faces the eye, just behind the hero.
  camera.getWorldDirection(veil.position).multiplyScalar(CAM.dist + 44).add(camera.position);
  veil.quaternion.copy(camera.quaternion);
  veil.scale.setScalar(VIEW.span * 6);
  veil.material.opacity = LOOK.veil;
  // A focus puller's hand: the plane glides in the log of the distance.
  FOCUS.aim = Math.max(20, focusAim(performance.now()));
  const to = Math.log(FOCUS.aim), from = Math.log(FOCUS.at), o = 2 / 0.7, gap = from - to, e = Math.exp(-o * dt), v = (FOCUS.speed + o * gap) * dt;
  if (snap || reduced() || SHOT.cut) { FOCUS.at = FOCUS.aim; FOCUS.speed = 0; SHOT.cut = false; }
  else { FOCUS.speed = (FOCUS.speed - o * v) * e; FOCUS.at = Math.exp(to + (gap + v) * e); }
  // A real lens: the blur circle at infinity, as a share of the frame's height.
  // Past 250 mm the blur stops growing, so a zoomed picture stays sharp.
  const f = Math.min(36 * CAM.dist / VIEW.span / 1000, 0.25), at = Math.max(20, FOCUS.at + CAM.focus);
  const ap = CAM.bokeh * f * f / (CAM.stop * (at - f)) / (0.036 * H / W) / 2;
  // A lens that blurs under a pixel (with room for what stands nearer than the focus) needs no pass.
  // Until the page starts the pass always runs, so its shaders compile behind the intro and no cut waits for them.
  dof.enabled = FOCUS.on !== 'all' && CAM.bokeh > 0 && (!started || ap * H * renderer.getPixelRatio() * 3 > 0.6);
  dof.look(Math.round(CAM.blades), CAM.punch);
  dof.set(at, ap);
  return Math.abs(HAND.px - VIEW.px) + Math.abs(HAND.py - VIEW.py) > 0.01 || Math.abs(CAM.y - VIEW.y) > 0.01 || Math.abs(CAM.yaw - VIEW.yaw) > 0.01 || Math.abs(spanOf() - VIEW.span) > 0.01;
}
// Slow-frame rungs: 1 and 2 take pixels, 3 takes detail. Film keeps its beat on all of them.
const RUNG_PR = [1, 0.85, 0.7, 0.7];
function tierNow() { return quality() === 'high' ? 'high' : rung > 2 || Math.min(W, H) < 500 ? 'low' : 'medium'; }
function resize() {
  if (!renderer) return;
  const r = stage.getBoundingClientRect();
  W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
  // A small plain screen draws at up to 1.5 times its size, for smooth edges.
  // Automatic keeps to a pixel budget; a render scale in Dev sets a share of the screen's own pixels instead.
  const base = LOOK.res > 0 ? Math.min(3, (window.devicePixelRatio || 1) * LOOK.res / 100) : Math.max(pixelRatio(W, H), Math.min(1.5, Math.sqrt(1.5e6 / (W * H))));
  const pr = psx ? psx.ratio(H) : rung ? (LOOK.res > 0 ? base : pixelRatio(W, H)) * RUNG_PR[rung] : base;
  renderer.setPixelRatio(pr);
  renderer.setSize(W, H, false);
  composer.setPixelRatio(pr);
  composer.setSize(W, H);
  grade.uniforms.uRes.value.set(W * pr, H * pr);
  fxaa.uniforms.resolution.value.set(1 / (W * pr), 1 / (H * pr));
  camera.aspect = W / H;
  field.tier(tierNow());
  sky.u.uClouds.value = tierNow() === 'low' ? 0 : 1;
  if (NOTE.on) noteView();
  lives.resize();
  aim();
  wake();
}

/* ---------- frame loop ---------- */
let folkAt = 0, fellAt = 0;
// The bench draws its own frames; the loop stays halted.
let benching = false;
const LOAD = { compile: 0, first: 0 };
const timed = async p => { const t = performance.now(); await p; LOAD.compile += performance.now() - t; };
let raf = 0, last = 0, visible = true, started = false, clock = 0;
// The picture stays hidden until the first shot holds its place, so no other view flashes before it.
let shown = false, warm = 0;
let lastInput = performance.now(), slowT = 0, slowAvg = 0, upT = 0;
// Draws the city round the hero into a cube, for every pane to mirror.
// It runs once after a change of light, never per frame.
function captureCity() {
  envDirty = false;
  if (!cube) { cube = new THREE.WebGLCubeRenderTarget(tierNow() === 'low' ? 512 : 1024, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); cubeCam = new THREE.CubeCamera(5, 12000, cube); }
  const hero = field.near[0].group, shown = hero.visible, was = U.uCam.value.clone();
  // The cube looks all round: nothing is culled for it.
  field.cull(null);
  book.envK.value = 0;
  book.envU.value = book.blank;
  hero.visible = veil.visible = precip.group.visible = false;
  cubeCam.position.set(HERO.x, 55, HERO.z);
  U.uCam.value.copy(cubeCam.position);
  sky.u.uSolid.value = 0;
  cubeCam.update(renderer, scene);
  sky.u.uSolid.value = 1;
  U.uCam.value.copy(was);
  hero.visible = shown;
  veil.visible = precip.group.visible = true;
  book.envU.value = cube.texture;
  book.envK.value = 1;
}
let wetGlass = null;
function render() {
  if (dirtyLook) applyLook();
  // A dragged slider waits for a quiet moment.
  if (envDirty && performance.now() - envAt > 400) { book.flush(renderer); captureCity(); envAt = performance.now(); }
  const still = reduced(), wet = weather(LOOK.storm), size = grade.uniforms.uRes.value;
  precip.step(still ? 0 : Math.min(0.1, Math.max(0, clock - fellAt)), still ? 3 : clock, { camera, dist: CAM.dist, hero: HERO, rain: wet.air, snow: LOOK.snow, wind: wet.wind * 1.6, w: size.x, h: size.y });
  fellAt = clock;
  book.flush(renderer);
  camera.updateMatrixWorld();
  field.cull(camera, grade.uniforms.uRes.value.y);
  sky.u.uT.value = clock;
  grade.uniforms.uSeed.value = (clock * 24) % 1000;
  psx?.frame(output.uniforms.uExposure.value);
  // Trial, ?pane=sim: rain on the tower's windows.
  // Only a close view runs the pane: from afar no drop shows.
  const mpp = 2 * Math.tan(camera.fov * Math.PI / 360) * CAM.dist / size.y, wetK = WET_GLASS ? clamp((0.02 - mpp) / 0.008, 0, 1) : 0;
  if (wetK > 0) {
    wetGlass ??= wetTile(t => { glassU.tWet.value = t; });
    wetGlass(renderer, { rain: Math.max(wet.air, LOOK.snow * 0.3), wind: wet.wind, fog: LOOK.fogK });
  }
  glassU.uWet.value = [glassU.tWet.value ? wetK : 0, PANE.tile, PANE.bend, 0];
  // The rain's own wind: it blows along x, a quarter of it along z.
  glassU.uWetWind.value = [0.97, 0.243, clamp(wet.wind / 15, 0, 1), PANE.slant];
  composer.render();
  filmPass();
}
// Film on an even beat: every second, third or fourth screen refresh.
// A rate between two of those would hold some frames longer than others.
const BEAT = { last: 0, gaps: [], n: 0 };
function beat(now, fps) {
  const gap = now - BEAT.last;
  BEAT.last = now;
  if (gap > 3 && gap < 60) { BEAT.gaps.push(gap); if (BEAT.gaps.length > 40) BEAT.gaps.shift(); }
  const own = [...BEAT.gaps].sort((a, b) => a - b)[BEAT.gaps.length >> 2] ?? 16.7;
  if (++BEAT.n < Math.max(1, Math.round(1000 / fps / own))) return false;
  BEAT.n = 0;
  return true;
}
function frame(now) {
  raf = 0;
  if (!visible || !renderer || !started) return;
  const raw = (now - last) / 1000;
  // At rest the picture runs at the bar's frame rate; a hand gets every frame.
  const lively = now - lastInput < 3000;
  // A swaying camera needs every frame to stay smooth.
  const gap = lively || (CAM.wobble > 0 && !reduced()) ? 0 : 1 / LOOK.fps;
  // Film holds its own rate: a frame not due draws nothing.
  if (filmLive() ? !beat(now, film.look.fps) : gap && raw < gap - 0.003) { raf = requestAnimationFrame(frame); return; }
  last = now;
  // A frame's stamp can come before the wake: time never runs back.
  const dt = clamp(raw, 0, 1 / 15);
  clock += dt;
  // Reduced motion: the TV screens hold one picture.
  if (!reduced()) U.uRoomT.value = clock;
  setClock();
  const metres = 2 * Math.tan(camera.fov * Math.PI / 360) * CAM.dist / grade.uniforms.uRes.value.y;
  const distant = metres > 0.07;
  tv.draw(now, distant ? 100 : 33);
  air.step(clock, { h: clamp(VIEW.y / scanTop(), 0, 1), late: nightAt(LOOK.hour), yaw: VIEW.yaw * DEG });
  // Two rows of figures move on at a time.
  if (!reduced() && now - folkAt > (distant ? Math.max(120, LOOK.folkMs) : LOOK.folkMs)) { folkAt = now; folk.step(clock); }
  life.tick(dt);
  eggs.tick(dt, clock);
  creep(dt);
  hands(dt, now);
  cuts(dt);
  const snap = !shown && (SHOT.now ? ++warm > 1 : ++warm > 6);
  const moving = place(dt, snap);
  lives.step(dt, { camera, W, H, span: VIEW.span, tower: field.near[0], quiet: NOTE.on || word.classList.contains('on') });
  render();
  if (snap) { shown = true; renderer.domElement.classList.add('on'); }
  watch(raw, lively);
  // With reduced motion the page sleeps once nothing eases.
  // A wake inside this frame already asked for the next one.
  if (raf || slow.state === 'sleep') return;
  if (!reduced() || !life.still || lively || moving) raf = requestAnimationFrame(frame);
  else setTimeout(wake, life.next * 1000);
}
// A slow device steps down one rung at a time: pixels first, then detail.
// Film's frames come on a beat, so its limit is a share over its own gap.
function watch(raw, lively) {
  if (!lively || rung > 2 || raw > 0.25) return;
  upT += raw;
  if (upT < 4) return;
  const limit = filmLive() ? 1.3 / film.look.fps : 1 / 36;
  slowAvg += (raw - slowAvg) * 0.1;
  slowT = slowAvg > limit ? slowT + raw : 0;
  if (slowT > 2) { rung++; slowT = slowAvg = upT = 0; resize(); }
}
function wake() {
  if (benching || raf || !visible || !renderer || !started) return;
  last = performance.now();
  raf = requestAnimationFrame(frame);
}
function poke() { lastInput = performance.now(); wake(); }
function halt() { cancelAnimationFrame(raf); raf = 0; }

/* ---------- input ---------- */
const ray = new THREE.Raycaster(), NDC = new THREE.Vector2(), CENTRE = new THREE.Vector2(0, 0);
// Metres of tower per screen pixel at the hero's face.
const perPixel = () => 2 * CAM.dist * Math.tan(camera.fov * Math.PI / 360) / H;
function windowAt(x, y) {
  const r = stage.getBoundingClientRect();
  NDC.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(NDC, camera);
  return pickWindow(ray, field);
}
function scan(dy) { CAM.y += dy; aim(); poke(); }
// Turns the view round the look point, in degrees.
function turn(dd) { CAM.yaw += dd; HAND.home = true; aim(); poke(); }
// Degrees of turn per screen pixel of drag.
const TURN_PX = 0.084;
let stroke = null;
stage.addEventListener('pointerdown', e => {
  if (!started || e.button === 1) return;
  const hit = windowAt(e.clientX, e.clientY);
  stroke = { id: e.pointerId, hit, path: [[e.clientX, e.clientY]], kind: 'tap', t0: performance.now(), held: false, x: e.clientX, y: e.clientY, last: hit };
  // The right button shifts the picture; the next turn lets it drift back.
  // Shift draws a wave of lights.
  if (e.button === 2) { closeNote(false); stroke.kind = 'shift'; HAND.home = false; }
  else if (e.shiftKey && hit) stroke.kind = 'wave';
  try { stage.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer has no capture */ }
});
// Two fingers zoom: their last gap in pixels.
const touches = new Map();
let pinch = 0;
const zoom = k => { closeNote(false); CAM.mm /= k; aim(); poke(); };
stage.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touches.set(e.pointerId, e); if (touches.size === 2) { stroke = null; pinch = 0; } });
for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, e => { touches.delete(e.pointerId); pinch = 0; });
stage.addEventListener('pointerleave', () => { HAND.side = 0; });
stage.addEventListener('pointermove', e => {
  if (touches.has(e.pointerId)) touches.set(e.pointerId, e);
  if (touches.size === 2) {
    const [a, b] = [...touches.values()], gap = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    if (pinch) zoom(pinch / Math.max(1, gap));
    pinch = gap;
    return;
  }
  // The mouse's place on the page leans the eye a little.
  HAND.x = e.clientX; HAND.y = e.clientY;
  if (e.pointerType !== 'touch') { const r = stage.getBoundingClientRect(); HAND.side = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1); if (started) wake(); }
  if (!stroke || e.pointerId !== stroke.id) return;
  // A release outside the page sends no pointerup.
  if (e.pointerType === 'mouse' && !e.buttons && e.isTrusted) { stroke = null; return; }
  stroke.path.push([e.clientX, e.clientY]);
  const [x0, y0] = stroke.path[0];
  if (stroke.kind === 'tap' && Math.hypot(e.clientX - x0, e.clientY - y0) > 4) { stroke.kind = 'look'; closeNote(false); HAND.vy = HAND.vyaw = 0; HAND.at = performance.now(); }
  if (stroke.kind === 'look') {
    const mx = e.clientX - stroke.x, my = e.clientY - stroke.y, way = stroke.way ??= { x: Math.abs(e.clientX - x0), y: Math.abs(e.clientY - y0) };
    // The last 60 px or so say which way the hand goes.
    const fade = Math.exp(-Math.hypot(mx, my) / 60);
    way.x = way.x * fade + Math.abs(mx); way.y = way.y * fade + Math.abs(my);
    // A climb ignores small side slips; a slant turns a little; a swing turns fully.
    const part = clamp((way.x / (way.x + way.y + 0.01) - 0.28) / 0.34, 0, 1), side = part * part * (3 - 2 * part);
    const dy = my * perPixel() * CAM.dragK, dd = -mx * side * TURN_PX * CAM.turnK;
    CAM.yaw += dd;
    if (dd) HAND.home = true;
    scan(dy);
    // The hand's speed, smoothed: a release carries on with it.
    const t = performance.now(), s = Math.max(0.004, (t - HAND.at) / 1000), m = Math.min(1, s / 0.06);
    HAND.vy += (dy / s - HAND.vy) * m;
    HAND.vyaw += (dd / s - HAND.vyaw) * m;
    HAND.at = t;
  }
  if (stroke.kind === 'shift') {
    const wide = VIEW.span * 0.45, high = tall(VIEW.span, W / H) * 0.35;
    // The picture follows the hand: a drag right moves it right, a drag down moves it down.
    HAND.px = clamp(HAND.px - (e.clientX - stroke.x) * perPixel(), -wide, wide);
    // The shift never shows the ground.
    const under = Math.min(0, (field.near[0].podiumH + tall(VIEW.span, W / H) * 0.42) - CAM.y);
    HAND.py = clamp(HAND.py + (e.clientY - stroke.y) * perPixel(), Math.max(-high, under), high);
    wake();
  }
  stroke.x = e.clientX; stroke.y = e.clientY;
  if (stroke.kind === 'wave') {
    // A wave runs along the floor it started on, from window to window.
    const h = windowAt(e.clientX, e.clientY), a = stroke.last;
    if (h && a && h.slot === a.slot && h.floor === a.floor && h.col !== a.col) {
      life.wave(h.slot, h.floor, a.col, h.col);
      stroke.last = h;
    }
    poke();
  }
});
// A hand held still above or below its start keeps the view climbing, slowly.
function creep(dt) {
  if (stroke?.kind !== 'look' || performance.now() - HAND.at < 220) return;
  const [x0, y0] = stroke.path[0], off = stroke.y - y0, far = Math.abs(off);
  if (far < 8 || Math.abs(stroke.x - x0) > far) return;
  // It runs inside a frame, so it never wakes the loop.
  CAM.y += Math.sign(off) * Math.min(1, (far - 8) / 160) * VIEW.span * 0.14 * dt;
  aim();
  lastInput = performance.now();
}
// One tap works a room's shutter; two throw a party; three put on a tower's light show.
// A hold switches the light.
const HOLD_MS = 420, PARTY = { x: -1, y: -1, k: 0, end: 0 };
function party(h) {
  const x = h.slot.x0 + h.col, y = h.slot.y0 + h.floor;
  PARTY.x = book.planOwner(x, y); PARTY.y = y; PARTY.end = clock + 9;
}
// The party fades in and out; a held tap switches the light.
function hands(dt, now) {
  const to = clock < PARTY.end ? 1 : 0;
  if (PARTY.k !== to) { PARTY.k = clamp(PARTY.k + (to ? dt : -dt) / 0.5, 0, 1); roomParty(PARTY.x, PARTY.y, PARTY.k); }
  // With no party by hand, the one on the 16th floor goes on.
  else if (!PARTY.k) roomParty(eggs.party.x, eggs.party.y, eggs.party.k);
  if (stroke?.kind === 'tap' && stroke.hit && !stroke.held && now - stroke.t0 > HOLD_MS) { stroke.held = true; const h = stroke.hit; life.tap(h.slot, h.floor, h.col); lastInput = now; }
}
// Each tap acts at once, so a single tap never waits.
const taps = { n: 0, at: 0, x: 0, y: 0, hit: null, was: false };
function press(hit, e) {
  const now = performance.now(), again = now - taps.at < 380 && Math.hypot(e.clientX - taps.x, e.clientY - taps.y) < 24;
  if (!again) Object.assign(taps, { n: 0, hit, was: life.shut(hit.slot, hit.floor, hit.col) });
  taps.n++; taps.at = now; taps.x = e.clientX; taps.y = e.clientY;
  const h = taps.hit;
  if (taps.n === 1) life.blind(h.slot, h.floor, h.col, !taps.was);
  else if (taps.n === 2) { life.blind(h.slot, h.floor, h.col, false); party(h); }
  else if (taps.n === 3) { PARTY.end = 0; life.show(h.slot, h.floor); }
}
const endStroke = e => {
  if (!stroke || e.pointerId !== stroke.id) return;
  if (stroke.kind === 'tap' && stroke.hit && !stroke.held) { press(stroke.hit, e); poke(); }
  // A moving hand throws the view; a hand at rest leaves it there.
  if (stroke.kind === 'look' && !reduced() && performance.now() - HAND.at < 90) { CAM.yaw += clamp(HAND.vyaw * CAM.glide, -24, 24); scan(clamp(HAND.vy * CAM.glide, -25, 25)); }
  stroke = null;
};
stage.addEventListener('pointerup', endStroke);
for (const n of ['pointercancel', 'lostpointercapture']) stage.addEventListener(n, e => { if (stroke?.id === e.pointerId) stroke = null; });
addEventListener('blur', () => { stroke = null; });
stage.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * 0.0012 * CAM.zoomK)); }, { passive: false });
addEventListener('keydown', e => {
  if (!started || e.target?.closest?.('input, textarea, select, [contenteditable]')) return;
  if (NOTE.on) {
    const page = stage.querySelector('.cat-art .a-body'), by = { ArrowUp: -60, ArrowDown: 60, PageUp: -300, PageDown: 300, Home: -1e5, End: 1e5 }[e.key];
    if (by) { e.preventDefault(); page?.scrollBy({ top: by, behavior: reduced() ? 'auto' : 'smooth' }); return; }
    if (e.key === 'Escape') { closeNote(); return; }
  }
  if (e.key.toLowerCase() === 'i' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const now = performance.now();
    if (NOTE.on) closeNote();
    else if (now - NOTE.at < 500) openNote();
    else NOTE.at = now;
    return;
  }
  // One floor per press; Page keys move ten.
  const step = { ArrowUp: 3, ArrowDown: -3, PageUp: 30, PageDown: -30 }[e.key];
  if (step) { e.preventDefault(); scan(step); }
  // Left and right turn the view 5 degrees round the tower.
  const side = { ArrowLeft: 5, ArrowRight: -5 }[e.key];
  if (side) { e.preventDefault(); turn(side); }
  if (e.key === 'Home') scan(-999);
  if (e.key === 'End') scan(999);
});

/* ---------- life cycle ---------- */
stage.addEventListener('contextmenu', e => e.preventDefault());
whenVisible(stage, on => { visible = on; const live = on && slow.state !== 'sleep'; air.show(live); tv.play(live && !reduced()); if (on) wake(); else halt(); });
onReducedChange(() => { tv.play(visible && !reduced()); poke(); });
onQuality(() => resize());
new ResizeObserver(() => resize()).observe(stage);
addEventListener('pagehide', () => {
  halt();
  trash.forEach(o => o.dispose?.());
  book.texture.dispose();
  book.plan.dispose();
  book.shell.dispose();
  book.layouts.dispose();
  folk?.dispose();
  cube?.dispose();
  composer?.dispose();
  renderer?.dispose();
}, { once: true });
if (qs.has('qa')) globalThis.__sonder = { get renderer() { return renderer; }, LOOK, CAM, VIEW, HAND, SHOT, slow, get camera() { return camera; }, SKYV, get sky() { return sky; }, relook() { dirtyLook = true; wake(); }, book, get life() { return life; }, get field() { return field; }, render, aim, poke, VISIT, get eggs() { return eggs; }, openNote, closeNote, lives, pick: windowAt, get started() { return started; } };

// The output colour space is part of a program's key.
// Compile for the scene target, or the first frame compiles again.
const compileFor = o => {
  psx?.patch(o);
  const was = renderer.getRenderTarget();
  renderer.setRenderTarget(sceneTarget);
  try { return renderer.compileAsync(o, camera, scene); } finally { renderer.setRenderTarget(was); }
};
// The last picture stays on top and fades, so the full rooms come in as a dissolve.
const dissolve = () => {
  const from = renderer.domElement, still = document.createElement('canvas');
  render();
  still.width = from.width; still.height = from.height;
  still.getContext('2d').drawImage(from, 0, 0);
  still.className = 'still on';
  from.after(still);
  still.getBoundingClientRect();
  still.style.opacity = '0';
  setTimeout(() => still.remove(), 2000);
};
/** How long the full rooms may take before the light ones show. */
const LITE_MS = 1200;
mark('build');
try {
  // `?main=own` keeps our own tower in the middle.
  // `?main=model` shows the borrowed tower, `?main=own` one of the older kinds.
  MAIN = qs.get('main') === 'own' ? null : qs.get('main') === 'model' ? await loadBuild() : 'bay';
  build();
  resize();
  applyLook();
  // The field starts at its night's share, at rest.
  life.tick(0);
  const lw = loadWatch(ID, renderer.domElement);
  if (lw.crashed) { rung = 3; resize(); }
  // Compile in stages. Draw the city and its reflections once all towers are in place.
  const hero = field.near[0].group;
  const PARTS = [['The sky', [sky.mesh]], ['The city', field.city ? [field.city.group] : []], ['The far towers', field.far.map(f => f.mesh)], ['The tower', [hero]]];
  // Held: a resize during the load must not show it, or the page freezes for the compile.
  field.near[0].held = true;
  hero.visible = false;
  const NEXT = NEAR.slice(1).map((_, i) => `Neighbour ${i + 1}`);
  const stepDone = buildSteps(PARTS.length + NEXT.length + 1, [...PARTS.map(p => p[0]), ...NEXT, 'The picture']);
  let full = Promise.resolve();
  for (const [note, objs] of PARTS) {
    lw.step(note);
    mark(note);
    if (objs.includes(hero)) {
      // The full rooms compile on their own thread; a warm cache has them at once.
      full = compileFor(field.glassForCompile(field.near[0]));
      field.lite = !await Promise.race([full.then(() => true), new Promise(r => setTimeout(r, LITE_MS, false))]);
      if (field.lite) mark('light rooms');
    }
    for (const o of objs) await timed(compileFor(o));
    if (objs.includes(hero)) { field.near[0].held = false; hero.visible = envDirty = true; }
    if (objs.includes(hero)) { aim(); place(0, true); }
    stepDone();
    await rest();
  }
  // Each neighbour builds in its own step, so the page never freezes.
  for (const note of NEXT) {
    lw.step(note);
    const t = field.addNear();
    if (t) {
      if (!field.lite && (psx || note === NEXT[0])) {
        // Warm the distant room program before the first zoom out.
        await timed(compileFor(field.glassForCompile(t, true)));
      }
      await timed(compileFor(t.group));
    }
    life.night(nightAt(LOOK.hour));
    life.tick(0);
    stepDone();
    await rest();
  }
  // The veil, the fall and the street compile behind the intro too, not at the first frame.
  for (const o of [veil, precip.group, street.group]) await timed(compileFor(o));
  // The new windows take the night's share at once; the towers changed, so the city redraws.
  dirtyLook = envDirty = true;
  life.tick(0);
  lw.step('The picture');
  // Both edge passes draw once, so switching the Edges setting later never stalls on a compile.
  if (smaa && fxaa) { smaa.enabled = fxaa.enabled = true; render(); applyAA(); }
  render();
  stepDone();
  lw.done();
  mark('first-frame');
  LOAD.first = performance.now();
  if (field.lite) {
    full = full.then(async () => {
      for (const t of field.near.slice(1)) { await compileFor(field.glassForCompile(t)); await rest(); }
      mark('full rooms');
      if (shown) dissolve();
      field.lite = false;
      render();
      if (started && slow.state === 'calm') startCuts(); else if (started) poke();
    });
    full.catch(err => console.error('sonder: the full rooms failed, the light ones stay', err));
  }
  // The TV loops load while the intro still shows.
  tv.arm();
  // The sound starts with the intro: the frame loop has not begun, so a timer steps it.
  const pre = setInterval(() => air.step(performance.now() / 1000 - 1e4, { h: clamp(VIEW.y / scanTop(), 0, 1), late: nightAt(LOOK.hour), yaw: VIEW.yaw * DEG }), 250);
  await introDone;
  clearInterval(pre);
  started = true;
  noteRow();
  if (qs.has('bench')) {
    await full;
    benching = true;
    shown = true;
    renderer.domElement.classList.add('on');
    halt();
    const { runBench } = await import('./bench.js');
    await runBench({ CAM, aim, place, render, renderer, load: LOAD, tier: tierNow() });
  } else {
    poke();
    // The sound files decode and the article loads while the opening plays, so the sound switch and the i key find them ready.
    (globalThis.requestIdleCallback ?? (f => setTimeout(f, 2000)))(() => {
      import('./article.js').catch(() => {});
      air.preload();
    });
    // Every visit opens on the first cut; a press, scroll or key ends it.
    if (slow.state === 'calm') startCuts(); else if (!reduced()) slow.jump('calm');
  }
} catch (err) {
  console.error(err);
  fail.removeAttribute('hidden');
  ui.hideControls?.();
}
