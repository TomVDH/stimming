// Volcano: a cone at blue hour. Hold to build pressure; let go and it erupts.
// The flash comes first; the boom, the roar and the thunder arrive late, by distance.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import '../shared/flashguard-three.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { initPage, whenVisible, pageReady, stage as mark, reduced, onReducedChange, audioKit, sound } from '../shared/stim.js';
import { intro as playIntro } from '../shared/intro.js';
import { detail } from '../shared/detail.js';
import { buildScene, MAX_BOMB_LIGHTS, HAZE } from './scene.js';
import { makeClouds } from './clouds.js';
import { ASH, ASH_FX, ashJet, makePlume, EXPLOSION, SMOKE_LOOK } from './plume.js';
import { makeRings, RINGS, RINGS_FX } from './rings.js';
import { makeBreak } from './broken.js';
import { SHELL_GLSL } from '../shared/explosion.js';
import { makeDeck, DECK } from './deck.js';
import { CLOUDDECK_FX } from '../shared/clouddeck-fx.js';
import { fxRows, fxValues } from '../shared/fxrows.js';
import { THREEPOST_FX } from '../shared/threepost-fx.js';
import { bloomPass } from '../shared/three-post.js';
import { SMOKE_FX } from '../shared/smoke-fx.js';
import { EXPLOSION_FX } from '../shared/explosion-fx.js';
import { filmRows } from '../shared/film-dev.js';
import { drawFilm, filmGap, filmHolds, filmLive, filmNow, filmOwes, introOver, lookRow, makeLook } from './look.js';
import { fxDev } from '../shared/fx-presets.js';
import { makeVillage } from './village.js';
import { makeRain } from './rain.js';
import { CELL, courses, LAVA_FX, makeLava } from './lava.js';
import { applyDay, OPEN, volcanoDay } from './day.js';
import { makeSkyWeather } from '../shared/system-skyweather.js';
import { DAYTIME_FX } from '../shared/daytime-fx.js';
import { STORM0, strength, volcanoConditions } from './conditions.js';
import { pfRain, PF_SNOW } from '../shared/precipfield.js';
import { PRECIP_FX } from '../shared/precip-fx.js';
import { WEATHER_FX } from '../shared/weather-fx.js';
import { makeWorld, charge, blast, step as stepWorld, busy, clear, DREAD_FX, lastLine, SUMMIT, VENT, C_SOUND } from './erupt.js';
import { height, EYE } from './terrain.js';
import { SURGE } from './ashcloud.js';
import { SURGE_FX } from '../shared/surge-fx.js';
import { volcanoSound } from './sound.js';
mark('libs');

const ID = 'volcano';
const stage = document.getElementById('stage');
const fail = stage.querySelector('.fail');
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const saved = k => { try { return localStorage.getItem(`stimming.${ID}.${k}`); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem(`stimming.${ID}.${k}`, String(v)); } catch { /* storage is optional */ } };
const stormSaved = Number(saved('storm'));
// One storm, wind and clock for the ash, the clouds, the haze and the rain.
const wx = volcanoConditions(saved('storm') != null && stormSaved >= 0 && stormSaved <= 1 ? stormSaved : STORM0);
// The sky and weather system joins the hour to that weather. Each part below takes its signals from env.now.
const day = volcanoDay(OPEN), env = makeSkyWeather({ day, weather: wx }), HOUR = { hour: OPEN };
const WEATHER = { storm: wx.storm }, RAIN = pfRain(wx.air.wet), DREAD = { level: 0 }, ASHFALL = { ...PF_SNOW, fall: 0.9, radius: 0.006, radiusVar: 0.012, carry: 0.6, gain: 1 }, DROPS = ['fall', 'radius', 'radiusVar', 'lobe', 'expo'];
let frozen = reduced();

const MAX_SPARKS = 4000, MAX_PUFFS = 700, MAX_SEGS = 1200;
const SHUTTER = 0.07;

/* ---------- state ---------- */
const W = makeWorld({ maxSparks: MAX_SPARKS, maxPuffs: MAX_PUFFS });
// The crater and the lava streams; each blast feeds them.
// ?split: a throwaway test of the mountain that splits (stimming-frmi). dev/ is not published.
const SPLIT = new URLSearchParams(location.search).has('split') ? await import('./dev/split.js').catch(() => null) : null;
let flow = makeLava(courses(), fxValues(LAVA_FX, ID));
const FLOW0 = flow;
// Two places on each of the first three streams light the clouds round the summit.
const lampsOf = () => [0, 1, 2].flatMap(id => [500, 1150].map(s => { const [x, z] = flow.paths[id].P[Math.round(s / CELL)]; return { id, s, x, y: height(x, z) + 60, z }; }));
let LAMPS = lampsOf();
W.wind = strength(wx.storm); W.soft = frozen;
// ?qa hands the world to a test script.
if (new URLSearchParams(location.search).has('qa')) { globalThis.__volcano = W; globalThis.__lava = flow; }

/* ---------- clouds ---------- */
// Own is the toy's deck; Shared is shared/clouddeck.ts. Only the Dev sheet switches it.
let cloudsPick = fxDev() && saved('clouds') === 'shared' ? 'shared' : 'own', deck = null, built = false;
function pickClouds(v = cloudsPick) {
  cloudsPick = v;
  if (!built) return;
  if (v === 'shared' && !deck) { deck = makeDeck(renderer, S.U); S.U.uCdNow.value = deck.overU.uCdNow.value; }
  S.U.uShared.value = v === 'shared' ? 1 : 0;
  S.U.uDeckB.value = DECK.base * 1000;
  touch();
}

/* ---------- weather ---------- */
// The slider, the Dev row and Reset all come here. A new storm sets the drops afresh.
function setStorm(k, keep = true) {
  WEATHER.storm = k;
  wx.set({ storm: k });
  W.wind = strength(k);
  Object.assign(RAIN, pfRain(wx.air.wet));
  for (const id of DROPS) ui.setting?.(`precip.${id}`)?.set(RAIN[id]);
  ui.setting?.('weather.storm')?.set(k);
  if (keep) save('storm', k);
  touch();
}

/* ---------- time of day ---------- */
// Reduced motion takes the new hour at once.
function setHour(h) {
  HOUR.hour = h;
  day.clock.to(h);
  if (frozen) day.clock.snap();
  ui.setting?.('tod')?.set(h);
  ui.setting?.('daytime.hour')?.set(h);
  touch();
}

/* ---------- shared looks ---------- */
const GLOW = fxValues(THREEPOST_FX, ID);
function redraw() { if (built) touch(); }
function setGlow() {
  if (!built) return;
  bloom.radius = GLOW.radius; bloom.threshold = GLOW.threshold;
  bloom.compositeMaterial.uniforms.uDirtK.value = GLOW.dirt;
  touch();
}
function setSmoke() { if (built) { plume.look(); touch(); } }

/* ---------- bar ---------- */
let keyDown = false;
const ui = initPage({ id: ID, bar: {
  actions: [{ verb: 'erupt', label: 'Erupt', key: 'Space', hold: true, onDown: () => press('key'), onUp: () => release('key') }],
  slider: { label: 'Weather', min: 0, max: 1, step: 0.01, value: wx.storm, onInput: v => setStorm(v) },
  settings: [{ id: 'tod', label: 'Time of day', type: 'slider', min: 0, max: 24, step: 0.01, value: OPEN, onInput: v => setHour(v) }],
  quality: true,
  performance: [lookRow(redraw)],
  reset: () => { clear(W); flow.clear(); FLOW0.clear(); plume?.clear(); village?.reset(); split?.heal(); rent?.heal(); S?.lava.show(W.t, flow === FLOW0 ? S.lava.first : undefined); ui.slider?.set(STORM0); setStorm(STORM0); setHour(OPEN); snd.cancel(); },
  dev: [
    ...fxRows(WEATHER_FX, WEATHER, (_k, v) => { ui.slider?.set(v); setStorm(v); }, { only: ['storm'], persist: false }),
    ...fxRows(DREAD_FX, DREAD, (_k, v) => { W.dread = v; W.quiet = 0; redraw(); }, { persist: false }),
    ...fxRows(ASH_FX, ASH, setSmoke),
    ...fxRows(RINGS_FX, RINGS, redraw),
    ...fxRows(SURGE_FX, SURGE, k => { rent?.tune(k); redraw(); }),
    ...fxRows(LAVA_FX, flow.K, redraw),
    ...fxRows(DAYTIME_FX, HOUR, (_k, v) => setHour(v), { only: ['hour'], persist: false }),
    ...fxRows(PRECIP_FX, RAIN, redraw, { only: DROPS, persist: false }),
    { id: 'clouds', label: 'Clouds', type: 'choice', group: 'Clouds', display: 'segments', value: cloudsPick,
      options: [{ value: 'own', label: 'Own' }, { value: 'shared', label: 'Shared' }], onPick: v => pickClouds(v) },
    ...fxRows(CLOUDDECK_FX, DECK, () => { deck?.set(); pickClouds(); }),
    ...fxRows(THREEPOST_FX, GLOW, setGlow, { only: ['strength', 'radius', 'threshold', 'dirt'] }),
    ...fxRows(SMOKE_FX, SMOKE_LOOK, setSmoke),
    // The toy drives its own flash and rings.
    ...fxRows(EXPLOSION_FX, EXPLOSION, setSmoke, { only: Object.keys(EXPLOSION).filter(k => k !== 'flash' && k !== 'shock') }),
    ...filmRows(filmNow, ID, redraw),
  ],
  keys: [['hold', 'build pressure'], ['release', 'erupt'], ['space', 'erupt']],
  help: [
    ['hold', 'Hold to build pressure under the vent'],
    ['release', 'Let go to erupt: a longer hold makes a bigger blast'],
    ['hold on', 'Hold on past full pressure and the mountain strains; at 12 seconds it blows by itself'],
    ['click', 'Click for a small burst'],
    ['space', 'Hold Space to build pressure; let go to erupt'],
  ],
} });
const introDone = playIntro({ ready: pageReady() });
const kit = audioKit({ sleepMs: 1500 });
const snd = volcanoSound(kit);

/* ---------- three ---------- */
let renderer = null, composer = null, bloom = null, grade = null, S = null, camera = null, clouds = null, plume = null, rings = null, village = null, rain = null, ash = null;
let cssW = 1, cssH = 1;
const cam = { pos: new THREE.Vector3(), aim: new THREE.Vector3(), dist: 1150 };
const D = detail({ maxDpr: 1.5, budget: 2.4e6, steps: 3, settle: 2, onChange: () => resize(true) });

// The grade: the shock's shell bends the picture, then vignette and grain.
const GRADE = {
  uniforms: { tDiffuse: { value: null }, uEyeP: { value: new THREE.Vector3() }, uUnproj: { value: new THREE.Matrix4() }, uProj: { value: new THREE.Matrix4() }, uGrain: { value: 0 }, uGrainK: { value: 0.006 }, uBlind: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */`${SHELL_GLSL}
    uniform sampler2D tDiffuse;
    uniform vec3 uEyeP;
    uniform mat4 uUnproj, uProj;
    uniform float uGrain, uGrainK, uBlind;
    varying vec2 vUv;
    float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 uv = vUv;
      float shell = 0.0;
      if (uExFrontK.x > 0.0) {
        vec4 far = uUnproj * vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
        vec3 rd = normalize(far.xyz / far.w - uEyeP), bend;
        shell = exShell(uEyeP, rd, bend);
        vec4 q = uProj * vec4(uEyeP + normalize(rd - bend * 0.012) * 1000.0, 1.0);
        uv = q.xy / q.w * 0.5 + 0.5;
      }
      vec3 c = texture2D(tDiffuse, uv).rgb;
      // The pressed air catches a little light.
      c = c * (1.0 + 0.35 * shell) + vec3(0.8, 0.82, 0.9) * shell * 0.006;
      vec2 q = vUv - 0.5;
      c *= 1.0 - 0.42 * dot(q * vec2(1.0, 1.25), q * vec2(1.0, 1.25));
      c += (h(vUv * 911.0 + uGrain) - 0.5) * uGrainK * (0.25 + c);
      // The great flash fills the whole view.
      c = mix(c, vec3(1.0, 0.86, 0.66) * 1.7, smoothstep(0.02, 0.7, uBlind));
      gl_FragColor = vec4(max(c, 0.0), 1.0);
    }`,
};

async function setup() {
  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  const ext = renderer.extensions;
  if (!ext.has('EXT_color_buffer_float') && !ext.has('EXT_color_buffer_half_float')) throw new Error('no float targets');
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas);
  camera = new THREE.PerspectiveCamera(42, 1.6, 5, 90000);
  S = buildScene({ maxSparks: MAX_SPARKS, maxPuffs: MAX_PUFFS, maxSegs: MAX_SEGS, flow });
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(S.scene, camera));
  // A sharp knee: only light over the threshold glows.
  bloom = bloomPass(THREE, UnrealBloomPass, { ...GLOW, renderer, knee: 0.01 });
  composer.addPass(bloom);
  grade = new ShaderPass(GRADE);
  composer.addPass(grade);
  composer.addPass(new OutputPass());
  village = makeVillage(S.U, HAZE);
  S.scene.add(village.mesh);
  plume = makePlume(renderer, SPLIT?.BIG);
  rings = makeRings(plume.ex.shock);
  Object.assign(grade.uniforms, plume.ex.shock);
  clouds = makeClouds(renderer, S.scene, S.U, S.terrain.mesh, S.terrain.bombs, HAZE, plume, rings);
  rain = makeRain(S.U);
  ash = makeRain(S.U, { ash: true });
  S.scene.add(rain.mesh, ash.mesh);
  env.join({
    // The sky, the land, the village, the toy's own clouds and the ash.
    daytime: now => applyDay(S.U, now, wx.air.closed, plume.ex.uniforms, W.gloom),
    clouddeck: now => { if (cloudsPick === 'shared') deck.light(now); },
    precip: (now, dt) => {
      rain.step(frozen ? 0 : dt, now.wind, RAIN, camera);
      ash.step(frozen ? 0 : dt, now.wind, { ...ASHFALL, count: 0.7 * clamp((W.gloom - 0.25) / 0.6, 0, 1) }, camera);
    },
  });
  // The ash column is the plume's volume now; the sim's puffs only place the bolts.
  S.puffs.mesh.visible = false;
  makeLook(renderer);
  if (globalThis.__volcano) globalThis.__plume = plume;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); halt(); });
  canvas.addEventListener('webglcontextrestored', () => { makeLook(renderer); wake(); });
}

// The shot: from the plain, looking up at the cone; the column leaves the top.
function frame3() {
  const asp = cssW / cssH, tall = asp < 1;
  cam.pos.set(EYE[0], EYE[1], EYE[2]);
  // The shot stays on the old summit.
  cam.dist = Math.hypot(EYE[0] - SUMMIT[0], EYE[2] - SUMMIT[2]);
  const fov = tall ? 66 : 50;
  camera.fov = fov;
  camera.aspect = asp;
  camera.updateProjectionMatrix();
  // The village fills the foot of the frame; the column and the deck have the sky.
  const half = (fov * Math.PI) / 360;
  const elev = Math.atan2(SUMMIT[1] - cam.pos.y, cam.dist) + half * (tall ? 0.2 : -0.05);
  const base = Math.atan2(SUMMIT[0] - EYE[0], -(SUMMIT[2] - EYE[2]));
  // On a wide stage the vent sits right of centre.
  const yaw = base - (tall ? 0 : Math.atan(Math.tan(half) * asp * 0.12));
  cam.aim.set(Math.sin(yaw) * Math.cos(elev), Math.sin(elev), -Math.cos(yaw) * Math.cos(elev)).multiplyScalar(1000).add(cam.pos);
}

let Wpx = 0, Hpx = 0;
function resize(force = false) {
  if (!renderer) return;
  const r = stage.getBoundingClientRect();
  cssW = Math.max(1, r.width); cssH = Math.max(1, r.height);
  const dpr = D.dpr(cssW, cssH);
  const w = Math.round(cssW * dpr), h = Math.round(cssH * dpr);
  if (!force && w === Wpx && h === Hpx) return;
  Wpx = w; Hpx = h;
  renderer.setPixelRatio(dpr);
  renderer.setSize(cssW, cssH, false);
  composer.setPixelRatio(dpr);
  composer.setSize(cssW, cssH);
  W.scale = D.rung >= 3 ? 0.5 : 1;
  frame3();
  S.U.uFrame.value.set(w, h);
  S.streaks.mat.uniforms.uRes.value.set(w, h);
  S.streaks.mat.uniforms.uMinPx.value = 1.3 * dpr;
  wake();
}

/* ---------- drawing ---------- */
const tmp = new THREE.Vector3();
let shake = 0, frameNo = 0, power = 1;
// The test of the split, and the break of the mountain.
let split = null, rent = null;
function lightPos() {
  // The light stands over the rim, higher while the fountain plays.
  return tmp.set(VENT[0], VENT[1] + 140 + 280 * clamp(W.heat - 0.2, 0, 1.4), VENT[2]);
}
function upload() {
  const U = S.U;
  const L = lightPos();
  U.uLight.value.copy(L);
  U.uHeat.value = W.heat;
  U.uWound.value = W.wound;
  U.uLine.value = Math.max(lastLine(W), rent?.line ?? 0);
  grade.uniforms.uBlind.value = W.blind;
  U.uPower.value = power;
  U.uFlash.value = W.flash + 0.12 * W.glare;
  U.uCam.value.copy(camera.position);
  plume.glow([L.x, L.y, L.z], W.heat, U.uFlash.value);
  U.uWet.value = wx.air.wet;
  // The brightest bolt lights the air and the land.
  let bolt = 0;
  for (const b of W.bolts) if (b.glow * b.s > bolt) { bolt = b.glow * b.s; U.uBoltPos.value.set(b.x, b.y, b.z); }
  U.uBolt.value = bolt;
  // Streaks: spatter and bombs, then bolt segments.
  const k = S.streaks, A = k.a.a.array, B = k.a.b.array, Dd = k.a.d.array;
  let n = 0;
  const sh = frozen ? SHUTTER * 0.4 : SHUTTER;
  const lights = [];
  for (const s of W.sparks) {
    const i3 = n * 3, i4 = n * 4;
    A[i3] = s.x; A[i3 + 1] = s.y; A[i3 + 2] = s.z;
    // Bombs leave long trails, as in a long exposure.
    const t = s.state === 2 ? 0 : sh;
    B[i3] = s.x - s.vx * t; B[i3 + 1] = s.y - s.vy * t; B[i3 + 2] = s.z - s.vz * t;
    Dd[i4] = s.T; Dd[i4 + 1] = s.size; Dd[i4 + 2] = 1; Dd[i4 + 3] = 0;
    n++;
    if (s.kind === 1 && s.T > 0.08) lights.push(s);
    // The trail: segments back along the recent path, each dimmer.
    if (s.trail && s.trail.length && !frozen) {
      let px = B[i3], py = B[i3 + 1], pz = B[i3 + 2];
      for (let j = 0; j < s.trail.length && n < MAX_SPARKS + MAX_SEGS; j++) {
        const q = s.trail[j], k3 = n * 3, k4 = n * 4, f = Math.pow(1 - (j + 1) / 8, 1.6);
        A[k3] = px; A[k3 + 1] = py; A[k3 + 2] = pz;
        B[k3] = q[0]; B[k3 + 1] = q[1]; B[k3 + 2] = q[2];
        Dd[k4] = s.T; Dd[k4 + 1] = s.size * (0.4 + 0.5 * f); Dd[k4 + 2] = f * 0.8; Dd[k4 + 3] = 0;
        px = q[0]; py = q[1]; pz = q[2];
        n++;
      }
    }
  }
  for (const b of W.bolts) {
    if (b.glow < 0.01) continue;
    for (const [p, q, w] of b.segs) {
      if (n >= MAX_SPARKS + MAX_SEGS) break;
      const i3 = n * 3, i4 = n * 4;
      A[i3] = p[0]; A[i3 + 1] = p[1]; A[i3 + 2] = p[2];
      B[i3] = q[0]; B[i3 + 1] = q[1]; B[i3 + 2] = q[2];
      Dd[i4] = b.glow * w * 3; Dd[i4 + 1] = 3 * w + 1; Dd[i4 + 2] = 1; Dd[i4 + 3] = 1;
      n++;
    }
  }
  k.g.instanceCount = n;
  k.a.a.needsUpdate = k.a.b.needsUpdate = k.a.d.needsUpdate = true;
  // The hottest bombs light the ground near them.
  lights.sort((a, b) => b.T * b.size - a.T * a.size);
  const bl = S.terrain.bombs;
  const lamps = flow.any ? LAMPS.length : 0;
  LAMPS.slice(0, lamps).forEach(({ id, s, x, y, z }, i) => {
    const c = flow.at(id, s);
    bl[i].set(x, y, z, 1.6 * flow.K.glow * c.heat ** 2 * Math.min(1, c.depth * 2));
  });
  for (let i = lamps; i < MAX_BOMB_LIGHTS; i++) {
    const s = lights[i - lamps];
    if (s) bl[i].set(s.x, s.y + 1.5, s.z, Math.pow(s.T, 2.4) * s.size * 0.6);
    else bl[i].set(0, -1e4, 0, 0);
  }
  // Puffs: far to near, lit by the vent and the bolts.
  const P = W.puffs, cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
  for (const p of P) p.dd = (p.x - cx) ** 2 + (p.y - cy) ** 2 + (p.z - cz) ** 2;
  P.sort((a, b) => b.dd - a.dd);
  const pa = S.puffs.a, PP = pa.p.array, PS = pa.s.array, PL = pa.l.array;
  const lightK = W.heat * 0.9 + W.flash * 7 + W.glare * 0.7;
  P.forEach((p, i) => {
    PP[i * 3] = p.x; PP[i * 3 + 1] = p.y; PP[i * 3 + 2] = p.z;
    const fin = Math.min(1, p.age / 0.5), fout = Math.min(1, (p.life - p.age) / 12);
    // A puff thins as it spreads and as it ages.
    const thin = Math.pow(p.r0 / p.r, p.kind ? 0.9 : 0.7) * (1 - 0.85 * clamp((p.age - 8) / 36, 0, 1));
    PS[i * 4] = p.r; PS[i * 4 + 1] = p.rot; PS[i * 4 + 2] = p.dens * fin * fout * thin; PS[i * 4 + 3] = p.kind;
    const dl = Math.hypot(p.x - L.x, p.y - L.y, p.z - L.z);
    let bl2 = 0;
    for (const b of W.bolts) bl2 += b.glow * b.s * 2.2 / (1 + ((p.x - b.x) ** 2 + (p.y - b.y) ** 2 + (p.z - b.z) ** 2) / 2e6);
    PL[i * 4] = lightK / (1 + (dl / 1150) ** 2);
    PL[i * 4 + 1] = bl2;
    PL[i * 4 + 2] = p.hot * Math.exp(-Math.max(0, p.y - VENT[1]) / 130);
    PL[i * 4 + 3] = p.seed;
  });
  S.puffs.g.instanceCount = P.length;
  pa.p.needsUpdate = pa.s.needsUpdate = pa.l.needsUpdate = true;
  // The rings: the shell, the dust, the mist and the gap in the clouds.
  rings.show(W.rings, frozen);
  const GU = grade.uniforms;
  camera.updateMatrixWorld();
  GU.uEyeP.value.copy(camera.position);
  GU.uProj.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  GU.uUnproj.value.copy(GU.uProj.value).invert();
}

function render(now) {
  // Tremor and the shock shake the camera a little; reduced motion keeps it still.
  const t = now / 1000;
  // The far camera needs a wider shake for the same angle. Overpressure comes in slow waves.
  const wave = 0.45 + 0.55 * Math.sin(W.over * 26) ** 2;
  const j = frozen ? 0 : (W.tremor * 0.9 + W.over * 4 * wave + shake * 6) * cam.dist / 1150;
  const jx = j * (Math.sin(t * 37.1) * 0.6 + Math.sin(t * 23.3 + 1.7) * 0.4);
  const jy = j * (Math.sin(t * 31.7 + 0.4) * 0.6 + Math.sin(t * 19.1 + 2.9) * 0.4);
  camera.position.copy(cam.pos);
  camera.lookAt(cam.aim.x + jx, cam.aim.y + jy, cam.aim.z);
  S.sky.position.copy(camera.position);
  env.to(W.t);
  S.lava.show(W.t);
  upload();
  bloom.strength = GLOW.strength * (0.8 + 0.67 * Math.min(1, W.flash * 2));
  grade.uniforms.uGrain.value = frozen ? 0 : frameNo % 97;
  // Film brings its own grain.
  grade.uniforms.uGrainK.value = filmLive() ? 0 : 0.006;
  if (cloudsPick === 'shared') {
    deck.draw(camera, wx);
    // The deck swaps two targets, so its map changes each frame.
    S.U.uCdNow.value = deck.overU.uCdNow.value;
  }
  clouds.draw(camera, wx);
  composer.render();
  drawFilm(renderer, camera);
}

/* ---------- simulation ---------- */
let lastInput = performance.now(), timeK = 1;
const panX = (x, y, z) => { tmp.set(x, y, z).project(camera); return clamp(tmp.x, -1, 1); };
function step(dt) {
  const live = busy(W);
  // Ambient steam and drift sleep 60 s after the last input; reduced motion has none.
  const amb = frozen ? 0 : timeK;
  const sdt = live ? dt : dt * (frozen ? 0 : timeK);
  if (sdt > 0) stepWorld(W, sdt, { ambient: amb });
  village?.step(sdt, W.rings, frozen);
  split?.step(sdt);
  // The broken mountain loads while the dread grows.
  if (rent && W.dread > 0.6) rent.want();
  rent?.step(sdt);
  W.blind *= Math.exp(-dt / 0.28);
  if (sdt > 0 || flow.moving) flow.step(sdt || dt);
  W.fill = flow.fill;
  // Rings reach the camera: the boom lands and the frame shakes.
  for (const r of W.rings) {
    if (!r.hit && r.age * C_SOUND >= cam.dist) { r.hit = true; shake = Math.max(shake, r.amp); }
  }
  shake *= Math.exp(-dt / 0.35);
  for (const e of W.events.splice(0)) {
    const d = camera.position.distanceTo(tmp.set(e.x, e.y, e.z));
    const delay = d / C_SOUND, x = panX(e.x, e.y, e.z);
    // At full dread the hold to the end breaks the mountain.
    if (e.type === 'burst' && !split && !W.broken && lastLine(W) > 0.9 && rent?.go(frozen)) W.over = 0;
    if (e.type === 'burst') { for (const h of [...holders]) release(h); continue; }
    if (e.type === 'blast' && e.size > 0.95) split?.start();
    if (e.type === 'blast') flow.feed(e.size * (1 + 0.4 * e.over));
    if (e.type === 'blast') snd.blast(e.size * (1 + 0.2 * e.over), delay, x, 1.5 + 9 * e.size + 6 * e.over);
    else if (e.type === 'bolt') snd.thunder(delay, d, x, e.s);
    else if (e.type === 'land') snd.land(e.e, delay, x);
  }
  snd.update({ tremor: W.tremor * (1 + 0.4 * W.over), heat: W.heat });
  // The village lamps sink and come back in slow waves while the mountain strains.
  const sag = frozen ? 0 : clamp((W.over - 0.12) / 0.4, 0, 1) * 0.8 * (0.5 - 0.5 * Math.cos(W.over * 9.5 * 2 * Math.PI / 2.4));
  power += (1 - sag - power) * (1 - Math.exp(-dt / 0.25));
  return live || shake > 0.01;
}

/* ---------- the plume ---------- */
// The vent feeds the plume: the blast's ash jet, and the crater's steam.
const RS = Math.sqrt(3.5);
function drivePlume(dt) {
  const sdt = Math.min(dt, 1 / 30) * (frozen && !busy(W) ? 0 : 1);
  if (sdt <= 0) return;
  // The strongest feed drives the jet, so a new blast shows over an old one.
  const feed = e => e.s * (1 - e.age / e.dur);
  const ash = W.emitters.filter(e => e.kind === 'ash').sort((a, b) => feed(b) - feed(a))[0];
  // At full dread the strained mountain chokes, and the old column thins away.
  const shut = rent?.shut ? 1 : !split && !W.broken ? lastLine(W) * clamp(W.over / 0.35, 0, 1) : 0;
  plume.choke(shut);
  if (ash && shut < 0.9) {
    const { axis, jet } = ashJet(ash.s, Math.max(0, 1 - ash.age / ash.dur), ash.age, W.wind, ash.over);
    plume.jet(0, VENT, axis, jet);
  } else plume.jet(0, VENT, [0, 1, 0], { radius: 1, length: 0, speed: 0, heat: 0, smoke: 0 });
  // The crater steams; the hold thickens it.
  const pr = W.pressure + 0.8 * W.over;
  plume.jet(1, [VENT[0], VENT[1] - 20, VENT[2]], [0, 1, 0], { radius: 70 + 40 * pr, length: 160, speed: 10 + 40 * pr, heat: 0.5 + 2 * pr, smoke: (0.08 + 0.5 * pr) * timeK });
  split?.drive(plume);
  rent?.drive();
  const v = wx.column();
  plume.blow(v.x, v.z, W.wind);
  plume.step(sdt);
}

/* ---------- frame loop ---------- */
let visible = true, raf = 0, timer = 0, last = 0;
function frame(now) {
  raf = 0;
  if (!visible || !renderer) return;
  if (filmHolds(now)) { schedule(0); return; }
  const slot = filmGap();
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = Math.max(last, now);
  let again = true, lively = true;
  try {
    // An eruption or running lava keeps the toy awake; the 60 s count from its end.
    if (busy(W) || flow.moving || W.gloom > 0.01) lastInput = now;
    const idle = (now - lastInput) / 1000;
    timeK = idle < 60 ? 1 : Math.max(0, 1 - (idle - 60) / 2);
    const live = step(dt);
    drivePlume(dt);
    render(now);
    // The time that Film holds a frame back is not a slow frame.
    D.frame(slot ? Math.max(0, dt - slot) + 1 / 60 : dt);
    frameNo++;
    lively = live || down || keyDown;
    // The cloud drifts and the crater steams at 30 fps until the toy sleeps.
    const drifting = (!frozen && timeK > 0) || flow.moving;
    // The shared deck blends its first frames; draw until it stands still.
    again = filmOwes(lively || drifting) || lively || drifting || (cloudsPick === 'shared' && !deck.settled());
  } finally {
    // A thrown error still leaves the loop able to wake.
    if (!again) snd.rest();
    else schedule(lively || slot ? 0 : Math.max(0, 31 - (performance.now() - now)));
  }
}
// One frame at most is ever pending, so loops never stack.
function schedule(delay) {
  if (raf || timer || !visible || !renderer) return;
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
// A press builds pressure; the release erupts. Pointer and Space share it.
let down = false, pid = null;
const holders = new Set();
function press(who) {
  if (who === 'key') keyDown = true;
  holders.add(who);
  charge(W, true);
  touch();
}
function release(who, erupt = true) {
  if (who === 'key') keyDown = false;
  if (!holders.delete(who)) return;
  if (holders.size) return;
  if (erupt) blast(W, 0.1 + 0.9 * W.pressure, W.over);
  else charge(W, false);
  touch();
}
stage.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !renderer || (e.target !== renderer.domElement && e.target !== stage)) return;
  try { stage.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
  pid = e.pointerId; down = true;
  press('pointer');
});
function end(e) {
  if (!down || (e && e.pointerId !== pid)) return;
  down = false; pid = null;
  // A cancelled gesture lets the pressure go without a blast.
  release('pointer', e.type === 'pointerup');
}
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => stage.addEventListener(t, end));

/* ---------- life cycle ---------- */
whenVisible(stage, on => {
  visible = on;
  if (on) wake();
  else { halt(); snd.hide(); }
});
onReducedChange(on => { frozen = on; W.soft = on; wake(); });
sound.onChange(on => { if (on) touch(); else snd.cancel(); });
new ResizeObserver(() => resize()).observe(stage);

mark('build');
try {
  await setup();
  split = SPLIT?.makeSplit({ S, W, clouds, blast, height, VENT, jolt: v => { shake = Math.max(shake, v); } });
  if (split && globalThis.__volcano) globalThis.__split = split;
  rent = makeBreak({
    renderer, S, W, clouds, rings, camera, old: { plume, flow },
    great() { blast(W, 1, 1); W.blind = frozen ? 0.35 : 1; shake = 2.2; },
    use(p, f) { plume = p; flow = f; LAMPS = lampsOf(); if (globalThis.__volcano) { globalThis.__plume = p; globalThis.__lava = f; } },
  });
  if (globalThis.__volcano) globalThis.__rent = rent;
  built = true;
  pickClouds();
  resize(true);
  // An eruption some time ago: the first frame shows its cloud and last embers.
  blast(W, 0.3);
  for (let i = 0; i < 45 * 30; i++) stepWorld(W, 1 / 30);
  W.events.length = 0; W.rings.length = 0; W.bolts.length = 0;
  // Its ash has drifted off; the embers and the steam stay.
  W.puffs = W.puffs.filter(p => p.kind === 1);
  step(0);
  render(performance.now());
  await renderer.compileAsync(S.scene, camera);
  render(performance.now());
  renderer.getContext().finish();
  renderer.domElement.classList.add('on');
  mark('first-frame');
  wake();
} catch (err) {
  console.error(err);
  fail.removeAttribute('hidden');
  ui.hideControls?.();
}
introDone.catch(() => { }).then(() => { introOver(); redraw(); });
