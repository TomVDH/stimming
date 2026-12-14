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
import { makeRoomBook } from '../shared/megacity/near/rooms.js';
import { makeLife } from './life.js';
import { makeField } from './field.js';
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
// The camera stands low among the near towers and looks up at a tilt (Tom, 2026-12-13: a Dutch angle upward).
const CAM = { x: 6, y: 2, z: -56, lx: -2, ly: 140, lz: -72, roll: -9, fov: 58 };
const NIGHT_KEY = `stimming.${ID}.night`;
try { const v = localStorage.getItem(NIGHT_KEY); if (v && v in NIGHTS) LOOK.night = v; } catch { /* storage is off */ }

const camRow = (id, label, min, max, step, group) => ({
  id: `cam.${id}`, label, type: 'slider', min, max, step, value: CAM[id], persist: true, ...(group ? { group } : {}),
  onInput: v => { CAM[id] = v; aim(); wake(); },
});
const lookRow = (id, label, min, max, step, group) => ({
  id, label, type: 'slider', min, max, step, value: LOOK[id], persist: true, ...(group ? { group } : {}),
  onInput: v => { LOOK[id] = v; dirtyLook = true; wake(); },
});
const ui = initPage({ id: ID, silent: true, bar: {
  choice: {
    label: 'Night', value: LOOK.night,
    options: [{ value: 'dusk', label: 'Dusk' }, { value: 'evening', label: 'Evening' }, { value: 'late', label: 'Late' }, { value: 'small', label: '3 a.m.' }],
    onPick: v => { LOOK.night = v; try { localStorage.setItem(NIGHT_KEY, v); } catch { /* storage is off */ } dirtyLook = true; wake(); },
  },
  settings: [{ id: 'busy', label: 'Busy', type: 'slider', min: 0, max: 1, step: 0.01, value: LOOK.busy, persist: true, onInput: v => { LOOK.busy = v; life?.busy(v); wake(); } }],
  quality: true,
  dev: [
    lookRow('expo', 'Exposure', 0.3, 4, 0.01, 'Picture'),
    lookRow('bloom', 'Bloom', 0, 1.5, 0.01),
    lookRow('threshold', 'Bloom threshold', 0, 4, 0.01),
    lookRow('grain', 'Grain', 0, 0.3, 0.005),
    lookRow('glow', 'City glow', 0, 3, 0.01, 'Night'),
    lookRow('amb', 'Sky light', 0, 4, 0.01),
    lookRow('sheen', 'Glass sheen', 0, 4, 0.01),
    camRow('x', 'Position x', -120, 120, 0.5, 'Camera'),
    camRow('y', 'Height', 0.5, 150, 0.5),
    camRow('z', 'Position z', -200, 60, 0.5),
    camRow('lx', 'Look at x', -200, 200, 1),
    camRow('ly', 'Look at height', -50, 300, 1),
    camRow('lz', 'Look at z', -800, 0, 1),
    camRow('roll', 'Tilt', -30, 30, 0.5),
    camRow('fov', 'Lens', 20, 90, 1),
    ...moduleRows('sky', SKYV, () => { dirtyLook = true; wake(); }, { only: ['stars', 'hazeD', 'hazeH'], range: { hazeD: [0, 0.004, 0.00005], hazeH: [20, 600, 1] } }),
  ],
  keys: [['tap', 'light'], ['drag', 'wave']],
  help: [['tap', 'Tap a window: light on, blind down, light off'], ['drag', 'Drag along a floor: a wave of lights'], ['drag', 'Drag the sky: turn the view a little'], ['keys', 'Arrows move the window cursor; Space taps']],
} });
for (const k of Object.keys(LOOK)) LOOK[k] = ui.setting?.(k)?.value ?? LOOK[k];
// Stored camera rows count only in Dev; a player gets the set view.
if (qs.has('dev')) for (const k of Object.keys(CAM)) CAM[k] = ui.setting?.(`cam.${k}`)?.value ?? CAM[k];
readRows(ui, 'sky', SKYV);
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
let dirtyLook = true;

function build() {
  renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping;
  stage.appendChild(renderer.domElement);
  scene = new Scene();
  scene.fog = new FogExp2(0x000000, 0.0012);
  camera = new PerspectiveCamera(46, 1, 1, 12000);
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
  grade.uniforms.uGrain.value = LOOK.grain;
  if (field.city) {
    field.city.u.uCityFog.value = SKYV.hazeD * 1.2;
    field.city.u.uWinK.value = 1 - 0.5 * n;
    field.city.u.uLampK.value = 1;
  }
}

/* ---------- camera ---------- */
let W = 1, H = 1, rung = 0;
// The lens by shape: a tall phone sees more sky, a wide one less.
const lensFor = aspect => LOOK.fov || CAM.fov * (aspect < 0.8 ? 1.25 : aspect > 1.9 ? 0.8 : 1);
function aim() {
  camera.fov = lensFor(W / H);
  camera.position.set(CAM.x, CAM.y, CAM.z);
  camera.lookAt(CAM.lx, CAM.ly, CAM.lz);
  camera.rotateZ(CAM.roll * Math.PI / 180);
  camera.updateProjectionMatrix();
  U.uCam.value.copy(camera.position);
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
}
function frame(now) {
  raf = 0;
  if (!visible || !renderer || !started) return;
  const raw = (now - last) / 1000;
  // At rest the picture runs at the bar's frame rate; a hand gets every frame.
  const lively = now - lastInput < 3000;
  const gap = lively ? 0 : 1 / LOOK.fps;
  if (gap && raw < gap - 0.003) { raf = requestAnimationFrame(frame); return; }
  last = now;
  const dt = Math.min(raw, 1 / 15);
  clock += dt;
  // Reduced motion: the TV screens hold one picture.
  if (!reduced()) U.uRoomT.value = clock;
  life.tick(dt);
  render();
  watch(raw, lively);
  // With reduced motion the page sleeps once nothing eases.
  if (!reduced() || !life.still || lively) raf = requestAnimationFrame(frame);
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

/* ---------- life cycle ---------- */
whenVisible(stage, on => { visible = on; if (on) wake(); else halt(); });
onReducedChange(() => poke());
onQuality(() => resize());
new ResizeObserver(() => resize()).observe(stage);
addEventListener('pagehide', () => {
  halt();
  trash.forEach(o => o.dispose?.());
  book.texture.dispose();
  composer?.dispose();
  renderer?.dispose();
}, { once: true });
if (qs.has('qa')) globalThis.__sonder = { LOOK, CAM, SKYV, book, get life() { return life; }, get field() { return field; }, render, aim, poke };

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
