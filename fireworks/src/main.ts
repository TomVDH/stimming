import { initPage, whenVisible, pixelRatio, onQuality, linFit, reduced, onReducedChange, quality, setQuality, audioKit, sound, stage as mark, pageReady, later } from '../../shared/stim.js';
mark('libs');
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import '../../shared/flashguard-three.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createNoise2D } from 'simplex-noise';
import { intro as playIntro } from '../../shared/intro.js';
import { FLARE } from '../../shared/flare.js';
import { SKY } from '../../shared/sky.js';
import type { SettingRow } from '../../shared/stim.js';
import { moduleRows, readRows } from '../../shared/devrows.js';
import { slowTV } from '../../shared/slowtv.js';
import { texM } from './world/water.ts';
import { applyPlace, buildPlace, places } from './world/places.ts';
import { ISLE, isleAt, isleR } from './world/land.ts';
import { crowdPos, crowdSeed, crowdSpot, CU2, FIRE, FN, makeBargeMat } from './world/festival.ts';
import { placeBarges } from './world/barges.ts';
import { LIGHT, rnd, SCENES } from './util.ts';
import { drawOrder, FX_GROUP, fxChanged, fxTouch, holdEnd, placeBill, placeOrder, setBill, setDist, setOrder, setSmoke, setView, setWater, tileAt } from './ui/yourshow.ts';
import { applyFX } from './ui/dev.ts';
import { setShell, shellIcon, switchPlace } from './ui/bar.ts';
import { type FxBase, type FxMod, type Press, type Uniforms } from './types.ts';
import { FX_ROWS } from './tune.ts';
import { game } from './state.ts';
import { bus, has, loadSfx, SFX_GAIN, smp, stopAll } from './sound/sound.ts';
import { holdFor, setSky, strike } from './sky/weather.ts';
import { chash, CLOUD_F, CLOUD_SIGMA, K2_HAZE, K2_NOISE, K2_SKY, SHEETS } from './sky/sky.ts';
import { engage } from './shells/slowtv.ts';
import { showtime } from './shells/show.ts';
import { SHELL_LIST } from './shells/patterns.ts';
import { launch, overcharge } from './shells/meteors.ts';
import { VIEWS } from './shells/fire.ts';
import { endFinale, startFinale } from './shells/finale.ts';
import { cancel, chargeEnd, chargeStart, ndcOf } from './shells/feel.ts';
import { money } from './shells/bill.ts';
import { makeOrbs } from './post/orbs.ts';
import { makeGrade } from './post/grade.ts';
import { makeFlares } from './post/flares.ts';
import { POST } from './post/chain.ts';
import { makeBloom } from './post/bloom.ts';
import { draw, resize, tick, wake } from './loop.ts';
import { EMBER, G, RAMPS, slot } from './fx/sparks.ts';
import { sslot, WIND } from './fx/smoke.ts';
import { LIGHTS_GLSL, LN, snowAmt, updateLights } from './fx/lights.ts';

export const stage = document.getElementById('stage')!;

game.place = (() => {
  const q = new URLSearchParams(location.search).get('scene');
  if (SCENES.includes(q as string)) return q as string;
  let s: string | null = null;
  try { s = localStorage.getItem('stimming.fireworks.scene'); } catch { /* storage is optional */ }
  return s === 'city' ? 'city' : 'bay';
})();

playIntro({ ready: pageReady(9000) });
mark('build');

export let renderer!: THREE.WebGLRenderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  stage.querySelector<HTMLElement>('.fail')!.hidden = false; mark('first-frame');
  throw err;
}
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
const canvas = renderer.domElement;
stage.prepend(canvas);
// No preventDefault, so the browser never restores the context.
canvas.addEventListener('webglcontextlost', () => {
  lost = true;
  cancelAnimationFrame(game.raf); game.raf = 0;
  stopAll();
  const fail = stage.querySelector<HTMLElement>('.fail');
  if (fail) { fail.textContent = 'The graphics card stopped this toy. Reload the page to try again.'; fail.hidden = false; }
});

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(36, 1, 1, 20000);
camera.position.set(0, 12, 0);
export let lost = false;
export const FX_DEF: Record<string, number> = Object.fromEntries(FX_ROWS.flatMap(([, rows]) => rows.map(r => [r[0], r[2]])));
export const FX: Record<string, number> = { ...FX_DEF };
export const U = {
  uL: { value: Array.from({ length: LN }, () => new THREE.Vector4()) },
  uLC: { value: Array.from({ length: LN }, () => new THREE.Vector3()) },
  uLN: { value: 0 },
  uCool: { value: new THREE.Vector3(0.47, 0.6, 0.83) },
  uHaze: { value: 0.00045 },
  uHazeH: { value: 140 },
  uMist: { value: new THREE.Vector2(0, 30) },
  uTime: { value: 0 },
  // Cloud deck: base, depth, cover, fade; the offset carries the wind.
  // The fade runs from 0 (no deck) to 1, so the deck eases in and out.
  uCloud: { value: new THREE.Vector4(260, 300, 0.52, 0) },
  uCloudO: { value: new THREE.Vector2() },
  // A city's light dome: azimuth, width, strength; then its colour.
  uDome: { value: new THREE.Vector3(0, 1, 0) },
  uDomeC: { value: new THREE.Vector3(1, 0.62, 0.42) },
} as Uniforms;
// The moon: its direction, then its strength; only the island has one.
U.uMoon = { value: new THREE.Vector4(0, 0, -1, 0) };
if (game.place === 'island') { const az = 0.21, el = 0.13; U.uMoon.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el), 1); }
// The island's night is colder and brighter: moonlight on snow.
if (game.place === 'island') U.uCool.value.multiply(new THREE.Vector3(0.95, 1.12, 1.45));
const CLOUD_GLSL = /* glsl */`
uniform vec4 uCloud;
uniform vec2 uCloudO;
// Cloud cover over the ground at xz: 0 is clear, 1 is full.
float cloudD(vec2 xz) {
  float n = k2fbm((xz + uCloudO) * vec2(${CLOUD_F[0]}, ${CLOUD_F[1]}) + vec2(3.7, 1.9));
  return smoothstep(1.0 - uCloud.z, 1.16 - uCloud.z, n);
}
// A column's floor and roof: dense parts hang lower and pile higher.
vec2 cloudCol(float D) { return vec2(uCloud.x + 110.0 * (1.0 - D), uCloud.x + uCloud.y * D); }
// The part of a point's light that comes through the deck to the eye.
float cloudVeil(vec3 P) {
  if (uCloud.w < 0.001 || P.y <= uCloud.x) return 1.0;
  vec3 v = P - cameraPosition;
  if (v.y < 1.0) return 1.0;
  float mid = 0.5 * (uCloud.x + min(P.y, uCloud.x + uCloud.y));
  vec3 X = cameraPosition + v * ((mid - cameraPosition.y) / v.y);
  float D = cloudD(X.xz);
  vec2 c = cloudCol(D);
  return mix(1.0, exp(-D * max(min(P.y, c.y) - c.x, 0.0) * length(v) / v.y * ${CLOUD_SIGMA}), uCloud.w);
}`;
/* ---------- end cloud deck ---------- */
export const HEAD = `${LIGHTS_GLSL}\n${K2_NOISE}\n${CLOUD_GLSL}\n${K2_SKY}\n${K2_HAZE}`;

/* ---------- sky dome ---------- */
const sky = new THREE.Mesh(new THREE.SphereGeometry(15000, 32, 16), new THREE.ShaderMaterial({
  uniforms: U, side: THREE.BackSide, depthWrite: false,
  vertexShader: /* glsl */`varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: /* glsl */`varying vec3 vP; ${HEAD} void main() { gl_FragColor = vec4(k2sky(normalize(vP - cameraPosition)), 1.0); }`,
}));
sky.renderOrder = -1;
scene.add(sky);

// The deck: four stacked sheets; a sheet shows where its column reaches it.
export const CU = {
  uLR: { value: new Array(LN).fill(0) }, uWarm: { value: new THREE.Vector3() }, uGlow: { value: 0.38 },
  // The lit band under the deck: where it starts and ends in z, and how bright.
  uBand: { value: new THREE.Vector4(-3400, -1800, -1500, -400) }, uBandK: { value: 0.006 },
};
const cloudGeo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(30000, 16000).rotateX(Math.PI / 2).translate(0, 0, -7000) as unknown as THREE.InstancedBufferGeometry);
// Top sheet first, so each lower sheet draws over the one above.
cloudGeo.setAttribute('aH', new THREE.InstancedBufferAttribute(new Float32Array(SHEETS), 1));
cloudGeo.instanceCount = SHEETS.length;
export const cloud = new THREE.Mesh(cloudGeo, new THREE.ShaderMaterial({
  uniforms: { ...U, ...CU }, side: THREE.DoubleSide, transparent: true, depthWrite: false,
  // Premultiplied, like the smoke; the alpha channel stays the mirror's land mask.
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: /* glsl */`attribute float aH; varying vec3 vP; varying float vK;
  void main() { vP = position + vec3(0.0, aH, 0.0); vK = aH * 0.01; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: /* glsl */`varying vec3 vP; varying float vK; uniform float uLR[${LN}]; uniform vec3 uWarm; uniform float uGlow; uniform vec4 uBand; uniform float uBandK; ${HEAD}
  void main() {
    vec3 v = vP - cameraPosition;
    if (v.y < 1.0) discard;
    vec3 V = normalize(v);
    float fade = 1.0 - smoothstep(4000.0, 11000.0, length(v.xz));
    float D = cloudD(vP.xz);
    if (D * fade < 0.01) discard;
    vec2 c = cloudCol(D);
    float inside = smoothstep(c.x - 30.0, c.x + 30.0, vP.y) * (1.0 - smoothstep(c.y - 50.0, c.y + 10.0, vP.y));
    // Billows break each sheet into lumps; each sheet has its own.
    vec2 q = (vP.xz + uCloudO) * vec2(0.006, 0.009);
    float b = k2noise(q + vK * 3.1) * 0.5 + k2noise(q * 2.7 - vK * 1.7) * 0.3 + k2noise(q * 7.3 + vK) * 0.2;
    float dens = D * inside * smoothstep(0.35, 0.65, b + 0.3 * D - 0.1);
    float a = (1.0 - exp(-dens * min(75.0 / V.y, 700.0) * ${CLOUD_SIGMA})) * fade * uCloud.w;
    if (a < 0.003) discard;
    vec3 lit = vec3(0.0);
    for (int i = 0; i < ${LN}; i++) {
      if (i >= uLN) break;
      vec3 d = uL[i].xyz - vP;
      float fall = uLR[i] / (1.0 + dot(d, d) / 78400.0);
      // Cloud between this point and the burst shades it.
      float Ly = uL[i].y;
      float dc = Ly < vP.y ? min(vP.y - c.x, vP.y - Ly) : max(min(c.y, Ly) - vP.y, 0.0);
      float sh = exp(-max(dc, 0.0) * D * 0.018);
      // A burst behind the cloud makes its thin parts glow.
      float ph = pow(max(dot(V, normalize(d)), 0.0), 6.0) * (1.0 - a);
      lit += uLC[i] * fall * (0.1 + 0.9 * sh) * (1.0 + 2.0 * ph);
    }
    // The festival's fires, or the city, tint the underside above the shore.
    float shore = smoothstep(uBand.x, uBand.y, vP.z) * (1.0 - smoothstep(uBand.z, uBand.w, vP.z));
    vec3 col = lit * uGlow + uCool * 0.005 + uWarm * uBandK * shore;
    col = mix(col, k2hazeColor(V), k2hazeAmount(vP));
    // Lit air in front of the deck still glows.
    gl_FragColor = vec4((col + burstGlow(V) * 0.3) * a, a);
  }`,
}));
cloud.renderOrder = 0.5;
cloud.frustumCulled = false;
cloud.layers.enable(LIGHT);
scene.add(cloud);

/* ---------- land: beach, hills and the far range ---------- */
// A height field behind a wandering waterline; normals give the relief.
export const noise = createNoise2D(rnd);

export const FU = {
  uF: { value: Array.from({ length: FN }, (_, i) => new THREE.Vector4(0, -1e5, 0, i * 1.37)) },
  uFireCol: { value: new THREE.Vector3(...FIRE) },
  uPace: { value: 1 },
};

// The land's height on a regular grid; shaders march it for shadows.
export const HB = game.place === 'island' ? { x0: -900, z0: -1800, w: 2100, d: 1100, nx: 512, nz: 256 } : { x0: -4500, z0: -3400, w: 9000, d: 2000, nx: 768, nz: 192 };
// One uniform set serves the full land and its cheap mirror copy.
export const LU = { ...U, ...FU, tHeight: { value: null as unknown as THREE.DataTexture }, uHB: { value: new THREE.Vector4(HB.x0, HB.z0, 1 / HB.w, 1 / HB.d) } };

export const dotMat = new THREE.ShaderMaterial({
  uniforms: { ...U, ...FU, uDpr: { value: 1 }, uBrown: { value: new THREE.Vector2(-1, 0) } },
  transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: /* glsl */`attribute vec3 aCol; attribute vec4 aK; attribute float aStr; uniform float uDpr; uniform float uTime; uniform float uPace;
  // A brown-out: string index and how far it dims.
  uniform vec2 uBrown;
  varying vec3 vCol; varying float vFire; varying vec3 vP;
  void main() {
    vP = position;
    vFire = aK.z < 0.0 ? 1.0 : 0.0;
    float t = uTime;
    // Fires flicker; party strings and phones twinkle a little.
    float f = aK.z < 0.0
      ? 0.8 + 0.2 * (sin(t * 7.3 - aK.z * 11.0) * 0.5 + sin(t * 13.1 - aK.z * 5.0) * 0.3 + sin(t * 23.7 - aK.z * 3.0) * 0.2) * uPace
      : 1.0 - aK.z * uPace * (0.5 + 0.5 * sin(t * (1.5 + fract(aK.w) * 3.0) + aK.w));
    if (abs(aStr - uBrown.x) < 0.5) f *= 1.0 - uBrown.y;
    vCol = aCol * aK.x * f;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aK.y * uDpr;
  }`,
  fragmentShader: /* glsl */`varying vec3 vCol; varying float vFire; varying vec3 vP; ${HEAD}
  void main() {
    vec2 q = gl_PointCoord - 0.5;
    // Flames stand taller than they are wide.
    float a = vFire > 0.5 ? exp(-(q.x * q.x * 40.0 + q.y * q.y * 9.0)) : exp(-dot(q, q) * 18.0);
    // Lamps above the cloud base, such as the ski runs, sit behind the deck.
    gl_FragColor = vec4(vCol * 1.7 * a * (1.0 - k2hazeAmount(vP) * 0.6) * cloudVeil(vP), 0.0);
  }`,
});

export const bargeMat = makeBargeMat(false);
const bargeHullMat = makeBargeMat(true);
bargeHullMat.uniforms.uBob.value = reduced() ? 0 : 1;

places[game.place] = buildPlace(game.place);
scene.add(places[game.place].group);
applyPlace(game.place);
/* ---------- end places ---------- */

/* ---------- snowfall (island) ---------- */
// Flakes drift down near the camera; burst light catches each one.
if (game.place === 'island') {
  const N = 6000, P = new Float32Array(N * 3), A = new Float32Array(N);
  for (let i = 0; i < N; i++) { P[i * 3] = (rnd() - 0.5) * 900; P[i * 3 + 1] = rnd() * 220; P[i * 3 + 2] = -30 - rnd() * 700; A[i] = rnd(); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('aS', new THREE.BufferAttribute(A, 1));
  const flakes = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { ...U, uDpr: dotMat.uniforms.uDpr, uSnow: snowAmt },
    transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: /* glsl */`attribute float aS; uniform float uDpr; uniform float uTime; uniform float uSnow; varying vec3 vCol; varying vec3 vP; ${LIGHTS_GLSL}
    uniform vec3 uCool;
    void main() {
      // Each flake falls at its own pace, sways, and drifts on a light wind.
      vec3 p = position;
      p.y = mod(p.y - uTime * (0.9 + aS * 0.9), 220.0);
      p.x = mod(p.x + 450.0 + uTime * 1.4 + sin(uTime * 0.7 + aS * 40.0) * 1.5, 900.0) - 450.0;
      vP = p;
      float d = length(p - cameraPosition);
      // Fewer flakes fall as the cloud thins; none under a clear sky.
      float on = step(aS, uSnow);
      vCol = (uCool * 0.05 + burstLit(p, 420.0) * 0.16) * on;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      gl_PointSize = on * clamp(320.0 / d, 1.2, 5.0) * uDpr;
    }`,
    fragmentShader: /* glsl */`varying vec3 vCol; varying vec3 vP;
    void main() { vec2 q = gl_PointCoord - 0.5; gl_FragColor = vec4(vCol * exp(-dot(q, q) * 16.0), 0.0); }`,
  }));
  flakes.frustumCulled = false;
  scene.add(flakes);
}
/* ---------- end snowfall ---------- */

/* ---------- barges ---------- */
// Seven small firing floats at anchor, a little in front of where the shells burst.
// They carry no lamps; bursts and their own muzzle flashes light them.
// The Distance setting moves the line; every shell leaves from the nearest one.
export const BARGE_X = (game.place === 'island' ? [-260, 560] : [-1050, -700, -350, 0, 350, 700, 1050]).map(x => x + (rnd() - 0.5) * 80);
export const barges = new THREE.Group();
{
  const parts: THREE.BufferGeometry[] = [];
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) => parts.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  for (const bx of BARGE_X) {
    // The hull: the bottom is 2 m shorter at each end, so bow and stern rake.
    const h = new THREE.BoxGeometry(26, 1.4, 9);
    const hp = h.attributes.position;
    for (let i = 0; i < hp.count; i++) if (hp.getY(i) < 0 && Math.abs(hp.getX(i)) > 12) hp.setX(i, Math.sign(hp.getX(i)) * 11);
    h.computeVertexNormals();
    parts.push(h.translate(bx, 0.3, 0));
    // Bulwarks along both long sides.
    for (const s of [-1, 1]) box(26, 0.5, 0.2, bx, 1.25, s * 4.4);
    // Two mortar racks: a frame and a grid of tubes tilted out over the water.
    const rows = 5 + Math.floor(rnd() * 3);
    for (const [rx, rz] of [[-5, 0.5], [5, -0.5]]) {
      box(6, 0.4, 3, bx + rx, 1.2, rz);
      for (let i = 0; i < rows; i++) for (let j = 0; j < 3; j++) {
        const tube = new THREE.CylinderGeometry(0.16, 0.16, 1.3, 6).translate(0, 0.65, 0).rotateX(-0.14);
        parts.push(tube.translate(bx + rx + ((i + 0.5) / rows - 0.5) * 6, 1.4, rz + (j - 1)));
      }
    }
    // A shed with a pitched roof at one end, a mast and a cross yard.
    const sx = bx + (rnd() < 0.5 ? -1 : 1) * 10.3;
    box(2.4, 2.2, 2.4, sx, 2.1, 0);
    parts.push(new THREE.CylinderGeometry(1.5, 1.5, 2.6, 3).rotateX(-Math.PI / 2).scale(1, 0.5, 1).translate(sx, 3.575, 0));
    parts.push(new THREE.CylinderGeometry(0.12, 0.12, 6, 5).translate(sx, 6.2, 0));
    parts.push(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 4).rotateZ(Math.PI / 2).translate(sx, 8.6, 0));
  }
  const hull = new THREE.Mesh(mergeGeometries(parts), bargeHullMat);
  hull.layers.enable(LIGHT);
  barges.add(hull);
}
scene.add(barges);
// The island's furniture: tiered pines, a cabin, a lighthouse, boulders and ice floes.
// Each part carries its albedo and whether snow settles on it.
if (game.place === 'island') {
  const parts: THREE.BufferGeometry[] = [];
  const part = (g: THREE.BufferGeometry, col: number[], snowy = 1) => {
    const n = g.attributes.position.count;
    g.setAttribute('aC', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => col).flat(), 3));
    g.setAttribute('aS', new THREE.Float32BufferAttribute(new Array(n).fill(snowy), 1));
    parts.push(g.index ? g.toNonIndexed() : g);
  };
  const PINE = [0.018, 0.032, 0.024], BARK = [0.04, 0.025, 0.015], ROCK = [0.04, 0.042, 0.048];
  // Pines: three tiers on a short trunk, thicker in groves.
  for (let k = 0, n = 0; k < 2400 && n < 150; k++) {
    const p = isleAt(rnd() * Math.PI * 2, 0.12 + rnd() * 0.8);
    if (p.y < 4 || p.y > 82 || noise(p.x * 0.012, p.z * 0.012) < -0.15) continue;
    const h = 9 + rnd() * 11, lean = (rnd() - 0.5) * 0.06;
    part(new THREE.CylinderGeometry(0.25, 0.35, h * 0.3, 5).translate(p.x, p.y + h * 0.12, p.z), BARK, 0);
    for (const [r, hh, y] of [[0.32, 0.46, 0.3], [0.24, 0.4, 0.52], [0.15, 0.36, 0.74]]) {
      part(new THREE.ConeGeometry(h * r, h * hh, 9).rotateZ(lean).translate(p.x, p.y + h * y, p.z), PINE);
    }
    n++;
  }
  // The cabin by the fire: log walls, a steep roof and a stone chimney.
  {
    const c = isleAt(1.79, 0.7), yaw = 0.25;
    const at = (g: THREE.BufferGeometry) => g.rotateY(yaw).translate(c.x, c.y, c.z);
    part(at(new THREE.BoxGeometry(8, 4, 6).translate(0, 1.8, 0)), BARK, 0);
    for (const s of [-1, 1]) part(at(new THREE.BoxGeometry(9, 0.35, 4.1).rotateX(s * 0.72).translate(0, 4.9, s * 1.55)), [0.035, 0.03, 0.03]);
    part(at(new THREE.BoxGeometry(0.9, 3, 0.9).translate(2.6, 5.8, -1)), ROCK);
  }
  // The lighthouse on the point: a white tower with a red band.
  {
    const l = isleAt(0.35, 0.93);
    part(new THREE.CylinderGeometry(1.1, 1.6, 9, 14).translate(l.x, l.y + 4.5, l.z), [0.42, 0.42, 0.44], 0);
    part(new THREE.CylinderGeometry(1.32, 1.42, 1.6, 14).translate(l.x, l.y + 6, l.z), [0.32, 0.03, 0.03], 0);
    part(new THREE.CylinderGeometry(1.5, 1.5, 0.5, 14).translate(l.x, l.y + 9.2, l.z), [0.05, 0.05, 0.05]);
    part(new THREE.ConeGeometry(1.3, 1.4, 14).translate(l.x, l.y + 11.8, l.z), [0.3, 0.03, 0.03]);
  }
  // Boulders at the waterline, each with a cap of snow.
  for (let k = 0; k < 46; k++) {
    const a = rnd() * Math.PI * 2, p = isleAt(a, 0.97 + rnd() * 0.07), r = 1.5 + rnd() * 3.5;
    part(new THREE.DodecahedronGeometry(r, 0).scale(1, 0.55 + rnd() * 0.3, 1).rotateY(rnd() * 3).translate(p.x, Math.max(p.y, 0) + r * 0.2, p.z), ROCK);
  }
  // Ice floes: flat, ragged plates afloat round the shore.
  for (let k = 0; k < 60; k++) {
    const a = rnd() * Math.PI * 2, f = 1.04 + Math.pow(rnd(), 1.6) * 0.5, R = isleR(a) * f, r = 2 + rnd() * 8;
    const x = ISLE.x + Math.cos(a) * R, z = ISLE.z + (Math.sin(a) * R) / 1.15;
    const g = new THREE.CylinderGeometry(r, r, 0.5, 7);
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const j = 0.65 + 0.7 * chash(P.getX(i) * 0.3 + k, P.getZ(i) * 0.3); P.setX(i, P.getX(i) * j); P.setZ(i, P.getZ(i) * j); }
    g.computeVertexNormals();
    part(g.rotateY(rnd() * 3).translate(x, 0.12, z), [0.3, 0.32, 0.37]);
  }
  const isleMat = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: /* glsl */`attribute vec3 aC; attribute float aS; varying vec3 vP; varying vec3 vN; varying vec3 vC; varying float vS;
    void main() { vC = aC; vS = aS; vP = (modelMatrix * vec4(position, 1.0)).xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
    fragmentShader: /* glsl */`varying vec3 vP; varying vec3 vN; varying vec3 vC; varying float vS; ${HEAD}
    void main() {
      vec3 N = normalize(vN);
      float snow = vS * smoothstep(0.42, 0.8, N.y);
      vec3 alb = mix(vC, vec3(0.5, 0.53, 0.6), snow), lit = vec3(0.0);
      for (int i = 0; i < ${LN}; i++) {
        if (i >= uLN) break;
        vec3 L = uL[i].xyz - vP;
        float d2 = dot(L, L);
        lit += uLC[i] * uL[i].w * max((dot(N, L * inversesqrt(d2)) + 0.2) / 1.2, 0.0) / (1.0 + d2 / 1.4e6);
      }
      vec3 amb = uCool * 0.006 * (0.4 + 0.6 * N.y) * (1.0 + 6.0 * snow) + vec3(0.62, 0.7, 0.9) * 0.12 * max(dot(N, uMoon.xyz), 0.0) * uMoon.w;
      gl_FragColor = vec4(k2haze(alb * (amb + lit * 1.1), vP), 1.0);
    }`,
  });
  const isle = new THREE.Mesh(mergeGeometries(parts), isleMat);
  isle.layers.enable(LIGHT);
  scene.add(isle);
}
/* ---------- end barges ---------- */

/* ---------- the crowd ---------- */
// Excitement rises with the burst light and falls back over about 9 s.
// It raises phones over the crowd and sets off camera flashes.
export const CROWD_N = game.place === 'island' ? 1 : 420;
for (let i = 0; i < CROWD_N; i++) {
  const p = crowdSpot(game.place);
  crowdPos.push(p.x, p.y, p.z);
  // Threshold for this phone, and a seed.
  crowdSeed.push(0.08 + rnd() * 0.85, rnd());
}
export const crowdGeo = new THREE.BufferGeometry();
crowdGeo.setAttribute('position', new THREE.Float32BufferAttribute(crowdPos, 3));
crowdGeo.setAttribute('aS', new THREE.Float32BufferAttribute(crowdSeed, 2));
export const flashAt = new THREE.Float32BufferAttribute(new Float32Array(CROWD_N).fill(-1e4), 1);
flashAt.setUsage(THREE.DynamicDrawUsage);
crowdGeo.setAttribute('aF', flashAt);
const crowdMat = new THREE.ShaderMaterial({
  uniforms: { ...U, ...CU2, uDpr: dotMat.uniforms.uDpr },
  transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: /* glsl */`attribute vec2 aS; attribute float aF; uniform float uDpr; uniform float uTime; uniform float uCrowd;
  varying vec3 vCol; varying vec3 vP; varying float vFl;
  void main() {
    // A phone goes up once excitement passes its threshold, and comes down after.
    float up = smoothstep(aS.x, aS.x + 0.12, uCrowd);
    vec3 p = position + vec3(0.0, 0.7 * up, 0.0);
    vP = p;
    // A camera flash: a 60 ms white pop, gone in a third of a second.
    float age = uTime - aF;
    float fl = age >= 0.0 && age < 0.33 ? exp(-age / 0.06) : 0.0;
    // A phone LED flash: cool blue-white.
    vCol = vec3(0.5, 0.68, 1.0) * up * 1.0 + vec3(0.72, 0.84, 1.0) * fl * 4.0;
    vFl = fl;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = (up > 0.01 || fl > 0.01) ? (1.8 + 12.0 * fl) * uDpr : 0.0;
  }`,
  fragmentShader: /* glsl */`varying vec3 vCol; varying vec3 vP; varying float vFl; ${HEAD}
  void main() {
    vec2 q = gl_PointCoord - 0.5;
    // A flash is a tiny core with a thin horizontal streak; a phone is a soft dot.
    float k = vFl > 0.01 ? exp(-dot(q, q) * 160.0) + 0.5 * exp(-q.y * q.y * 900.0) * exp(-abs(q.x) * 7.0) : exp(-dot(q, q) * 18.0);
    gl_FragColor = vec4(vCol * k * (1.0 - k2hazeAmount(vP) * 0.6), 0.0);
  }`,
});
const crowdPts = new THREE.Points(crowdGeo, crowdMat);
crowdPts.frustumCulled = false;
crowdPts.layers.enable(LIGHT);
scene.add(crowdPts);
// Now and then one string of lights browns out for a moment.
export const brown = { s: -1, t0: 0, next: 30 + Math.random() * 40 };
export const starGeo = new THREE.InstancedBufferGeometry();
// Three columns, tail (0), middle (1) and head (2), so a trail can bend.
// y runs across the streak.
starGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 0, 1, 0, 1, -1, 0, 1, 1, 0, 2, -1, 0, 2, 1, 0], 3));
starGeo.setIndex([0, 2, 3, 0, 3, 1, 2, 4, 5, 2, 5, 3]);
export const aA = slot('aA'), aB = slot('aB'), aC = slot('aC'), aD = slot('aD');
starGeo.instanceCount = 0;
export const starMat = new THREE.ShaderMaterial({
  uniforms: {
    uTime: U.uTime, uRes: { value: new THREE.Vector2(1, 1) }, uDpr: { value: 1 }, uSteady: { value: reduced() ? 1 : 0 },
    uG: { value: G }, uRamp: { value: RAMPS.map(c => new THREE.Vector3(...c)) }, uEmber: { value: new THREE.Vector3(...EMBER) },
    uCloud: U.uCloud, uCloudO: U.uCloudO,
  },
  transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: /* glsl */`
  attribute vec4 aA, aB, aC, aD;
  uniform float uTime, uDpr, uSteady;
  uniform vec2 uRes;
  uniform vec3 uG, uRamp[9], uEmber;
  varying vec3 vCol, vColT, vLWH;
  varying float vS, vY, vSpark, vSeed;
  ${K2_NOISE}
  ${CLOUD_GLSL}
  // Linear drag, a = G - k v, in closed form: no stored state.
  vec3 starPos(vec3 p0, vec3 v0, float k, float t) {
    vec3 vt = uG / k;
    return p0 + vt * t + (v0 - vt) * (1.0 - exp(-k * t)) / k;
  }
  float hash11(float x) { return fract(sin(x * 12.9898) * 43758.5453); }
  // Fish stars swim off in wriggles a few metres wide.
  vec3 wig(float a, float sd) { return vec3(sin(a * 9.0 + sd), cos(a * 7.0 + sd * 1.3), sin(a * 8.0 + sd * 0.7)) * 3.0 * smoothstep(0.1, 0.4, a); }
  vec3 path(float t) {
    vec3 p = starPos(aA.xyz, aB.xyz, aB.w, t);
    if (abs(aD.x - 4.0) < 0.5) p += wig(t, aD.y);
    return p;
  }
  // Screen position in pixels, and the clip position for output.
  vec2 scr(vec3 p, out vec4 clip) { clip = projectionMatrix * viewMatrix * vec4(p, 1.0); return clip.xy / clip.w * 0.5 * uRes; }
  void main() {
    float age = uTime - aA.w, life = aC.y;
    if (age < 0.0 || age > life) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    float f = age / life, tr = min(aC.z, age);
    // Three points on the true path, so the trail follows the fall.
    vec4 c0, c1, c2;
    vec3 ph = path(age);
    vec2 s0 = scr(path(age - tr), c0), s1 = scr(path(age - tr * 0.5), c1), s2 = scr(ph, c2);
    float L01 = length(s1 - s0), len = L01 + length(s2 - s1);
    // The core is w wide; the quad is wider to hold the head's halo.
    float w = aC.w * uDpr * (1.0 - 0.5 * f), W = w * 2.4;
    int col = int(position.x + 0.5);
    vec4 c = col == 0 ? c0 : col == 1 ? c1 : c2;
    vec2 dir = col == 0 ? s1 - s0 : col == 1 ? s2 - s0 : s2 - s1;
    dir = length(dir) > 1e-3 ? normalize(dir) : vec2(0.0, 1.0);
    float s = col == 0 ? -W : col == 1 ? L01 : len + W;
    vec2 off = vec2(-dir.y, dir.x) * position.y * W + dir * (col == 0 ? -W : col == 2 ? W : 0.0);
    c.xy += off / (0.5 * uRes) * c.w;
    gl_Position = c;
    vS = s; vY = position.y * W; vLWH = vec3(len, w, W); vSeed = aD.y;
    // aD: x kind (1 strobe, 2 willow, 3 comet, 4 fish, 5 glitter), y seed, z second colour + 1, w gain.
    vec3 chem = uRamp[int(aC.x + 0.5)];
    if (aD.z > 0.5) chem = mix(chem, uRamp[int(aD.z - 0.5)], smoothstep(0.4, 0.55, f));
    vec3 col3 = chem * 0.8;
    float b = 1.0 - smoothstep(0.75, 1.0, f);
    if (aD.x < 2.5) {
      // White-hot first, then the chemical colour, then an ember red.
      col3 = mix(vec3(1.0, 0.95, 0.85) * 1.6, chem, smoothstep(0.02, 0.12, f));
      col3 = mix(col3, uEmber * 0.5, smoothstep(0.6, 1.0, f));
    }
    // Strobe stars blink at 12 Hz; reduced motion holds them steady.
    if (abs(aD.x - 1.0) < 0.5) b *= mix(step(0.45, hash11(aD.y + floor(age * 12.0))), 0.7, uSteady);
    if (abs(aD.x - 2.0) < 0.5) b *= 0.85 + 0.15 * hash11(aD.y + floor(age * 30.0));
    if (abs(aD.x - 5.0) < 0.5) b *= mix(0.3 + 1.2 * step(0.6, hash11(aD.y + floor(age * 25.0))), 0.7, uSteady);
    // Stars above the deck shine through it, dimmed by its depth.
    b *= cloudVeil(ph);
    vCol = col3 * 4.0 * aD.w * b;
    // The tail is spent fuel: cooler and redder than the head.
    vColT = mix(vCol, uEmber * 4.0 * aD.w * b * 0.5, 0.55);
    // Willow, comet and glitter tails sparkle; the rest shimmer a little.
    vSpark = (abs(aD.x - 2.0) < 0.5 || abs(aD.x - 3.0) < 0.5 || abs(aD.x - 5.0) < 0.5) ? 0.8 : 0.25;
  }`,
  fragmentShader: /* glsl */`
  varying vec3 vCol, vColT, vLWH;
  varying float vS, vY, vSpark, vSeed;
  void main() {
    float len = vLWH.x, W = vLWH.z;
    // A core thinner than a pixel aliases; widen it and dim it to match.
    float w = max(vLWH.y, 0.8), dim = min(vLWH.y / 0.8, 1.0);
    // Distance from the tail-to-head path: a capsule with round ends.
    float out_ = vS < 0.0 ? -vS : max(vS - len, 0.0);
    float d2 = (out_ * out_ + vY * vY) / (w * w);
    float core = max(exp(-d2 * 1.8) - 0.01, 0.0);
    // Brightness falls off exponentially from the head down the trail.
    float u = clamp(vS / max(len, 1.0), 0.0, 1.0);
    float trail = 0.05 + 0.95 * exp(-3.0 * (1.0 - u));
    // Glints every few pixels along the tail; they move as the star moves.
    float g = step(0.55, fract(sin(floor(vS / 3.0) * 12.9898 + vSeed) * 43758.5453));
    float sp = mix(1.0, 0.4 + 1.4 * g, vSpark * (1.0 - u));
    // The head carries a soft halo, wider than the core.
    float dh2 = ((vS - len) * (vS - len) + vY * vY) / (W * W);
    float halo = 0.22 * exp(-dh2 * 3.0);
    vec3 c = mix(vColT, vCol, u) * core * trail * sp + vCol * halo;
    gl_FragColor = vec4(c * dim, 0.0);
  }`,
});
const stars = new THREE.Mesh(starGeo, starMat);
stars.frustumCulled = false;
stars.layers.enable(LIGHT);
scene.add(stars);
export const smokeGeo = new THREE.InstancedBufferGeometry();
smokeGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
smokeGeo.setIndex([0, 1, 2, 0, 2, 3]);
export const sA = sslot('sA'), sB = sslot('sB'), sC = sslot('sC');
smokeGeo.instanceCount = 0;
export const SU = { uSmokeK: { value: 1 }, uWind: { value: WIND }, uDrift: { value: reduced() ? 0.5 : 1 } };
const smokeMat = new THREE.ShaderMaterial({
  uniforms: { ...U, ...SU },
  transparent: true, depthWrite: false,
  // Premultiplied smoke; the alpha channel stays the mirror's land mask.
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: /* glsl */`
  attribute vec4 sA, sB, sC;
  uniform float uTime, uDrift;
  uniform vec3 uWind;
  varying vec2 vUv;
  varying vec3 vP;
  varying float vHaze;
  varying float vA, vSeed, vAge, vS;
  ${HEAD}
  void main() {
    // sA: birth point, birth time. sB: push, start size. sC: growth, life, seed, density.
    float age = uTime - sA.w, life = sC.y;
    if (age < 0.0 || age > life) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    float ad = age * uDrift;
    // The puff slows from the burst's push, then rides the wind.
    // Higher air moves faster, so the cloud shears as it drifts.
    vec3 c = sA.xyz + sB.xyz * (1.0 - exp(-ad * 2.0)) / 2.0 + uWind * ad * (0.6 + 0.002 * sA.y);
    // Diffusion: the puff spreads like the square root of time, plus a slow creep.
    float size = sB.w * sqrt(1.0 + ad / 2.5) + sC.x * ad;
    // Over many seconds it leans a little long and wide; its seed sets when and how far.
    float st = smoothstep(3.0 + 4.0 * fract(sC.z * 3.1), 30.0, ad);
    st = st * st * (3.0 - 2.0 * st);
    float ang = mix((sC.z - 0.5) * 1.2, (sC.z - 0.5) * 0.3, smoothstep(0.0, 20.0, ad));
    // The quad has room round the puff, so the warp below never clips.
    vec2 corner = position.xy * size * 1.3 * vec2(1.0 + (0.5 + 0.7 * fract(sC.z * 7.3)) * st, 1.0 + 0.15 * st);
    vec4 mv = viewMatrix * vec4(c, 1.0);
    vec2 off = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * corner;
    mv.xy += off;
    // World position of this corner, for per-pixel light.
    vP = c + vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * off.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * off.y;
    gl_Position = projectionMatrix * mv;
    vUv = position.xy; vSeed = sC.z; vAge = ad; vS = st;
    // Dissipation: the same smoke over a larger area grows thinner.
    float dil = pow(sB.w / size, 0.7);
    vA = sC.w * smoothstep(0.0, 1.2, age) * dil * (1.0 - smoothstep(life * 0.4, life, age));
    vHaze = 1.0 - k2hazeAmount(c) * 0.7;
    vA *= cloudVeil(c);
  }`,
  fragmentShader: /* glsl */`
  uniform float uSmokeK;
  uniform vec3 uCool;
  varying vec2 vUv;
  varying vec3 vP;
  varying float vHaze;
  varying float vA, vSeed, vAge, vS;
  ${K2_NOISE}
  ${LIGHTS_GLSL}
  void main() {
    vec2 uv = vUv * 1.3;
    // Shear: the top of the wisp runs ahead on the wind; a slow meander bends it.
    uv.x -= uv.y * 0.12 * vS;
    uv.y += sin(uv.x * 1.7 + vSeed * 6.0 + vAge * 0.08) * 0.06 * vS;
    // A noise warp frays the outline, so no puff keeps a clean ellipse.
    vec2 w = vec2(k2noise(uv * 1.1 + vSeed * 13.0 + vAge * 0.03), k2noise(uv * 1.1 + vSeed * 7.0 - vAge * 0.02)) - 0.5;
    uv += w * (0.35 + 0.15 * vS);
    // The strands lean level only a little as they age.
    vec2 p = vec2(uv.x * (1.3 - 0.15 * vS), uv.y * (1.3 + 0.25 * vS)) + vec2(vSeed * 17.0, vSeed * 9.0) + vec2(vAge * 0.04, -vAge * 0.01);
    float n = k2noise(p * 2.0) * 0.6 + k2noise(p * 4.3 + 3.0) * 0.3 + k2noise(p * 9.1 + 7.0) * 0.1;
    float edge = smoothstep(1.05, 0.2, length(uv)) * smoothstep(1.0, 0.85, length(vUv));
    float d = edge * smoothstep(0.25, 0.85, n) * vA * uSmokeK;
    if (d < 0.002) discard;
    // Relief from the density slope: a normal in the billboard's plane.
    vec2 g = vec2(dFdx(n), dFdy(n)) / max(length(fwidth(vUv)), 1e-4);
    vec3 Nb = normalize(vec3(-g * 0.3, 1.0));
    vec3 Rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 Up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 Bk = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
    vec3 N = normalize(Rt * Nb.x + Up * Nb.y + Bk * Nb.z);
    vec3 V = normalize(vP - cameraPosition), lit = vec3(0.0);
    for (int i = 0; i < ${LN}; i++) {
      if (i >= uLN) break;
      vec3 L = uL[i].xyz - vP;
      float d2 = dot(L, L);
      L *= inversesqrt(d2);
      // A tight reach, so a burst lights only the near part of a long wisp.
      float fall = uL[i].w / (1.0 + d2 / 28900.0);
      // Sides that face the burst catch it; dense cores shade themselves.
      float lam = (0.25 + 0.75 * max(dot(N, L), 0.0)) * (1.0 - 0.35 * d);
      // A burst behind the smoke makes its thin edges glow.
      float ph = pow(max(dot(V, L), 0.0), 4.0) * (0.5 + 1.5 * (1.0 - d));
      lit += uLC[i] * fall * (lam + 1.4 * ph);
    }
    vec3 col = (lit * 0.75 + uCool * 0.004) * vHaze;
    gl_FragColor = vec4(col * d, d * 0.55);
  }`,
});
const smoke = new THREE.Mesh(smokeGeo, smokeMat);
smoke.frustumCulled = false;
// Smoke draws over the beach lights and under the stars.
smoke.renderOrder = 1;
stars.renderOrder = 2;
smoke.layers.enable(LIGHT);
scene.add(smoke);
/* ---------- end smoke ---------- */

/* ---------- sound: light first, the boom after ---------- */
// Every voice runs on the audio clock, delayed by distance / 343 m/s.
// Each scheduled node is kept, so mute and a hidden tab stop them all.
export const kit = audioKit({ keys: new Set([' ']) });
later(loadSfx);
sound.onChange(on => { if (!on) stopAll(); });
/* ---------- end sound ---------- */

/* ---------- water ---------- */
// Mirror: a camera under y = 0 sees only the LIGHT layer.
export const mirrorCam = new THREE.PerspectiveCamera();
mirrorCam.layers.set(LIGHT);
export const mirrorRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
export const water = new THREE.Mesh(new THREE.PlaneGeometry(20000, 12000).rotateX(-Math.PI / 2).translate(0, 0, -5990), new THREE.ShaderMaterial({
  uniforms: { ...U, tMirror: { value: mirrorRT.texture }, uTexM: { value: texM }, uRipple: { value: 1 }, uGlit: { value: 1.3 } },
  vertexShader: /* glsl */`uniform mat4 uTexM; varying vec3 vP; varying vec4 vM;
  void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; vM = uTexM * vec4(vP, 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: /* glsl */`uniform sampler2D tMirror; uniform float uRipple; uniform float uTime; uniform float uGlit; varying vec3 vP; varying vec4 vM; ${HEAD}
  void main() {
    vec3 v = normalize(vP - cameraPosition);
    float dist = length(vP.xz - cameraPosition.xz);
    // A long swell, a chop and a fine ripple, stretched across the view.
    // The waves move only while the loop runs.
    float t = uTime * 0.6;
    vec2 p = vP.xz;
    float w1 = k2noise(p * vec2(0.02, 0.06) + vec2(t * 0.15, t * 0.4));
    float w2 = k2noise(p * vec2(0.07, 0.2) + vec2(-t * 0.3, t * 0.9) + 5.0);
    float w3 = k2noise(p * vec2(0.25, 0.6) + vec2(t * 0.8, -t * 1.3) + 11.0);
    float n = (w1 - 0.5) + 0.5 * (w2 - 0.5) + 0.25 * (w3 - 0.5);
    // Near water bends the mirror more on screen than far water.
    float near = 1.0 / (1.0 + dist / 300.0), far = smoothstep(120.0, 1400.0, dist);
    vec3 nrm = normalize(vec3(n * 0.08 * uRipple, 1.0, n * 0.05 * uRipple));
    vec3 r = reflect(v, nrm);
    float fres = 0.02 + 0.98 * pow(1.0 - max(dot(-v, nrm), 0.0), 5.0);
    // Wave rows: world waves up close; far off, rows a few pixels high, so they never alias.
    float span = 6.0 + dist * 0.05;
    float rA = k2noise(vec2(p.x / span + t * 0.1, gl_FragCoord.y * 0.32 + t * 1.6));
    float rB = k2noise(vec2(p.x / (span * 0.4) - t * 0.2, gl_FragCoord.y * 0.85 - t * 2.4) + 9.0);
    float slope = mix((w2 - 0.5) * 1.4 + (w3 - 0.5) * 0.9, (rA - 0.5) * 1.5 + (rB - 0.5) * 0.9, far);
    float side = mix(w3 - 0.5, rB - 0.5, far);
    vec2 uv0 = vM.xy / vM.w;
    // The calm image: a small wobble, stretched where the view grazes.
    vec2 uvC = uv0 + vec2(side * 0.008, slope * 0.016) * uRipple * (0.4 + near);
    float len = (0.0015 + 0.005 * far) * uRipple;
    vec4 m = vec4(0.0);
    float ws = 0.0;
    for (int i = -3; i <= 3; i++) {
      float fi = float(i), w = exp(-fi * fi / 4.5);
      m += texture2D(tMirror, uvC + vec2(0.0, fi * len)) * w;
      ws += w;
    }
    m /= ws;
    // Glitter: for each burst, the wave tilt that bounces it into the eye,
    // weighed by how likely that tilt is; this draws a column under every light.
    // Slopes spread 0.06 across the view and 0.16 along it, so the columns run tall.
    vec3 glit = vec3(0.0), sheen = vec3(0.0), E = -v;
    for (int i = 0; i < ${LN}; i++) {
      if (i >= uLN) break;
      vec3 H = normalize(normalize(uL[i].xyz - vP) + E);
      float tx = H.x / H.y, tz = H.z / H.y;
      // A soft power keeps the column while the stars burn, not just at the flash.
      glit += uLC[i] * sqrt(uL[i].w) * exp(-(tx * tx / 0.0036 + tz * tz / 0.0256));
      sheen += uLC[i] * sqrt(uL[i].w) * exp(-(tx * tx / 0.05 + tz * tz / 0.2));
    }
    // The moon lays a glade the same way: a long column of glints.
    if (uMoon.w > 0.0) {
      vec3 H = normalize(uMoon.xyz + E);
      float tx = H.x / H.y, tz = H.z / H.y;
      glit += vec3(0.62, 0.7, 0.9) * 0.35 * uMoon.w * exp(-(tx * tx / 0.0016 + tz * tz / 0.02));
    }
    // The wave rows switch each patch on and off, so the column breaks into dashes.
    float sparkle = smoothstep(0.5, 0.8, mix(w3, rB, far)) * smoothstep(0.3, 0.6, mix(w2, rA, far));
    m.rgb = m.rgb * mix(0.9, 0.5, far);
    m.rgb += glit * sparkle * uGlit * (0.4 + 1.6 * far);
    m.rgb += sheen * 0.06 * (0.5 + 0.5 * far);
    vec3 skyR = k2sky(r) * (1.0 - clamp(m.a, 0.0, 1.0));
    vec3 c = vec3(0.0004, 0.0006, 0.001) + (skyR + m.rgb * 1.4) * fres;
    gl_FragColor = vec4(k2haze(c, vP), 1.0);
  }`,
}));
scene.add(water);
export const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2 });
export const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
export const orbPass = makeOrbs();
composer.addPass(orbPass);
export const flarePass = makeFlares();
composer.addPass(flarePass);
export const bloomPass = makeBloom(renderer, ...POST.bloom);
composer.addPass(bloomPass);
export const grade = makeGrade(POST);
composer.addPass(grade);
composer.addPass(new OutputPass());

/* ---------- launch ---------- */
const saved = (k: string) => { try { return localStorage.getItem(`stimming.fireworks.${k}`); } catch { return null; } };
export const save = (k: string, val: string | number) => { try { localStorage.setItem(`stimming.fireworks.${k}`, String(val)); } catch { /* storage is optional */ } };
export const opts: { shell: string; dist: number; smoke: string; sky: string; view: string } = { view: (saved('view') as string) in VIEWS ? saved('view') as string : 'bay', shell: SHELL_LIST.some(([id]) => id === saved('shell')) ? saved('shell') as string : 'mix', dist: saved('dist') != null ? +(saved('dist') as string) : 0.5, smoke: saved('smoke') === 'thick' ? 'thick' : 'thin', sky: ['clear', 'cloud'].includes(saved('weather') as string) ? saved('weather') as string : 'drift' };
// The view eases over 1.2 s; viewHf is the eased horizon before the portrait shift.
game.viewFrom = { ...VIEWS[opts.view] };
game.viewTo = opts.view;
game.viewHf = VIEWS[opts.view].hf;
camera.position.set(0, VIEWS[opts.view].y, VIEWS[opts.view].z);
export const ray = new THREE.Raycaster(), ndcV = new THREE.Vector2();
export const billEl = document.createElement('button');
billEl.type = 'button';
billEl.className = 'bill';
billEl.title = 'Tear up the bill';
billEl.hidden = true;
stage.append(billEl);
game.spent = +(saved('spent') || 0);
game.shown = game.spent;
billEl.textContent = money(game.spent);
billEl.addEventListener('click', () => { game.spent = game.shown = 0; save('spent', 0); billEl.textContent = money(0); });
export const finaleLevel = () => (game.finale ? Math.min(1, (performance.now() - game.finale.t0) / 6000) : 0);
export const tv = slowTV({
  toy: 'fireworks',
  armOnInput: true,
  // The stopped loop restarts for the calm show.
  onCalm: () => { if (!game.raf && !lost && visible && !document.hidden) game.raf = requestAnimationFrame(tick); },
});
addEventListener('pointerdown', engage, { capture: true });
addEventListener('keydown', engage, { capture: true });

// A page that loads hidden may get no visibility event before input.
export let visible = !document.hidden;

/* Frame loop: full rate in a show, 30 fps while fires flicker, then sleep. */
// QA can shorten the sleep with ?sleep=<ms>.
export const SLEEP = +(new URLSearchParams(location.search).get('sleep') as string) || 60000;
game.lastInput = performance.now();
game.pace = reduced() ? 0 : 1;
whenVisible(stage, vis => {
  visible = vis;
  // A hidden tab cancels pending sounds; the show resumes silent.
  if (!vis) { cancelAnimationFrame(game.raf); game.raf = 0; game.lastT = 0; game.finale = null; stopAll(); return; }
  draw();
  wake();
});
new ResizeObserver(() => resize()).observe(stage);
onQuality(() => resize());
onReducedChange(on => { bargeHullMat.uniforms.uBob.value = on ? 0 : 1; starMat.uniforms.uSteady.value = on ? 1 : 0; SU.uDrift.value = on ? 0.5 : 1; wake(); });

export const buzz = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* not allowed */ } };
stage.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  stage.setPointerCapture(e.pointerId);
  game.press = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), ndc: ndcOf(e), charge: 0, seed: null, moved: false } as Press;
  chargeStart();
  wake();
});
stage.addEventListener('pointermove', e => {
  if (!game.press || e.pointerId !== game.press.id) return;
  // After 8 px of travel the seed follows the pointer.
  if (!game.press.moved && Math.hypot(e.clientX - game.press.x, e.clientY - game.press.y) > 8) game.press.moved = true;
  if (game.press.moved) game.press.ndc = ndcOf(e);
});
stage.addEventListener('pointerup', e => {
  if (!game.press || e.pointerId !== game.press.id) return;
  const held = (performance.now() - game.press.at) / 1000, ndc = game.press.ndc;
  game.press = null;
  // Held past 6 s, the shell bursts too hard and throws meteors.
  if (held >= 6 && !game.shower) { chargeEnd(true, 2.5); overcharge(ndc); return; }
  // A tap is calibre 1; a hold reaches calibre 2 at 1.5 s.
  const cal = held < 0.26 ? 1 : 1 + Math.min(1, held / 1.5);
  chargeEnd(true, cal);
  launch(ndc, cal);
});
stage.addEventListener('pointercancel', cancel);
stage.addEventListener('lostpointercapture', cancel);
// Space launches a shell at a random point; the arrows step the shell.
// Keys inside a control, a sheet or a field stay with it.
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || (e.target as Partial<Element>).closest?.('input, textarea, select, button, a')) return;
  if (e.code === 'Space') {
    e.preventDefault();
    launch(new THREE.Vector2((rnd() - 0.5) * 1.2, game.horizonNdc + (0.3 + rnd() * 0.55) * (0.92 - game.horizonNdc)), 1 + rnd() * 0.6);
    return;
  }
  if (e.code === 'KeyV' && !e.shiftKey) {
    const ids = Object.keys(VIEWS);
    ui.setting('view')?.set(ids[(ids.indexOf(opts.view) + 1) % ids.length], true);
    return;
  }
  const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (!d) return;
  e.preventDefault();
  const i = SHELL_LIST.findIndex(([id]) => id === opts.shell);
  if (!ui.choice) return;
  ui.choice.set(SHELL_LIST[(i + d + SHELL_LIST.length) % SHELL_LIST.length][0], true);
});

// A place change fades to black, swaps the land in the dark, then fades back.
export const veil = document.createElement('div');
veil.style.cssText = 'position: absolute; inset: 0; z-index: 5; background: #000; opacity: 0; pointer-events: none; transition: opacity 450ms ease;';
stage.append(veil);

/* ---------- your show ---------- */
game.order = String(saved('order') || '').split(',').filter(id => SHELL_LIST.some(([v]) => v === id)).slice(0, 12);
export const orderEl = document.createElement('div');
orderEl.id = 'order'; orderEl.hidden = true;
const orderStyle = document.createElement('style');
orderStyle.textContent = `#order { position: fixed; left: 50%; transform: translateX(-50%); bottom: 64px; z-index: 5; display: flex; align-items: center; gap: 4px; padding: 4px; background: rgba(10,10,14,0.55); border: 1px solid rgba(255,255,255,0.12); border-radius: 8px; backdrop-filter: blur(6px); }
#order[hidden] { display: none; }
#order button { width: 28px; height: 28px; padding: 0; border: 0; border-radius: 6px; background: none; color: rgba(255,255,255,0.7); cursor: pointer; font: 16px/1 sans-serif; }
#order button:hover, #order button:focus-visible { background: rgba(255,255,255,0.14); }
#order svg { width: 100%; height: 100%; display: block; }`;
document.head.append(orderStyle);
document.body.append(orderEl);
// Shift is read at pointerdown, just before the tile's click picks.
let shiftDown = false;
document.addEventListener('pointerdown', e => { shiftDown = e.shiftKey; }, true);
document.addEventListener('pointerdown', e => {
  holdEnd();
  const tile = e.pointerType === 'touch' ? tileAt(e) : null;
  if (tile) game.hold = { x: e.clientX, y: e.clientY, id: tile.dataset.value!, timer: window.setTimeout(() => { if (game.hold) setOrder([...game.order, game.hold.id]); game.hold = null; }, 500) };
});
document.addEventListener('pointermove', e => { if (game.hold && Math.hypot(e.clientX - game.hold.x, e.clientY - game.hold.y) >= 8) holdEnd(); });
document.addEventListener('pointerup', holdEnd);
document.addEventListener('pointercancel', holdEnd);
const FX_MODS: FxMod[] = ([
  { mod: 'flare', map: { streak: 'flare', len: 'flareLength', thin: 'flareThin', warmth: 'flareWarmth', ghost: 'ghosts', spread: 'ghostSpread' },
    range: { streak: [0, 3, 0.01], len: [0.02, 1.5, 0.01], thin: [20, 600, 1], ghost: [0, 3, 0.01] } },
  { mod: 'glow', map: { threshold: 'bloomThreshold', strength: 'bloom' }, range: { threshold: [0, 4, 0.01], strength: [0, 3, 0.01] } },
  { mod: 'grade', map: { vig: 'vignette', grain: 'grain' }, range: { grain: [0, 0.12, 0.001] } },
  { mod: 'clouds', map: { base: 'cloudBase' }, range: { base: [120, 600, 5] } },
  { mod: 'sky', map: { hazeD: 'haze' }, scale: { hazeD: 0.001 }, range: { hazeD: [0, 0.002, 0.00001] } },
] as FxBase[]).map(m => ({ ...m, vals: {} }));
const FX_MAPPED = new Set(FX_MODS.flatMap(m => Object.values(m.map)));
const fxModRows = FX_MODS.flatMap(m => {
  for (const [k, f] of Object.entries(m.map)) m.vals[k] = FX[f] * (m.scale?.[k] ?? 1);
  return moduleRows(m.mod, m.vals, (k, v) => { FX[m.map[k]] = v / (m.scale?.[k] ?? 1); fxTouch(m.map[k]); }, { only: Object.keys(m.map), range: m.range });
}) as SettingRow[];
const fxToyRows: SettingRow[] = FX_ROWS.flatMap(([name, rows]) => rows.filter(r => !FX_MAPPED.has(r[0])).map(([k, label, def, min, max, step]): SettingRow => (
  { type: 'slider', id: `fx.${k}`, group: FX_GROUP[name] ?? name, label, min, max, step, value: def, persist: true, onInput: v => { FX[k] = v; fxTouch(k); } })));
const devTakes = Object.keys(SFX_GAIN).map((n): SettingRow => ({ type: 'button', id: `take.${n}`, group: 'Sounds', label: n, text: 'Play', onClick: () => {
  // A take plays dry, straight to the output.
  const ac = kit.wake();
  if (ac && kit.out) { bus(ac); if (has(n)) smp(ac, n, ac.currentTime + 0.02, kit.out, 0.6); }
} }));
const devActs: SettingRow[] = [
  { type: 'button', id: 'devFire', group: 'Actions', label: 'Shell', text: 'Fire', onClick: () => launch(new THREE.Vector2((rnd() - 0.5) * 1.2, game.horizonNdc + (0.3 + rnd() * 0.55) * (0.92 - game.horizonNdc)), 1 + rnd() * 0.6) },
  { type: 'button', id: 'devTear', group: 'Actions', label: 'Meteors', text: 'Fire', onClick: () => { if (!game.shower) overcharge(new THREE.Vector2((rnd() - 0.5) * 0.6, game.horizonNdc + 0.6 * (0.92 - game.horizonNdc))); } },
  { type: 'button', id: 'devBolt', group: 'Actions', label: 'Bolt', text: 'Strike', onClick: () => { strike(); wake(); } },
  { type: 'button', id: 'devCopy', group: 'Actions', label: 'Values', text: 'Copy', onClick: () => navigator.clipboard?.writeText(JSON.stringify(fxChanged(), null, 2)) },
  { type: 'button', id: 'devReset', group: 'Actions', label: 'Look', text: 'Reset', onClick: () => {
    for (const [k] of Object.entries(FX_DEF)) ui.setting(`fx.${k}`)?.set(FX_DEF[k], true);
    for (const m of FX_MODS) for (const [k, f] of Object.entries(m.map)) ui.setting(`${m.mod}.${k}`)?.set(FX_DEF[f] * (m.scale?.[k] ?? 1), true);
    Object.assign(FX, FX_DEF); applyFX(); resize(); updateLights(); draw();
  } },
];
export const ui = initPage({ id: 'fireworks', bar: {
  choice: { label: 'Shell', display: 'tray', ribbon: true, value: opts.shell,
    options: SHELL_LIST.map(([value, label]) => ({ value, label, icon: shellIcon(value), preview: shellIcon(value), size: 0.68 })),
    onPick: v => { setShell(v); if (shiftDown) { shiftDown = false; setOrder([...game.order, v]); } stage.focus({ preventScroll: true }); } },
  slider: { label: 'Distance', min: 0, max: 1, step: 0.01, value: opts.dist, onInput: setDist },
  actions: [{ verb: 'showtime', label: 'Showtime', key: 'S', onPress: () => showtime() },
    { verb: 'finale', label: 'Finale', key: 'F', hold: true, onDown: startFinale, onUp: endFinale }],
  settings: [
    ...(game.place === 'island' ? [] : [{ type: 'choice' as const, id: 'scene', label: 'Place', value: game.place, options: [{ value: 'bay', label: 'The bay' }, { value: 'city', label: 'The city' }], onPick: switchPlace }]),
    { type: 'choice', id: 'view', label: 'View', value: opts.view, options: Object.entries(VIEWS).map(([value, v]) => ({ value, label: v.label })), onPick: setView },
    { type: 'choice', id: 'weather', label: 'Sky', value: opts.sky, options: [{ value: 'drift', label: 'Changing' }, { value: 'clear', label: 'Clear' }, { value: 'cloud', label: 'Cloud' }], onPick: v => { setSky(v); save('weather', v); updateLights(); draw(); } },
    { type: 'choice', id: 'smoke', label: 'Smoke', value: opts.smoke, options: [{ value: 'thin', label: 'Thin' }, { value: 'thick', label: 'Thick' }], onPick: setSmoke },
    { type: 'choice', id: 'water', label: 'Water', value: 'calm', options: [{ value: 'calm', label: 'Calm' }, { value: 'ripple', label: 'Ripple' }], onPick: setWater },
    { type: 'choice', id: 'bill', label: 'Bill', value: saved('bill') === 'on' ? 'on' : 'off', options: [{ value: 'off', label: 'Off' }, { value: 'on', label: 'On' }], onPick: setBill },
  ],
  dev: [...devActs, ...fxToyRows, ...fxModRows, ...tv.devRows(), ...devTakes],
  quality: true,
  keys: [['click', 'launch a shell'], ['hold', 'launch a bigger shell'], ['space', 'launch a random shell'], ['← →', 'select the next shell'], ['v', 'change the view'], ['hold F', 'build a finale'], ['shift-click a shell', 'add it to your show']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['click', 'Launch a shell'], ['hold', 'Launch a bigger shell'], ['drag', 'Move the launch point'],
    ['space', 'Launch a random shell'], ['← →', 'Select the next shell'], ['S', 'Start Showtime'], ['V', 'Change the view'],
    ['hold F', 'Build a finale; let go for the closing crown'],
    ['shift-click a shell', 'Add it to your show; Showtime plays it'], ['long press a shell', 'Add it to your show']],
} });
placeBill();
ui.onCover(placeBill);
placeOrder();
ui.onCover(placeOrder);
drawOrder();
placeBarges();
SU.uSmokeK.value = opts.smoke === 'thick' ? 1.15 : 0.75;
export const wx = { w: 0, from: 0, to: 0, p: 0, dur: 0, next: performance.now() + holdFor(0), last: 0 };
billEl.hidden = saved('bill') !== 'on';
setSky(opts.sky);
/* ---------- end weather ---------- */

/* ---------- ready ---------- */
// The intro holds until shaders compile and the first frame draws.
resize();
renderer.compileAsync(scene, camera).then(() => {
  draw();
  canvas.classList.add('on');
  mark('first-frame');
  wake();
}, () => { canvas.classList.add('on'); mark('first-frame'); });

/* ---------- dev look ---------- */
// The Dev sheet (?dev) edits the look; saved rows load here.
export const COOL = U.uCool.value.clone();
applyFX();
// Saved rows restore into the look values.
for (const [k] of Object.entries(FX_DEF)) { const h = ui.setting(`fx.${k}`); if (h) FX[k] = Number(h.value); }
for (const m of FX_MODS) { readRows(ui, m.mod, m.vals); for (const [k, f] of Object.entries(m.map)) FX[f] = m.vals[k] / (m.scale?.[k] ?? 1); }
applyFX();
/* ---------- end dev look ---------- */
