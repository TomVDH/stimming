// Leaky condo: a condo block in scaffold and white tarp, in a night storm.
// three.js 0.170: a Verlet tarp, lamps behind it, rain in their light.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, FogExp2, Vector2, Vector3, Vector4, Matrix4, Quaternion, Plane, Raycaster,
  BufferGeometry, BufferAttribute, InstancedBufferGeometry, PlaneGeometry, BoxGeometry, CylinderGeometry, SphereGeometry,
  Group, Mesh, InstancedMesh, ShaderMaterial, MeshStandardMaterial, MeshBasicMaterial,
  PointLight, DirectionalLight, HemisphereLight,
  DoubleSide, BackSide, AdditiveBlending, ACESFilmicToneMapping, DynamicDrawUsage, HalfFloatType,
  WebGLRenderTarget, OrthographicCamera, RepeatWrapping, LinearFilter,
} from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import '../shared/flashguard-three.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { initPage, whenVisible, pageReady, stage as mark, buildSteps, idle as rest, pixelRatio, onQuality, linFit, reduced, onReducedChange } from '../shared/stim.js';
import { pruneGLSL } from '../shared/glsl-prune.js';
import { loadWatch } from '../shared/loadwatch.js';
import { intro as playIntro } from '../shared/intro.js';
import { PRECIPFIELD, PF_KINDS, pfFloat as pf } from '../shared/precipfield.js';
import { RAIN_SHARE, tarpConditions } from './conditions.js';
import { CLOUDS } from '../shared/clouds.js';
import { SMOKE } from '../shared/smoke.js';
import { AIR } from '../shared/air.js';
import { ATMOSPHERE, atmosphereAt, SUN_E } from '../shared/atmosphere.js';
import { daysEvents, PLACES } from '../shared/sunmoon.js';
import { sideWall, ROOF, DEEP } from '../shared/megacity/near/wall.js';
import { makeCity } from './city.js';
import { makeFacade } from '../shared/megacity/near/facade.js';
import { makeBlock, tarpFS } from '../shared/megacity/near/block.js';
import { makeStreet, STREET_LAMP } from '../shared/megacity/near/street.js';
import { makeLot } from '../shared/megacity/near/lot.js';
import { makeCar } from '../shared/vehicles/car.js';
import { rareCar } from '../shared/vehicles/sizes.js';
import { makeCones } from '../shared/megacity/near/cones.js';
import { makeFilm } from '../shared/film-gl.js'; // film-trial
import { filmClock } from '../shared/film.js'; // film-trial
import { filmRows } from '../shared/film-dev.js'; // film-trial
import { makeTarp, stepTarp, settle, gust, STORM, BAY, LIFT, BAYS, WIDE, TOP, H as SIM_H } from './sim.js';
mark('libs');

const ID = 'tarpwrap';
const stage = document.getElementById('stage');
const fail = stage.querySelector('.fail');
const qs = new URLSearchParams(location.search);
const col = (L, C, h) => new Color().setRGB(...linFit(L, C, h));
const v3 = c => new Vector3(c.r, c.g, c.b);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- layout ---------- */
// The outer tubes and the tarp stand at z = 0; the wall is behind.
const INNER = -1.2, WALL = -1.35, STD_TOP = 11, TUBE_R = 0.024;
// The hero sheet's lapped seams and scrim threads; neighbours take the same.
const SHEET = { seams: BAYS / 2, threads: [WIDE / 0.05, (TOP - 0.86) / 0.05] };
// Parked cars in the near lane, by the block and by the lot.
// The block's middle stays clear, so its lit bottom lift shows.
// Some pages have the rare car of the shared vehicles in the sedan's place.
const RARE = rareCar();
const PARKED = [RARE ? { kind: RARE, paint: 0x0a4638, finish: 'metal', seed: 4, x: -7.5 } : { kind: 'sedan', paint: 0x5a2b29, seed: 4, x: -7.5 }, { kind: 'van', paint: 0xb9b6ab, seed: 9, x: 15 }];
// The near kerb's face; a car stands 0.2 m out from it.
const KERB_FACE = 3.36;
// Cones hold the bay between the parked cars, for site deliveries.
const CONES = [
  { x: -3.4, z: 4.15, turn: 0.3 }, { x: -0.3, z: 4.45, turn: 1.1 }, { x: 2.7, z: 4.1, turn: -0.4 },
  { x: 6.0, z: 4.85, turn: 2.2, tipped: true }, { x: 8.9, z: 4.3, turn: 0.8 },
];
// Puddles in the wet road: x, z, half-length and half-width, in metres.
// The opening camera sees the road from z 3.4 to about 11.
const PUDDLES = [
  [-3.5, 3.9, 1.6, 0.45], [2.5, 3.8, 1.1, 0.35], [8.5, 4.0, 2.0, 0.55], [-10.6, 4.1, 0.7, 0.3], [11.2, 4.3, 0.9, 0.5],
  [-6.0, 6.6, 1.3, 0.7], [0.5, 7.4, 2.2, 0.9], [5.8, 6.2, 0.8, 0.5], [-2.5, 9.6, 1.5, 0.8], [-9.0, 9.0, 1.0, 0.6],
  [4.0, 10.2, 1.8, 0.7], [14.0, 8.0, 1.2, 0.6], [19.5, 5.0, 1.4, 0.6], [-13.0, 6.0, 0.8, 0.5],
];
// The kinds that fall as water, and how hard they ring a puddle.
const RINGS = { rain: 1, drizzle: 0.5, downpour: 1.4, sleet: 0.5 };
// The rooms behind the side wall's windows run on the page clock.
const wallClock = { value: 0 };
const PUD = { uPud: { value: PUDDLES.map(p => new Vector4(...p)) }, uPudK: { value: 1 }, uRing: { value: 0 }, uRT: { value: 0 } };
const PUD_FS = /* glsl */`
#define PUDDLES ${PUDDLES.length}
uniform vec4 uPud[PUDDLES];
uniform float uPudK, uRing, uRT;
varying vec3 vPudW;
float pdHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float pdNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(pdHash(i), pdHash(i + vec2(1.0, 0.0)), f.x), mix(pdHash(i + vec2(0.0, 1.0)), pdHash(i + 1.0), f.x), f.y);
}
// The water (x) and the damp rim around it (y).
vec2 pdMask(vec2 p) {
  // Noise on the distance gives each puddle an uneven edge.
  float wob = (pdNoise(p * 0.9) - 0.5) * 0.8 + (pdNoise(p * 2.7) - 0.5) * 0.4 + (pdNoise(p * 7.3) - 0.5) * 0.12;
  float m = 0.0, rim = 0.0;
  for (int i = 0; i < PUDDLES; i++) {
    float r = length((p - uPud[i].xy) / uPud[i].zw) + wob;
    m = max(m, 1.0 - smoothstep(0.85, 1.0, r));
    rim = max(rim, 1.0 - smoothstep(1.0, 1.5, r));
  }
  return vec2(m, rim);
}
// Rain rings: one drop a cell, each on its own beat.
// It returns the slope the rings give the water.
vec2 pdRings(vec2 p, float t) {
  vec2 g = vec2(0.0), c = floor(p / 0.45);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 id = c + vec2(float(i), float(j));
    // uRing sets the share of cells that take a drop.
    if (pdHash(id + 17.3) > uRing) continue;
    float ph = fract(t * 0.8 + pdHash(id) * 9.0);
    vec2 d = p - (id + 0.2 + 0.6 * vec2(pdHash(id + 3.1), pdHash(id + 5.7))) * 0.45;
    float l = length(d) + 1e-4, x = l - ph * 0.4;
    float env = (1.0 - ph) * (1.0 - ph) * exp(-x * x * 500.0);
    g += d / l * cos(x * 45.0) * env;
  }
  return g;
}`;
// Under the road: a dark floor that shows only through the puddles.
// Without it a puddle shows the pale sky below the ground.
const PUD_FLOOR_Y = -12;
const PUD_FLOOR_VS = /* glsl */`
varying vec3 vPudW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vPudW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const PUD_FLOOR_FS = /* glsl */`
uniform vec3 uCam, uPudGlow;
${PUD_FS}
void main() {
  // The puddle this pixel looks through: the view ray where it meets the road.
  vec3 r = uCam + (vPudW - uCam) * (uCam.y / (uCam.y - vPudW.y));
  float m = clamp(pdMask(r.xz).x * uPudK, 0.0, 1.0);
  if (m < 0.003) discard;
  // A low glance mirrors the bright sky near the horizon.
  float steep = smoothstep(0.03, 0.4, normalize(uCam - vPudW).y);
  gl_FragColor = vec4(uPudGlow * mix(0.9, 0.3, steep), m);
}`;
// The side wall, and the scaffold that turns the corner along it.
const SIDE = -(WIDE + 0.8) / 2, RET_IN = SIDE - 0.15, RET_OUT = SIDE - 1.35, RET_BAYS = 2;
// The opening shot: the whole block, wide, with the far skyline in the top right.
const CAM = { x: -15, y: 1.7, z: 19.5, lx: 0.7, ly: 7.2, fov: 42 };
// The camera answers the hand only with ?dev; a player gets the opening shot and the gust.
const DEV = qs.has('dev');
// Every live setting; each one has a Dev row.
const LOOK = {
  rise: 0, up: 38, hold: 30,
  wind: 1, gust: 1, drops: 1, rain: 1, haze: 1,
  lamps: 1, street: 1, mirror: 1, puddles: 1,
  hour: 23.5, day: 333, clear: 0.15, glow: 1,
  sky: 1, cloud: 1,
  cityFar: 1, cityTall: 1, cityTurn: 0, cityHaze: 1, cityCloud: 1300, cityLamps: 1, cityWin: 1, cityWrap: 1,
  big: true, bigBanner: true, bigFlood: 0.5, bigBack: 0.25, bigLamps: 1,
  expo: 1, bloom: 0.35, grain: 1, fps: 'auto', precip: 'rain', amount: 'steady',
};
// The player's own pick: how much falls. Heavy is the full storm.
const AMOUNT = { none: 0, light: 0.3, steady: 0.55, heavy: 1 };
// Fog, 0 to 1 on the Settings slider, through the shared weather(k, { fog }).
// The street is close, so the top runs the module to 60 m of sight.
const FOG_MAX = 1;
// d and h: the fog layer; sunK: the key light left.
const FOG = { d: 0, h: 200, sunK: 1 };
// One wind and one clock for the tarps, the rain and the clouds. Fog stills them all.
const wx = tarpConditions(LOOK);
// The storm's strength for the cloth: 1 with no fog and the Dev wind at rest.
const blow = () => wx.speed / STORM;
const setFog = v => {
  wx.set({ fog: FOG_MAX * v });
  const w = wx.air;
  Object.assign(FOG, { d: w.fogD, h: w.fogH, sunK: w.sunK });
  TOD.dirty = true;
  wake();
};
// What falls: each kind is a precipfield preset, a count and a light gain.
const FALLS = PF_KINDS;
const pick = (id, label, options, group) => ({
  id, label, type: 'choice', display: 'stepper', value: LOOK[id], persist: true, ...(group ? { group } : {}),
  options: options.map(([value, text]) => ({ value, label: text })), onPick: v => { LOOK[id] = v; wake(); },
});
// The crane shot: seconds held low and at rest; LOOK holds the travel and the top hold.
const SHOT = { low: 6, rest: 12, look: 0.7 };
// Work lamps on the decks: place, colour, strength.
// The last one stands in the open bottom lift.
const WARM = col(0.86, 0.11, 72), COLD = col(0.9, 0.05, 235);
const LAMPS = [
  { p: [-5.3, 3.35, -0.7], c: WARM, k: 2.6 },
  { p: [1.7, 3.4, -0.75], c: WARM, k: 2.1 },
  { p: [-0.9, 5.4, -0.7], c: COLD, k: 1.7 },
  { p: [5.5, 7.3, -0.7], c: WARM, k: 2.4 },
  { p: [3.3, 1.35, -0.7], c: WARM, k: 1.8 },
];
// A sodium street lamp on a pole across the road rakes across the tarp.
const STREET = { p: STREET_LAMP, c: col(0.78, 0.14, 62), k: 1 };
const NIGHT = col(0.36, 0.07, 48), ZENITH = col(0.2, 0.035, 300);

/* ---------- bar ---------- */
const camRow = (id, label, min, max, step, group) => ({
  id, label, type: 'slider', min, max, step, value: CAM[id], persist: true, group,
  onInput: v => { CAM[id] = v; aim(); },
});
const lookRow = (id, label, min, max, step, group, cam) => ({
  id, label, type: 'slider', min, max, step, value: LOOK[id], persist: true, ...(group ? { group } : {}),
  onInput: v => { LOOK[id] = v; TOD.dirty = true; if (cam) aim(); else wake(); },
});
// Time of day: k is how much of their night level the lamps show.
const TOD = { dirty: true, k: 1 };
// Rain is the bar's choice; it keeps the pick under the old Settings key.
const AMOUNT_KEY = `stimming.${ID}.amount`;
try { const v = localStorage.getItem(AMOUNT_KEY); if (['none', 'light', 'steady', 'heavy'].includes(v)) LOOK.amount = v; } catch { /* storage is off */ }
/* ---------- film-trial: Look setting, 30 fps cap, frame blend, shutter blur (a trial; delete this block and the lines marked film-trial) ---------- */
let film = null, filmOn = false, filmTail = 0;
const filmTick = filmClock(30);
try { filmOn = localStorage.getItem(`stimming.${ID}.look`) === 'film'; } catch { /* storage is off */ }
const filmRow = () => ({ type: 'choice', id: 'look', label: 'Look', hint: 'Film: a light blend between frames and a touch of shutter blur.', value: filmOn ? 'film' : 'lively', persist: true,
  options: [{ value: 'lively', label: 'Lively' }, { value: 'film', label: 'Film' }], onPick: v => { filmOn = v === 'film'; film?.set(filmOn ? film.look : null); filmTick.reset(); filmTail = 3; wake(); } });
// A new context needs a new Film; a lost one is already dead.
function filmMake() {
  try { film?.dispose(); } catch { /* the context is gone */ }
  film = makeFilm(renderer.getContext(), { look: null, toy: ID });
  film.set(filmOn ? film.look : null);
}
// The frame gap in s while Film holds the rate, else 0. Reduced motion draws no Film.
const filmGap = () => (film?.on && !frozen ? 1 / film.look.fps : 0);
// Film filters the screen in place. The eye is 'dist' from the tarp, on the view axis.
const filmV = new Vector3(), filmM = new Vector3();
function filmPass() {
  if (!film?.on || frozen) return;
  const w = camera.matrixWorld, e = w.elements;
  filmV.set(-e[8], -e[9], -e[10]);
  const dist = Math.max(1, filmM.set(CAM.lx, CAM.ly, 0).sub(camera.position).dot(filmV));
  film.render(performance.now(), { proj: camera.projectionMatrix.elements, projInv: camera.projectionMatrixInverse.elements, view: camera.matrixWorldInverse.elements, world: e, dist });
  renderer.resetState();
}
/* ---------- end film-trial ---------- */
const ui = initPage({ id: ID, silent: true, bar: {
  choice: { label: 'Rain', value: LOOK.amount, options: [{ value: 'none', label: 'None' }, { value: 'light', label: 'Light' }, { value: 'steady', label: 'Steady' }, { value: 'heavy', label: 'Heavy' }],
    onPick: v => { LOOK.amount = v; try { localStorage.setItem(AMOUNT_KEY, v); } catch { /* storage is off */ } wake(); } },
  settings: [{ id: 'fog', label: 'Fog', type: 'slider', min: 0, max: 1, step: 0.01, value: 0, onInput: setFog }],
  performance: [filmRow()], // film-trial
  quality: true,
  // Dev rows, grouped: when, the sky, the weather, each lit thing, the camera, the picture.
  dev: [
    ...filmRows(() => film, ID), // film-trial
    lookRow('hour', 'Hour', 0, 24, 0.05, 'Time'),
    lookRow('day', 'Day of the year', 1, 365, 1),
    lookRow('clear', 'Clear sky', 0, 1, 0.01, 'Sky'),
    lookRow('sky', 'Cloud light', 0, 3, 0.01),
    lookRow('cloud', 'Cloud speed', 0, 4, 0.01),
    lookRow('glow', 'City glow', 0, 2, 0.01),
    pick('precip', 'Falling', [['rain', 'Rain'], ['drizzle', 'Drizzle'], ['downpour', 'Downpour'], ['sleet', 'Sleet'], ['snow', 'Snow'], ['hail', 'Hail'], ['none', 'None']], 'Weather'),
    lookRow('drops', 'Amount', 0, 3, 0.01),
    lookRow('wind', 'Wind', 0.2, 1.5, 0.01),
    lookRow('gust', 'Gust power', 0.2, 2, 0.01),
    lookRow('haze', 'Haze', 0, 3, 0.01),
    lookRow('lamps', 'Work lamps', 0, 3, 0.01, 'Block lights'),
    lookRow('street', 'Street lamp', 0, 4, 0.01),
    lookRow('rain', 'Light on the rain', 0, 3, 0.01),
    lookRow('mirror', 'Road reflection', 0, 1.1, 0.01),
    lookRow('puddles', 'Puddles', 0, 1.5, 0.01),
    { id: 'big', label: 'Show it', type: 'toggle', value: LOOK.big, persist: true, group: 'Wrapped tower', onToggle: on => { LOOK.big = on; wake(); } },
    { id: 'bigBanner', label: 'Banner on its front', type: 'toggle', value: LOOK.bigBanner, persist: true, onToggle: on => { LOOK.bigBanner = on; wake(); } },
    lookRow('bigFlood', 'Banner floods', 0, 4, 0.01),
    lookRow('bigBack', 'Banner backlight', 0, 2, 0.01),
    lookRow('bigLamps', 'Lamps behind the sheet', 0, 4, 0.01),
    lookRow('cityFar', 'Distance', 0.3, 3, 0.01, 'Far city'),
    lookRow('cityTall', 'Height', 0.3, 3, 0.01),
    lookRow('cityTurn', 'Turn', -60, 60, 0.5),
    lookRow('cityHaze', 'Haze', 0, 4, 0.01),
    lookRow('cityCloud', 'Cloud base', 200, 4000, 10),
    lookRow('cityLamps', 'Lamps', 0, 4, 0.01),
    lookRow('cityWin', 'Windows', 0, 4, 0.01),
    lookRow('cityWrap', 'Wrapped floors', 0, 4, 0.01),
    camRow('x', 'Position x', -24, 24, 0.1, 'Camera'),
    camRow('y', 'Height', 0.3, 150, 0.1),
    camRow('z', 'Distance', 6, 120, 0.1),
    camRow('lx', 'Look at x', -10, 10, 0.1),
    camRow('ly', 'Look at height', 0, 150, 0.1),
    camRow('fov', 'Lens', 15, 70, 1),
    lookRow('rise', 'Rise', 0, 150, 0.5, 'Crane shot', true),
    lookRow('up', 'Travel time', 5, 120, 1),
    lookRow('hold', 'Hold time', 0, 120, 1),
    lookRow('expo', 'Exposure', 0.3, 3, 0.01, 'Picture'),
    lookRow('bloom', 'Bloom', 0, 1.5, 0.01),
    lookRow('grain', 'Grain', 0, 5, 0.05),
    pick('fps', 'Frame rate', [['auto', 'Auto'], ['24', '24'], ['30', '30'], ['max', 'Unlimited']]),
  ],
  keys: DEV ? [['drag', 'look'], ['drag tarp', 'gust']] : [['drag', 'gust']],
  help: DEV
    ? [['drag', 'Drag the tarp to send a gust'], ['drag', 'Drag anywhere else: across to turn, down to rise'], ['shift', 'Hold Shift and drag to tilt and slide'], ['keys', 'W S rise and sink; A D turn'], ['click', 'Double click to go back']]
    : [['drag', 'Drag the tarp to send a gust']],
} });
// Stored camera rows count only in Dev; a player always gets the opening shot.
if (DEV) for (const k of ['x', 'y', 'z', 'lx', 'ly', 'fov']) CAM[k] = ui.setting?.(k)?.value ?? CAM[k];
for (const k of Object.keys(LOOK)) LOOK[k] = ui.setting?.(k)?.value ?? LOOK[k];
const introDone = playIntro({ ready: pageReady() });

/* ---------- shaders ---------- */
const NOISE = /* glsl */`
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
}`;

const TARP_VS = /* glsl */`
varying vec3 vP;
varying vec3 vN;
varying vec2 vUv;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vP = w.xyz;
  // The mirror copy flips y; its normal flips with it.
  vN = normalize(mat3(modelMatrix) * normal);
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;


const SKY_VS = /* glsl */`
varying vec3 vD;
void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position.z = gl_Position.w; }`;
const SKY_FS = /* glsl */`
uniform vec3 uLow, uFogC, uSunD, uMoonD, uSunC, uMoonC, uKeyD, uKeyC, uCloudSky;
uniform vec2 uDeck, uScud;
uniform float uBright, uClear, uGlow, uMoonSize, uFogTau;
uniform sampler2D tAtm;
varying vec3 vD;
${NOISE}
${CLOUDS}
${AIR}
${ATMOSPHERE}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(13.1, 7.7); a *= 0.5; }
  return s;
}
void main() {
  vec3 d = normalize(vD);
  float up = max(d.y, 0.0);
  // The clear air behind the clouds: baked by direction, then the two discs.
  vec3 air = texture2D(tAtm, vec2(atan(d.x, -d.z) / 6.2831853 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.14159265 + 0.5)).rgb;
  air += uSunC * atSun(d, uSunD, 0.0075) + uMoonC * atMoon(d, uMoonD, uSunD, uMoonSize);
  air += atCity(d, uLow, 0.3) * uGlow;
  // The deck is a flat layer; its plane bends down to the horizon.
  vec2 pl = d.xz / (up + 0.16);
  // uDeck and uScud are how far the storm's wind has carried them, in metres.
  // High deck: 1200 m up. Low scud: 300 m up, so it crosses fast.
  vec2 hi = (pl - uDeck / 1200.0) * 0.9;
  vec2 lo = (pl - uScud / 300.0) * 2.1;
  float deck = fbm(hi + 0.6 * vec2(fbm(hi * 0.7 + 3.0), fbm(hi * 0.7 - 5.0)));
  float tear = fbm(lo + 0.9 * vec2(fbm(lo * 0.6 + 9.0), fbm(lo * 0.6 + 1.0)));
  // A clearer sky opens the deck and thins the scud.
  float edge0 = mix(0.3, 0.74, uClear);
  float gap = smoothstep(edge0 + 0.12, edge0, deck);
  float scud = smoothstep(0.4, 0.66, tear) * (1.0 - 0.75 * uClear);
  // The city lights the deck from below; the sky lights it from above.
  vec3 town = uLow * uGlow;
  vec3 c = (town * (0.12 + 1.5 * smoothstep(0.3, 0.75, deck)) + uCloudSky * (0.3 + 0.55 * deck)) * uBright;
  c = mix(c, air, gap * 0.92);
  // Scud is near the lamps: a bright torn edge, a dark thick core.
  float edge = scud * (1.0 - smoothstep(0.5, 0.72, tear));
  // The sun or the moon rims the torn edges near it.
  vec3 rim = town * 0.55 + uKeyC * 0.08 * clPhase(dot(d, uKeyD));
  c = mix(c, (town * 0.16 + uCloudSky * 0.2) * uBright, scud * 0.85) + rim * edge * uBright;
  // The downtown glow sits low, behind the block.
  c += town * 0.05 * clPhase(dot(d, normalize(vec3(0.75, 0.1, -0.65)))) * (0.4 + deck) * (1.0 - gap) * uBright;
  // The horizon goes to the fog, so the road meets the sky.
  c = mix(uFogC, c, smoothstep(-0.02, 0.12, d.y));
  // The weather's fog layer: uFogTau is its depth straight up.
  c = mix(c, uFogC, 1.0 - exp(-uFogTau / max(d.y, 0.05)));
  gl_FragColor = vec4(c, 1.0);
}`;
// The clear sky, baked by direction into a small target when the hour moves.
const BAKE_VS = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
// Two small shaders, drawn once for each light and added up.
// The Windows shader compiler chokes on the whole sky in one program.
const BAKE_HEAD = /* glsl */`
uniform vec3 uL;
uniform float uE, uNat;
varying vec2 vUv;
${AIR}
${ATMOSPHERE}
vec3 bakeDir() {
  float az = (vUv.x - 0.5) * 6.2831853, el = (vUv.y - 0.5) * 3.14159265;
  return vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el));
}`;
const BAKE_ONE = /* glsl */`${BAKE_HEAD}
void main() { vec3 T; gl_FragColor = vec4(atOne(bakeDir(), 0.02, uL, uE, T) * uNat, 1.0); }`;
const BAKE_TWO = /* glsl */`${BAKE_HEAD}
void main() { gl_FragColor = vec4(atSecond(bakeDir(), 0.02, uL, uE) * uNat, 1.0); }`;

// Haze: lamp light that the wet air scatters toward the eye.
// One additive pass over the frame; the scene's big shapes end each ray.
const HAZE_VS = /* glsl */`
uniform mat4 uInvPV;
varying vec3 vRay;
void main() {
  vec4 far = uInvPV * vec4(position.xy, 1.0, 1.0);
  vRay = far.xyz / far.w - cameraPosition;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;
const HAZE_FS = /* glsl */`
#define LAMPS ${LAMPS.length}
${SMOKE}
uniform vec3 uLampP[LAMPS];
uniform vec3 uLampC[LAMPS];
uniform vec3 uStreetP, uStreetC;
uniform float uHaze;
varying vec3 vRay;
// The light a point lamp leaves in even haze, along the ray to T.
// r0 is the lamp's size; it keeps the core soft.
float air(vec3 o, vec3 d, float T, vec3 S, float r0) {
  vec3 q = S - o;
  float tc = dot(q, d);
  float h = sqrt(max(dot(q, q) - tc * tc, 0.0) + r0 * r0);
  float line = (atan((T - tc) / h) - atan(-tc / h)) / h;
  // Most of the light scatters forward, from a point before the lamp.
  vec3 P = o + d * clamp(tc - h, 0.0, T);
  return line * smPhase(dot(normalize(P - S), -d), 0.55) * 12.566;
}
void main() {
  vec3 o = cameraPosition, d = normalize(vRay);
  // The ray ends at the road, or at the block and its scaffold.
  float T = d.y < -1e-4 ? -o.y / d.y : 400.0;
  vec3 lo = vec3(${pf(-WIDE / 2 - 0.4)}, 0.0, ${pf(WALL - DEEP)}), hi = vec3(${pf(WIDE / 2 + 0.4)}, ${pf(ROOF + 0.25)}, 0.05);
  vec3 ta = (lo - o) / d, tb = (hi - o) / d;
  vec3 t0 = min(ta, tb), t1 = max(ta, tb);
  float tn = max(max(t0.x, t0.y), t0.z), tf = min(min(t1.x, t1.y), t1.z);
  if (tn < tf && tn > 0.0) T = min(T, tn);
  // The work lamps shine out from the face only.
  // Their haze stops at the face plane, beside the block and over it too.
  float Tf = d.z < -1e-4 ? min(T, (0.05 - o.z) / d.z) : T;
  vec3 c = vec3(0.0);
  for (int i = 0; i < LAMPS; i++) {
    // A lamp behind the tarp shines as a wide soft patch on it.
    bool bare = i == LAMPS - 1;
    vec3 S = vec3(uLampP[i].xy, bare ? uLampP[i].z + 0.75 : 0.25);
    c += uLampC[i] * (bare ? 1.6 : 1.1) * air(o, d, Tf, S, bare ? 0.3 : 0.7);
  }
  c += uStreetC * 26.0 * air(o, d, T, uStreetP, 0.5);
  gl_FragColor = vec4(c * uHaze, 1.0);
}`;

// K1 grain, copied from starchart/render.js (Tom, 2026-11-24).
// Even gaussian noise, one CSS pixel a grain, a new frame 24 times a second.
// It holds still while the toy sleeps, because the clock stops.
const GRAIN = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uDpr: { value: 1 }, uGrain: { value: 1 } },
  vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
uniform sampler2D tDiffuse;
uniform float uTime, uDpr, uGrain;
varying vec2 vUv;
// PCG3D (Jarzynski and Olano 2020): three independent 32-bit draws.
uvec3 pcg3(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
void main() {
  vec3 c = texture2D(tDiffuse, vUv).rgb;
  vec2 gi = floor(gl_FragCoord.xy / max(1.0, uDpr));
  // An integer hash per grain and frame keeps full precision, so no pattern repeats.
  uvec3 gh = pcg3(uvec3(uvec2(gi), uint(floor(uTime * 24.0))));
  // Box-Muller turns two uniform draws into one true gaussian of unit spread.
  vec2 gu = (vec2(gh.xy >> 8u) + 0.5) / 16777216.0;
  float gr = clamp(sqrt(-2.0 * log(gu.x)) * cos(6.2831853 * gu.y), -4.0, 4.0);
  gl_FragColor = vec4(clamp(c + gr * 0.0162 * uGrain, 0.0, 1.0), 1.0);
}`,
};

const RAIN_VS = /* glsl */`
#define LAMPS ${LAMPS.length}
${PRECIPFIELD}
uniform vec3 uLampP[LAMPS];
uniform vec3 uLampC[LAMPS];
uniform vec3 uStreetP, uStreetC, uSky, uVel, uCam;
uniform vec2 uRes, uDrift;
uniform float uFall, uGain, uFogD, uT;
// uKind: fall speed, drop radius, its spread, exposure. uKind2: lobe, flutter size, flutter rate.
uniform vec4 uKind;
uniform vec3 uKind2;
varying vec2 vQ;
varying vec3 vCol;
varying float vLen;
varying float vW;
void main() {
  float id = float(gl_InstanceID);
  vec3 r = pfHash3(id * 1.37 + 0.5);
  vec3 r2 = pfHash3(id * 2.91 + 7.0);
  // The rain box stands in front of the tarp.
  vec3 lo = vec3(-46.0, 0.0, 0.35), size = vec3(100.0, 44.0, 16.0);
  float spd = 0.8 + 0.4 * r2.x;
  float w1 = uKind2.z * (0.6 + 0.8 * r2.z), ph = r2.x * 6.283;
  vec3 p = pfPlace(r, lo, size, uDrift * spd, uFall * spd, pfFlutter(uT, w1, ph, uKind2.y));
  vec3 vel = vec3(uVel.x, -uKind.x, uVel.z) * spd + pfFlutterVel(uT, w1, ph, uKind2.y);
  mat4 pv = projectionMatrix * viewMatrix;
  vec4 c1 = pv * vec4(p, 1.0), c0 = pv * vec4(p - vel * uKind.w, 1.0);
  if (c1.w < 0.4 || c0.w < 0.4) { gl_Position = pfOff; return; }
  vec3 v = normalize(uCam - p);
  // The tarp glows as a wide source; a lamp counts from the sheet.
  vec3 rad = uSky * 0.05;
  for (int i = 0; i < LAMPS; i++) {
    vec3 src = vec3(uLampP[i].xy, i == LAMPS - 1 ? uLampP[i].z : 0.1);
    vec3 dl = p - src;
    float d2 = dot(dl, dl);
    vec3 l = dl * inversesqrt(d2);
    float face = i == LAMPS - 1 ? 1.0 : 0.3 * smoothstep(0.0, 0.5, l.z);
    rad += uLampC[i] * face * pfPoint(1.0, d2, 0.6, 0.02) * pfPhase(dot(l, v), uKind2.x);
  }
  vec3 ds = p - uStreetP;
  float s2 = dot(ds, ds);
  rad += uStreetC * 48.0 * pfPoint(1.0, s2, 4.0, 0.02) * pfPhase(dot(ds * inversesqrt(s2), v), uKind2.x);
  float pxPerM = uRes.y * projectionMatrix[1][1] / (2.0 * c1.w);
  float rad0 = (uKind.x > 0.0 ? uKind.y + uKind.z * r.x : 0.0) * pxPerM;
  float w = pfWidth(rad0, 0.0, 26.0);
  PfStreak s = pfStreak(pfPx(c0, uRes), pfPx(c1, uRes), w, pfPlaneCorner(position.xy), uRes, c1.z / c1.w);
  vQ = s.q; vLen = s.len; vW = s.w;
  vCol = rad * exp(-uFogD * c1.w) * pfSpread(rad0, s.len, s.w) * uGain;
  gl_Position = s.pos;
}`;
const RAIN_FS = /* glsl */`
${PRECIPFIELD}
varying vec2 vQ;
varying vec3 vCol;
varying float vLen;
varying float vW;
void main() {
  float a = pfCover(vQ, vLen, vW);
  if (a <= 0.0) discard;
  gl_FragColor = vec4(vCol * a, 1.0);
}`;

/* ---------- three ---------- */
let renderer = null, composer = null, bloom = null, scene = null, camera = null;
let tarp = null, tarpGeo = null, posAttr = null, rain = null, sky = null, haze = null, city = null, big = null, blocks = [], street2 = null, lot = null, cars = null, cones = null, mirrorMat = null, grain = null, street = null, hemi = null, keyLight = null;
const points = [], bake = { rt: null, parts: [], scene: new Scene(), cam: new OrthographicCamera(-1, 1, 1, -1, 0, 1) };
// Each program keeps only the functions it calls: the D3D11 compiler pays for all it is given.
const P = pruneGLSL;
const trash = [];
const keep = o => { trash.push(o); return o; };
const U = {
  uLampP: { value: LAMPS.map(l => new Vector3(...l.p)) },
  uLampC: { value: LAMPS.map(l => v3(l.c).multiplyScalar(l.k)) },
  uStreetP: { value: new Vector3(...STREET.p) },
  uStreetC: { value: v3(STREET.c).multiplyScalar(STREET.k * 0.04) },
  uSky: { value: v3(NIGHT).multiplyScalar(0.16) },
  uFogC: { value: v3(NIGHT).multiplyScalar(0.55) },
  uFogD: { value: 0.016 },
  uKeyD: { value: new Vector3(0, 1, 0) },
  uKeyC: { value: new Vector3() },
  uCam: { value: new Vector3() },
};
const sim = makeTarp();
const RAIN_N = 48000;

function build() {
  renderer = new WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  stage.prepend(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); halt(); });
  renderer.domElement.addEventListener('webglcontextrestored', () => { filmMake(); wake(); }); // film-trial
  filmMake(); // film-trial

  scene = new Scene();
  const fogC = new Color().setRGB(U.uFogC.value.x, U.uFogC.value.y, U.uFogC.value.z);
  scene.background = fogC;
  scene.fog = new FogExp2(fogC, U.uFogD.value);
  camera = new PerspectiveCamera(CAM.fov, 1, 0.3, 14000);

  sky = new Mesh(keep(new SphereGeometry(1, 24, 12)), keep(new ShaderMaterial({
    vertexShader: SKY_VS, fragmentShader: P(SKY_FS), side: BackSide, depthWrite: false, depthTest: true,
    uniforms: {
      uLow: { value: v3(col(0.33, 0.05, 45)) }, uFogC: U.uFogC, uScud: { value: new Vector2() }, uDeck: { value: new Vector2() }, uBright: { value: 1 }, uFogTau: { value: 0 },
      uSunD: { value: new Vector3(0, -1, 0) }, uMoonD: { value: new Vector3(0, -1, 0) }, uSunC: { value: new Vector3() }, uMoonC: { value: new Vector3() },
      uKeyD: U.uKeyD, uKeyC: U.uKeyC, uCloudSky: { value: new Vector3() }, uClear: { value: 0 }, uGlow: { value: 1 }, uMoonSize: { value: 0.0045 }, tAtm: { value: null },
    },
  })));
  sky.frustumCulled = false;
  sky.renderOrder = -2;
  scene.add(sky);

  // Light for the solid parts: the street lamp, two work lamps, the sky.
  // The clear sky bakes into a small target; the sky shader reads it by direction.
  bake.rt = keep(new WebGLRenderTarget(256, 128, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false, generateMipmaps: false }));
  bake.rt.texture.wrapS = RepeatWrapping;
  const bakeQuad = keep(new PlaneGeometry(2, 2));
  for (const fs of [BAKE_ONE, BAKE_TWO]) {
    const m = new Mesh(bakeQuad, keep(new ShaderMaterial({ vertexShader: BAKE_VS, fragmentShader: P(fs), depthTest: false, depthWrite: false, blending: AdditiveBlending, uniforms: { uL: { value: new Vector3() }, uE: { value: 0 }, uNat: { value: 1 } } })));
    m.frustumCulled = false;
    bake.scene.add(m);
    bake.parts.push(m);
  }
  sky.material.uniforms.tAtm.value = bake.rt.texture;
  street = new DirectionalLight(STREET.c, 1.1);
  street.position.set(...STREET.p);
  hemi = new HemisphereLight(NIGHT, col(0.12, 0.02, 60), 1.3);
  keyLight = new DirectionalLight(0xffffff, 0);
  scene.add(street, hemi, keyLight);
  for (const i of [0, LAMPS.length - 1]) {
    const l = new PointLight(LAMPS[i].c, LAMPS[i].k * 14, 14, 2);
    points.push([l, LAMPS[i].k * 14]);
    l.position.set(...LAMPS[i].p);
    scene.add(l);
  }

  // The block: dark stucco, a flat roof with a metal cap.
  const stucco = keep(new MeshStandardMaterial({ color: col(0.3, 0.015, 150), roughness: 0.95 }));
  const block = new Mesh(keep(new BoxGeometry(WIDE + 0.8, ROOF, DEEP)), stucco);
  block.position.set(0, ROOF / 2, WALL - DEEP / 2);
  scene.add(block);
  const cap = new Mesh(keep(new BoxGeometry(WIDE + 1.1, 0.25, DEEP + 0.3)), keep(new MeshStandardMaterial({ color: col(0.2, 0.01, 250), roughness: 0.6, metalness: 0.4 })));
  cap.position.set(0, ROOF + 0.12, WALL - DEEP / 2);
  scene.add(cap, sideWall(SIDE, WALL, keep, renderer.capabilities.getMaxAnisotropy(), { clock: wallClock }));

  // Wet asphalt; the tarp's mirror copy shows through it.
  const road = new Mesh(keep(new PlaneGeometry(24000, 24000)), keep(new MeshStandardMaterial({ color: col(0.16, 0.01, 260), roughness: 0.42, metalness: 0.1, transparent: true, opacity: 0.86 })));
  road.rotation.x = -Math.PI / 2;
  road.renderOrder = 1;
  const floor = new Mesh(keep(new PlaneGeometry(1200, 1200)), keep(new ShaderMaterial({
    vertexShader: PUD_FLOOR_VS, fragmentShader: PUD_FLOOR_FS, transparent: true, depthWrite: false,
    uniforms: { ...PUD, uCam: U.uCam, uPudGlow: U.uFogC },
  })));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = PUD_FLOOR_Y;
  floor.renderOrder = -1;
  scene.add(floor);
  // In a puddle the road turns darker, glassy and more see-through.
  // The tarp's mirror copy then shows sharp in it.
  road.material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, PUD, { uPudGlow: U.uFogC });
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying vec3 vPudW;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPudW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `uniform vec3 uPudGlow;\n${PUD_FS}\nvoid main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 pdM = clamp(pdMask(vPudW.xz) * uPudK, 0.0, 1.0);
        diffuseColor.rgb *= 1.0 - 0.55 * pdM.x - 0.15 * pdM.y;
        diffuseColor.a = mix(diffuseColor.a, 0.45, pdM.x);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor * (1.0 - 0.3 * pdM.y), 0.03, pdM.x);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float pdRing = 0.0;
        if (pdM.x > 0.01 && uRing > 0.0) {
          vec2 pg = pdRings(vPudW.xz, uRT) * pdM.x;
          normal = normalize((viewMatrix * vec4(-0.18 * pg.x, 1.0, -0.18 * pg.y, 0.0)).xyz);
          pdRing = min(length(pg), 1.0);
        }`)
      // A ring's crest catches the glow of the sky.
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += uPudGlow * pdRing * 0.5;`);
  };
  scene.add(road);

  // The city stands behind the block, out to the giants in the cloud.
  // The street: sidewalks, kerbs, road lines, power poles, wires, lamps.
  street2 = makeStreet(keep, STREET.c);
  scene.add(street2.group);
  // A low construction lot fills the gap right of the block.
  lot = makeLot(keep, { warm: WARM, cold: COLD, aniso: renderer.capabilities.getMaxAnisotropy() });
  scene.add(lot.group);
  // Traffic keeps right, so cars on the block's side face -x.
  cars = new Group();
  for (const p of PARKED) {
    const c = makeCar(keep, p);
    c.group.position.set(p.x, 0, KERB_FACE + 0.2 + c.width / 2);
    c.group.rotation.y = Math.PI;
    cars.add(c.group);
  }
  scene.add(cars);
  cones = makeCones(keep, CONES, { seed: 3 }).group;
  scene.add(cones);
  // A neighbour on the street, built as the hero is: walls, tubes, decks, lamps, tarp.
  // It is taller than the hero, so a pan up has something to climb.
  const aniso = renderer.capabilities.getMaxAnisotropy(), nfs = tarpFS(8, SHEET);
  for (const b of [
    // The two on the right stood right behind the hero in the default view; Tom took them out.
    { x: -32.5, z: -1, bays: 7, lifts: 12, deep: 15, seed: 5 },
  ]) {
    const blk = makeBlock(U, keep, { ...b, fs: nfs, aniso, warm: WARM, cold: COLD });
    scene.add(blk.group, blk.tarp);
    blocks.push(blk);
  }
  // A tower wrapped from road to roof stands 330 m off, behind the block.
  big = makeFacade(U, keep);
  big.group.position.set(136, 0, -301);
  big.group.rotation.y = -0.94;
  big.placed();
  scene.add(big.group);
  city = makeCity(U, keep);
  scene.add(city.group);

  // Scaffold: every tube is one instance of a unit cylinder.
  const tubes = [];
  const tube = (a, b) => tubes.push([a, b]);
  for (let i = 0; i <= BAYS; i++) {
    const x = i * BAY - WIDE / 2;
    tube([x, 0, 0], [x, STD_TOP, 0]);
    tube([x, 0, INNER], [x, STD_TOP, INNER]);
    // A transom stops at the outer standard, behind the sheet.
    for (let y = LIFT; y <= TOP; y += LIFT) tube([x, y, INNER - 0.12], [x, y, 0]);
  }
  for (let y = LIFT; y <= TOP; y += LIFT) for (const z of [0, INNER]) tube([-WIDE / 2 - 0.15, y, z], [WIDE / 2 + 0.15, y, z]);
  // Guard rails on the inner side, clear of the tarp's shadow bars.
  for (let y = LIFT; y < TOP; y += LIFT) tube([-WIDE / 2, y + 1, INNER], [WIDE / 2, y + 1, INNER]);
  // The return: open scaffold along the side wall, not yet wrapped.
  for (let i = 0; i <= RET_BAYS; i++) {
    const z = -i * BAY;
    for (const x of [RET_OUT, RET_IN]) tube([x, 0, z], [x, STD_TOP, z]);
    for (let y = LIFT; y <= TOP; y += LIFT) tube([RET_OUT - 0.12, y, z], [RET_IN + 0.12, y, z]);
  }
  for (let y = LIFT; y <= TOP; y += LIFT) {
    for (const x of [RET_OUT, RET_IN]) tube([x, y, 0.15], [x, y, -RET_BAYS * BAY - 0.15]);
    // The front ledgers run on to meet the return.
    for (const z of [0, INNER]) tube([RET_OUT, y, z], [-WIDE / 2, y, z]);
    if (y < TOP) for (const h of [0.5, 1]) tube([RET_OUT, y + h, 0], [RET_OUT, y + h, -RET_BAYS * BAY]);
  }
  // Face braces zigzag up the return's outer side.
  for (let k = 0; k < TOP / LIFT; k++) {
    const z0 = k % 2 ? -BAY : 0, z1 = k % 2 ? 0 : -BAY;
    tube([RET_OUT - 0.05, k * LIFT, z0], [RET_OUT - 0.05, (k + 1) * LIFT, z1]);
  }
  const steel = keep(new MeshStandardMaterial({ color: col(0.62, 0.008, 250), roughness: 0.45, metalness: 0.85 }));
  const im = new InstancedMesh(keep(new CylinderGeometry(TUBE_R, TUBE_R, 1, 8, 1, true)), steel, tubes.length);
  const M = new Matrix4(), Q = new Quaternion(), A = new Vector3(), B = new Vector3(), UP = new Vector3(0, 1, 0), S = new Vector3();
  tubes.forEach(([a, b], i) => {
    A.set(...a); B.set(...b);
    const len = A.distanceTo(B);
    Q.setFromUnitVectors(UP, B.clone().sub(A).normalize());
    M.compose(A.add(B).multiplyScalar(0.5), Q, S.set(1, len, 1));
    im.setMatrixAt(i, M);
  });
  im.frustumCulled = false;
  scene.add(im);
  // Plank decks on each lift.
  const plank = keep(new MeshStandardMaterial({ color: col(0.32, 0.03, 70), roughness: 0.9 }));
  const deckGeo = keep(new BoxGeometry(WIDE, 0.05, 0.95));
  for (let y = LIFT; y < TOP; y += LIFT) {
    const d = new Mesh(deckGeo, plank);
    d.position.set(0, y + 0.05, INNER / 2 - 0.02);
    scene.add(d);
  }
  const sideDeck = keep(new BoxGeometry(0.95, 0.05, RET_BAYS * BAY + 0.1));
  for (let y = LIFT; y < TOP; y += LIFT) {
    const d = new Mesh(sideDeck, plank);
    d.position.set((RET_OUT + RET_IN) / 2, y + 0.05, -RET_BAYS * BAY / 2);
    scene.add(d);
  }
  // The lamp heads: only the open lift and the scaffold end show them.
  const headGeo = keep(new BoxGeometry(0.3, 0.2, 0.08)), legGeo = keep(new CylinderGeometry(0.015, 0.015, 1, 6));
  LAMPS.forEach(l => {
    const head = new Mesh(headGeo, keep(new MeshBasicMaterial({ color: l.c.clone().multiplyScalar(l.k * 3) })));
    head.position.set(...l.p);
    const base = Math.floor(l.p[1] / LIFT) * LIFT;
    const leg = new Mesh(legGeo, steel);
    leg.scale.y = l.p[1] - base;
    leg.position.set(l.p[0], base + (l.p[1] - base) / 2, l.p[2] - 0.06);
    scene.add(head, leg);
  });

  // The tarp: the sim's grid, drawn as one sheet.
  tarpGeo = keep(new BufferGeometry());
  posAttr = new BufferAttribute(new Float32Array(sim.n * 3), 3).setUsage(DynamicDrawUsage);
  const uv = new Float32Array(sim.n * 2);
  for (let i = 0; i < sim.rows; i++) for (let j = 0; j < sim.cols; j++) {
    uv[(i * sim.cols + j) * 2] = j / (sim.cols - 1);
    uv[(i * sim.cols + j) * 2 + 1] = i / (sim.rows - 1);
  }
  tarpGeo.setAttribute('position', posAttr);
  tarpGeo.setAttribute('uv', new BufferAttribute(uv, 2));
  tarpGeo.setIndex(new BufferAttribute(sim.tris, 1));
  const sheet = (dim, flip) => keep(new ShaderMaterial({
    vertexShader: TARP_VS, fragmentShader: P(tarpFS(LAMPS.length, SHEET)), side: DoubleSide,
    uniforms: { ...U, uDim: { value: dim }, uFlip: { value: flip }, uHalfW: { value: WIDE / 2 } },
  }));
  tarp = new Mesh(tarpGeo, sheet(1, 1));
  tarp.frustumCulled = false;
  mirrorMat = sheet(0.9, -1);
  const mirror = new Mesh(tarpGeo, mirrorMat);
  mirror.scale.y = -1;
  mirror.frustumCulled = false;
  scene.add(tarp, mirror);

  // Rain: one streak per instance, placed in the vertex shader.
  const rg = keep(new InstancedBufferGeometry());
  const quad = new PlaneGeometry(1, 1);
  rg.index = quad.index;
  rg.setAttribute('position', quad.attributes.position);
  rg.instanceCount = RAIN_N;
  rain = new Mesh(rg, keep(new ShaderMaterial({
    vertexShader: P(RAIN_VS), fragmentShader: P(RAIN_FS), transparent: true, blending: AdditiveBlending, depthWrite: false,
    uniforms: { ...U, uVel: { value: new Vector3() }, uRes: { value: new Vector2(1, 1) }, uDrift: { value: new Vector2() }, uFall: { value: 0 }, uGain: { value: 1 }, uT: { value: 0 }, uKind: { value: new Vector4() }, uKind2: { value: new Vector3() } },
  })));
  rain.frustumCulled = false;
  rain.renderOrder = 3;
  scene.add(rain);

  haze = new Mesh(keep(new PlaneGeometry(2, 2)), keep(new ShaderMaterial({
    vertexShader: HAZE_VS, fragmentShader: P(HAZE_FS), transparent: true, blending: AdditiveBlending, depthTest: false, depthWrite: false,
    uniforms: { ...U, uInvPV: { value: new Matrix4() }, uHaze: { value: 0 } },
  })));
  haze.frustumCulled = false;
  haze.renderOrder = 2;
  scene.add(haze);

  composer = new EffectComposer(renderer);
  composer.renderTarget1.texture.type = composer.renderTarget2.texture.type = HalfFloatType;
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new Vector2(256, 256), LOOK.bloom, 0.7, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  // Film grain, after the tone curve: Star Chart's, line for line.
  grain = new ShaderPass(GRAIN);
  composer.addPass(grain);
}

// The sim's arrays go to the mesh; the normals follow the folds.
function writeTarp() {
  const a = posAttr.array, { x, y, z } = sim;
  for (let p = 0, k = 0; p < sim.n; p++) { a[k++] = x[p]; a[k++] = y[p]; a[k++] = z[p] + 0.03; }
  posAttr.needsUpdate = true;
  tarpGeo.computeVertexNormals();
}

/* ---------- camera ---------- */
let W = 1, H = 1, rung = 0;
const eye = new Vector3(), look = new Vector3();
// The crane's place from 0 (low) to 1 (high), at a time in the shot.
function craneAt(t) {
  const up = LOOK.up, hold = LOOK.hold, loop = SHOT.low + up * 2 + hold + SHOT.rest;
  let u = ((t % loop) + loop) % loop, k = 0;
  if (u < SHOT.low) k = 0;
  else if ((u -= SHOT.low) < up) k = u / up;
  else if ((u -= up) < hold) k = 1;
  else if ((u -= hold) < up) k = 1 - u / up;
  // A heavy arm starts and stops slowly.
  return k * k * k * (k * (k * 6 - 15) + 10);
}
let crane = 0;
// The hand's view: a turn, a tilt, a step to the side, a lift.
const VIEW = { yaw: 0, pitch: 0, side: 0, lift: 0 };
// Where the hand wants the view; VIEW eases to it, so the camera rides on rails.
const GOAL = { yaw: 0, pitch: 0, side: 0, lift: 0 };
const LIFT_MAX = 220;
// Moves VIEW toward GOAL; true while the camera is still on its way.
function easeView(dt) {
  const k = frozen ? 1 : 1 - Math.exp(-dt / 0.28);
  let moving = false;
  for (const key of ['yaw', 'pitch', 'side', 'lift']) {
    const d = GOAL[key] - VIEW[key];
    if (Math.abs(d) < 1e-4) { VIEW[key] = GOAL[key]; continue; }
    VIEW[key] += d * k;
    moving = true;
  }
  if (moving) pose();
  return moving;
}
function aim() {
  pose();
  wake();
}
function pose() {
  if (!camera) return;
  // A narrow stage pulls the camera back along its own line of sight.
  const fit = Math.max(1, 1.45 / camera.aspect);
  look.set(CAM.lx, CAM.ly, 0);
  eye.set(CAM.x, CAM.y, CAM.z).sub(look).multiplyScalar(fit).add(look);
  // The pull-back keeps the eye at its own height, above the road.
  eye.y = CAM.y + LOOK.rise * crane;
  look.y = CAM.ly + SHOT.look * crane;
  // The hand's own move and turn come on top of the set view.
  const dx = look.x - eye.x, dy = look.y - eye.y, dz = look.z - eye.z, flat = Math.hypot(dx, dz);
  const yaw0 = Math.atan2(dx, -dz), yaw = yaw0 + VIEW.yaw, pitch = clamp(Math.atan2(dy, flat) + VIEW.pitch, -1.45, 1.45);
  eye.x += Math.cos(yaw0) * VIEW.side; eye.z += Math.sin(yaw0) * VIEW.side;
  eye.y = Math.max(0.4, eye.y + VIEW.lift);
  look.set(eye.x + Math.sin(yaw) * Math.cos(pitch), eye.y + Math.sin(pitch), eye.z - Math.cos(yaw) * Math.cos(pitch));
  camera.fov = CAM.fov;
  camera.position.copy(eye);
  camera.lookAt(look);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  U.uCam.value.copy(eye);
  haze.material.uniforms.uInvPV.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
}
function resize() {
  if (!renderer) return;
  const r = stage.getBoundingClientRect();
  W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
  // A slow device drops to a lower pixel ratio and half the rain.
  const pr = pixelRatio(W, H) * (rung ? 0.75 : 1);
  renderer.setPixelRatio(pr);
  renderer.setSize(W, H, false);
  composer.setPixelRatio(pr);
  grain.uniforms.uDpr.value = pr;
  composer.setSize(W, H);
  rain.material.uniforms.uRes.value.set(W * pr, H * pr);
  camera.aspect = W / H;
  aim();
}

/* ---------- storm ---------- */
let frozen = reduced();
let clock = 0, fall = 0, shot = 0;
const drift = new Vector2();
function step(dt) {
  sim.level = blow();
  stepTarp(sim, dt);
  clock += dt;
  wx.to(clock);
  // The rain rides the storm's swell with the sheet; a drag's gust tips it over for a moment.
  const wind = wx.wind(RAIN_SHARE), vx = wind.x + sim.lean * 7, vz = wind.z;
  drift.x += vx * dt; drift.y += vz * dt;
  fall += FALLS[LOOK.precip].fall * dt;
  const u = rain.material.uniforms;
  u.uVel.value.set(vx, 0, vz);
  u.uDrift.value.copy(drift);
  u.uFall.value = fall;
  // The crane rides only in Dev; a player gets a still shot.
  // Reduced motion never runs this loop.
  shot += dt;
  const k = DEV && LOOK.rise > 0 ? craneAt(shot) : 0;
  if (k !== crane) { crane = k; pose(); }
}
// The lamp-adapted exposure: the sky's own exposure at civil dusk.
// From there on into the night the eye stays on the lamps.
const HOME = PLACES.vancouver;
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
// The sky's own level against the lights; the second bounce now fills it.
const SKY_LIFT = 1;
// The exposure: a sunlit white sheet sits just under white.
// With no sun, the sky itself sits at a dim grey, not at white.
const expose = a => 1 / ((lum(a.sunLight) + lum(a.moonLight)) / Math.PI / 0.85 + lum(a.ambient) * SKY_LIFT / 0.2);
const DUSK_E = (() => { const e = daysEvents(new Date(Date.UTC(2026, 2, 20, 20)), HOME[0], HOME[1]); return expose(atmosphereAt(e.dusk || new Date(Date.UTC(2026, 2, 21, 2, 50)), HOME[0], HOME[1])); })();
// Night light is too dim to show at a lamp's exposure; this is the most it is lifted.
const NIGHT_GAIN = 120;
// The hour and the day set the sun, the moon, the sky, the fog and every light.
function applySky() {
  TOD.dirty = false;
  // Vancouver keeps UTC-8 here; the rows give the local hour and the day of 2026.
  const date = new Date(Date.UTC(2026, 0, Math.round(LOOK.day), 0, 0, 0) + (LOOK.hour + 8) * 3600000);
  const a = atmosphereAt(date, HOME[0], HOME[1]);
  const E = Math.min(expose(a), DUSK_E);
  // The lift comes in only as the sky's own light runs out, and it has a top.
  const gain = clamp(0.03 / Math.max(lum(a.ambient) * E * SKY_LIFT, 1e-12), 1, NIGHT_GAIN);
  const nat = E * gain, amb = nat * SKY_LIFT;
  // By day the eye closes down, and the lamps fade against the sky.
  TOD.k = E / DUSK_E;
  const town = LOOK.glow * TOD.k;
  // The scene's north is -z: the tarp faces south.
  const sunD = a.sun.dir, moonD = a.moon.dir;
  const useSun = lum(a.sunLight) >= lum(a.moonLight), keyL = useSun ? a.sunLight : a.moonLight, keyD = useSun ? sunD : moonD;
  U.uKeyD.value.fromArray(keyD);
  U.uKeyC.value.fromArray(keyL).multiplyScalar(nat / Math.PI * FOG.sunK);
  U.uSky.value.set(NIGHT.r, NIGHT.g, NIGHT.b).multiplyScalar(0.16 * town).add(V3.fromArray(a.ambient).multiplyScalar(amb));
  U.uFogC.value.set(NIGHT.r, NIGHT.g, NIGHT.b).multiplyScalar(0.55 * town).add(V3.fromArray(a.ambient).multiplyScalar(amb * 0.9));
  scene.fog.color.setRGB(U.uFogC.value.x, U.uFogC.value.y, U.uFogC.value.z);
  scene.background.copy(scene.fog.color);
  // three.js lights: a level of pi shows a white wall at the light's own value.
  const kl = Math.max(keyL[0], keyL[1], keyL[2], 1e-12);
  keyLight.color.setRGB(keyL[0] / kl, keyL[1] / kl, keyL[2] / kl);
  keyLight.intensity = kl * nat * FOG.sunK;
  keyLight.position.fromArray(keyD).multiplyScalar(200);
  const am = Math.max(U.uSky.value.x, U.uSky.value.y, U.uSky.value.z, 1e-12);
  hemi.color.setRGB(U.uSky.value.x / am, U.uSky.value.y / am, U.uSky.value.z / am);
  hemi.intensity = am * Math.PI * 1.4;
  const su = sky.material.uniforms;
  su.uSunD.value.fromArray(sunD); su.uMoonD.value.fromArray(moonD);
  // The sun's disc takes the colour the air leaves it.
  su.uSunC.value.fromArray(a.sunLight).multiplyScalar(E * 30);
  const mt = a.moonLight.map(v => v / Math.max(a.moonE, 1e-12));
  su.uMoonC.value.fromArray(mt).multiplyScalar(clamp(SUN_E * 1.5e-6 * nat * 300, 0.12, 0.9));
  su.uMoonSize.value = a.moon.size * 1.7;
  su.uCloudSky.value.fromArray(a.ambient).multiplyScalar(amb).add(V3.fromArray(keyL).multiplyScalar(nat / Math.PI * 0.5));
  su.uClear.value = LOOK.clear;
  su.uGlow.value = town;
  // Four small draws add up: each light, once and twice scattered.
  const auto = renderer.autoClear;
  renderer.setRenderTarget(bake.rt);
  renderer.setClearColor(0x000000, 1);
  renderer.clear();
  renderer.autoClear = false;
  for (const [d, e] of [[sunD, SUN_E], [moonD, a.moonE]]) for (const m of bake.parts) {
    bake.parts.forEach(o => { o.visible = o === m; });
    m.material.uniforms.uL.value.fromArray(d); m.material.uniforms.uE.value = e; m.material.uniforms.uNat.value = amb;
    renderer.render(bake.scene, bake.cam);
  }
  renderer.autoClear = auto;
  renderer.setRenderTarget(null);
  TOD.at = a;
}
const V3 = new Vector3();
function render() {
  if (TOD.dirty) applySky();
  // The Dev rows write LOOK; one place here hands it to the scene.
  const kind = FALLS[LOOK.precip] || FALLS.rain, ru = rain.material.uniforms;
  ru.uGain.value = 2600 * LOOK.rain * kind.gain;
  ru.uT.value = clock;
  ru.uKind.value.set(kind.fall, kind.radius, kind.radiusVar, kind.expo);
  ru.uKind2.value.set(kind.lobe, kind.flutter, kind.rate + kind.rateVar * 0.5);
  rain.geometry.instanceCount = Math.round(RAIN_N * LOOK.drops * (AMOUNT[LOOK.amount] ?? AMOUNT.steady) * kind.count * (rung ? 0.5 : 1));
  grain.uniforms.uTime.value = clock;
  grain.uniforms.uGrain.value = LOOK.grain;
  wx.to(clock);
  sky.material.uniforms.uScud.value.set(wx.travel.low.x, wx.travel.low.z);
  sky.material.uniforms.uDeck.value.set(wx.travel.high.x, wx.travel.high.z);
  sky.material.uniforms.uBright.value = LOOK.sky;
  haze.material.uniforms.uHaze.value = 0.008 * LOOK.haze * (1 + FOG.d / 0.016);
  // The weather's fog thickens the street air, the rain's air and the sky.
  // FogExp2 matches the fog's light loss at the tarp, 30 m out.
  scene.fog.density = Math.hypot(0.016, Math.sqrt(FOG.d / 30));
  U.uFogD.value = 0.016 + FOG.d;
  sky.material.uniforms.uFogTau.value = FOG.d * FOG.h;
  const k = TOD.k;
  LAMPS.forEach((l, i) => U.uLampC.value[i].set(l.c.r, l.c.g, l.c.b).multiplyScalar(l.k * LOOK.lamps * k));
  U.uStreetC.value.set(STREET.c.r, STREET.c.g, STREET.c.b).multiplyScalar(STREET.k * 0.04 * LOOK.street * k);
  street.intensity = 1.1 * LOOK.street * k;
  street2.setLevel(LOOK.street * k);
  lot.setLevel(LOOK.lamps * k);
  for (const [l, base] of points) l.intensity = base * LOOK.lamps * k;
  mirrorMat.uniforms.uDim.value = 0.9 * LOOK.mirror;
  PUD.uPudK.value = LOOK.puddles;
  // Steady rain rings about 60 percent of the cells.
  PUD.uRing.value = (RINGS[LOOK.precip] ?? 0) * LOOK.drops * (AMOUNT[LOOK.amount] ?? AMOUNT.steady) / AMOUNT.steady * 0.6;
  PUD.uRT.value = clock;
  wallClock.value = clock;
  big.group.visible = LOOK.big;
  big.update(clock, blow());
  big.u.uLamps.value = LOOK.bigLamps * k;
  big.banner(LOOK.bigBanner);
  big.u.uFlood.value = LOOK.bigFlood * k;
  big.u.uBack.value = LOOK.bigBack;
  big.u.uFog.value = 0.0011 * LOOK.cityHaze + FOG.d;
  big.u.uCloud.value = LOOK.cityCloud;
  for (const b of blocks) b.update(clock, blow(), Math.abs(sim.lean) * 0.5, LOOK.lamps * k);
  city.update(clock);
  city.group.scale.set(LOOK.cityFar, LOOK.cityFar * LOOK.cityTall, LOOK.cityFar);
  city.group.rotation.y = -LOOK.cityTurn * Math.PI / 180;
  city.u.uCityFog.value = 0.0011 * LOOK.cityHaze + FOG.d;
  city.u.uCloud.value = LOOK.cityCloud;
  city.u.uLampK.value = LOOK.cityLamps * k;
  city.u.uWinK.value = LOOK.cityWin * k;
  city.u.uWrapK.value = LOOK.cityWrap * k;
  renderer.toneMappingExposure = LOOK.expo;
  bloom.strength = LOOK.bloom;
  writeTarp();
  composer.render();
  filmPass(); // film-trial
}
// Reduced motion: a few steps run unseen, then one frame holds.
function still(steps) {
  if (!started) return;
  sim.level = blow() * 0.45;
  settle(sim, steps);
  clock = sim.t;
  render();
}

/* ---------- pointer ---------- */
const ray = new Raycaster(), ndc = new Vector2(), face = new Plane(new Vector3(0, 0, 1), 0);
const hitA = new Vector3(), hitB = new Vector3();
const SLOP = 8, STROKE = 70;
// mode: gust (the press began on the tarp), look, or move.
const grab = { id: -1, x: 0, y: 0, t: 0, moved: false, sent: 0, mode: 'look', px: 0, py: 0 };
let lastInput = performance.now();
function cast(cx, cy, out) {
  const r = stage.getBoundingClientRect();
  ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.ray.intersectPlane(face, out);
}
// One stroke sends one front; a fast stroke sends a strong one.
// The same gust goes on to the wrapped tower, at the tower's own scale.
function far(x, y, dx, dy, power) {
  const kx = big.wide / WIDE, ky = big.tall / TOP;
  big.gust(x * kx, y * ky, dx * kx, dy * ky, power, clock);
}
function send(x0, y0, x1, y1, ms) {
  if (!cast(x0, y0, hitA) || !cast(x1, y1, hitB)) return;
  const px = Math.hypot(x1 - x0, y1 - y0), speed = px / Math.max(ms, 16) * 1000;
  const power = clamp(speed / 1400, 0.35, 1) * LOOK.gust * (frozen ? 0.5 : 1);
  gust(sim, clamp(hitA.x, -WIDE, WIDE), clamp(hitA.y, 0, TOP + 2), hitB.x - hitA.x, hitB.y - hitA.y, power);
  far(hitA.x, hitA.y, hitB.x - hitA.x, hitB.y - hitA.y, power);
  if (frozen) still(110);
}
function poke() { lastInput = performance.now(); wake(); }
function endGrab() { grab.id = -1; stage.classList.remove('drag'); }
stage.addEventListener('pointerdown', e => {
  if (!started || grab.id !== -1 || e.button === 1 || e.target !== renderer.domElement) return;
  // A press on the tarp sends a gust; a press anywhere else moves the view.
  const onTarp = cast(e.clientX, e.clientY, hitA) && Math.abs(hitA.x) < WIDE / 2 + 0.5 && hitA.y > 0.8 && hitA.y < TOP + 0.3;
  const mode = e.shiftKey || e.button === 2 ? 'move' : onTarp ? 'gust' : 'look';
  // Off the tarp there is nothing to grab, unless the page is in Dev.
  if (mode !== 'gust' && !DEV) return;
  Object.assign(grab, { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, moved: false, sent: 0, mode, px: e.clientX, py: e.clientY });
  // A pointer that is already gone cannot be captured.
  try { renderer.domElement.setPointerCapture(e.pointerId); } catch {}
  poke();
});
stage.addEventListener('pointermove', e => {
  if (e.pointerId !== grab.id) return;
  const d = Math.hypot(e.clientX - grab.x, e.clientY - grab.y);
  if (!grab.moved && d < SLOP) return;
  grab.moved = true;
  stage.classList.add('drag');
  if (grab.mode !== 'gust') {
    const mx = e.clientX - grab.px, my = e.clientY - grab.py, k = CAM.fov / 34;
    grab.px = e.clientX; grab.py = e.clientY;
    // Two rails: across turns the camera, up and down rides it up its mast.
    // The hand holds the scene: pull it down, and the camera goes up.
    if (grab.mode === 'look') { GOAL.yaw -= mx * 0.0022 * k; GOAL.lift = clamp(GOAL.lift + my * (0.035 + GOAL.lift * 0.006), 0, LIFT_MAX); }
    // With Shift: tilt the camera, or slide it sideways.
    else { GOAL.side -= mx * 0.05; GOAL.pitch = clamp(GOAL.pitch + my * 0.0022 * k, -1.4, 1.4); }
    if (frozen) { easeView(0); wake(); }
    poke();
    return;
  }
  // A long drag sends a new front for each stretch of the stroke.
  if (d >= STROKE) {
    send(grab.x, grab.y, e.clientX, e.clientY, e.timeStamp - grab.t);
    grab.x = e.clientX; grab.y = e.clientY; grab.t = e.timeStamp; grab.sent++;
  }
  poke();
});
function release(e, cancel) {
  if (grab.id === -1 || (e && e.pointerId !== grab.id)) return;
  if (e && !cancel && grab.mode === 'gust' && grab.moved && !grab.sent) send(grab.x, grab.y, e.clientX, e.clientY, e.timeStamp - grab.t);
  endGrab();
  poke();
}
stage.addEventListener('pointerup', e => release(e, false));
stage.addEventListener('contextmenu', e => e.preventDefault());
// A double click puts the view back.
stage.addEventListener('dblclick', () => { if (!DEV) return; Object.assign(GOAL, { yaw: 0, pitch: 0, side: 0, lift: 0 }); if (frozen) { easeView(0); wake(); } poke(); });
stage.addEventListener('pointercancel', e => release(e, true));
stage.addEventListener('lostpointercapture', e => release(e, true));
// The arrow keys send a front across the face.
const KEYS = { ArrowRight: [-WIDE / 2, 6, 1, 0], ArrowLeft: [WIDE / 2, 6, -1, 0], ArrowUp: [0, 2.5, 0, 1], ArrowDown: [0, TOP, 0, -1] };
// W and S ride the height rail; A and D ride the turn rail.
const RAILS = { w: ['lift', 1], s: ['lift', -1], a: ['yaw', -1], d: ['yaw', 1] };
stage.addEventListener('keydown', e => {
  const rail = RAILS[e.key.toLowerCase()];
  if (rail && DEV && started && !e.metaKey && !e.ctrlKey) {
    e.preventDefault();
    if (rail[0] === 'lift') GOAL.lift = clamp(GOAL.lift + rail[1] * (2 + GOAL.lift * 0.12), 0, LIFT_MAX);
    else GOAL.yaw += rail[1] * 0.07;
    if (frozen) { easeView(0); wake(); }
    poke();
    return;
  }
  const k = KEYS[e.key];
  if (!k || !started || e.repeat) return;
  e.preventDefault();
  gust(sim, k[0], k[1], k[2], k[3], (frozen ? 0.4 : 0.8) * LOOK.gust);
  far(k[0], k[1], k[2], k[3], (frozen ? 0.4 : 0.8) * LOOK.gust);
  if (frozen) still(110);
  poke();
});

/* ---------- frame loop ---------- */
const SLEEP = 60;
let raf = 0, last = 0, visible = true, started = false;
let slowT = 0, slowAvg = 0, upT = 0, capped = false, riding = false;
function frame(now) {
  raf = 0;
  if (!visible || !renderer || frozen) return;
  const raw = (now - last) / 1000;
  const idle = (now - lastInput) / 1000;
  // Ambient motion holds 30 fps; input and a live gust run at full rate.
  const lively = idle < 3 || sim.gusts.length > 0 || big.busy || riding;
  // The Dev row can hold the rate at 24 or 30, or lift every cap.
  const fg = filmGap(); // film-trial
  const gap = fg || (LOOK.fps === 'max' ? 0 : LOOK.fps === '24' ? 1 / 24 : LOOK.fps === '30' || !lively ? 1 / 30 : 0);
  if (fg ? (filmTick.fps = film.look.fps, !filmTick.due(now)) : gap && raw < gap - 0.003) { raf = requestAnimationFrame(frame); return; }
  capped = gap > 0 && !fg; // film-trial
  last = now;
  // The storm eases to a stop after a minute with no input.
  const ease = clamp(1 - (idle - SLEEP) / 2, 0, 1);
  let again = ease > 0;
  try {
    riding = easeView(Math.min(raw, 1 / 20));
    step(Math.min(raw, 1 / 20) * ease);
    render();
    watch(fg ? Math.max(0, raw - fg + 1 / 60) : raw); // film-trial: a held frame is not a slow one
    if (!again && filmTail > 0 && fg) { filmTail--; again = true; } // film-trial: settle frames
  } catch (err) {
    again = false;
    throw err;
  } finally {
    if (again) raf = requestAnimationFrame(frame);
  }
}
// After 4 s, 2 s of slow frames drop one rung, once.
function watch(raw) {
  // A held frame rate is not a slow device.
  if (capped) { slowT = 0; return; }
  if (rung || raw > 0.25) return;
  upT += raw;
  if (upT < 4) return;
  slowAvg += (raw - slowAvg) * 0.1;
  slowT = slowAvg > 1 / 38 * (sim.gusts.length || performance.now() - lastInput < 3000 ? 1 : 1.25) ? slowT + raw : 0;
  if (slowT > 2) { rung = 1; resize(); }
}
function wake() {
  if (raf || !visible || !renderer || !started) return;
  if (frozen) { render(); return; }
  last = performance.now();
  filmTail = 3; // film-trial
  raf = requestAnimationFrame(frame);
}
function halt() { cancelAnimationFrame(raf); raf = 0; }

/* ---------- life cycle ---------- */
whenVisible(stage, on => {
  visible = on;
  if (on) wake();
  else { release(null, true); halt(); }
});
onReducedChange(on => {
  frozen = on;
  if (on) { halt(); still(200); } else poke();
});
onQuality(() => resize());
new ResizeObserver(() => resize()).observe(stage);
addEventListener('pagehide', () => {
  halt();
  trash.forEach(o => o.dispose());
  composer?.dispose();
  renderer?.dispose();
}, { once: true });
// ?qa: run(sec) steps the toy by hand, for a pane that throttles frames.
if (qs.has('qa')) globalThis.__tarp = {
  sim, CAM, LOOK, TOD, GOAL, VIEW, still, gust: (...a) => gust(sim, ...a),
  shot: t => { shot = t; },
  run: sec => { for (let i = 0; i < sec * 30; i++) { easeView(1 / 30); step(1 / 30); } render(); },
  get parts() { return city.count; }, get raf() { return raf; }, get started() { return started; }, get rung() { return rung; },
};

mark('build');
try {
  build();
  // The sheet fills before the first frame shows.
  sim.level = blow() * (frozen ? 0.45 : 1);
  settle(sim, Math.round((frozen ? 4 : 2) / SIM_H));
  clock = sim.t;
  resize();
  step(0);
  // The load goes in steps: one group of programs at a time, with a breath between.
  // A slow shader compiler then never holds the page for long, and the intro names the step.
  const watch = loadWatch(ID, renderer.domElement);
  // A load that died last time starts lighter.
  if (watch.crashed) { rung = 1; resize(); }
  const PARTS = [['The sky', [sky, bake.scene]], ['The tarp', [tarp]], ['The rain', [rain]], ['The haze', [haze]], ['The street', [street2.group, lot.group, cars, cones, ...blocks.flatMap(b => [b.group, b.tarp])]], ['The tower', [big.group]], ['The city', [city.group]], ['The block', [scene]]];
  const stepDone = buildSteps(PARTS.length + 1, [...PARTS.map(p => p[0]), 'The picture']);
  for (const [note, objs] of PARTS) {
    watch.step(note);
    for (const o of objs) await renderer.compileAsync(o, o === bake.scene ? bake.cam : camera, o === bake.scene ? bake.scene : scene);
    stepDone();
    await rest();
  }
  watch.step('The picture');
  render();
  stepDone();
  watch.done();
  renderer.domElement.classList.add('on');
  mark('first-frame');
  await introDone;
  started = true;
  lastInput = performance.now();
  wake();
} catch (err) {
  console.error(err);
  fail.removeAttribute('hidden');
  ui.hideControls?.();
}
