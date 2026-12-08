import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { initPage, whenVisible, pixelRatio, onQuality, linFit, reduced, onReducedChange, audioKit } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { FLASHGUARD } from '../../shared/flashguard.js';

type Pair = [number, number];
type Triple = [number, number, number];
type RoadClass = 0 | 1 | 2 | 3 | 4;
interface RoadsData {
  q: number;
  border: number[];
  outline: number[][];
  roads: [RoadClass, 0 | 1, ...number[]][];
  fade: (number[] | null)[];
  junctions: number[];
  rail?: number[][];
  vc?: { roads: Record<string, [number[], number[]]> };
}
interface Actions {
  air(v: string): void;
  style(v: string): void;
  zoom(v: number): void;
  sw(): void;
  rush(): void;
  tilt(v: number): void;
  near(on: boolean): void;
  reset(): void;
  cut(): void;
  atlas(on: boolean): void;
  glow(v: number): void;
  detail(v: string): void;
}

const stage = document.getElementById('stage')!;
// Bar handlers bind once the scene exists.
const act: Actions = { air() {}, style() {}, zoom() {}, sw() {}, rush() {}, tilt() {}, near() {}, reset() {}, cut() {}, atlas() {}, glow() {}, detail() {} };
const QS = new URLSearchParams(location.search);
const T0 = performance.now();
const nowS = () => (performance.now() - T0) / 1000;
const ui = initPage({ id: 'motorway', bar: {
  choice: { label: 'Style', value: 'sodium', options: [
    { value: 'sodium', label: 'Sodium' }, { value: 'led', label: 'LED' },
    { value: 'tactical', label: 'Tactical' }, { value: 'thermal', label: 'Thermal' },
  ], onPick: v => act.style(v) },
  slider: { label: 'Zoom', min: 0, max: 1, step: 0.001, value: QS.has('z') ? +(QS.get('z') as string) : 0, onInput: v => act.zoom(v) },
  actions: [
    { verb: 'switch', key: 'S', onPress: () => act.sw() },
    { verb: 'rush', key: 'R', onPress: () => act.rush() },
    { verb: 'blackout', key: 'B', onPress: () => act.cut() },
  ],
  settings: [
    { type: 'choice', id: 'air', group: 'Scene', label: 'Air', value: 'haze', persist: true, onPick: v => act.air(v),
      options: [{ value: 'clear', label: 'Clear' }, { value: 'haze', label: 'Haze' }, { value: 'fog', label: 'Fog' }] },
    { type: 'toggle', id: 'near', group: 'Scene', label: 'Neighbours', value: true, persist: true, onToggle: on => act.near(on) },
    { type: 'toggle', id: 'atlas', group: 'Scene', label: 'Atlas', value: false, persist: true, onToggle: on => act.atlas(on) },
    { type: 'slider', id: 'tilt', group: 'Look', label: 'Tilt-shift', min: 0, max: 1, step: 0.01, value: 0.6, persist: true, onInput: v => act.tilt(v) },
    { type: 'slider', id: 'glow', group: 'Look', label: 'Glow', min: 0, max: 1.5, step: 0.01, value: 0.6, persist: true, onInput: v => act.glow(v) },
    { type: 'choice', id: 'detail', group: 'Look', label: 'Bloom detail', value: 'full', persist: true, onPick: v => act.detail(v),
      options: [{ value: 'half', label: 'Half' }, { value: 'full', label: 'Full' }] },
  ],
  reset: () => act.reset(),
  quality: true,
  keys: [['scroll', 'zoom the view'], ['drag', 'move the map']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['scroll', 'Zoom the view'], ['+ - ↑ ↓', 'Zoom the view'], ['drag', 'Move the map'],
    ['S', 'Switch the lamps on and off'], ['R', 'Show and hide the rush hour'], ['B', 'Black out the grid'],
    ['← →', 'Step the hour in the rush hour'], ['drag', 'Set the hour on the chart']],
} });

let markReady!: () => void;
const sceneReady = new Promise<void>(r => { markReady = r; });
const loaded = new Promise<Event | void>(r => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })));
playIntro({ ready: Promise.all([loaded, document.fonts.ready, sceneReady]) });

let renderer!: THREE.WebGLRenderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  if (!renderer.capabilities.isWebGL2) throw new Error('no WebGL 2');
} catch (err) {
  (stage.querySelector('.fail') as HTMLElement).hidden = false; ui.hideControls?.(); markReady();
  throw err;
}
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const canvas = renderer.domElement;
stage.prepend(canvas);

/* ---------- geography ---------- */
// Equirectangular projection around 50.6 N, 4.5 E, in metres.
// x runs east and z runs south.
const LAT0 = 50.6, LON0 = 4.5;
const KX = 111320 * Math.cos(LAT0 * Math.PI / 180), KY = 110570;
const geoRaw = (lon: number, lat: number): Pair => [(lon - LON0) * KX, -(lat - LAT0) * KY];

// The coast, west to north-east. The sea lies to its left.
// Both ends run far off screen, so the line's round caps never show.
const COAST = [[-1.5, 49.6], [0.1, 49.5], [1.1, 49.93], [1.6, 50.25], [1.6, 50.73], [2.0, 51.0], [2.54, 51.09], [3.37, 51.37], [3.6, 51.5], [3.9, 51.7], [4.1, 52.0], [4.6, 52.6], [4.75, 53.1], [5.5, 53.6], [8.0, 54.2]];
// Towns: lon, lat, radius in km, level. Inside the border they glow warm.
const TOWNS = [
  [4.36, 50.85, 9, 1], [4.41, 51.22, 7, 0.9], [3.72, 51.05, 5, 0.7], [5.57, 50.63, 6, 0.75], [4.44, 50.41, 6, 0.7],
  [3.22, 51.21, 3.5, 0.5], [4.87, 50.47, 3.5, 0.45], [4.7, 50.88, 3, 0.45], [3.95, 50.45, 3, 0.4], [4.48, 51.03, 3, 0.4],
  [5.34, 50.93, 3, 0.4], [3.26, 50.83, 3.5, 0.45], [2.92, 51.22, 3, 0.45], [4.04, 50.94, 2.5, 0.35], [5.5, 50.96, 3, 0.35],
  [3.39, 50.61, 2.5, 0.3], [5.86, 50.59, 2.5, 0.3], [5.82, 49.68, 2, 0.25], [4.3, 51.28, 6, 0.5],
  [4.14, 51.165, 2.5, 0.35], [3.12, 50.945, 2.2, 0.3], [4.95, 51.32, 2.2, 0.3], [4.19, 50.48, 3, 0.4], [4.32, 50.6, 2, 0.25],
  [4.61, 50.715, 2, 0.25], [5.24, 50.52, 1.8, 0.22], [5.19, 50.815, 2, 0.25], [2.88, 50.85, 2, 0.25], [4.1, 51.03, 2, 0.25],
  [4.48, 50.9, 2, 0.35], [3.8, 51.11, 3.5, 0.35], [5.0, 51.16, 2, 0.25], [4.93, 50.8, 1.8, 0.2],
  [3.06, 50.63, 10, 0.8], [5.69, 50.85, 4, 0.45], [6.08, 50.78, 6, 0.6], [5.47, 51.44, 6, 0.6], [4.78, 51.59, 5, 0.5],
  [6.13, 49.61, 5, 0.5], [3.52, 50.36, 4, 0.4], [2.37, 51.03, 5, 0.5], [4.48, 51.92, 10, 0.8], [6.95, 50.94, 12, 0.9],
  [3.83, 51.33, 3, 0.3], [4.3, 51.49, 3, 0.35], [6.17, 49.12, 6, 0.5],
];
// The hero lamp stands on the northbound E19, 170 m short of the L53 rail bridges.
const HERO_LL: Pair = [4.4529, 51.01224];

// Roads and border come from OpenStreetMap, simplified offline into roads.json.
// Classes: 0 motorway, 1 trunk, 2 primary, 3 a neighbour's motorway, 4 a slip road.
let DATA: RoadsData;
try {
  const r = await fetch('./roads.json');
  if (!r.ok) throw new Error(`roads.json ${r.status}`);
  DATA = await r.json() as RoadsData;
} catch (err) {
  const f = stage.querySelector('.fail') as HTMLElement;
  f.textContent = 'Lit motorway could not load its road map. Reload to try again.';
  f.hidden = false; ui.hideControls?.(); markReady();
  throw err;
}
const decode = (a: number[]) => {
  const out: Pair[] = [];
  let x = 0, y = 0;
  for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; out.push(geoRaw(x / DATA.q, y / DATA.q)); }
  return out;
};
const ROADS = DATA.roads.map(r => ({ c: r[0], o: r[1] === 1, p: decode(r.slice(2)) }));

/* ---------- network ---------- */
// Lamps stand every 50 m on fast roads and every 40 m on main roads.
const HEAD_H = 12, HEAD_OFF = 4;
const GAP = [50, 50, 40, 50, 40], STEP = [40, 60, 110, 220, 25];
// Hermite curves smooth each polyline; samples fall evenly along it.
// A baked per-point value F rides along, linearly, into fo.
function sample(P: Pair[], step: number, F: number[] | null = null, fo: number[] | null = null) {
  const out: Pair[] = [], n = P.length;
  const L = (a: Pair, b: Pair) => Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6;
  for (let i = 0; i < n - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n - 1, i + 2)];
    const l1 = L(p1, p2), k1 = l1 / (L(p0, p1) + l1), k2 = l1 / (l1 + L(p2, p3));
    // Tangents scale to the segment, so short segments do not overshoot.
    const m1 = [(p2[0] - p0[0]) * k1, (p2[1] - p0[1]) * k1], m2 = [(p3[0] - p1[0]) * k2, (p3[1] - p1[1]) * k2];
    const k = Math.max(1, Math.ceil(l1 / step));
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
      out.push([h00 * p1[0] + h10 * m1[0] + h01 * p2[0] + h11 * m2[0], h00 * p1[1] + h10 * m1[1] + h01 * p2[1] + h11 * m2[1]]);
      if (F) (fo as number[]).push((F[i] + (F[i + 1] - F[i]) * t) / 100);
    }
  }
  out.push(P[n - 1].slice() as Pair);
  if (F) (fo as number[]).push(F[n - 1] / 100);
  return out;
}
// Light per sample: 1 at home; past the border the baked fade.
const dense = ROADS.map((R, r) => {
  const F = DATA.fade[r] || null, lit: number[] | null = F ? [] : null;
  const p = sample(R.p, STEP[R.c], F, lit), s = [0];
  for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return { p, s, lit };
});
const tangent = (p: Pair[], i: number): Pair => {
  const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
};

// The hero carriageway: the motorway sample nearest the hero lon, lat.
const [hx, hz] = geoRaw(...HERO_LL);
let hA = -1, hAi = 0, hd = Infinity;
dense.forEach((d, r) => {
  if (ROADS[r].c !== 0) return;
  d.p.forEach((q, i) => { const e = Math.hypot(q[0] - hx, q[1] - hz); if (e < hd) { hd = e; hA = r; hAi = i; } });
});
const TA = tangent(dense[hA].p, hAi), PA = dense[hA].p[hAi].slice();
// n is the right-hand side of travel; the other carriageway lies to the left.
const NA = [-TA[1], TA[0]];
// The other carriageway: the nearest motorway segment that runs the other way.
let hB = -1, hBs = 0, sep = 18;
{
  let best = 80;
  dense.forEach((d, r) => {
    if (r === hA || ROADS[r].c !== 0) return;
    const { p, s } = d;
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i], b = p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((PA[0] - a[0]) * dx + (PA[1] - a[1]) * dz) / l2));
      const e = Math.hypot(a[0] + dx * t - PA[0], a[1] + dz * t - PA[1]);
      if (e < best && (dx * TA[0] + dz * TA[1]) / Math.sqrt(l2) < -0.8) { best = e; hB = r; hBs = s[i] + Math.sqrt(l2) * t; sep = e; }
    }
  });
}
sep = Math.min(60, Math.max(12, sep));
// The reserve's centre at the hero lamp is the world origin, for precision.
const ORIGIN = [PA[0] - NA[0] * sep / 2, PA[1] - NA[1] * sep / 2];
dense.forEach(d => d.p.forEach(q => { q[0] -= ORIGIN[0]; q[1] -= ORIGIN[1]; }));
const geo = (lon: number, lat: number): Pair => { const [x, z] = geoRaw(lon, lat); return [x - ORIGIN[0], z - ORIGIN[1]]; };
const shift = (pts: Pair[]) => pts.map(([x, z]): Pair => [x - ORIGIN[0], z - ORIGIN[1]]);
const BORDER_M = shift(decode(DATA.border));
const OUTLINE = DATA.outline.map(a => shift(decode(a)));
const HT = new THREE.Vector3(TA[0], 0, TA[1]);
const HN = new THREE.Vector3(NA[0], 0, NA[1]);
// Lamp phase per road; both hero carriageways put a lamp at the hero station.
const PHASE = dense.map(() => 0);
PHASE[hA] = dense[hA].s[hAi] % GAP[0];
if (hB >= 0) PHASE[hB] = hBs % GAP[0];
// Heads hang left of travel on a carriageway; two-way roads hang them right.
const HOFF: number[] = ROADS.map(R => (R.c === 4 ? -3.5 : R.o ? 5 : -5));
HOFF[hA] = sep / 2 - HEAD_OFF;
if (hB >= 0) HOFF[hB] = sep / 2 - HEAD_OFF;

// Point in polygon, by ray crossing; only the towns ask.
function inBelgium(x: number, z: number) {
  let c = false;
  for (let i = 0, j = BORDER_M.length - 1; i < BORDER_M.length; j = i++) {
    const [xi, zi] = BORDER_M[i], [xj, zj] = BORDER_M[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

// A lamp's random seed; the ribbon shader hashes the same way.
const hash = (k: number, r: number, side: number) => { const v = Math.sin(k * 12.9898 + r * 78.233 + side * 37.719) * 43758.5453; return v - Math.floor(v); };

// A typical weekday, baked: the usual Belgian jam points and rush-hour shapes.
// Each hotspot: lon, lat, radius in km, severity, and the city it feeds.
const FEEDS: Record<string, Pair> = { bxl: [4.36, 50.85], ant: [4.41, 51.21], gnt: [3.72, 51.05], lie: [5.57, 50.63], crl: [4.44, 50.41], kor: [3.26, 50.83] };
interface Hot { x: number; z: number; r: number; sev: number; fx: number; fz: number; name: string; }
const HOT: Hot[] = ([
  [4.27, 50.87, 8, 1.0, 'bxl', 'R0 GROOT-BIJGAARDEN'], [4.43, 50.91, 7, 1.0, 'bxl', 'R0 MACHELEN'], [4.55, 50.865, 8, 0.8, 'bxl', 'E40 KRAAINEM'],
  [4.46, 50.97, 9, 0.9, 'bxl', 'E19 MECHELEN'], [4.12, 50.9, 12, 0.9, 'bxl', 'E40 AALST'], [4.55, 50.75, 8, 0.7, 'bxl', 'E411 OVERIJSE'],
  [4.4, 51.2, 7, 1.0, 'ant', 'R1 KENNEDY'], [4.3, 51.2, 7, 0.85, 'ant', 'E17 ZWIJNDRECHT'], [4.65, 51.19, 9, 0.7, 'ant', 'E313 RANST'],
  [4.45, 51.13, 6, 0.7, 'ant', 'E19 KONTICH'], [4.37, 51.08, 6, 0.5, 'ant', 'A12 BOOM'], [3.7, 51.02, 7, 0.8, 'gnt', 'E40 ZWIJNAARDE'],
  [5.48, 50.67, 7, 0.6, 'lie', 'E40 LONCIN'], [4.44, 50.43, 6, 0.4, 'crl', 'R3 CHARLEROI'], [3.27, 50.82, 5, 0.4, 'kor', 'E17 KORTRIJK'],
] as const).map(([lo, la, r, sev, f, name]) => { const [x, z] = geo(lo, la), [fx, fz] = geo(...FEEDS[f]); return { x, z, r: r * 1000, sev, fx, fz, name }; });
// The start looks along whichever hero carriageway jams in the evening: the outbound one.
const JAM = (() => {
  let best = 0, hb = null;
  for (const h of HOT) { const w = h.sev * Math.exp(-((Math.hypot(h.x, h.z) / h.r) ** 2)); if (w > best) { best = w; hb = h; } }
  // TA points along carriageway A; A runs into town when it heads for the feed.
  const aIn = hb ? TA[0] * hb.fx + TA[1] * hb.fz > 0 : true;
  return { dir: aIn ? -1 : 1, side: aIn ? -1 : 1 };
})();

/* ---------- shared GLSL ---------- */
// One fog function serves the common block and the sprite shader.
const FOG_GLSL = /* glsl */`
float fogT(vec3 w) {
  vec3 r = w - cameraPosition;
  float L = length(r);
  float h0 = max(cameraPosition.y, 0.0), h1 = max(w.y, 0.0), dh = h1 - h0;
  float tau = abs(dh) < 1.0 ? uFogD * L * exp(-h0 / uFogH)
    : uFogD * L * uFogH / dh * (exp(-h0 / uFogH) - exp(-h1 / uFogH));
  return exp(-tau);
}`;
const COMMON = /* glsl */`
uniform float uNow, uSwT, uOffT, uOn, uHot, uRipV, uRush, uHour, uInstant, uStyle, uBootK, uCutT, uCutV;
uniform vec2 uRip, uCut;
uniform vec3 uSod, uPink, uSalmon;
uniform float uFogD, uFogH;
uniform vec3 uFogC;
float hash3(float k, float r, float side) { return fract(sin(k * 12.9898 + r * 78.233 + side * 37.719) * 43758.5453); }
// A lamp's colour and level from its switch time.
vec4 lampNight(vec2 xz, float rnd);
// In the day run, photocells switch lamps off at dawn and strike them at dusk.
// The sun rises in the east first: about 16 minutes across the country.
vec4 lampState(vec2 xz, float rnd) {
  vec4 s = lampNight(xz, rnd);
  if (uRush < 0.5) return s;
  float off = -xz.x * 9.0e-7 + (fract(rnd * 7.13) - 0.5) * 0.16;
  float rise = 8.1 + off, set_ = 16.9 + off;
  if (uHour > rise && uHour < set_) s.a *= 1.0 - smoothstep(rise, rise + 0.06, uHour);
  else if (uHour >= set_) {
    float w = uInstant > 0.5 ? 1.0 : smoothstep(set_, set_ + 0.7, uHour);
    s.rgb = w < 0.45 ? mix(uPink, uSalmon, smoothstep(0.0, 0.45, w)) : mix(uSalmon, uSod, smoothstep(0.45, 0.9, w));
    s.a *= 0.1 + 0.9 * w * w;
  }
  return s;
}
vec4 lampNight(vec2 xz, float rnd) {
  if (uOn < 0.5) {
    float k = 1.0 - clamp((uNow - uOffT) / 0.35, 0.0, 1.0);
    return vec4(uSod, k * k);
  }
  // A blackout front runs out from the fault; each lamp flickers, then dies.
  float level = 1.0;
  if (uCutT > 0.0) {
    float tc = uNow - uCutT - length(xz - uCut) / uCutV - rnd * 0.5 - 0.6 * sin(xz.x * 3.1e-5) * sin(xz.y * 2.7e-5);
    if (tc > 0.0) level = tc > 0.45 ? 0.0 : step(0.45, fract(sin(floor(tc * 28.0) + rnd * 91.0) * 437.5)) * (1.0 - tc / 0.45);
  }
  float t = uNow - uSwT - rnd * 1.4 - length(xz - uRip) / uRipV;
  if (t < 0.0) return vec4(uPink, 0.0);
  // A cold lamp starts on neon, pink-red; sodium takes over as it warms.
  // LED and the map styles come on at once; sodium warms.
  float w = uInstant > 0.5 ? 1.0 : uHot + (1.0 - uHot) * (1.0 - pow(1.0 - clamp(t / 6.0, 0.0, 1.0), 3.0));
  vec3 c = w < 0.45 ? mix(uPink, uSalmon, smoothstep(0.0, 0.45, w)) : mix(uSalmon, uSod, smoothstep(0.45, 0.9, w));
  return vec4(c, (0.1 + 0.9 * w * w) * level);
}
// Transmittance through exponential height fog, camera to w.
${FOG_GLSL}
`;

/* ---------- scene ---------- */
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.3, 60000);
// The lamp colours; a style swaps them.
let SOD = linFit(0.72, 0.17, 62) as Triple, PINK = linFit(0.5, 0.17, 12) as Triple, SALMON = linFit(0.62, 0.15, 35) as Triple;
const U = {
  uNow: { value: 0 }, uSwT: { value: -100 }, uOffT: { value: -100 }, uOn: { value: 1 }, uHot: { value: 1 },
  uRush: { value: 0 }, uHour: { value: 17.2 }, uInstant: { value: 0 }, uSun: { value: 0 }, uStyle: { value: 0 },
  uTac: { value: new THREE.Vector3(...linFit(0.85, 0.13, 195)) }, uVol: { value: 0.9 }, uBootK: { value: 0 },
  uRipV: { value: 2000 }, uRip: { value: new THREE.Vector2() },
  uCutT: { value: -100 }, uCutV: { value: 45000 }, uCut: { value: new THREE.Vector2() },
  uSod: { value: new THREE.Vector3(...SOD) }, uPink: { value: new THREE.Vector3(...PINK) }, uSalmon: { value: new THREE.Vector3(...SALMON) },
  uFogD: { value: 0.00015 }, uFogH: { value: 300 }, uFogC: { value: new THREE.Vector3() },
  // Metres per CSS pixel, per metre of view depth.
  uPxK: { value: 0.001 },
};

/* sky: a full-screen triangle behind everything */
const sky = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
  uniforms: {
    ...U, uInvVP: { value: new THREE.Matrix4() }, uZen: { value: new THREE.Vector3(...linFit(0.12, 0.03, 262)) }, uStars: { value: 1 },
    uTown: { value: [] }, uHome: { value: [] }, uNear: { value: 1 },
    uWarm: { value: new THREE.Vector3(...linFit(0.78, 0.12, 64)) }, uCool: { value: new THREE.Vector3(...linFit(0.86, 0.03, 250)) },
  },
  vertexShader: /* glsl */`
    varying vec2 vNdc;
    void main() { vNdc = position.xy; gl_Position = vec4(position.xy, 1.0, 1.0); }`,
  fragmentShader: /* glsl */`
    ${COMMON}
    uniform mat4 uInvVP; uniform vec3 uZen; uniform float uStars;
    #define NT ${TOWNS.length}
    uniform vec4 uTown[NT];
    uniform float uHome[NT], uNear;
    uniform vec3 uWarm, uCool;
    varying vec2 vNdc;
    void main() {
      vec4 a = uInvVP * vec4(vNdc, -1.0, 1.0), b = uInvVP * vec4(vNdc, 1.0, 1.0);
      vec3 d = normalize(b.xyz / b.w - a.xyz / a.w);
      float e = max(d.y, 0.0);
      vec3 c = mix(uFogC, uZen, smoothstep(0.0, 0.35, pow(e, 0.6)));
      // Faint stars where the sky is clear.
      vec2 g = floor(vec2(atan(d.z, d.x) * 300.0, asin(clamp(d.y, -1.0, 1.0)) * 300.0));
      float h = fract(sin(dot(g, vec2(12.9898, 78.233))) * 43758.5453);
      c += step(0.9975, h) * smoothstep(0.05, 0.4, e) * uStars * 0.04;
      // Towns below the horizon light domes in the haze.
      vec2 dh = normalize(d.xz + 1e-5);
      float haze = clamp(uFogD / 0.00016, 0.3, 2.5);
      for (int i = 0; i < NT; i++) {
        vec2 to = uTown[i].xy - cameraPosition.xz;
        float dist = length(to), w = atan(uTown[i].z * 1.6, dist) + 0.01;
        float ang = acos(clamp(dot(dh, to / dist), -1.0, 1.0));
        float g = exp(-ang * ang / (w * w)) * exp(-e / (w * 0.55)) * uTown[i].w / (1.0 + dist / 25000.0);
        c += mix(uCool * uNear * 0.5, uWarm, uHome[i]) * g * 0.05 * haze;
      }
      gl_FragColor = vec4(c, 1.0);
    }`,
  depthWrite: false, depthTest: false,
}));
sky.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
sky.frustumCulled = false;
sky.renderOrder = -2;
scene.add(sky);

/* land: one dark plane with towns and the sea */
const coastM = COAST.map(([lo, la]) => new THREE.Vector2(...geo(lo, la)));
const townsIn = TOWNS.map(([lo, la, r, l]) => { const [x, z] = geo(lo, la); return { v: new THREE.Vector4(x, z, r * 1000, l), home: inBelgium(x, z) }; });
const land = new THREE.Mesh(new THREE.PlaneGeometry(1.4e6, 1.4e6).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  uniforms: {
    ...U,
    uTown: { value: townsIn.map(t => t.v) },
    uHome: { value: townsIn.map(t => (t.home ? 1 : 0)) },
    uCoast: { value: coastM },
    uWarm: { value: new THREE.Vector3(...linFit(0.78, 0.12, 64)) },
    uCool: { value: new THREE.Vector3(...linFit(0.86, 0.03, 250)) },
    uNear: { value: 1 },
    uTownK: { value: 0.03 },
    uSun: U.uSun,
  },
  vertexShader: /* glsl */`
    varying vec3 vW;
    void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */`
    ${COMMON}
    #define NT ${TOWNS.length}
    #define NC ${COAST.length}
    uniform vec4 uTown[NT];
    uniform float uHome[NT];
    uniform vec2 uCoast[NC];
    uniform vec3 uWarm, uCool;
    uniform float uNear, uTownK, uSun;
    uniform vec3 uTac;
    varying vec3 vW;
    float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vnoise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.0), f.x), f.y);
    }
    // Signed distance to the coast; negative on the sea side.
    float coast(vec2 p) {
      float best = 1e9, sgn = 1.0;
      for (int i = 0; i < NC - 1; i++) {
        vec2 a = uCoast[i], b = uCoast[i + 1], ab = b - a;
        float t = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0);
        float d = length(p - a - ab * t);
        if (d < best) { best = d; sgn = sign(ab.x * (p.y - a.y) - ab.y * (p.x - a.x)); }
      }
      return best * sgn;
    }
    void main() {
      vec2 p = vW.xz;
      float fw = max(fwidth(p.x), fwidth(p.y));
      // Fields and woods, faint, fading to flat where they alias.
      float n = vnoise(p / 900.0) * 0.6 + vnoise(p / 230.0) * 0.4;
      n = mix(n, 0.5, smoothstep(60.0, 300.0, fw));
      // A grey Belgian day lifts the land in the day run.
      vec3 col = mix(vec3(0.005, 0.0065, 0.01), vec3(0.03, 0.036, 0.04), uSun) * (0.45 + 1.1 * n);
      float sea = smoothstep(max(40.0, fw), -max(40.0, fw), coast(p));
      col = mix(col, mix(vec3(0.0006, 0.0009, 0.002), vec3(0.012, 0.018, 0.028), uSun), sea);
      // Towns: a soft dome and a speckle of streets.
      vec3 glow = vec3(0.0);
      // Street lights as point specks, one in some 30 m cells; they blur to a flat glow before they alias.
      vec2 cell = floor(p / 30.0), fq = fract(p / 30.0) - 0.5 - (vec2(h21(cell), h21(cell + 17.0)) - 0.5) * 0.7;
      float sp = smoothstep(0.1, 0.02, length(fq)) * step(0.45, h21(cell + 5.0)) * (0.5 + vnoise(p / 300.0)) * 3.0;
      sp = mix(sp, 0.1, smoothstep(3.0, 12.0, fw));
      for (int i = 0; i < NT; i++) {
        vec4 t = uTown[i];
        float r = length(p - t.xy) / t.z;
        if (r > 3.0) continue;
        float home = uHome[i];
        float g = (exp(-r * r * 1.6) * 0.8 + exp(-r * 2.2) * 0.2) * t.w * mix(uNear * 0.55, 1.0, home);
        glow += mix(uCool, uWarm, home) * g * (0.25 + 2.2 * sp);
      }
      col += glow * uTownK * (1.0 - sea) * (1.0 - 0.85 * uSun);
      if (uStyle > 1.5) {
        // Map styles: a flat dark ground; Tactical adds a 10 km grid.
        vec3 base = uStyle < 2.5 ? vec3(0.003, 0.011, 0.013) : vec3(0.006, 0.002, 0.012);
        col = base * (0.7 + 0.6 * n) * (1.0 - 0.6 * sea) * (1.0 + 2.0 * uSun);
        if (uStyle < 2.5) {
          vec2 q = p / 10000.0, gq = abs(fract(q + 0.5) - 0.5) / max(fwidth(q), vec2(1e-5));
          col += uTac * (1.0 - min(min(gq.x, gq.y), 1.0)) * 0.03 * (1.0 - sea);
        }
        col += (uStyle < 2.5 ? uTac * 0.25 : vec3(0.35, 0.05, 0.4)) * length(glow) * uTownK * 0.6 * (1.0 - sea);
      }
      float T = fogT(vW);
      gl_FragColor = vec4(col * T + uFogC * (1.0 - T), 1.0);
    }`,
  depthWrite: false,
}));
land.renderOrder = -1;
sky.material.uniforms.uTown.value = land.material.uniforms.uTown.value;
sky.material.uniforms.uHome.value = land.material.uniforms.uHome.value;
scene.add(land);

/* ribbon: every road as one strip, widened to stay visible from orbit */
// Tiles of 30 km let the camera skip what lies outside its view.
const TILE = 30000;
const tileOf = (x: number, z: number) => `${Math.floor(x / TILE)},${Math.floor(z / TILE)}`;
const bucket = <T>(items: T[], at: (it: T) => Pair) => { const m = new Map<string, T[]>(); items.forEach(it => { const k = tileOf(...at(it)); if (!m.has(k)) m.set(k, []); (m.get(k) as T[]).push(it); }); return [...m.values()]; };
// A sphere round a tile, padded for the strips' widening from far away.
const sphereOf = (pos: Float32Array, pad: number) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.computeBoundingSphere(); (g.boundingSphere as THREE.Sphere).radius += pad; return g.boundingSphere as THREE.Sphere; };
const ribbonGeo = (list: number[]) => {
  let nv = 0;
  list.forEach(r => { nv += dense[r].p.length * 2; });
  const aC = new Float32Array(nv * 3), aN = new Float32Array(nv * 2), aSide = new Float32Array(nv), aS = new Float32Array(nv), aInfo = new Float32Array(nv * 4), aEnd = new Float32Array(nv);
  const idx = new Uint32Array((nv - 2 * list.length) * 3);
  let v = 0, q = 0;
  list.forEach(r => {
    const { p, s, lit } = dense[r], base = v, c = ROADS[r].c, n = p.length, ph = PHASE[r], ho = HOFF[r];
    for (let i = 0; i < n; i++) {
      const a = p[i > 0 ? i - 1 : 0], b = p[i < n - 1 ? i + 1 : n - 1];
      let tx = b[0] - a[0], tz = b[1] - a[1];
      const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      const l = lit ? lit[i] : 1;
      for (let side = -1; side <= 1; side += 2) {
        aC[v * 3] = p[i][0]; aC[v * 3 + 2] = p[i][1];
        aN[v * 2] = -tz; aN[v * 2 + 1] = tx;
        aSide[v] = side;
        aS[v] = s[i] - ph;
        aEnd[v] = Math.min(s[i] - s[0], s[n - 1] - s[i]);
        aInfo[v * 4] = l; aInfo[v * 4 + 1] = r; aInfo[v * 4 + 2] = c; aInfo[v * 4 + 3] = ho;
        v++;
      }
      if (i > 0) { const w = base + i * 2; idx[q] = w - 2; idx[q + 1] = w - 1; idx[q + 2] = w; idx[q + 3] = w - 1; idx[q + 4] = w + 1; idx[q + 5] = w; q += 6; }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(aC, 3));
  g.setAttribute('aN', new THREE.BufferAttribute(aN, 2));
  g.setAttribute('aSide', new THREE.BufferAttribute(aSide, 1));
  g.setAttribute('aS', new THREE.BufferAttribute(aS, 1));
  g.setAttribute('aInfo', new THREE.BufferAttribute(aInfo, 4));
  g.setAttribute('aEnd', new THREE.BufferAttribute(aEnd, 1));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.boundingSphere = sphereOf(aC, 3000);
  g.userData.list = list;
  return g;
};
const ribMat = new THREE.ShaderMaterial({
  uniforms: {
    ...U, uHalf: { value: 60 }, uLampE: { value: 1.6 }, uFar: { value: 1 }, uGlow: { value: 0.1 }, uWide: { value: 25 },
    uAm: { value: 0 }, uPm: { value: 0 }, uJamK: { value: 0 }, uJamC: { value: new THREE.Vector3(...linFit(0.6, 0.23, 25)) },
    uWet: { value: 0.6 }, uRushK: { value: 0 },
  },
  vertexShader: /* glsl */`
    attribute vec2 aN; attribute float aSide, aS, aEnd; attribute vec4 aInfo; attribute vec2 aJam;
    uniform float uPxK, uHalf, uAm, uPm;
    varying float vLat, vS, vLit, vK, vRoad, vHalf, vCls, vHoff, vJam, vEnd;
    varying vec3 vW;
    varying vec2 vN;
    void main() {
      float d = distance(cameraPosition, position);
      vN = aN;
      // Main roads draw narrower and dimmer than the fast roads.
      float main_ = step(1.5, aInfo.z) * step(aInfo.z, 2.5) + step(3.5, aInfo.z);
      float h0 = uHalf * mix(1.0, 0.6, main_) * (aInfo.z > 3.5 ? 0.8 : 1.0);
      float half_ = max(h0, mix(2.6, 1.6, main_) * d * uPxK);
      vK = h0 / half_;
      vHalf = half_;
      vec3 w = position + vec3(aN.x, 0.0, aN.y) * aSide * half_;
      w.y = 0.04 + 0.01 * aInfo.z;
      vLat = aSide * half_; vS = aS; vEnd = aEnd; vLit = aInfo.x; vRoad = aInfo.y; vCls = aInfo.z; vHoff = aInfo.w; vW = w;
      // Each point weighs the morning and the evening rush.
      vJam = min(1.0, aJam.x * uAm + aJam.y * uPm);
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
    }`,
  fragmentShader: /* glsl */`
    ${COMMON}
    uniform float uLampE, uFar, uGlow, uWide, uJamK, uWet, uSun, uVol, uRushK;
    uniform vec3 uTac;
    uniform vec3 uJamC;
    varying float vLat, vS, vLit, vK, vRoad, vHalf, vCls, vHoff, vJam, vEnd;
    varying vec3 vW;
    varying vec2 vN;
    float h2(vec2 p) { p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
    float vn(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.0), f.x), f.y);
    }
    // Ground light under one head, 1 directly below; the optic throws it along the road.
    float pool(float ds, float dl) { float q = ds * ds * 0.35 + dl * dl + 144.0; return 1728.0 / (q * sqrt(q)); }
    float band(float a, float c, float w) { return 1.0 - smoothstep(w * 0.5, w * 0.5 + max(fwidth(a), 0.01), abs(a - c)); }
    void main() {
      float a = abs(vLat);
      float fs = fwidth(vS), fl = fwidth(vLat);
      bool main_ = vCls > 1.5 && vCls < 2.5, link = vCls > 3.5, trunk = vCls > 0.5 && vCls < 1.5;
      // Motorways carry the light; N-roads and main roads sit well below them.
      float gap = main_ || link ? 40.0 : 50.0, lvl = main_ ? 0.22 : trunk ? 0.45 : link ? 0.8 : 1.0;
      // The head row hangs at -vHoff across the strip.
      float dl = vLat + vHoff;
      float k0 = floor(vS / gap + 0.5);
      // Close up the surface resolves: grain, patches and polished wheel tracks.
      float near = 1.0 - smoothstep(0.08, 0.6, fl);
      vec2 rp = vec2(vS, vLat);
      float grain = mix(0.5, vn(rp * 9.0) * 0.6 + vn(rp * 2.3) * 0.4, near);
      float patch_ = mix(vn(rp * vec2(0.05, 0.35)), 0.5, smoothstep(0.6, 3.0, fl));
      float inLane = mod(vLat + 1.75, 3.5) - 1.75;
      float wheel = (exp(-pow(inLane - 0.9, 2.0) / 0.12) + exp(-pow(inLane + 0.9, 2.0) / 0.12)) * step(abs(vLat), 5.3) * step(0.0, vHoff);
      // Wet asphalt mirrors each nearby head as a long streak.
      vec3 T = vec3(vN.y, 0.0, -vN.x), Nr = vec3(vN.x, 0.0, vN.y), V = normalize(cameraPosition - vW);
      float fres = 0.04 + 0.96 * pow(1.0 - max(V.y, 0.0), 5.0);
      float rough = mix(0.16, 0.05, uWet) * (1.0 + 0.8 * (grain - 0.5)) * (1.0 - 0.45 * wheel);
      vec3 E = vec3(0.0), Eavg = vec3(0.0), Spec = vec3(0.0);
      for (int j = -1; j <= 1; j++) {
        float k = k0 + float(j), ds = vS - k * gap;
        // Slip roads and main roads strike after the motorways.
        vec4 st = lampState(vW.xz, hash3(k, vRoad, 0.0) + (main_ ? 1.2 : link ? 0.6 : 0.0));
        E += st.rgb * st.a * pool(ds, dl);
        if (j == 0) Eavg += st.rgb * st.a * (5840.0 / gap) / (dl * dl + 144.0);
        vec3 L = normalize(T * (-ds) + Nr * (-dl) + vec3(0.0, 12.0, 0.0));
        float nh = max(dot(normalize(L + V), vec3(0.0, 1.0, 0.0)), 0.0);
        // A GGX lobe: tight on wet, wider on dry, stretched by the grazing view.
        float a2 = rough * rough, dd = nh * nh * (a2 - 1.0) + 1.0;
        Spec += st.rgb * st.a * a2 / (3.14159 * dd * dd) * max(L.y, 0.0);
      }
      E *= lvl; Eavg *= lvl;
      // Pools blur to their average once they alias.
      E = mix(E, Eavg, smoothstep(6.0, 25.0, fs));
      // Asphalt, the lines and the verge: three lanes one way, or one lane each way.
      float dash = step(mod(vS, 12.0), 3.0), alb, m;
      if (link) {
        alb = a < 2.6 ? 0.055 : 0.04 * exp(-(a - 2.6) / 9.0);
        m = band(vLat, -2.3, 0.12) + band(vLat, 2.3, 0.12);
      } else if (vHoff > 0.0) {
        alb = vLat > -6.0 && vLat < 8.4 ? 0.055 : 0.04 * exp(-max(-6.0 - vLat, vLat - 8.4) / 9.0);
        m = band(vLat, -5.3, 0.15) + band(vLat, 5.3, 0.15) + (band(vLat, -1.75, 0.12) + band(vLat, 1.75, 0.12)) * dash;
      } else {
        alb = a < 4.2 ? 0.055 : 0.04 * exp(-(a - 4.2) / 9.0);
        m = band(vLat, -3.6, 0.12) + band(vLat, 3.6, 0.12) + band(vLat, 0.0, 0.12) * dash;
      }
      alb += m * 0.3 * (1.0 - smoothstep(0.15, 1.0, fl));
      bool asph = link ? a < 2.6 : vHoff > 0.0 ? (vLat > -6.0 && vLat < 8.4) : a < 4.2;
      if (asph) alb *= (0.7 + 0.6 * grain) * (0.85 + 0.3 * patch_) * (1.0 + 0.25 * wheel * near);
      // Verges: rough grass in clumps.
      else alb *= mix(1.0, 0.45 + 1.1 * vn(vW.xz * 0.35) * (0.6 + 0.4 * grain), near);
      vec3 col = alb * E * uLampE;
      if (asph) {
        // Cat's eyes on the edge lines catch the sodium light.
        float stud = step(mod(vS + 6.0, 12.0), 0.25) * (band(vLat, -5.3, 0.3) + band(vLat, 5.3, 0.3)) * near;
        col += Eavg * stud * 1.4;
        col += Spec * fres * uWet * uLampE * 0.06 * near * (1.0 - m);
      }
      // Light caught in the low air over the road.
      col += Eavg * uGlow * exp(-abs(dl) / uWide);
      // By day the asphalt shows grey under an overcast sky.
      col += alb * uSun * 0.5;
      // The apron fades to nothing at its edge and near a road's end.
      // Crossing roads then blend, with no hard seams.
      if (!asph) col *= (1.0 - smoothstep(0.45, 1.0, a / vHalf)) * smoothstep(0.0, 1.0, vEnd / max(a, 1.0));
      // Unresolved, the strip carries its mean light, kept legible from orbit.
      vec3 farC = Eavg * uLampE * 0.045 + Eavg * uGlow * 0.4 + vec3(0.0007, 0.0008, 0.0009) * uSun;
      // A soft lateral falloff draws the far strip as a glowing tube.
      float tube = 3.0 * pow(1.0 - min(1.0, a / vHalf), 2.0);
      col = mix(farC * pow(vK, 0.62) * uFar * tube, col, smoothstep(0.35, 0.9, vK));
      col *= vLit;
      if (uStyle > 1.5) {
        // The map styles: one glowing line per road, coloured by its traffic.
        float w = vK < 0.999 ? vHalf * 0.6 : max(7.0, fl * 1.5);
        float core = exp(-pow(a / w, 2.0) * 2.5);
        float jam = clamp(vJam * 2.2, 0.0, 1.0) * uRushK;
        float cw = vCls < 0.5 ? 1.0 : vCls < 1.5 ? 0.8 : vCls > 3.5 ? 0.6 : 0.45;
        vec3 c;
        if (uStyle < 2.5) {
          // Tactical: cyan lines with dashes flowing at the traffic's speed; jams in red.
          float per = max(240.0, fs * 18.0);
          float d = fract((vS - uNow * 90.0 * (1.0 - 0.85 * jam)) / per);
          float dash = smoothstep(0.0, 0.08, d) * (1.0 - smoothstep(0.3, 0.38, d));
          c = mix(uTac, uJamC * 1.6, jam) * (0.35 + 0.65 * cw) * (0.55 + 0.9 * dash * uVol);
        } else {
          // Thermal: heat by traffic and jam, black through purple and orange to white.
          float h = clamp(0.12 + 0.55 * uVol * cw + 0.7 * jam, 0.0, 1.0);
          c = mix(vec3(0.0), vec3(0.15, 0.0, 0.3), smoothstep(0.0, 0.25, h));
          c = mix(c, vec3(0.7, 0.05, 0.25), smoothstep(0.25, 0.5, h));
          c = mix(c, vec3(1.0, 0.45, 0.0), smoothstep(0.5, 0.75, h));
          c = mix(c, vec3(1.2, 1.1, 0.7), smoothstep(0.75, 1.0, h));
          c *= 0.4 + 0.6 * cw;
        }
        float g = vK < 0.999 ? pow(vK, 0.62) * uFar * (uStyle < 2.5 ? 0.02 : 0.013) : 1.0;
        gl_FragColor = vec4(c * core * g * max(vLit, 0.0) * uBootK * 1.6 * fogT(vW), 1.0);
        return;
      }
      // From altitude a jammed stretch reads red, like a briefing map.
      col = mix(col, uJamC * dot(col, vec3(0.3, 0.6, 0.1)) * 2.2, clamp(vJam * 2.2, 0.0, 1.0) * uJamK);
      gl_FragColor = vec4(col * fogT(vW), 1.0);
    }`,
  // Both faces draw, so a strip folded on a tight curve leaves no hole.
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
});
// Each tile holds the roads whose middle lies in it.
const ribbons = new THREE.Group();
bucket(dense.map((_, r) => r), r => { const p = dense[r].p; return p[p.length >> 1]; }).forEach(list => {
  const m = new THREE.Mesh(ribbonGeo(list), ribMat);
  m.renderOrder = 1;
  ribbons.add(m);
});
scene.add(ribbons);

/* lamps: one sprite per head */
interface Lamp { x: number; z: number; tx: number; tz: number; r: number; k: number; c: RoadClass; }
const LAMPS: Lamp[] = [];
dense.forEach((d, r) => {
  const R = ROADS[r];
  if (R.c === 3) return;
  const { p, s } = d, gap = GAP[R.c], ho = HOFF[r];
  let i = 0;
  for (let k = Math.ceil((s[0] - PHASE[r]) / gap); ; k++) {
    const t = PHASE[r] + k * gap;
    if (t > s[s.length - 1]) break;
    while (i < s.length - 2 && s[i + 1] < t) i++;
    const f = (t - s[i]) / (s[i + 1] - s[i] || 1);
    const x = p[i][0] + (p[i + 1][0] - p[i][0]) * f, z = p[i][1] + (p[i + 1][1] - p[i][1]) * f;
    let tx = p[i + 1][0] - p[i][0], tz = p[i + 1][1] - p[i][1];
    const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    // The head hangs to the left of travel by its offset.
    const lx = x + tz * ho, lz = z - tx * ho;
    LAMPS.push({ x: lx, z: lz, tx, tz, r, k, c: R.c });
  }
});
/* interchanges: baked offline where fast roads cross inside the border */
// High masts ring each knot; a wide pool lights its loops.
const JUNCS = [];
for (let i = 0; i < DATA.junctions.length; i += 2) JUNCS.push({ x: DATA.junctions[i] - ORIGIN[0], z: -DATA.junctions[i + 1] - ORIGIN[1] });
// Each head: position, road, lamp index, side and level.
// The side slot carries the strike delay: main roads and slip roads come later.
const HEADS_ALL = LAMPS.map(l => [l.x, HEAD_H - 0.15, l.z, l.r, l.k, l.c === 2 ? 1.2 : l.c === 4 ? 0.6 : 0, l.c === 2 ? 0.55 : l.c === 4 ? 0.8 : 1]);
// Six high masts, 30 m tall, round each knot.
JUNCS.forEach((j, n) => { for (let m = 0; m < 6; m++) { const a = (m / 6) * Math.PI * 2 + n; HEADS_ALL.push([j.x + Math.cos(a) * 170, 30, j.z + Math.sin(a) * 170, 20000 + n, m, 0, 1.3]); } });
const sprGeo = (list: number[][]) => {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const n = list.length, aP = new Float32Array(n * 3), aI = new Float32Array(n * 4);
  list.forEach((h, q) => { aP[q * 3] = h[0]; aP[q * 3 + 1] = h[1]; aP[q * 3 + 2] = h[2]; aI[q * 4] = h[3]; aI[q * 4 + 1] = h[4]; aI[q * 4 + 2] = h[5]; aI[q * 4 + 3] = h[6]; });
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(aP, 3));
  g.setAttribute('aI', new THREE.InstancedBufferAttribute(aI, 4));
  g.instanceCount = n;
  g.boundingSphere = sphereOf(aP, 200);
  return g;
};
const sprMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uSize: { value: 9 }, uCore: { value: 0.05 }, uCoreI: { value: 3 }, uHaloI: { value: 0.35 }, uPxMin: { value: 1.5 } },
  vertexShader: /* glsl */`
    attribute vec3 aP; attribute vec4 aI;
    uniform float uPxK, uSize, uPxMin;
    varying vec2 vQ;
    varying float vGain;
    varying vec4 vSt;
    varying vec3 vW;
    ${COMMON}
    void main() {
      vec4 mv = viewMatrix * vec4(aP, 1.0);
      float d = max(-mv.z, 0.01);
      float mpp = d * uPxK;
      float px = uSize / mpp, pe = max(px, uPxMin);
      vGain = (px * px) / (pe * pe);
      vSt = lampState(aP.xz, hash3(aI.y, aI.x, 0.0) + aI.z);
      vSt.a *= aI.w;
      vQ = position.xy;
      vW = aP;
      // Pull the sprite toward the eye, so its own housing does not cut it.
      mv.xyz *= 1.0 - min(0.8, 0.08 * d) / d;
      mv.xy += position.xy * pe * mpp;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */`
    uniform float uCore, uCoreI, uHaloI;
    uniform float uFogD, uFogH;
    varying vec2 vQ;
    varying float vGain;
    varying vec4 vSt;
    varying vec3 vW;
    ${FOG_GLSL}
    void main() {
      float r = length(vQ);
      if (r > 1.0) discard;
      float core = exp(-r * r / (uCore * uCore)) * uCoreI;
      float halo = pow(1.0 - r, 3.0) * uHaloI;
      gl_FragColor = vec4(vSt.rgb * vSt.a * (core + halo) * vGain * fogT(vW), 1.0);
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
const sprites = new THREE.Group();
bucket(HEADS_ALL, h => [h[0], h[2]]).forEach(list => {
  const m = new THREE.Mesh(sprGeo(list), sprMat);
  m.renderOrder = 2;
  sprites.add(m);
});
scene.add(sprites);
// The knots' ground pools, one quad each, kept visible from orbit.
const padMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uR: { value: 330 }, uPadI: { value: 0.07 }, uFar: { value: 1 } },
  vertexShader: /* glsl */`
    attribute vec3 aJ;
    uniform float uPxK, uR;
    varying vec2 vQ;
    varying float vGain;
    varying vec4 vSt;
    varying vec3 vW;
    ${COMMON}
    void main() {
      vec3 c = vec3(aJ.x, 0.05, aJ.y);
      float mpp = distance(cameraPosition, c) * uPxK;
      float px = uR / mpp, pe = max(px, 2.0);
      vGain = (px * px) / (pe * pe);
      vSt = lampState(c.xz, aJ.z);
      vQ = position.xy;
      vW = c + vec3(position.x, 0.0, position.y) * pe * mpp;
      gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
    }`,
  fragmentShader: /* glsl */`
    ${COMMON}
    uniform float uPadI, uFar;
    varying vec2 vQ;
    varying float vGain;
    varying vec4 vSt;
    varying vec3 vW;
    void main() {
      float r2 = dot(vQ, vQ);
      if (r2 > 1.0) discard;
      float f = exp(-r2 * 3.5) * (1.0 - r2);
      // Unresolved, a knot keeps a lifted share of its light, like the ribbons.
      float g = mix(pow(vGain, 0.62) * uFar, 1.0, step(0.999, vGain));
      gl_FragColor = vec4(vSt.rgb * vSt.a * f * uPadI * g * fogT(vW), 1.0);
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
const pads = (() => {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 2, 1, 0, 3, 2]);
  g.setAttribute('aJ', new THREE.InstancedBufferAttribute(new Float32Array(JUNCS.flatMap((j, n) => [j.x, j.z, hash(n, 7, 1)])), 3));
  g.instanceCount = JUNCS.length;
  const m = new THREE.Mesh(g, padMat);
  m.frustumCulled = false;
  m.renderOrder = 1;
  return m;
})();
scene.add(pads);

/* border: a faint line on the land, read best from orbit */
const borderLine = (() => {
  let nv = 0;
  OUTLINE.forEach(o => { nv += o.length * 2; });
  const aC = new Float32Array(nv * 3), aN = new Float32Array(nv * 2), aSide = new Float32Array(nv), idx: number[] = [];
  let v = 0;
  OUTLINE.forEach(o => {
    const base = v;
    o.forEach((q, i) => {
      const [tx, tz] = tangent(o, i);
      for (const side of [-1, 1]) { aC.set([q[0], 0, q[1]], v * 3); aN.set([-tz, tx], v * 2); aSide[v] = side; v++; }
      if (i > 0) { const w = base + i * 2; idx.push(w - 2, w - 1, w, w - 1, w + 1, w); }
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(aC, 3));
  g.setAttribute('aN', new THREE.BufferAttribute(aN, 2));
  g.setAttribute('aSide', new THREE.BufferAttribute(aSide, 1));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { ...U, uLine: { value: 0 }, uLineC: { value: new THREE.Vector3(...linFit(0.8, 0.04, 245)) } },
    vertexShader: /* glsl */`
      attribute vec2 aN; attribute float aSide;
      uniform float uPxK;
      varying float vA;
      varying vec3 vW;
      void main() {
        float h = max(25.0, 1.1 * distance(cameraPosition, position) * uPxK);
        vec3 w = position + vec3(aN.x, 0.0, aN.y) * aSide * h;
        w.y = 0.08;
        vA = aSide; vW = w;
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      }`,
    fragmentShader: /* glsl */`
      ${COMMON}
      uniform float uLine;
      uniform vec3 uLineC;
      varying float vA;
      varying vec3 vW;
      void main() {
        float f = 1.0 - abs(vA);
        gl_FragColor = vec4(uLineC * f * f * uLine * fogT(vW), 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  m.frustumCulled = false;
  m.renderOrder = 1;
  return m;
})();
scene.add(borderLine);

/* ---------- the close set ---------- */
// Local frame at the hero lamp: x along the road, z to the right side, y up.
const set = new THREE.Group();
set.rotation.y = -Math.atan2(HT.z, HT.x);
scene.add(set);
const concrete = new THREE.MeshStandardMaterial({ color: 0x8a8a88, roughness: 0.92 });
const steel = new THREE.MeshStandardMaterial({ color: 0x6d7076, roughness: 0.55, metalness: 0.4 });
const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material = concrete) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); set.add(b); return b; };
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), yAx = new THREE.Vector3(0, 1, 0);
// Railway L53 runs east to west under both carriageways, in a shallow cutting.
// Track geometry from OpenStreetMap; the east end runs on straight.
const RAIL_Y = -6;
const ballast = new THREE.MeshStandardMaterial({ color: 0x3d3a36, roughness: 1 });
const sleeperM = new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.95 });
const railM = new THREE.MeshStandardMaterial({ color: 0xa4a9ae, roughness: 0.3, metalness: 0.85 });
const slopeM = new THREE.MeshStandardMaterial({ color: 0x3c4632, roughness: 1, side: THREE.DoubleSide });
const TRACK_LL = [
  [[4.437, 51.01352], [4.442996, 51.013568], [4.444135, 51.013572], [4.445955, 51.013604], [4.449112, 51.013658], [4.454975, 51.013738], [4.461, 51.01382]],
  [[4.437, 51.0135], [4.442941, 51.013534], [4.444136, 51.013537], [4.445961, 51.013555], [4.449113, 51.013606], [4.454983, 51.013696], [4.461, 51.01378]],
];
const path = (P: Pair[]) => {
  const s = [0];
  for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  // A point and its unit tangent at distance u along the path.
  const at = (u: number): [number, number, number, number] => {
    let i = 1;
    while (i < P.length - 1 && s[i] < u) i++;
    const a = P[i - 1], b = P[i], l = s[i] - s[i - 1] || 1, f = (u - s[i - 1]) / l;
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, (b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  return { P, s, L: s[s.length - 1], at };
};
const TRACKS = TRACK_LL.map(t => path(t.map(([lo, la]) => geo(lo, la))));
const CUT = path(TRACKS[0].P.map((q, i) => [(q[0] + TRACKS[1].P[i][0]) / 2, (q[1] + TRACKS[1].P[i][1]) / 2]));
// A strip along a path: two edges at their own offsets and heights.
function railStrip(T: ReturnType<typeof path>, o0: number, y0: number, o1: number, y1: number, mat: THREE.Material, step = 8) {
  const pos = [], idx = [];
  for (let u = 0, k = 0; u <= T.L; u += step, k++) {
    const [x, z, tx, tz] = T.at(Math.min(u, T.L)), nx = -tz, nz = tx;
    pos.push(x + nx * o0, y0, z + nz * o0, x + nx * o1, y1, z + nz * o1);
    if (k) { const v = k * 2; idx.push(v - 2, v - 1, v, v - 1, v + 1, v); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); scene.add(m); return m;
}
// The cutting: a flat floor and grass slopes up to the fields.
railStrip(CUT, -7, RAIL_Y, 7, RAIL_Y, ballast);
railStrip(CUT, 7, RAIL_Y, 15, 0, slopeM);
railStrip(CUT, -7, RAIL_Y, -15, 0, slopeM);
// Two tracks: a raised ballast bed, sleepers every 0.6 m, two rails.
TRACKS.forEach(T => {
  railStrip(T, -1.7, RAIL_Y + 0.25, 1.7, RAIL_Y + 0.25, ballast, 6);
  for (const o of [-0.72, 0.72]) railStrip(T, o - 0.04, RAIL_Y + 0.42, o + 0.04, RAIL_Y + 0.42, railM, 4);
  const n = Math.floor(T.L / 0.6), sl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 0.14, 2.5), sleeperM, n);
  for (let i = 0; i < n; i++) {
    const [x, z, tx, tz] = T.at(i * 0.6);
    q4.setFromAxisAngle(yAx, -Math.atan2(tz, tx));
    m4.compose(new THREE.Vector3(x, RAIL_Y + 0.33, z), q4, new THREE.Vector3(1, 1, 1));
    sl.setMatrixAt(i, m4);
  }
  scene.add(sl);
});
// Catenary portals every 60 m, and a contact wire over each track.
{
  const mast = new THREE.MeshStandardMaterial({ color: 0x6f7378, roughness: 0.6, metalness: 0.5 });
  const portals = [];
  for (let u = 20; u < CUT.L; u += 60) portals.push(u);
  const legs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 7, 0.3), mast, portals.length * 2);
  const beams = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 0.3, 12), mast, portals.length);
  portals.forEach((u, i) => {
    const [x, z, tx, tz] = CUT.at(u), nx = -tz, nz = tx;
    q4.setFromAxisAngle(yAx, -Math.atan2(tz, tx));
    for (const [j, o] of [[0, -5.6], [1, 5.6]]) {
      m4.compose(new THREE.Vector3(x + nx * o, RAIL_Y + 3.5, z + nz * o), q4, new THREE.Vector3(1, 1, 1));
      legs.setMatrixAt(i * 2 + j, m4);
    }
    m4.compose(new THREE.Vector3(x, RAIL_Y + 6.9, z), q4, new THREE.Vector3(1, 1, 1));
    beams.setMatrixAt(i, m4);
  });
  scene.add(legs, beams);
  TRACKS.forEach(T => railStrip(T, -0.02, RAIL_Y + 5.7, 0.02, RAIL_Y + 5.7, mast, 10));
}
// Signals stand beside each track; their lamps keep their colour under sodium.
{
  const post = new THREE.MeshStandardMaterial({ color: 0x55585c, roughness: 0.7 });
  const red = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.2, 0.12) });
  const green = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 4, 1.6) });
  ([[0, 0.32, -3.2, red], [1, 0.68, 3.2, green], [0, 0.6, -3.2, green], [1, 0.4, 3.2, red]] as const).forEach(([k, f, o, lamp]) => {
    const T = TRACKS[k], [x, z, tx, tz] = T.at(T.L * f), nx = -tz, nz = tx;
    const pb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.2, 0.18), post); pb.position.set(x + nx * o, RAIL_Y + 2.1, z + nz * o); scene.add(pb);
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), lamp); l.position.set(x + nx * o, RAIL_Y + 4.0, z + nz * o); scene.add(l);
  });
}
// Each carriageway crosses on its own bridge: a deck over the cutting, parapets on top.
const BRIDGES: Pair[] = [];
{
  const deckM = new THREE.MeshStandardMaterial({ color: 0x7c7b77, roughness: 0.9 });
  [hA, hB].forEach(r => {
    if (r < 0) return;
    const p = dense[r].p;
    // The road point nearest the cutting's centre line marks the bridge.
    let bi = 0, bd = Infinity;
    p.forEach((q, i) => {
      for (let u = 0; u < CUT.L; u += 20) { const [x, z] = CUT.at(u), d = Math.hypot(q[0] - x, q[1] - z); if (d < bd) { bd = d; bi = i; } }
    });
    if (bd > 60) return;
    const [x, z] = p[bi], [tx, tz] = tangent(p, bi);
    BRIDGES.push([x, z]);
    const g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = -Math.atan2(tz, tx);
    // In the group frame x runs along the road and z to its right.
    const add = (w: number, h: number, d: number, px: number, py: number, pz: number, m: THREE.Material) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(px, py, pz); g.add(b); };
    add(34, 1.6, 17, 0, -0.85, 1.2, deckM);
    for (const pz of [-7.2, 9.6]) add(34, 1.1, 0.35, 0, 0.5, pz, concrete);
    scene.add(g);
  });
}
// A local train passes every minute or so, windows lit, under both bridges.
const train = (() => {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: 0x2b2e34, roughness: 0.5, metalness: 0.3 });
  const glass = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.35, 1.05) });
  const head = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.8, 4.2) });
  const tail = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.1, 0.08) });
  const cars = [0, 1, 2, 3].map(i => {
    const c = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(24, 3.8, 2.9), body); b.position.y = 2.3; c.add(b);
    for (const sz of [-1.46, 1.46]) { const w = new THREE.Mesh(new THREE.BoxGeometry(21, 0.75, 0.02), glass); w.position.set(0, 2.7, sz); c.add(w); }
    if (i === 0) for (const sz of [-0.9, 0.9]) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), head); h.position.set(12.05, 1.2, sz); c.add(h); }
    if (i === 3) for (const sz of [-0.9, 0.9]) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), tail); h.position.set(-12.05, 1.2, sz); c.add(h); }
    g.add(c);
    return c;
  });
  g.visible = false;
  scene.add(g);
  return { g, cars };
})();
function stepTrain(t: number) {
  // 33 m/s over the whole cutting, then a pause before the next one.
  const T = TRACKS[0], run = T.L + 110, period = run / 33 + 40, u0 = ((t % period) * 33) - 5;
  train.g.visible = u0 < run;
  if (!train.g.visible) return;
  train.cars.forEach((c, i) => {
    const u = u0 - i * 24.6;
    c.visible = u > 12 && u < T.L - 12;
    if (!c.visible) return;
    const [x, z, tx, tz] = T.at(u);
    c.position.set(x, RAIL_Y + 0.42, z); c.rotation.y = -Math.atan2(tz, tx);
  });
}
// Distance from a ground point to the rail cutting's centre line.
const railDist = (x: number, z: number) => { let d = Infinity; for (let u = 0; u <= CUT.L; u += 10) { const [cx, cz] = CUT.at(u); d = Math.min(d, Math.hypot(x - cx, z - cz)); } return d; };

// Poles, arms and housings for the lamps near the hero, as instances.
const NEAR = LAMPS.filter(l => l.r === hA && Math.hypot(l.x, l.z) < 1500);
const poleGeo = mergeGeometries([
  new THREE.CylinderGeometry(0.09, 0.14, HEAD_H + 0.3, 8).translate(0, (HEAD_H + 0.3) / 2, 0),
  ...[-1, 1].map(sd => new THREE.BoxGeometry(0.08, 0.08, HEAD_OFF).rotateX(sd * 0.08).translate(0, HEAD_H + 0.3, sd * HEAD_OFF / 2)),
  ...[-1, 1].map(sd => new THREE.BoxGeometry(0.42, 0.22, 1.25).translate(0, HEAD_H + 0.08, sd * (HEAD_OFF - 0.2))),
]);
const refrGeo = mergeGeometries([-1, 1].map(sd => new THREE.PlaneGeometry(0.32, 1.05).rotateX(Math.PI / 2).translate(0, HEAD_H - 0.04, sd * (HEAD_OFF - 0.2))));
const poles = new THREE.InstancedMesh(poleGeo, steel, NEAR.length);
const refrMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(...SOD).multiplyScalar(5), side: THREE.DoubleSide });
const refrs = new THREE.InstancedMesh(refrGeo, refrMat, NEAR.length);
NEAR.forEach((l, i) => {
  q4.setFromAxisAngle(yAx, -Math.atan2(l.tz, l.tx));
  // The pole stands on the reserve's centre, one arm per carriageway.
  m4.compose(new THREE.Vector3(l.x + l.tz * HEAD_OFF, 0, l.z - l.tx * HEAD_OFF), q4, new THREE.Vector3(1, 1, 1));
  poles.setMatrixAt(i, m4);
  refrs.setMatrixAt(i, m4);
});
scene.add(poles, refrs);
// The central barrier, in 40 m pieces near the hero.
{
  const near = [];
  // The reserve's centre runs half the separation left of the hero carriageway.
  const p = dense[hA].p.map((q, i) => { const [tx, tz] = tangent(dense[hA].p, i); return new THREE.Vector3(q[0] + tz * sep / 2, 0, q[1] - tx * sep / 2); });
  for (let i = 1; i < p.length; i++) if (Math.hypot(p[i].x, p[i].z) < 900) near.push(i);
  const bar = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.9, 0.6).translate(0, 0.45, 0), concrete, near.length);
  near.forEach((i, j) => {
    const a = p[i - 1], b = p[i];
    q4.setFromAxisAngle(yAx, -Math.atan2(b.z - a.z, b.x - a.x));
    m4.compose(new THREE.Vector3((a.x + b.x) / 2, 0, (a.z + b.z) / 2), q4, new THREE.Vector3(a.distanceTo(b), 1, 1));
    bar.setMatrixAt(j, m4);
  });
  scene.add(bar);
}
// Guardrails on both outer edges: a steel beam on posts every 2 m.
{
  const pA = dense[hA].p, beams = [], posts = [];
  for (let i = 1; i < pA.length; i++) {
    const a = pA[i - 1], b = pA[i];
    if (Math.hypot(b[0], b[1]) > 900) continue;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
    // The hero carriageway's right edge, then the other carriageway's.
    for (const off of [8.6, -(sep + 8.6)]) {
      const ox = -tz * off, oz = tx * off;
      beams.push([(a[0] + b[0]) / 2 + ox, (a[1] + b[1]) / 2 + oz, Math.atan2(tz, tx), L]);
      for (let t = 0; t < L; t += 2) posts.push([a[0] + tx * t + ox, a[1] + tz * t + oz]);
    }
  }
  const beam = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.32, 0.08).translate(0, 0.75, 0), steel, beams.length);
  beams.forEach(([x, z, ang, L], i) => { q4.setFromAxisAngle(yAx, -ang); m4.compose(new THREE.Vector3(x, 0, z), q4, new THREE.Vector3(L, 1, 1)); beam.setMatrixAt(i, m4); });
  const post = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.8, 0.1).translate(0, 0.4, 0), steel, posts.length);
  posts.forEach(([x, z], i) => post.setMatrixAt(i, m4.makeTranslation(x, 0, z)));
  scene.add(beam, post);
}
// Poplar rows stand beyond both outer guardrails, as on Flemish roads.
{
  const pA = dense[hA].p, rnd = (i: number, k: number) => hash(i, k, 7), at = [];
  for (let i = 1; i < pA.length; i++) {
    const [x, z] = pA[i];
    if (Math.hypot(x, z) > 800) continue;
    const [tx, tz] = tangent(pA, i);
    for (const [k, off] of [[1, 8.6], [-1, -(sep + 8.6)]]) {
      for (let j = 0; j < 3; j++) {
        if (rnd(i, j + k * 5) < 0.35) continue;
        const o = off + k * (5 + 34 * rnd(i, j + 11 + k)), a = (rnd(i, j + 23 + k) - 0.5) * 8;
        const px = x + tx * a - tz * o, pz = z + tz * a + tx * o;
        // Trees keep clear of the overpass embankments.
        if (railDist(px, pz) < 24) continue;
        // The camera's own corner stays clear.
        if (Math.hypot(px + HT.x * 26 * JAM.dir, pz + HT.z * 26 * JAM.dir) < 55) continue;
        at.push([px, pz, 9 + 9 * rnd(i, j + 31 + k)]);
      }
    }
  }
  // The road's glow lifts the trees off the dark sky.
  const leaf = new THREE.MeshStandardMaterial({ color: 0x2f4a2a, roughness: 1, flatShading: true, emissive: new THREE.Color(...SOD), emissiveIntensity: 0.025 });
  const tree = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), leaf, at.length);
  at.forEach(([x, z, h], i) => {
    q4.setFromAxisAngle(yAx, h * 7);
    m4.compose(new THREE.Vector3(x, h * 0.55, z), q4, new THREE.Vector3(h * 0.16, h * 0.55, h * 0.16));
    tree.setMatrixAt(i, m4);
  });
  scene.add(tree);
}
// A sign gantry spans the jammed carriageway; its own lamps keep the signs blue.
const GX = 22 * JAM.dir, JZ = JAM.side * sep / 2;
{
  const zA = JZ - JAM.side * 7.5, zB = JZ + JAM.side * 10, zm = (zA + zB) / 2, span = Math.abs(zB - zA);
  const paint = new THREE.MeshStandardMaterial({ color: 0x9a9ea4, roughness: 0.6, metalness: 0.5 });
  // Two legs, two chords and a zigzag web make a light truss.
  for (const z of [zA, zB]) box(0.4, 8.6, 0.4, GX, 4.3, z, paint);
  for (const y of [7.6, 8.6]) box(0.18, 0.18, span + 0.4, GX + JAM.dir * 0.4, y, zm, paint);
  {
    const n = Math.round(span / 1.2), web = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 1.4, 0.07), paint, n);
    for (let i = 0; i < n; i++) {
      q4.setFromAxisAngle(new THREE.Vector3(1, 0, 0), (i % 2 ? 1 : -1) * 0.78);
      m4.compose(new THREE.Vector3(GX + JAM.dir * 0.4, 8.1, Math.min(zA, zB) + (i + 0.5) * span / n), q4, new THREE.Vector3(1, 1, 1));
      web.setMatrixAt(i, m4);
    }
    set.add(web);
  }
  // Signs are drawn at 4x, so the letters stay sharp up close.
  const K = 4, PX = 64;
  const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const arrowDown = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => {
    g.beginPath();
    g.moveTo(x - s * 0.12, y); g.lineTo(x + s * 0.12, y); g.lineTo(x + s * 0.12, y + s * 0.55);
    g.lineTo(x + s * 0.32, y + s * 0.55); g.lineTo(x, y + s); g.lineTo(x - s * 0.32, y + s * 0.55); g.lineTo(x - s * 0.12, y + s * 0.55);
    g.closePath(); g.fill();
  };
  const arrowExit = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => { g.save(); g.translate(x, y); g.rotate(-Math.PI * 0.75); arrowDown(g, 0, -s / 2, s); g.restore(); };
  const panel = (w: number, h: number, z: number, drawFn: (g: CanvasRenderingContext2D, W: number, H: number) => void) => {
    const W = Math.round(w * PX), H = Math.round(h * PX), c = document.createElement('canvas');
    c.width = W * K; c.height = H * K;
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    g.scale(K, K);
    g.fillStyle = '#1b4f9c'; rr(g, 0, 0, W, H, 10); g.fill();
    g.strokeStyle = '#f4f6f8'; g.lineWidth = 4; rr(g, 7, 7, W - 14, H - 14, 7); g.stroke();
    g.fillStyle = '#f4f6f8'; g.textBaseline = 'middle';
    drawFn(g, W, H);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); tex.generateMipmaps = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(-JAM.dir * Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(0.5, 0.5, 0.52), toneMapped: true }));
    m.position.set(GX - JAM.dir * 0.05, 8.1, z);
    set.add(m);
    // A lamp bar on brackets lights each panel from above.
    box(0.08, 0.08, w * 0.9, GX - JAM.dir * 0.9, 9.75, z, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 0.72, 0.66) }));
    for (const dz of [-w * 0.4, w * 0.4]) box(0.9, 0.06, 0.06, GX - JAM.dir * 0.45, 9.75, z + dz, paint);
  };
  const across = (v: number) => JZ + JAM.side * v;
  // Through lanes: the E-road number in its green box, the city, an arrow per lane.
  panel(6.2, 3.0, across(-2.2), (g, W, H) => {
    g.fillStyle = '#1d7a3e'; rr(g, 22, 22, 92, 50, 6); g.fill();
    g.strokeStyle = '#f4f6f8'; g.lineWidth = 3; rr(g, 26, 26, 84, 42, 4); g.stroke();
    g.fillStyle = '#f4f6f8'; g.font = '700 34px B612, system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText('E19', 68, 48);
    g.textAlign = 'left'; g.font = '600 46px B612, system-ui, sans-serif'; g.fillText('Antwerpen', 132, 48);
    for (const x of [W * 0.3, W * 0.7]) arrowDown(g, x, H * 0.52, H * 0.36);
  });
  // The exit panel: the town, the next one, and the slant arrow.
  panel(5.6, 3.0, across(5.2), (g, W, H) => {
    g.textAlign = 'left';
    g.font = '600 40px B612, system-ui, sans-serif'; g.fillText('Mechelen-Noord', 26, H * 0.34);
    g.font = '500 32px B612, system-ui, sans-serif'; g.globalAlpha = 0.9; g.fillText('Bonheiden', 26, H * 0.66); g.globalAlpha = 1;
    arrowExit(g, W - 52, H * 0.66, 58);
  });
}
// Point lights at the eight heads nearest the hero light the solids.
const HEADS = LAMPS.filter(l => (l.r === hA || l.r === hB) && Math.hypot(l.x, l.z) < 300).map(l => new THREE.Vector3(l.x, HEAD_H - 0.2, l.z));
HEADS.sort((a, b) => a.lengthSq() - b.lengthSq());
const LIGHT_I = 1.6 * 144 * Math.PI;
const lights = HEADS.slice(0, 8).map(h => {
  const L = new THREE.PointLight(new THREE.Color(...SOD), LIGHT_I, 0, 2);
  L.position.copy(h);
  scene.add(L);
  return L;
});
// Four more heads light the bridges, so the crossing reads from the start.
if (BRIDGES.length) {
  const [bx, bz] = BRIDGES[0];
  LAMPS.filter(l => (l.r === hA || l.r === hB) && Math.hypot(l.x - bx, l.z - bz) < 140)
    .sort((a, b) => Math.hypot(a.x - bx, a.z - bz) - Math.hypot(b.x - bx, b.z - bz)).slice(0, 4)
    .forEach(h => { const L = new THREE.PointLight(new THREE.Color(...SOD), LIGHT_I, 0, 2); L.position.set(h.x, HEAD_H - 0.2, h.z); scene.add(L); lights.push(L); });
}
scene.add(new THREE.HemisphereLight(new THREE.Color(...linFit(0.3, 0.05, 262)), 0x000000, 0.06));

/* ---------- traffic ---------- */
// Hourly shapes from 0 h to 23 h: jams into town peak at 8, out of town at 17.
const AM = [0, 0, 0, 0, 0, 0.05, 0.35, 0.85, 1, 0.6, 0.3, 0.25, 0.25, 0.25, 0.3, 0.35, 0.45, 0.5, 0.4, 0.2, 0.1, 0.05, 0, 0];
const PM = [0, 0, 0, 0, 0, 0, 0.1, 0.3, 0.4, 0.25, 0.2, 0.2, 0.25, 0.3, 0.4, 0.6, 0.9, 1, 0.75, 0.35, 0.15, 0.05, 0, 0];
// The share of cars on the road, by hour.
const VOL = [0.08, 0.05, 0.04, 0.04, 0.06, 0.15, 0.45, 0.85, 0.95, 0.75, 0.6, 0.6, 0.62, 0.62, 0.66, 0.75, 0.9, 0.95, 0.8, 0.55, 0.4, 0.3, 0.2, 0.12];
const hourly = (T: number[], h: number) => { const i = Math.floor(h) % 24, f = h - Math.floor(h); return T[i] + (T[(i + 1) % 24] - T[i]) * f; };
// One toy hour lasts 6 s, so a day loops in 2 min 24 s.
// The default hour is the evening rush; the day run starts at 04:00 and lasts 72 s.
const clock = { h: 17.2, rate: 1 / 3, day: false };
let jamKm = 0, jamAt = 0;
// Queue length per jam point, in km.
const jamBy = new Float32Array(15);
// Total jam length: every fast-road stretch slowed past half, also split by jam point.
function measureJams() {
  const am = hourly(AM, clock.h), pm = hourly(PM, clock.h);
  let m = 0;
  jamBy.fill(0);
  TW.forEach((W, r) => {
    if (!W) return;
    const S = dense[r].s, H = TH[r], two = !ROADS[r].o;
    for (let i = 0; i < W.length - 1; i++) {
      if (W[i] < 0.3) continue;
      const len = S[i + 1] - S[i];
      let q = 0;
      if (congAt(r, i, 1, am, pm) > 0.45) q += len;
      if (two && congAt(r, i, -1, am, pm) > 0.45) q += len;
      m += q;
      if (H[i] >= 0) jamBy[H[i]] += q / 1000;
    }
  });
  jamKm = m / 1000;
}
const VMAX = [33, 25];

// Per sample of each fast road: jam weight, and whether forward travel heads into town.
const TW: Float32Array[] = [], TI: Uint8Array[] = [], TH: Int8Array[] = [];
dense.forEach((d, r) => {
  if (ROADS[r].c > 1) return;
  const n = d.p.length, W = new Float32Array(n), I = new Uint8Array(n), H = new Int8Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const [x, z] = d.p[i];
    let best = 0, hb: Hot | null = null;
    HOT.forEach((h, j) => {
      const q = Math.hypot(x - h.x, z - h.z) / h.r;
      if (q > 2.5) return;
      const w = h.sev * Math.exp(-q * q);
      if (w > best) { best = w; hb = h; H[i] = j; }
    });
    W[i] = best;
    if (hb) { const [tx, tz] = tangent(d.p, i); I[i] = tx * ((hb as Hot).fx - x) + tz * ((hb as Hot).fz - z) > 0 ? 1 : 0; }
  }
  TW[r] = W; TI[r] = I; TH[r] = H;
});
// Real jams: October 2024, from the Flemish traffic centre's indicators.
// Each road point holds minutes of slowed traffic, morning and afternoon.
// Roads without that data keep the hand-placed jam points.
const WA: Float32Array[] = [], WP: Float32Array[] = [];
const vcW = (m: number) => Math.min(1, Math.pow(Math.max(0, m) / 220, 0.8));
dense.forEach((d, r) => {
  if (!TW[r]) return;
  const n = d.p.length, A = new Float32Array(n), P = new Float32Array(n), vc = DATA.vc?.roads?.[r];
  if (vc) {
    // Values and a presence mask ride the same curve as the points.
    const ride = (F: number[]) => { const o: number[] = []; sample(ROADS[r].p, STEP[ROADS[r].c], F, o); return o; };
    const has = vc[0].map(v => (v >= 0 ? 100 : 0));
    const am = ride(vc[0].map(v => Math.max(0, v) * 100)), pm = ride(vc[1].map(v => Math.max(0, v) * 100)), m = ride(has);
    for (let i = 0; i < n; i++) if (m[i] > 0.01) { A[i] = vcW(am[i] / m[i]); P[i] = vcW(pm[i] / m[i]); }
  } else {
    for (let i = 0; i < n; i++) { const w = TW[r][i]; if (TI[r][i]) A[i] = w; else P[i] = w; }
  }
  WA[r] = A; WP[r] = P;
  for (let i = 0; i < n; i++) TW[r][i] = Math.max(A[i], P[i]);
});
// Forward travel weighs the morning and evening shapes; the way back swaps them.
const congAt = (r: number, k: number, dir: number, am: number, pm: number) => Math.min(1, dir < 0 ? WP[r][k] * am + WA[r][k] * pm : WA[r][k] * am + WP[r][k] * pm);

// Cars: ten per km on each carriageway, three per km each way on trunk roads.
const CARS = (() => {
  const own: [number, number, number, number, number, number][] = [];
  dense.forEach((d, r) => {
    const R = ROADS[r];
    if (R.c > 1) return;
        const L = d.s[d.s.length - 1], per = R.c === 0 ? 10 : 3;
    const n = Math.max(1, Math.round((L / 1000) * per * (R.o ? 1 : 2)));
    for (let i = 0; i < n; i++) own.push([r, R.o ? 1 : (i % 2 ? -1 : 1), i, n, 0, L]);
    // A local fleet loops 4 km either side of the start, so the jam reads up close.
    const s0 = r === hA ? d.s[hAi] : r === hB ? hBs : -1;
    if (s0 >= 0) {
      const lo = Math.max(0, s0 - 4000), hi = Math.min(L, s0 + 4000), m = Math.round(((hi - lo) / 1000) * 150);
      for (let i = 0; i < m; i++) own.push([r, 1, i, m, lo, hi]);
    }
  });
  const N = own.length;
  const C = {
    N, r: new Int32Array(N), s: new Float64Array(N), dir: new Int8Array(N), lane: new Float32Array(N),
    lo: new Float64Array(N), hi: new Float64Array(N), local: new Uint8Array(N),
    f: new Float32Array(N), rank: new Float32Array(N), type: new Float32Array(N), k: new Int32Array(N),
  };
  const am = hourly(AM, clock.h), pm = hourly(PM, clock.h);
  // Cars start spread by travel time, so the jams are already full.
  const cum = new Map<number, Float64Array>();
  const tt = (r: number, dir: number) => {
    const key = r * 2 + (dir > 0 ? 1 : 0);
    if (cum.has(key)) return cum.get(key) as Float64Array;
    const { s } = dense[r], c = ROADS[r].c, a = new Float64Array(s.length);
    for (let i = 1; i < s.length; i++) a[i] = a[i - 1] + (s[i] - s[i - 1]) / (VMAX[c] * (1 - 0.9 * congAt(r, i - 1, dir, am, pm)));
    cum.set(key, a);
    return a;
  };
  own.forEach(([r, dir, i, n, lo, hi], j) => {
    C.lo[j] = lo; C.hi[j] = hi; C.local[j] = lo > 0 || hi < dense[r].s[dense[r].s.length - 1] ? 1 : 0;
    // Travel time at a point; the whole-road ends need no search.
    const a = tt(r, dir), S0 = dense[r].s, L0 = S0[S0.length - 1];
    const at = (v: number) => { if (v <= 0) return 0; if (v >= L0) return a[a.length - 1]; let q = 0; while (q < S0.length - 1 && S0[q + 1] <= v) q++; return a[q]; };
    const u0 = at(lo), u = u0 + ((i + Math.random()) / n) * (at(hi) - u0);
    let b0 = 0, b1 = a.length - 1;
    while (b1 - b0 > 1) { const m = (b0 + b1) >> 1; if (a[m] < u) b0 = m; else b1 = m; }
    const S = dense[r].s, f = (u - a[b0]) / ((a[b1] - a[b0]) || 1);
    C.r[j] = r; C.dir[j] = dir; C.k[j] = b0; C.s[j] = S[b0] + (S[b1] - S[b0]) * f;
    const truck = Math.random() < 0.18;
    C.type[j] = truck ? 1 : 0;
    // Three lanes one way; trucks keep right. Two-way roads drive on the right.
    C.lane[j] = ROADS[r].o ? (truck ? 3.5 : [-3.5, 0, 0, 3.5][(Math.random() * 4) | 0]) : 1.75;
    C.f[j] = truck ? 0.72 + Math.random() * 0.06 : 0.85 + Math.random() * 0.25;
    C.rank[j] = Math.random();
  });
  return C;
})();
// Morning and evening jam weights per ribbon vertex; the clock lights them red from altitude.
ribbons.children.forEach(m => {
  const g = (m as THREE.Mesh).geometry, J = new Float32Array(g.attributes.aS.count * 2);
  let v = 0;
  g.userData.list.forEach((r: number) => {
    const n = dense[r].p.length, A = WA[r], P = WP[r], two = !ROADS[r].o;
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++, v++) {
      // A two-way road shows both directions, a little softer.
      const m = A ? Math.max(A[i], P[i]) * 0.7 : 0;
      J[v * 2] = A ? (two ? m : A[i]) : 0; J[v * 2 + 1] = A ? (two ? m : P[i]) : 0;
    }
  });
  g.setAttribute('aJam', new THREE.BufferAttribute(J, 2));
});
const carA = new THREE.InstancedBufferAttribute(new Float32Array(CARS.N * 4), 4).setUsage(THREE.DynamicDrawUsage);
const carB = new THREE.InstancedBufferAttribute(new Float32Array(CARS.N * 4), 4).setUsage(THREE.DynamicDrawUsage);
// The local fleet only shows up close; from altitude it would read as a false jam.
let simT = 0, traffic = 1, localFade = 1;
// One step of every car: speed from the jam, the stop-and-go wave, and the lane.
// Only a share of the cars steps each frame; the GPU slides every car on between steps.
let carPass = 0;
function stepTraffic(dt: number, part = 1) {
  const am = hourly(AM, clock.h), pm = hourly(PM, clock.h), vol = hourly(VOL, clock.h);
  const A = carA.array, B = carB.array, C = CARS, slow = (reduced() ? 0.3 : 1) * traffic;
  simT += dt * slow;
  carPass = (carPass + 1) % part;
  dt *= part;
  for (let i = carPass; i < C.N; i += part) {
    const r = C.r[i], { p, s: S } = dense[r], n = S.length, dir = C.dir[i], L = S[n - 1];
    let k = C.k[i], s = C.s[i];
    while (k < n - 2 && S[k + 1] < s) k++;
    while (k > 0 && S[k] > s) k--;
    const cong = congAt(r, k, dir, am, pm);
    // Stop-and-go waves run upstream through a jam.
    const wave = 1 - 0.6 * cong * (0.5 + 0.5 * Math.sin(dir * s * 0.01 + simT * 0.7));
    const v = VMAX[ROADS[r].c] * C.f[i] * (1 - 0.9 * cong) * wave;
    s += dir * v * dt * slow;
    // Each car loops inside its window: the whole road, or the local stretch.
    const lo = C.lo[i], hi = C.hi[i];
    if (s > hi) s -= hi - lo; else if (s < lo) s += hi - lo;
    C.s[i] = s; C.k[i] = k;
    const a = p[k], b = p[k + 1], seg = (S[k + 1] - S[k]) || 1, f = Math.min(1, Math.max(0, (s - S[k]) / seg));
    const tx = ((b[0] - a[0]) / seg) * dir, tz = ((b[1] - a[1]) / seg) * dir, ln = C.lane[i];
    A[i * 4] = a[0] + (b[0] - a[0]) * f - tz * ln;
    A[i * 4 + 1] = a[1] + (b[1] - a[1]) * f + tx * ln;
    A[i * 4 + 2] = tx; A[i * 4 + 3] = tz;
    B[i * 4] = v;
    // The hour sets how many cars are out; road ends fade them in and out.
    B[i * 4 + 1] = Math.min(1, Math.max(0, (vol - C.rank[i]) * 20)) * Math.min(1, (s - lo) / 80, (hi - s) / 80) * (C.local[i] ? localFade : 1);
    B[i * 4 + 2] = C.type[i];
    B[i * 4 + 3] = simT;
  }
  carA.needsUpdate = carB.needsUpdate = true;
}
const carMat = new THREE.ShaderMaterial({
  uniforms: {
    ...U, uExpo: { value: 0.04 }, uFar: { value: 1 }, uSimT: { value: 0 }, uHeadK: { value: 2.2 }, uHeadAt: { value: 0.55 }, uBoot: { value: 0 },
    uHead: { value: new THREE.Vector3(...linFit(0.97, 0.02, 250)) }, uTail: { value: new THREE.Vector3(...linFit(0.55, 0.22, 27)) },
  },
  vertexShader: /* glsl */`
    attribute vec4 aA, aB;
    uniform float uPxK, uExpo, uSimT;
    varying vec2 vQ;
    varying float vGain, vFront, vBack, vBrake, vOn;
    varying vec3 vW;
    void main() {
      vec3 t = vec3(aA.z, 0.0, aA.w);
      // The car glides on from its last step, so motion stays smooth every frame.
      vec3 head = vec3(aA.x, 0.7, aA.y) + t * aB.x * clamp(uSimT - aB.w, 0.0, 0.5);
      float mpp = distance(cameraPosition, head) * uPxK;
      // A long exposure: the streak grows with speed and with altitude.
      float len = 4.2 + aB.x * uExpo, L = max(len, 1.5 * mpp);
      float wid = 1.8, w = max(wid, 1.3 * mpp);
      vGain = (wid * len) / (w * L);
      vec3 toCam = normalize(cameraPosition - head);
      vec3 side = normalize(cross(t, toCam) + vec3(1e-4));
      vec3 p = head - t * (1.0 - position.x) * L + side * position.y * w * 0.5;
      float face = dot(t, toCam);
      vFront = 0.3 + 0.7 * max(0.0, face);
      vBack = 0.3 + 0.7 * max(0.0, -face);
      vBrake = 1.0 + 1.6 * (1.0 - smoothstep(4.0, 16.0, aB.x));
      vOn = aB.y;
      vQ = position.xy;
      vW = p;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: /* glsl */`
    ${COMMON}
    uniform float uFar, uHeadK, uHeadAt, uBoot;
    uniform vec3 uHead, uTail;
    varying vec2 vQ;
    varying float vGain, vFront, vBack, vBrake, vOn;
    varying vec3 vW;
    void main() {
      if (vOn < 0.01) discard;
      // Up close each car shows a pair of lamps; far off they merge into one line.
      float pair = exp(-pow(abs(vQ.y) - 0.62, 2.0) * 40.0);
      float across = mix(exp(-vQ.y * vQ.y * 3.0), pair * 1.6, step(0.999, vGain) * step(vQ.x, 0.999));
      // White heads at the front, red tails behind; brakes glow in jams.
      vec3 c = uHead * smoothstep(uHeadAt, 1.0, vQ.x) * vFront * uHeadK + uTail * (0.35 + 0.65 * (1.0 - vQ.x)) * vBack * vBrake * 1.2;
      float g = mix(pow(vGain, 0.62) * uFar, 1.0, step(0.999, vGain));
      gl_FragColor = vec4(c * across * g * vOn * uBoot * fogT(vW), 1.0);
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
});
const cars = (() => {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aA', carA);
  g.setAttribute('aB', carB);
  g.instanceCount = CARS.N;
  const m = new THREE.Mesh(g, carMat);
  m.frustumCulled = false;
  m.renderOrder = 3;
  return m;
})();
scene.add(cars);
stepTraffic(0);
measureJams();

/* ---------- city markers ---------- */
// Big cities, plus Mechelen and Bonheiden; they fade in as the camera nears them.
// Names in Dutch, French and German, then English; repeats drop out.
const MARKS: [string[], number, number][] = [
  [['BRUSSEL', 'BRUXELLES', 'BRÜSSEL', 'BRUSSELS'], 4.352, 50.847], [['ANTWERPEN', 'ANVERS', 'ANTWERPEN', 'ANTWERP'], 4.402, 51.219],
  [['GENT', 'GAND', 'GENT', 'GHENT'], 3.725, 51.054], [['CHARLEROI', 'CHARLEROI', 'CHARLEROI', 'CHARLEROI'], 4.444, 50.411],
  [['LUIK', 'LIÈGE', 'LÜTTICH', 'LIEGE'], 5.571, 50.633], [['BRUGGE', 'BRUGES', 'BRÜGGE', 'BRUGES'], 3.225, 51.209],
  [['NAMEN', 'NAMUR', 'NAMUR', 'NAMUR'], 4.867, 50.465], [['LEUVEN', 'LOUVAIN', 'LÖWEN', 'LEUVEN'], 4.701, 50.879],
  [['BERGEN', 'MONS', 'BERGEN', 'MONS'], 3.952, 50.454], [['MECHELEN', 'MALINES', 'MECHELN', 'MECHELEN'], 4.477, 51.028],
  [['BONHEIDEN', 'BONHEIDEN', 'BONHEIDEN', 'BONHEIDEN'], 4.54, 51.023],
];
const markLayer = document.createElement('div');
markLayer.className = 'mk-layer';
markLayer.setAttribute('aria-hidden', 'true');
stage.append(markLayer);
// Each city flies a flag: a big amber name high above it, on a glowing stem.
// The names live in the scene, so they rise and grow with the zoom.
const FLAG_C = new THREE.Color(...linFit(0.86, 0.14, 68));
const stemTex = (() => {
  const c = document.createElement('canvas'); c.width = 4; c.height = 128;
  const g = c.getContext('2d') as CanvasRenderingContext2D, gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
  return new THREE.CanvasTexture(c);
})();
// Flags draw after the post passes, so blur and bloom never soften them.
const flagScene = new THREE.Scene(), flagGroup = new THREE.Group();
flagScene.add(flagGroup);
const marks = MARKS.map(([names, lo, la]) => {
  const tc = (w: string) => w.toLowerCase().replace(/(^|[-\s])(\S)/g, (m, a, b) => a + b.toUpperCase());
  const name = names[0], rest = [...new Set(names.slice(1).map(tc))].filter(w => w !== tc(name));
  const [x, z] = geo(lo, la);
  const mat = new THREE.MeshBasicMaterial({ color: FLAG_C, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false });
  const label = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  const stem = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
    color: FLAG_C, alphaMap: stemTex, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false,
  }));
  label.renderOrder = stem.renderOrder = 10;
  flagGroup.add(label, stem);
  // Neighbouring flags fly at different heights, so their words never collide.
  const lift = ({ MECHELEN: 0.8, BONHEIDEN: 1.5, LEUVEN: 1.25, BRUSSEL: 1.1 } as Record<string, number>)[name] ?? 1;
  return { name: tc(name).toUpperCase(), rest: rest.join('  ·  ').toUpperCase(), label, stem, v: new THREE.Vector3(x, 0, z), o: 0, lift, aspect: 4 };
});
// The name in heavy B612; the other languages in a quiet line under it.
type Mark = (typeof marks)[number];
type Rect = [number, number, number, number];
function drawFlag(m: Mark) {
  const H = 256, c = document.createElement('canvas'), g = c.getContext('2d') as CanvasRenderingContext2D;
  const big = '800 150px B612, system-ui, sans-serif', small = '600 54px B612, system-ui, sans-serif';
  g.font = big; const w1 = g.measureText(m.name).width;
  g.font = small; const w2 = m.rest ? g.measureText(m.rest).width : 0;
  c.width = Math.ceil(Math.max(w1, w2) + 24); c.height = H;
  g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
  g.font = big; g.fillText(m.name, 8, 150);
  if (m.rest) { g.globalAlpha = 0.6; g.font = small; g.fillText(m.rest, 12, 226); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  m.label.material.alphaMap = null; m.label.material.map = tex; m.label.material.needsUpdate = true;
  m.aspect = c.width / H;
}
document.fonts.ready.then(() => marks.forEach(drawFlag));
const mv = new THREE.Vector3();
// The Atlas setting holds the city names, jam circles, study and trains.
let atlas = false;
function placeMarks(dt: number) {
  flagGroup.visible = atlas;
  if (!atlas) return;
  camera.updateMatrixWorld();
  const camR = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), camU = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
  // Names grow as the camera comes down; from orbit they stay compact.
  const px = 26 + 30 * (1 - ss(0.38, 0.95, z));
  // Placed names, in screen pixels; a later name climbs until it clears them.
  const taken: Rect[] = [], sp = new THREE.Vector3();
  const rectOf = (m: Mark, w: number, h: number, mpp: number): Rect => {
    sp.copy(m.label.position).project(camera);
    const cx = (sp.x * 0.5 + 0.5) * size.w, cy = (0.5 - sp.y * 0.5) * size.h, hw = w / mpp / 2, hh = h / mpp / 2;
    return [cx - hw, cy - hh, cx + hw, cy + hh];
  };
  const hits = (a: Rect) => taken.find(b => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);
  marks.forEach(m => {
    const dist = camera.position.distanceTo(m.v);
    mv.copy(m.v).project(camera);
    // A band of distance: hidden from orbit and from the street, gentle between.
    let want = ss(90000, 35000, dist) * ss(1200, 4000, dist) * ss(0.3, 0.42, z);
    if (mv.z > 1 || Math.abs(mv.x) > 1.2 || Math.abs(mv.y) > 1.3) want = 0;
    const mpp = dist * U.uPxK.value;
    let stemL = (55 + 35 * m.lift) * mpp * (0.7 + 0.3 * Math.max(m.o, 0.5));
    const h = px * 1.7 * mpp, w = h * m.aspect;
    const put = () => m.label.position.set(m.v.x, stemL, m.v.z).addScaledVector(camR, w / 2 + 5 * mpp).addScaledVector(camU, h * 0.42);
    if (want > 0) {
      put();
      let rc = rectOf(m, w, h, mpp), hit;
      for (let k = 0; k < 2 && (hit = hits(rc)); k++) {
        // Climb by the overlap, measured on screen, plus a small gap.
        stemL += (rc[3] - hit[1] + 6) * mpp / Math.max(0.3, Math.abs(camU.y));
        put(); rc = rectOf(m, w, h, mpp);
      }
      // A name with no room left under the top controls gives way.
      if (hits(rc) || rc[1] < 64) want = 0; else taken.push(rc);
    }
    m.o += (want - m.o) * (1 - Math.exp(-dt * 2.5));
    const o = m.o < 0.01 ? 0 : m.o;
    m.label.visible = m.stem.visible = o > 0;
    if (!o) return;
    if (want === 0) put();
    m.stem.position.set(m.v.x, stemL / 2, m.v.z);
    m.stem.scale.set(1.5 * mpp, stemL, 1);
    m.stem.rotation.set(0, Math.atan2(camera.position.x - m.v.x, camera.position.z - m.v.z), 0);
    m.label.quaternion.copy(camera.quaternion);
    m.label.scale.set(w, h, 1);
    m.label.material.opacity = o; m.stem.material.opacity = o * 0.8;
  });
  placeStudy(dt);
}


/* ---------- rail ---------- */
// Main rail lines from roads.json; trains run them and collect delays.
const RAIL = (DATA.rail ?? []).map(a => {
  const p = sample(shift(decode(a)), 120), s = [0];
  for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return { p, s };
});
// The rail lines: thin cool strips, kept visible from orbit.
const railLines = (() => {
  let nv = 0;
  RAIL.forEach(d => { nv += d.p.length * 2; });
  const aC = new Float32Array(nv * 3), aN = new Float32Array(nv * 2), aSide = new Float32Array(nv), idx: number[] = [];
  let v = 0;
  RAIL.forEach(({ p }) => {
    const base = v;
    p.forEach((q, i) => {
      const [tx, tz] = tangent(p, i);
      for (const side of [-1, 1]) { aC[v * 3] = q[0]; aC[v * 3 + 2] = q[1]; aN[v * 2] = -tz; aN[v * 2 + 1] = tx; aSide[v] = side; v++; }
      if (i > 0) { const w = base + i * 2; idx.push(w - 2, w - 1, w, w - 1, w + 1, w); }
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(aC, 3));
  g.setAttribute('aN', new THREE.BufferAttribute(aN, 2));
  g.setAttribute('aSide', new THREE.BufferAttribute(aSide, 1));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { ...U, uRailC: { value: new THREE.Vector3(...linFit(0.75, 0.06, 170)) }, uRailK: { value: 0.03 } },
    vertexShader: /* glsl */`
      attribute vec2 aN; attribute float aSide;
      uniform float uPxK;
      varying float vA, vK;
      varying vec3 vW;
      void main() {
        float d = distance(cameraPosition, position), h = max(3.0, 0.9 * d * uPxK);
        vec3 w = position + vec3(aN.x, 0.0, aN.y) * aSide * h;
        w.y = 0.06;
        vA = aSide; vK = 3.0 / h; vW = w;
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      }`,
    fragmentShader: /* glsl */`
      ${COMMON}
      uniform vec3 uRailC;
      uniform float uRailK;
      varying float vA, vK;
      varying vec3 vW;
      void main() {
        float f = 1.0 - abs(vA);
        gl_FragColor = vec4(uRailC * f * f * uRailK * mix(1.0, 6.0, 1.0 - vK) * uBootK * fogT(vW), 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  m.frustumCulled = false;
  m.renderOrder = 1;
  return m;
})();
scene.add(railLines);

// Trains: one per 12 km of line; each can get stuck and gather minutes of delay.
interface Train { r: number; s: number; dir: number; v: number; delay: number; stuck: number; k: number; }
const TRAINS = (() => {
  const T: Train[] = [];
  RAIL.forEach((d, r) => {
    const L = d.s[d.s.length - 1];
    if (L < 4000) return;
    const n = Math.max(1, Math.round(L / 12000));
    for (let i = 0; i < n; i++) T.push({ r, s: Math.random() * L, dir: Math.random() < 0.5 ? 1 : -1, v: 30 + Math.random() * 14, delay: Math.floor(Math.random() ** 3 * 8), stuck: 0, k: 0 });
  });
  return T;
})();
const trA = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, TRAINS.length) * 4), 4).setUsage(THREE.DynamicDrawUsage);
const trB = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, TRAINS.length) * 4), 4).setUsage(THREE.DynamicDrawUsage);
function stepTrains(dt: number) {
  const A = trA.array, B = trB.array;
  TRAINS.forEach((t, i) => {
    const { p, s: S } = RAIL[t.r], n = S.length, L = S[n - 1];
    // A train sticks at a signal now and then; minutes pile up while it waits.
    if (t.stuck > 0) { t.stuck -= dt; t.delay += dt * 2.5; }
    else {
      // Hold-ups follow the traffic; a moving train claws back a little time.
      const vol = hourly(VOL, clock.h);
      if (Math.random() < dt * (0.0006 + 0.005 * vol * vol)) t.stuck = 3 + Math.random() * 6;
      t.delay = Math.max(0, t.delay - dt * 0.15);
      t.s += t.dir * t.v * dt * traffic;
      if (t.s > L || t.s < 0) { t.dir = -t.dir; t.s = Math.min(L, Math.max(0, t.s)); t.delay = Math.max(0, t.delay * 0.6 + Math.random() * 4); }
    }
    let k = t.k;
    while (k < n - 2 && S[k + 1] < t.s) k++;
    while (k > 0 && S[k] > t.s) k--;
    t.k = k;
    const a = p[k], b = p[k + 1], seg = (S[k + 1] - S[k]) || 1, f = Math.min(1, Math.max(0, (t.s - S[k]) / seg));
    A[i * 4] = a[0] + (b[0] - a[0]) * f; A[i * 4 + 1] = a[1] + (b[1] - a[1]) * f;
    A[i * 4 + 2] = ((b[0] - a[0]) / seg) * t.dir; A[i * 4 + 3] = ((b[1] - a[1]) / seg) * t.dir;
    B[i * 4] = t.delay; B[i * 4 + 1] = t.stuck > 0 ? 1 : 0;
  });
  trA.needsUpdate = trB.needsUpdate = true;
}
const trainMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uTrainK: { value: 1 }, uFar: { value: 1 }, uWin: { value: new THREE.Vector3(...linFit(0.93, 0.04, 220)) }, uLate: { value: new THREE.Vector3(...linFit(0.65, 0.22, 30)) } },
  vertexShader: /* glsl */`
    attribute vec4 aA, aB;
    uniform float uPxK;
    varying vec2 vQ;
    varying float vGain, vDelay, vStuck;
    varying vec3 vW;
    void main() {
      vec3 head = vec3(aA.x, 4.0, aA.y), t = vec3(aA.z, 0.0, aA.w);
      float mpp = distance(cameraPosition, head) * uPxK;
      float len = 160.0, L = max(len, 3.0 * mpp), wid = 3.2, w = max(wid, 1.8 * mpp);
      vGain = (wid * len) / (w * L);
      vec3 side = normalize(cross(t, normalize(cameraPosition - head)) + vec3(1e-4));
      vec3 p = head - t * (1.0 - position.x) * L + side * position.y * w * 0.5;
      vQ = position.xy; vDelay = aB.x; vStuck = aB.y; vW = p;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: /* glsl */`
    ${COMMON}
    uniform float uTrainK, uFar;
    uniform vec3 uWin, uLate;
    varying vec2 vQ;
    varying float vGain, vDelay, vStuck;
    varying vec3 vW;
    void main() {
      // Lit windows; late trains blush red; a stuck one blinks.
      float late = smoothstep(4.0, 20.0, vDelay);
      float blink = vStuck > 0.5 ? 0.35 + 0.65 * step(0.5, fract(uNow * 1.6)) : 1.0;
      vec3 c = mix(uWin, uLate * 1.6, late) * blink;
      float across = exp(-vQ.y * vQ.y * 2.5), ends = smoothstep(0.0, 0.06, vQ.x) * smoothstep(1.0, 0.94, vQ.x);
      float g = mix(pow(vGain, 0.6) * uFar, 1.0, step(0.999, vGain));
      gl_FragColor = vec4(c * across * ends * g * uTrainK * uBootK * fogT(vW), 1.0);
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
});
const trains = (() => {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aA', trA);
  g.setAttribute('aB', trB);
  g.instanceCount = TRAINS.length;
  const m = new THREE.Mesh(g, trainMat);
  m.frustumCulled = false;
  m.renderOrder = 3;
  return m;
})();
scene.add(trains);
stepTrains(0);

/* ---------- study ---------- */
// Rush opens a study of a typical weekday: a panel of charts, and circles on the map.
const study: { on: boolean; playing: boolean; curves: Float32Array[] | null; total: Float32Array | null } = { on: false, playing: true, curves: null, total: null };
const STEP_H = 0.25, N_STEP = 96;
const title = (n: string) => n.replace(/^(\S+) (.*)$/, (_, road, place) => `${road} ${place.toLowerCase().replace(/(^|[-\s])(\S)/g, (m: string, a: string, b: string) => a + b.toUpperCase())}`);
const hhmm = (h: number) => { const x = ((h % 24) + 24) % 24, a = Math.floor(x), b = Math.floor((x - a) * 60); return `${String(a).padStart(2, '0')}:${String(b).padStart(2, '0')}`; };
const fmt = (n: number, d = 0) => n.toLocaleString('en-GB', { maximumFractionDigits: d, minimumFractionDigits: d });
// The day's curves: total queue and each jam point, every 15 minutes from 04:00.
function dayCurves() {
  const keep = clock.h;
  study.total = new Float32Array(N_STEP + 1);
  study.curves = HOT.map(() => new Float32Array(N_STEP + 1));
  for (let i = 0; i <= N_STEP; i++) {
    clock.h = 4 + i * STEP_H;
    measureJams();
    study.total[i] = jamKm;
    jamBy.forEach((k, j) => { (study.curves as Float32Array[])[j][i] = k; });
  }
  clock.h = keep;
  measureJams();
}
const peakIn = (a: Float32Array, from: number, to: number): Pair => {
  let best = -1, at = from;
  for (let i = 0; i <= N_STEP; i++) { const h = 4 + i * STEP_H; if (h >= from && h < to && a[i] > best) { best = a[i]; at = h; } }
  return [at, best];
};

const panel = document.createElement('section');
panel.className = 'study';
panel.setAttribute('aria-label', 'A typical weekday');
panel.innerHTML = `
  <p class="lede"><span class="k">0</span> km of queues at <span class="t">04:00</span></p>
  <p class="dek">Belgium's motorways seize up twice a day.</p>
  <ol class="rank"></ol>
  <p class="rail"><span class="v">0</span>% of trains run five minutes late or more.</p>`;
markLayer.append(panel);
const strip = document.createElement('div');
strip.className = 'strip';
strip.innerHTML = `<svg class="chart" role="img" aria-label="Queue length over the day"></svg>
  <p class="cap"><button type="button" class="play">Pause</button><span>Drag along the line to scrub the hour.</span>
  <span>A model of a typical weekday, not live data. Roads and rail © OpenStreetMap contributors.</span></p>`;
markLayer.append(strip);
const svg = strip.querySelector('.chart') as SVGSVGElement, barsEl = panel.querySelector('.rank') as HTMLElement, playBtn = strip.querySelector('.play') as HTMLButtonElement;
const nowT = panel.querySelector('.t') as HTMLElement, nowK = panel.querySelector('.k') as HTMLElement, railV = panel.querySelector('.rail .v') as HTMLElement;
// Drags on the line stay out of the map's pan.
['pointerdown', 'wheel'].forEach(t => strip.addEventListener(t, e => e.stopPropagation(), { passive: true }));
playBtn.addEventListener('click', () => { study.playing = !study.playing; playBtn.textContent = study.playing ? 'Pause' : 'Play'; wake(); });

// Chart geometry, in the strip's own pixels: x is 04:00 to 04:00, y is 0 to 400 km.
const CX = [0, 1], CY = [8, 54];
const cx = (h: number) => CX[0] + ((h - 4) / 24) * (CX[1] - CX[0]);
const cy = (km: number) => CY[1] - (Math.min(km, 400) / 400) * (CY[1] - CY[0]);
let chartW = 0;
function buildChart() {
  const w = strip.clientWidth || 600;
  chartW = w; CX[1] = w;
  svg.setAttribute('viewBox', `0 0 ${w} 70`);
  const T = study.total as Float32Array;
  let line = '';
  for (let i = 0; i <= N_STEP; i++) line += `${i ? 'L' : 'M'}${cx(4 + i * STEP_H).toFixed(1)},${cy(T[i]).toFixed(1)}`;
  const ticks = [4, 6, 9, 12, 15, 18, 21, 24, 27].map(h => `<g class="tick"><line x1="${cx(h)}" x2="${cx(h)}" y1="${CY[1]}" y2="${CY[1] + 4}"/>`
    + `<text x="${cx(h)}" y="${CY[1] + 15}" text-anchor="${h === 4 ? 'start' : 'middle'}">${hhmm(h).slice(0, 2)}</text></g>`).join('');
  // Each peak gets a dot and a note.
  const notes = [peakIn(T, 4, 12), peakIn(T, 12, 28)].map(([h, km]) =>
    `<g class="note"><circle cx="${cx(h)}" cy="${cy(km)}" r="2.2"/><text x="${cx(h) + 6}" y="${cy(km) + 2}">${hhmm(h)}, ${fmt(km)} km</text></g>`).join('');
  svg.innerHTML = `<line class="base" x1="0" x2="${w}" y1="${CY[1]}" y2="${CY[1]}"/>${ticks}<path class="line" d="${line}"/>${notes}`
    + `<g class="cursor"><line y1="0" y2="${CY[1]}"/><circle r="3"/></g>`;
}
// Dragging across the chart sets the hour and pauses the day.
{
  let dragging = false;
  const scrub = (e: PointerEvent) => {
    const r = svg.getBoundingClientRect();
    clock.h = 4 + Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * 24;
    measureJams(); wake();
  };
  svg.addEventListener('pointerdown', e => {
    dragging = true; svg.setPointerCapture(e.pointerId);
    study.playing = false; playBtn.textContent = 'Play';
    scrub(e);
  });
  svg.addEventListener('pointermove', e => { if (dragging) scrub(e); });
  const stop = () => { dragging = false; };
  svg.addEventListener('pointerup', stop);
  svg.addEventListener('pointercancel', stop);
}

// Proportional circles on the map: area follows the queue; the top three carry a label.
const circles = HOT.map((h, j) => {
  const el = document.createElement('div');
  el.className = 'pc';
  el.innerHTML = `<i></i><span class="lbl"><b>${title(h.name)}</b> <em>0 km</em></span>`;
  markLayer.append(el);
  el.addEventListener('pointerenter', () => showTip(j));
  el.addEventListener('pointerleave', () => tip.classList.remove('on'));
  return { el, ring: el.querySelector('i') as HTMLElement, lbl: el.querySelector('.lbl') as HTMLElement, km: el.querySelector('em') as HTMLElement, v: new THREE.Vector3(h.x, 0, h.z), o: 0 };
});
// The hover readout: now, the day's peak, and the point's own day curve.
const tip = document.createElement('div');
tip.className = 'tip';
markLayer.append(tip);
function showTip(j: number) {
  const c = study.curves?.[j];
  if (!c) return;
  const [ph, pk] = peakIn(c, 4, 28);
  let d = '';
  for (let i = 0; i <= N_STEP; i++) d += `${i ? 'L' : 'M'}${(i / N_STEP) * 170},${(32 - (c[i] / Math.max(1, pk)) * 30).toFixed(1)}`;
  const x = ((clock.h - 4) / 24) * 170;
  tip.innerHTML = `<b>${title(HOT[j].name)}</b><span>${fmt(jamBy[j], 1)} km now; at worst ${fmt(pk, 1)} km, at ${hhmm(ph)}.</span>`
    + `<svg viewBox="0 0 170 34"><line x1="0" x2="170" y1="32" y2="32"/><path d="${d}"/><line x1="${x}" x2="${x}" y1="0" y2="32"/></svg>`;
  const r = circles[j].el.getBoundingClientRect(), sr = stage.getBoundingClientRect();
  tip.style.transform = `translate(${(r.left - sr.left + 14).toFixed(0)}px, ${(r.top - sr.top + 14).toFixed(0)}px)`;
  tip.classList.add('on');
}

// Trains late now, as a share of all trains.
const lateShare = () => (TRAINS.length ? TRAINS.filter(t => t.delay >= 5).length / TRAINS.length : 0);
function placeStudy(dt: number) {
  const show = study.on ? 1 : 0;
  if (study.on) {
    nowT.textContent = hhmm(clock.h);
    nowK.textContent = fmt(jamKm);
    if (strip.clientWidth && strip.clientWidth !== chartW) buildChart();
    const cur = svg.querySelector('.cursor');
    if (cur) {
      const i = Math.min(N_STEP, Math.max(0, Math.round((clock.h - 4) / STEP_H)));
      cur.setAttribute('transform', `translate(${cx(clock.h).toFixed(1)},0)`);
      (cur.querySelector('circle') as SVGCircleElement).setAttribute('cy', cy((study.total as Float32Array)[i]).toFixed(1));
    }
    const order = [...jamBy].map((k, j) => [k, j]).sort((a, b) => b[0] - a[0]).slice(0, 5).filter(([k]) => k >= 1);
    barsEl.innerHTML = order.map(([k, j]) => `<li><span>${title(HOT[j].name)}</span><span>${fmt(k, k < 10 ? 1 : 0)} km</span></li>`).join('');
    railV.textContent = fmt(lateShare() * 100);
  }
  // Circles show from overhead while the study is open.
  const top3 = [...jamBy].map((k, j) => [k, j]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]);
  circles.forEach((c, j) => {
    const km = jamBy[j];
    mv.copy(c.v).project(camera);
    let want = show * ss(0.3, 0.42, z) * ss(0.2, 1, km);
    if (mv.z > 1 || Math.abs(mv.x) > 1.05 || Math.abs(mv.y) > 1.05) want = 0;
    c.o += (want - c.o) * (1 - Math.exp(-dt * 4));
    const o = c.o < 0.01 ? 0 : c.o;
    c.el.style.opacity = o.toFixed(3);
    c.el.style.pointerEvents = o > 0.3 ? 'auto' : 'none';
    if (!o) return;
    const r = Math.min(56, 3 + Math.sqrt(km) * 5);
    c.el.style.transform = `translate(${((mv.x * 0.5 + 0.5) * size.w).toFixed(1)}px, ${((0.5 - mv.y * 0.5) * size.h).toFixed(1)}px)`;
    c.ring.style.width = c.ring.style.height = `${(r * 2).toFixed(1)}px`;
    c.lbl.style.left = `${(r + 10).toFixed(1)}px`;
    c.lbl.classList.toggle('on', top3.includes(j));
    c.km.textContent = `${fmt(km, km < 10 ? 1 : 0)} km`;
  });
}

/* ---------- camera path ---------- */
// The hero head the camera looks at, on the right-hand carriageway side.
const HEAD = HN.clone().multiplyScalar(HEAD_OFF).setY(HEAD_H);
// The start aims 45 m down the jammed carriageway, just above the road.
const AIM = HT.clone().multiplyScalar(45 * JAM.dir).addScaledVector(HN, JAM.side * sep * 0.3).setY(3);
// Look back along -T, turned 25 degrees toward the reserve.
// Look along the jam's travel, turned a little toward the reserve.
const yawFrom = (turn: number) => { const f = HT.clone().multiplyScalar(JAM.dir * Math.cos(turn)).addScaledVector(HN, -JAM.side * Math.sin(turn)); return Math.atan2(f.z, f.x); };
// Portrait hangs over the road, facing the overpass; the lamp row runs up the frame.
const YAW0 = yawFrom(0.12), YAW0P = yawFrom(0.05);
// The country's centre and its long axis, Ostend to Arlon.
const CENTRE = (() => { const [x, z] = geo(4.42, 50.66); return new THREE.Vector3(x, 0, z); })();
const AXIS = (() => { const [x0, z0] = geo(5.82, 49.68), [x1, z1] = geo(2.92, 51.21); return Math.atan2(z1 - z0, x1 - x0); })();
const D0 = 75;
let Dfar = 4.4e5, yawFar = -Math.PI / 2;
const PITCH: Pair[] = [[0, -0.3], [0.15, -0.42], [0.3, -0.6], [0.5, -0.88], [0.75, -1.1], [1, -1.22]];
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const table = (T: Pair[], z: number) => {
  for (let i = 1; i < T.length; i++) if (z <= T[i][0]) return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * ss(T[i - 1][0], T[i][0], z);
  return T[T.length - 1][1];
};
const angLerp = (a: number, b: number, t: number) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };
const look = { yaw: 0, pitch: 0 };
// Drag grabs the ground; pan shifts the view's target across the map.
const pan = new THREE.Vector3(), panTo = new THREE.Vector3();
const tgt = new THREE.Vector3();
// The share of the way from the hero spot to the country's centre.
const homeK = (zz: number) => { const d0 = camera.aspect < 0.8 ? D0 * 1.3 : D0; return Math.max(0, (d0 * Math.pow(Dfar / d0, zz) - d0) / (Dfar - d0)); };
function place(z: number) {
  const portrait = camera.aspect < 0.8;
  // Portrait stands a little further back to fit the road's length.
  const d0 = portrait ? D0 * 1.3 : D0;
  const D = d0 * Math.pow(Dfar / d0, z);
  // The target moves in step with the height, so the hero spot never jumps on screen.
  const pitch = table(PITCH, z) + look.pitch * (1 - z) - (portrait ? 0.08 * (1 - z) : 0);
  // The view turns north-up slowly over the whole climb.
  const yaw = angLerp(portrait ? YAW0P : YAW0, yawFar, ss(0.1, 0.95, z)) + look.yaw;
  tgt.lerpVectors(AIM, CENTRE, homeK(z)).add(pan);
  const f = new THREE.Vector3(Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw));
  camera.position.copy(tgt).addScaledVector(f, -D);
  camera.up.set(0, 1, 0);
  camera.lookAt(tgt);
  camera.near = Math.max(0.3, D * 0.03);
  camera.far = Math.max(60000, D * 5);
  camera.updateProjectionMatrix();
  return D;
}
// Fit the far shot to the border, in the camera's ground frame.
function fitFar() {
  const portrait = camera.aspect < 0.8;
  yawFar = portrait ? AXIS : -Math.PI / 2;
  const fx = Math.cos(yawFar), fz = Math.sin(yawFar);
  let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
  BORDER_M.forEach(([x, z]) => {
    const dx = x - CENTRE.x, dz = z - CENTRE.z, u = dx * fx + dz * fz, v = -dx * fz + dz * fx;
    u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
  });
  const tv = Math.tan((camera.fov * Math.PI) / 360);
  const hu = Math.max(Math.abs(u0), Math.abs(u1)) * Math.sin(1.22), hv = Math.max(Math.abs(v0), Math.abs(v1));
  Dfar = Math.max(hu / tv, hv / (tv * camera.aspect)) * (portrait ? 0.92 : 0.94);
}

/* ---------- post ---------- */
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
// Tilt-shift: a round disc blur grows away from a sharp band through the centre.
const tilt0 = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uPx: { value: new THREE.Vector2() }, uMax: { value: 6 }, uBand: { value: 0.1 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform vec2 uPx; uniform float uMax, uBand;
    varying vec2 vUv;
    ${FLASHGUARD}
    // The guard keeps broken light out of the bloom.
    vec4 tap(vec2 uv) { vec4 t = texture2D(tDiffuse, uv); return vec4(fgSafe(t.rgb), t.a); }
    void main() {
      float r = uMax * smoothstep(uBand, uBand + 0.42, abs(vUv.y - 0.5));
      // A clamp keeps hot cores from blowing the bloom into boxes.
      vec4 c = min(tap(vUv), vec4(5.0));
      if (r < 0.3) { gl_FragColor = c; return; }
      vec4 acc = c; float wsum = 1.0;
      // A Vogel spiral of 48 taps gives round bokeh; a per-pixel turn hides its pattern.
      float spin = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      for (int i = 1; i < 48; i++) {
        float fi = float(i), rr = sqrt((fi - 0.5) / 47.0), a = fi * 2.39996 + spin;
        acc += min(tap(vUv + vec2(cos(a), sin(a)) * rr * r * uPx), vec4(5.0));
        wsum += 1.0;
      }
      gl_FragColor = acc / wsum;
    }`,
});
composer.addPass(tilt0);
// A soft bloom: a 13-tap downsample chain, then tent upsamples.
// No coarse level is ever stretched, so glows stay round, never square.
class SoftBloom extends Pass {
  declare strength: number;
  declare radius: number;
  declare threshold: number;
  declare full: boolean;
  declare levels: number;
  declare down: THREE.WebGLRenderTarget[];
  declare up: THREE.WebGLRenderTarget[];
  declare size: Pair;
  declare downMat: THREE.ShaderMaterial;
  declare upMat: THREE.ShaderMaterial;
  declare mixMat: THREE.ShaderMaterial;
  declare quad: FullScreenQuad;
  constructor(levels = 7) {
    super();
    this.strength = 0.7; this.radius = 0.4; this.threshold = 0.8; this.full = true;
    this.levels = levels; this.down = []; this.up = []; this.size = [1, 1];
    const rt = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    for (let i = 0; i < levels; i++) { this.down.push(rt()); this.up.push(rt()); }
    const vs = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
    const tap13 = `
      vec3 s(vec2 o) { return texture2D(tSrc, vUv + o * uTexel).rgb; }
      vec3 down13() {
        vec3 a = s(vec2(-2, -2)), b = s(vec2(0, -2)), c = s(vec2(2, -2)), d = s(vec2(-2, 0)), e = s(vec2(0, 0));
        vec3 f = s(vec2(2, 0)), g = s(vec2(-2, 2)), h = s(vec2(0, 2)), i = s(vec2(2, 2));
        vec3 j = s(vec2(-1, -1)), k = s(vec2(1, -1)), l = s(vec2(-1, 1)), m = s(vec2(1, 1));
        return e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
      }`;
    this.downMat = new THREE.ShaderMaterial({
      uniforms: { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uFirst: { value: 0 }, uTh: { value: 0.8 } },
      vertexShader: vs,
      fragmentShader: `uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uFirst, uTh; varying vec2 vUv; ${tap13}
        void main() {
          vec3 c = down13();
          if (uFirst > 0.5) {
            // A soft knee keeps faint light out without a hard edge.
            float br = max(c.r, max(c.g, c.b)), knee = uTh * 0.5;
            float soft = clamp(br - uTh + knee, 0.0, 2.0 * knee);
            soft = soft * soft / (4.0 * knee + 1e-4);
            c *= max(soft, br - uTh) / max(br, 1e-4);
            c = min(c, vec3(20.0));
          }
          gl_FragColor = vec4(c, 1.0);
        }`,
      depthTest: false, depthWrite: false,
    });
    this.upMat = new THREE.ShaderMaterial({
      uniforms: { tSrc: { value: null }, tBase: { value: null }, uTexel: { value: new THREE.Vector2() }, uW: { value: 0.7 } },
      vertexShader: vs,
      fragmentShader: `uniform sampler2D tSrc, tBase; uniform vec2 uTexel; uniform float uW; varying vec2 vUv;
        vec3 s(vec2 o) { return texture2D(tSrc, vUv + o * uTexel).rgb; }
        void main() {
          // A 3 by 3 tent widens each level smoothly.
          vec3 t = s(vec2(-1, -1)) + 2.0 * s(vec2(0, -1)) + s(vec2(1, -1)) + 2.0 * s(vec2(-1, 0)) + 4.0 * s(vec2(0, 0))
            + 2.0 * s(vec2(1, 0)) + s(vec2(-1, 1)) + 2.0 * s(vec2(0, 1)) + s(vec2(1, 1));
          gl_FragColor = vec4(texture2D(tBase, vUv).rgb + t / 16.0 * uW, 1.0);
        }`,
      depthTest: false, depthWrite: false,
    });
    this.mixMat = new THREE.ShaderMaterial({
      uniforms: { tScene: { value: null }, tBloom: { value: null }, uK: { value: 0.7 } },
      vertexShader: vs,
      fragmentShader: `uniform sampler2D tScene, tBloom; uniform float uK; varying vec2 vUv;
        void main() { vec4 c = texture2D(tScene, vUv); gl_FragColor = vec4(c.rgb + texture2D(tBloom, vUv).rgb * uK, c.a); }`,
      depthTest: false, depthWrite: false,
    });
    this.quad = new FullScreenQuad(null as unknown as THREE.Material);
  }
  setSize(w: number, h: number) {
    this.size = [w, h];
    let cw = Math.max(1, Math.round(w / (this.full ? 1 : 2))), ch = Math.max(1, Math.round(h / (this.full ? 1 : 2)));
    for (let i = 0; i < this.levels; i++) {
      cw = Math.max(1, cw >> 1); ch = Math.max(1, ch >> 1);
      this.down[i].setSize(cw, ch); this.up[i].setSize(cw, ch);
    }
  }
  pass(renderer: THREE.WebGLRenderer, mat: THREE.Material, target: THREE.WebGLRenderTarget | null) { this.quad.material = mat; renderer.setRenderTarget(target); this.quad.render(renderer); }
  render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget) {
    const D = this.downMat.uniforms, Up = this.upMat.uniforms, n = this.levels;
    D.uTh.value = this.threshold;
    let src = readBuffer.texture, sw = this.size[0], sh = this.size[1];
    for (let i = 0; i < n; i++) {
      D.tSrc.value = src; D.uTexel.value.set(1 / sw, 1 / sh); D.uFirst.value = i === 0 ? 1 : 0;
      this.pass(renderer, this.downMat, this.down[i]);
      src = this.down[i].texture; sw = this.down[i].width; sh = this.down[i].height;
    }
    // Wider levels weigh by the radius; the smallest level seeds the climb.
    let top = this.down[n - 1];
    for (let i = n - 2; i >= 0; i--) {
      Up.tSrc.value = top.texture; Up.tBase.value = this.down[i].texture;
      Up.uTexel.value.set(1 / top.width, 1 / top.height); Up.uW.value = 0.35 + 0.65 * this.radius;
      this.pass(renderer, this.upMat, this.up[i]);
      top = this.up[i];
    }
    const M = this.mixMat.uniforms;
    M.tScene.value = readBuffer.texture; M.tBloom.value = top.texture; M.uK.value = this.strength / 2.5;
    this.pass(renderer, this.mixMat, this.renderToScreen ? null : writeBuffer);
  }
}
const bloom = new SoftBloom();
composer.addPass(bloom);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uSeed: { value: 0 }, uScan: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uSeed, uScan;
    varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 q = vUv - 0.5;
      c.rgb *= 1.0 - dot(q, q) * 0.9;
      float g = fract(sin(dot(vUv * 913.0 + uSeed, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      c.rgb += g * 0.004;
      // Tactical draws faint scanlines, like a briefing screen.
      c.rgb *= 1.0 - uScan * 0.12 * step(0.5, fract(gl_FragCoord.y * 0.25));
      gl_FragColor = c;
    }`,
});
composer.addPass(grade);
composer.addPass(new OutputPass());

/* ---------- air ---------- */
// Density per metre, scale height, sprite size, halo level, ribbon glow.
interface Air { d: number; h: number; size: number; halo: number; glow: number; wide: number; stars: number; }
const AIR: Record<string, Air> = {
  clear: { d: 0.00003, h: 500, size: 4, halo: 0.02, glow: 0.03, wide: 18, stars: 1 },
  haze: { d: 0.00016, h: 300, size: 7, halo: 0.1, glow: 0.07, wide: 28, stars: 0.4 },
  fog: { d: 0.0011, h: 90, size: 16, halo: 0.22, glow: 0.18, wide: 60, stars: 0 },
};
const air = { ...AIR.haze };
let airTo = AIR.haze;

/* ---------- state ---------- */
let glowK = ui.setting('glow')?.value ?? 0.6, bloomFull = (ui.setting('detail')?.value ?? 'full') === 'full';
let lastD = 1, z = ui.slider?.value ?? 1, zTo = z, tilt = ui.setting('tilt')?.value ?? 0.6;
const size = { w: 1, h: 1 };
let rung = 0;
function resize() {
  const r = stage.getBoundingClientRect();
  size.w = Math.max(1, Math.round(r.width)); size.h = Math.max(1, Math.round(r.height));
  const pr = pixelRatio(size.w, size.h, { maxDpr: 2, budget: 1.8e6, low: rung > 0 });
  renderer.setPixelRatio(pr);
  renderer.setSize(size.w, size.h, false);
  composer.setPixelRatio(pr);
  composer.setSize(size.w, size.h);
  // Full detail starts the bloom chain at screen size; Half starts it at half.
  bloom.full = bloomFull && rung < 2;
  bloom.setSize(size.w * pr, size.h * pr);
  camera.aspect = size.w / size.h;
  camera.fov = camera.aspect < 0.8 ? 58 : 40;
  U.uPxK.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / size.h;
  tilt0.uniforms.uPx.value.set(1 / size.w, 1 / size.h);
  fitFar();
  draw();
}

// Exposure by zoom: the country needs more than the close lamp.
const EXPO: Pair[] = [[0, 0.9], [0.3, 1.1], [0.6, 1.4], [1, 1.6]];
function draw() {
  const t = nowS();
  U.uNow.value = t;
  const D = place(z);
  if (z < 0.3) stepTrain(t);
  updateSound(t);
  // Air eases toward the chip.
  ribMat.uniforms.uHalf.value = 60 + air.wide * 2;
  ribMat.uniforms.uGlow.value = air.glow;
  ribMat.uniforms.uWide.value = air.wide;
  // Belgian roads are damp at night; fog soaks them.
  ribMat.uniforms.uWet.value = 0.45 + 0.55 * Math.min(1, air.d / 0.0011);
  sprMat.uniforms.uSize.value = air.size;
  sprMat.uniforms.uHaloI.value = air.halo;
  sprMat.uniforms.uCore.value = 0.35 / air.size;
  U.uFogD.value = air.d; U.uFogH.value = air.h;
  // The fog colour: night blue, lit orange where the air is thick.
  const lvl = U.uOn.value ? 1 - cutDark(U.uNow.value) : 0;
  const glow = Math.min(1, air.d / 0.0011) * (1 - z * 0.7) * lvl;
  // Sky glow over a lit country never goes fully dark.
  const sg = 0.012 * lvl + 0.06 * glow;
  const sun = U.uSun.value;
  const fb = look_.fog;
  U.uFogC.value.set(fb[0] + SOD[0] * sg * (1 - sun) + 0.05 * sun, fb[1] + SOD[1] * sg * (1 - sun) + 0.058 * sun, fb[2] + SOD[2] * sg * (1 - sun) + 0.07 * sun);
  sky.material.uniforms.uStars.value = air.stars;
  renderer.toneMappingExposure = table(EXPO, z);
  lastD = D;
  U.uHour.value = clock.h;
  // Daylight: dawn about 08:00, dusk about 17:00, in November.
  // The toy stays night; Rush runs the traffic clock only.
  U.uSun.value = 0;
  // The near heads follow the global switch.
  const st = jsLamp(t);
  refrMat.color.setRGB(...st.c).multiplyScalar(5 * st.l);
  lights.forEach(L => { L.color.setRGB(...st.c); L.intensity = LIGHT_I * st.l; });
  // From orbit thin lines would alias in a wide blur; the tilt eases off.
  // A smaller disc keeps the blur smooth; wide discs break into blocks.
  tilt0.uniforms.uMax.value = tilt * (6 + 4 * z) * (1 - 0.35 * ss(0.55, 1, z));
  // The bloom spreads wider and softer from orbit, so thin lines glow round.
  // Only true light sources bloom; a low radius keeps the coarse levels out.
  bloom.radius = 0.15 + 0.3 * ss(0.4, 1, z);
  bloom.strength = glowK * 1.4;
  // From altitude the arteries are dim, so the threshold drops to catch them.
  bloom.threshold = 0.6 - 0.4 * ss(0.3, 1, z);
  tilt0.uniforms.uBand.value = 0.06 + 0.08 * z;
  // From orbit the ribbons need a lift to read.
  // A phone draws the country smaller, so its strips need more lift.
  ribMat.uniforms.uFar.value = 1 + (camera.aspect < 0.8 ? 40 : 28) * ss(0.35, 1, z) + 12 * ss(0.9, 1, z);
  padMat.uniforms.uFar.value = 1 + 40 * ss(0.3, 0.9, z);
  // The border line shows only once the climb is high.
  // At boot the outline draws in bright, then settles as the roads light.
  const bt = boot.t0 === null ? 0 : t - boot.t0;
  borderLine.material.uniforms.uLine.value = (0.06 * ss(0.35, 0.85, z) + 0.12 * (1 - ss(3, 9, bt))) * ss(0, 1.4, bt);
  // Traffic lights up behind the lamps.
  // By day car lamps barely show; the map styles keep their traffic.
  // High views show only the lit arteries; Rush brings the traffic streaks in.
  carMat.uniforms.uBoot.value = ss(4, 9, bt) * (look_.cars ? 1 : 0) * (1 - 0.85 * U.uSun.value) * (1 - (1 - reveal) * ss(0.25, 0.7, z));
  U.uBootK.value = ss(1.4, 7, bt);
  U.uVol.value = hourly(VOL, clock.h);
  // From high up the strips carry the light; the sprites add nothing but work.
  sprites.visible = z < 0.72 && look_.sprites;
  pads.visible = look_.sprites;
  // Lamp tiles far past the view's depth are sub-pixel and fogged; skip them.
  if (sprites.visible) {
    const reach = Math.max(6000, D * 3);
    sprites.children.forEach(m => { const b = (m as THREE.Mesh).geometry.boundingSphere as THREE.Sphere; m.visible = camera.position.distanceTo(b.center) - b.radius < reach; });
  }
  // Streaks lengthen with altitude, like a longer exposure.
  carMat.uniforms.uExpo.value = 0.04 * Math.pow(500, z);
  carMat.uniforms.uSimT.value = simT;
  // From orbit the cars stay a faint shimmer; jams show as red brake light.
  carMat.uniforms.uFar.value = 1 + 14 * ss(0.35, 1, z);
  carMat.uniforms.uHeadK.value = 2.2 - 1.7 * ss(0.4, 1, z);
  carMat.uniforms.uHeadAt.value = 0.55 + 0.4 * ss(0.4, 1, z);
  ribMat.uniforms.uAm.value = hourly(AM, clock.h);
  ribMat.uniforms.uPm.value = hourly(PM, clock.h);
  // Jams show only while Rush runs.
  ribMat.uniforms.uJamK.value = ss(0.45, 0.85, z) * reveal;
  ribMat.uniforms.uRushK.value = reveal;
  placeMarks(frameDt);
  trainMat.uniforms.uFar.value = 1 + 10 * ss(0.35, 1, z);
  // Rail stays a faint hint under the roads.
  railLines.material.uniforms.uRailK.value = (0.006 + 0.01 * ss(0.4, 1, z)) * (1 + U.uSun.value);
  grade.uniforms.uSeed.value = (t * 7.31) % 1;
  sky.material.uniforms.uInvVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert();
  composer.render();
  if (flagGroup.visible) {
    renderer.autoClear = false; renderer.setRenderTarget(null);
    renderer.render(flagScene, camera);
    renderer.autoClear = true;
  }
}
// The JS twin of lampState, for the near heads.
function jsLamp(t: number) {
  const n = jsNight(t);
  if (!U.uRush.value) return n;
  const h = U.uHour.value;
  if (h > 8.1 && h < 16.9) return { c: n.c, l: n.l * (1 - ss(8.1, 8.16, h)) };
  if (h >= 16.9) { const w = U.uInstant.value ? 1 : ss(16.9, 17.6, h); return { c: n.c, l: n.l * (0.1 + 0.9 * w * w) }; }
  return n;
}
function jsNight(t: number) {
  if (!U.uOn.value) { const k = 1 - Math.min(1, Math.max(0, (t - U.uOffT.value) / 0.35)); return { c: SOD, l: k * k }; }
  // The hero lamp follows the blackout front too.
  let lv = 1;
  if (U.uCutT.value > 0) {
    const tc = t - U.uCutT.value - U.uCut.value.length() / U.uCutV.value;
    if (tc > 0) lv = tc > 0.45 ? 0 : (Math.sin(tc * 90) > 0 ? 1 - tc / 0.45 : 0);
  }
  const tt = t - U.uSwT.value - 0.3;
  if (tt < 0) return { c: PINK, l: 0 };
  const h = U.uHot.value, w = h + (1 - h) * (1 - (1 - Math.min(1, tt / 6)) ** 3);
  const mix = (a: Triple, b: Triple, f: number) => a.map((v, i) => v + (b[i] - v) * f) as Triple;
  const c = w < 0.45 ? mix(PINK, SALMON, ss(0, 0.45, w)) : mix(SALMON, SOD, ss(0.45, 0.9, w));
  return { c, l: (0.1 + 0.9 * w * w) * lv };
}

/* ---------- styles ---------- */
interface Style {
  lamp: Triple;
  pink?: Triple;
  salmon?: Triple;
  instant: number;
  sprites: boolean;
  cars: boolean;
  scan: number;
  rail?: Triple;
  fog: Triple;
  zen: Triple;
  line: [number, number, number, number];
  flag: string;
  glow: string;
}
// Each style swaps lamp colours, the ground, the flags and what draws.
const STYLES: Record<string, Style> = {
  sodium: { lamp: [0.72, 0.17, 62], pink: [0.5, 0.17, 12], salmon: [0.62, 0.15, 35], instant: 0, sprites: true, cars: true, scan: 0,
    fog: [0.005, 0.006, 0.012], zen: [0.12, 0.03, 262], line: [0.8, 0.04, 245, 1], flag: 'oklch(0.9 0.12 72)', glow: 'oklch(0.7 0.18 58 / 0.8)' },
  led: { lamp: [0.86, 0.03, 240], instant: 1, sprites: true, cars: true, scan: 0,
    fog: [0.006, 0.007, 0.013], zen: [0.12, 0.03, 255], line: [0.8, 0.04, 245, 1], flag: 'oklch(0.95 0.03 240)', glow: 'oklch(0.78 0.07 240 / 0.8)' },
  tactical: { lamp: [0.85, 0.13, 195], instant: 1, sprites: false, cars: true, scan: 1, rail: [0.85, 0.15, 85],
    fog: [0.002, 0.008, 0.01], zen: [0.1, 0.03, 210], line: [0.85, 0.13, 195, 2.5], flag: 'oklch(0.9 0.12 190)', glow: 'oklch(0.72 0.14 200 / 0.85)' },
  thermal: { lamp: [0.8, 0.17, 55], instant: 1, sprites: false, cars: false, scan: 0, rail: [0.7, 0.12, 290],
    fog: [0.006, 0.002, 0.01], zen: [0.08, 0.04, 310], line: [0.6, 0.2, 330, 1.6], flag: 'oklch(0.93 0.13 95)', glow: 'oklch(0.68 0.2 40 / 0.8)' },
};
let look_ = STYLES.sodium;
act.style = v => {
  look_ = STYLES[v] ?? STYLES.sodium;
  SOD = linFit(...look_.lamp) as Triple;
  PINK = look_.pink ? linFit(...look_.pink) as Triple : SOD;
  SALMON = look_.salmon ? linFit(...look_.salmon) as Triple : SOD;
  U.uSod.value.set(...SOD); U.uPink.value.set(...PINK); U.uSalmon.value.set(...SALMON);
  U.uInstant.value = look_.instant;
  U.uStyle.value = ['sodium', 'led', 'tactical', 'thermal'].indexOf(v) < 0 ? 0 : ['sodium', 'led', 'tactical', 'thermal'].indexOf(v);
  sky.material.uniforms.uZen.value.set(...linFit(...look_.zen));
  borderLine.material.uniforms.uLineC.value.set(...(linFit(...(look_.line.slice(0, 3) as Triple)) as Triple)).multiplyScalar(look_.line[3]);
  grade.uniforms.uScan.value = look_.scan;
  railLines.material.uniforms.uRailC.value.set(...(linFit(...(look_.rail ?? [0.75, 0.06, 170])) as Triple));
  markLayer.style.setProperty('--flag', look_.flag);
  // The city flags take the style's own colour.
  {
    const m = look_.flag.match(/oklch\(([\d.]+) ([\d.]+) ([\d.]+)/);
    if (m) { FLAG_C.setRGB(...(linFit(+m[1], +m[2], +m[3]) as Triple)); marks.forEach(k => { k.label.material.color.copy(FLAG_C); k.stem.material.color.copy(FLAG_C); }); }
  }
  markLayer.style.setProperty('--glow', look_.glow);
  try { localStorage.setItem('stimming.motorway.style', v); } catch {}
  wake(); draw();
};

/* ---------- blackout ---------- */
// A fault drops the grid; the dark runs out across the country, then Brussels relights it.
const cut = { on: false, dur: 0, timer: 0 };
const BXL = geo(4.352, 50.847);
const cutDark = (t: number) => (U.uCutT.value > 0 ? ss(0, cut.dur, t - U.uCutT.value) : 0);
act.cut = () => {
  if (cut.on || !U.uOn.value) return;
  const t = nowS();
  const lit = LAMPS.filter(l => inBelgium(l.x, l.z));
  const f = lit[Math.floor(Math.random() * lit.length)];
  U.uCut.value.set(f.x, f.z);
  U.uCutT.value = t;
  const far = Math.max(...BORDER_M.map(([x, z]) => Math.hypot(x - f.x, z - f.z)));
  cut.dur = far / U.uCutV.value + 1.2;
  cut.on = true;
  thump();
  // The country sits dark for a few seconds before the grid returns.
  cut.timer = setTimeout(relight, (cut.dur + 2.5) * 1000);
  busyUntil = performance.now() + (cut.dur + 22) * 1000;
  wake();
};
function relight() {
  clearTimeout(cut.timer);
  if (!cut.on) return;
  cut.on = false;
  const t = nowS();
  if (U.uOn.value) {
    // Lamps cooled while dark; they restrike salmon, not orange.
    U.uHot.value = Math.exp(-(t - U.uCutT.value) / 20);
    U.uRipV.value = 60000; U.uRip.value.set(...BXL);
    U.uSwT.value = t;
    strikeTicks();
  }
  U.uCutT.value = -100;
  wake();
}

/* ---------- sound ---------- */
// Three beds: the ballast buzz close up, road hiss, and wind at altitude.
const kit = audioKit({ gain: 0.5, noiseSeconds: 2 });
let beds: ReturnType<typeof makeBeds> | null = null;
function makeBeds(ac: AudioContext) {
  const loop = (type: BiquadFilterType, f: number, q: number) => {
    const src = ac.createBufferSource(); src.buffer = kit.noise; src.loop = true;
    const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = ac.createGain(); g.gain.value = 0;
    src.connect(fl).connect(g).connect(kit.out as GainNode); src.start();
    return g;
  };
  // Mains at 50 Hz gives a 100 Hz hum with odd harmonics.
  const buzz = ac.createGain(); buzz.gain.value = 0; buzz.connect(kit.out as GainNode);
  [[100, 1], [300, 0.4], [500, 0.18], [700, 0.08]].forEach(([f, a]) => {
    const o = ac.createOscillator(); o.frequency.value = f;
    const g = ac.createGain(); g.gain.value = a;
    o.connect(g).connect(buzz); o.start();
  });
  return { buzz, hiss: loop('bandpass', 900, 0.5), wind: loop('lowpass', 380, 0.7) };
}
function updateSound(t: number) {
  const ac = kit.live();
  if (!ac) return;
  beds ||= makeBeds(ac);
  const at = ac.currentTime, set = (g: GainNode, v: number) => g.gain.setTargetAtTime(v, at, 0.12);
  const near = 1 - ss(0, 0.28, z);
  set(beds.buzz, 0.05 * jsLamp(t).l * near);
  // Passing cars swell and fade the hiss.
  set(beds.hiss, 0.5 * traffic * (1 - ss(0.1, 0.45, z)) * (0.7 + 0.3 * Math.sin(t * 1.3) * Math.sin(t * 0.47)));
  set(beds.wind, 0.35 * ss(0.3, 1, z) * (0.6 + 0.4 * Math.sin(t * 0.31) ** 2));
}
// The ignitor ticks as a lamp strikes.
function strikeTicks(n = 4) {
  const ac = kit.live();
  if (!ac) return;
  for (let i = 0; i < n; i++) {
    const at = ac.currentTime + i * 0.06 + Math.random() * 0.03;
    const src = ac.createBufferSource(); src.buffer = kit.noise;
    const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500;
    const g = ac.createGain(); g.gain.setValueAtTime(0.5, at); g.gain.exponentialRampToValueAtTime(1e-4, at + 0.012);
    src.connect(hp).connect(g).connect(kit.out as GainNode); src.start(at, Math.random()); src.stop(at + 0.02);
  }
}
// The grid drops with a low thump.
function thump() {
  const ac = kit.live();
  if (!ac) return;
  const at = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.frequency.setValueAtTime(70, at); o.frequency.exponentialRampToValueAtTime(30, at + 0.6);
  g.gain.setValueAtTime(0.6, at); g.gain.exponentialRampToValueAtTime(1e-4, at + 0.8);
  o.connect(g).connect(kit.out as GainNode); o.start(at); o.stop(at + 0.85);
}

/* ---------- boot ---------- */
// The page opens on the dark outline; the network then strikes up from Brussels.
const boot: { t0: number | null } = { t0: null };
U.uOn.value = 1; U.uHot.value = 0; U.uSwT.value = 1e6;
// The opening holds on the signs, then pulls slowly out to the whole country.
const pull = { t0: -1, dur: 32, hold: 3.5 };
// Jam red and high traffic streaks show only while Rush runs, fading over about 3 s.
let reveal = 0;
const stopPull = () => { pull.t0 = -1; };
function bootUp() {
  boot.t0 = nowS();
  if (!QS.has('z') && !reduced()) pull.t0 = boot.t0;
  U.uSwT.value = boot.t0 + 1.4;
  U.uRipV.value = 60000;
  U.uRip.value.set(...geo(4.352, 50.847));
  busyUntil = performance.now() + 16000;
  wake();
}

/* ---------- frame loop ---------- */
let raf = 0, lastT = 0, visible = true, lastInput = performance.now(), busyUntil = 0, frameDt = 0.016, lastDraw = 0;
// Traffic drifts for 60 s after the last input, then eases to a stop over 2 s.
const awake = (now: number) => now - lastInput < 62000;
function tick(now: number) {
  raf = 0;
  const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016;
  lastT = now;
  let moving = false;
  try {
    if (pull.t0 >= 0) {
      const k = Math.min(1, Math.max(0, (nowS() - pull.t0 - pull.hold) / pull.dur));
      // A slow ease in and out; the camera never lurches.
      zTo = k * k * (3 - 2 * k);
      ui.slider?.set(zTo);
      moving = true;
      if (k >= 1) stopPull();
    }
    const revealTo = clock.day && pull.t0 < 0 ? 1 : 0;
    if (reveal !== revealTo) { reveal = reduced() ? revealTo : Math.min(1, Math.max(0, reveal + Math.sign(revealTo - reveal) * dt / 3)); moving = true; }
    if (Math.abs(zTo - z) > 1e-4) { z = reduced() ? zTo : z + (zTo - z) * (1 - Math.exp(-dt * 4)); moving = true; } else z = zTo;
    holdAnchor();
    for (const k of ['d', 'h', 'size', 'halo', 'glow', 'wide', 'stars'] as const) {
      const d = airTo[k] - air[k];
      if (Math.abs(d) > Math.abs(airTo[k]) * 1e-3) { air[k] += d * (1 - Math.exp(-dt * 2.5)); moving = true; } else air[k] = airTo[k];
    }
    traffic = 1 - ss(60000, 62000, now - lastInput);
    if (Math.abs(panTo.x - pan.x) + Math.abs(panTo.z - pan.z) > 0.01) { pan.lerp(panTo, reduced() ? 1 : 1 - Math.exp(-dt * 4)); moving = true; } else pan.copy(panTo);
    const lively = moving || press || now < busyUntil || clock.day;
    // Drifting traffic draws at 30 fps.
    if (!lively && now - lastDraw < 31) return;
    frameDt = lastDraw ? Math.min(0.1, (now - lastDraw) / 1000) : dt;
    lastDraw = now;
    // The study's day plays on a loop, or holds where it was scrubbed.
    if (clock.day) {
      if (study.playing) { clock.h += clock.rate * frameDt; if (clock.h >= 28) clock.h -= 24; }
      if (now - jamAt > 200) { jamAt = now; measureJams(); }
    }
    localFade = 1 - ss(0.22, 0.4, z);
    if (traffic > 0 || clock.day) { stepTraffic(frameDt, z > 0.5 ? 6 : z > 0.2 ? 3 : 2); if (atlas) stepTrains(frameDt); }
    draw();
    watch(now, lively);
  } finally {
    const t = performance.now();
    if (visible && !document.hidden && (moving || press || t < busyUntil || awake(t) || clock.day)) raf = requestAnimationFrame(tick);
    else { lastT = 0; kit.rest(); }
  }
}
function wake() {
  lastInput = performance.now();
  if (!raf && visible && !document.hidden) raf = requestAnimationFrame(tick);
}
/* Performance ladder: slow frames step quality down a rung, never back up. */
let watchFrom = 0, watchN = 0, watchSum = 0, prevDraw = 0;
function watch(now: number, lively: unknown) {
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
  if (!vis) { cancelAnimationFrame(raf); raf = 0; lastT = 0; return; }
  draw();
  wake();
});
new ResizeObserver(() => resize()).observe(stage);
// A new quality choice clears the slow-frame step.
onQuality(() => { rung = 0; watchFrom = 0; watchN = 0; watchSum = 0; prevDraw = 0; resize(); });
onReducedChange(() => wake());

/* ---------- input ---------- */
const setZoom = (v: number, fromSlider = false) => {
  stopPull();
  if (fromSlider) anchor = null;
  v = Math.min(1, Math.max(0, v));
  zTo = v;
  if (!fromSlider) ui.slider?.set(zTo);
  wake();
};
// The ground point under a client position, or null above the horizon.
const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ndc = new THREE.Vector2();
function groundAt(cx: number, cy: number) {
  const r = stage.getBoundingClientRect();
  ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.ray.intersectPlane(ground, new THREE.Vector3());
}
// Pan stays within reach of the country.
const PAN_BOX = (() => {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  BORDER_M.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); });
  return { x0: x0 - 40000, x1: x1 + 40000, z0: z0 - 40000, z1: z1 + 40000 };
})();
function clampPan(v: THREE.Vector3) {
  const base = new THREE.Vector3().lerpVectors(AIM, CENTRE, homeK(zTo));
  v.x = Math.min(PAN_BOX.x1, Math.max(PAN_BOX.x0, base.x + v.x)) - base.x;
  v.z = Math.min(PAN_BOX.z1, Math.max(PAN_BOX.z0, base.z + v.z)) - base.z;
  v.y = 0;
  return v;
}
// Zooming moves toward the pointer: the ground under it stays put every frame.
let anchor: { p: THREE.Vector3; cx: number; cy: number } | null = null;
function zoomAt(nz: number, cx: number, cy: number) {
  const p = groundAt(cx, cy);
  anchor = p && camera.position.distanceTo(p) < lastD * 6 ? { p, cx, cy } : null;
  setZoom(nz);
}
function holdAnchor() {
  if (!anchor) return;
  // Two passes settle the pan against the turning, climbing camera.
  for (let i = 0; i < 2; i++) {
    place(z);
    const q = groundAt(anchor.cx, anchor.cy);
    if (!q) break;
    pan.x += anchor.p.x - q.x; pan.z += anchor.p.z - q.z;
    clampPan(pan);
  }
  panTo.copy(pan);
  if (z === zTo) anchor = null;
}
stage.addEventListener('wheel', e => {
  e.preventDefault();
  const k = e.deltaMode === 1 ? 0.02 : 0.0006;
  zoomAt(zTo + e.deltaY * k, e.clientX, e.clientY);
}, { passive: false });
// A press turns into a drag after 8 px; two fingers pinch the zoom.
let press: { id: number; x: number; y: number; drag: boolean; hit: THREE.Vector3 | null; pan: THREE.Vector3 } | null = null;
const pts = new Map<number, Pair>();
let pinch: { d: number; z: number } | null = null;
stage.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  stopPull(); anchor = null;
  stage.setPointerCapture(e.pointerId);
  pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2) {
    const [a, b] = [...pts.values()];
    pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: zTo };
    press = null;
  } else press = { id: e.pointerId, x: e.clientX, y: e.clientY, drag: false, hit: groundAt(e.clientX, e.clientY), pan: pan.clone() };
  wake();
});
stage.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return;
  pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && pts.size >= 2) {
    const [a, b] = [...pts.values()];
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    zoomAt(pinch.z - Math.log(d / pinch.d) * 0.22, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    return;
  }
  if (!press || e.pointerId !== press.id) return;
  if (!press.drag && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) { press.drag = true; stage.classList.add('held'); }
  if (!press.drag) return;
  // Grab the ground: the point pressed follows the pointer.
  if (!press.hit) return;
  pan.copy(press.pan); place(z);
  const now = groundAt(e.clientX, e.clientY);
  if (!now) return;
  pan.copy(press.pan).add(press.hit).sub(now);
  clampPan(pan);
  panTo.copy(pan);
  wake();
});
const end = (e: PointerEvent) => {
  pts.delete(e.pointerId);
  if (pts.size < 2) pinch = null;
  if (press && e.pointerId === press.id) { press = null; stage.classList.remove('held'); }
  wake();
};
stage.addEventListener('pointerup', end);
stage.addEventListener('pointercancel', end);
stage.addEventListener('lostpointercapture', end);
stage.addEventListener('keydown', e => {
  if (e.key === '+' || e.key === '=' || e.key === 'ArrowUp') { setZoom(zTo + 0.05); e.preventDefault(); }
  if (e.key === '-' || e.key === 'ArrowDown') { setZoom(zTo - 0.05); e.preventDefault(); }
  // In the study, left and right step the hour by 15 minutes.
  if (study.on && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    study.playing = false; playBtn.textContent = 'Play';
    clock.h = Math.min(28, Math.max(4, clock.h + (e.key === 'ArrowRight' ? 0.25 : -0.25)));
    measureJams(); wake(); e.preventDefault();
  }
});

/* ---------- bar ---------- */
act.zoom = v => setZoom(v, true);
act.air = v => { airTo = AIR[v] ?? AIR.haze; wake(); };
act.tilt = v => { tilt = v; draw(); };
act.near = on => { land.material.uniforms.uNear.value = sky.material.uniforms.uNear.value = on ? 1 : 0; draw(); };
// Switch: all lamps die, or strike again in a ripple from the view centre.
act.sw = () => {
  const t = nowS();
  if (U.uOn.value) { U.uOn.value = 0; U.uOffT.value = t; busyUntil = performance.now() + 600; thump(); }
  else {
    // A lamp that went out moments ago is still hot and restrikes orange.
    U.uHot.value = Math.exp(-(t - U.uOffT.value) / 20);
    // Ripple speed grows with altitude, so the country lights in seconds.
    U.uRipV.value = Math.max(500, lastD * 0.25);
    U.uOn.value = 1; U.uSwT.value = t; U.uRip.value.set(tgt.x, tgt.z);
    strikeTicks();
    busyUntil = performance.now() + 1000 * (8 + 300000 / U.uRipV.value);
  }
  wake();
};
// Rush opens the study and plays a weekday from 04:00; pressed again, it closes.
function endDay() {
  clock.day = false; clock.h = 17.2; study.on = false;
  measureJams();
  U.uRush.value = 0;
  panel.classList.remove('on'); strip.classList.remove('on'); tip.classList.remove('on');
}
act.rush = () => {
  if (clock.day) { endDay(); wake(); return; }
  if (!study.curves) { dayCurves(); buildChart(); }
  clock.day = true; clock.h = 4; study.on = true; study.playing = true; playBtn.textContent = 'Pause';
  U.uRush.value = 0;
  measureJams();
  if (atlas) { panel.classList.add('on'); strip.classList.add('on'); buildChart(); }
  wake();
};
act.glow = v => { glowK = v; draw(); };
act.detail = v => { bloomFull = v === 'full'; resize(); };
act.atlas = on => {
  atlas = on; markLayer.hidden = !on; trains.visible = on;
  panel.classList.toggle('on', on && clock.day); strip.classList.toggle('on', on && clock.day);
  if (on && clock.day) buildChart();
  draw(); wake();
};
act.reset = () => {
  if (clock.day) endDay();
  relight();
  pan.set(0, 0, 0); panTo.set(0, 0, 0);
  ui.setting('air')?.set('haze'); airTo = AIR.haze;
  ui.setting('tilt')?.set(0.6); tilt = 0.6;
  ui.setting('glow')?.set(0.6); glowK = 0.6;
  ui.setting('detail')?.set('full'); bloomFull = true; resize();
  ui.setting('near')?.set(true); act.near(true);
  look.yaw = look.pitch = 0;
  if (!U.uOn.value) act.sw();
  setZoom(1);
};
act.air(ui.setting('air')?.value ?? 'haze');
// The style is remembered per viewer.
{
  let v = 'sodium';
  try { v = localStorage.getItem('stimming.motorway.style') || 'sodium'; } catch {}
  if (!STYLES[v]) v = 'sodium';
  ui.choice?.set(v);
  act.style(v);
}
Object.assign(air, airTo);
act.near(ui.setting('near')?.value ?? true);
act.atlas(ui.setting('atlas')?.value ?? false);

/* ---------- ready ---------- */
// The intro holds until shaders compile and the first frame draws.
resize();
renderer.compileAsync(scene, camera).then(() => {
  draw();
  canvas.classList.add('on');
  markReady();
  // The boot starts as the intro clears.
  setTimeout(bootUp, reduced() ? 0 : 1200);
}, () => { canvas.classList.add('on'); markReady(); bootUp(); });
