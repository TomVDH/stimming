// @ts-check
// Sonder on WebGPURenderer: the page, the towers, the camera, the cuts.
// The looks come from the modules beside this file: README.md has the contract.
// The camera and the cuts follow sonder/main.js, the WebGL toy.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { startRenderer } from '../../shared/backend.js';
import { initPage, whenVisible, pageReady, stage as mark, buildSteps, idle as rest, pixelRatio, onQuality, quality, reduced, onReducedChange } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { slowTV } from '../../shared/slowtv.js';
import { skyAt } from '../../shared/sky.js';
import { dayAt } from '../../shared/daytime.js';
import { makeVanTower, VAN_TOWERS, FLOOR_H } from '../../shared/megacity/vancouver.js';
import { makeRoomBook, glassU, GLASS, DIM, glassSync, setClock } from '../../shared/megacity/near/rooms.js';
import { NEAR, TIERS, dressTower, kindsAt, turnAt } from '../field.js';
import { balconyBands } from '../visibility.js';
import { makeSound } from '../sound.js';
import { filmClock } from '../../shared/film.js';
import { filmRows } from '../../shared/film-dev.js';
import { makeArticle } from '../../shared/catalog/article.js';
import { makeLives } from '../lives.js';
import { pickWindow } from '../pick.js';
import { windowHands } from '../windows.js';
import { bayShape } from '../van-bay-shape.js';
import { makeLife } from '../life.js';
import { makeCutter, rareRooms } from '../shots.js';
import { makeFolk } from './folk.js';
import { makeSky } from './sky.js';
import { makeShore } from './shore.js';
import { makeFarField } from './farfield.js';
import { makePrecip } from './precip.js';
import { makePane, WET_PANE } from './pane.js';
import { makeStreet } from '../street.js';
import { makeMirror } from './mirror.js';
import { makeRooms } from '../../shared/megacity/near/rooms-tsl.js';
import { makeFolkGpu } from '../../shared/megacity/near/folk-tsl.js';
import { makeTv } from '../tv.js';
import { weather } from '../../shared/weather.js';
import { makeSurface } from './surface.js';
import { makePost } from './post.js';
mark('libs');

const ID = 'sonder';
const stage = /** @type {HTMLElement} */ (document.getElementById('stage'));
const fail = /** @type {HTMLElement} */ (stage.querySelector('.fail'));
const word = /** @type {HTMLElement} */ (document.getElementById('word')), dip = /** @type {HTMLElement} */ (document.getElementById('dip'));
const qs = new URLSearchParams(location.search);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const DEG = Math.PI / 180;

/* ---------- the scene's uniforms ---------- */
// The WebGL toy's names, as TSL uniform nodes; `.value` works for both.
const { uniform } = TSL;
const U = {
  uFogC: uniform(new THREE.Vector3()), uSky: uniform(new THREE.Vector3()), uCam: uniform(new THREE.Vector3()),
  uAmb: uniform(new THREE.Vector3()), uSheen: uniform(new THREE.Color()),
  uHazeD: uniform(0.0013), uHazeH: uniform(180), uRoomT: uniform(0),
};
const LOOK = { hour: 21.8, amb: 1, glow: 1, sheen: 1, expo: 1.5, veil: 0.2, busy: 0.3, shadows: 1, folkMs: 60, res: 0, storm: 0, snow: 0, fogK: 0, grain: 0.03, bloom: 0.45, threshold: 1.2, cloudGlow: 2 };

/* ---------- camera state ---------- */
const CAM = { x: 0, y: 42, dist: 190, mm: 250, yaw: 0, ease: 0.19, wobble: 0.6, rise: 0.88, lean: 2, zoomK: 1, dragK: 1, turnK: 1, glide: 0.22, pan: 0.38 };
// The side pan: degrees where it is full, starts back, and is gone.
const PAN = [34, 45, 180], MM = [70, 1200];
// Metres seen across at the hero's face.
const spanOf = () => 36 * CAM.dist / CAM.mm;
// The view the camera shows: it has weight, and follows CAM.
const VIEW = { y: CAM.y, yaw: CAM.yaw, span: spanOf(), side: 0, px: 0, py: 0 };
const SPEED = { y: 0, yaw: 0, span: 0, side: 0, px: 0, py: 0 };
// The hand: its place, and its speed in metres and degrees a second; the speed outlives a throw.
// home: true while the picture's shift drifts back.
const HAND = { side: 0, px: 0, py: 0, home: false, vy: 0, vyaw: 0, at: 0, ease: CAM.ease };
let swayTime = 0, swayRate = 1, steadyUntil = 0;
const HERO = NEAR[0];
let VISIT = Number(qs.get('tower') ?? NaN);
if (!(VISIT >= 0)) { VISIT = 0; try { VISIT = (Number(localStorage.getItem(`stimming.${ID}.visit`)) || 0) % 5; localStorage.setItem(`stimming.${ID}.visit`, String(VISIT + 1)); } catch { /* storage is off */ } }

const beat = filmClock(30);
let filmOn = qs.has('film');
const slow = slowTV({ toy: ID, el: stage, onCalm: () => startCuts(), onWake: () => { endCuts(); play(); air.show(visible); poke(); }, onSleep: () => { tv?.play(false); air.show(false); } });
const focus = { on: 'tower', x: 0, y: 0, next: 0 };
const camRow = (id, label, min, max, step) => ({
  id: `cam.${id}`, label, group: 'Hand and weight', type: 'slider', min, max, step, value: CAM[id], persist: true,
  onInput: v => { CAM[id] = v; HAND.ease = CAM.ease; poke(); },
});
const lookRow = (id, label, min, max, step, group = 'Picture') => ({
  id, label, group, type: 'slider', min, max, step, value: LOOK[id], persist: true,
  onInput: v => {
    LOOK[id] = v;
    if (!started) return;
    if (id === 'res') resize(); else applyLook();
    wake();
  },
});
const ui = initPage({ id: ID, bar: {
  actions: [{ verb: 'lives', key: 'L', onPress: () => { ui.action('lives').pressed = lives.toggle(); poke(); } }],
  settings: [
    { type: 'choice', id: 'focusOn', label: 'Focus', value: 'tower',
      options: [{ value: 'tower', label: 'Tower' }, { value: 'near', label: 'Neighbour' }, { value: 'far', label: 'Far towers' }, { value: 'city', label: 'City' }, { value: 'point', label: 'Pointer' }, { value: 'all', label: 'All sharp' }],
      onPick: v => { focus.on = v; focus.next = 0; poke(); } },
    { id: 'busy', label: 'Light changes', type: 'slider', min: 0, max: 1, step: 0.01, value: LOOK.busy, persist: true, onInput: v => { LOOK.busy = v; life?.busy(v); wake(); } },
    { id: 'light', label: 'Window light', type: 'slider', min: 0.1, max: 1.5, step: 0.01, value: 1, persist: true, onInput: v => { GLASS.light = v; if (started) applyLook(); wake(); } },
  ], quality: true,
  performance: [
    { type: 'choice', id: 'look', label: 'Look', value: filmOn ? 'film' : 'lively', persist: true,
      options: [{ value: 'lively', label: 'Lively' }, { value: 'film', label: 'Film' }], onPick: v => { filmOn = v === 'film'; syncFilm(); wake(); } },
    { id: 'aa', label: 'Edges', type: 'choice', value: 'smaa', persist: true,
      options: [{ value: 'smaa', label: 'SMAA' }, { value: 'fxaa', label: 'FXAA' }, { value: 'off', label: 'Off' }], onPick: v => { post?.set({ aa: v }); wake(); } },
  ],
  dev: [
    { id: 'viewer', label: 'Tower model viewer', type: 'link', href: './viewer.html', group: 'Tower' },
    { id: 'roof', label: 'Roof terrace (reloads)', type: 'toggle', group: 'Tower', value: false, persist: true, onToggle: () => location.reload() },
    lookRow('veil', 'Darken the rest', 0, 0.7, 0.01, 'Tower'),
    ...slow.devRows(),
    camRow('turnK', 'Turn speed', 0.2, 3, 0.05),
    camRow('dragK', 'Drag speed', 0.2, 3, 0.05),
    camRow('zoomK', 'Zoom speed', 0.2, 3, 0.05),
    camRow('ease', 'Weight (s)', 0.05, 2, 0.01),
    camRow('glide', 'Glide (s)', 0, 1.2, 0.01),
    camRow('lean', 'Mouse lean (m)', 0, 20, 0.1),
    camRow('wobble', 'Handheld sway', 0, 2, 0.01),
    lookRow('hour', 'Hour', 0, 24, 0.05, 'Time and weather'),
    lookRow('storm', 'Rain', 0, 1, 0.01, 'Time and weather'),
    lookRow('snow', 'Snow', 0, 1, 0.01, 'Time and weather'),
    lookRow('fogK', 'Fog', 0, 1, 0.01, 'Time and weather'),
    lookRow('glow', 'City glow', 0, 3, 0.01, 'Night light'),
    lookRow('cloudGlow', 'City glow on clouds', 0, 5, 0.05, 'Night light'),
    lookRow('amb', 'Sky light', 0, 4, 0.01, 'Night light'),
    lookRow('sheen', 'Glass sheen', 0, 4, 0.01, 'Night light'),
    lookRow('res', 'Render scale (%)', 0, 200, 5),
    lookRow('folkMs', 'Figures redraw (ms)', 15, 250, 5),
    lookRow('expo', 'Exposure', 0.1, 4, 0.01),
    lookRow('bloom', 'Bloom', 0, 2, 0.01),
    lookRow('threshold', 'Bloom threshold', 0, 5, 0.01),
    lookRow('grain', 'Grain', 0, 0.3, 0.005),
    lookRow('shadows', 'Night shadows', 0, 2, 0.05),
    ...filmRows(() => post?.film, ID, () => wake()),
  ],
  keys: [['click', 'shutter'], ['hold', 'light'], ['double-click', 'party'], ['drag', 'look'], ['right-drag', 'shift'], ['scroll', 'zoom']],
  help: [['click', 'Click: shutter'], ['hold', 'Hold: light'], ['double-click', 'Twice: party. Three times: light show'], ['shift + drag', 'Shift-drag: a wave of lights'], ['drag', 'Drag: move and turn'], ['right-drag', 'Right-drag: shift the view'], ['scroll', 'Scroll or pinch: zoom'], ['↑ ↓', 'Move one floor'], ['← →', 'Turn round the tower'], ['Home End', 'Go to the foot or the roof'], ['L', 'Show names and lives'], ['i i', 'Read the article']],
} });
for (const k of Object.keys(LOOK)) LOOK[k] = ui.setting(k)?.value ?? LOOK[k];
if (qs.has('dev')) for (const k of Object.keys(CAM)) CAM[k] = ui.setting(`cam.${k}`)?.value ?? CAM[k];
HAND.ease = CAM.ease;
if (!qs.has('dev')) LOOK.hour = 21.8;
if (qs.get('hour')) LOOK.hour = (Number(qs.get('hour')) || 0) % 24;
for (const k of ['storm', 'snow', 'fog']) if (qs.has(k)) LOOK[k === 'fog' ? 'fogK' : k] = clamp01(qs.get(k));
filmOn ||= ui.setting('look')?.value === 'film';
GLASS.light = ui.setting('light')?.value ?? 1;
const air = makeSound();
try { if (localStorage.getItem(`stimming.${ID}.sound`) === null) ui.sound.set(true); } catch { /* storage is optional */ }
const lives = makeLives({ stage, reduced, wake: () => wake(), cover: () => ui.cover(), state: (s, f, c) => life.state(s, f, c), bare: (s, f, c) => life.bare(s, f, c), go: lookIn });
ui.action('lives').pressed = false;
const introDone = playIntro({ ready: pageReady() });

/* ---------- three ---------- */
/** @type {THREE.WebGPURenderer} */
let renderer;
let backend = '';
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(46, 1, 10, 12000);
const hemi = new THREE.HemisphereLight(0xffffff, 0x101010, 1), moon = new THREE.DirectionalLight(0xb8c8ff, 0.1);
const fog = new THREE.FogExp2(0x000000, 0.0012), trash = [];
const keep = o => { trash.push(o); return o; };
// The book drives both the shots and the room textures.
const book = makeRoomBook(1024);
/** @type {any[]} */
const near = [];
/** @type {any} */
let life = null, veil = null;
// ?lite keeps the light rooms.
/** @type {any} */
let rooms = null, folk = null, tv = null, mirror = null;
// Vancouver's towers wear low-e glass with a teal cast.
GLASS.teal = 0.6;
glassSync();

function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const folkOut = makeFolk(THREE, TSL, U, { folkU: book.folkU }), grain = makeSurface(THREE, TSL, U, { floorH: FLOOR_H });
// The model hero is this many floors tall; the neighbours size themselves to it.
const MAIN_FLOORS = 38;
function addNear() {
  const i = near.length, n = NEAR[i];
  if (!n) return null;
  const kind = kindsAt(VISIT)[i], spec = VAN_TOWERS[kind], own = spec.floors + (spec.upper ?? 0);
  const t = i === 0 ? makeVanTower(keep, 'bay', n.seed, { shape: bayShape(), terrace: ui.setting('roof')?.value === true })
    : makeVanTower(keep, kind, n.seed + VISIT * 7, { extra: (i === 1 ? Math.round(MAIN_FLOORS * 0.7) : Math.min(own, MAIN_FLOORS / 2)) - own });
  // WebGPURenderer ignores the GLSL patches this adds; the rooms module reads them.
  const slot = dressTower(t, U, keep, book, life);
  folkOut.dress(t.group);
  // The rooms read the WebGL slab materials, so they dress first.
  const lit = t.group.children.filter(o => o.name === 'slabs' || o.name === 'decor').map(o => [o, grain.kindOf(o.material)]);
  // The light rooms compile in a twentieth of the time, so the page opens on them.
  rooms.dress(t, true);
  // Glass writes opaque room colour. Let the balcony and wall depth reject hidden pixels first.
  for (const f of t.faces) f.mesh.renderOrder = 1;
  for (const [o, kind] of lit) {
    if (!kind) continue;
    // Grain goes in the lit material; the room light follows it.
    const g = grain.grain(kind, TSL.uniform(t.podiumH));
    o.material.colorNode = TSL.materialColor.mul(g.colour);
    o.material.roughnessNode = TSL.materialRoughness.add(g.rough).clamp(0.04, 1);
    o.material.normalNode = g.normal;
  }
  t.group.traverse(o => { if (o.isMesh && !Array.isArray(o.material) && !lit.some(l => l[0] === o)) o.material = grain.dress(o.material, t.podiumH); });
  t.group.position.set(n.x, 0, n.z);
  t.group.rotation.y = turnAt(VISIT, i);
  scene.add(t.group);
  t.group.traverse(o => { o.userData.tower = i; });
  const tower = Object.assign(t, { slot, decor: t.group.getObjectByName('decor'), half: undefined, bands: balconyBands(t.group), distant: false });
  near.push(tower);
  return tower;
}
// Keeps the neighbours behind the hero as the view goes round it.
// A neighbour crosses over while it is out of the frame.
function face(yaw) {
  for (let i = 1; i < near.length; i++) {
    const n = NEAR[i], dx = n.x - HERO.x, dz = n.z - HERO.z, at = near[i].half ?? 0, rel = (Math.atan2(dx, -dz) + yaw) / Math.PI - at;
    if (Math.abs(rel) < 0.52 && near[i].half !== undefined) continue;
    const half = at + Math.round(rel), w = half * Math.PI;
    if (half === near[i].half) continue;
    MIRROR.dirty = true;
    near[i].half = half;
    near[i].group.position.set(HERO.x + dx * Math.cos(w), 0, HERO.z + dz * Math.cos(w));
    near[i].group.rotation.y = turnAt(VISIT, i) + w;
  }
}
const pv = new THREE.Matrix4(), frustum = new THREE.Frustum();
function cull() {
  pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  frustum.setFromProjectionMatrix(pv, camera.coordinateSystem);
  farField?.cull(frustum);
  const per = 2 * Math.tan(camera.fov * Math.PI / 360) / (H * renderer.getPixelRatio());
  for (const t of near) {
    const d = Math.hypot(camera.position.x - t.group.position.x, camera.position.z - t.group.position.z);
    t.bands(pv, d * per, camera.coordinateSystem);
    if (t.decor) t.decor.visible = d * per < 0.15 * (t.decor.visible ? 1.1 : 0.9);
    if (t !== near[0] && MIRROR.ready && !qs.has('lite')) {
      const distant = d * per > (t.distant ? 0.20 : 0.24);
      if (distant !== t.distant) { rooms.dress(t, distant); t.distant = distant; }
    }
  }
}

// The night runs 0 at dusk to 1 at 3 a.m.; a day hour counts as dusk.
const nightAt = h => h > 5 && h < 19.6 ? 0 : Math.min(1, ((h - 19.6 + 24) % 24) / 7.4);
// The hour sets the haze and the two lights.
/** @type {ReturnType<typeof makeSky> | null} */
let sky = null;
/** @type {ReturnType<typeof makeFarField> | null} */
let farField = null;
/** @type {ReturnType<typeof makePrecip> | null} */
let precip = null;
/** @type {ReturnType<typeof makePane> | null} */
let pane = null;
const WX = { get storm() { return LOOK.storm; }, get snow() { return LOOK.snow; }, get fog() { return LOOK.fogK; } };
function clamp01(v) { return Math.min(1, Math.max(0, Number(v) || 0)); }
const tierNow = () => quality() === 'high' ? 'high' : Math.min(innerWidth, innerHeight) < 500 ? 'low' : 'medium';
/** @type {ReturnType<typeof makeShore> | null} */
let shore = null;
/** @type {ReturnType<typeof makeStreet> | null} */
let street = null;
function applyLook() {
  const n = nightAt(LOOK.hour), wx = weather(WX.storm, { fog: WX.fog }), wetSky = wx.clouds * Math.min(1, WX.storm * 3 + WX.snow);
  const s = sky ? sky.set(n, { glow: LOOK.glow, stars: 1 - wetSky, cover: Math.max(0.6, wetSky, WX.snow * 0.8), cloudGlow: LOOK.cloudGlow }, LOOK.hour) : skyAt(LOOK.hour), D = dayAt(LOOK.hour), day = D.day;
  // Daylight drowns the lamps behind the glass.
  DIM.day = 1 - 0.85 * day;
  glassSync();
  // String lights and lamps go out as the day comes.
  const dusk = 1 - Math.min(1, day * 1.6);
  for (const t of near) for (const o of t.group.children) {
    if (o.name === 'halos') o.visible = dusk > 0.3;
    else if (o.name === 'bulbs') o.material.color.setScalar(0.06 + 0.94 * dusk);
  }
  // Storm and snow thicken the haze.
  U.uHazeD.value = 0.0013 + wx.fogD * 0.5 + 0.0012 * Math.max(WX.storm, WX.snow * 0.8);
  shore?.water(wx);
  const glow = new THREE.Vector3(0.05, 0.022, 0.008).multiplyScalar(LOOK.glow * (1 - 0.45 * n) * (1 - day));
  const hazeC = U.uFogC.value.fromArray(s.anti).multiplyScalar(0.9).addScaledVector(glow, 0.7);
  fog.color.setRGB(hazeC.x, hazeC.y, hazeC.z);
  /** @type {THREE.Color} */ (scene.background).copy(fog.color);
  U.uAmb.value.fromArray(s.zen).multiplyScalar((2.2 - 1.3 * day) * LOOK.amb).addScaledVector(glow, 1.4 * LOOK.amb);
  U.uSky.value.copy(U.uAmb.value);
  U.uSheen.value.setRGB(s.anti[0] + glow.x * 2, s.anti[1] + glow.y * 2, s.anti[2] + glow.z * 2).multiplyScalar(LOOK.sheen);
  hemi.color.setRGB(s.zen[0], s.zen[1], s.zen[2]).multiplyScalar((10 - 8.2 * day) * LOOK.amb);
  hemi.groundColor.setRGB(glow.x, glow.y, glow.z).multiplyScalar(5 * LOOK.amb);
  // The key light: the sun by day, brought round to the front; the moon by night.
  if (day > 0.02) { moon.color.fromArray(D.light); moon.intensity = 2.4 * D.level * day * wx.sunK; moon.position.set(D.sun[0] * 500, Math.max(0.15, D.sun[1]) * 500, 320); }
  else { moon.color.set(0xb8c8ff); moon.intensity = 0.1; moon.position.set(300, 400, -500); }
  street?.set(day);
  life.night(n, day);
  // The horizon city's windows follow the night and the day.
  if (farField?.city) farField.city.uniforms.uWinK.value = (1 - 0.5 * n) * (1 - 0.85 * day) * (GLASS.light ?? 1);
  renderer.toneMappingExposure = LOOK.expo * (1 - 0.4 * day);
  veil.material.opacity = LOOK.veil;
  post?.set({ grade: { lift: (1 - day) * LOOK.shadows, grain: LOOK.grain }, bloom: { strength: LOOK.bloom, threshold: LOOK.threshold } });
  MIRROR.dirty = true;
}

/* ---------- the mirrored city: mirror.js ---------- */
// A change of sky or towers redraws it, never a frame.
// ready: its shaders are compiled.
const MIRROR = { dirty: true, ready: false, at: 0 };
const cityOf = () => ({ scene, rooms, at: new THREE.Vector3(HERO.x, 55, HERO.z), uCam: U.uCam, uSolid: sky?.uniforms.uSolid,
  hide: [near[0].group, veil, precip?.object].filter(Boolean), panes: near.slice(1).flatMap(t => t.faces.map(f => f.mesh)) });
function reflect() {
  // A dragged slider waits for a quiet moment.
  if (!MIRROR.ready || !MIRROR.dirty || performance.now() - MIRROR.at < 400) return;
  MIRROR.dirty = false;
  // The cube looks all round: nothing is culled for it.
  farField?.cull(null);
  for (const t of near) { t.bands(null, 0); if (t.decor) t.decor.visible = true; }
  mirror.draw(cityOf());
  MIRROR.at = performance.now();
}

/** @type {ReturnType<typeof makePost> | null} */
let post = null;
function syncFilm() {
  if (post) post.set({ film: filmOn && !reduced() ? post.film.look : null });
}
async function build() {
  // trackTimestamp costs a query each frame, so only ?stats asks for it.
  ({ renderer, backend } = await startRenderer(THREE.WebGPURenderer, { antialias: true, powerPreference: 'high-performance', trackTimestamp: qs.has('stats') }));
  // K: shared/output.js ouAcesFit at exposure / 0.6 is three's own ACES curve.
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const lost = renderer.onDeviceLost;
  renderer.onDeviceLost = info => { lost.call(renderer, info); halt(); renderer = /** @type {any} */ (null); fail.removeAttribute('hidden'); };
  stage.appendChild(renderer.domElement);
  /** @type {HTMLElement} */ (document.getElementById('flag')).textContent = backend === 'webgpu' ? 'WebGPU' : 'WebGL2';
  scene.fog = fog;
  scene.background = new THREE.Color();
  sky = makeSky(THREE, TSL, U, { octaves: quality() === 'low' ? 3 : 5 });
  scene.add(hemi, moon, sky.object);
  life = makeLife(book, seeded(7), { reduced });
  farField = makeFarField(THREE, TSL, U, { book, hero: HERO, keep, tier: tierNow(), life, glassU });
  scene.add(farField.object);
  life.busy(LOOK.busy);
  shore = makeShore(THREE, TSL, U, { hero: HERO, reach: 7000 });
  shore.water(weather(WX.storm, { fog: WX.fog }));
  precip = makePrecip(THREE, TSL, U);
  // A box draws only after its first step sets its count.
  precip.object.traverse(o => { if (o.isMesh) o.visible = false; });
  scene.add(precip.object);
  scene.add(shore.object);
  // A thin veil behind the hero: everything past it darkens a little.
  veil = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1)), keep(new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: LOOK.veil, depthWrite: false, fog: false, toneMapped: false })));
  veil.renderOrder = 5;
  veil.frustumCulled = false;
  scene.add(veil);
  // Their textures come first: the room shader compiles for them.
  folk = makeFolkGpu(THREE, TSL, renderer);
  tv = makeTv('../shared/loops/');
  book.folkU.value = folk.texture;
  book.tvU.value = tv.texture;
  // The glass compiles for the cube, so the cube comes first.
  mirror = makeMirror(THREE, renderer, { book, size: tierNow() === 'low' ? 512 : 1024 });
  rooms = makeRooms(THREE, TSL, U, { book });
  // Bokeh reads near once; place() keeps this value.
  camera.near = Math.max(10, CAM.dist - 62);
  // The bloom numbers are the WebGL toy's. ?film turns Film on.
  post = makePost(THREE, TSL, renderer, scene, camera, U, { bloom: { strength: 0.45, radius: 0.55, threshold: 1.2, dirt: 0.6 }, grade: { tint: [0.0006, 0.0008, 0.0016], vig: 0.5, vigIn: 0.4, grain: 0.03 }, film: filmOn && !reduced(), aa: ui.setting('aa')?.value ?? 'smaa' });
  pane = WET_PANE ? makePane(THREE, TSL, renderer) : null;
  if (pane) post.insert(pane.node);
  const hero = addNear(), pod = hero.podium;
  // The lamps come before the first compile: the count of lights is in the shaders.
  street = makeStreet({ group: hero.group, half: [pod.w / 2, pod.d / 2], mid: [pod.cx, pod.cz] });
  scene.add(street.group);
}

// The full rooms and the mirrored city compile off the main thread, then fade in over the light rooms.
async function furnished() {
  const city = mirror.compile(cityOf);
  if (!qs.has('lite')) {
    // Each use of a room has its own program; all of them compile at once.
    await rooms.compile(near, m => post.compile(m));
    mark('rooms compiled');
    near.forEach(t => rooms.dress(t));
    // three lists the meshes and their materials at once, before its first wait.
    const ready = post.compile();
    near.forEach(t => rooms.dress(t, true));
    await ready;
  }
  await city;
  if (!renderer) return;
  if (started) dissolve();
  if (!qs.has('lite')) near.forEach(t => rooms.dress(t));
  MIRROR.ready = true;
  mark('full rooms');
  await folk.start(clock);
  poke();
}
// Holds the last picture over the new one while it fades.
function dissolve() {
  const from = renderer.domElement, c = document.createElement('canvas');
  c.width = from.width; c.height = from.height;
  draw();
  c.getContext('2d')?.drawImage(from, 0, 0);
  c.className = 'on';
  c.style.pointerEvents = 'none';
  from.after(c);
  c.animate({ opacity: [1, 0] }, { duration: 900, easing: 'ease-in-out', fill: 'forwards' }).finished.finally(() => c.remove());
}

/* ---------- slow TV and the cuts ---------- */
// k: 1 in a shot, falling to 0 after it; low: 1 with the eye at the street.
/** @type {{ on: boolean, k: number, low: number, t: number, now: any, next: any }} */
const SHOT = { on: false, k: 0, low: 0, t: 0, now: null, next: null };
// How much of the last shot is left: it goes softly, over 2.5 s.
const soft = v => v * v * (3 - 2 * v), left = () => SHOT.on ? 1 : soft(SHOT.k);
let lowFrom = 0, panFrom = 0;
const DIP_S = 1.05;
/** @type {any} */
let rare = null;
function startCuts() {
  if (!started || reduced() || SHOT.on || noteWas) return;
  const t = near[0];
  t.group.updateMatrixWorld();
  rare ??= rareRooms(t.homes);
  SHOT.next = makeCutter({ tower: t, top: t.top, low: t.podiumH + 12, hx: heroX(), hz: HERO.z, life, rooms: rare, dist: CAM.dist, rise: CAM.rise,
    // The picture's size in metres, for a lens of one millimetre.
    frame: () => { const h = tall(36 * CAM.dist, W / H); return { w: h * W / H, h }; } });
  SHOT.on = true; SHOT.k = 1; SHOT.now = null; HAND.vy = HAND.vyaw = 0;
  wake();
}
function endCuts() {
  if (!SHOT.on) return;
  SHOT.on = false;
  SHOT.now?.restore?.();
  lowFrom = SHOT.low;
  word.classList.remove('on');
  dip.classList.remove('on');
  // Keep the shot's composition until the user turns. The pan otherwise
  // moves the window away from a tap as the automatic shot fades.
  HAND.home = false;
  panFrom = panAt(VIEW.yaw);
  VIEW.px -= panFrom;
  HAND.px = VIEW.px;
  aim();
}
// Moves the shot on. The end of one is a straight cut to the next.
function cuts(dt) {
  if (!SHOT.on) { if (SHOT.k) { SHOT.k = Math.max(0, SHOT.k - dt / 2.5); SHOT.low = lowFrom * left(); } return; }
  // In the run-out before sleep the last shot slows to a stop.
  const pace = slow.state === 'settle' ? Math.max(0, 1 - slow.outMs / 15000) : 1;
  SHOT.t += dt * pace;
  if (!SHOT.now || SHOT.t >= SHOT.now.secs && pace === 1) { SHOT.now?.restore?.(); SHOT.now = SHOT.next(); SHOT.t = 0; }
  dip.classList.toggle('on', SHOT.now.kind === 'opening' && SHOT.t > SHOT.now.secs - DIP_S);
  const { from: a, to: b, secs, ease, light, mark: name, sparks } = SHOT.now, u = Math.min(1, SHOT.t / secs), own = ease?.(SHOT.t);
  if (light && !light.done && SHOT.t >= light.at) { light.done = true; light.on(); }
  while (sparks?.length && SHOT.t >= sparks[0].at) sparks.shift().on();
  word.classList.toggle('on', !!name && SHOT.t > name[0] && SHOT.t < name[1]);
  const at = k => k === 'mm' && own ? own.mm : (a[k] ?? 0) + ((b[k] ?? 0) - (a[k] ?? 0)) * (own ? k === 'yaw' ? own.turn : own.aim : u);
  CAM.y = VIEW.y = at('y'); CAM.yaw = VIEW.yaw = at('yaw'); CAM.mm = at('mm'); VIEW.span = spanOf();
  HAND.px = VIEW.px = at('px'); HAND.py = VIEW.py = 0; VIEW.side = 0; SHOT.low = a.low ?? 0;
  for (const k of Object.keys(SPEED)) SPEED[k] = 0;
}

/* ---------- camera ---------- */
let W = 1, H = 1, rung = 0;
const heroX = () => HERO.x + CAM.x + near[0].cx * Math.cos(near[0].group.rotation.y);
let lookWas = null;
let article = null, noteWas = null, noteKey = -Infinity;
function openNote() {
  if (!started || noteWas) return;
  endCuts();
  catchView();
  article ??= makeArticle({ stage, toy: 'Sonder', base: new URL('../', import.meta.url).href, load: () => import('../article.js') });
  noteWas = { y: CAM.y, yaw: CAM.yaw, mm: CAM.mm, px: HAND.px, py: HAND.py, mode: focus.on };
  focus.on = 'tower';
  CAM.mm = MM[0]; CAM.yaw = 28;
  CAM.y = near[0].top - tall(spanOf(), W / H) * (W <= 640 ? 0.36 : 0.22);
  HAND.home = false; HAND.py = 0;
  HAND.px = (W <= 640 ? 0 : 0.265) * spanOf() - panAt(CAM.yaw, spanOf());
  aim(); poke();
  article.setView('wide');
  article.open({ id: 'sonder', name: 'Sonder', type: '', place: null, latin: null, rows: [], wiki: null, colour: null, compare: null });
}
function closeNote(back = true) {
  if (!noteWas) return;
  article.close();
  const { mode, px, py, ...cam } = noteWas;
  focus.on = mode;
  if (back) { Object.assign(CAM, cam); HAND.px = px; HAND.py = py; }
  noteWas = null; noteKey = -Infinity;
  aim(); poke();
}
stage.addEventListener('click', e => { if (e.target instanceof Element && e.target.closest('.a-hint')) closeNote(); });
function lookIn(at) {
  endCuts();
  catchView();
  if (at) {
    lookWas ??= { y: CAM.y, yaw: CAM.yaw, mm: CAM.mm, px: HAND.px, py: HAND.py };
    CAM.mm = 620; CAM.y = at.y; CAM.yaw = at.yaw;
    const a = CAM.yaw * DEG;
    HAND.px = (at.x - heroX()) * Math.cos(a) - (at.z - HERO.z) * Math.sin(a) - panAt(CAM.yaw, spanOf());
    HAND.py = 0;
  } else if (lookWas) {
    const { px, py, ...cam } = lookWas;
    Object.assign(CAM, cam); HAND.px = px; HAND.py = py; lookWas = null;
  }
  HAND.home = false;
  aim(); poke();
}
// The lens fits the span across; a wide screen still sees ten floors.
const tall = (span, aspect) => Math.max(span / aspect, span * 0.65);
function aim() {
  CAM.mm = clamp(CAM.mm, MM[0], MM[1]);
  // The picture's lower edge stays above the podium: no street.
  const half = tall(spanOf(), W / H) / 2, low = near[0].podiumH + half * 0.92, high = near[0].top + half * 0.1;
  CAM.y = low > high ? (low + high) / 2 : clamp(CAM.y, low, high);
  // The view goes all the way round; both angles wrap together.
  const lap = Math.round(CAM.yaw / 360) * 360;
  CAM.yaw -= lap;
  VIEW.yaw -= lap;
  if (!started) place(0, true);
}
// The side pan in metres at a yaw, for the span in view.
function panAt(yaw, span = VIEW.span) {
  const arc = yaw - Math.round(yaw / 360) * 360, x = clamp((Math.abs(arc) - PAN[1]) / (PAN[2] - PAN[1]), 0, 1);
  return Math.sign(arc) * Math.sin(Math.min(1, Math.abs(arc) / PAN[0]) * Math.PI / 2) * (1 - soft(x)) * CAM.pan * span * Math.min(1, W / H);
}
// Slow sines only: a long lens turns fast ones into a judder.
const sway = (t, a, b, c) => Math.sin(t * a) * 0.6 + Math.sin(t * b + 1.7) * 0.3 + Math.sin(t * c + 4.1) * 0.1;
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
  // Under the hand the picture keeps to the hand; keys and the wheel ease.
  const held = stroke?.kind === 'look' || stroke?.kind === 'shift' || touches.size >= 2;
  const slowly = held ? 0.032 : HAND.vy || HAND.vyaw ? 0.065 : HAND.ease;
  pull('y', CAM.y, slowly);
  pull('yaw', CAM.yaw, slowly);
  pull('span', spanOf(), touches.size >= 2 ? 0.04 : Math.min(HAND.ease, CAM.ease));
  if (HAND.home && !stroke) {
    const k = reduced() ? 0 : Math.exp(-dt / 0.85);
    HAND.px *= k; HAND.py *= k;
    if (Math.abs(HAND.px) + Math.abs(HAND.py) < 0.02) { HAND.px = HAND.py = 0; HAND.home = false; }
  }
  pull('px', HAND.px, slowly);
  pull('py', HAND.py, slowly);
  pull('side', reduced() || SHOT.on ? 0 : HAND.side, 0.42);
  camera.fov = 2 * Math.atan(tall(VIEW.span, W / H) / 2 / CAM.dist) / DEG;
  // Nothing stands between the eye and the hero: the lens cuts it away.
  camera.near = Math.max(10, CAM.dist - 62);
  camera.updateProjectionMatrix();
  const eyeShift = VIEW.px + (SHOT.on ? 0 : panFrom * left());
  const top = near[0].top, up = clamp((VIEW.y - top + 24) / 24, 0, 1), lv = clamp((VIEW.y - top + 60) / 36, 0, 1),
    // Near the roof the eye rises to the aim's height, so the rooms there are seen level.
    drop = CAM.rise * tall(VIEW.span, W / H) / 2 * (1 - lv * lv * (3 - 2 * lv)),
    // At the top the eye climbs over the edge and looks down on the roof.
    own = Math.max(4, VIEW.y - drop * (1 - up) + 46 * up * up * (3 - 2 * up)), eye = own + (7 - own) * SHOT.low, lean = VIEW.side * CAM.lean * Math.min(1, VIEW.span / 32) + eyeShift * 0.3;
  // Slow the phase instead of snapping the camera back to centre under a finger.
  const steady = !SHOT.on && (stroke || touches.size || noteWas || performance.now() < steadyUntil);
  swayRate += ((steady ? 0 : 1) - swayRate) * (1 - Math.exp(-dt / (steady ? 0.08 : 0.65)));
  swayTime += dt * swayRate;
  const yaw = VIEW.yaw * DEG, w = reduced() ? 0 : CAM.wobble * Math.min(1, VIEW.span / 42), t = swayTime, hx = heroX();
  camera.position.set(hx + Math.sin(yaw) * CAM.dist + Math.cos(yaw) * lean, Math.max(4, eye + VIEW.py * 0.3) + w * 0.2 * sway(t, 0.21, 0.47, 0.83), HERO.z + Math.cos(yaw) * CAM.dist - Math.sin(yaw) * lean);
  // The view pans with the swing: the tower leaves the centre.
  // It comes back to the centre at the tower's far side.
  const pan = SHOT.on ? 0 : panAt(VIEW.yaw);
  face(yaw);
  // Move the eye for parallax, keeping the point of aim still.
  const aside = pan + VIEW.px;
  camera.lookAt(hx + Math.cos(yaw) * aside, VIEW.y + VIEW.py, HERO.z - Math.sin(yaw) * aside);
  camera.rotateX(w * 0.06 * DEG * sway(t, 0.17, 0.39, 0.71));
  camera.rotateY(w * 0.08 * DEG * sway(t, 0.13, 0.31, 0.62));
  camera.rotateZ(w * 0.12 * sway(t, 0.11, 0.27, 0.53) * DEG);
  camera.updateMatrixWorld();
  U.uCam.value.copy(camera.position);
  // The veil faces the eye, just behind the hero.
  camera.getWorldDirection(veil.position).multiplyScalar(CAM.dist + 44).add(camera.position);
  veil.quaternion.copy(camera.quaternion);
  veil.scale.setScalar(VIEW.span * 6);
  return Math.abs(HAND.px - VIEW.px) + Math.abs(HAND.py - VIEW.py) > 0.01 || Math.abs(CAM.y - VIEW.y) > 0.01 || Math.abs(CAM.yaw - VIEW.yaw) > 0.01 || Math.abs(spanOf() - VIEW.span) > 0.01;
}
// Slow-frame rungs take pixels.
const RUNG_PR = [1, 0.85, 0.7];
function resize() {
  if (!renderer || !near.length) return;
  const r = stage.getBoundingClientRect();
  W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
  // A small plain screen draws at up to 1.5 times its size, for smooth edges.
  const pr = LOOK.res > 0 ? Math.min(3, devicePixelRatio * LOOK.res / 100) * RUNG_PR[rung] : rung ? pixelRatio(W, H) * RUNG_PR[rung] : Math.max(pixelRatio(W, H), Math.min(1.5, Math.sqrt(1.5e6 / (W * H))));
  renderer.setPixelRatio(pr);
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  post?.resize(W, H, pr);
  lives.resize();
  const shown = TIERS[quality() === 'high' ? 'high' : Math.min(W, H) < 500 ? 'low' : 'medium'][0];
  near.forEach((t, i) => { t.group.visible = i < shown; });
  aim();
  // A new size clears the canvas, so a sleeping page draws once.
  if (started && !raf) draw();
  wake();
}

/* ---------- frame loop ---------- */
let raf = 0, last = 0, visible = true, started = false, clock = 0, shown = false, warm = 0;
let folkAt = 0;
const play = () => tv?.play(visible && !reduced() && slow.state !== 'sleep');
let lastInput = performance.now(), slowT = 0, slowAvg = 0, upT = 0;
function draw() { folkOut.update(); rooms.upload(renderer); rooms.update(); reflect(); cull(); lens(); post.render(); }
// The WebGL toy's lens: 4 times a real one, at f/2.
const LENS = { bokeh: { focus: CAM.dist, aperture: 0 } };
function lens() {
  const f = Math.min(36 * CAM.dist / VIEW.span / 1000, 0.25);
  const b = LENS.bokeh;
  b.aperture = focus.on === 'all' ? 0 : 4 * f * f / (2 * (CAM.dist - f)) / (0.036 * H / W) / 2;
  if (focus.on === 'point') {
    const now = performance.now();
    if (now >= focus.next) {
      focus.next = now + 200;
      const hit = windowAt(focus.x, focus.y);
      b.focus = hit ? -hit.tower.group.position.clone().applyMatrix4(camera.matrixWorldInverse).z - 10 : CAM.dist + 1500;
    }
  } else if (focus.on === 'near' && near[1]) b.focus = -near[1].group.position.clone().applyMatrix4(camera.matrixWorldInverse).z - 12;
  else b.focus = CAM.dist + (focus.on === 'far' ? 330 : focus.on === 'city' ? 1500 : 0);
  post.set(LENS);
}
function frame(now) {
  raf = 0;
  if (!visible || !renderer || !started) return;
  beat.fps = post.film.look.fps;
  if (post.film.on && !beat.due(now)) { raf = requestAnimationFrame(frame); return; }
  const raw = (now - last) / 1000, lively = now - lastInput < 3000, dt = clamp(raw, 0, 1 / 15);
  last = now;
  clock += dt;
  if (!reduced()) U.uRoomT.value = clock;
  life.tick(dt);
  if (!reduced()) sky?.update(dt);
  farField?.update(dt);
  if (pane) { const w = weather(WX.storm, { fog: WX.fog }); pane.step(dt, { rain: Math.max(w.air, WX.snow * 0.3), wind: w.wind, fog: WX.fog }, reduced()); }
  if (precip) { const wet = weather(WX.storm, { fog: WX.fog }); precip.step(reduced() ? 0 : dt, reduced() ? 3 : clock, { camera, dist: CAM.dist, hero: HERO, rain: wet.air, snow: WX.snow, wind: wet.wind * 1.6, w: W, h: H }); }
  if (!reduced()) {
    const distant = perPixel() / renderer.getPixelRatio() > 0.07;
    tv?.draw(now, distant ? 100 : 33);
    if (folk && now - folkAt > (distant ? Math.max(120, LOOK.folkMs) : LOOK.folkMs)) { folkAt = now; folk.step(clock); }
  }
  const motionDt = clamp(raw, 0, 0.12);
  coast(motionDt);
  cuts(dt);
  const snap = !shown && (SHOT.now ? ++warm > 1 : ++warm > 6), moving = place(motionDt, snap);
  setClock();
  if (hands.step(life, stroke, clock, dt, now)) lastInput = now;
  soundAt(clock);
  lives.step(dt, { camera, W, H, span: VIEW.span, tower: near[0], quiet: !!noteWas || word.classList.contains('on') });
  const t0 = performance.now();
  draw();
  stats?.(raw * 1000, performance.now() - t0);
  if (snap) { shown = true; renderer.domElement.classList.add('on'); }
  watch(raw, lively);
  if (raf || slow.state === 'sleep') return;
  if (!reduced() || !life.still || lively || moving) raf = requestAnimationFrame(frame);
  else setTimeout(wake, life.next * 1000);
}
// A slow device steps down one rung at a time.
function watch(raw, lively) {
  if (!lively || rung > 1 || raw > 0.25) return;
  upT += raw;
  if (upT < 4) return;
  slowAvg += (raw - slowAvg) * 0.1;
  slowT = slowAvg > 1 / 36 ? slowT + raw : 0;
  if (slowT > 2) { rung++; slowT = slowAvg = upT = 0; resize(); }
}
function wake() { if (raf || !visible || !renderer || !started) return; last = performance.now(); raf = requestAnimationFrame(frame); }
function poke() { lastInput = performance.now(); wake(); }
function halt() { cancelAnimationFrame(raf); raf = 0; }
function soundAt(t) {
  if (visible && slow.state !== 'sleep') air.step(t, { h: clamp(VIEW.y / near[0].top, 0, 1), late: nightAt(LOOK.hour), yaw: VIEW.yaw * DEG });
}

// ?stats: the backend, and the medians of the last 120 frames.
/** @type {((gap: number, cpu: number) => void) | null} */
let stats = null;
const FRAMES = { gap: /** @type {number[]} */ ([]), cpu: /** @type {number[]} */ ([]), gpu: /** @type {number[]} */ ([]) };
const median = a => a.length ? [...a].sort((p, q) => p - q)[a.length >> 1] : NaN;
function makeStats() {
  const el = Object.assign(document.createElement('p'), { className: 'stats' });
  stage.append(el);
  let n = 0, busy = false;
  const add = (a, v) => { a.push(v); if (a.length > 120) a.shift(); };
  return (gap, cpu) => {
    // A wake's first gap can be negative.
    if (gap > 0) add(FRAMES.gap, gap);
    add(FRAMES.cpu, cpu);
    if (!busy) { busy = true; renderer.resolveTimestampsAsync('render').then(ms => { if (ms) add(FRAMES.gpu, ms); }).catch(() => {}).finally(() => { busy = false; }); }
    if (n++ % 30) return;
    const i = renderer.info.render, c = renderer.domElement;
    const gpu = FRAMES.gpu.length ? `  gpu ${median(FRAMES.gpu).toFixed(2)} ms` : '';
    el.textContent = `${backend}  ${c.width} x ${c.height}\nframe ${median(FRAMES.gap).toFixed(1)} ms  cpu ${median(FRAMES.cpu).toFixed(1)} ms${gpu}\n${i.drawCalls} draws  ${i.triangles} triangles`;
  };
}

/* ---------- input ---------- */
const hands = windowHands(book), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function windowAt(x, y) {
  const r = stage.getBoundingClientRect();
  ndc.set(2 * (x - r.left) / r.width - 1, 1 - 2 * (y - r.top) / r.height);
  ray.setFromCamera(ndc, camera);
  const pickables = near.filter(t => t.group.visible).flatMap(t => t.group.children.filter(o => o.visible && !['rails', 'screens', 'decor', 'bulbs', 'halos', 'folk', 'lamps', 'awnings'].includes(o.name)));
  return pickWindow(ray, { near, pickables });
}
// Metres of tower per screen pixel at the hero's face.
const perPixel = () => 2 * CAM.dist * Math.tan(camera.fov * Math.PI / 360) / H;
// At long focal lengths the edge apartments still need to be reachable.
const shiftLimit = span => Math.max(12, span * 0.45);
const scan = dy => { CAM.y += dy; aim(); poke(); };
// Degrees of turn per screen pixel: the hero's face keeps under the hand.
// A degree moves the face by the pan and by the turn of a 12 m radius.
const turnPx = () => perPixel() / Math.max(0.18, panAt(CAM.yaw + 0.5) - panAt(CAM.yaw - 0.5) + 12 * DEG) * CAM.turnK;
/** @type {any} */
let stroke = null;
const touches = new Map();
const fingers = () => {
  const [a, b] = touches.values();
  return { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2, gap: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)) };
};
function catchView() {
  CAM.y = VIEW.y; CAM.yaw = VIEW.yaw; CAM.mm = 36 * CAM.dist / VIEW.span;
  HAND.px = VIEW.px; HAND.py = VIEW.py; HAND.side = VIEW.side;
  HAND.home = false; HAND.vy = HAND.vyaw = 0; HAND.ease = CAM.ease;
  for (const k of Object.keys(SPEED)) SPEED[k] = 0;
}
// Keep the point under the wheel or pinch centre on the same screen pixel.
// Use target spans so a burst of wheel events adds up before the next frame.
function zoom(k, x, y, dx = 0, dy = 0) {
  closeNote(false);
  const r = stage.getBoundingClientRect(), aspect = W / H, before = spanOf();
  CAM.mm = clamp(CAM.mm / k, MM[0], MM[1]);
  const after = spanOf(), high = tall(after, aspect), delta = tall(before, aspect) - high;
  HAND.vy = HAND.vyaw = 0; HAND.home = false; HAND.ease = touches.size >= 2 ? 0.04 : CAM.ease;
  const shift = panAt(CAM.yaw, before) - panAt(CAM.yaw, after);
  const wide = shiftLimit(after);
  HAND.px = clamp(HAND.px + shift + ((x - r.left) / r.width - 0.5) * delta * aspect - dx * high / r.height, -wide, wide);
  CAM.y += (0.5 - (y - r.top) / r.height) * delta + dy * high / r.height;
  HAND.py = clamp(HAND.py, -high * 0.35, high * 0.35);
  steadyUntil = performance.now() + 900;
  aim(); poke();
}
stage.addEventListener('pointerdown', e => {
  if (!started || e.button === 1) return;
  if (e.target instanceof Element && e.target.closest('.cat-art, .lives')) return;
  closeNote(false);
  catchView();
  steadyUntil = performance.now() + 900;
  const hit = e.button === 2 ? null : windowAt(e.clientX, e.clientY);
  stroke = { id: e.pointerId, hit, last: hit, t0: performance.now(), x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, kind: e.button === 2 ? 'shift' : e.shiftKey && hit ? 'wave' : 'tap' };
  poke();
  try { stage.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer has no capture */ }
  // Two fingers zoom.
  if (e.pointerType === 'touch') touches.set(e.pointerId, e);
  if (touches.size >= 2) stroke = null;
});
stage.addEventListener('pointerleave', () => { HAND.side = 0; });
stage.addEventListener('pointermove', e => {
  focus.x = e.clientX; focus.y = e.clientY;
  if (touches.size === 2 && touches.has(e.pointerId)) {
    const from = fingers();
    touches.set(e.pointerId, e);
    const to = fingers();
    zoom(from.gap / to.gap, from.x, from.y, to.x - from.x, to.y - from.y);
    return;
  }
  if (touches.has(e.pointerId)) touches.set(e.pointerId, e);
  if (touches.size >= 2) return;
  // The mouse's place on the page leans the eye a little.
  if (e.pointerType !== 'touch' && !stroke && !noteWas) {
    const r = stage.getBoundingClientRect();
    HAND.side = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
    steadyUntil = performance.now() + 750;
    wake();
  }
  if (!stroke || e.pointerId !== stroke.id) return;
  // A release outside the page sends no pointerup.
  if (e.pointerType === 'mouse' && !e.buttons && e.isTrusted) { stroke = null; HAND.vy = HAND.vyaw = 0; return; }
  if (stroke.kind === 'tap') {
    if (Math.hypot(e.clientX - stroke.x0, e.clientY - stroke.y0) <= (e.pointerType === 'touch' ? 8 : 4)) return;
    stroke.kind = 'look';
    HAND.at = stroke.t0;
  }
  const mx = e.clientX - stroke.x, my = e.clientY - stroke.y;
  if (stroke.kind === 'look') {
    // Ignore sideways noise while climbing. A deliberate turn starts immediately.
    const across = Math.abs(e.clientX - stroke.x0), climb = Math.abs(e.clientY - stroke.y0);
    stroke.turns ||= across > Math.min(16, climb * 0.45);
    const dy = my * perPixel() * CAM.dragK, dd = stroke.turns ? -mx * turnPx() : 0;
    CAM.yaw += dd;
    if (dd && Math.abs(HAND.px) > 0.01) HAND.home = true;
    scan(dy);
    // The hand's speed, smoothed: a release carries on with it.
    const t = performance.now(), s = Math.max(0.004, (t - HAND.at) / 1000), m = 1 - Math.exp(-s / 0.055);
    HAND.vy += (dy / s - HAND.vy) * m;
    HAND.vyaw += (dd / s - HAND.vyaw) * m;
    HAND.at = t;
  }
  if (stroke.kind === 'shift') {
    const high = tall(VIEW.span, W / H), wide = shiftLimit(VIEW.span);
    HAND.px = clamp(HAND.px - mx * perPixel(), -wide, wide);
    // The shift never shows the ground.
    HAND.py = clamp(HAND.py + my * perPixel(), Math.max(-high * 0.35, Math.min(0, near[0].podiumH + high * 0.42 - CAM.y)), high * 0.35);
    poke();
  }
  stroke.x = e.clientX; stroke.y = e.clientY;
  if (stroke.kind === 'wave') {
    const h = windowAt(e.clientX, e.clientY), a = stroke.last;
    if (h && h.slot === a.slot && h.floor === a.floor && h.col !== a.col) {
      life.wave(h.slot, h.floor, a.col, h.col);
      stroke.last = h;
      poke();
    }
  }
});
// A thrown view runs on at the hand's speed and slows to a stop.
function coast(dt) {
  if (stroke || touches.size || !HAND.vy && !HAND.vyaw) return;
  if (!CAM.glide || reduced()) { HAND.vy = HAND.vyaw = 0; return; }
  const run = CAM.glide * (1 - Math.exp(-dt / CAM.glide)), to = CAM.y + HAND.vy * run;
  CAM.y = to;
  CAM.yaw += HAND.vyaw * run;
  aim();
  const k = Math.exp(-dt / CAM.glide);
  // The foot and the roof stop it.
  HAND.vy = Math.abs(CAM.y - to) > 1e-4 || Math.abs(HAND.vy) < 0.004 * VIEW.span ? 0 : HAND.vy * k;
  HAND.vyaw = Math.abs(HAND.vyaw) < 0.1 ? 0 : HAND.vyaw * k;
  lastInput = performance.now();
}
stage.addEventListener('pointerup', e => {
  if (stroke?.id !== e.pointerId) return;
  if (stroke.kind === 'tap' && stroke.hit && !stroke.held) {
    // A slow frame can straddle the hold threshold and the release.
    if (!hands.step(life, stroke, clock, 0, performance.now())) hands.press(life, stroke.hit, e, clock);
    poke();
  }
  if (stroke.kind !== 'look') return;
  // A hand at rest leaves the view there.
  const carry = reduced() ? 0 : soft(clamp((110 - (performance.now() - HAND.at)) / 90, 0, 1));
  const speed = 1.35 * tall(VIEW.span, W / H);
  HAND.vy = carry * speed * Math.tanh(HAND.vy / speed);
  HAND.vyaw = carry * 65 * Math.tanh(HAND.vyaw / 65);
  HAND.ease = 0.085;
  poke();
});
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(n, e => {
  const id = /** @type {PointerEvent} */ (e).pointerId;
  if (stroke?.id === id) {
    if (n !== 'pointerup') HAND.vy = HAND.vyaw = 0;
    stroke = null;
  }
  if (touches.delete(id) && touches.size === 1 && n === 'pointerup') {
    // The remaining finger can drag, but lifting it cannot tap a window.
    const [p] = touches.values();
    stroke = { id: p.pointerId, kind: 'look', x: p.clientX, y: p.clientY, x0: p.clientX, y0: p.clientY };
    HAND.at = performance.now();
  }
});
addEventListener('blur', () => { touches.clear(); stroke = null; HAND.vy = HAND.vyaw = 0; });
stage.addEventListener('contextmenu', e => e.preventDefault());
stage.addEventListener('wheel', e => {
  if (e.target instanceof Element && e.target.closest('.cat-art, .lives')) return;
  e.preventDefault();
  if (!started || stroke || touches.size || !e.deltaY) return;
  const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? H : 1;
  const delta = clamp(e.deltaY * unit * (e.ctrlKey ? 5 : 1), -220, 220);
  zoom(Math.exp(delta * 0.0012 * CAM.zoomK), e.clientX, e.clientY);
}, { passive: false });
addEventListener('keydown', e => {
  if (!started || e.ctrlKey || e.metaKey || e.altKey || /** @type {Element} */ (e.target)?.closest?.('input, textarea, select, [contenteditable], [role="dialog"]')) return;
  if (e.key.toLowerCase() === 'i' && !e.repeat) {
    if (noteWas) closeNote();
    else if (performance.now() - noteKey < 500) openNote();
    else noteKey = performance.now();
    return;
  }
  if (noteWas) {
    if (e.key === 'Escape') closeNote();
    const by = { ArrowUp: -60, ArrowDown: 60, PageUp: -300, PageDown: 300, Home: -1e5, End: 1e5 }[e.key];
    if (by) { e.preventDefault(); stage.querySelector('.cat-art .a-body')?.scrollBy({ top: by, behavior: reduced() ? 'auto' : 'smooth' }); }
    return;
  }
  // One floor per press; Page keys move ten.
  const step = { ArrowUp: 3, ArrowDown: -3, PageUp: 30, PageDown: -30, Home: -999, End: 999 }[e.key];
  // A long way takes longer.
  if (step) { e.preventDefault(); HAND.vy = HAND.vyaw = 0; HAND.ease = Math.abs(step) > 30 ? 0.9 : CAM.ease; scan(step); }
  const side = { ArrowLeft: 5, ArrowRight: -5 }[e.key];
  if (side) { e.preventDefault(); HAND.vy = HAND.vyaw = 0; HAND.ease = CAM.ease; CAM.yaw += side; HAND.home = true; scan(0); }
});

/* ---------- life cycle ---------- */
whenVisible(stage, on => { visible = on; play(); air.show(visible && slow.state !== 'sleep'); if (on) wake(); else halt(); });
onReducedChange(() => { syncFilm(); play(); poke(); });
onQuality(() => { farField?.setTier(tierNow()); resize(); });
new ResizeObserver(() => resize()).observe(stage);
addEventListener('pagehide', () => { halt(); tv?.play(false); folk?.dispose(); rooms?.dispose(); mirror?.dispose(); trash.forEach(o => o.dispose?.()); post?.dispose(); renderer?.dispose(); }, { once: true });

mark('build');
try {
  await build();
  const NEXT = NEAR.slice(1).map((_, i) => `Neighbour ${i + 1}`), stepDone = buildSteps(NEXT.length + 1, ['The tower', ...NEXT]);
  resize();
  applyLook();
  life.tick(0);
  await post.compile();
  stepDone();
  // Each neighbour builds in its own step, so the page never freezes.
  for (const _ of NEXT) {
    await rest();
    addNear();
    // The new tower takes the hour's lamps and lit share.
    applyLook();
    life.tick(0);
    resize();
    await post.compile();
    stepDone();
  }
  draw();
  mark('first-frame');
  // The people and the TV loops load behind the intro.
  tv?.arm();
  air.preload();
  play();
  const first = performance.now(), full = furnished().then(() => performance.now() - first);
  full.catch(err => console.error('sonder: the full rooms failed, the light ones stay', err));
  if (qs.has('stats')) stats = makeStats();
  if (qs.has('qa')) Object.assign(globalThis, { __sonder: { THREE, TSL, renderer, backend, mirror, MIRROR, scene, camera, CAM, VIEW, HAND, SHOT, LOOK, U, near, book, life, slow, FRAMES, median, aim, place, draw, applyLook, halt, poke, ui, lives, openNote, closeNote, pick: windowAt, get started() { return started; } } });
  const introSound = qs.has('bench') ? undefined : setInterval(() => soundAt(performance.now() / 1000 - 1e4), 250);
  try { await introDone; } finally { clearInterval(introSound); }
  if (qs.has('bench')) {
    const compile = await full;
    renderer.domElement.classList.add('on');
    const load = { first, compile };
    const { runBench } = await import('../bench.js');
    await runBench({ CAM, aim, place, render: draw, renderer, load, tier: tierNow() });
  } else {
    started = true;
    for (const row of document.querySelectorAll('.sg-how-row')) {
      if (!(row instanceof HTMLElement) || row.lastElementChild?.textContent !== 'Read the article') continue;
      row.classList.add('note-row');
      row.setAttribute('role', 'button');
      row.tabIndex = 0;
      const go = () => { dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); openNote(); };
      row.addEventListener('click', go);
      row.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    }
    poke();
    // Every visit opens on the first cut; a press, scroll or key ends it.
    if (slow.state === 'calm') startCuts(); else if (!reduced()) slow.jump('calm');
  }
} catch (err) {
  console.error(err);
  fail.removeAttribute('hidden');
}
