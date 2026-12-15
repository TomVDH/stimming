// @ts-check
// Sonder: Vancouver glass towers at night, every window a home.
// three.js 0.170: interior-mapped rooms, one room book, a slow window life.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, FogExp2, Vector2, Vector3,
  HemisphereLight, DirectionalLight, ACESFilmicToneMapping, HalfFloatType, WebGLRenderTarget,
} from 'three';
import * as THREE from 'three';
import '../shared/flashguard-three.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { initPage, whenVisible, pageReady, stage as mark, buildSteps, idle as rest, pixelRatio, onQuality, quality, reduced, onReducedChange } from '../shared/stim.js';
import { loadWatch } from '../shared/loadwatch.js';
import { intro as playIntro } from '../shared/intro.js';
import { bloomPass, filmGrade } from '../shared/three-post.js';
import { moduleRows, readRows } from '../shared/devrows.js';
import { makeFilm } from '../shared/film-gl.js';
import { filmClock } from '../shared/film.js';
import { filmRows } from '../shared/film-dev.js';
import { makeRoomBook, GLASS, glassSync } from '../shared/megacity/near/rooms.js';
import { makeTv } from './tv.js';
import { makeLife } from './life.js';
import { makeField, NEAR } from './field.js';
import { pickWindow, gestureOf } from './pick.js';
import { makeSky } from './sky.js';
mark('libs');

const ID = 'sonder';
const stage = document.getElementById('stage');
const fail = stage.querySelector('.fail');
const qs = new URLSearchParams(location.search);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- look ---------- */
// The bar's night: dusk, evening, late, 3 a.m.
const NIGHTS = { dusk: 0, evening: 0.3, late: 0.6, small: 1 };
// Every live setting; each has a Dev row.
const LOOK = { night: 'evening', busy: 0.3, expo: 1.5, bloom: 0.45, threshold: 1.2, glow: 1, amb: 1, sheen: 1, grain: 0.06, fov: 0, fps: 30 };
// The shared sky module's values: its Dev rows write here.
const SKYV = { stars: 1, hazeD: 0.0013, hazeH: 180 };
// A long lens faces the hero tower from across the street (Tom, 2026-12-13).
// The hand scans it up and down: y is the scan height.
// span: metres seen across at the hero's face, on any screen.
// yaw: degrees round the look point; the hand turns it a little.
// ease: seconds the view takes to settle; wobble: the handheld sway.
const CAM = { x: 0, y: 42, dist: 190, span: 46, roll: 0, yaw: 0, ease: 0.35, wobble: 0.4 };
const YAW_MAX = 30;
// The view the camera shows: it eases after CAM.
const VIEW = { y: CAM.y, yaw: CAM.yaw };
const HERO = NEAR[0];
const NIGHT_KEY = `stimming.${ID}.night`;
try { const v = localStorage.getItem(NIGHT_KEY); if (v && v in NIGHTS) LOOK.night = v; } catch { /* storage is off */ }

const camRow = (id, label, min, max, step, group) => ({
  id: `cam.${id}`, label, type: 'slider', min, max, step, value: CAM[id], persist: true, ...(group ? { group } : {}),
  onInput: v => { CAM[id] = v; aim(); wake(); },
});
const glassRow = (id, label, min, max, step, group) => ({
  id: `glass.${id}`, label, type: 'slider', min, max, step, value: GLASS[id], persist: true, ...(group ? { group } : {}),
  onInput: v => { GLASS[id] = v; glassSync(); wake(); },
});
const lookRow = (id, label, min, max, step, group) => ({
  id, label, type: 'slider', min, max, step, value: LOOK[id], persist: true, ...(group ? { group } : {}),
  onInput: v => { LOOK[id] = v; dirtyLook = true; wake(); },
});
/* ---------- Film: the shared look, on by default (Tom, 2026-12-14) ---------- */
let film = null, filmOn = true;
const filmTick = filmClock(30);
try { filmOn = localStorage.getItem(`stimming.${ID}.look`) !== 'lively'; } catch { /* storage is off */ }
const filmRow = () => ({ type: 'choice', id: 'look', label: 'Look', hint: 'Film: 30 frames a second, a light blend between frames and film grain.', value: filmOn ? 'film' : 'lively', persist: true,
  options: [{ value: 'lively', label: 'Lively' }, { value: 'film', label: 'Film' }], onPick: v => { filmOn = v === 'film'; film?.set(filmOn ? film.look : null); filmTick.reset(); dirtyLook = true; wake(); } });
// A new context needs a new Film; a lost one is already dead.
function filmMake() {
  try { film?.dispose(); } catch { /* the context is gone */ }
  film = makeFilm(renderer.getContext(), { look: null, toy: ID });
  film.set(filmOn ? film.look : null);
}
// Reduced motion draws no Film.
const filmLive = () => !!film?.on && !reduced();
const filmV = new THREE.Vector3();
// Film filters the screen in place; the eye is CAM.dist from the hero's face.
function filmPass() {
  if (!filmLive()) return;
  const e = camera.matrixWorld.elements;
  filmV.set(-e[8], -e[9], -e[10]);
  film.render(performance.now(), { proj: camera.projectionMatrix.elements, projInv: camera.projectionMatrixInverse.elements, view: camera.matrixWorldInverse.elements, world: e, dist: CAM.dist });
  renderer.resetState();
}

const ui = initPage({ id: ID, silent: true, bar: {
  choice: {
    label: 'Night', value: LOOK.night,
    options: [{ value: 'dusk', label: 'Dusk' }, { value: 'evening', label: 'Evening' }, { value: 'late', label: 'Late' }, { value: 'small', label: '3 a.m.' }],
    onPick: v => { LOOK.night = v; try { localStorage.setItem(NIGHT_KEY, v); } catch { /* storage is off */ } dirtyLook = true; wake(); },
  },
  settings: [{ id: 'busy', label: 'Busy', type: 'slider', min: 0, max: 1, step: 0.01, value: LOOK.busy, persist: true, onInput: v => { LOOK.busy = v; life?.busy(v); wake(); } }],
  quality: true,
  performance: [filmRow()],
  dev: [
    ...filmRows(() => film, ID),
    lookRow('expo', 'Exposure', 0.3, 4, 0.01, 'Picture'),
    lookRow('bloom', 'Bloom', 0, 1.5, 0.01),
    lookRow('threshold', 'Bloom threshold', 0, 4, 0.01),
    lookRow('grain', 'Grain', 0, 0.3, 0.005),
    lookRow('glow', 'City glow', 0, 3, 0.01, 'Night'),
    lookRow('amb', 'Sky light', 0, 4, 0.01),
    lookRow('sheen', 'Glass sheen', 0, 4, 0.01),
    camRow('x', 'Across', -60, 60, 0.5, 'Camera'),
    camRow('y', 'Height', 2, 130, 0.5),
    camRow('dist', 'Distance', 40, 600, 1),
    camRow('span', 'Width seen (m)', 12, 200, 1),
    camRow('roll', 'Tilt', -15, 15, 0.5),
    camRow('yaw', 'Angle', -YAW_MAX, YAW_MAX, 0.5),
    camRow('ease', 'Ease (s)', 0.05, 1.5, 0.01),
    camRow('wobble', 'Wobble', 0, 2, 0.01),
    glassRow('shine', 'Shine', 0, 4, 0.01, 'Glass'),
    glassRow('fuzz', 'Fuzziness', 0, 1, 0.01),
    glassRow('ghost', 'Double pane', 0, 1, 0.01),
    glassRow('lean', 'Pane lean', 0, 4, 0.01),
    glassRow('dust', 'Dust', 0, 1, 0.01),
    glassRow('city', 'Mirrored city', 0, 3, 0.01),
    ...moduleRows('sky', SKYV, () => { dirtyLook = true; wake(); }, { only: ['stars', 'hazeD', 'hazeH'], range: { hazeD: [0, 0.004, 0.00005], hazeH: [20, 600, 1] } }),
  ],
  keys: [['tap', 'light'], ['drag', 'wave']],
  help: [['tap', 'Tap a window: light on, blind down, light off'], ['drag', 'Drag along a floor: a wave of lights'], ['drag', 'Shift-drag or right-drag: turn round the tower'], ['keys', 'Arrows move the window cursor; Space taps']],
} });
for (const k of Object.keys(LOOK)) LOOK[k] = ui.setting?.(k)?.value ?? LOOK[k];
// Stored camera rows count only in Dev; a player gets the set view.
if (qs.has('dev')) for (const k of Object.keys(CAM)) CAM[k] = ui.setting?.(`cam.${k}`)?.value ?? CAM[k];
readRows(ui, 'sky', SKYV);
for (const k of Object.keys(GLASS)) GLASS[k] = ui.setting?.(`glass.${k}`)?.value ?? GLASS[k];
glassSync();
const introDone = playIntro({ ready: pageReady() });

/* ---------- three ---------- */
let renderer = null, composer = null, bloom = null, grade = null, scene = null, camera = null, sky = null, field = null, hemi = null, moon = null;
/** @type {ReturnType<typeof makeLife> | null} */
let life = null;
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
let dirtyLook = true;

function build() {
  renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.domElement.addEventListener('webglcontextrestored', () => { filmMake(); wake(); });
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
  field = makeField(U, keep, book, life);
  scene.add(field.group);
  composer = new EffectComposer(renderer, new WebGLRenderTarget(2, 2, { type: HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));
  bloom = bloomPass(THREE, UnrealBloomPass, { strength: LOOK.bloom, radius: 0.55, threshold: LOOK.threshold, renderer, dirt: 0.6 });
  composer.addPass(bloom);
  grade = filmGrade(THREE, ShaderPass, { tint: [0.0006, 0.0008, 0.0016], vig: 0.5, vigIn: 0.4, grain: LOOK.grain });
  composer.addPass(grade);
  composer.addPass(new OutputPass());
}
function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// The night sets the sky, the lights, the haze and the lit share.
function applyLook() {
  dirtyLook = false;
  const n = NIGHTS[LOOK.night] ?? 0.3;
  const s = sky.set(n, { glow: LOOK.glow, stars: SKYV.stars });
  life.night(n);
  // The haze takes the low sky and the city's glow.
  const glow = sky.u.uGlow.value;
  U.uFogC.value.fromArray(s.anti).multiplyScalar(0.9).add(glow.clone().multiplyScalar(0.7));
  scene.fog.color.setRGB(U.uFogC.value.x, U.uFogC.value.y, U.uFogC.value.z);
  U.uHazeD.value = SKYV.hazeD;
  U.uHazeH.value = SKYV.hazeH;
  // Sky light on the towers: the zenith, and the city glow from below.
  U.uAmb.value.fromArray(s.zen).multiplyScalar(2.2 * LOOK.amb).add(glow.clone().multiplyScalar(1.4 * LOOK.amb));
  U.uSky.value.copy(U.uAmb.value);
  U.uSheen.value.setRGB(s.anti[0] + glow.x * 2, s.anti[1] + glow.y * 2, s.anti[2] + glow.z * 2).multiplyScalar(LOOK.sheen);
  hemi.color.setRGB(s.zen[0], s.zen[1], s.zen[2]).multiplyScalar(10 * LOOK.amb);
  hemi.groundColor.setRGB(glow.x, glow.y, glow.z).multiplyScalar(5 * LOOK.amb);
  hemi.intensity = 1;
  renderer.toneMappingExposure = LOOK.expo;
  bloom.strength = LOOK.bloom;
  bloom.threshold = LOOK.threshold;
  // Film brings its own grain, so the grade's grain stops.
  grade.uniforms.uGrain.value = filmLive() ? 0 : LOOK.grain;
  if (field.city) {
    field.city.u.uCityFog.value = SKYV.hazeD * 1.2;
    field.city.u.uWinK.value = 1 - 0.5 * n;
    field.city.u.uLampK.value = 1;
  }
}

/* ---------- camera ---------- */
let W = 1, H = 1, rung = 0;
// The lens by shape: a tall phone sees more sky, a wide one less.
// The lens fits the span across; a wide screen still sees ten floors.
const lensFor = aspect => LOOK.fov || 2 * Math.atan(Math.max(CAM.span / aspect, 30) / 2 / CAM.dist) * 180 / Math.PI;
// The scan stops at the street and at the roof.
const scanTop = () => field ? field.near[0].top : 110;
function aim() {
  CAM.y = Math.min(scanTop(), Math.max(2, CAM.y));
  CAM.yaw = Math.min(YAW_MAX, Math.max(-YAW_MAX, CAM.yaw));
  camera.fov = lensFor(W / H);
  camera.updateProjectionMatrix();
  if (!started) place(0, true);
}
// A handheld sway: three slow sines per axis, never a repeat in view.
// Slow sines only: a long lens turns fast ones into a judder.
const sway = (t, a, b, c) => Math.sin(t * a) * 0.6 + Math.sin(t * b + 1.7) * 0.3 + Math.sin(t * c + 4.1) * 0.1;
const DEG = Math.PI / 180;
// Eases the view after CAM, adds the sway, and places the camera.
// Returns true while the view still moves towards CAM.
function place(dt, snap) {
  const k = snap ? 1 : 1 - Math.exp(-dt / Math.max(0.01, CAM.ease));
  VIEW.y += (CAM.y - VIEW.y) * k;
  VIEW.yaw += (CAM.yaw - VIEW.yaw) * k;
  const yaw = VIEW.yaw * DEG, w = reduced() ? 0 : CAM.wobble, t = clock;
  camera.position.set(CAM.x + Math.sin(yaw) * CAM.dist, VIEW.y + w * 0.2 * sway(t, 0.21, 0.47, 0.83), HERO.z + Math.cos(yaw) * CAM.dist);
  camera.lookAt(CAM.x, VIEW.y, HERO.z);
  camera.rotateX(w * 0.06 * DEG * sway(t, 0.17, 0.39, 0.71));
  camera.rotateY(w * 0.08 * DEG * sway(t, 0.13, 0.31, 0.62));
  camera.rotateZ((CAM.roll + w * 0.12 * sway(t, 0.11, 0.27, 0.53)) * DEG);
  camera.updateMatrixWorld();
  U.uCam.value.copy(camera.position);
  return Math.abs(CAM.y - VIEW.y) > 0.01 || Math.abs(CAM.yaw - VIEW.yaw) > 0.01;
}
function tierNow() { return quality() === 'high' ? 'high' : rung || Math.min(W, H) < 500 ? 'low' : 'medium'; }
function resize() {
  if (!renderer) return;
  const r = stage.getBoundingClientRect();
  W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
  const pr = pixelRatio(W, H) * (rung ? 0.6 : 1);
  renderer.setPixelRatio(pr);
  renderer.setSize(W, H, false);
  composer.setPixelRatio(pr);
  composer.setSize(W, H);
  grade.uniforms.uRes.value.set(W * pr, H * pr);
  camera.aspect = W / H;
  field.tier(tierNow());
  aim();
  wake();
}

/* ---------- frame loop ---------- */
let raf = 0, last = 0, visible = true, started = false, clock = 0;
let lastInput = performance.now(), slowT = 0, slowAvg = 0, upT = 0;
function render() {
  if (dirtyLook) applyLook();
  book.flush(renderer);
  sky.u.uT.value = clock;
  grade.uniforms.uSeed.value = (clock * 24) % 1000;
  composer.render();
  filmPass();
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
  if (filmLive() ? (filmTick.fps = film.look.fps, !filmTick.due(now)) : gap && raw < gap - 0.003) { raf = requestAnimationFrame(frame); return; }
  last = now;
  const dt = Math.min(raw, 1 / 15);
  clock += dt;
  // Reduced motion: the TV screens hold one picture.
  if (!reduced()) U.uRoomT.value = clock;
  tv.draw(now);
  life.tick(dt);
  const moving = place(dt);
  render();
  watch(raw, lively);
  // With reduced motion the page sleeps once nothing eases.
  if (!reduced() || !life.still || lively || moving) raf = requestAnimationFrame(frame);
  else setTimeout(wake, life.next * 1000);
}
// A slow device drops to the low tier once.
function watch(raw, lively) {
  if (!lively || rung || raw > 0.25) return;
  upT += raw;
  if (upT < 4) return;
  slowAvg += (raw - slowAvg) * 0.1;
  slowT = slowAvg > 1 / 36 ? slowT + raw : 0;
  if (slowT > 2) { rung = 1; resize(); }
}
function wake() {
  if (raf || !visible || !renderer || !started) return;
  last = performance.now();
  raf = requestAnimationFrame(frame);
}
function poke() { lastInput = performance.now(); wake(); }
function halt() { cancelAnimationFrame(raf); raf = 0; }

/* ---------- input ---------- */
const ray = new THREE.Raycaster(), NDC = new THREE.Vector2();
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
function turn(dd) { CAM.yaw += dd; aim(); poke(); }
// Degrees of turn per screen pixel of drag.
const TURN_PX = 0.06;
let stroke = null;
stage.addEventListener('pointerdown', e => {
  if (!started || e.button === 1) return;
  const hit = windowAt(e.clientX, e.clientY);
  stroke = { id: e.pointerId, hit, path: [[e.clientX, e.clientY]], kind: 'tap', x: e.clientX, y: e.clientY, last: hit };
  // Shift, or the right button, turns the view round the tower.
  if (e.shiftKey || e.button === 2) stroke.kind = 'turn';
  try { stage.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer has no capture */ }
});
stage.addEventListener('pointermove', e => {
  if (!stroke || e.pointerId !== stroke.id) return;
  stroke.path.push([e.clientX, e.clientY]);
  if (stroke.kind === 'tap') stroke.kind = gestureOf(!!stroke.hit, stroke.path);
  if (stroke.kind === 'scan' || stroke.kind === 'turn') {
    if (stroke.kind === 'turn' || Math.abs(e.clientX - stroke.path[0][0]) > Math.abs(e.clientY - stroke.path[0][1])) turn(-(e.clientX - stroke.x) * TURN_PX);
    if (stroke.kind === 'scan') scan((e.clientY - stroke.y) * perPixel());
    stroke.x = e.clientX; stroke.y = e.clientY;
  }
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
const endStroke = e => {
  if (!stroke || e.pointerId !== stroke.id) return;
  if (stroke.kind === 'tap' && stroke.hit) { life.tap(stroke.hit.slot, stroke.hit.floor, stroke.hit.col); poke(); }
  stroke = null;
};
stage.addEventListener('pointerup', endStroke);
stage.addEventListener('pointercancel', e => { if (stroke?.id === e.pointerId) stroke = null; });
stage.addEventListener('wheel', e => { e.preventDefault(); scan(-e.deltaY * perPixel() * 0.5); }, { passive: false });
addEventListener('keydown', e => {
  if (!started || e.target?.closest?.('input, textarea, select, [contenteditable]')) return;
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
whenVisible(stage, on => { visible = on; tv.play(on && !reduced()); if (on) wake(); else halt(); });
onReducedChange(() => { tv.play(visible && !reduced()); poke(); });
onQuality(() => resize());
new ResizeObserver(() => resize()).observe(stage);
addEventListener('pagehide', () => {
  halt();
  trash.forEach(o => o.dispose?.());
  book.texture.dispose();
  composer?.dispose();
  renderer?.dispose();
}, { once: true });
if (qs.has('qa')) globalThis.__sonder = { LOOK, CAM, SKYV, book, get life() { return life; }, get field() { return field; }, render, aim, poke, pick: windowAt, get started() { return started; } };

mark('build');
try {
  build();
  resize();
  applyLook();
  // The field starts at its night's share, at rest.
  life.tick(0);
  const lw = loadWatch(ID, renderer.domElement);
  if (lw.crashed) { rung = 1; resize(); }
  const PARTS = [['The sky', [sky.mesh]], ['The far towers', field.far.map(f => f.mesh)], ['The near towers', field.near.map(t => t.group)], ['The city', field.city ? [field.city.group] : []]];
  const stepDone = buildSteps(PARTS.length + 1, [...PARTS.map(p => p[0]), 'The picture']);
  for (const [note, objs] of PARTS) {
    lw.step(note);
    for (const o of objs) await renderer.compileAsync(o, camera, scene);
    stepDone();
    await rest();
  }
  lw.step('The picture');
  render();
  stepDone();
  lw.done();
  renderer.domElement.classList.add('on');
  mark('first-frame');
  await introDone;
  started = true;
  poke();
} catch (err) {
  console.error(err);
  fail.removeAttribute('hidden');
  ui.hideControls?.();
}
