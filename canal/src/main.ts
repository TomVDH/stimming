import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import '../../shared/flashguard-three.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { initPage, whenVisible, pixelRatio, onQuality, linFit, reduced, onReducedChange, quality, audioKit } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';

type Pt = [number, number];
type V3 = [number, number, number];
type Rgb = [number, number, number];
type Poly = Pt[];
type OsmData = {
  q: number; heading: number;
  ct: { z0: number; dz: number; x: number[]; h: number[] };
  b: [number, number, number, number, number[]][];
  l: [number, number[]][];
  r: [number, number, string, number[]][];
  poi: [string, string, number, number][];
  w: [number, number[]][];
  hedge: number[][]; trees: number[]; tr: number[][];
  rail: [number, number, number[]][];
  mw: [number, number, number[]][];
};
type Box = { A: number; o: Pt; u: Pt; v: Pt; lu: number; lv: number };
type Building = { t: number; lv: number; h: number; rs: number; ps: Poly; c: Pt; A: number; skip?: boolean };
type Poi = { k: string; name: string; x: number; z: number };
type Place = { T: number[]; d: number[]; el: number[]; az: number[] };
type LegacyExt = { clipCullDistance: boolean; multiDraw: boolean; derivatives?: boolean };
type Pose = { p: THREE.Vector3; t: THREE.Vector3; fov: number; near: number; exp: number };
type Mix = { ac: AudioContext; bus: GainNode; verb: ConvolverNode; hissG: GainNode; windG: GainNode; bellEnd: number };
type Square = { V: Pt; U: Pt; C: Pt };
type Church = { c: Pt; U: Pt; Wd: number; L: number; tc: Pt };
type Bulb = { x: number; y: number; z: number; col: Rgb; ph: number; kind: number };
type Lamp = { x: number; z: number; y: number; led?: boolean; mark: number; col?: Rgb; reach?: number };
const stage = document.getElementById('stage')!;
// The weather chips and Dusk drive the look; set() binds once the scene exists.
const act: { weather(v: string): void; dusk(v: number): void; letterbox(on: boolean): void; view(v: string): void; boat(): void } = { weather() {}, dusk() {}, letterbox() {}, view() {}, boat() {} };
const QS = new URLSearchParams(location.search);
// Weather and Dusk persist under stimming.canal.<key>; storage may be blocked.
const saved = <T extends string | number>(k: string, d: T): string | T => { try { return localStorage.getItem(`stimming.canal.${k}`) ?? d; } catch (e) { return d; } };
const save = (k: string, v: unknown) => { try { localStorage.setItem(`stimming.canal.${k}`, String(v)); } catch (e) { /* no storage */ } };
// Wall-clock seconds since load.
const T0 = performance.now();
const nowS = () => (performance.now() - T0) / 1000;
const ui = initPage({ id: 'canal', bar: {
  choice: { label: 'Weather', value: saved('weather', 'dry'), options: [
    { value: 'dry', label: 'Dry' }, { value: 'drizzle', label: 'Drizzle' },
    { value: 'rain', label: 'Rain' }, { value: 'downpour', label: 'Downpour' },
  ], onPick: v => { save('weather', v); act.weather(v); } },
  slider: { label: 'Dusk', min: 0, max: 1, step: 0.01, value: QS.has('dusk') ? +QS.get('dusk')! : +saved('dusk', 0.35), onInput: v => { save('dusk', v); act.dusk(v); } },
  settings: [
    { type: 'toggle', id: 'letterbox', label: 'Letterbox', value: false, persist: true, onToggle: on => act.letterbox(on) },
  ],
  quality: true,
  actions: [{ verb: 'add', noun: 'Boat', key: ' ', onPress: () => act.boat() }],
  keys: [['click', 'switch a lamp on and off'], ['drag', 'look around'], ['scroll', 'zoom the view'], ['space', 'add a boat']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['click', 'Switch a lamp on and off'], ['drag', 'Look around'], ['scroll', 'Zoom the view'], ['pinch', 'Zoom the view'], ['space', 'Add a boat']],
} });

// Seeded random keeps the street the same on every load.
let seed = 1302;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// The village is Beernem, baked once from OpenStreetMap into beernem.json.
const OSM: OsmData = await fetch('beernem.json').then(r => r.json());
// Points come in quarter metres, each a step from the last.
{
  const credit = document.createElement('a');
  credit.className = 'osm';
  credit.href = 'https://www.openstreetmap.org/copyright';
  credit.target = '_blank';
  credit.rel = 'noopener';
  credit.textContent = 'Beernem · © OpenStreetMap';
  stage.append(credit);
}
const unpack = (a: number[]) => { const o: Pt[] = []; let x = 0, z = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; z += a[i + 1]; o.push([x / OSM.q, z / OSM.q]); } return o; };

let markReady!: () => void;
const sceneReady = new Promise<void>(r => { markReady = r; });
const loaded = new Promise<Event | void>(r => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })));
playIntro({ ready: Promise.all([loaded, document.fonts.ready, sceneReady]) });

let renderer: THREE.WebGLRenderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  stage.querySelector<HTMLElement>('.fail')!.hidden = false; ui.hideControls?.(); markReady();
  throw err;
}
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
const canvas = renderer.domElement;
stage.prepend(canvas);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 9000);
// Layer 1 holds what the water mirrors.
const LIGHT = 1;
// The towpaths sit this high above the water.
const QUAY = 1.0;
// The performance ladder's rung; slow frames raise it, never lower it.
let rung = 0;

/* ---------- lamps ---------- */
// Ten tappable lamps, then fixed lights: frietkot, staminee, station, church, farms, yard.
// Every lit shader reads this one array.
const LN = 19, TAPS = 10;
const U = {
  uLamp: { value: Array.from({ length: LN }, () => new THREE.Vector4()) },
  uLampC: { value: Array.from({ length: LN }, () => new THREE.Vector3()) },
  uZen: { value: new THREE.Vector3() },
  uHor: { value: new THREE.Vector3() },
  uGlowC: { value: new THREE.Vector3() },
  uSun: { value: new THREE.Vector3(-0.25, 0, -1).normalize() },
  uStars: { value: 0 },
  uDusk: { value: 0.35 },
  uWin: { value: new THREE.Vector3() },
  uHaze: { value: 0.0042 },
  uHazeH: { value: 18 },
  uTime: { value: 0 },
  // The church tower brightens while the bells ring.
  uBell: { value: 0 },
  // Wall-clock seconds, for warm-ups and televisions; it runs while the sim sleeps.
  uNow: { value: 0 },
  // A sodium lamp starts dim pink-red.
  uPink: { value: new THREE.Vector3() },
  // The first of the ten canal lamps in the lamp texture.
  uCanal0: { value: 0 },
  // Rain, 0 to 1; it eases toward the chip.
  uRainK: { value: 0 },
  // Sodium warm-up time; reduced motion shortens it.
  uWarmT: { value: 3 },
  // Raindrop rings: 1, or 0 under reduced motion, where the water only blurs.
  uRings: { value: 1 },
  // Streetlights: their data in one texture, their 12 m grid of nearest lamps in another.
  tSL: { value: null as THREE.DataTexture | null },
  tGrid: { value: null as THREE.DataTexture | null },
  // Town light in the night haze.
  uTown: { value: new THREE.Vector3() },
};
const LAMPS_GLSL = /* glsl */`
uniform vec4 uLamp[${LN}];
uniform vec3 uLampC[${LN}];
// Light from every lit lamp on a surface with normal N; a soft wrap reaches grazing walls.
vec3 lampLit(vec3 P, vec3 N) {
  vec3 s = vec3(0.0);
  for (int i = 0; i < ${LN}; i++) {
    if (uLamp[i].w <= 0.0) continue;
    vec3 d = uLamp[i].xyz - P;
    float dd = dot(d, d);
    s += uLampC[i] * uLamp[i].w * (0.3 + 0.7 * max(dot(N, d * inversesqrt(dd)), 0.0)) * 30.0 / (dd + 1.0);
  }
  return s;
}`;
// The Parkstraat bridge crosses the canal at the map's origin.
const ROAD_Z = 0;
// The canal table: water centre and half width across x, every 25 m of z, smoothed.
const CT = (() => {
  const { z0, dz, x, h } = OSM.ct;
  const med = (a: number[], i: number, r: number) => { const w = a.slice(Math.max(0, i - r), i + r + 1).sort((p, q) => p - q); return w[w.length >> 1]; };
  const avg = (a: number[], i: number) => (a[Math.max(0, i - 1)] + a[i] + a[Math.min(a.length - 1, i + 1)]) / 3;
  const hm = h.map((_, i) => Math.min(34, Math.max(14, med(h, i, 2))));
  return { z0, dz, x: x.map((_, i) => avg(x, i)), h: hm.map((_, i) => avg(hm, i)) };
})();
const ctAt = (a: number[], z: number) => { const t = Math.min(a.length - 1.001, Math.max(0, (z - CT.z0) / CT.dz)), i = Math.floor(t); return a[i] + (a[i + 1] - a[i]) * (t - i); };
const canalX = (z: number) => ctAt(CT.x, z), canalW = (z: number) => ctAt(CT.h, z);
const glArr = (a: number[]) => `float[${a.length}](${a.map(v => v.toFixed(2)).join(', ')})`;
// Lamp heads: five on each towpath, between the camera and the bridge.
const LAMP_POS = [
  ...[152, 122, 92, 62, 32].map(z => new THREE.Vector3(canalX(z) - canalW(z) - 2.4, QUAY + 7.5, z)),
  ...[137, 107, 77, 47, 17].map(z => new THREE.Vector3(canalX(z) + canalW(z) + 2.4, QUAY + 7.5, z)),
];
LAMP_POS.forEach((p, i) => U.uLamp.value[i].set(p.x, p.y, p.z, 0));
// Fixed lights: position, colour as OKLCH, and full strength.
const VENUES: { p: V3; c: V3; k: number }[] = [
  { p: [254, 2.5, -166], c: [0.9, 0.08, 80], k: 3 },
  { p: [176, 3, -193], c: [0.75, 0.14, 60], k: 2.5 },
  { p: [-87, 6, -142], c: [0.9, 0.05, 230], k: 2.2 },
  { p: [-87, 6, -114], c: [0.9, 0.05, 230], k: 2.2 },
  { p: [183, 1.5, -243.5], c: [0.85, 0.1, 70], k: 9 },
  { p: [195, 1.5, -231], c: [0.85, 0.1, 70], k: 9 },
  { p: [397, 6, -319], c: [0.75, 0.15, 60], k: 4 },
  { p: [-353, 6, -332], c: [0.75, 0.15, 60], k: 4 },
  { p: [250, 9, 290], c: [0.92, 0.04, 240], k: 6 },
];
VENUES.forEach((v, i) => {
  U.uLamp.value[TAPS + i].set(v.p[0], QUAY + v.p[1], v.p[2], 0);
  U.uLampC.value[TAPS + i].set(...linFit(...v.c) as V3);
});
/* ---------- end lamps ---------- */

/* ---------- K2: noise ---------- */
// Lifted from Fireworks.
const K2_NOISE = /* glsl */`
float k2hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float k2noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(k2hash(i), k2hash(i + vec2(1, 0)), u.x), mix(k2hash(i + vec2(0, 1)), k2hash(i + vec2(1, 1)), u.x), u.y);
}
float k2fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { s += a * k2noise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; }
  return s;
}`;
/* ---------- end K2 ---------- */

/* ---------- K2: sky ---------- */
// Lifted from Fireworks; Dusk sets the zenith, horizon and afterglow.
// The afterglow lies low in the west, down the canal.
const K2_SKY = /* glsl */`
uniform vec3 uZen, uHor, uGlowC, uSun;
uniform float uStars;
float k2stars(vec3 dir) {
  vec2 q = vec2(atan(dir.x, -dir.z) * 260.0, dir.y * 260.0);
  vec2 i = floor(q), f = fract(q) - 0.5;
  float h = k2hash(i);
  // About one cell in two hundred holds a star.
  float on = step(0.995, h);
  vec2 o = vec2(k2hash(i + 7.1), k2hash(i + 3.3)) - 0.5;
  return on * exp(-dot(f - o * 0.6, f - o * 0.6) * 60.0) * (0.02 + 0.05 * k2hash(i + 1.7));
}
float k2glow(vec3 dir) {
  vec2 h = normalize(dir.xz + vec2(1e-5));
  return pow(max(dot(h, uSun.xz), 0.0), 3.0) * exp(-max(dir.y, 0.0) * 7.0);
}
vec3 k2sky(vec3 dir) {
  float up = max(dir.y, 0.0);
  vec3 col = mix(uHor, uZen, smoothstep(0.0, 0.55, pow(up, 0.7)));
  col += uGlowC * k2glow(dir);
  return col + vec3(0.85, 0.9, 1.0) * k2stars(dir) * uStars * smoothstep(0.03, 0.25, dir.y);
}`;
/* ---------- end K2 ---------- */

/* ---------- K2: haze ---------- */
// Lifted from Fireworks; the haze takes the horizon colour.
const K2_HAZE = /* glsl */`
uniform float uHaze;
uniform float uHazeH;
float k2hazeAmount(vec3 P) {
  vec3 v = P - cameraPosition;
  float dist = length(v);
  float k = 1.0 / uHazeH;
  float h0 = max(cameraPosition.y, 0.0), h1 = max(P.y, 0.0), dh = h1 - h0;
  // Exponential height fog integrated along the ray.
  float avg = abs(dh) < 0.01 ? exp(-h0 * k) : (exp(-h0 * k) - exp(-h1 * k)) / (dh * k);
  // The haze never quite closes, so far spires stay as faint silhouettes.
  return min(1.0 - exp(-dist * uHaze * max(avg, 0.0)), 0.86);
}
uniform vec3 uTown;
vec3 k2hazeColor(vec3 dir) { return uHor * 0.9 + uGlowC * k2glow(dir) * 0.5 + uTown; }
vec3 k2haze(vec3 c, vec3 P) {
  return mix(c, k2hazeColor(normalize(P - cameraPosition)), k2hazeAmount(P));
}`;
/* ---------- end K2 ---------- */
// A lamp's live state; the lit shaders and the heads share it.
const LAMP_STATE = /* glsl */`
uniform float uNow, uWarmT;
uniform vec3 uPink;
// One lamp's level and colour: the photocell follows Dusk; a tap forces it on or off.
// Rows per lamp: position and mark, colour and reach, then state, tap time and instant flag.
vec4 lampState(int id, out vec4 lp, out vec4 lc) {
  ivec2 at = ivec2(id % 2048, (id / 2048) * 3);
  lp = texelFetch(tSL, at, 0);
  lc = texelFetch(tSL, at + ivec2(0, 1), 0);
  vec4 st = texelFetch(tSL, at + ivec2(0, 2), 0);
  // Instant lamps (LED, kermis, floodlights) skip the sodium warm-up.
  bool led = st.z > 0.5;
  float lvl, warm;
  if (st.x == 0.0) { lvl = smoothstep(lp.w, lp.w + 0.025, uDusk); warm = lvl; }
  else if (st.x > 0.0) {
    // Sodium warms over 3 s with an ease-out, from 15 % up; LED comes on in 0.3 s.
    float t = clamp((uNow - st.y) / (led ? 0.3 : uWarmT), 0.0, 1.0);
    warm = 1.0 - pow(1.0 - t, 3.0);
    lvl = led ? warm : 0.15 + 0.85 * warm;
  } else { lvl = 1.0 - clamp((uNow - st.y) / 0.4, 0.0, 1.0); warm = 1.0; }
  vec3 col = led ? lc.rgb : mix(uPink, lc.rgb, warm);
  return vec4(col, lvl);
}
`;
const HEAD = `${LAMPS_GLSL}\n${K2_NOISE}\n${K2_SKY}\n${K2_HAZE}
uniform float uDusk, uTime, uBell;
const float CTX[${CT.x.length}] = ${glArr(CT.x)};
const float CTH[${CT.h.length}] = ${glArr(CT.h)};
float ctT(float z) { return clamp((z - (${CT.z0.toFixed(1)})) / ${CT.dz.toFixed(1)}, 0.0, ${(CT.x.length - 1.001).toFixed(3)}); }
float canalX(float z) { float t = ctT(z); int i = int(t); return mix(CTX[i], CTX[i + 1], fract(t)); }
float canalW(float z) { float t = ctT(z); int i = int(t); return mix(CTH[i], CTH[i + 1], fract(t)); }
uniform vec3 uWin;
// Sky light on a surface: the zenith from above, the horizon from the side.
// The afterglow in the west warms the walls that face it.
vec3 skyAmb(vec3 N) { return mix(uHor * 0.8, uZen * 1.3, 0.5 + 0.5 * N.y) * 0.9 + uGlowC * 1.2 * max(dot(N, uSun), 0.0); }
// Streetlights: each fragment reads the lamps listed for its 12 m cell, up to eight.
// The plan spans x -1500 to 1500 and z -2000 to 1000.
uniform highp sampler2D tSL;
uniform highp sampler2D tGrid;
uniform int uCanal0;
uniform float uRainK, uRings;
${LAMP_STATE}
// Wet asphalt: each lamp leaves a glint stretched toward the eye, as on a real wet road.
vec3 streetGlint(vec3 P, vec3 V) {
  vec2 c = floor((P.xz - vec2(-1500.0, -2000.0)) / 12.0);
  if (c.x < 0.0 || c.y < 0.0 || c.x > 249.0 || c.y > 249.0) return vec3(0.0);
  ivec2 ci = ivec2(c);
  vec4 a = texelFetch(tGrid, ivec2(ci.x * 2, ci.y), 0), b = texelFetch(tGrid, ivec2(ci.x * 2 + 1, ci.y), 0);
  float ids[8] = float[8](a.x, a.y, a.z, a.w, b.x, b.y, b.z, b.w);
  // The view's ground direction; the glint is long along it and narrow across it.
  vec2 fw = normalize(V.xz + 1e-5), sd = vec2(-fw.y, fw.x);
  vec3 s = vec3(0.0);
  for (int k = 0; k < 8; k++) {
    if (ids[k] < 0.0) break;
    vec4 lp, lc;
    vec4 ls = lampState(int(ids[k]), lp, lc);
    if (ls.a <= 0.0) continue;
    vec3 l = normalize(lp.xyz - P), h = normalize(l - V);
    vec2 hh = vec2(dot(h.xz, fw) * 0.3, dot(h.xz, sd));
    float g = pow(max(normalize(vec3(hh.x, h.y, hh.y)).y, 0.0), 220.0);
    s += ls.rgb * ls.a * g * 3.0;
  }
  return s;
}
// Raindrop rings on a 0.9 m grid; each cell rings at its own time. Returns a slope.
vec2 rainRings(vec2 p, float t, float k) {
  vec2 n = vec2(0.0);
  if (k <= 0.0) return n;
  vec2 id0 = floor(p / 0.9);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 id = id0 + vec2(float(i), float(j));
    if (k2hash(id + 3.1) > k) continue;
    float per = 0.9 + 0.6 * k2hash(id + 7.7);
    float age = fract(t / per + k2hash(id + 1.9)) * per;
    vec2 c = (id + 0.2 + 0.6 * vec2(k2hash(id + 5.3), k2hash(id + 9.1))) * 0.9;
    vec2 d = p - c;
    float dl = length(d) + 1e-4, x = dl - age * 0.55;
    n += d / dl * exp(-x * x * 500.0) * sin(x * 40.0) * (1.0 - age / per);
  }
  return n;
}
// Diffuse light comes back; spec gathers the glossy share for wet or glass surfaces.
vec3 streetLit(vec3 P, vec3 N, vec3 V, float gloss, inout vec3 spec) {
  vec2 c = floor((P.xz - vec2(-1500.0, -2000.0)) / 12.0);
  if (c.x < 0.0 || c.y < 0.0 || c.x > 249.0 || c.y > 249.0) return vec3(0.0);
  ivec2 ci = ivec2(c);
  vec4 a = texelFetch(tGrid, ivec2(ci.x * 2, ci.y), 0), b = texelFetch(tGrid, ivec2(ci.x * 2 + 1, ci.y), 0);
  float ids[8] = float[8](a.x, a.y, a.z, a.w, b.x, b.y, b.z, b.w);
  vec3 s = vec3(0.0);
  for (int k = 0; k < 8; k++) {
    if (ids[k] < 0.0) break;
    vec4 lp, lc;
    vec4 ls = lampState(int(ids[k]), lp, lc);
    float on = ls.a;
    if (on <= 0.0) continue;
    vec3 d = lp.xyz - P;
    float dd = dot(d, d), dist = sqrt(dd);
    vec3 l = d / dist;
    // A smooth window ends the reach at the lamp's radius; the head throws light downward.
    float win = clamp(1.0 - pow(dist / lc.w, 4.0), 0.0, 1.0);
    float k2 = on * win * win * smoothstep(-0.15, 0.45, l.y) * 160.0 / (dd + 1.0);
    s += ls.rgb * k2 * max(dot(N, l), 0.0);
    spec += ls.rgb * k2 * gloss * pow(max(dot(N, normalize(l - V)), 0.0), 48.0);
  }
  return s;
}`;

/* ---------- dusk ---------- */
// Three sky keys: blue hour, late blue, night; Dusk runs through them.
const KEYS = ([
  { zen: [0.4, 0.1, 262], hor: [0.6, 0.065, 248], glow: [0.6, 0.07, 35] },
  { zen: [0.24, 0.085, 266], hor: [0.4, 0.07, 256], glow: [0.4, 0.05, 30] },
  { zen: [0.075, 0.02, 268], hor: [0.16, 0.034, 45], glow: [0.17, 0.035, 55] },
] as { zen: V3; hor: V3; glow: V3 }[]).map(k => ({ zen: linFit(...k.zen), hor: linFit(...k.hor), glow: linFit(...k.glow) }));
const lerp3 = (a: number[], b: number[], t: number) => a.map((x, i) => x + (b[i] - x) * t) as V3;
function setDusk(d: number) {
  U.uDusk.value = d;
  const t = d * 2, i = Math.min(1, Math.floor(t)), f = t - i;
  const a = KEYS[i], b = KEYS[i + 1];
  U.uZen.value.set(...lerp3(a.zen, b.zen, f));
  U.uHor.value.set(...lerp3(a.hor, b.hor, f));
  // The afterglow fades before the sky goes dark.
  U.uGlowC.value.set(...lerp3(a.glow, b.glow, f).map(x => x * 0.35 * (1 - d) ** 1.5) as V3);
  U.uStars.value = Math.max(0, (d - 0.55) / 0.45);
  // Streetlights switch on between 0.28 and 0.45; their light lifts the night haze.
  const sl = Math.min(1, Math.max(0, (d - 0.28) / 0.17)), sk = sl * sl * (3 - 2 * sl);
  U.uTown.value.set(...TOWN.map(x => x * sk) as V3);
  // The frietkot, staminee, station and church lights come on as it darkens.
  const on = Math.min(1, Math.max(0, (d - 0.1) / 0.3));
  VENUES.forEach((v, i) => { U.uLamp.value[TAPS + i].w = v.k * on * on * (3 - 2 * on); });
}
U.uWin.value.set(...linFit(0.8, 0.12, 70).map(x => x * 2.6) as V3);
const TOWN = linFit(0.6, 0.12, 55).map(x => x * 0.01);
U.uPink.value.set(...linFit(0.5, 0.12, 10) as V3);
/* ---------- end dusk ---------- */

/* ---------- sky dome ---------- */
const sky = new THREE.Mesh(new THREE.SphereGeometry(8500, 32, 16), new THREE.ShaderMaterial({
  uniforms: U, side: THREE.BackSide, depthWrite: false,
  vertexShader: /* glsl */`varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: /* glsl */`varying vec3 vP; ${HEAD} void main() { gl_FragColor = vec4(k2sky(normalize(vP - cameraPosition)), 1.0); }`,
}));
sky.renderOrder = -1;
scene.add(sky);

/* ---------- buildings ---------- */
// Surface kinds in aInfo.w.
const BRICK = 0, RENDER = 1, CONCRETE = 2, STEEL = 3, CHURCH = 4, METAL = 5, TREE = 6, FRIT = 7, SIGN = 8, STAM = 9, LAMPHEAD = 10;
const AWNING = 11, BUMPER = 12, PAINT = 13, BIKES = 14, SHOOT = 15, PRIZE = 16, DUCKPOND = 17, SCHOOL_K = 18, WOOD = 19, CORTEN = 20;
const fr = (x: number) => x - Math.floor(x);
const v2 = (ps: Poly) => new THREE.Shape(ps.map(([x, y]) => new THREE.Vector2(x, y)));
const UP = new THREE.Vector3(0, 1, 0);
// One building: u runs across the front, v up, z back; b is the eaves height.
// The roof ridge runs along the front; a gable house turns its gable to the street.
function house(w: number, b: number, d: number, rh: number, seed: number, kind: number, { win = true, gable = false, ext = true }: { win?: boolean; gable?: boolean; ext?: boolean } = {}) {
  const info = [win ? w : 0, b, seed, kind];
  const parts: THREE.BufferGeometry[] = [];
  if (gable) {
    parts.push(tag(new THREE.ExtrudeGeometry(v2([[0, 0], [w, 0], [w, b], [w / 2, b + rh], [0, b]]), { depth: d, bevelEnabled: false }), info, true));
  } else {
    parts.push(tag(new THREE.ExtrudeGeometry(v2([[0, 0], [w, 0], [w, b], [0, b]]), { depth: d, bevelEnabled: false }), info, true));
    if (rh > 0) {
      const roof = new THREE.ExtrudeGeometry(v2([[-0.4, b - 0.15], [d + 0.4, b - 0.15], [d / 2, b + rh]]), { depth: w + 0.4, bevelEnabled: false });
      roof.rotateY(-Math.PI / 2).translate(w + 0.2, 0, 0);
      parts.push(tag(roof, info, true));
    }
  }
  // Dwellings get a chimney, sometimes a dormer, and often a low extension at the back.
  if (!win || kind === METAL || kind === CHURCH) return parts;
  if (rh > 1.5 && rnd() < 0.55) {
    const cx = gable ? w * (0.3 + 0.4 * rnd()) : w * (0.15 + 0.7 * rnd()), cz = gable ? d * (0.3 + 0.4 * rnd()) : d / 2 - 0.6 - rnd();
    const cy = gable ? b + rh * (1 - Math.abs(cx - w / 2) / (w / 2)) : b + rh * 0.8;
    parts.push(tag(new THREE.BoxGeometry(0.7, 2.4, 0.7).translate(cx, cy, cz), [0, b, seed, kind]));
  }
  if (!gable && rh >= 3.4 && w >= 7 && rnd() < 0.3) {
    // The dormer sits on the front slope; its window comes from its own face coordinates.
    const zf = d * 0.15, dd = d / 2 - zf - 0.3, yf = b - 0.15 + (rh + 0.15) * (zf + 0.4) / (d / 2 + 0.4);
    const dm = tag(new THREE.BoxGeometry(2.4, 1.7, dd).translate(1.2, 0.85, dd / 2), [2.4, 1.7, seed + 7, kind], true);
    parts.push(dm.translate(w * (0.25 + 0.5 * rnd()) - 1.2, yf - 0.2, zf));
  }
  if (ext && rnd() < 0.5) {
    const aw = w * (0.4 + 0.4 * rnd()), ad = 3.5 + 3 * rnd();
    parts.push(tag(new THREE.BoxGeometry(aw, 2.9, ad).translate(rnd() * (w - aw) + aw / 2, 1.45, d + ad / 2), [0, 2.9, seed, kind]));
  }
  return parts;
}
// Add the face coordinates and the surface info every solid carries.
function tag(geo: THREE.BufferGeometry, info: number[], face = false) {
  geo = geo.index ? geo.toNonIndexed() : geo;
  if (geo.attributes.uv) geo.deleteAttribute('uv');
  const n = geo.attributes.position.count, p = geo.attributes.position.array;
  const uv = new Float32Array(n * 2), inf = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    if (face) { uv[i * 2] = p[i * 3]; uv[i * 2 + 1] = p[i * 3 + 1]; }
    inf.set(info, i * 4);
  }
  geo.setAttribute('aUV', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('aInfo', new THREE.BufferAttribute(inf, 4));
  return geo;
}
const parts: THREE.BufferGeometry[] = [];
// Place local geometry at a plot: the front faces away from back.
function place(geos: THREE.BufferGeometry[], x: number, z: number, back: V3) {
  const b = new THREE.Vector3(...back), u = new THREE.Vector3().crossVectors(UP, b);
  const m = new THREE.Matrix4().makeBasis(u, UP, b).setPosition(x, QUAY, z);
  for (const g of geos) { g.applyMatrix4(m); parts.push(g); }
}
const brickKind = () => (rnd() < 0.22 ? RENDER : BRICK);
// A round tree on a short trunk.
function tree(x: number, z: number, r: number) {
  treeN++;
  occSet(x, z, 2);
  // A soft shadow under the crown, on the plan.
  worldOn(gc);
  gc.fillStyle = 'rgba(0,0,0,0.22)';
  gc.beginPath(); gc.arc(x, z, r * 1.1, 0, 6.283); gc.fill();
  parts.push(
    tag(new THREE.CylinderGeometry(0.2, 0.3, 3, 4).translate(x, QUAY + 1.5, z), [0, 0, 0, TREE]),
    tag(new THREE.SphereGeometry(r, 8, 5).scale(1, 1.15, 1).translate(x, QUAY + 2.4 + r, z), [0, 0, rnd() * 100, TREE]),
  );
}
// One ordinary plot; returns its frontage and its geometry, or trees for an empty lot.
// Mixes: village along the old roads, estate on new streets, sparse out in the fields, industry.
function plotGeos(mode = 'village') {
  const t = rnd(), s = rnd() * 100;
  if (mode === 'estate') {
    // Detached fermettes and bungalows, each on its own lawn.
    if (t < 0.4) { const w = 11 + 4 * rnd(); return { w, geos: house(w, 3, 9, 5.5, s, rnd() < 0.6 ? RENDER : BRICK) }; }
    if (t < 0.75) { const w = 11 + 3 * rnd(); return { w, geos: house(w, 3.2, 10, 2.4, s, BRICK) }; }
    if (t < 0.9) { const w = 9 + rnd(); return { w, geos: house(w, 5.6, 10, 3.6, s, brickKind()) }; }
    return { w: 14 + 8 * rnd(), geos: null };
  }
  if (mode === 'core') {
    // Old core: terraces wall to wall, a few taller houses and gables between them.
    if (t < 0.6) {
      const n = 2 + Math.floor(rnd() * 4), geos: THREE.BufferGeometry[] = [];
      let w = 0;
      for (let i = 0; i < n; i++) {
        const hw = 5 + 2 * rnd(), b = 5.5 + 2.5 * rnd();
        geos.push(...house(hw, b, 10 + 3 * rnd(), 3.5 + rnd(), s + i, brickKind()).map(g => g.translate(w, 0, 0)));
        w += hw;
      }
      return { w, geos };
    }
    if (t < 0.8) { const w = 6 + 2 * rnd(); return { w, geos: house(w, 7 + rnd(), 12, 4.5, s, brickKind()) }; }
    const w = 7 + rnd();
    return { w, geos: house(w, 6.5, 12, 5, s, brickKind(), { gable: true }) };
  }
  if (mode === 'industry') {
    const w = 30 + 25 * rnd();
    return { w, geos: house(w, 8, 25 + 15 * rnd(), 1.4, s, METAL, { win: false }).map(g => g.translate(0, 0, 6)) };
  }
  if (mode === 'sparse') {
    if (t < 0.2) { const w = 11 + 4 * rnd(); return { w, geos: house(w, 3, 9, 5.5, s, rnd() < 0.55 ? RENDER : BRICK) }; }
    if (t < 0.3) { const w = 11 + 3 * rnd(); return { w, geos: house(w, 3.2, 10, 2.4, s, BRICK) }; }
    if (t < 0.38) { const w = 5.8 + rnd(); return { w, geos: house(w, 6.4 + rnd(), 11, 4.2, s, BRICK) }; }
    if (t < 0.45) { const w = 24 + 14 * rnd(); return { w, geos: house(w, 7, 20, 1.6, s, METAL, { win: false }).map(g => g.translate(0, 0, 6)) }; }
    return { w: 25 + 45 * rnd(), geos: null };
  }
  if (t < 0.24) {
    // A short terrace of two to four houses; the end walls stay blank.
    const n = 2 + Math.floor(rnd() * 3), b = 5.8 + 0.8 * rnd(), k = brickKind(), geos: THREE.BufferGeometry[] = [];
    let w = 0;
    for (let i = 0; i < n; i++) {
      const hw = 5.4 + rnd();
      geos.push(...house(hw, b, 10, 4, s + i, rnd() < 0.3 ? brickKind() : k).map(g => g.translate(w, 0, 0)));
      w += hw;
    }
    return { w, geos };
  }
  // A lone tall house with blank side walls, waiting for neighbours.
  if (t < 0.38) { const w = 5.8 + rnd(); return { w, geos: house(w, 6.4 + rnd(), 11, 4.2, s, BRICK) }; }
  // A low farmhouse under a steep roof.
  if (t < 0.53) { const w = 11 + 4 * rnd(); return { w, geos: house(w, 3, 9, 5.5, s, rnd() < 0.55 ? RENDER : BRICK) }; }
  // A wide bungalow under a low roof.
  if (t < 0.68) { const w = 11 + 3 * rnd(); return { w, geos: house(w, 3.2, 10, 2.4, s, BRICK) }; }
  // A gable house turned to the street.
  if (t < 0.79) { const w = 7 + rnd(); return { w, geos: house(w, 6, 12, 4.8, s, brickKind(), { gable: true }) }; }
  // A metal shed, blank and wide, set further back.
  if (t < 0.87) { const w = 24 + 14 * rnd(); return { w, geos: house(w, 7, 20, 1.6, s, METAL, { win: false }).map(g => g.translate(0, 0, 6)) }; }
  return { w: 10 + 22 * rnd(), geos: null };
}
// Poplars stand in a row along the near bank, broken where the road crosses.
function poplars(z0: number, z1: number) {
  for (let z = z0; z > z1; z -= 7 + 2 * rnd()) {
    if (Math.abs(z - ROAD_Z) < 14) continue;
    // Columns: narrow, tall, with a short bare trunk.
    const x = canalX(z) - canalW(z) - 10 + rnd(), h = 19 + 7 * rnd(), r = 1.1 + 0.35 * rnd();
    if (occGet(x, z) !== 0) continue;
    parts.push(tag(new THREE.CylinderGeometry(0.16, 0.26, 3.5, 5).translate(x, QUAY + 1.75, z), [0, 0, 0, TREE]));
    parts.push(tag(new THREE.SphereGeometry(1, 10, 9).scale(r, h * 0.45, r).translate(x, QUAY + 2.6 + h * 0.45, z), [0, 0, rnd() * 100, TREE]));
  }
}
// A far tree line: a strip with a soft top; the haze takes most of it.
function treeLine(ax: number, az: number, bx: number, bz: number, h: number) {
  const N = 160, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
    const top = h * (0.7 + 0.15 * Math.sin(i * 0.9) + 0.1 * Math.sin(i * 2.3 + 1.0) + 0.1 * rnd());
    pos.push(x, QUAY, z, x, QUAY + top, z);
  }
  for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  parts.push(tag(g, [0, 0, 1.1, TREE]));
}
/* ---------- end buildings ---------- */

/* ---------- the map: Beernem from OpenStreetMap ---------- */
// The data is OpenStreetMap (ODbL), baked by bake/beernem.py.
// Signed area of a ring.
const areaOf = (ps: Poly) => { let a = 0; for (let i = 0; i < ps.length; i++) { const [x0, z0] = ps[i], [x1, z1] = ps[(i + 1) % ps.length]; a += x0 * z1 - x1 * z0; } return a / 2; };
const centroid = (ps: Poly): Pt => [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length];
// The tightest box round a ring: corner o, unit axes u and v, side lengths lu and lv.
function obb(ps: Poly): Box | null {
  let best: { A: number; ux: number; uz: number; u0: number; u1: number; v0: number; v1: number } | null = null;
  for (let i = 0; i < ps.length; i++) {
    const [ax, az] = ps[i], [bx, bz] = ps[(i + 1) % ps.length], L = Math.hypot(bx - ax, bz - az);
    if (L < 0.3) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L;
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const [x, z] of ps) {
      const u = x * ux + z * uz, v = -x * uz + z * ux;
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
    }
    const A = (u1 - u0) * (v1 - v0);
    if (!best || A < best.A) best = { A, ux, uz, u0, u1, v0, v1 };
  }
  if (!best) return null;
  const { A, ux, uz, u0, u1, v0, v1 } = best;
  return { A, o: [u0 * ux - v0 * uz, u0 * uz + v0 * ux], u: [ux, uz], v: [-uz, ux], lu: u1 - u0, lv: v1 - v0 };
}
const boxC = (o: Box): Pt => [o.o[0] + (o.u[0] * o.lu + o.v[0] * o.lv) / 2, o.o[1] + (o.u[1] * o.lu + o.v[1] * o.lv) / 2];
function inPoly(ps: Poly, x: number, z: number) {
  let c = false;
  for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) {
    const [xi, zi] = ps[i], [xj, zj] = ps[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}
const BLD: Building[] = OSM.b.map(([t, lv, h, rs, a]) => { const ps = unpack(a); return { t, lv, h, rs, ps, c: centroid(ps), A: Math.abs(areaOf(ps)) }; });
const LUSE = OSM.l.map(([c, a]) => { const ps = unpack(a); return { c, ps, A: Math.abs(areaOf(ps)) }; });
const ROADS = OSM.r.map(([c, f, name, a]) => ({ c, f, name, pts: unpack(a) }));
const POI = OSM.poi.map(([k, name, x, z]) => ({ k, name, x: x / OSM.q, z: z / OSM.q }));
const poiOf = (k: string, name?: string) => POI.find(p => p.k === k && (!name || p.name === name));
// A compass bearing as a ground direction; -z runs at OSM.heading.
const bearing = (deg: number): Pt => { const a = (deg - OSM.heading) * Math.PI / 180; return [Math.sin(a), -Math.cos(a)]; };
const WEST = bearing(270);
const dist2 = (a: Pt, x: number, z: number) => (a[0] - x) ** 2 + (a[1] - z) ** 2;
/* ---------- end map ---------- */

/* ---------- the village centre ---------- */
// A church on its footprint: the tower at the west end, the nave behind it.
function churchOn(b: Building, k: number) {
  b.skip = true;
  const o = obb(b.ps)!, long = o.lu >= o.lv, c = boxC(o);
  let U = long ? o.u : o.v;
  if (U[0] * WEST[0] + U[1] * WEST[1] > 0) U = [-U[0], -U[1]];
  const L = Math.max(30, Math.max(o.lu, o.lv)), Wd = Math.min(18, Math.max(12, Math.min(o.lu, o.lv)));
  const back: V3 = [-U[1], 0, U[0]], tc: Pt = [c[0] - U[0] * (L / 2 - 5), c[1] - U[1] * (L / 2 - 5)];
  place(house(L - 10, 12 * k, Wd, 8 * k, 41.3, CHURCH, { win: false }), c[0] - U[0] * (L / 2 - 10) - back[0] * Wd / 2, c[1] - U[1] * (L / 2 - 10) - back[2] * Wd / 2, back);
  const psi = Math.atan2(-U[1], U[0]);
  const at = (g: THREE.BufferGeometry, y: number) => parts.push(tag(g.rotateY(psi).translate(tc[0], QUAY + y, tc[1]), [0, 0, 41.3, CHURCH]));
  at(new THREE.BoxGeometry(10, 36 * k, 10), 18 * k);
  at(new THREE.ConeGeometry(7, 26 * k, 4).rotateY(Math.PI / 4), 49 * k);
  return { c, U, Wd, L, tc };
}
const P_AMANDUS = poiOf('place_of_worship', 'Sint-Amanduskerk')!, P_MARIA = poiOf('place_of_worship', 'Heilig Maria Moeder Gods-kerk')!;
const churchOf = (p: Poi) => BLD.filter(b => b.t === 10).sort((a, b) => dist2(a.c, p.x, p.z) - dist2(b.c, p.x, p.z))[0];
// Other church parts round each tower stay out of the village.
for (const p of [P_AMANDUS, P_MARIA]) for (const b of BLD) if (b.t === 10 && dist2(b.c, p.x, p.z) < 35 * 35) b.skip = true;
const CH_A = churchOf(P_AMANDUS), CH_M = churchOf(P_MARIA);
// The kerkplein: a square beside the church, on the side with fewer houses and no through road.
const SQH = [52, 34];
let SQ = null as unknown as Square, TOWER_C = null as unknown as Pt, CH = null as unknown as Church;
function kerkplein() {
  CH = churchOn(CH_A, 1);
  TOWER_C = CH.tc;
  const make = (s: number): Square => {
    const V: Pt = [-CH.U[1] * s, CH.U[0] * s], d = CH.Wd / 2 + SQH[1] + 1;
    return { V, U: CH.U, C: [CH.c[0] + V[0] * d, CH.c[1] + V[1] * d] };
  };
  const cost = (q: Square) => BLD.reduce((s, b) => s + (inSq(q, ...b.c) ? b.A : 0), 0)
    + ROADS.reduce((s, r) => s + (r.c <= 5 ? r.pts.filter(p => inSq(q, ...p)).length * 400 : 0), 0);
  SQ = [make(1), make(-1)].sort((a, b) => cost(a) - cost(b))[0];
  for (const b of BLD) if (inSq(SQ, ...b.c, 3)) b.skip = true;
}
function inSq(q: Square, x: number, z: number, m = 0) {
  const dx = x - q.C[0], dz = z - q.C[1];
  return Math.abs(dx * q.U[0] + dz * q.U[1]) < SQH[0] + m && Math.abs(dx * q.V[0] + dz * q.V[1]) < SQH[1] + m;
}
// The staminee: a café on the west side of the square, its terrace under parasols and a festoon.
function staminee() {
  place(house(10, 6.5, 12, 4.5, 17.7, STAM), 172, -200, [-1, 0, 0]);
  parts.push(tag(new THREE.BoxGeometry(0.2, 0.5, 1.6).translate(172.2, QUAY + 3.4, -195), [0, 0, 1, SIGN]));
  const cols = [1, 2, 1, 2, 1, 2];
  [[176, -197], [180, -197], [176, -192.5], [180, -192.5], [176, -188], [180, -188]].forEach(([x, z], i) => {
    parts.push(tag(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 12).translate(x, QUAY + 0.75, z), [0, 0, 5, PAINT]));
    parts.push(tag(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 5).translate(x, QUAY + 1.2, z), [0, 0, 0, STEEL]));
    parts.push(tag(new THREE.ConeGeometry(1.5, 0.5, 8).translate(x, QUAY + 2.4, z), [0, 0, cols[i], PAINT]));
  });
  for (let i = 0; i <= 12; i++) bulb(174, QUAY + 3.2 - 0.5 * Math.sin(Math.PI * i / 12), -199 + i * 1.1, [1, 0.8, 0.45], i, 0);
  for (let i = 0; i <= 12; i++) bulb(182, QUAY + 3.2 - 0.5 * Math.sin(Math.PI * i / 12), -199 + i * 1.1, [1, 0.8, 0.45], i + 3, 0);
}
// The frietkot: a flat shack in the square's north-east corner, all counter and light.
function frietkot() {
  place([tag(new THREE.BoxGeometry(8, 3.2, 5).translate(4, 1.6, 2.5), [8, 3.2, 3.3, FRIT], true)], 258, -168, [0, 0, -1]);
  parts.push(tag(new THREE.BoxGeometry(3.6, 1, 0.3).translate(254, QUAY + 3.7, -170.5), [0, 0, 2, SIGN]));
}
/* ---------- end village centre ---------- */

/* ---------- bridge, quay walls and lamp posts ---------- */
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// A flat road bridge on the Parkstraat line: a thin deck on short ramps, a flat soffit over the water.
function bridge() {
  const pk = ROADS.filter(r => r.name === 'Parkstraat' && r.f & 1).flatMap(r => r.pts);
  const a = pk[0] ?? [-1, 0], b = pk[pk.length - 1] ?? [1, 0], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let rx = (b[0] - a[0]) / L, rz = (b[1] - a[1]) / L;
  if (rx < 0) { rx = -rx; rz = -rz; }
  const hw = canalW(ROAD_Z) / Math.max(0.3, rx) + 0.6, ramp = hw + 32;
  const Q = QUAY, deck = Q + 3.4, top = (x: number) => Q + (deck - Q + 0.9) * smooth(ramp, hw + 3, Math.abs(x));
  const pts: Pt[] = [[-ramp, Q], [-hw - 0.6, Q], [-hw - 0.6, 0], [-hw, 0], [-hw, deck - 0.9], [hw, deck - 0.9], [hw, 0], [hw + 0.6, 0], [hw + 0.6, Q], [ramp, Q]];
  for (let k = 0; k <= 22; k++) { const x = ramp - (2 * ramp * k) / 22; pts.push([x, top(x)]); }
  const yaw = Math.atan2(-rz, rx), cx = canalX(ROAD_Z);
  const geo = new THREE.ExtrudeGeometry(v2(pts), { depth: 12, bevelEnabled: false, curveSegments: 1 });
  parts.push(tag(geo.translate(0, 0, -6).rotateY(yaw).translate(cx, 0, ROAD_Z), [0, 0, 7.7, CONCRETE]));
  // A plain steel rail each side of the deck.
  for (const s of [-1, 1]) parts.push(tag(new THREE.BoxGeometry(2 * hw + 6, 0.1, 0.1).translate(0, deck + 1, s * 5.8).rotateY(yaw).translate(cx, 0, ROAD_Z), [0, 0, 0, STEEL]));
}
// Concrete quay walls face the water.
function walls() {
  for (const s of [-1, 1]) parts.push(tag(canalStrip(s, s, 0, QUAY), [0, 0, 5.5, CONCRETE]));
}
// A strip along the canal from side f0 at height y0 to side f1 at height y1; a side is a share of the half width.
function canalStrip(f0: number, f1: number, y0: number, y1: number) {
  const pos: number[] = [], idx: number[] = [];
  for (let z = 1000, i = 0; z >= -2000; z -= 15, i++) {
    const c = canalX(z), w = canalW(z);
    pos.push(c + f0 * w, y0, z, c + f1 * w, y1, z);
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// Road lamps: a steel pole and an arm that hangs the head over the towpath.
function posts() {
  LAMP_POS.forEach((p, k) => {
    const px = p.x + Math.sign(p.x - canalX(p.z)) * 1.6;
    parts.push(
      tag(new THREE.CylinderGeometry(0.07, 0.11, p.y - QUAY, 6).translate(px, (p.y + QUAY) / 2, p.z), [0, 0, 0, STEEL]),
      tag(new THREE.BoxGeometry(1.7, 0.08, 0.08).translate((px + p.x) / 2, p.y + 0.1, p.z), [0, 0, 0, STEEL]),
      // The head's underside glows with the lamp's own state; seed holds its number.
      tag(new THREE.BoxGeometry(0.75, 0.16, 0.34).translate(p.x, p.y, p.z), [0, 0, k, LAMPHEAD]),
    );
  });
}
/* ---------- end bridge, quay walls and lamp posts ---------- */

/* ---------- plan: occupancy grid and the painted ground map ---------- */
// The plan spans x -1500 to 1500 and z -2000 to 1000.
const MAP = { x0: -1500, z0: -2000, size: 3000, px: 2048 };
// Occupancy in 2 m cells: 0 free, 1 road, 2 building, 3 garden, 4 kept clear, 5 industry only.
const CELL = 2, GN = MAP.size / CELL;
const occ = new Uint8Array(GN * GN);
const cellAt = (x: number, z: number) => {
  const i = Math.floor((x - MAP.x0) / CELL), j = Math.floor((z - MAP.z0) / CELL);
  return i < 0 || j < 0 || i >= GN || j >= GN ? -1 : j * GN + i;
};
const occGet = (x: number, z: number) => { const c = cellAt(x, z); return c < 0 ? 4 : occ[c]; };
const occSet = (x: number, z: number, v: number) => { const c = cellAt(x, z); if (c >= 0 && !occ[c]) occ[c] = v; };
// Keep an axis-aligned box clear.
function reserve(x0: number, z0: number, x1: number, z1: number, v = 4) { for (let x = x0; x < x1; x += 2) for (let z = z0; z < z1; z += 2) occSet(x, z, v); }
// The map: albedo in one canvas, the asphalt mask in another.
const mapC = document.createElement('canvas'), maskC = document.createElement('canvas');
mapC.width = mapC.height = maskC.width = maskC.height = MAP.px;
const gc = mapC.getContext('2d')!, gk = maskC.getContext('2d')!;
const K = MAP.px / MAP.size;
// Draw in a frame: origin, u along the street, b away from it; units are metres.
const frameOn = (ctx: CanvasRenderingContext2D, x: number, z: number, ux: number, uz: number, bx: number, bz: number) => ctx.setTransform(ux * K, uz * K, bx * K, bz * K, (x - MAP.x0) * K, (z - MAP.z0) * K);
const worldOn = (ctx: CanvasRenderingContext2D) => ctx.setTransform(K, 0, 0, K, -MAP.x0 * K, -MAP.z0 * K);
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const FIELD = ['#4f6b35', '#5b7a3a', '#3f5a2c', '#7d6e4c', '#8a7b55', '#6b5a3e', '#a39463', '#56703a', '#46612f'];
const LAWN = ['#5d7d40', '#6a8a48', '#55733a', '#617f42'];
let treeN = 0;
const fillPoly = (ctx: CanvasRenderingContext2D, ps: Poly) => { ctx.beginPath(); ctx.moveTo(...ps[0]); for (const p of ps.slice(1)) ctx.lineTo(...p); ctx.closePath(); ctx.fill(); };
const strokeLine = (ctx: CanvasRenderingContext2D, pts: Poly) => { ctx.beginPath(); ctx.moveTo(...pts[0]); for (const p of pts.slice(1)) ctx.lineTo(...p); ctx.stroke(); };
/* ---------- end plan ---------- */

/* ---------- land use ---------- */
// Land use colours by class; fields and gardens draw their own mix.
const LU_COL: Record<number, string> = { 2: '#56703a', 3: '#5d7d40', 4: '#2f4424', 5: '#46582f', 7: '#6f6c64', 8: '#77756f', 9: '#7a7670', 10: '#4f5d48', 11: '#5b7a3a', 12: '#617f42', 13: '#4b8a3a', 14: '#557a40', 15: '#6a6152', 16: '#5f5e5c', 17: '#8f4a3a', 18: '#5b5a58', 19: '#6a6560', 20: '#2a5a7a', 21: '#1f2b2c', 22: '#6e6452', 23: '#5b5650' };
// Parking and yards are asphalt.
const LU_TAR = new Set([16, 18]);
function landuse() {
  worldOn(gc); worldOn(gk);
  gc.fillStyle = '#4a6533'; gc.fillRect(MAP.x0, MAP.z0, MAP.size, MAP.size);
  for (const l of [...LUSE].sort((a, b) => b.A - a.A)) {
    if (l.ps.length < 3) continue;
    if (l.c === 1 || l.c === 2) {
      // Farmland splits into parcels and market-garden strips inside its outline.
      gc.save(); fillPoly(gc, l.ps); gc.clip();
      gc.fillStyle = pick(FIELD); fillPoly(gc, l.ps);
      const o = obb(l.ps)!, n = Math.min(30, Math.floor(l.A / 9000));
      for (let i = 0; i < n; i++) {
        const u = rnd() * o.lu, v = rnd() * o.lv, w = 40 + 120 * rnd(), d = 30 + 90 * rnd();
        frameOn(gc, o.o[0] + o.u[0] * u + o.v[0] * v, o.o[1] + o.u[1] * u + o.v[1] * v, o.u[0], o.u[1], o.v[0], o.v[1]);
        gc.fillStyle = pick(FIELD); gc.fillRect(0, 0, w, d);
        if (rnd() < 0.12) for (let k = 0, m = 5 + Math.floor(rnd() * 8); k < m; k++) { gc.fillStyle = pick(FIELD); gc.fillRect(0, d * k / m, w, d / m * 0.8); }
      }
      worldOn(gc); gc.restore();
      continue;
    }
    gc.fillStyle = l.c === 6 ? pick(LAWN) : LU_COL[l.c] ?? '#4a6533';
    fillPoly(gc, l.ps);
    if (LU_TAR.has(l.c)) { gk.fillStyle = '#fff'; fillPoly(gk, l.ps); }
  }
  // Ponds and moats are dark water; the canal draws its own.
  gc.fillStyle = '#1f2b2c';
  for (const w of OSM.w) if (!w[0]) fillPoly(gc, unpack(w[1]));
  // Hedges: dark lines along the field edges.
  gc.strokeStyle = '#2c3d22'; gc.lineWidth = 1.4;
  for (const h of OSM.hedge) strokeLine(gc, unpack(h));
}
/* ---------- end land use ---------- */

/* ---------- roads ---------- */
// Half widths by road class: motorway, link, secondary, tertiary, unclassified, residential, service, track, cycleway, footway, pedestrian.
const RW: Record<number, number> = { 1: 6, 2: 4, 3: 4, 4: 3.4, 5: 2.8, 6: 2.6, 7: 1.8, 8: 1.3, 9: 1.1, 10: 0.7, 11: 3 };
// Lamps by class: sodium on the old roads, a mix on the estates, none on motorways and service roads.
const RMODE: Record<number, string> = { 3: 'auto', 4: 'auto', 5: 'auto', 6: 'estate', 11: 'auto' };
// Every drivable road as a polyline, with its half width and lamp mix.
const PL: { pts: Poly; h: number; mode: string }[] = [];
function polyRoad(pts: Poly, h: number, mode: string | null, col = '#4a4a4e', tar = true) {
  if (mode) PL.push({ pts, h, mode });
  for (const [ctx, c] of tar ? [[gc, col], [gk, '#fff']] as [CanvasRenderingContext2D, string][] : [[gc, col]] as [CanvasRenderingContext2D, string][]) {
    worldOn(ctx);
    ctx.strokeStyle = c; ctx.lineWidth = 2 * h; ctx.lineCap = ctx.lineJoin = 'round';
    strokeLine(ctx, pts);
  }
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az);
    if (L < 0.01) continue;
    for (let s = 0; s <= L; s += 1) {
      const x = ax + (bx - ax) * s / L, z = az + (bz - az) * s / L;
      for (let o = -h; o <= h; o += 1) occSet(x + (az - bz) / L * o, z + (bx - ax) / L * o, 1);
    }
  }
}
// The point at arc length r along a polyline, and its direction.
function along(pts: Poly, r: number) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az);
    if (L < 1e-6) continue;
    if (r <= L) return { x: ax + (bx - ax) * r / L, z: az + (bz - az) * r / L, dx: (bx - ax) / L, dz: (bz - az) / L };
    r -= L;
  }
  return null;
}
const lenOf = (pts: Poly) => { let L = 0; for (let i = 0; i + 1 < pts.length; i++) L += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); return L; };
// Paths and tracks first, then cycle paths, then roads from small to large; tunnels stay off the map.
function roads() {
  const order = [10, 8, 9, 7, 11, 6, 5, 4, 3, 2, 1];
  for (const c of order) for (const r of ROADS) {
    if (r.c !== c || r.f & 2 || r.pts.length < 2) continue;
    if (c === 10) polyRoad(r.pts, RW[c], null, '#6e6c68', false);
    else if (c === 8) polyRoad(r.pts, RW[c], null, '#6b6250', false);
    else if (c === 9) polyRoad(r.pts, RW[c], null, '#5a2e28');
    else if (c === 11) polyRoad(r.pts, RW[c], 'auto', '#8a857c');
    else polyRoad(r.pts, RW[c], RMODE[c] ?? 'none');
  }
}
// A grid of road segments, for finding the street a house faces.
const SEGS = new Map<string, number[][]>(), SEGC = 25;
function indexRoads() {
  for (const { pts, h } of PL) for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    for (let x = Math.min(ax, bx) - SEGC; x <= Math.max(ax, bx) + SEGC; x += SEGC) for (let z = Math.min(az, bz) - SEGC; z <= Math.max(az, bz) + SEGC; z += SEGC) {
      const k = `${Math.floor(x / SEGC)},${Math.floor(z / SEGC)}`;
      if (!SEGS.has(k)) SEGS.set(k, []);
      SEGS.get(k)!.push([ax, az, bx, bz, h]);
    }
  }
}
// Distance from a point to the nearest road edge, or far when none is close.
function roadDist(x: number, z: number) {
  const L = SEGS.get(`${Math.floor(x / SEGC)},${Math.floor(z / SEGC)}`);
  let d = 99;
  if (L) for (const [ax, az, bx, bz, h] of L) {
    const dx = bx - ax, dz = bz - az, ll = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / ll));
    d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t) - h);
  }
  return d;
}
/* ---------- end roads ---------- */

/* ---------- buildings from footprints ---------- */
// A footprint that is not a box: straight walls and a flat roof.
function prism(ps: Poly, b: number, seed: number, kind: number, win: boolean) {
  const pos: number[] = [], uv: number[] = [], inf: number[] = [];
  for (let i = 0; i < ps.length; i++) {
    const [ax, az] = ps[i], [bx, bz] = ps[(i + 1) % ps.length], L = Math.hypot(bx - ax, bz - az);
    if (L < 0.05) continue;
    for (const [x, y, z, u] of [[ax, 0, az, 0], [bx, 0, bz, L], [bx, b, bz, L], [ax, 0, az, 0], [bx, b, bz, L], [ax, b, az, 0]]) {
      pos.push(x, QUAY + y, z); uv.push(u, y); inf.push(win && L > 3 ? L : 0, b, seed, kind);
    }
  }
  const cap = new THREE.ShapeGeometry(new THREE.Shape(ps.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, QUAY + b, 0).toNonIndexed();
  const cp = cap.attributes.position.array;
  for (let i = 0; i < cp.length; i += 3) { pos.push(cp[i], cp[i + 1], cp[i + 2]); uv.push(0, 0); inf.push(0, b, seed, kind); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aUV', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aInfo', new THREE.Float32BufferAttribute(inf, 4));
  g.computeVertexNormals();
  return g;
}
// Shops, cafés and frituren light their buildings from inside.
const LIT_POI = new Set(['pub', 'bar', 'cafe', 'restaurant', 'bakery', 'butcher', 'pharmacy', 'hairdresser', 'greengrocer', 'newsagent', 'photo', 'convenience', 'bicycle', 'bank', 'alcohol', 'supermarket', 'seafood', 'doctors']);
function buildings() {
  const schools = LUSE.filter(l => l.c === 19);
  const shops = POI.filter(p => LIT_POI.has(p.k) || p.k === 'fast_food');
  for (const b of BLD) {
    if (b.skip || b.ps.length < 3 || b.A < 6) continue;
    const o = obb(b.ps);
    if (!o) continue;
    const seed = rnd() * 100, rect = b.A / o.A > 0.82;
    let t = b.t;
    if (schools.some(s => inPoly(s.ps, ...b.c))) t = 11;
    const shop = shops.find(p => inPoly(b.ps, p.x, p.z));
    // The front is the box side nearest a road.
    const mids = [[0.5, 0], [0.5, 1], [0, 0.5], [1, 0.5]].map(([a, c]) => roadDist(o.o[0] + o.u[0] * o.lu * a + o.v[0] * o.lv * c, o.o[1] + o.u[1] * o.lu * a + o.v[1] * o.lv * c));
    const fi = mids.indexOf(Math.min(...mids));
    let w: number, d: number, ox: number, oz: number, back: V3;
    if (fi < 2) {
      w = o.lu; d = o.lv;
      const sgn = fi === 0 ? 1 : -1, st = fi === 0 ? o.o : [o.o[0] + o.v[0] * o.lv + o.u[0] * o.lu, o.o[1] + o.v[1] * o.lv + o.u[1] * o.lu];
      back = [o.v[0] * sgn, 0, o.v[1] * sgn]; [ox, oz] = st;
    } else {
      w = o.lv; d = o.lu;
      const sgn = fi === 2 ? 1 : -1, st = fi === 2 ? [o.o[0] + o.v[0] * o.lv, o.o[1] + o.v[1] * o.lv] : [o.o[0] + o.u[0] * o.lu, o.o[1] + o.u[1] * o.lu];
      back = [o.u[0] * sgn, 0, o.u[1] * sgn]; [ox, oz] = st;
    }
    // Footprints go on the occupancy grid; trees keep off them.
    for (let a = 0; a < o.lu; a += 1.5) for (let c = 0; c < o.lv; c += 1.5) {
      const x = o.o[0] + o.u[0] * a + o.v[0] * c, z = o.o[1] + o.u[1] * a + o.v[1] * c;
      if (inPoly(b.ps, x, z)) occSet(x, z, 2);
    }
    worldOn(gc);
    gc.strokeStyle = 'rgba(0,0,0,0.22)'; gc.lineWidth = 2.6; gc.lineJoin = 'round';
    gc.beginPath(); gc.moveTo(...b.ps[0]); for (const p of b.ps.slice(1)) gc.lineTo(...p); gc.closePath(); gc.stroke();
    // Height and roof by kind and size.
    let kind = brickKind(), eaves: number, rh = 0, win = true, gable = false;
    const lvH = b.lv ? b.lv * 2.9 + 0.4 : 0;
    if (b.A < 35 || t === 4 || t === 5) { kind = t === 5 ? METAL : BRICK; eaves = 2.6; rh = b.A < 35 ? 0.5 : 0; win = false; }
    else if (t === 8 || (t === 0 && b.A > 900) || t === 7) { kind = METAL; eaves = t === 7 ? 3 : 7 + 2 * rnd(); rh = 1.4; win = false; }
    else if (t === 6) { kind = BRICK; eaves = 4.5; rh = Math.min(6, d * 0.5); win = false; gable = rnd() < 0.4; }
    else if (t === 9) { kind = b.A > 600 ? CONCRETE : RENDER; eaves = lvH || (b.A > 600 ? 6 : 4.5); win = b.A <= 600; }
    else if (t === 11) { kind = SCHOOL_K; eaves = lvH || 7; rh = rnd() < 0.4 ? 3 : 0; }
    else if (t === 12) { kind = BRICK; eaves = 4.2; rh = 3.2; }
    else if (t === 10) { kind = CHURCH; eaves = 6; rh = 4; win = false; }
    else if (t === 3 || b.A > 450) { eaves = lvH || 8.7 + 3 * Math.floor(rnd() * 2); rh = rnd() < 0.5 ? 0 : 3; kind = rnd() < 0.5 ? BRICK : RENDER; }
    else if (w < 8 || t === 2) { eaves = lvH || 5.6 + 1.6 * rnd(); rh = Math.min(5, d * 0.42); gable = w < 8 && d > 10 && rnd() < 0.12; }
    else {
      const r = rnd();
      if (r < 0.35) { eaves = 3; rh = Math.min(5.5, d * 0.55); kind = rnd() < 0.55 ? RENDER : BRICK; }
      else if (r < 0.7) { eaves = 5.6 + 0.8 * rnd(); rh = Math.min(4.5, d * 0.4); }
      else if (r < 0.85) { eaves = 3.2; rh = Math.min(2.4, d * 0.25); }
      else { eaves = 6.2; rh = 0; kind = RENDER; }
      if (lvH) eaves = lvH;
    }
    if (b.rs === 3) rh = 0;
    if (b.h) { eaves = Math.max(2.4, b.h - rh); }
    if (shop) { kind = shop.k === 'fast_food' && b.A < 160 ? FRIT : STAM; win = true; }
    if (rect || kind === METAL) place(house(w, eaves, d, rect ? rh : 1.4, seed, kind, { win, gable, ext: false }), ox, oz, back);
    else parts.push(prism(b.ps, eaves, seed, kind, win));
  }
}
/* ---------- end buildings from footprints ---------- */

/* ---------- trees ---------- */
// Trees from the map: single trees, tree rows, woods and back gardens.
function trees(max: number) {
  const ok = (x: number, z: number) => occGet(x, z) === 0 && !inSq(SQ, x, z, 2) && Math.abs(x - canalX(z)) > canalW(z) + 3;
  for (let i = 0; i < OSM.trees.length; i += 2) { const x = OSM.trees[i] / OSM.q, z = OSM.trees[i + 1] / OSM.q; if (ok(x, z)) tree(x, z, 3 + 1.5 * rnd()); }
  for (const a of OSM.tr) {
    const pts = unpack(a), L = lenOf(pts);
    for (let s = 2; s < L; s += 7 + 3 * rnd()) { const p = along(pts, s); if (p && ok(p.x, p.z)) tree(p.x, p.z, 2.5 + 1.2 * rnd()); }
  }
  for (const l of LUSE) {
    if (treeN > max) break;
    const dens = l.c === 4 ? 70 : l.c === 6 ? 700 : l.c === 14 ? 400 : l.c === 10 ? 500 : 0;
    if (!dens) continue;
    const o = obb(l.ps)!, n = Math.min(l.c === 4 ? 900 : 120, Math.floor(l.A / dens));
    for (let i = 0; i < n; i++) {
      const u = rnd() * o.lu, v = rnd() * o.lv, x = o.o[0] + o.u[0] * u + o.v[0] * v, z = o.o[1] + o.u[1] * u + o.v[1] * v;
      if (inPoly(l.ps, x, z) && ok(x, z)) tree(x, z, l.c === 4 ? 3 + 2.5 * rnd() : 2.4 + 2 * rnd());
    }
  }
}
/* ---------- end trees ---------- */

/* ---------- places: the kermis, the station and the pitch ---------- */
// Lamps the places add to the network: colour, reach and an early mark.
const PLACE_LAMPS: Lamp[] = [];
const lampOf = (x: number, z: number, y: number, [L, C, h]: V3, gain: number, reach: number, mark = 0.18) => PLACE_LAMPS.push({ x, z, y, col: linFit(L, C, h).map(v => v * gain) as Rgb, reach, mark });
// Festoons and blinking lights: bulbs as points, with a colour and a chase phase each.
const BULBS: Bulb[] = [];
const bulb = (x: number, y: number, z: number, col: Rgb, ph = 0, kind = 0) => BULBS.push({ x, y, z, col, ph, kind });
// Where the kermis rides stand on the square.
// Where the rides and the two games stand on the square.
const KERMIS = { carousel: [195, -196], cars: [222, -198], shoot: [263, -183], ducks: [246.5, -176] };
// A local frame on the square: origin x, z; back points away from the front.
function frameAt(x: number, z: number, back: V3) {
  const B = new THREE.Vector3(...back), Ux = new THREE.Vector3().crossVectors(UP, B);
  return (u: number, v: number, d: number): V3 => [x + Ux.x * u + B.x * d, QUAY + v, z + Ux.z * u + B.z * d];
}
// The schietkraam: a red counter, a lit wall of targets, prizes hung along the top, three air rifles.
function shootingStall() {
  const [x, z] = KERMIS.shoot, back: V3 = [1, 0, 0], at = frameAt(x, z, back), g: THREE.BufferGeometry[] = [];
  g.push(tag(new THREE.BoxGeometry(10, 1.1, 0.6).translate(5, 0.55, 0.3), [0, 0, 1, PAINT]));
  g.push(tag(new THREE.BoxGeometry(10, 2.8, 0.2).translate(5, 1.4, 2.9), [10, 2.8, 2, SHOOT], true));
  for (const u of [0.07, 9.93]) g.push(tag(new THREE.BoxGeometry(0.15, 2.9, 3).translate(u, 1.45, 1.5), [0, 0, 1, PAINT]));
  g.push(tag(new THREE.BoxGeometry(10.4, 0.15, 3.4).translate(5, 3, 1.5), [0, 0, 1, PAINT]));
  g.push(tag(new THREE.BoxGeometry(10.4, 0.5, 0.06).translate(5.2, 0.25, 0.03), [10.4, 0.5, 1, AWNING], true).translate(-0.2, 2.5, -0.18));
  for (let row = 0; row < 2; row++) for (let u = 0.6; u < 9.6; u += 0.55) g.push(tag(new THREE.SphereGeometry(0.2, 8, 6).translate(u + row * 0.27, 2.5 - row * 0.45, 2.6), [0, 0, 0, PRIZE]));
  for (const u of [2, 5, 8]) g.push(tag(new THREE.BoxGeometry(0.06, 0.06, 0.95).translate(u, 1.14, 0.35), [0, 0, 0, STEEL]));
  place(g, x, z, back);
  for (let u = 0; u <= 10; u += 0.6) bulb(...at(u, 2.95, -0.2), [1, 0.85, 0.5], u * 2, 1);
  const [lx, , lz] = at(5, 2.4, 1.2);
  lampOf(lx, lz, 2.4, [0.9, 0.08, 80], 1.6, 13, 0.15);
}
// Eendjes vissen: a trough with a water channel round an island, under a canopy with prizes.
function duckStall() {
  const [x, z] = KERMIS.ducks, back: V3 = [0, 0, -1], at = frameAt(x, z, back), g: THREE.BufferGeometry[] = [];
  g.push(tag(new THREE.BoxGeometry(7, 0.85, 3.2).translate(3.5, 0.42, 1.6), [0, 0, 2, PAINT]));
  g.push(tag(new THREE.BoxGeometry(6.4, 0.04, 2.6).translate(3.5, 0.86, 1.6), [0, 0, 0, DUCKPOND]));
  g.push(tag(new THREE.BoxGeometry(4.4, 0.25, 0.9).translate(3.5, 0.98, 1.6), [0, 0, 1, PAINT]));
  for (const u of [0.1, 6.9]) for (const d of [0.1, 3.1]) g.push(tag(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 6).translate(u, 1.4, d), [0, 0, 0, STEEL]));
  g.push(tag(new THREE.BoxGeometry(7.4, 0.15, 3.6).translate(3.5, 2.9, 1.6), [0, 0, 4, PAINT]));
  g.push(tag(new THREE.BoxGeometry(7.4, 0.45, 0.06).translate(3.7, 0.22, 0.03), [7.4, 0.45, 7, AWNING], true).translate(-0.2, 2.45, -0.2));
  for (let u = 0.5; u < 6.6; u += 0.5) g.push(tag(new THREE.SphereGeometry(0.18, 8, 6).translate(u, 2.45, 3.2), [0, 0, 0, PRIZE]));
  place(g, x, z, back);
  for (let u = 0; u <= 7; u += 0.55) bulb(...at(u, 2.85, -0.2), [1, 0.85, 0.5], u * 2, 1);
  const [lx, , lz] = at(3.5, 2.4, 1.6);
  lampOf(lx, lz, 2.4, [0.9, 0.08, 80], 1.6, 13, 0.15);
}
// A stall: a lit counter under a striped awning.
function stall(x: number, z: number, a: number, seed: number) {
  const bx = Math.cos(a), bz = Math.sin(a);
  const body = tag(new THREE.BoxGeometry(4, 2.6, 2.4).translate(2, 1.3, 1.2), [4, 2.6, seed, FRIT], true);
  const awn = tag(new THREE.BoxGeometry(4.4, 0.08, 1.6).translate(2.2, 0, 0.8), [4.4, 1, seed, AWNING], true);
  awn.rotateX(0.35).translate(-0.2, 2.9, -1.3);
  place([body, awn], x, z, [bx, 0, bz]);
}
function kermis() {
  let s = 0;
  // A smoutebollen stall and two more behind the church; the games have their own stalls.
  for (const [x, z, a] of [[186, -172, Math.PI / 2], [176, -224, Math.PI / 2], [258, -224, Math.PI]]) {
    stall(x, z, a, ++s);
    lampOf(x + 2 * Math.sin(a), z - 2 * Math.cos(a), 2.6, [0.85, 0.1, 75], 1.4, 12, 0.15);
  }
  // The bumper cars run under a flat roof on six posts, with a coloured floor.
  const [bx, bz] = KERMIS.cars;
  for (const dx of [-7.6, 0, 7.6]) for (const dz of [-4.6, 4.6]) parts.push(tag(new THREE.CylinderGeometry(0.12, 0.12, 4.4, 6).translate(bx + dx, QUAY + 2.2, bz + dz), [0, 0, 0, STEEL]));
  parts.push(tag(new THREE.BoxGeometry(16.4, 0.5, 10.4).translate(bx, QUAY + 4.6, bz), [0, 0, 3, PAINT]));
  parts.push(tag(new THREE.BoxGeometry(15, 0.15, 9).translate(bx, QUAY + 0.08, bz), [0, 0, 0, BUMPER]));
  for (let i = 0; i <= 16; i++) for (const dz of [-5.2, 5.2]) bulb(bx - 8.2 + i * 1.025, QUAY + 4.35, bz + dz, [1, 0.8, 0.45], i * 0.6, 1);
  for (let i = 1; i < 10; i++) for (const dx of [-8.2, 8.2]) bulb(bx + dx, QUAY + 4.35, bz - 5.2 + i * 1.04, [1, 0.8, 0.45], i * 0.6, 1);
  lampOf(bx, bz, 4.2, [0.8, 0.14, 220], 2.0, 20);
  // The carousel's base stays still; its top turns.
  const [cx, cz] = KERMIS.carousel;
  parts.push(tag(new THREE.CylinderGeometry(5.3, 5.5, 0.7, 28).translate(cx, QUAY + 0.35, cz), [0, 0, 1, PAINT]));
  lampOf(cx, cz, 5, [0.75, 0.18, 350], 2.2, 22);
  shootingStall();
  duckStall();
  // Festoons cross the square between corner poles.
  const poles = [[186, -182], [258, -182], [258, -214], [186, -214]];
  for (const [x, z] of poles) parts.push(tag(new THREE.CylinderGeometry(0.1, 0.12, 6, 6).translate(x, QUAY + 3, z), [0, 0, 0, STEEL]));
  for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]]) {
    const [x0, z0] = poles[a], [x1, z1] = poles[b], n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.3);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      bulb(x0 + (x1 - x0) * t, QUAY + 5.9 - 1.6 * Math.sin(Math.PI * t), z0 + (z1 - z0) * t, ([[1, 0.25, 0.3], [1, 0.75, 0.2], [0.3, 0.7, 1], [0.4, 1, 0.5]] as Rgb[])[i % 4], i, 0);
    }
  }
}
// The station: platforms with shelters, overhead masts and the track.
// Track ways that meet end to end join into one line.
function joinLines(lines: Poly[]) {
  const out = lines.map(l => l.slice());
  const near = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.6;
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < out.length && !again; i++) for (let j = 0; j < out.length && !again; j++) {
      if (i === j) continue;
      const a = out[i], b = out[j];
      if (near(a[a.length - 1], b[0])) out[i] = a.concat(b.slice(1));
      else if (near(a[a.length - 1], b[b.length - 1])) out[i] = a.concat(b.slice(0, -1).reverse());
      else continue;
      out.splice(j, 1); again = true;
    }
  }
  return out;
}
const TRACKS = joinLines(OSM.rail.filter(r => r[0] === 1).map(r => unpack(r[2])));
const P_STATION = poiOf('station')!;
// The nearest point on a polyline: arc length, point and direction.
type Near = { d: number; s: number; x: number; z: number; dx: number; dz: number };
function nearOn(pts: Poly, x: number, z: number) {
  let best = { d: 1e9 } as Near, acc = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    if (L < 1e-6) continue;
    const t = Math.max(0, Math.min(L, ((x - ax) * dx + (z - az) * dz) / L));
    const px = ax + dx / L * t, pz = az + dz / L * t, d = Math.hypot(x - px, z - pz);
    if (d < best.d) best = { d, s: acc + t, x: px, z: pz, dx: dx / L, dz: dz / L };
    acc += L;
  }
  return best;
}
// The two tracks nearest the platforms carry the train; s = 0 is the stop.
const RAIL = (() => {
  const by = TRACKS.map(pts => ({ pts, n: nearOn(pts, P_STATION.x, P_STATION.z) })).sort((a, b) => a.n.d - b.n.d);
  const A = by[0], B = by.find(t => t !== A && Math.abs(t.n.d - A.n.d) > 2.5) ?? A;
  // Both tracks run the same way, so s grows in one direction on each.
  let bp = B.pts, nB = nearOn(bp, A.n.x, A.n.z);
  if (nB.dx * A.n.dx + nB.dz * A.n.dz < 0) { bp = bp.slice().reverse(); nB = nearOn(bp, A.n.x, A.n.z); }
  return { A: { pts: A.pts, s0: A.n.s }, B: { pts: bp, s0: nB.s }, o: [A.n.x, A.n.z], d: [A.n.dx, A.n.dz], cross: null as { s: number; x: number; z: number; d: Pt; half: number } | null };
})();
// The point and heading s metres from the stop along one track.
const railAt = (tr: { pts: Poly; s0: number }, s: number) => along(tr.pts, Math.max(0, tr.s0 + s)) ?? along(tr.pts, lenOf(tr.pts) - 0.01);
function railway() {
  const [ox, oz] = RAIL.o, [dx, dz] = RAIL.d, n = [-dz, dx];
  // Ballast under every track, then two steel rails on it.
  for (const pts of TRACKS) {
    worldOn(gc); gc.strokeStyle = '#5b5650'; gc.lineWidth = 4.6; gc.lineCap = 'butt'; strokeLine(gc, pts);
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az);
      if (L < 0.05 || Math.max(Math.abs(ax), Math.abs(bx)) > 1500 || Math.min(az, bz) > 1000 || Math.max(az, bz) < -2000) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L, yaw = Math.atan2(ux, uz);
      for (const s of [-0.72, 0.72]) parts.push(tag(new THREE.BoxGeometry(0.07, 0.14, L + 0.02).rotateY(yaw).translate((ax + bx) / 2 - uz * s, QUAY + 0.08, (az + bz) / 2 + ux * s), [0, 0, 0, STEEL]));
    }
  }
  // Platforms: a raised slab on each mapped platform, a shelter on its middle stretch.
  const PF = OSM.rail.filter(r => r[0] === 2).map(r => unpack(r[2]));
  for (const ps of PF) {
    const o = obb(ps);
    if (!o) continue;
    const c = boxC(o), long = o.lu >= o.lv, U = long ? o.u : o.v, L = Math.max(o.lu, o.lv), Wd = Math.min(o.lu, o.lv), yaw = Math.atan2(U[0], U[1]);
    parts.push(tag(new THREE.BoxGeometry(Wd, 0.8, L).rotateY(yaw).translate(c[0], QUAY + 0.4, c[1]), [0, 0, 0, CONCRETE]));
    parts.push(tag(new THREE.BoxGeometry(Math.max(2.4, Wd - 0.8), 0.18, L * 0.4).rotateY(yaw).translate(c[0], QUAY + 4.1, c[1]), [0, 0, 4, PAINT]));
    for (let s = -L * 0.2; s <= L * 0.2; s += 8) parts.push(tag(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 6).translate(c[0] + U[0] * s, QUAY + 2.4, c[1] + U[1] * s), [0, 0, 0, STEEL]));
    for (let s = -L * 0.42; s <= L * 0.42; s += 24) lampOf(c[0] + U[0] * s, c[1] + U[1] * s, 4.6, [0.93, 0.03, 230], 0.32, 13, 0.12);
  }
  // Overhead-line portals every 60 m along the carrying tracks.
  for (let s = -1000; s <= 1000; s += 60) {
    const a = railAt(RAIL.A, s), b = railAt(RAIL.B, s);
    if (!a || !b) continue;
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, half = Math.hypot(a.x - b.x, a.z - b.z) / 2 + 5, nx = -a.dz, nz = a.dx;
    for (const k of [-1, 1]) parts.push(tag(new THREE.BoxGeometry(0.3, 7.6, 0.3).translate(mx + nx * half * k, QUAY + 3.8, mz + nz * half * k), [0, 0, 0, STEEL]));
    parts.push(tag(new THREE.BoxGeometry(2 * half, 0.3, 0.3).rotateY(Math.atan2(-nz, nx)).translate(mx, QUAY + 7.4, mz), [0, 0, 0, STEEL]));
  }
  // A level crossing, where a road meets the tracks on the level near the station.
  let best = null;
  for (const r of ROADS) {
    if (r.c > 7 || r.f & 3) continue;
    for (const [x, z] of r.pts) {
      const q = nearOn(RAIL.A.pts, x, z);
      if (q.d < 4 && Math.abs(q.s - RAIL.A.s0) < 1500 && (!best || Math.abs(q.s - RAIL.A.s0) < Math.abs(best.s - RAIL.A.s0))) best = q;
    }
  }
  if (best) {
    const qb = nearOn(RAIL.B.pts, best.x, best.z), mx = (best.x + qb.x) / 2, mz = (best.z + qb.z) / 2, half = qb.d / 2 + 8;
    RAIL.cross = { s: best.s - RAIL.A.s0, x: mx, z: mz, d: [best.dx, best.dz], half };
    const nx = -best.dz, nz = best.dx;
    for (const k of [-1, 1]) for (const s of [-1, 1]) {
      const x = mx + nx * half * k + best.dx * s * 5.5, z = mz + nz * half * k + best.dz * s * 5.5;
      parts.push(tag(new THREE.CylinderGeometry(0.1, 0.1, 3, 6).translate(x, QUAY + 1.5, z), [0, 0, 0, STEEL]));
      for (const e of [-0.3, 0.3]) bulb(x + nx * e, QUAY + 2.8, z + nz * e, [1, 0.08, 0.04], e > 0 ? 0 : Math.PI, 2);
    }
  }
}
// The village pitch: the mapped pitch nearest the sports park, mown and lined, with floodlights and a stand.
const PITCH_L = (() => {
  const sp = poiOf('sports_centre', 'Sportpark Drogenbrood') ?? { x: -470, z: 0 };
  return LUSE.filter(l => l.c === 13 && l.A > 4000 && l.A < 12000).sort((a, b) => dist2(centroid(a.ps), sp.x, sp.z) - dist2(centroid(b.ps), sp.x, sp.z))[0];
})();
let PITCH: Pt = [-470, 0], PITCH_V: Pt = [0, 1];
function voetbal() {
  if (!PITCH_L) return;
  const o = obb(PITCH_L.ps)!, c = boxC(o), long = o.lu >= o.lv, L = long ? o.u : o.v, Wv = long ? o.v : o.u;
  const hl = Math.min(52, Math.max(o.lu, o.lv) / 2 - 3), hw = Math.min(33, Math.min(o.lu, o.lv) / 2 - 3);
  PITCH = c; PITCH_V = Wv;
  const at = (a: number, b: number): Pt => [c[0] + L[0] * a + Wv[0] * b, c[1] + L[1] * a + Wv[1] * b];
  frameOn(gc, c[0], c[1], L[0], L[1], Wv[0], Wv[1]);
  for (let i = 0; i < 10; i++) { gc.fillStyle = i % 2 ? '#4b8a3a' : '#559a42'; gc.fillRect(-hl + i * hl / 5, -hw, hl / 5, 2 * hw); }
  gc.strokeStyle = '#d8e0d0'; gc.lineWidth = 0.4;
  gc.strokeRect(-hl + 2, -hw + 1, 2 * hl - 4, 2 * hw - 2);
  gc.beginPath(); gc.moveTo(0, -hw + 1); gc.lineTo(0, hw - 1); gc.stroke();
  gc.beginPath(); gc.arc(0, 0, 9.15, 0, 6.283); gc.stroke();
  for (const s of [-1, 1]) gc.strokeRect(s > 0 ? hl - 2 - 16.5 : -hl + 2, -20, 16.5, 40);
  worldOn(gc);
  const yawW = Math.atan2(Wv[0], Wv[1]), yawL = Math.atan2(L[0], L[1]);
  for (const s of [-1, 1]) {
    for (const e of [-3.66, 3.66]) { const [px, pz] = at(s * (hl - 2), e); parts.push(tag(new THREE.BoxGeometry(0.12, 2.44, 0.12).translate(px, QUAY + 1.22, pz), [0, 0, 5, PAINT])); }
    const [gx, gz] = at(s * (hl - 2), 0);
    parts.push(tag(new THREE.BoxGeometry(0.12, 0.12, 7.44).rotateY(yawW).translate(gx, QUAY + 2.44, gz), [0, 0, 5, PAINT]));
  }
  for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
    const [mx, mz] = at(sa * (hl - 6), sb * (hw + 7));
    parts.push(tag(new THREE.CylinderGeometry(0.25, 0.4, 24, 8).translate(mx, QUAY + 12, mz), [0, 0, 0, STEEL]));
    const bank = new THREE.BoxGeometry(3.2, 1.6, 0.4);
    bank.rotateX(-0.7).rotateY(yawW + (sb > 0 ? 0 : Math.PI)).translate(mx, QUAY + 24.4, mz);
    parts.push(tag(bank, [0, 0, 6, PAINT]));
    for (const d of [-0.9, 0.9]) bulb(mx + L[0] * d, QUAY + 24.2, mz + L[1] * d, [1, 0.97, 0.9], 0, 3);
    const [lx, lz] = at(sa * (hl - 8), sb * (hw + 5));
    lampOf(lx, lz, 23.5, [0.95, 0.03, 240], 12, 95, 0.25);
  }
  // A small covered stand on one long side.
  const [sx, sz] = at(0, -(hw + 6));
  parts.push(tag(new THREE.BoxGeometry(30, 2, 4).rotateY(yawL + Math.PI / 2).translate(sx, QUAY + 1, sz), [0, 0, 0, CONCRETE]));
  parts.push(tag(new THREE.BoxGeometry(31, 0.2, 5).rotateX(0.18).rotateY(yawL + Math.PI / 2).translate(sx, QUAY + 4.6, sz), [0, 0, 3, PAINT]));
  for (let i = 0; i <= 6; i++) { const [px, pz] = at(-15 + i * 5, -(hw + 4.2)); parts.push(tag(new THREE.CylinderGeometry(0.08, 0.08, 4.4, 6).translate(px, QUAY + 2.2, pz), [0, 0, 0, STEEL])); }
}
// A staande wip: the archers' mast of a West Flemish gilde, feather birds on its top perches.
// It stands on the nearest open lawn to the kerkplein.
let WIP: Pt | null = null;
function wip() {
  const free = (x: number, z: number) => { for (let a = -14; a <= 14; a += 2) for (let b = -14; b <= 14; b += 2) if (occGet(x + a, z + b) !== 0) return false; return true; };
  const lawns = LUSE.filter(l => [2, 3, 14].includes(l.c) && l.A > 1500).sort((a, b) => dist2(centroid(a.ps), ...SQ.C) - dist2(centroid(b.ps), ...SQ.C));
  for (const l of lawns) {
    const o = obb(l.ps)!;
    for (let i = 0; i < 40 && !WIP; i++) {
      const u = (0.2 + 0.6 * rnd()) * o.lu, v = (0.2 + 0.6 * rnd()) * o.lv, x = o.o[0] + o.u[0] * u + o.v[0] * v, z = o.o[1] + o.u[1] * u + o.v[1] * v;
      if (inPoly(l.ps, x, z) && !inSq(SQ, x, z, 10) && free(x, z)) WIP = [x, z];
    }
    if (WIP) break;
  }
  if (!WIP) return;
  const [x, z] = WIP;
  reserve(x - 14, z - 14, x + 14, z + 14, 2);
  // A tapered steel mast, 27 m tall.
  parts.push(tag(new THREE.CylinderGeometry(0.16, 0.42, 27, 8).translate(x, QUAY + 13.5, z), [0, 0, 0, STEEL]));
  // Three tiers of perches: a cross of bars, each bar set with pins, a feather bird on every pin.
  const cols = [1, 5, 2, 5];
  for (let t = 0; t < 3; t++) {
    const y = QUAY + 24.2 + t * 1.2, w = 3.2 - t * 0.9;
    for (const a of [0, Math.PI / 2]) {
      parts.push(tag(new THREE.BoxGeometry(2 * w, 0.07, 0.07).rotateY(a).translate(x, y, z), [0, 0, 0, STEEL]));
      for (let i = -3; i <= 3; i++) {
        if (!i) continue;
        const ox = Math.cos(a) * i * w / 3, oz = -Math.sin(a) * i * w / 3;
        parts.push(tag(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 4).translate(x + ox, y + 0.25, z + oz), [0, 0, 0, STEEL]));
        parts.push(tag(new THREE.ConeGeometry(0.13, 0.42, 6).translate(x + ox, y + 0.68, z + oz), [0, 0, cols[(i + t + 4) % 4], PAINT]));
      }
    }
  }
  // The top bird sits alone on a spike above the perches.
  parts.push(tag(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 4).translate(x, QUAY + 27.6, z), [0, 0, 0, STEEL]));
  parts.push(tag(new THREE.ConeGeometry(0.2, 0.6, 6).translate(x, QUAY + 28.5, z), [0, 0, 2, PAINT]));
  bulb(x, QUAY + 29, z, [1, 0.05, 0.03], 0, 3);
  // At the foot: the archers' shelter, a low roof on posts, and the gilde's small clubhouse.
  const back: V3 = [Math.cos(0.6), 0, Math.sin(0.6)], at = frameAt(x, z, back);
  for (const u of [-3, 3]) for (const d of [7, 11]) parts.push(tag(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 6).translate(...at(u, 1.3, d)), [0, 0, 0, STEEL]));
  parts.push(tag(new THREE.BoxGeometry(7, 0.15, 5).rotateY(Math.atan2(back[0], back[2])).translate(...at(0, 2.65, 9)), [0, 0, 6, PAINT]));
  place(house(8, 2.8, 5, 1.8, 77.7, BRICK, { ext: false }), ...at(-4, 0, 14).filter((_, i) => i !== 1) as Pt, back);
  lampOf(...at(0, 0, 9).filter((_, i) => i !== 1) as Pt, 2.4, [0.85, 0.1, 75], 1.2, 14, 0.15);
}
// Pigeon lofts: stained sheds at the far end of back gardens, a landing cage on the roof.
const LOFTS: Pt[] = [];
function loft(x: number, z: number, f: number) {
  const back: V3 = [Math.cos(f), 0, Math.sin(f)], s = rnd() * 100;
  const g = [
    tag(new THREE.BoxGeometry(4, 2.2, 2.4).translate(2, 1.5, 1.2), [0, 0, s, WOOD]),
    tag(new THREE.BoxGeometry(4.3, 0.12, 2.9).rotateX(-0.18).translate(2, 2.75, 1.2), [0, 0, 6, PAINT]),
    tag(new THREE.BoxGeometry(1.6, 0.6, 0.7).translate(2, 3.05, 0.25), [0, 0, 0, BIKES]),
    tag(new THREE.BoxGeometry(2.2, 0.05, 0.4).translate(2, 2.55, -0.15), [0, 0, 5, PAINT]),
  ];
  for (const u of [0.2, 3.8]) for (const d of [0.2, 2.2]) g.push(tag(new THREE.BoxGeometry(0.12, 0.4, 0.12).translate(u, 0.2, d), [0, 0, 0, WOOD]));
  place(g, x - Math.sin(f) * 2 - back[0] * 1.2, z + Math.cos(f) * 2 - back[2] * 1.2, back);
}
function lofts(n: number) {
  const gardens = LUSE.filter(l => l.c === 6).sort((a, b) => dist2(centroid(a.ps), ...SQ.C) - dist2(centroid(b.ps), ...SQ.C));
  for (const l of gardens) {
    if (LOFTS.length >= n) break;
    const o = obb(l.ps)!;
    for (let i = 0; i < 30 && LOFTS.length < n; i++) {
      const u = rnd() * o.lu, v = rnd() * o.lv, x = o.o[0] + o.u[0] * u + o.v[0] * v, z = o.o[1] + o.u[1] * u + o.v[1] * v;
      if (!inPoly(l.ps, x, z) || inSq(SQ, x, z, 8) || roadDist(x, z) < 14) continue;
      let ok = true, house = false;
      for (let a = -3; a <= 3 && ok; a += 1.5) for (let b = -3; b <= 3; b += 1.5) if (occGet(x + a, z + b) !== 0) { ok = false; break; }
      // A loft stands behind a house: one lies within 24 m.
      for (let a = -24; a <= 24 && ok && !house; a += 4) for (let b = -24; b <= 24; b += 4) if (occGet(x + a, z + b) === 2) { house = true; break; }
      if (!ok || !house || LOFTS.some(q => Math.hypot(q[0] - x, q[1] - z) < 60)) continue;
      const f = rnd() * 6.283;
      LOFTS.push([x, z]);
      reserve(x - 3, z - 3, x + 3, z + 3, 2);
      loft(x, z, f);
    }
  }
}
const CHAPELS: Pt[] = [];
// Kapelletjes: a small white chapel at a crossroads out in the fields, a candle behind its grille, a lime each side.
function chapels(n: number) {
  const cnt = new Map<string, number>(), key = (p: Pt) => `${Math.round(p[0])},${Math.round(p[1])}`;
  for (const r of ROADS) if (r.c >= 4 && r.c <= 8 && !(r.f & 3)) for (const p of r.pts) cnt.set(key(p), (cnt.get(key(p)) ?? 0) + 1);
  const junctions = [...cnt].filter(([, c]) => c >= 3).map(([k]) => k.split(',').map(Number))
    .filter(([x, z]) => { const d = Math.hypot(x - SQ.C[0], z - SQ.C[1]); return d > 450 && d < 1300 && Math.abs(x) < 1450 && z > -1950 && z < 950; })
    .sort((a, b) => Math.abs(Math.hypot(a[0] - SQ.C[0], a[1] - SQ.C[1]) - 700) - Math.abs(Math.hypot(b[0] - SQ.C[0], b[1] - SQ.C[1]) - 700));
  const made = CHAPELS;
  for (const [jx, jz] of junctions) {
    if (made.length >= n || made.some(m => Math.hypot(m[0] - jx, m[1] - jz) < 500)) continue;
    for (const a of [0.785, 2.356, 3.927, 5.498]) {
      const x = jx + Math.cos(a) * 9, z = jz + Math.sin(a) * 9;
      let ok = roadDist(x, z) > 2.5;
      for (let p = -3; p <= 3 && ok; p += 1.5) for (let q = -3; q <= 3; q += 1.5) if (occGet(x + p, z + q) === 2) { ok = false; break; }
      if (!ok) continue;
      // The front faces the junction.
      const back: V3 = [Math.cos(a), 0, Math.sin(a)], ux = back[2], uz = -back[0];
      place(house(2.6, 3, 2.8, 2.2, 31.7, RENDER, { win: false, gable: true, ext: false }), x - ux * 1.3 - back[0] * 1.4, z - uz * 1.3 - back[2] * 1.4, back);
      const at = (u: number, y: number, d: number): V3 => [x + ux * u + back[0] * d, QUAY + y, z + uz * u + back[2] * d];
      // The grille: a dark niche across the front, a candle glowing inside.
      parts.push(tag(new THREE.BoxGeometry(1, 1.6, 0.06).rotateY(Math.atan2(back[0], back[2])).translate(...at(0, 1.3, -1.43)), [0, 0, 6, PAINT]));
      bulb(...at(0, 1.05, -1.3), [1, 0.62, 0.25], rnd() * 6, 7);
      lampOf(...at(0, 0, -2.2).filter((_, i) => i !== 1) as Pt, 1.2, [0.8, 0.12, 65], 0.35, 7, 0.12);
      // A small iron cross on the gable peak.
      parts.push(tag(new THREE.BoxGeometry(0.06, 0.7, 0.06).translate(...at(0, 5.55, -1.4)), [0, 0, 0, STEEL]));
      parts.push(tag(new THREE.BoxGeometry(0.4, 0.06, 0.06).rotateY(Math.atan2(back[0], back[2]) + Math.PI / 2).translate(...at(0, 5.7, -1.4)), [0, 0, 0, STEEL]));
      for (const u of [-4.5, 4.5]) { const [tx, , tz] = at(u, 0, 0.5); tree(tx, tz, 3.4 + 0.6 * rnd()); }
      reserve(x - 6, z - 6, x + 6, z + 6, 2);
      made.push([jx, jz]);
      break;
    }
  }
}
// The war memorial from the map: a stone column on stepped plinths, lit from its foot.
function gedenkzuil() {
  const m = POI.find(p => p.k === 'memorial');
  if (!m) return;
  const { x, z } = m, st = (g: THREE.BufferGeometry, y: number) => parts.push(tag(g.translate(x, QUAY + y, z), [0, 0, 41.3, CHURCH]));
  st(new THREE.BoxGeometry(3.4, 0.3, 3.4), 0.15);
  st(new THREE.BoxGeometry(2.4, 0.5, 2.4), 0.55);
  st(new THREE.BoxGeometry(1.3, 1.4, 1.3), 1.5);
  st(new THREE.CylinderGeometry(0.38, 0.45, 5.2, 12), 4.8);
  st(new THREE.BoxGeometry(1, 0.35, 1), 7.55);
  st(new THREE.ConeGeometry(0.3, 0.9, 4).rotateY(Math.PI / 4), 8.15);
  for (const a of [0.4, 3.5]) lampOf(x + Math.cos(a) * 2.2, z + Math.sin(a) * 2.2, 0.4, [0.92, 0.04, 85], 0.5, 9, 0.15);
  reserve(x - 3, z - 3, x + 3, z + 3, 2);
}
// Rotondekunst: the toy's paper boat in corten steel, 8 m long, on the roundabout nearest the church.
let ROTONDE: V3 | null = null;
function rotonde() {
  let best: Pt | null = null;
  for (const r of ROADS) {
    const p = r.pts, n = p.length;
    if (n < 6 || Math.hypot(p[0][0] - p[n - 1][0], p[0][1] - p[n - 1][1]) > 1) continue;
    const c = centroid(p), rad = p.reduce((s, q) => s + Math.hypot(q[0] - c[0], q[1] - c[1]), 0) / n;
    if (rad < 40 && dist2(c, ...SQ.C) < 400 * 400 && (!best || dist2(c, ...SQ.C) < dist2(best, ...SQ.C))) best = c;
  }
  if (!best) return;
  const [x, z] = best;
  // The island fills the ring road's inner edge.
  let rin = 99;
  for (const r of ROADS) if (r.c <= 7) for (const q of r.pts) rin = Math.min(rin, Math.hypot(q[0] - x, q[1] - z));
  const R = Math.max(4, Math.min(12, rin - 4.3));
  ROTONDE = [x, z, R];
  reserve(x - R, z - R, x + R, z + R, 2);
  worldOn(gc);
  gc.fillStyle = '#8a857c'; gc.beginPath(); gc.arc(x, z, R + 0.4, 0, 6.283); gc.fill();
  // A kerb ring and a low grass mound.
  parts.push(tag(new THREE.CylinderGeometry(R + 0.3, R + 0.3, 0.25, 40, 1, true).translate(x, QUAY + 0.12, z), [0, 0, 0, CONCRETE]));
  // The dome's sphere is sized so its rim meets the kerb; it rises 0.6 m.
  const Rs = R / Math.sin(0.5), sy = 0.6 / (Rs * (1 - Math.cos(0.5)));
  parts.push(tag(new THREE.SphereGeometry(Rs, 40, 6, 0, 6.283, 0, 0.5).scale(1, sy, 1).translate(x, QUAY + 0.05 - Rs * Math.cos(0.5) * sy, z), [0, 0, 7, TREE]));
  // The bow points at the church; the boat rides a little bow-up, as on a swell.
  const dx = TOWER_C[0] - x, dz = TOWER_C[1] - z;
  const boat = boatGeometry().scale(6.5, 6.5, 6.5).rotateZ(0.14).rotateX(0.08).rotateY(Math.atan2(-dz, dx)).translate(x, QUAY + 0.7, z);
  parts.push(tag(boat, [0, 0, 0, CORTEN]));
  // Six ground spots round the boat.
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.3; bulb(x + Math.cos(a) * R * 0.8, QUAY + 0.55, z + Math.sin(a) * R * 0.8, [1, 0.85, 0.6], 0, 3); }
}
/* ---------- end places ---------- */

/* ---------- layout ---------- */
landuse();
roads();
indexRoads();
kerkplein();
churchOn(CH_M, 0.85);
buildings();
// The kerkplein: grey cobbles from the church wall to the far kerb.
frameOn(gc, SQ.C[0], SQ.C[1], SQ.U[0], SQ.U[1], SQ.V[0], SQ.V[1]);
gc.fillStyle = '#8a857c'; gc.fillRect(-SQH[0], -SQH[1] - 2, 2 * SQH[0], 2 * SQH[1] + 2);
worldOn(gc);
// The kermis is laid out in the old square's frame; this matrix sets it on the new square.
const SQ_PHI = Math.atan2(SQ.V[0], SQ.V[1]);
const SQM = new THREE.Matrix4().makeTranslation(SQ.C[0], 0, SQ.C[1]).multiply(new THREE.Matrix4().makeRotationY(SQ_PHI)).multiply(new THREE.Matrix4().makeTranslation(-222, 0, 195));
const sqP = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(SQM);
{
  const p0 = parts.length, b0 = BULBS.length, l0 = PLACE_LAMPS.length;
  staminee(); frietkot(); kermis();
  for (const g of parts.slice(p0)) g.applyMatrix4(SQM);
  for (const b of BULBS.slice(b0)) { const v = sqP(b.x, b.y, b.z); b.x = v.x; b.y = v.y; b.z = v.z; }
  for (const l of PLACE_LAMPS.slice(l0)) { const v = sqP(l.x, 0, l.z); l.x = v.x; l.z = v.z; }
}
// Lime trees along the square's far edge.
for (let s = -SQH[0] + 4; s <= SQH[0] - 4; s += 9) tree(SQ.C[0] + SQ.U[0] * s + SQ.V[0] * (SQH[1] + 1), SQ.C[1] + SQ.U[1] * s + SQ.V[1] * (SQH[1] + 1), 3.2 + 0.6 * rnd());
voetbal();
railway();
wip();
lofts(28);
chapels(2);
gedenkzuil();
rotonde();
bridge(); walls(); posts();
poplars(1000, -2000);
// A belt of round trees along the far towpath, open near the village.
for (let z = 1000; z > -2000; z -= 10 + 4 * rnd()) {
  const x = canalX(z) + canalW(z) + 5.5;
  if (Math.abs(z - ROAD_Z) > 40 && occGet(x, z) === 0) tree(x, z, 2.6 + 1.8 * rnd());
}
trees(7000);
treeLine(-1600, -2050, 1600, -2050, 14);
// Beyond the tree lines: neighbouring villages, each round its church spire, and a row of turbines.
function farVillage(cx: number, cz: number, r: number, n: number) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.283, q = r * Math.sqrt(rnd()), w = 7 + 7 * rnd(), f = rnd() * 6.283;
    place(house(w, 4 + 2.5 * rnd(), 9, 3 + 2 * rnd(), rnd() * 100, rnd() < 0.3 ? RENDER : BRICK), cx + Math.cos(a) * q, cz + Math.sin(a) * q, [Math.cos(f), 0, Math.sin(f)]);
  }
  for (let i = 0; i < n * 2; i++) {
    const a = rnd() * 6.283, q = r * Math.sqrt(rnd());
    bulb(cx + Math.cos(a) * q, QUAY + 2 + 6 * rnd(), cz + Math.sin(a) * q, rnd() < 0.5 ? [1, 0.6, 0.25] : [1, 0.85, 0.6], 0.2 + 0.3 * rnd(), 4);
  }
  parts.push(tag(new THREE.BoxGeometry(9, 32, 9).translate(cx, QUAY + 16, cz), [0, 0, 41.3, CHURCH]));
  parts.push(tag(new THREE.ConeGeometry(6, 28, 8).translate(cx, QUAY + 46, cz), [0, 0, 41.3, CHURCH]));
  bulb(cx, QUAY + 25, cz, [1, 0.55, 0.22], 0, 6);
}
for (const [x, z, r] of [[-700, -2500, 200], [1900, -2300, 220], [-2600, -3600, 260], [1200, -4800, 320], [4200, -2600, 300], [-4200, -900, 240], [3800, 900, 260], [-1800, 3200, 220], [200, -7000, 420]]) farVillage(x, z, r, Math.round(r / 7));
// Turbines: a white tower, a nacelle, three blades, a blinking red light on top.
for (let i = 0; i < 4; i++) {
  const x = 2300 + i * 420, z = -3200 + i * 160, a = rnd() * 6.283;
  parts.push(tag(new THREE.CylinderGeometry(1.6, 2.6, 100, 10).translate(x, QUAY + 50, z), [0, 0, 5, PAINT]));
  parts.push(tag(new THREE.BoxGeometry(4, 4, 11).translate(x, QUAY + 101, z + 2), [0, 0, 5, PAINT]));
  for (let b = 0; b < 3; b++) parts.push(tag(new THREE.BoxGeometry(2.2, 46, 0.6).translate(0, 23, 0).rotateZ(a + (b * 2 * Math.PI) / 3).translate(x, QUAY + 101, z - 4), [0, 0, 5, PAINT]));
  bulb(x, QUAY + 104, z + 2, [1, 0.05, 0.03], i * 0.37, 5);
}
treeLine(1550, 1000, 1550, -2000, 12);
treeLine(-1550, 1000, -1550, -2000, 12);
// Fixed lights take their places now the village is laid out.
{
  const st = railAt(RAIL.A, 0)!, n = [-st.dz, st.dx];
  const yard = BLD.filter(b => b.t === 8 && dist2(b.c, 0, 0) < 700 * 700).sort((a, b) => b.A - a.A)[0];
  const farms = LUSE.filter(l => l.c === 7).map(l => centroid(l.ps)).sort((a, b) => dist2(a, 0, -300) - dist2(b, 0, -300));
  const at = (x: number, y: number, z: number): V3 => [x, y, z];
  const f = sqP(254, 0, -166), s = sqP(176, 0, -193);
  const tw = TOWER_C, Vs = SQ.V;
  const P = [
    at(f.x, 2.5, f.z), at(s.x, 3, s.z),
    at(st.x + n[0] * 8 - st.dx * 20, 6, st.z + n[1] * 8 - st.dz * 20), at(st.x + n[0] * 8 + st.dx * 20, 6, st.z + n[1] * 8 + st.dz * 20),
    at(tw[0] - CH.U[0] * 12, 1.5, tw[1] - CH.U[1] * 12), at(tw[0] + Vs[0] * 12, 1.5, tw[1] + Vs[1] * 12),
    at(farms[0]?.[0] ?? 400, 6, farms[0]?.[1] ?? -300), at(farms[1]?.[0] ?? -350, 6, farms[1]?.[1] ?? -330),
    at(yard?.c[0] ?? 250, 9, yard?.c[1] ?? 290),
  ];
  VENUES.forEach((v, i) => { v.p = P[i]; const L = U.uLamp.value[TAPS + i]; L.x = v.p[0]; L.y = QUAY + v.p[1]; L.z = v.p[2]; });
}
// Road detail over the centre, about 0.43 m a pixel: red marks paint, green marks kerbs, blue marks cycle paths.
const DW = { x0: -260, z0: -260, size: 1320, px: 3072 };
const detTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = DW.px;
  const g = c.getContext('2d')!, k = DW.px / DW.size;
  g.fillStyle = '#000'; g.fillRect(0, 0, DW.px, DW.px);
  g.setTransform(k, 0, 0, k, -DW.x0 * k, -DW.z0 * k);
  g.globalCompositeOperation = 'lighter';
  g.lineCap = g.lineJoin = 'round';
  // A polyline moved sideways by off metres.
  const offset = (pts: Poly, off: number) => pts.map((p, i): Pt => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    return [p[0] - dz / L * off, p[1] + dx / L * off];
  });
  const stroke = (pts: Poly, w: number, col: string, dash: number[] = []) => {
    g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash);
    g.beginPath(); g.moveTo(...pts[0]); for (const q of pts.slice(1)) g.lineTo(...q); g.stroke();
  };
  for (const { pts, h } of PL) {
    for (const sd of [-1, 1]) stroke(offset(pts, sd * (h + 0.1)), 0.3, '#00ff00');
    if (h < 2.75) continue;
    for (const sd of [-1, 1]) stroke(offset(pts, sd * (h - 0.35)), 0.15, '#ff0000');
    if (h >= 3.4) stroke(pts, 0.14, '#ff0000', [3, 6]);
  }
  // Cycle paths in red-brown asphalt.
  for (const r of ROADS) if (r.c === 9 && !(r.f & 2)) stroke(r.pts, 2 * RW[9], '#0000ff');
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
})();
// Roads go back on top, so no garden or shadow covers the asphalt.
worldOn(gc);
gc.lineCap = gc.lineJoin = 'round';
for (const { pts, h } of PL) { gc.strokeStyle = '#4a4a4e'; gc.lineWidth = 2 * h; strokeLine(gc, pts); }
// The map texture: albedo, with the asphalt mask in alpha.
const mapTex = (() => {
  const a = gc.getImageData(0, 0, MAP.px, MAP.px).data, m = gk.getImageData(0, 0, MAP.px, MAP.px).data;
  for (let i = 3; i < a.length; i += 4) a[i] = m[i - 3];
  const t = new THREE.DataTexture(a, MAP.px, MAP.px, THREE.RGBAFormat);
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  t.needsUpdate = true;
  return t;
})();
// Ponds and moats: flat water just above the ground.
const PONDS = OSM.w.filter(w => !w[0]).map(w => unpack(w[1])).filter(ps => Math.abs(areaOf(ps)) > 30)
  .map(ps => new THREE.ShapeGeometry(new THREE.Shape(ps.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, QUAY + 0.12, 0));
/* ---------- end layout ---------- */

/* ---------- streetlights ---------- */
// One light every 35 m or so along each road, alternating sides.
// Old roads keep orange sodium; estates and industry often have white LED.
const SL: Lamp[] = [];
for (const { pts, h, mode } of PL) {
  if (mode === 'none') continue;
  let L = 0;
  for (let i = 0; i + 1 < pts.length; i++) L += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
  for (let a = 6 + 12 * rnd(), k = 0; a < L - 3; a += (mode === 'industry' ? 28 : 34) + 6 * rnd(), k++) {
    const p = along(pts, a)!, s = k % 2 ? 1 : -1;
    const x = p.x - p.dz * s * (h + 0.8), z = p.z + p.dx * s * (h + 0.8);
    if (Math.abs(x - canalX(z)) < canalW(z) + 5) continue;
    const led = mode === 'industry' || ((mode === 'estate' || mode === 'town') && rnd() < 0.45);
    SL.push({ x, z, y: mode === 'industry' ? 10 : 7, led, mark: 0.28 + 0.15 * rnd() });
  }
}
// The E40 burns sodium orange all night, as Belgian motorways long have.
// A mast stands on the central reserve every 42 m; each arm hangs a head over one carriageway.
// Oneway lines join only end to start, so each keeps its direction of travel.
function joinOneway(lines: Poly[]) {
  const out = lines.map(l => l.slice());
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < out.length && !again; i++) for (let j = 0; j < out.length && !again; j++) {
      const a = out[i], b = out[j];
      if (i === j || Math.hypot(a[a.length - 1][0] - b[0][0], a[a.length - 1][1] - b[0][1]) > 0.6) continue;
      out[i] = a.concat(b.slice(1)); out.splice(j, 1); again = true;
    }
  }
  return out;
}
// The motorways come from their own layer, out to 8 km: the E40 west of the village, the E403 beyond it.
const E40 = joinOneway(OSM.mw.filter(m => m[0] === 1).map(m => unpack(m[2]))).filter(l => lenOf(l) > 400);
{
  const masts: Pt[] = [];
  for (const pts of E40) {
    const L = lenOf(pts);
    for (let s = 10; s < L; s += 42) {
      const p = along(pts, s);
      if (!p || Math.abs(p.x) > 7000 || Math.abs(p.z) > 7000) continue;
      let o: Near | null = null;
      for (const q of E40) if (q !== pts) { const n = nearOn(q, p.x, p.z); if (n.d < 45 && (!o || n.d < o.d)) o = n; }
      if (!o) continue;
      const mx = (p.x + o.x) / 2, mz = (p.z + o.z) / 2;
      if (masts.some(m => Math.hypot(m[0] - mx, m[1] - mz) < 25)) continue;
      masts.push([mx, mz]);
      parts.push(tag(new THREE.CylinderGeometry(0.14, 0.24, 13, 6).translate(mx, QUAY + 6.5, mz), [0, 0, 0, STEEL]));
      for (const [hx, hz] of [[p.x, p.z], [o.x, o.z]]) {
        const ex = mx + (hx - mx) * 0.7, ez = mz + (hz - mz) * 0.7, len = Math.hypot(ex - mx, ez - mz);
        parts.push(tag(new THREE.BoxGeometry(len, 0.1, 0.1).rotateY(Math.atan2(-(ez - mz), ex - mx)).translate((mx + ex) / 2, QUAY + 12.8, (mz + ez) / 2), [0, 0, 0, STEEL]));
        SL.push({ x: ex, z: ez, y: 12.6, led: false, mark: 0.24 + 0.06 * rnd(), reach: 34 });
      }
    }
  }
}
// The carriageways: dark asphalt with sodium pools under each mast, and lane lines.
// aL runs -1 on the median side to 1 on the hard shoulder.
{
  const pos: number[] = [], aS: number[] = [], aL: number[] = [], idx: number[] = [];
  for (const pts of E40) {
    let acc = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
      if (i) acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      const base = pos.length / 3;
      for (const k of [-1, 1]) { pos.push(pts[i][0] + nx * 6 * k, QUAY + 0.05, pts[i][1] + nz * 6 * k); aS.push(acc); aL.push(k); }
      if (i) idx.push(base - 2, base, base - 1, base - 1, base, base + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1));
  g.setAttribute('aL', new THREE.Float32BufferAttribute(aL, 1));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: U, side: THREE.DoubleSide,
    vertexShader: /* glsl */`attribute float aS, aL; varying float vS, vL; varying vec3 vP;
    void main() { vS = aS; vL = aL; vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
    fragmentShader: /* glsl */`varying float vS, vL; varying vec3 vP; ${HEAD}
    void main() {
      float lat = vL * 6.0, d = abs(fract((vS - 10.0) / 42.0 + 0.5) - 0.5) * 42.0;
      float on = smoothstep(0.24, 0.34, uDusk);
      // Each pool is brightest under the arm, on the median side.
      float pool = exp(-d * d / 260.0) * (0.5 + 0.5 * (0.5 - 0.5 * vL)) + 0.08;
      vec3 alb = vec3(0.045, 0.045, 0.05) * (0.85 + 0.3 * k2noise(vP.xz * 0.5));
      // Lines: solid at both edges, dashed between the two lanes.
      float aa = fwidth(lat) + 0.02;
      float line = max(1.0 - smoothstep(0.07, 0.07 + aa, abs(lat + 5.5)), 1.0 - smoothstep(0.07, 0.07 + aa, abs(lat - 3.3)));
      line = max(line, (1.0 - smoothstep(0.07, 0.07 + aa, abs(lat + 1.1))) * step(0.6, fract(vS / 12.0)));
      alb = mix(alb, vec3(0.42), line * 0.85);
      vec3 col = alb * skyAmb(vec3(0.0, 1.0, 0.0)) + alb * vec3(1.0, 0.45, 0.12) * pool * on * 6.5;
      gl_FragColor = vec4(k2haze(col, vP), 1.0);
    }`,
  }));
  m.material.extensions = { derivatives: true } as LegacyExt;
  scene.add(m);
}
// The ten lamps on the towpaths by the bridge join the network.
U.uCanal0.value = SL.length;
for (const p of LAMP_POS) SL.push({ x: p.x, z: p.z, y: p.y - QUAY, led: false, mark: 0.28 + 0.15 * rnd() });
// The kermis, the station and the pitch add their own lamps.
SL.push(...PLACE_LAMPS);
const SODIUM = linFit(0.72, 0.17, 62), LED = linFit(0.93, 0.025, 85);
// Lamp data, three rows per lamp: position and mark, colour and reach, state and tap time.
// A lamp may carry its own colour and reach; LED street heads are dimmer and tighter than sodium.
const lampCol = (l: Lamp) => l.col ?? (l.led ? LED.map(x => x * 0.55) : SODIUM);
const lampReach = (l: Lamp) => l.reach ?? (l.led ? 20 : 24);
const SLW = 2048, SLH = 3 * Math.ceil(SL.length / SLW);
const slRow = (i: number) => (Math.floor(i / SLW) * 3) * SLW + (i % SLW);
{
  const d = new Float32Array(SLW * SLH * 4);
  SL.forEach((l, i) => {
    const o = slRow(i) * 4;
    d.set([l.x, QUAY + l.y, l.z, l.mark], o);
    d.set([...lampCol(l), lampReach(l)], o + SLW * 4);
    d.set([0, 0, l.led || l.col ? 1 : 0, 0], o + 2 * SLW * 4);
  });
  U.tSL.value = new THREE.DataTexture(d, SLW, SLH, THREE.RGBAFormat, THREE.FloatType);
  U.tSL.value.needsUpdate = true;
}
// The grid: for each 12 m cell, the eight nearest lamps that reach it.
{
  const C = 12, N = 250, lists = Array.from({ length: N * N }, (): [number, number][] => []);
  SL.forEach((l, i) => {
    const R = lampReach(l) + C * 0.75;
    const i0 = Math.max(0, Math.floor((l.x - R - MAP.x0) / C)), i1 = Math.min(N - 1, Math.floor((l.x + R - MAP.x0) / C));
    const j0 = Math.max(0, Math.floor((l.z - R - MAP.z0) / C)), j1 = Math.min(N - 1, Math.floor((l.z + R - MAP.z0) / C));
    for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) {
      const dx = MAP.x0 + (k + 0.5) * C - l.x, dz = MAP.z0 + (j + 0.5) * C - l.z, dd = Math.hypot(dx, dz);
      if (dd < R) lists[j * N + k].push([dd, i]);
    }
  });
  const g = new Float32Array(N * 2 * N * 4).fill(-1);
  lists.forEach((L, c) => {
    L.sort((p, q) => p[0] - q[0]);
    L.slice(0, 8).forEach(([, i], k) => { g[((Math.floor(c / N) * 2 * N) + (c % N) * 2 + (k >> 2)) * 4 + (k & 3)] = i; });
  });
  U.tGrid.value = new THREE.DataTexture(g, 2 * N, N, THREE.RGBAFormat, THREE.FloatType);
  U.tGrid.value.needsUpdate = true;
}
// The heads: glowing points that switch on one by one round their photocell mark.
const slGeo = new THREE.BufferGeometry();
slGeo.setAttribute('position', new THREE.Float32BufferAttribute(SL.flatMap(l => [l.x, QUAY + l.y - 0.15, l.z]), 3));
slGeo.setAttribute('aIdx', new THREE.Float32BufferAttribute(SL.map((_, i) => i), 1));
const SLU = { uDpr: { value: 1 } };
const heads = new THREE.Points(slGeo, new THREE.ShaderMaterial({
  uniforms: { ...U, ...SLU }, transparent: true, depthWrite: false,
  // Colour adds; alpha stays, so the mirror's sky mask is untouched.
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: /* glsl */`attribute float aIdx; uniform float uDusk, uDpr, uHaze, uHazeH; uniform highp sampler2D tSL;
  ${LAMP_STATE}
  varying vec3 vCol;
  void main() {
    vec4 P = modelMatrix * vec4(position, 1.0);
    float dist = length(P.xyz - cameraPosition);
    vec4 lp, lc;
    vec4 ls = lampState(int(aIdx), lp, lc);
    float on = ls.a;
    // The haze between eye and lamp dims it; LED heads read whiter than their light.
    vCol = ls.rgb * on * exp(-dist * uHaze * 0.35);
    gl_PointSize = clamp(1800.0 / dist, 1.6, 12.0) * uDpr;
    gl_Position = projectionMatrix * viewMatrix * P;
    if (on <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`,
  fragmentShader: /* glsl */`varying vec3 vCol;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    // A hot core in a soft halo.
    float g = exp(-r * r * 18.0) * 2.2 + exp(-r * r * 5.0) * 0.08;
    gl_FragColor = vec4(vCol * g, 0.0);
  }`,
}));
heads.frustumCulled = false;
heads.layers.enable(LIGHT);
scene.add(heads);
/* ---------- end streetlights ---------- */

/* ---------- rain: streaks you see only in the light ---------- */
// Up to 60,000 drops wrap through a box that follows the view.
const RAIN_N = 60000;
const RU = {
  uRainC: { value: new THREE.Vector3() },
  uRainS: { value: new THREE.Vector3(1, 1, 1) },
  uFall: { value: 8 },
  uRes: { value: new THREE.Vector2(1, 1) },
};
const rainGeo = new THREE.InstancedBufferGeometry();
rainGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 0, 1, 0, 1, -1, 0, 1, 1, 0], 3));
rainGeo.setIndex([0, 2, 1, 1, 2, 3]);
rainGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: RAIN_N * 4 }, () => rnd())), 4));
rainGeo.instanceCount = 0;
const rain = new THREE.Mesh(rainGeo, new THREE.ShaderMaterial({
  uniforms: { ...U, ...SLU, ...RU }, transparent: true, depthWrite: false,
  // Colour adds; alpha stays, so the mirror's sky mask is untouched.
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: /* glsl */`attribute vec4 aSeed; uniform vec3 uRainC, uRainS; uniform float uFall, uDpr; uniform vec2 uRes;
  varying vec3 vCol; varying float vSide;
  ${HEAD}
  // Light that a drop scatters: every lamp in its cell, with no surface to face.
  vec3 dropLit(vec3 P) {
    vec2 c = floor((P.xz - vec2(-1500.0, -2000.0)) / 12.0);
    if (c.x < 0.0 || c.y < 0.0 || c.x > 249.0 || c.y > 249.0) return vec3(0.0);
    ivec2 ci = ivec2(c);
    vec4 a = texelFetch(tGrid, ivec2(ci.x * 2, ci.y), 0), b = texelFetch(tGrid, ivec2(ci.x * 2 + 1, ci.y), 0);
    float ids[8] = float[8](a.x, a.y, a.z, a.w, b.x, b.y, b.z, b.w);
    vec3 s = vec3(0.0);
    for (int k = 0; k < 8; k++) {
      if (ids[k] < 0.0) break;
      vec4 lp, lc;
      vec4 ls = lampState(int(ids[k]), lp, lc);
      vec3 d = lp.xyz - P;
      float dd = dot(d, d), win = clamp(1.0 - dd * dd / (lc.w * lc.w * lc.w * lc.w), 0.0, 1.0);
      // The head lights its cone below; drops above it stay dark.
      s += ls.rgb * ls.a * win * win * smoothstep(-0.2, 0.3, d.y / sqrt(dd)) * 40.0 / (dd + 2.0);
    }
    return s;
  }
  void main() {
    // Each drop falls through the box and wraps at the floor.
    vec3 q = vec3(aSeed.x, fract(aSeed.y - uTime * uFall / uRainS.y), aSeed.z);
    vec3 P = uRainC + (q - vec3(0.5, 0.0, 0.5)) * uRainS;
    // A light wind slants the fall; the eye draws a 60 ms streak.
    vec3 vel = vec3(1.4, -uFall, 0.5);
    vec4 c0 = projectionMatrix * viewMatrix * vec4(P, 1.0), c1 = projectionMatrix * viewMatrix * vec4(P - vel * 0.06, 1.0);
    vec2 s0 = c0.xy / c0.w, s1 = c1.xy / c1.w;
    vec2 dir = (s1 - s0) * uRes;
    dir = length(dir) > 1e-3 ? normalize(dir) : vec2(0.0, 1.0);
    vec2 side = vec2(-dir.y, dir.x) / uRes * 1.3 * uDpr;
    vec4 c = mix(c0, c1, position.x);
    c.xy += side * position.y * c.w;
    gl_Position = c;
    vSide = position.y;
    // Lamps and a breath of sky light the drop; haze takes the far ones.
    vec3 L = dropLit(P) + skyAmb(vec3(0.0, 1.0, 0.0)) * 0.04;
    float hz = k2hazeAmount(P);
    vCol = L * (1.0 - hz) * 0.22 * (0.5 + aSeed.w);
    if (c0.w < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`,
  fragmentShader: /* glsl */`varying vec3 vCol; varying float vSide;
  void main() { gl_FragColor = vec4(vCol * (1.0 - vSide * vSide), 0.0); }`,
}));
rain.frustumCulled = false;
scene.add(rain);
// The box follows the view: a slab over the town from the air, a block ahead on the towpath.
const fwd2 = new THREE.Vector3();
function placeRain() {
  const sky = view !== 'vaart' && zoom > 3, k = U.uRainK.value;
  rain.visible = k > 0.003;
  if (sky) {
    const T = PLACES[view].T;
    RU.uRainC.value.set(T[0], QUAY, T[1]);
    RU.uRainS.value.set(900, 40, 900);
  } else if (PLACES[view]) {
    RU.uRainC.value.set(PLACES[view].T[0], QUAY, PLACES[view].T[1]);
    RU.uRainS.value.set(260, 40, 260);
  } else {
    camera.getWorldDirection(fwd2);
    RU.uRainC.value.set(camera.position.x + fwd2.x * 35, QUAY - 1, camera.position.z + fwd2.z * 35);
    RU.uRainS.value.set(70, 26, 70);
  }
  rainGeo.instanceCount = Math.round(k * (sky ? RAIN_N : view !== 'vaart' ? 36000 : 16000));
  RU.uFall.value = (reduced() ? 0.5 : 1) * (5 + 4 * k);
  RU.uRes.value.set(size.w * size.dpr, size.h * size.dpr);
}
/* ---------- end rain ---------- */

/* ---------- solids: one material for every built surface ---------- */
const solidMat = new THREE.ShaderMaterial({
  uniforms: U, side: THREE.DoubleSide,
  vertexShader: /* glsl */`attribute vec2 aUV; attribute vec4 aInfo;
  varying vec3 vP; varying vec3 vN; varying vec2 vUV; varying vec4 vInfo;
  void main() {
    vP = (modelMatrix * vec4(position, 1.0)).xyz; vN = normalize(mat3(modelMatrix) * normal);
    vUV = aUV; vInfo = aInfo;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }`,
  fragmentShader: /* glsl */`varying vec3 vP; varying vec3 vN; varying vec2 vUV; varying vec4 vInfo; ${HEAD}
  // Brick courses along a wall; mortar fades out where it would alias.
  vec3 brick(vec3 P, vec3 N, vec3 base) {
    float s = abs(N.x) > 0.5 ? P.z : P.x;
    vec2 q = vec2(s / 0.44, P.y / 0.19);
    q.x += 0.5 * mod(floor(q.y), 2.0);
    vec2 f = fract(q), id = floor(q);
    vec2 aa = fwidth(q);
    float m = smoothstep(0.0, 0.08 + aa.x, f.x) * smoothstep(0.0, 0.12 + aa.y, f.y);
    m = mix(m, 0.86, smoothstep(0.25, 0.6, max(aa.x, aa.y)));
    vec3 c = base * (0.88 + 0.24 * k2hash(id + vInfo.z));
    return mix(base * 1.2 + 0.025, c, m);
  }
  bool is(float k, float v) { return abs(k - v) < 0.5; }
  void main() {
    vec3 N = normalize(vN);
    vec3 V = normalize(vP - cameraPosition);
    if (dot(N, V) > 0.0) N = -N;
    float kind = vInfo.w;
    float sd = vInfo.z;
    float hv = k2hash(vec2(sd, 1.3));
    vec3 base;
    // Brick: red-orange, yellow-brown or purple-brown.
    if (is(kind, 18.0)) base = vec3(0.3, 0.22, 0.11);
    else if (is(kind, 0.0) || is(kind, 9.0)) base = hv < 0.45 ? vec3(0.22, 0.08, 0.042) : hv < 0.75 ? vec3(0.25, 0.16, 0.075) : vec3(0.12, 0.06, 0.05);
    // Render: white or cream.
    else if (is(kind, 1.0) || is(kind, 7.0)) base = hv < 0.6 ? vec3(0.6, 0.58, 0.53) : vec3(0.55, 0.5, 0.4);
    else if (is(kind, 2.0)) base = vec3(0.2, 0.2, 0.19) * (0.85 + 0.3 * k2noise(vP.xy * vec2(0.4, 0.15)));
    else if (is(kind, 3.0)) base = vec3(0.04, 0.042, 0.045);
    // The church is grey stone.
    else if (is(kind, 4.0)) base = vec3(0.17, 0.165, 0.155) * (0.9 + 0.2 * k2noise(vP.xy * vec2(0.5, 1.5)));
    // Sheds: grey or green metal in vertical ribs.
    else if (is(kind, 5.0)) base = (hv < 0.6 ? vec3(0.15, 0.16, 0.16) : vec3(0.07, 0.11, 0.09)) * (0.92 + 0.08 * sin((abs(N.x) > 0.5 ? vP.z : vP.x) * 25.0) * (1.0 - smoothstep(0.3, 1.0, fwidth(vP.z * 25.0 + vP.x * 25.0))));
    else if (is(kind, 6.0)) base = vec3(0.012, 0.018, 0.01) * (0.6 + 0.8 * k2noise(vec2(vP.x + vP.z, vP.y) * 0.9));
    // Awnings: stripes across, red, blue or green on white.
    else if (is(kind, 11.0)) base = mod(floor(vUV.x * 2.2), 2.0) < 1.0 ? (hv < 0.4 ? vec3(0.45, 0.03, 0.03) : hv < 0.7 ? vec3(0.03, 0.08, 0.4) : vec3(0.04, 0.25, 0.06)) : vec3(0.6);
    // Bright paint: kermis reds, golds and whites, white goals, grey shelters.
    else if (is(kind, 13.0)) base = sd < 1.5 ? vec3(0.4, 0.03, 0.05) : sd < 2.5 ? vec3(0.45, 0.3, 0.05) : sd < 3.5 ? vec3(0.18, 0.18, 0.2) : sd < 4.5 ? vec3(0.12, 0.13, 0.13) : sd < 5.5 ? vec3(0.7) : vec3(0.06);
    // The target wall: pale board; red and white rings and a row of clay pipes.
    else if (is(kind, 15.0)) {
      base = vec3(0.5, 0.46, 0.38);
      vec2 tq = vec2((fract(vUV.x / 1.25) - 0.5) * 1.25, vUV.y - 1.75);
      float r = length(tq);
      if (r < 0.32) base = mod(floor(r / 0.08), 2.0) < 1.0 ? vec3(0.5, 0.03, 0.03) : vec3(0.62);
      if (abs(vUV.y - 0.95) < 0.12 && fract(vUV.x / 0.3) < 0.18) base = vec3(0.65);
    }
    // Prizes: soft toys in pastel pink, blue, yellow and green.
    else if (is(kind, 16.0)) { float ph = k2hash(floor(vP.xz * 3.0) + floor(vP.y * 3.0)); base = ph < 0.25 ? vec3(0.65, 0.25, 0.4) : ph < 0.5 ? vec3(0.2, 0.4, 0.65) : ph < 0.75 ? vec3(0.65, 0.55, 0.15) : vec3(0.25, 0.55, 0.3); }
    // The duck water: blue, with a soft glow from the lamp in the canopy.
    else if (is(kind, 17.0)) base = vec3(0.03, 0.1, 0.2) * (0.85 + 0.3 * k2noise(vP.xz * 6.0 + uTime));
    // Parked bikes: dark, broken by thin uprights.
    else if (is(kind, 14.0)) base = vec3(0.025) * (0.6 + 0.8 * step(0.7, fract((abs(N.x) > 0.5 ? vP.z : vP.x) * 1.6)));
    // Corten steel: rust brown, darker in streaks that run down from the folds.
    else if (is(kind, 20.0)) base = vec3(0.24, 0.08, 0.03) * (0.7 + 0.5 * k2fbm(vP.xz * 1.3 + vP.y * 2.0)) * (0.8 + 0.25 * k2noise(vec2((vP.x + vP.z) * 3.0, vP.y * 0.4)));
    // Stained wood in upright boards, for pigeon lofts.
    else if (is(kind, 19.0)) base = vec3(0.1, 0.065, 0.04) * (0.7 + 0.35 * step(0.12, fract((abs(N.x) > 0.5 ? vP.z : vP.x) * 6.0)));
    else base = vec3(0.02);
    vec3 alb = is(kind, 0.0) || is(kind, 9.0) || is(kind, 18.0) ? brick(vP, N, base) : base;
    // Roofs: grey concrete tile, red-brown tile or black glaze; the church has slate.
    float roof = (kind < 1.5 || is(kind, 4.0) || is(kind, 9.0)) && N.y > 0.25 && N.y < 0.98 ? 1.0 : 0.0;
    float rk = k2hash(vec2(sd, 2.0));
    if (roof > 0.5) {
      alb = is(kind, 4.0) ? vec3(0.03, 0.035, 0.045) : rk < 0.45 ? vec3(0.03, 0.03, 0.032) : rk < 0.8 ? vec3(0.075, 0.03, 0.02) : vec3(0.012);
      // Tile courses: a darker lip at the foot of each row.
      float tq = vP.y / 0.3, tf = fwidth(tq);
      alb *= mix(1.0, 0.72 + 0.28 * smoothstep(0.0, 0.25, fract(tq)), 1.0 - smoothstep(0.3, 0.8, tf));
    }
    // Flat roofs of extensions and dormers are dark roofing felt.
    float felt = (kind < 1.5 || is(kind, 9.0)) && N.y > 0.98 && vP.y > ${(QUAY + 2).toFixed(1)} ? 1.0 : 0.0;
    if (felt > 0.5) alb = vec3(0.022, 0.022, 0.024);
    // Rendered walls stand on a tarred black plinth.
    if (roof < 0.5 && is(kind, 1.0) && vUV.y < 0.6) alb = vec3(0.012);
    vec3 emit = vec3(0.0);
    float glass = 0.0;
    float lit = smoothstep(0.1, 0.35, uDusk);
    // Signs glow: frietkot yellow, staminee red, platform white.
    // The target wall and the duck water glow once the kermis lights up.
    if (is(kind, 15.0) && abs(N.y) < 0.3) emit = alb * 0.9 * smoothstep(0.1, 0.25, uDusk);
    if (is(kind, 17.0) && N.y > 0.5) emit = vec3(0.04, 0.16, 0.32) * smoothstep(0.1, 0.25, uDusk);
    if (is(kind, 16.0)) emit = alb * 0.12 * smoothstep(0.1, 0.25, uDusk);
    // The bumper-car floor glows in coloured tiles once the kermis lights up.
    if (is(kind, 12.0) && N.y > 0.5) {
      vec2 tq = floor(vP.xz / 1.5);
      float th = k2hash(tq);
      emit = (th < 0.33 ? vec3(1.0, 0.2, 0.5) : th < 0.66 ? vec3(0.2, 0.6, 1.0) : vec3(1.0, 0.75, 0.2)) * 0.25 * smoothstep(0.12, 0.3, uDusk);
    }
    if (is(kind, 10.0) && N.y < -0.5) {
      vec4 lp, lc;
      vec4 ls = lampState(uCanal0 + int(sd + 0.5), lp, lc);
      emit = ls.rgb * ls.a * 5.0;
    }
    // Ground spots wash the corten from below; the light fades up the sheet.
    if (is(kind, 20.0)) emit = alb * vec3(1.0, 0.8, 0.55) * 2.6 * exp(-max(vP.y - ${(QUAY + 0.8).toFixed(2)}, 0.0) / 2.2) * smoothstep(0.12, 0.3, uDusk);
    if (is(kind, 8.0)) emit = (sd < 1.5 ? vec3(1.0, 0.12, 0.08) : sd < 2.5 ? vec3(1.0, 0.7, 0.15) : vec3(0.75, 0.88, 1.0)) * mix(0.4, 4.0, lit);
    // Windows sit only on fronts and backs, where u runs along the wall.
    float w = vInfo.x, h = vInfo.y;
    bool face = length(vec2(dFdx(vUV.x), dFdy(vUV.x))) > 1e-5 && abs(N.y) < 0.3;
    // Brick walls stand on a blue-stone plinth.
    if (w > 0.0 && roof < 0.5 && abs(N.y) < 0.3 && (is(kind, 0.0) || is(kind, 9.0)) && vUV.y < 0.35) alb = vec3(0.05, 0.055, 0.06);
    float shade = 1.0;
    if (w > 0.0 && roof < 0.5 && face) {
      float u = vUV.x, v = vUV.y;
      // The frietkot is one long counter window.
      if (is(kind, 7.0)) {
        if (v > 0.9 && v < 2.5 && u > 0.6 && u < w - 0.6) { emit = vec3(1.0, 0.86, 0.62) * mix(0.6, 4.5, lit); alb = vec3(0.0); }
      } else {
        // Classrooms have wide windows.
        float n = max(1.0, floor(w / (is(kind, 18.0) ? 3.2 : 1.9))), cw = w / n;
        float ci = floor(u / cw), cu = (fract(u / cw) - 0.5) * cw;
        float fh = h / max(1.0, floor(h / 2.6));
        float ri = floor(v / fh), rv = v - ri * fh;
        vec2 hw = vec2(cw * 0.27, fh * 0.27), c = vec2(0.0, fh * 0.52);
        // A gable holds one window in its middle.
        if (v > h) { ci = 99.0; ri = 0.0; cu = u - w * 0.5; rv = v - h; hw = vec2(0.4, 0.5); c = vec2(0.0, 1.1); }
        // One front door per house; a bungalow keeps a garage door at one end.
        float door = 0.0;
        if (v < h && ri < 0.5 && h > 2.5) {
          if (h < 4.0 && w > 9.5 && ci == n - 1.0) { door = 2.0; hw = vec2(cw * 0.45, 1.1); c = vec2(0.0, 1.1); }
          else if (ci == floor(k2hash(vec2(sd, 3.3)) * n)) { door = 1.0; hw = vec2(min(0.5, cw * 0.28), 1.08); c = vec2(0.0, 1.08); }
        }
        // The overhang shades the top of the wall.
        if (v < h && v > h - 0.45) shade = 0.72;
        vec2 d = abs(vec2(cu, rv) - c) - hw;
        float id = k2hash(vec2(sd * 3.7 + ci, ri * 1.9 + 0.3));
        // About four windows in ten light up as Dusk passes their mark.
        // A school stays mostly dark after hours.
        float mark = id < (is(kind, 18.0) ? 0.08 : 0.42) ? -0.05 + id / 0.42 * 0.95 : 9.0;
        float on = smoothstep(mark, mark + 0.03, uDusk);
        // The staminee's ground floor is always lit, amber.
        bool cafe = is(kind, 9.0) && ri < 0.5;
        if (cafe) on = mix(0.5, 1.4, lit);
        if (max(d.x, d.y) < 0.0 && door > 0.5) {
          vec2 l = vec2(cu, rv) - c;
          float fw = min(-d.x, -d.y);
          // Doors: dark wood or anthracite in a thin frame; garage doors in pale panels.
          if (door > 1.5) alb = vec3(0.3, 0.3, 0.29) * (0.85 + 0.15 * smoothstep(0.0, 0.08, abs(fract(l.y * 2.0) - 0.5)));
          else alb = k2hash(vec2(sd, 4.1)) < 0.5 ? vec3(0.06, 0.035, 0.02) : vec3(0.025, 0.027, 0.03);
          if (fw < 0.05) alb = vec3(0.3, 0.3, 0.28);
          // A lit hall shows through the fanlight.
          if (door < 1.5 && l.y > hw.y - 0.3 && fw > 0.07) { alb = vec3(0.0); glass = 1.0; emit = uWin * 0.6 * on; }
        } else if (max(d.x, d.y) < 0.0) {
          vec2 l = vec2(cu, rv) - c;
          // Frames are white or dark; a roller shutter hangs part way down.
          float fw = min(-d.x, -d.y);
          float sh = cafe ? 0.0 : k2hash(vec2(id, 5.5)), drop = sh < 0.45 ? 0.0 : (sh - 0.45) / 0.55 * 0.85;
          vec3 frame = k2hash(vec2(id, 6.6)) < 0.6 ? vec3(0.42, 0.42, 0.4) : vec3(0.03);
          if (fw < 0.06 || abs(l.x) < 0.03 && k2hash(vec2(id, 7.7)) < 0.4) alb = frame;
          else if (l.y > hw.y - 2.0 * hw.y * drop) {
            // Slats leak a thread of the light behind them.
            float slat = smoothstep(0.75, 0.95, fract(l.y * 18.0));
            alb = vec3(0.16, 0.15, 0.13);
            emit = uWin * on * 0.15 * slat * (1.0 - smoothstep(0.3, 1.0, fwidth(l.y * 18.0)));
          } else {
            glass = 1.0;
            // Curtains: soft folds and a warm or pale tint per window.
            float fold = 0.7 + 0.3 * sin(l.x * 18.0 + id * 40.0);
            float tint = k2hash(vec2(id, 9.1));
            vec3 wc = uWin * mix(vec3(1.0, 0.82, 0.62), vec3(1.0, 1.05, 1.1), tint) * (0.55 + 0.9 * k2hash(vec2(id, 4.4)));
            if (cafe) wc = uWin * vec3(1.2, 0.75, 0.4);
            // One lit window in fifteen holds a television: cool, and flickering with the cuts.
            else if (k2hash(vec2(id, 12.3)) < 0.067) {
              float cut = floor(uNow * 2.3 + id * 50.0), f = k2hash(vec2(cut, id));
              wc = uWin * vec3(0.55, 0.72, 1.15) * (0.45 + 0.55 * f) * (0.9 + 0.1 * sin(uNow * 31.0 + id * 9.0));
            }
            emit = wc * fold * on;
            alb = vec3(0.0);
          }
        } else {
          // A lit window spills a little warm light on the wall round it.
          float dd = length(max(d, 0.0));
          emit = uWin * on * 0.06 * exp(-dd * 4.0) * alb;
        }
      }
    }
    vec3 col = alb * skyAmb(N) * shade;
    // Walls darken toward the ground, where less sky reaches.
    col *= 0.6 + 0.4 * smoothstep(0.0, 3.0, vP.y - ${QUAY.toFixed(2)});
    col += alb * lampLit(vP, N) * (is(kind, 4.0) ? 1.0 + 2.0 * uBell : 1.0);
    // Every streetlight in reach lights walls, roofs and trees; glass catches a glint.
    vec3 glint = vec3(0.0);
    col += alb * streetLit(vP, N, V, glass, glint) + glint * 0.5;
    // Dark glass holds a dim copy of the sky.
    col += (glass * 0.25 + roof * 0.06 + felt * 0.03) * k2sky(reflect(V, N)) + emit;
    gl_FragColor = vec4(k2haze(col, vP), 1.0);
  }`,
});
solidMat.extensions = { derivatives: true } as LegacyExt;
// Only what stands near the canal shows in the water; the rest skips the mirror pass.
const nearC: THREE.BufferGeometry[] = [], farC: THREE.BufferGeometry[] = [];
for (const g of parts) {
  g.computeBoundingBox();
  const b = g.boundingBox!, x = (b.min.x + b.max.x) / 2, z = (b.min.z + b.max.z) / 2;
  (Math.abs(x - canalX(z)) < 170 || b.max.y > 40 ? nearC : farC).push(g);
}
const solids = new THREE.Mesh(mergeGeometries(nearC), solidMat);
solids.layers.enable(LIGHT);
scene.add(solids, new THREE.Mesh(mergeGeometries(farC), solidMat));
/* ---------- end solids ---------- */

/* ---------- K2: mirror ---------- */
// Lifted from Fireworks' water: a camera under y = 0 sees only the LIGHT layer.
const mirrorCam = new THREE.PerspectiveCamera();
mirrorCam.layers.set(LIGHT);
const mirrorRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
const texM = new THREE.Matrix4();
const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const tgt = new THREE.Vector3(), fwd = new THREE.Vector3();
function renderMirror() {
  camera.updateMatrixWorld();
  camera.getWorldDirection(fwd);
  tgt.copy(camera.position).add(fwd);
  mirrorCam.position.set(camera.position.x, -camera.position.y, camera.position.z);
  mirrorCam.up.set(0, -1, 0);
  mirrorCam.lookAt(tgt.x, -tgt.y, tgt.z);
  mirrorCam.fov = camera.fov; mirrorCam.aspect = camera.aspect;
  mirrorCam.near = camera.near; mirrorCam.far = camera.far;
  mirrorCam.updateProjectionMatrix();
  mirrorCam.updateMatrixWorld();
  texM.copy(bias).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
  renderer.setRenderTarget(mirrorRT);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(scene, mirrorCam);
  renderer.setRenderTarget(null);
}
/* ---------- end K2 ---------- */

/* ---------- water ---------- */
// Wind ripple and smear follow the weather; Dry is near still.
const W = {
  uWind: { value: 0.1 }, uSmear: { value: 0.3 },
  // Tap rings: x, z, start time, strength.
  uTap: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, -99, 0)) },
  // Boats: x, z, heading, on.
  uBoat: { value: Array.from({ length: 3 }, () => new THREE.Vector4()) },
};
const water = new THREE.Mesh(canalStrip(-1, 1, 0, 0), new THREE.ShaderMaterial({
  uniforms: { ...U, ...W, tMirror: { value: mirrorRT.texture }, uTexM: { value: texM } }, side: THREE.DoubleSide,
  vertexShader: /* glsl */`uniform mat4 uTexM; varying vec3 vP; varying vec4 vM;
  void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; vM = uTexM * vec4(vP, 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: /* glsl */`uniform sampler2D tMirror; uniform float uWind, uSmear; uniform vec4 uTap[4], uBoat[3]; varying vec3 vP; varying vec4 vM; ${HEAD}
  void main() {
    vec3 v = normalize(vP - cameraPosition);
    float dist = length(vP.xz - cameraPosition.xz);
    // A slow swell and a fine wind ripple, stretched across the view.
    float t = uTime * 0.5;
    vec2 p = vP.xz;
    float w1 = k2noise(p * vec2(0.25, 0.08) + vec2(t * 0.1, t * 0.3));
    float w2 = k2noise(p * vec2(1.1, 0.35) + vec2(-t * 0.3, t * 0.8) + 5.0);
    float w3 = k2noise(p * vec2(3.2, 1.0) + vec2(t * 0.7, -t * 1.2) + 11.0);
    float n = ((w1 - 0.5) + 0.5 * (w2 - 0.5) + 0.3 * (w3 - 0.5)) * uWind;
    float near = 1.0 / (1.0 + dist / 25.0);
    // Raindrop rings, faded out where they would alias.
    vec2 rr = rainRings(p, uTime, uRainK * uRings) * (1.0 - smoothstep(0.02, 0.06, fwidth(p.x) + fwidth(p.y)));
    // Tap rings spread at 1.6 m/s and fade over 4 s.
    for (int i = 0; i < 4; i++) {
      float age = uTime - uTap[i].z;
      if (age < 0.0 || age > 4.0) continue;
      vec2 d = p - uTap[i].xy;
      float dl = length(d) + 1e-4, x = dl - age * 1.6;
      rr += d / dl * exp(-x * x * 6.0) * sin(x * 9.0) * (1.0 - age / 4.0) * uTap[i].w;
    }
    // Each boat trails a V of two fading lines, at the deep-water angle.
    for (int i = 0; i < 3; i++) {
      if (uBoat[i].w < 0.5) continue;
      vec2 f = vec2(sin(uBoat[i].z), cos(uBoat[i].z)), sd = vec2(f.y, -f.x), d = p - uBoat[i].xy;
      float back = -dot(d, f), lat = dot(d, sd);
      if (back < 0.0) continue;
      float x = abs(lat) - back * 0.354;
      rr += sd * sign(lat) * exp(-x * x * 40.0) * exp(-back / 6.0) * 0.6;
    }
    vec3 nrm = normalize(vec3(n * 0.2 + rr.x * 0.35, 1.0, n * 0.12 + rr.y * 0.35));
    vec3 r = reflect(v, nrm);
    // Canal water is dark and smooth: the mirror stays strong.
    float fres = 0.05 + 0.95 * pow(1.0 - max(dot(-v, nrm), 0.0), 4.0);
    vec2 uv = vM.xy / vM.w + (vec2(n * 0.006, n * 0.02) + rr * 0.012) * near;
    // Thirteen taps smear each light toward the eye; rain stretches them into long pillars.
    float len = (0.0006 + 0.016 * smoothstep(5.0, 120.0, dist)) * uSmear * uSmear;
    vec4 m = vec4(0.0);
    float ws = 0.0;
    for (int i = -6; i <= 6; i++) {
      float fi = float(i), wt = exp(-fi * fi / 18.0);
      m += texture2D(tMirror, uv + vec2(0.0, fi * len)) * wt;
      ws += wt;
    }
    m /= ws;
    // Rain breaks the pillars into bands of glints.
    m.rgb *= mix(1.0, 0.25 + 1.5 * k2noise(vec2(vP.x * 1.3, vP.z * 0.5 + uTime * 1.5)), uRainK * 0.8);
    vec3 skyR = k2sky(r) * (1.0 - clamp(m.a, 0.0, 1.0));
    vec3 c = vec3(0.002, 0.003, 0.0025) + (skyR + m.rgb) * fres;
    gl_FragColor = vec4(k2haze(c, vP), 1.0);
  }`,
}));
scene.add(water);
// Ponds and moats take the same water.
for (const g of PONDS) scene.add(new THREE.Mesh(g, water.material));
/* ---------- end water ---------- */

/* ---------- paper boats ---------- */
// A folded-hat boat, about a metre long, so it reads from the towpath.
function boatGeometry() {
  const p: number[] = [], add = (...v: number[][]) => p.push(...v.flat());
  const b = (x: number, s: number) => [x, 0.02, 0.09 * s], t = (x: number, s: number) => [x, 0.2, 0.24 * s];
  for (const s of [-1, 1]) {
    add(b(-0.42, s), b(0.42, s), t(0.62, s), b(-0.42, s), t(0.62, s), t(-0.62, s));
    add(b(-0.42, s), t(-0.62, s), [-0.55, 0.12, 0]);
    add(b(0.42, s), [0.55, 0.12, 0], t(0.62, s));
  }
  // The hat: a triangle each side of the centre fold.
  for (const s of [-1, 1]) add([-0.38, 0.2, 0.02 * s], [0.38, 0.2, 0.02 * s], [0, 0.6, 0]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}
const boatMat = new THREE.ShaderMaterial({
  uniforms: U, side: THREE.DoubleSide,
  vertexShader: /* glsl */`varying vec3 vP; varying vec3 vN;
  void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: /* glsl */`varying vec3 vP; varying vec3 vN; ${HEAD}
  void main() {
    vec3 N = normalize(vN), V = normalize(vP - cameraPosition);
    if (dot(N, V) > 0.0) N = -N;
    vec3 sp = vec3(0.0), sp2 = vec3(0.0);
    // White paper; lamplight also shines through it from behind.
    vec3 alb = vec3(0.72, 0.71, 0.68);
    vec3 col = alb * (skyAmb(N) + streetLit(vP, N, V, 0.0, sp) + 0.5 * streetLit(vP, -N, V, 0.0, sp2));
    gl_FragColor = vec4(k2haze(col, vP), 1.0);
  }`,
});
const boats: { mesh: THREE.Mesh; z: number; ph: number; off: number }[] = [];
const BOAT_GEO = boatGeometry();
// A boat sets off from the bridge and drifts toward the towpath camera.
function addBoat() {
  if (boats.length >= 3) boats.shift()!.mesh.removeFromParent();
  const mesh = new THREE.Mesh(BOAT_GEO, boatMat);
  mesh.layers.enable(LIGHT);
  scene.add(mesh);
  boats.push({ mesh, z: ROAD_Z + 10, ph: rnd() * 10, off: (rnd() - 0.5) * 6 });
  wake();
}
// Drift, rock and turn slowly; a boat past the camera is gone.
function stepBoats(dt: number) {
  const v = reduced() ? 0.5 : 1;
  for (let i = boats.length - 1; i >= 0; i--) {
    const b = boats[i];
    b.z += dt * 1.1 * v;
    b.ph += dt * v;
    if (b.z > ROAD_Z + 230) { b.mesh.removeFromParent(); boats.splice(i, 1); continue; }
    const t = b.ph, rk = 1 + 1.5 * U.uRainK.value;
    const x = canalX(b.z) + b.off + 1.5 * Math.sin(t * 0.11);
    // Local +x is the bow; -pi/2 points it toward +z, down the canal to the camera.
    const head = -Math.PI / 2 + 0.25 * Math.sin(t * 0.13) + 0.1 * Math.sin(t * 0.37);
    b.mesh.position.set(x, 0.01 + 0.015 * Math.sin(t * 2.3), b.z);
    b.mesh.rotation.set(0.05 * rk * Math.sin(t * 2.1), head, 0.08 * rk * Math.sin(t * 1.7) + 0.04 * rk * Math.sin(t * 2.9), 'YXZ');
  }
  W.uBoat.value.forEach((u, i) => {
    const b = boats[i];
    // The wake wants a heading whose sine and cosine give the bow's x and z.
    if (b) u.set(b.mesh.position.x, b.mesh.position.z, b.mesh.rotation.y + Math.PI / 2, 1); else u.w = 0;
  });
}
/* ---------- end paper boats ---------- */

/* ---------- places: the moving parts ---------- */
// A lit prop: a base colour, an optional second colour in radial stripes, an optional glow.
function propMat(alb: V3, { alt = null, stripes = 0, glow = null }: { alt?: V3 | null; stripes?: number; glow?: V3 | null } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uAlb: { value: new THREE.Vector3(...alb) }, uAlt: { value: new THREE.Vector3(...(alt ?? alb)) }, uStripes: { value: stripes }, uGlow: { value: new THREE.Vector3(...(glow ?? [0, 0, 0])) } },
    side: THREE.DoubleSide,
    vertexShader: /* glsl */`varying vec3 vP; varying vec3 vN; varying vec3 vL;
    void main() { vL = position; vP = (modelMatrix * vec4(position, 1.0)).xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
    fragmentShader: /* glsl */`uniform vec3 uAlb, uAlt, uGlow; uniform float uStripes; varying vec3 vP; varying vec3 vN; varying vec3 vL; ${HEAD}
    void main() {
      vec3 N = normalize(vN), V = normalize(vP - cameraPosition);
      if (dot(N, V) > 0.0) N = -N;
      vec3 alb = uAlb;
      if (uStripes > 0.0 && fract(atan(vL.z, vL.x) / 6.2832 * uStripes) > 0.5) alb = uAlt;
      vec3 sp = vec3(0.0);
      vec3 col = alb * (skyAmb(N) + lampLit(vP, N) + streetLit(vP, N, V, 0.2, sp)) + sp * 0.3;
      col += uGlow * smoothstep(0.12, 0.3, uDusk);
      gl_FragColor = vec4(k2haze(col, vP), 1.0);
    }`,
  });
}
// Bulbs: kind 0 chases slowly, 1 runs in a ring, 2 blinks in pairs at the crossing, 3 burns steady.
function bulbPoints(list: Bulb[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(b => [b.x, b.y, b.z]), 3));
  g.setAttribute('aCol', new THREE.Float32BufferAttribute(list.flatMap(b => b.col), 3));
  g.setAttribute('aPh', new THREE.Float32BufferAttribute(list.flatMap(b => [b.ph, b.kind]), 2));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { ...U, ...SLU, uCross: { value: 0 } }, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: /* glsl */`attribute vec3 aCol; attribute vec2 aPh; uniform float uDusk, uDpr, uHaze, uNow, uCross;
    varying vec3 vCol; varying float vKind;
    void main() {
      vec4 P = modelMatrix * vec4(position, 1.0);
      float dist = length(P.xyz - cameraPosition), k = aPh.y, on;
      if (k < 0.5) on = 0.65 + 0.35 * sin(uNow * 2.0 + aPh.x * 0.9);
      else if (k < 1.5) on = 0.5 + 0.5 * step(0.5, fract(uNow * 1.5 + aPh.x * 0.16));
      else if (k < 2.5) on = uCross * step(0.5, fract(uNow * 0.95 + aPh.x / 6.2832));
      else if (k < 3.5) on = smoothstep(0.1, 0.25, uDusk);
      // Far villages: each window wakes at its own dusk mark; turbines blink red; a glow hangs over each village.
      else if (k < 4.5) on = smoothstep(aPh.x, aPh.x + 0.03, uDusk);
      else if (k < 5.5) on = step(0.55, fract(uNow * 0.5 + aPh.x));
      else if (k < 6.5) on = smoothstep(0.3, 0.7, uDusk);
      // A chapel candle flickers once it is dark enough to see.
      else on = (0.7 + 0.3 * sin(uNow * 11.0 + aPh.x) * sin(uNow * 7.3 + 1.7 * aPh.x)) * smoothstep(0.1, 0.25, uDusk);
      // Kermis bulbs wake with the dusk; the crossing works day and night.
      if (k < 1.5) on *= smoothstep(0.1, 0.25, uDusk);
      vKind = k;
      float far = k > 3.5 && k < 6.5 ? 0.1 : 0.35, gain = k > 6.5 ? 1.3 : k > 5.5 ? 0.12 : k > 4.5 ? 4.0 : k > 3.5 ? 2.2 : k > 2.5 ? 3.0 : 1.6;
      vCol = aCol * on * exp(-dist * uHaze * far) * gain;
      float sz = k > 5.5 && k < 6.5 ? clamp(250000.0 / dist, 30.0, 220.0) : k > 3.5 ? clamp(1400.0 / dist, 1.2, 3.0) : clamp((k > 2.5 ? 1800.0 : 700.0) / dist, 1.4, k > 2.5 ? 14.0 : 7.0);
      gl_PointSize = sz * uDpr;
      gl_Position = projectionMatrix * viewMatrix * P;
      if (on <= 0.001) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }`,
    fragmentShader: /* glsl */`varying vec3 vCol; varying float vKind;
    void main() {
      float r = length(gl_PointCoord - 0.5) * 2.0;
      // A village glow is all halo; a bulb is a hot core in a faint halo.
      float g = vKind > 5.5 && vKind < 6.5 ? exp(-r * r * 3.0) * (1.0 - r) : exp(-r * r * 10.0) * 2.0 + exp(-r * r * 3.0) * 0.12;
      gl_FragColor = vec4(vCol * max(g, 0.0), 0.0);
    }`,
  }));
  m.frustumCulled = false;
  m.layers.enable(LIGHT);
  return m;
}
const bulbs = bulbPoints(BULBS);
scene.add(bulbs);
// The rides move in the old square's frame; this group sets them on the kerkplein.
const kermisG = new THREE.Group();
kermisG.matrixAutoUpdate = false;
kermisG.matrix.copy(SQM);
scene.add(kermisG);
// The carousel: a striped roof, twelve poles and a ring of bulbs, all turning.
const carousel = new THREE.Group();
{
  const [cx, cz] = KERMIS.carousel;
  carousel.position.set(cx, QUAY + 0.7, cz);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(6.2, 2.4, 24, 1, true), propMat([0.42, 0.04, 0.05], { alt: [0.62, 0.6, 0.55], stripes: 12, glow: [0.08, 0.02, 0.03] }));
  roof.position.y = 5.2;
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.2, 0.3, 24), propMat([0.45, 0.32, 0.06]));
  deck.position.y = 3.9;
  carousel.add(roof, deck, new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 6.4, 8).translate(0, 3.2, 0), propMat([0.45, 0.32, 0.06])));
  const pm = propMat([0.55, 0.45, 0.2]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283;
    carousel.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.6, 5).translate(Math.cos(a) * 4.6, 2, Math.sin(a) * 4.6), pm));
    carousel.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.8, 1.2).translate(Math.cos(a) * 4.6, 1.2, Math.sin(a) * 4.6).rotateY(0), propMat(i % 2 ? [0.6, 0.58, 0.52] : [0.12, 0.08, 0.06])));
  }
  const ring: Bulb[] = [];
  for (let i = 0; i < 32; i++) { const a = (i / 32) * 6.283; ring.push({ x: Math.cos(a) * 6.1, y: 4, z: Math.sin(a) * 6.1, col: [1, 0.85, 0.5], ph: i, kind: 1 }); }
  carousel.add(bulbPoints(ring));
  carousel.traverse(o => o.layers.enable(LIGHT));
  kermisG.add(carousel);
}
// The ducks: fourteen yellow ducks that float round the channel.
const ducks: THREE.Mesh[] = [];
{
  const body = new THREE.SphereGeometry(1, 10, 7).scale(0.3, 0.2, 0.2);
  const head = new THREE.SphereGeometry(0.12, 8, 6).translate(0.2, 0.18, 0);
  const geo = mergeGeometries([body.deleteAttribute('uv') && body, head.deleteAttribute('uv') && head]);
  const m = propMat([0.62, 0.48, 0.04], { glow: [0.05, 0.035, 0] });
  for (let i = 0; i < 14; i++) { const d = new THREE.Mesh(geo, m); d.layers.enable(LIGHT); ducks.push(d); kermisG.add(d); }
}
// A point on the channel: two straights joined by half circles round the island.
const DUCK_C = [KERMIS.ducks[0] - 3.5, KERMIS.ducks[1] - 1.6], DUCK_H = 2.2, DUCK_R = 0.88;
const DUCK_L = 4 * DUCK_H + 2 * Math.PI * DUCK_R;
function duckAt(s: number) {
  s = ((s % DUCK_L) + DUCK_L) % DUCK_L;
  const [cx, cz] = DUCK_C, arc = Math.PI * DUCK_R;
  if (s < 2 * DUCK_H) return [cx - DUCK_H + s, cz + DUCK_R, 0];
  s -= 2 * DUCK_H;
  if (s < arc) { const a = s / DUCK_R; return [cx + DUCK_H + Math.sin(a) * DUCK_R, cz + Math.cos(a) * DUCK_R, -a]; }
  s -= arc;
  if (s < 2 * DUCK_H) return [cx + DUCK_H - s, cz - DUCK_R, Math.PI];
  s -= 2 * DUCK_H;
  const a = s / DUCK_R;
  return [cx - DUCK_H - Math.sin(a) * DUCK_R, cz - Math.cos(a) * DUCK_R, Math.PI - a];
}
// Bumper cars: six little cars that weave under the roof.
const cars: THREE.Mesh[] = [];
{
  const [bx, bz] = KERMIS.cars, cols: V3[] = [[0.5, 0.04, 0.05], [0.05, 0.1, 0.5], [0.5, 0.4, 0.04], [0.05, 0.4, 0.1], [0.5, 0.2, 0.04], [0.4, 0.05, 0.4]];
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 1.1).translate(0, 0.45, 0), propMat(cols[i], { glow: cols[i].map(v => v * 0.3) as V3 }));
    c.userData = { ph: i * 1.7, r: 2 + (i % 3) * 1.2, w: 0.5 + 0.15 * i };
    c.position.set(bx, QUAY, bz);
    cars.push(c);
    kermisG.add(c);
  }
}
// The train: four double-deck coaches after the Belgian M7, a cab car at each end.
// White body, a navy band low on the double deck, two rows of windows, red doors over the bogies.
// The cab nose is yellow with a dark windscreen.
const trainMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: /* glsl */`attribute float aPart; varying vec3 vP; varying vec3 vN; varying vec3 vL; varying float vPart;
  void main() { vL = position; vPart = aPart; vP = (modelMatrix * vec4(position, 1.0)).xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: /* glsl */`varying vec3 vP; varying vec3 vN; varying vec3 vL; varying float vPart; ${HEAD}
  void main() {
    vec3 N = normalize(vN), V = normalize(vP - cameraPosition), Nl = normalize(vN);
    vec3 alb = vec3(0.72, 0.73, 0.74), emit = vec3(0.0);
    float glass = 0.0, az = abs(vL.z);
    vec3 warm = vec3(1.0, 0.92, 0.76) * 1.3;
    if (vPart > 1.5) alb = vec3(0.03);
    else if (vPart > 0.5) {
      // The cab: yellow, a grey buffer beam, a dark windscreen across the slope.
      alb = vec3(0.62, 0.42, 0.02);
      if (vL.y < 1.45) alb = vec3(0.14);
      if (vL.y > 2.55 && vL.y < 3.85 && N.y > -0.2 && az > 12.2) { alb = vec3(0.015); glass = 1.0; }
    } else if (N.y > 0.5) alb = vec3(0.22);
    else if (abs(N.x) > 0.5) {
      if (az < 9.2) {
        // The double deck: a navy band below, two rows of windows above it.
        if (vL.y < 0.75) alb = vec3(0.02, 0.03, 0.2);
        float f = fract((vL.z + 9.2) / 1.62);
        bool low = vL.y > 1.05 && vL.y < 1.8 && f > 0.08 && f < 0.86 && az < 8.8;
        bool high = vL.y > 2.6 && vL.y < 3.5 && f > 0.05 && f < 0.9 && az < 8.9;
        if (low || high) { alb = vec3(0.03, 0.04, 0.06); emit = warm; glass = 1.0; }
      } else {
        // The end sections: red double doors with two small panes, one window above the bogie.
        float dz = abs(az - 11.0);
        if (dz < 0.78 && vL.y > 1.25 && vL.y < 3.35) {
          alb = vec3(0.5, 0.04, 0.03);
          if (abs(dz - 0.38) < 0.2 && vL.y > 2.15 && vL.y < 3.05) { alb = vec3(0.03); emit = warm * 0.8; glass = 1.0; }
        } else if (az > 12.2 && az < 13.0 && vL.y > 2.5 && vL.y < 3.3) { alb = vec3(0.03); emit = warm * 0.6; glass = 1.0; }
      }
    }
    vec3 sp = vec3(0.0);
    vec3 col = alb * (skyAmb(N) + streetLit(vP, N, V, 0.3 + glass, sp)) + sp * 0.4 + emit + glass * 0.15 * k2sky(reflect(V, N));
    gl_FragColor = vec4(k2haze(col, vP), 1.0);
  }`,
});
// One coach: a low double-deck middle, raised end sections over dark bogies, and a cab where asked.
function coach(cabEnd: number) {
  const pieces: THREE.BufferGeometry[] = [], add = (g: THREE.BufferGeometry, part: number) => { if (g.attributes.uv) g.deleteAttribute('uv'); g = g.index ? g.toNonIndexed() : g; g.setAttribute('aPart', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count).fill(part), 1)); pieces.push(g); };
  add(new THREE.BoxGeometry(2.85, 4.0, 18.4).translate(0, 2.3, 0), 0);
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(2.4, 0.8, 2.8).translate(0, 0.7, s * 11.0), 2);
    if (s === cabEnd) {
      // The nose: a profile along z, swept across the width.
      const shape = new THREE.Shape([[0, 1.1], [3.4, 1.1], [4.4, 1.7], [4.6, 2.5], [3.4, 4.2], [0, 4.3]].map(([a, b]) => new THREE.Vector2(a, b)));
      const nose = new THREE.ExtrudeGeometry(shape, { depth: 2.85, bevelEnabled: false, curveSegments: 1 });
      nose.rotateY(s > 0 ? -Math.PI / 2 : Math.PI / 2).translate(s > 0 ? 1.425 : -1.425, 0, s * 9.2);
      add(nose, 1);
    } else add(new THREE.BoxGeometry(2.85, 3.2, 4.0).translate(0, 2.7, s * 11.2), 0);
  }
  return mergeGeometries(pieces);
}
const train = new THREE.Group(), trainLights: THREE.Points[] = [];
{
  for (let i = 0; i < 4; i++) {
    const car = new THREE.Mesh(coach(i === 0 ? -1 : i === 3 ? 1 : 0), trainMat);
    car.position.z = (i - 1.5) * 26.8;
    train.add(car);
  }
  // Each end has white head lamps and red tail lamps; the running direction picks which show.
  for (const s of [-1, 1]) for (const col of [[1, 0.95, 0.85], [1, 0.05, 0.03]] as Rgb[]) {
    const p = bulbPoints([-0.9, 0.9].map(x => ({ x, y: 1.75, z: s * 54.3, col, ph: 0, kind: 3 })));
    p.userData = { s, head: col[1] > 0.5 };
    trainLights.push(p);
    train.add(p);
  }
  train.traverse(o => o.layers.enable(LIGHT));
  train.visible = false;
  scene.add(train);
}
// Overhead wires over both tracks.
{
  const pos = [];
  for (const tr of [RAIL.A, RAIL.B]) for (let s = -1000; s < 1000; s += 20) {
    const a = railAt(tr, s), b = railAt(tr, s + 20);
    if (a && b) pos.push(a.x, QUAY + 6.6, a.z, b.x, QUAY + 6.6, b.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x0a0b0d })));
}
// Barrier arms: red and white, lowered across the road while a train is near.
const arms: THREE.Group[] = [];
if (RAIL.cross) {
  const am = propMat([0.6, 0.6, 0.58], { glow: [0.05, 0, 0] });
  const { x: mx, z: mz, d: [dx, dz], half } = RAIL.cross, nx = -dz, nz = dx;
  for (const k of [-1, 1]) for (const zs of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(mx + nx * half * k + dx * zs * 5.5, QUAY + 1.2, mz + nz * half * k + dz * zs * 5.5);
    arm.rotation.order = 'YXZ';
    arm.rotation.y = Math.atan2(dx, dz);
    arm.add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 6.5).translate(0, 0, -zs * 3.25), am));
    arm.userData.zs = zs;
    arms.push(arm);
    scene.add(arm);
  }
}
// The train's timetable: arrive, dwell 20 s, depart; each run reverses the last.
const TRAIN_RUN = 70, TRAIN_DWELL = 20, TRAIN_CYCLE = 190;
let crossK = 0;
function trainAt(t: number) {
  const n = Math.floor(t / TRAIN_CYCLE), u = t - n * TRAIN_CYCLE, dir = n % 2 ? 1 : -1;
  let s: number;
  // Constant braking into the stop, constant pull away from it; s runs along the track from the stop.
  if (u < TRAIN_RUN) s = -dir * 900 * (1 - u / TRAIN_RUN) ** 2;
  else if (u < TRAIN_RUN + TRAIN_DWELL) s = 0;
  else if (u < 2 * TRAIN_RUN + TRAIN_DWELL) s = dir * 900 * ((u - TRAIN_RUN - TRAIN_DWELL) / TRAIN_RUN) ** 2;
  else return null;
  return { s, dir };
}
// Every frame: the rides turn, the cars weave, the train runs and the crossing answers.
function stepPlaces(dt: number) {
  const t = U.uTime.value, lit = Math.min(1, Math.max(0, (U.uDusk.value - 0.1) / 0.15));
  carousel.rotation.y = t * 0.55 * lit;
  // The ducks drift round at a slow walk, bobbing.
  ducks.forEach((d, i) => {
    const [x, z, h] = duckAt(t * 0.35 + (i / ducks.length) * DUCK_L);
    d.position.set(x, QUAY + 0.9 + 0.02 * Math.sin(t * 3 + i), z);
    d.rotation.y = h;
  });
  const [bx, bz] = KERMIS.cars;
  cars.forEach(c => {
    const { ph, r, w } = c.userData, a = t * w * lit + ph;
    c.position.set(bx + Math.cos(a) * r * 1.6, QUAY, bz + Math.sin(a * 1.3) * r);
    c.rotation.y = -Math.atan2(Math.cos(a * 1.3) * r * 1.3, -Math.sin(a) * r * 1.6);
  });
  traffic(reduced() ? dt * 0.5 : dt);
  stepFlock(reduced() ? dt * 0.5 : dt);
  const tr = trainAt(t);
  train.visible = !!tr;
  let near = false;
  if (tr) {
    const p = railAt(tr.dir > 0 ? RAIL.B : RAIL.A, tr.s)!;
    train.position.set(p.x, QUAY + 0.4, p.z);
    train.rotation.y = Math.atan2(p.dx, p.dz);
    // White lamps lead, red lamps trail.
    for (const l of trainLights) l.visible = l.userData.head === (l.userData.s === tr.dir);
    near = !!RAIL.cross && Math.abs(tr.s - RAIL.cross.s) < 53 + 260;
  }
  // The arms come down in about 6 s and go up again once the train is clear.
  crossK += ((near ? 1 : 0) - crossK) * (1 - Math.exp(-dt / 2));
  bulbs.material.uniforms.uCross.value = near || crossK > 0.05 ? 1 : 0;
  for (const a of arms) a.rotation.x = a.userData.zs * (1 - crossK) * 1.5;
}
// The pigeons: forty birds that wheel over the loft nearest the kerkplein.
// They go home as night falls; a tap on the loft sends them up again.
const FLOCK_LOFT = LOFTS.length ? [...LOFTS].sort((a, b) => dist2(a, ...SQ.C) - dist2(b, ...SQ.C))[0] : SQ.C;
const fl = { on: 1, t: 0, until: 0, scatter: 0 };
const FLOCK = (() => {
  const p: number[] = [];
  const tri = (...v: number[][]) => p.push(...v.flat());
  // A short body and two swept wings; local +z is the beak.
  tri([0, 0, 0.24], [0.05, 0, -0.2], [-0.05, 0, -0.2]);
  tri([0, 0, -0.16], [0.07, 0, -0.3], [-0.07, 0, -0.3]);
  for (const s of [-1, 1]) tri([0.04 * s, 0, 0.09], [0.36 * s, 0, -0.06], [0.04 * s, 0, -0.1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const N = 40, ph = new Float32Array(N), off: [number, number, number, number][] = [];
  for (let i = 0; i < N; i++) { ph[i] = rnd() * 6.283; off.push([(rnd() - 0.5) * 14, (rnd() - 0.5) * 6, (rnd() - 0.5) * 14, rnd() * 0.08]); }
  g.setAttribute('aPh', new THREE.InstancedBufferAttribute(ph, 1));
  const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
    uniforms: U, side: THREE.DoubleSide,
    vertexShader: /* glsl */`attribute float aPh; uniform float uTime; varying vec3 vP;
    void main() {
      vec3 q = position;
      // The wings beat about two times a second; the tips travel furthest.
      q.y += sin(uTime * 13.0 + aPh) * smoothstep(0.05, 0.36, abs(q.x)) * 0.24;
      vec4 P = modelMatrix * instanceMatrix * vec4(q, 1.0);
      vP = P.xyz;
      gl_Position = projectionMatrix * viewMatrix * P;
    }`,
    fragmentShader: /* glsl */`varying vec3 vP; ${HEAD}
    void main() {
      // Blue-grey birds, near black against the sky.
      vec3 sp = vec3(0.0), alb = vec3(0.12, 0.13, 0.15);
      vec3 col = alb * (skyAmb(vec3(0.0, 1.0, 0.0)) * 0.6 + streetLit(vP, vec3(0.0, -1.0, 0.0), normalize(vP - cameraPosition), 0.0, sp));
      gl_FragColor = vec4(k2haze(col, vP), 1.0);
    }`,
  }), N);
  m.frustumCulled = false;
  scene.add(m);
  return { m, N, off };
})();
const fq = new THREE.Quaternion(), fe = new THREE.Euler(0, 0, 0, 'YXZ'), fpos = new THREE.Vector3(), fsc = new THREE.Vector3(1.6, 1.6, 1.6), fmat = new THREE.Matrix4();
function stepFlock(dt: number) {
  const home = U.uDusk.value > 0.72 && nowS() > fl.until;
  fl.on += ((home ? 0 : 1) - fl.on) * (1 - Math.exp(-dt / 4));
  fl.scatter *= Math.exp(-dt / 3);
  fl.t += dt * (1 + 0.8 * fl.scatter);
  FLOCK.m.visible = fl.on > 0.02;
  if (!FLOCK.m.visible) return;
  const [lx, lz] = FLOCK_LOFT, k = fl.on;
  for (let i = 0; i < FLOCK.N; i++) {
    const [ox, oy, oz, lag] = FLOCK.off[i], a = fl.t * 0.26 - lag, R = 70 * k;
    // The flock wheels on a wide oval; each bird trails a little behind the leaders.
    const cx = lx + Math.cos(a) * R, cz = lz + Math.sin(a) * R * 0.75;
    const vx = -Math.sin(a), vz = Math.cos(a) * 0.75, sp = 1 + 2.5 * fl.scatter;
    const y = QUAY + 3 + (36 + 8 * Math.sin(fl.t * 0.13 + lag * 20) + oy) * k;
    fpos.set(cx + ox * sp * k, y, cz + oz * sp * k);
    fe.set(0.1 * Math.sin(fl.t * 0.7 + i), Math.atan2(vx, vz), -0.45 * k);
    fq.setFromEuler(fe);
    FLOCK.m.setMatrixAt(i, fmat.compose(fpos, fq, fsc));
  }
  FLOCK.m.instanceMatrix.needsUpdate = true;
}
// A tap on the loft: the flock bursts out and flies on for 45 s, dark or not.
function releaseFlock() { fl.until = nowS() + 45; fl.scatter = 1; }
// E40 traffic: each car shows white head lamps from the front and red tail lamps from behind.
const traffic = (() => {
  const cars: { pts: Poly; L: number; s: number; v: number; lane: number }[] = [];
  for (const pts of E40) {
    const L = lenOf(pts), n = Math.min(60, Math.floor(L / 90));
    for (let i = 0; i < n; i++) cars.push({ pts, L, s: rnd() * L, v: 29 + 8 * rnd(), lane: 1.8 + 3.6 * Math.floor(rnd() * 2) });
  }
  const N = cars.length * 4, pos = new Float32Array(N * 3), dir = new Float32Array(N * 2), col = [], front = [];
  for (let i = 0; i < cars.length; i++) for (const f of [1, 1, -1, -1]) { col.push(...(f > 0 ? [1, 0.93, 0.8] : [1, 0.06, 0.03])); front.push(f); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aDir', new THREE.BufferAttribute(dir, 2));
  g.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aFront', new THREE.Float32BufferAttribute(front, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { ...U, ...SLU }, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: /* glsl */`attribute vec2 aDir; attribute vec3 aCol; attribute float aFront; uniform float uDpr, uHaze; varying vec3 vCol;
    void main() {
      vec4 P = modelMatrix * vec4(position, 1.0);
      float dist = length(P.xyz - cameraPosition);
      // A lamp shows only to an eye on its own side of the car.
      float face = dot(normalize(cameraPosition.xz - P.xz), aDir) * aFront;
      vCol = aCol * smoothstep(-0.15, 0.35, face) * exp(-dist * uHaze * 0.25) * (aFront > 0.0 ? 2.2 : 1.4);
      gl_PointSize = clamp(900.0 / dist, 1.2, 6.0) * uDpr;
      gl_Position = projectionMatrix * viewMatrix * P;
    }`,
    fragmentShader: /* glsl */`varying vec3 vCol;
    void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vCol * max(exp(-r * r * 9.0) * 2.0 + exp(-r * r * 3.0) * 0.1, 0.0), 0.0); }`,
  }));
  m.frustumCulled = false;
  scene.add(m);
  // Cars run on along their line and wrap round at the end.
  return (dt: number) => {
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      c.s = (c.s + c.v * dt) % c.L;
      const p = along(c.pts, c.s);
      if (!p) continue;
      // The lane sits right of the line's centre; the lamp pairs sit 1.6 m apart, the car 4.4 m long.
      const nx = -p.dz, nz = p.dx, cx = p.x - nx * (c.lane - 5.4), cz = p.z - nz * (c.lane - 5.4);
      [[2.2, 0.8], [2.2, -0.8], [-2.2, 0.8], [-2.2, -0.8]].forEach(([a, b], k) => {
        const j = i * 4 + k;
        pos.set([cx + p.dx * a + nx * b, QUAY + 0.75, cz + p.dz * a + nz * b], j * 3);
        dir.set([p.dx, p.dz], j * 2);
      });
    }
    g.attributes.position.needsUpdate = true;
    g.attributes.aDir.needsUpdate = true;
  };
})();
/* ---------- end places: the moving parts ---------- */

/* ---------- ground: the painted map, the towpaths and the railway ---------- */
const groundMat = new THREE.ShaderMaterial({
  uniforms: { ...U, ...W, tMirror: { value: mirrorRT.texture }, uTexM: { value: texM }, tMap: { value: mapTex }, tDet: { value: detTex } },
  vertexShader: /* glsl */`varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: /* glsl */`uniform sampler2D tMirror; uniform sampler2D tMap; uniform sampler2D tDet; uniform mat4 uTexM; uniform float uSmear; varying vec3 vP; ${HEAD}
  float band(float x, float a, float b) { return step(a, x) * (1.0 - step(b, x)); }
  void main() {
    vec3 V = normalize(vP - cameraPosition);
    float x = vP.x, z = vP.z, ax = abs(x);
    vec4 mp = texture2D(tMap, (vP.xz - vec2(${MAP.x0}.0, ${MAP.z0}.0)) / ${MAP.size}.0);
    float n = k2noise(vP.xz * 0.7), n2 = k2fbm(vP.xz * 0.04);
    // The map holds the albedo; its alpha marks asphalt.
    float cx = abs(x - canalX(z));
    // The canal and the lake lie below the ground.
    float cw = canalW(z);
    if (cx < cw - 0.2) discard;
    float tow = 1.0 - step(cw + 4.0, cx);
    float tar = max(tow, smoothstep(0.15, 0.85, mp.a));
    vec3 alb = pow(mp.rgb, vec3(2.2)) * 0.45 * (0.85 + 0.3 * n2);
    alb = mix(alb, vec3(0.046, 0.046, 0.05) * (0.9 + 0.2 * n), tow);
    // Close up: aggregate grain in the asphalt, fading where it would alias.
    float near = 1.0 - smoothstep(0.03, 0.12, fwidth(x) + fwidth(z));
    alb *= mix(1.0, 0.82 + 0.36 * k2noise(vP.xz * 9.0) * k2noise(vP.xz * 2.3 + 7.0), tar * near);
    // Road detail: worn white paint, pale kerbs, red-brown cycle paths.
    vec2 du = (vP.xz - vec2(${DW.x0}.0, ${DW.z0}.0)) / ${DW.size}.0;
    vec3 det = du.x > 0.0 && du.y > 0.0 && du.x < 1.0 && du.y < 1.0 ? texture2D(tDet, du).rgb : vec3(0.0);
    alb = mix(alb, vec3(0.085, 0.034, 0.028) * (0.85 + 0.3 * n), det.b);
    alb = mix(alb, vec3(0.13, 0.13, 0.12), det.g);
    alb = mix(alb, vec3(0.42, 0.42, 0.4) * (0.75 + 0.25 * k2noise(vP.xz * 4.0)), det.r * 0.9);
    tar = max(tar, det.b);
    // The square and the railway bed take their own detail.
    vec2 sq2 = vP.xz - vec2(${SQ.C[0].toFixed(2)}, ${SQ.C[1].toFixed(2)});
    float sq = step(abs(dot(sq2, vec2(${SQ.U[0].toFixed(4)}, ${SQ.U[1].toFixed(4)}))), ${SQH[0].toFixed(1)}) * step(abs(dot(sq2, vec2(${SQ.V[0].toFixed(4)}, ${SQ.V[1].toFixed(4)})) + 1.0), ${(SQH[1] + 1).toFixed(1)});
    // The rails are solid steel now; the ground keeps no rail of its own.
    float steel = 0.0;
    // Puddles lie on the asphalt where the noise runs high.
    float pud = tar * smoothstep(0.55, 0.61, k2fbm(vP.xz * 0.13 + 3.0));
    // Rain soaks the road; between showers it stays damp, darkest in the gutters.
    float wet = max(tar, sq) * max(pud, mix(0.45, 1.0, uRainK) * (0.75 + 0.25 * k2noise(vP.xz * 0.3)));
    wet = max(wet, det.g * 0.9) * (1.0 - 0.6 * det.r);
    alb *= 1.0 - 0.4 * wet;
    vec3 N = vec3(0.0, 1.0, 0.0);
    vec3 col = alb * (skyAmb(N) + lampLit(vP, N));
    // Wet ground, puddles and rails mirror the sky and the bank.
    vec3 R = reflect(V, N);
    float fres = 0.03 + 0.97 * pow(1.0 - max(dot(-V, N), 0.0), 5.0);
    vec4 M = uTexM * vec4(vP.x, 0.0, vP.z, 1.0);
    // Rain rings break the puddles' mirror.
    vec2 pr = rainRings(vP.xz, uTime, uRainK * uRings) * pud * (1.0 - smoothstep(0.02, 0.06, fwidth(x) + fwidth(z)));
    vec4 m = texture2D(tMirror, M.xy / M.w + pr * 0.015);
    R = reflect(V, normalize(vec3(pr.x * 0.4, 1.0, pr.y * 0.4)));
    vec3 refl = mix(k2sky(R), m.rgb, clamp(m.a, 0.0, 1.0) * pud);
    col += refl * fres * (max(tar, sq) * mix(0.3, 0.9, wet) + steel * 0.8 + 0.05);
    // Near the canal, wet asphalt also mirrors the lit banks in long broken streaks.
    if (wet > 0.3 && pud < 0.5 && cx < 60.0) {
      vec2 uv = M.xy / M.w;
      float len = 0.004 + 0.01 * uSmear;
      vec3 sm = vec3(0.0);
      for (int i = -5; i <= 5; i++) sm += texture2D(tMirror, uv + vec2(0.0, float(i) * len)).rgb * exp(-float(i * i) / 12.0);
      col += sm / 5.9 * fres * wet * 0.55 * (0.5 + k2noise(vec2(x * 2.0, z * 0.6))) * (1.0 - smoothstep(40.0, 60.0, cx));
    }
    // Everywhere, each lamp leaves its stretched glint on the wet road, broken by the grain.
    col += streetGlint(vP, V) * wet * tar * (0.4 + 0.8 * k2noise(vP.xz * vec2(3.0, 1.0)));
    // Streetlights; grass loses its colour under them, wet asphalt throws back a gloss.
    vec3 albP = mix(vec3(dot(alb, vec3(0.2126, 0.7152, 0.0722))), alb, tar);
    vec3 sheen = vec3(0.0);
    col += albP * streetLit(vP, N, V, wet * 0.25, sheen) + sheen;
    gl_FragColor = vec4(k2haze(col, vP), 1.0);
  }`,
});
groundMat.extensions = { derivatives: true } as LegacyExt;
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2).translate(0, QUAY, -500), groundMat));
// Beyond the map: plain field parcels out to the horizon, under the haze.
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(20000, 20000).rotateX(-Math.PI / 2).translate(0, QUAY - 0.3, -500), new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: /* glsl */`varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: /* glsl */`varying vec3 vP; ${HEAD}
  void main() {
    if (vP.x > -1500.0 && vP.x < 1500.0 && vP.z > -2000.0 && vP.z < 1000.0) discard;
    float h = k2hash(floor(vP.xz / vec2(160.0, 220.0)));
    vec3 alb = h < 0.5 ? vec3(0.012, 0.018, 0.008) : h < 0.8 ? vec3(0.02, 0.016, 0.01) : vec3(0.026, 0.024, 0.016);
    gl_FragColor = vec4(k2haze(alb * skyAmb(vec3(0.0, 1.0, 0.0)), vP), 1.0);
  }`,
})));
/* ---------- end ground ---------- */

/* ---------- K2: bloom ---------- */
// Lifted from Fireworks: bloom on a float target; only bright sources cross the threshold.
function makeBloom(strength: number, radius: number, threshold: number) {
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), strength, radius, threshold);
  const full = bloom.setSize.bind(bloom);
  // Full size on High, 0.7 on Standard, half on the ladder's rung 2.
  bloom.setSize = (w, h) => { const m = rung >= 2 ? 0.5 : quality() === 'high' ? 1 : 0.7; full(Math.max(1, w * m), Math.max(1, h * m)); };
  // A sigma of radius / 2.5 gives each blur layer a round falloff.
  for (const m of bloom.separableBlurMaterials) {
    // three 0.170 only: r187 has no KERNEL_RADIUS and this loop throws there.
    const r = Number(m.defines.KERNEL_RADIUS), sg = r / 2.5;
    m.uniforms.gaussianCoefficients.value = Array.from({ length: r }, (_, i) => Math.exp(-0.5 * i * i / (sg * sg)));
  }
  return bloom;
}
/* ---------- end K2 ---------- */

/* ---------- K2: grade ---------- */
// Lifted from Fireworks: linear grade before tone mapping, vignette, fixed grain.
function makeGrade({ tint, vig, vigIn, grain }: { tint: V3; vig: number; vigIn: number; grain: number }) {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uRes: { value: new THREE.Vector2(1, 1) },
      uTint: { value: new THREE.Vector3(...tint) },
      uVig: { value: vig },
      uVigIn: { value: vigIn },
      uGrain: { value: grain },
    },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec2 uRes;
    uniform vec3 uTint;
    uniform float uVig, uVigIn, uGrain;
    varying vec2 vUv;
    // An integer hash per pixel; float hashes draw faint stripes here.
    float h(vec2 p) {
      uvec2 q = uvec2(p);
      uint n = (q.x * 1597334677u) ^ (q.y * 3812015801u);
      n *= 1597334677u; n ^= n >> 16; n *= 2246822519u; n ^= n >> 13;
      return float(n) / 4294967295.0;
    }
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb + uTint;
      vec2 q = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
      c *= 1.0 - uVig * smoothstep(uVigIn, 1.1, length(q));
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c *= 1.0 + (h(gl_FragCoord.xy) - 0.5) * uGrain * (0.6 + 0.4 * smoothstep(0.0, 0.3, lum)) * 2.0;
      gl_FragColor = vec4(max(c, 0.0), 1.0);
    }`,
  });
}
/* ---------- end K2 ---------- */

/* ---------- post chain ---------- */
const POST: { bloom: V3; tint: V3; vig: number; vigIn: number; grain: number } = { bloom: [0.16, 0.3, 1.2], tint: [0.0008, 0.0009, 0.0014], vig: 0.45, vigIn: 0.45, grain: 0.03 };
const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
// Ambient occlusion: soft shade where walls meet the ground and roofs meet walls.
const gtao = new GTAOPass(scene, camera, 1, 1);
gtao.output = GTAOPass.OUTPUT.Default;
gtao.blendIntensity = 0.85;
composer.addPass(gtao);
// The occlusion pass draws depth with one override material; rain and lamp heads stay out of it.
{
  const run = gtao.render.bind(gtao);
  gtao.render = (...a) => {
    const rv = rain.visible, hv = heads.visible;
    rain.visible = heads.visible = false;
    run(...a);
    rain.visible = rv; heads.visible = hv;
  };
}
let aoKey = '';
// The occlusion reach follows the view: wide from the air, tight on the towpath.
function tuneAO() {
  const key = view + quality() + rung + (zoom > 3);
  if (key === aoKey) return;
  aoKey = key;
  const r = view === 'vaart' ? [1.2, 2, 4] : zoom > 3 ? [7, 9, 6] : [2.5, 3.5, 5];
  gtao.enabled = rung < 2;
  gtao.updateGtaoMaterial({ radius: r[0], thickness: r[1], distanceExponent: 1, scale: 1, samples: quality() === 'high' ? 16 : 8 });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: r[2], rings: 2, samples: 8 });
}
const taa = new (class extends Pass {
  declare hist: THREE.WebGLRenderTarget[];
  declare i: number;
  declare reset: boolean;
  declare resolve: THREE.ShaderMaterial;
  declare copy: THREE.ShaderMaterial;
  declare quad: FullScreenQuad;
  /* ---------- temporal anti-aliasing ---------- */
  // Each frame the camera shifts by a sub-pixel; frames blend into a history.
  // The history is clamped to the current neighbourhood, so motion does not smear.
  constructor() {
    super();
    this.hist = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }));
    this.i = 0;
    this.reset = true;
    const vs = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
    this.resolve = new THREE.ShaderMaterial({
      uniforms: { tCur: { value: null }, tHist: { value: null }, uK: { value: 1 }, uTexel: { value: new THREE.Vector2() } },
      vertexShader: vs,
      fragmentShader: /* glsl */`uniform sampler2D tCur, tHist; uniform float uK; uniform vec2 uTexel; varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tCur, vUv).rgb, mn = c, mx = c;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec3 q = texture2D(tCur, vUv + vec2(float(x), float(y)) * uTexel).rgb;
          mn = min(mn, q); mx = max(mx, q);
        }
        gl_FragColor = vec4(mix(clamp(texture2D(tHist, vUv).rgb, mn, mx), c, uK), 1.0);
      }`,
    });
    this.copy = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null } }, vertexShader: vs,
      fragmentShader: /* glsl */`uniform sampler2D tDiffuse; varying vec2 vUv; void main() { gl_FragColor = texture2D(tDiffuse, vUv); }`,
    });
    this.quad = new FullScreenQuad(this.resolve);
  }
  setSize(w: number, h: number) {
    for (const t of this.hist) t.setSize(w, h);
    this.resolve.uniforms.uTexel.value.set(1 / w, 1 / h);
    this.reset = true;
  }
  render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget) {
    const a = this.hist[this.i], b = this.hist[1 - this.i], R = this.resolve.uniforms;
    R.tCur.value = readBuffer.texture; R.tHist.value = a.texture; R.uK.value = this.reset ? 1 : 0.12;
    this.quad.material = this.resolve;
    renderer.setRenderTarget(b); this.quad.render(renderer);
    this.copy.uniforms.tDiffuse.value = b.texture;
    this.quad.material = this.copy;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(renderer);
    this.i = 1 - this.i;
    this.reset = false;
  }
})();
composer.addPass(taa);
// Halton (2, 3) jitter, eight steps.
const halton = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const JIT = Array.from({ length: 8 }, (_, i) => [halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5]);
let jitN = 0, viewKey = '';
composer.addPass(makeBloom(...POST.bloom));
const grade = makeGrade(POST);
composer.addPass(grade);
composer.addPass(new OutputPass());

/* ---------- camera and size ---------- */
let size = { w: 1, h: 1, dpr: 1 };
// Look offsets from a drag; they ease toward the target.
const look = { yaw: 0, pitch: 0, ty: 0, tp: 0 };
// Sky eye circles the crossing from high up; drag turns it round a little.
let view = 'kerk';
// Four places: the canal from the towpath, the church square, the station and the pitch.
// Scrolling out from any of the three high places reaches the sky over the town.
// Each pose gives position, target, lens, near plane and exposure.
const VIEWS = ['vaart', 'kerk', 'station', 'voetbal'];
let zoom = 1, fly: { from: Pose; t0: number } | null = null;
const orbit = (T: THREE.Vector3, dist: number, el: number, az: number) => new THREE.Vector3(T.x + dist * Math.cos(el) * Math.sin(az), T.y + dist * Math.sin(el), T.z + dist * Math.cos(el) * Math.cos(az));
// Target, distance, elevation and azimuth for each place; phones sit higher and further back.
// An azimuth from a ground direction, turned a little.
const azOf = (v: number[], turn: number) => Math.atan2(v[0], v[1]) + turn;
const RAIL_N = [-RAIL.d[1], RAIL.d[0]];
const PLACES: Record<string, Place> = {
  kerk: { T: SQ.C, d: [140, 190], el: [0.42, 0.56], az: [azOf(SQ.V, 0.45), azOf(SQ.V, 0.35)] },
  station: { T: RAIL.o, d: [110, 150], el: [0.36, 0.5], az: [azOf(RAIL_N, 0.6), azOf(RAIL_N, 0.45)] },
  voetbal: { T: PITCH, d: [150, 200], el: [0.45, 0.6], az: [azOf(PITCH_V, 0.5), azOf(PITCH_V, 0.4)] },
};
function pose(v: string, portrait: boolean): Pose {
  const P = PLACES[v];
  if (P) {
    const i = portrait ? 1 : 0, T = new THREE.Vector3(P.T[0], 0, P.T[1]);
    // Far out, the camera climbs toward a top-down view of the whole sprawl.
    const out = Math.max(0, Math.log(zoom) / Math.log(9));
    const el = P.el[i] + (0.75 - P.el[i]) * out - look.pitch * 2, az = P.az[i] + look.yaw * 2.5;
    return { p: orbit(T, P.d[i] * zoom, el, az), t: T, fov: portrait ? 50 : 38, near: zoom > 3 ? 2 : 0.5, exp: 1.45 + 0.25 * out };
  }
  // A low eye on the near towpath, turned a little toward the far bank; zoom narrows the lens.
  const zc = ROAD_Z + 174, p = new THREE.Vector3(canalX(zc) - canalW(zc) - (portrait ? 0.6 : 2.6), QUAY + 1.6, zc);
  const rx = (portrait ? -0.06 : 0.0) + look.pitch, ry = -(portrait ? 0.26 : 0.22) + look.yaw;
  const f = new THREE.Vector3(-Math.sin(ry) * Math.cos(rx), Math.sin(rx), -Math.cos(ry) * Math.cos(rx));
  return { p, t: p.clone().addScaledVector(f, 50), fov: (portrait ? 62 : 44) * zoom, near: 0.1, exp: 1.25 };
}
const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
function frame() {
  const portrait = size.w < size.h;
  camera.aspect = size.w / size.h;
  let q = pose(view, portrait);
  // A flight eases from the last pose to the new one over 1.2 s.
  if (fly) {
    const k = Math.min(1, (performance.now() - fly.t0) / (reduced() ? 1 : 1200));
    if (k >= 1) fly = null;
    else {
      const e = ease(k), a = fly.from;
      q = { p: a.p.clone().lerp(q.p, e), t: a.t.clone().lerp(q.t, e), fov: a.fov + (q.fov - a.fov) * e, near: Math.min(a.near, q.near), exp: a.exp + (q.exp - a.exp) * e };
    }
  }
  camera.position.copy(q.p);
  camera.up.set(0, 1, 0);
  camera.lookAt(q.t);
  camera.fov = q.fov;
  // A far near plane keeps depth precise for the occlusion pass.
  camera.near = q.near;
  renderer.toneMappingExposure = q.exp;
  camPose = q;
  tuneAO();
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
let camPose: Pose | null = null;
function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, r.width), h = Math.max(1, r.height);
  // Rung 1 of the ladder drops the pixel ratio; rung 2 shrinks the mirror.
  size = { w, h, dpr: pixelRatio(w, h, { maxDpr: 1.5, budget: 1.6e6, low: rung >= 1 }) };
  renderer.setPixelRatio(size.dpr);
  SLU.uDpr.value = size.dpr;
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  // The mirror runs at half size, three quarters on High, a quarter on rung 2.
  const m = rung >= 2 ? 0.25 : quality() === 'high' ? 0.75 : 0.5;
  mirrorRT.setSize(Math.max(1, Math.round(w * size.dpr * m)), Math.max(1, Math.round(h * size.dpr * m)));
  grade.uniforms.uRes.value.set(w * size.dpr, h * size.dpr);
  stage.style.setProperty('--box', `${Math.max(0, (h - w / 2.39) / 2)}px`);
  frame();
  draw();
}
let visible = !document.hidden;
function draw() {
  if (!visible) return;
  U.uNow.value = nowS();
  // The sky dome follows the eye, so its far side never passes the far plane.
  sky.position.copy(camera.position);
  placeRain();
  renderMirror();
  // A new view, size or lens restarts the history.
  const key = camera.matrixWorld.elements.join() + camera.fov + size.w + size.h + size.dpr;
  if (key !== viewKey) { viewKey = key; taa.reset = true; }
  const W = size.w * size.dpr, H = size.h * size.dpr, [jx, jy] = JIT[jitN++ % JIT.length];
  camera.setViewOffset(W, H, jx, jy, W, H);
  composer.render();
  camera.clearViewOffset();
}

/* Frame loop: full rate while a drag eases, 30 fps while the water drifts, then sleep. */
// QA can shorten the sleep with ?sleep=<ms>.
const SLEEP = +QS.get('sleep')! || 60000;
// raf is -1 while a drifting frame waits out its 31 ms gap.
let raf = 0, driftT = 0, lastT = 0, lastDraw = 0, lastInput = performance.now(), pace = reduced() ? 0 : 1, simT = 0;
const busy = () => !!press || Math.abs(look.ty - look.yaw) + Math.abs(look.tp - look.pitch) > 1e-4 || nowS() < warmUntil || U.uBell.value > 0.01 || boats.length > 0 || easing() || nowS() < tapUntil || !!fly;
function tick(now: number) {
  raf = 0;
  if (!visible || document.hidden) { lastT = 0; return; }
  const dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 0;
  lastT = now;
  // Ambient drift eases out over 2 s once idle, and stays off in reduced motion.
  const awake = !reduced() && now - lastInput < SLEEP;
  pace = awake ? Math.min(1, pace + dt / 2) : Math.max(0, pace - dt / 2);
  const lively = busy();
  try {
    simT += dt * pace;
    U.uTime.value = simT;
    U.uNow.value = nowS();
    // The bell glow fades over about 6 s.
    U.uBell.value *= Math.exp(-dt / 2);
    easeWeather(dt);
    stepBoats(dt);
    stepPlaces(dt);
    soundTick(dt);
    const k = 1 - Math.exp(-dt * (reduced() ? 6 : 10));
    look.yaw += (look.ty - look.yaw) * k;
    look.pitch += (look.tp - look.pitch) * k;
    if (lively || now - lastDraw >= 31) {
      frame();
      draw();
      watch(now, lively);
      lastDraw = now;
    }
  } finally {
    if (visible && lively) raf = requestAnimationFrame(tick);
    // Drifting asks for a frame only after the 31 ms gap, so it stays at 30 fps.
    else if (visible && pace > 0) { raf = -1; driftT = setTimeout(() => { raf = requestAnimationFrame(tick); }, Math.max(0, 31 - (performance.now() - now))); }
    // On sleep, one full jitter cycle settles the resting frame.
    else { lastT = 0; frame(); for (let i = 0; i < JIT.length; i++) draw(); kit.rest(() => !raf && !pending()); }
  }
}
function wake() {
  lastInput = performance.now();
  if (raf === -1) { clearTimeout(driftT); raf = 0; }
  if (!raf && visible && !document.hidden) raf = requestAnimationFrame(tick);
}
/* Performance ladder: slow frames step quality down a rung, never back up. */
let watchFrom = 0, watchN = 0, watchSum = 0, prevDraw = 0;
function watch(now: number, lively: boolean) {
  const gap = now - prevDraw;
  prevDraw = now;
  if (gap > 200) { watchFrom = now; watchN = watchSum = 0; return; }
  if (!watchFrom) watchFrom = now;
  if (now - watchFrom < 4000) return;
  watchN++; watchSum += gap;
  if (watchN < 2 || now - watchFrom < 6000) return;
  if (watchSum / watchN > (lively ? 1000 / 38 : 1000 / 22) && rung < 2) { rung++; resize(); }
  watchFrom = now - 4000; watchN = watchSum = 0;
}
whenVisible(stage, vis => {
  visible = vis;
  if (!vis) { cancelAnimationFrame(raf); clearTimeout(driftT); raf = 0; lastT = 0; stopAll(); return; }
  draw();
  wake();
});
new ResizeObserver(() => resize()).observe(stage);
onQuality(() => resize());
// Reduced motion: lamps warm in 1 s and raindrops leave no rings.
const motion = () => { U.uWarmT.value = reduced() ? 1 : 3; U.uRings.value = reduced() ? 0 : 1; };
motion();
onReducedChange(() => { motion(); wake(); });

/* Pointer: a press turns into a drag after 8 px, or a hold after 260 ms. */
let press: { id: number; x: number; y: number; at: number; drag: boolean; yaw: number; pitch: number } | null = null;
// Scroll or pinch zooms: the high views move in and out, the towpath narrows its lens.
const ZOOM: Record<string, Pt> = { vaart: [0.45, 1.3], kerk: [0.35, 9], station: [0.35, 9], voetbal: [0.35, 9] };
function setZoom(z: number) {
  const [a, b] = ZOOM[view];
  zoom = Math.max(a, Math.min(b, z));
  taa.reset = true;
  wake();
}
stage.addEventListener('wheel', e => { e.preventDefault(); setZoom(zoom * Math.exp(e.deltaY * 0.0012)); }, { passive: false });
// Two fingers down start a pinch and cancel any drag or tap.
const pts = new Map<number, { x: number; y: number }>();
let pinch: { d0: number; z0: number } | null = null;
const spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
stage.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  stage.setPointerCapture(e.pointerId);
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pts.size === 2) { pinch = { d0: spread(), z0: zoom }; press = null; stage.classList.remove('held'); wake(); return; }
  press = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), drag: false, yaw: look.ty, pitch: look.tp };
  wake();
});
stage.addEventListener('pointermove', e => {
  if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pts.size >= 2) { setZoom(pinch.z0 * pinch.d0 / spread()); return; }
  if (!press || e.pointerId !== press.id) return;
  if (!press.drag && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) { press.drag = true; stage.classList.add('held'); }
  if (!press.drag) return;
  // Drag looks along the canal, a little each way.
  const s = 1.4 / Math.max(size.w, size.h);
  // The high views turn further round than the towpath.
  const yr = view === 'vaart' ? 0.3 : 0.6;
  look.ty = Math.max(-yr, Math.min(yr, press.yaw + (e.clientX - press.x) * s));
  look.tp = Math.max(-0.08, Math.min(0.1, press.pitch + (e.clientY - press.y) * s * 0.5));
  wake();
});
const end = (e: PointerEvent) => {
  pts.delete(e.pointerId);
  if (pts.size < 2) pinch = null;
  if (!press || e.pointerId !== press.id) return;
  press = null;
  stage.classList.remove('held');
  wake();
};
stage.addEventListener('pointerup', e => {
  if (press && e.pointerId === press.id && !press.drag && performance.now() - press.at < 260) tapAt(e.clientX, e.clientY);
  end(e);
});
stage.addEventListener('pointercancel', end);
stage.addEventListener('lostpointercapture', end);


/* ---------- sound: rain, wind, lamps and a far carillon ---------- */
// Muted by default; the kit starts on a gesture and sleeps when the toy settles.
const kit = audioKit({ keys: new Set([' ']) });
let A: Mix | null = null;
// Scheduled one-shots; a hidden tab stops them all.
const voices = new Set<AudioScheduledSourceNode>();
let pendEnd = 0;
const jit = (x: number, k: number) => x * (1 + (Math.random() - 0.5) * 2 * k);
// A decaying noise burst makes the reverb's impulse.
function impulse(ac: AudioContext, sec: number, decay: number) {
  const n = Math.round(ac.sampleRate * sec), b = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay);
  }
  return b;
}
function noiseLoop(ac: AudioContext, rate: number) {
  const s = ac.createBufferSource();
  s.buffer = kit.noise; s.loop = true; s.playbackRate.value = rate;
  s.start();
  return s;
}
// The graph builds once per context: a bus, a long reverb, and the two beds.
function graph() {
  const ac = kit.live();
  if (!ac) return null;
  if (A?.ac === ac) return A;
  const bus = ac.createGain();
  bus.connect(kit.out!);
  const verb = ac.createConvolver();
  verb.buffer = impulse(ac, 5, 2.4);
  verb.connect(bus);
  // Rain on stone: a soft band of hiss.
  const hissG = ac.createGain(); hissG.gain.value = 0;
  const hbp = ac.createBiquadFilter(); hbp.type = 'bandpass'; hbp.frequency.value = 3200; hbp.Q.value = 0.4;
  noiseLoop(ac, 1).connect(hbp).connect(hissG).connect(bus);
  // Wind: low noise whose filter breathes.
  const windG = ac.createGain(); windG.gain.value = 0;
  const wlp = ac.createBiquadFilter(); wlp.type = 'lowpass'; wlp.frequency.value = 240; wlp.Q.value = 0.8;
  const lfo = ac.createOscillator(), lfoG = ac.createGain();
  lfo.frequency.value = 0.07; lfoG.gain.value = 110;
  lfo.connect(lfoG).connect(wlp.frequency); lfo.start();
  noiseLoop(ac, 0.3).connect(wlp).connect(windG).connect(bus);
  A = { ac, bus, verb, hissG, windG, bellEnd: 0 };
  return A;
}
// A voice's pan from its place on screen.
function panAt(x: number, y: number, z: number) {
  proj.set(x, y, z).project(camera);
  return Math.max(-0.9, Math.min(0.9, proj.x * 0.8));
}
function track(node: AudioScheduledSourceNode, end: number) { voices.add(node); pendEnd = Math.max(pendEnd, end); node.onended = () => voices.delete(node); }
// One plink: a short sine that drops a little, somewhere on the water.
function plink(g: Mix, t: number) {
  const ac = g.ac, o = ac.createOscillator(), e = ac.createGain(), p = ac.createStereoPanner();
  const f = 1300 * Math.pow(2.6, Math.random());
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.82, t + 0.05);
  e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(jit(0.018, 0.5), t + 0.002);
  e.gain.exponentialRampToValueAtTime(0.0001, t + jit(0.05, 0.4));
  p.pan.value = (Math.random() - 0.5) * 1.6;
  o.connect(e).connect(p).connect(g.bus);
  o.start(t); o.stop(t + 0.08);
  track(o, t + 0.08);
}
// The beds follow the eased weather; plinks fall at a rate set by the rain.
function soundTick(dt: number) {
  const g = graph();
  if (!g) return;
  const t = g.ac.currentTime, rk = U.uRainK.value, far = view === 'vaart' ? 1 : zoom > 3 ? 0.55 : 0.8;
  g.hissG.gain.setTargetAtTime(0.16 * rk * far, t, 0.4);
  g.windG.gain.setTargetAtTime((0.025 + 0.11 * W.uWind.value) * far, t, 0.6);
  if (reduced() || rk < 0.02) return;
  for (let n = rk * 28 * far * dt; n > 0; n--) if (Math.random() < n) plink(g, t + Math.random() * dt);
}
// A lamp: a relay click; sodium then hums up through its warm-up and falls silent.
function lampSound(i: number, on: boolean) {
  const g = graph();
  if (!g) return;
  const ac = g.ac, t = ac.currentTime + 0.01, l = SL[i], p = ac.createStereoPanner();
  p.pan.value = panAt(l.x, QUAY + l.y, l.z);
  p.connect(g.bus);
  const c = ac.createBufferSource(), cb = ac.createBiquadFilter(), ce = ac.createGain();
  c.buffer = kit.noise; c.playbackRate.value = jit(1, 0.2);
  cb.type = 'bandpass'; cb.frequency.value = jit(2200, 0.25); cb.Q.value = 3;
  ce.gain.setValueAtTime(jit(0.35, 0.3), t); ce.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
  c.connect(cb).connect(ce).connect(p);
  c.start(t, Math.random() * 0.5); c.stop(t + 0.04);
  track(c, t + 0.04);
  if (!on || l.led) return;
  // Mains hum at 100 Hz, rising as the arc strikes and warms, then settling.
  const warm = U.uWarmT.value, o = ac.createOscillator(), bp = ac.createBiquadFilter(), e = ac.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(jit(92, 0.02), t); o.frequency.linearRampToValueAtTime(jit(100, 0.01), t + warm);
  bp.type = 'bandpass'; bp.frequency.value = 300; bp.Q.value = 1.2;
  e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(jit(0.05, 0.3), t + warm * 0.8);
  e.gain.exponentialRampToValueAtTime(0.0005, t + warm + 1.2);
  o.connect(bp).connect(e).connect(p);
  o.start(t); o.stop(t + warm + 1.3);
  track(o, t + warm + 1.3);
}
// The carillon: an original eight-note phrase, minor, on additive bells.
// Partials: hum 0.5, prime 1, minor tierce 1.2, quint 1.5, nominal 2.
const PHRASE = [[67, 0], [70, 0.42], [74, 0.84], [72, 1.26], [70, 1.68], [67, 2.1], [65, 2.52], [67, 3.06]];
const PARTS = [[0.5, 0.45, 6], [1, 1, 3.6], [1.2, 0.55, 2.6], [1.5, 0.3, 2], [2, 0.45, 1.6]];
function bell(g: Mix, dest: AudioNode, f: number, t: number, k: number) {
  for (const [r, a, dk] of PARTS) {
    const o = g.ac.createOscillator(), e = g.ac.createGain();
    o.frequency.value = f * r;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(a * k, t + 0.004);
    e.gain.exponentialRampToValueAtTime(0.0001, t + dk);
    o.connect(e).connect(dest);
    o.start(t); o.stop(t + dk + 0.05);
    track(o, t + dk + 0.05);
  }
}
// Sound from the tower arrives 0.6 s late, dulled by distance, mostly reverb.
// A second tap waits for the phrase to end; it never overlaps.
function carillon() {
  const g = graph();
  if (!g) return;
  const ac = g.ac, t0 = Math.max(ac.currentTime + 0.6, g.bellEnd);
  if (g.bellEnd > ac.currentTime + 4) return;
  const lp = ac.createBiquadFilter(), dry = ac.createGain(), send = ac.createGain(), p = ac.createStereoPanner();
  lp.type = 'lowpass'; lp.frequency.value = view === 'kerk' && zoom < 2 ? 4200 : 2200;
  dry.gain.value = 0.35; send.gain.value = 0.9;
  p.pan.value = panAt(TOWER_C[0], QUAY + 30, TOWER_C[1]);
  lp.connect(dry).connect(p).connect(g.bus);
  lp.connect(send).connect(g.verb);
  const cents = (Math.random() - 0.5) * 0.06;
  for (const [m, dt] of PHRASE) bell(g, lp, 440 * Math.pow(2, (m - 69) / 12 + cents / 12), t0 + (dt ? jit(dt, 0.03) : 0), jit(0.09, 0.15));
  g.bellEnd = t0 + 3.06 + 0.5;
  pendEnd = Math.max(pendEnd, t0 + 9);
}
// Wing clatter: short noise claps, thick at first, thinning as the flock climbs away.
function clatter() {
  const g = graph();
  if (!g) return;
  const ac = g.ac, t0 = ac.currentTime + 0.02, p = ac.createStereoPanner(), lp = ac.createBiquadFilter();
  p.pan.value = panAt(FLOCK_LOFT[0], QUAY + 3, FLOCK_LOFT[1]);
  lp.type = 'lowpass'; lp.frequency.value = view === 'kerk' && zoom < 2 ? 5000 : 2600;
  lp.connect(p).connect(g.bus);
  for (let i = 0; i < 70; i++) {
    const t = t0 + 1.8 * Math.pow(Math.random(), 1.8), s = ac.createBufferSource(), bp = ac.createBiquadFilter(), e = ac.createGain();
    s.buffer = kit.noise; s.playbackRate.value = jit(1, 0.3);
    bp.type = 'bandpass'; bp.frequency.value = jit(1700, 0.4); bp.Q.value = 1.4;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(jit(0.07, 0.5) * (1 - (t - t0) / 2.2), t + 0.004);
    e.gain.exponentialRampToValueAtTime(0.0005, t + jit(0.045, 0.4));
    s.connect(bp).connect(e).connect(lp);
    s.start(t, Math.random() * 0.5); s.stop(t + 0.08);
    track(s, t + 0.08);
  }
}
// A hidden tab stops every voice and lets the beds fall silent.
function stopAll() {
  for (const v of voices) { try { v.stop(); } catch (e) { /* already stopped */ } }
  voices.clear();
  if (A) { A.bellEnd = 0; A.hissG.gain.value = 0; A.windG.gain.value = 0; }
}
const pending = () => (kit.ac ? kit.ac.currentTime < pendEnd : false);
/* ---------- end sound ---------- */

/* ---------- lamps you can tap ---------- */
let warmUntil = 0;
// A lamp's handle: toggle flips it against what it shows now.
function lamp(i: number) {
  return {
    toggle() {
      const d = U.tSL.value!.image.data!, o = (slRow(i) + 2 * SLW) * 4, l = SL[i];
      const auto = U.uDusk.value > l.mark + 0.0125;
      const lit = d[o] > 0 || (d[o] === 0 && auto);
      d[o] = lit ? -1 : 1;
      d[o + 1] = nowS();
      U.tSL.value!.needsUpdate = true;
      warmUntil = d[o + 1] + 3.2;
      lampSound(i, !lit);
      taa.reset = true;
      wake();
      return !lit;
    },
  };
}
// The church tower's corners, for picking.
const TOWER = [[TOWER_C[0] - 5, TOWER_C[1] - 5], [TOWER_C[0] + 5, TOWER_C[1] + 5]];
const proj = new THREE.Vector3();
const toPx = (x: number, y: number, z: number, r: DOMRect) => { proj.set(x, y, z).project(camera); return proj.z > 1 ? null : [(proj.x * 0.5 + 0.5) * r.width, (0.5 - proj.y * 0.5) * r.height]; };
// What a tap at client x, y hits: the nearest lamp head within 28 px, or the church.
// Inside the tower's screen box the church wins unless a head is within 10 px.
function pickAt(cx: number, cy: number) {
  const r = stage.getBoundingClientRect(), px = cx - r.left, py = cy - r.top;
  let best = -1, bd = 28;
  SL.forEach((l, i) => {
    const q = toPx(l.x, QUAY + l.y, l.z, r);
    if (!q) return;
    const dd = Math.hypot(q[0] - px, q[1] - py);
    if (dd < bd) { bd = dd; best = i; }
  });
  // The church: the screen box of the tower and spire.
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const x of [TOWER[0][0], TOWER[1][0]]) for (const z of [TOWER[0][1], TOWER[1][1]]) for (const y of [QUAY, QUAY + 62]) {
    const q = toPx(x, y, z, r);
    if (!q) continue;
    x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]);
  }
  const tower = px > x0 - 6 && px < x1 + 6 && py > y0 - 6 && py < y1 + 6;
  if (tower && (best < 0 || bd > 10)) return { belfry: true };
  // The flock's loft: a tap near it, with no lamp closer, releases the pigeons.
  const lq = toPx(FLOCK_LOFT[0], QUAY + 2, FLOCK_LOFT[1], r);
  if (lq && Math.hypot(lq[0] - px, lq[1] - py) < 26 && (best < 0 || bd > 10)) return { loft: true };
  return best >= 0 ? { lamp: best } : null;
}
// A tap on the canal starts a ring where the ray meets the water.
let tapN = 0, tapUntil = 0;
function ripple(cx: number, cy: number) {
  const r = stage.getBoundingClientRect();
  proj.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1, 0.5).unproject(camera).sub(camera.position);
  if (proj.y >= -1e-4) return;
  const t = -camera.position.y / proj.y, x = camera.position.x + proj.x * t, z = camera.position.z + proj.z * t;
  if (Math.abs(x - canalX(z)) > canalW(z)) return;
  W.uTap.value[tapN++ % 4].set(x, z, U.uTime.value, view === 'vaart' ? 1 : zoom > 3 ? 3 : 2);
  tapUntil = nowS() + 4;
  taa.reset = true;
  wake();
}
function tapAt(cx: number, cy: number) {
  const hit = pickAt(cx, cy);
  if (hit?.lamp != null) lamp(hit.lamp).toggle();
  else if (hit?.belfry) { U.uBell.value = 1; carillon(); taa.reset = true; wake(); }
  else if (hit?.loft) { releaseFlock(); clatter(); wake(); }
  else ripple(cx, cy);
}

/* ---------- bar ---------- */
// The weather sets the water; rain itself comes in Task 3.
// Each chip: wind ripple, reflection smear, rain. The water eases toward them.
const WEATHER: Record<string, V3> = { dry: [0.1, 0.3, 0], drizzle: [0.4, 0.55, 0.25], rain: [0.7, 0.8, 0.6], downpour: [1.0, 1.0, 1.0] };
let wx = WEATHER.dry;
act.weather = v => { wx = WEATHER[v] ?? WEATHER.dry; taa.reset = true; wake(); };
act.boat = () => addBoat();
// Over about 2 s the rain thins or thickens; the mirror settles over about 3 s.
function easeWeather(dt: number) {
  const k = 1 - Math.exp(-dt / 0.8), k2 = 1 - Math.exp(-dt / 1.1);
  W.uWind.value += (wx[0] - W.uWind.value) * k2;
  W.uSmear.value += (wx[1] - W.uSmear.value) * k2;
  U.uRainK.value += (wx[2] - U.uRainK.value) * k;
  U.uHaze.value = 0.0026 * (1 + 1.2 * U.uRainK.value);
}
const easing = () => Math.abs(wx[0] - W.uWind.value) + Math.abs(wx[1] - W.uSmear.value) + Math.abs(wx[2] - U.uRainK.value) > 0.004;
act.dusk = v => { setDusk(v); taa.reset = true; wake(); draw(); };
act.letterbox = on => { stage.toggleAttribute('data-letterbox', on); };
// A new view flies from wherever the camera is now.
act.view = v => {
  if (v === view || !VIEWS.includes(v)) return;
  fly = camPose ? { from: camPose, t0: performance.now() } : null;
  view = v;
  look.yaw = look.ty = look.pitch = look.tp = 0;
  zoom = 1;
  save('view', v);
  rock.dataset.v = v;
  rock.querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === v)));
  wake();
};
view = VIEWS.includes(saved('view', 'kerk')) ? saved('view', 'kerk') : 'kerk';
/* ---------- the camera rocker ---------- */
// One slab, four places, top to bottom; arrow keys step it while it has focus.
const rock = document.createElement('div');
rock.className = 'cn-pad';
rock.setAttribute('role', 'radiogroup');
rock.setAttribute('aria-label', 'Camera');
rock.dataset.v = view;
for (const [v, label] of [['vaart', 'Vaart'], ['kerk', 'Kerk'], ['station', 'Station'], ['voetbal', 'Voetbal']]) {
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.v = v; b.textContent = label;
  b.setAttribute('role', 'radio');
  b.setAttribute('aria-checked', String(v === view));
  b.addEventListener('click', () => act.view(v));
  rock.append(b);
}
rock.addEventListener('keydown', e => {
  const d = { ArrowUp: -1, ArrowDown: 1 }[e.key];
  if (!d) return;
  e.preventDefault(); e.stopPropagation();
  const v = VIEWS[Math.max(0, Math.min(VIEWS.length - 1, VIEWS.indexOf(view) + d))];
  act.view(v);
  rock.querySelector<HTMLElement>(`[data-v="${v}"]`)!.focus();
});
/* ---------- end camera rocker ---------- */
setDusk(ui.slider?.value ?? 0.35);
// The saved weather applies at once on load, with no easing.
wx = WEATHER[ui.choice?.value as string] ?? WEATHER.dry;
easeWeather(60);
act.letterbox(!!ui.setting('letterbox')?.value);

/* ---------- ready ---------- */
// The intro holds until shaders compile and the first frame draws.
resize();
renderer.compileAsync(scene, camera).then(() => {
  draw();
  canvas.classList.add('on');
  markReady();
  wake();
}, () => { canvas.classList.add('on'); markReady(); });
