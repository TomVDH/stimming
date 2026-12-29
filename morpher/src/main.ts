import { initPage, whenVisible, reduced, onReducedChange, fitCanvas, oklchRgb, onQuality, pixelRatio, stage as mark, idle, pageReady } from '../../shared/stim.js';
mark('libs');
import { intro as playIntro } from '../../shared/intro.js';
import type * as Three from 'three';
import { drawing, SIZE, type Point } from './drawing.js';
// The intro holds until the page, its font and the first frame are in.
playIntro({ ready: pageReady() });

type Lch = [number, number, number];
type ThreeModule = typeof Three;
interface Uniforms {
  [name: string]: { value: unknown };
  uRes: { value: Three.Vector2 }; uVel: { value: Three.Vector2 }; uSq: { value: Three.Vector2 };
  uTime: { value: number }; uK: { value: number }; uTw: { value: number }; uLiquid: { value: number }; uBr: { value: number };
  uPip: { value: Three.Vector4 }; uPull: { value: Three.Vector4 }; uPC: { value: Three.Vector3 };
  uSA: { value: Three.Vector3 }; uSB: { value: Three.Vector3 };
  uW: { value: Three.Vector4[] }; uBl: { value: Three.Vector4[] }; uBc: { value: Three.Vector4[] };
  uN: { value: number };
  uSplit: { value: Three.Vector2 };
  uSketch: { value: Three.DataTexture };
}
interface Drop {
  id: number; x: number; y: number; vx: number; vy: number;
  r: number; s: number; sv: number; c: number[]; dying: boolean; eaten: boolean;
}
interface FitSize { w: number; h: number; W: number; H: number; dpr: number }

const stage = document.getElementById('stage')!, canvas = stage.querySelector('canvas')!;
const D2R = Math.PI / 180;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
let reduce = reduced();
// Seconds for one full hue turn, and the settled shape's frame timer.
const HUE_TURN = 60;
let driftTimer = 0;

/* ---------- colour: OKLCH in, OKLab out ---------- */
function lin(L: number, C: number, h: number) {
  const a = C * Math.cos(h * D2R), b = C * Math.sin(h * D2R);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
// Chroma shrinks until the colour fits sRGB; the result is OKLab.
function lab([L, C, h]: Lch): Lch {
  let c = lin(L, C, h);
  for (let i = 0; i < 24 && (Math.min(c[0], c[1], c[2]) < -1e-4 || Math.max(c[0], c[1], c[2]) > 1.0001); i++) c = lin(L, (C *= 0.9), h);
  const [r, g, b] = c.map(v => clamp(v));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/* ---------- shapes ---------- */
// The Shape choice offers twelve forms, each with a name and icon.
const PICK = [
  ['Circle', '<circle cx="8" cy="8" r="6"/>'],
  ['Triangle', '<path d="M8 2l6.5 11.5h-13z"/>'],
  ['Square', '<rect x="2.5" y="2.5" width="11" height="11" rx="2.5"/>'],
  ['Pentagon', '<path d="M8 2.1l5.99 4.35-2.29 7.05h-7.4l-2.29-7.05z"/>'],
  ['Hexagon', '<path d="M8 1.5l5.6 3.25v6.5L8 14.5l-5.6-3.25v-6.5z"/>'],
  ['Star', '<path d="M8 1.2l2 4.3 4.7.5-3.5 3.2 1 4.6L8 11.5l-4.2 2.3 1-4.6L1.3 6l4.7-.5z"/>'],
  ['Flower', '<path d="M5.6 3.85A2.4 2.4 0 1 1 10.4 3.85A2.4 2.4 0 1 1 12.79 8A2.4 2.4 0 1 1 10.4 12.15A2.4 2.4 0 1 1 5.6 12.15A2.4 2.4 0 1 1 3.21 8A2.4 2.4 0 1 1 5.6 3.85z"/>'],
  ['Heart', '<path d="M8 13.6C4.6 11.2 1.8 8.9 1.8 5.9A3.1 3.1 0 0 1 8 4.6a3.1 3.1 0 0 1 6.2 1.3c0 3-2.8 5.3-6.2 7.7z"/>'],
  ['Moon', '<path d="M10.6 2.4A6 6 0 1 0 13.6 11.1A4.8 4.8 0 0 1 10.6 2.4z"/>'],
  ['Cross', '<path d="M6.2 2.2h3.6v4h4v3.6h-4v4h-3.6v-4h-4v-3.6h4z"/>'],
  ['Ring', '<circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="2.6"/>'],
  ['Diamond', '<path d="M8 1.5l5 6.5-5 6.5-5-6.5z"/>'],
];
// Changing roams eight more forms that the Shape choice never shows.
// Gear, burst, clover, bean, bolt, drop, wobble, smiley.
const AUTO = [12, 13, 14, 15, 16, 17, 18, 19];
const NPICK = PICK.length, CUSTOM = NPICK + AUTO.length, NS = CUSTOM + 1;
// Each form's colours: the light end, then the deep end.
const PAL = ([
  [[0.86, 0.15, 266], [0.58, 0.22, 312]], // circle
  [[0.86, 0.16, 62], [0.6, 0.22, 22]], // triangle
  [[0.88, 0.14, 178], [0.6, 0.15, 196]], // square
  [[0.9, 0.17, 108], [0.66, 0.19, 142]], // pentagon
  [[0.85, 0.13, 245], [0.52, 0.22, 282]], // hexagon
  [[0.88, 0.16, 85], [0.62, 0.21, 40]], // star
  [[0.86, 0.15, 345], [0.6, 0.22, 10]], // flower
  [[0.84, 0.16, 15], [0.58, 0.23, 355]], // heart
  [[0.9, 0.12, 95], [0.6, 0.19, 290]], // moon
  [[0.84, 0.17, 150], [0.58, 0.18, 200]], // cross
  [[0.86, 0.15, 300], [0.58, 0.22, 255]], // ring
  [[0.88, 0.13, 210], [0.6, 0.2, 165]], // diamond
  [[0.86, 0.17, 70], [0.6, 0.2, 30]], // gear
  [[0.92, 0.17, 100], [0.68, 0.22, 50]], // burst
  [[0.86, 0.18, 145], [0.56, 0.17, 165]], // clover
  [[0.84, 0.15, 330], [0.56, 0.22, 300]], // bean
  [[0.92, 0.18, 105], [0.62, 0.2, 60]], // bolt
  [[0.86, 0.13, 220], [0.56, 0.19, 260]], // drop
  [[0.84, 0.18, 0], [0.58, 0.22, 320]], // wobble
  [[0.92, 0.18, 98], [0.7, 0.19, 70]], // smiley
  [[0.9, 0.14, 180], [0.62, 0.22, 295]], // drawing
] satisfies [Lch, Lch][]).map(([a, b]) => [lab(a), lab(b)]);
// Blobs take candy colours in turn; the pip wears the next one.
const CANDY = ([[0.74, 0.19, 28], [0.82, 0.17, 62], [0.9, 0.17, 102], [0.84, 0.16, 162], [0.78, 0.14, 232], [0.68, 0.2, 298], [0.78, 0.17, 350]] satisfies Lch[]).map(lab);

/* ---------- the bar ---------- */
// The Shape choice opens with Changing, then the twelve forms.
const SHAPES = [{ value: 'auto', label: 'Changing' }, ...PICK.map(([label, svg], i) => ({ value: String(i), label, icon: `<svg viewBox="0 0 16 16">${svg}</svg>` }))];
SHAPES.push({ value: String(CUSTOM), label: 'Drawing' });
// Liquid shades the field as 3D beads of liquid; Candy is the flat look.
let liquidOn = true;
function setLook(v: string) {
  liquidOn = v === 'liquid';
  if (U) U.uLiquid.value = liquidOn ? 1 : 0;
  wakeToy();
}
// Morpher is silent, so the shell hides the sound toggle.
const ui = initPage({ id: 'morpher', silent: true, bar: {
  choice: { label: 'Shape', display: 'stepper', value: 'auto', options: SHAPES, onPick: choose },
  slider: { label: 'Blend', min: 0.02, max: 0.3, step: 0.01, value: 0.14, onInput: v => { if (U) U.uK.value = v; wakeToy(); } },
  actions: [
    { verb: 'draw', label: 'Draw', key: 'D', onPress: () => drawMode(!drawingOn) },
    { verb: 'split', label: 'Split', key: 'P', onPress: toggleSplit },
    { verb: 'clear', key: 'C', onPress: clear },
  ],
  settings: [{ id: 'look', type: 'choice', label: 'Look', value: 'liquid', display: 'segments',
    options: [{ value: 'candy', label: 'Candy' }, { value: 'liquid', label: 'Liquid' }], onPick: setLook }],
  quality: true,
  keys: [['click', 'add a blob'], ['drag', 'throw a blob'], ['drag', 'stretch the shape'], ['arrows', 'move the aim']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['move', 'Move the aim'], ['click', 'Add a blob'], ['drag', 'Throw a blob'], ['drag', 'Stretch the shape or pull a blob free'],
    ['D', 'Draw a shape in one stroke. Close the loop to fill it.'], ['P', 'Split or merge the shape'],
    ['← → ↑ ↓', 'Move the aim'], ['shift ← → ↑ ↓', 'Move the aim in large steps'], ['space', 'Add a blob'], ['C', 'Clear blobs and drawing']],
} });
ui.action('clear').disabled = true;

/* ---------- the signed-distance shader ---------- */
const FRAG = /* glsl */ `
precision highp float;
uniform vec2 uRes, uVel, uSq;
uniform float uTime, uK, uTw, uLiquid, uBr;
uniform vec4 uPip, uPull;
uniform vec3 uPC, uSA, uSB;
uniform vec4 uW[6];
uniform vec2 uSplit;
uniform sampler2D uSketch;
uniform vec4 uBl[32], uBc[32];
uniform int uN;
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float dot2(vec2 v) { return dot(v, v); }
float sdSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0); return length(pa - ba * h); }
float sdCircle(vec2 p, float r) { return length(p) - r; }
float sdTri(vec2 p, float r) {
  const float k = 1.7320508;
  p.x = abs(p.x) - r; p.y = p.y + r / k;
  if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
  p.x -= clamp(p.x, -2.0 * r, 0.0);
  return -length(p) * sign(p.y);
}
float sdBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float sdPent(vec2 p, float r) {
  const vec3 k = vec3(0.809016994, 0.587785252, 0.726542528);
  p.x = abs(p.x);
  p -= 2.0 * min(dot(vec2(-k.x, k.y), p), 0.0) * vec2(-k.x, k.y);
  p -= 2.0 * min(dot(vec2(k.x, k.y), p), 0.0) * vec2(k.x, k.y);
  p -= vec2(clamp(p.x, -r * k.z, r * k.z), r);
  return length(p) * sign(p.y);
}
float sdHex(vec2 p, float r) {
  const vec3 k = vec3(-0.866025404, 0.5, 0.577350269);
  p = abs(p); p -= 2.0 * min(dot(k.xy, p), 0.0) * k.xy;
  p -= vec2(clamp(p.x, -k.z * r, k.z * r), r);
  return length(p) * sign(p.y);
}
float sdStar5(vec2 p, float r, float rf) {
  const vec2 k1 = vec2(0.809016994375, -0.587785252292);
  const vec2 k2 = vec2(-k1.x, k1.y);
  p.x = abs(p.x);
  p -= 2.0 * max(dot(k1, p), 0.0) * k1;
  p -= 2.0 * max(dot(k2, p), 0.0) * k2;
  p.x = abs(p.x); p.y -= r;
  vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
  float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}
// Six petal circles fused onto a centre disc: a true distance field, no seams.
float sdRose(vec2 p, float r) {
  float d = length(p) - r * 0.42;
  for (int k = 0; k < 6; k++) {
    float a = float(k) * 1.0471976;
    d = smin(d, length(p - r * 0.66 * vec2(sin(a), cos(a))) - r * 0.3, r * 0.22);
  }
  return d;
}
float sdHeart(vec2 p) {
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return sqrt(dot2(p - vec2(0.25, 0.75))) - 0.35355339;
  return sqrt(min(dot2(p - vec2(0.0, 1.0)), dot2(p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y);
}
float sdMoon(vec2 p, float d, float ra, float rb) {
  p.y = abs(p.y);
  float a = (ra * ra - rb * rb + d * d) / (2.0 * d);
  float b = sqrt(max(ra * ra - a * a, 0.0));
  if (d * (p.x * b - p.y * a) > d * d * max(b - p.y, 0.0)) return length(p - vec2(a, b));
  return max(length(p) - ra, -(length(p - vec2(d, 0.0)) - rb));
}
float sdCross(vec2 p, vec2 b) {
  p = abs(p); p = p.y > p.x ? p.yx : p.xy;
  vec2 q = p - b;
  float k = max(q.y, q.x);
  vec2 w = k > 0.0 ? q : vec2(b.y - p.x, -k);
  return sign(k) * length(max(w, 0.0));
}
float sdRhombus(vec2 p, vec2 b) {
  p = abs(p);
  float h = clamp((b.x * (b.x - 2.0 * p.x) - b.y * (b.y - 2.0 * p.y)) / dot(b, b), -1.0, 1.0);
  float d = length(p - 0.5 * b * vec2(1.0 - h, 1.0 + h));
  return d * sign(p.x * b.y + p.y * b.x - b.x * b.y);
}
// Ten teeth repeat round a body with a cut axle hole.
float sdGear(vec2 p) {
  p = rot(uTime * 0.5) * p;
  const float w = 0.62831853;
  float ai = floor(atan(p.y, p.x) / w + 0.5) * w;
  vec2 q = rot(-ai) * p;
  float d = min(length(p) - 0.235, sdBox(q - vec2(0.255, 0.0), vec2(0.06, 0.04), 0.015));
  return max(d, 0.07 - length(p));
}
// A twelve-ray sun that turns slowly.
float sdBurst(vec2 p) {
  p = rot(-uTime * 0.25) * p;
  const float an = 0.26179939, en = 0.62831853, r = 0.33;
  vec2 acs = vec2(cos(an), sin(an)), ecs = vec2(cos(en), sin(en));
  float bn = mod(atan(p.x, p.y), 2.0 * an) - an;
  p = length(p) * vec2(cos(bn), abs(sin(bn)));
  p -= r * acs;
  p += ecs * clamp(-dot(p, ecs), 0.0, r * acs.y / ecs.y);
  return length(p) * sign(p.x);
}
float sdClover(vec2 p) {
  vec2 q = rot(0.7853982) * (p - vec2(0.0, 0.04));
  float d = length(q) - 0.1;
  d = smin(d, length(q - vec2(0.15, 0.0)) - 0.14, 0.05);
  d = smin(d, length(q + vec2(0.15, 0.0)) - 0.14, 0.05);
  d = smin(d, length(q - vec2(0.0, 0.15)) - 0.14, 0.05);
  d = smin(d, length(q + vec2(0.0, 0.15)) - 0.14, 0.05);
  return smin(d, sdSeg(p, vec2(0.0, -0.1), vec2(0.07, -0.36)) - 0.024, 0.03);
}
// Two fused discs with a soft bite from the top.
float sdBean(vec2 p) {
  p = rot(-0.35) * p;
  float d = smin(length(p - vec2(-0.12, 0.0)) - 0.17, length(p - vec2(0.13, 0.0)) - 0.15, 0.12);
  return -smin(-d, length(p - vec2(0.0, 0.27)) - 0.12, 0.06);
}
const vec2 BOLT[7] = vec2[7](vec2(0.03, 0.37), vec2(0.17, 0.37), vec2(0.05, 0.08), vec2(0.17, 0.08), vec2(-0.1, -0.38), vec2(-0.02, -0.05), vec2(-0.14, -0.05));
float sdBolt(vec2 p) {
  float d = dot2(p - BOLT[0]), s = 1.0;
  for (int i = 0; i < 7; i++) {
    int j = i == 0 ? 6 : i - 1;
    vec2 e = BOLT[j] - BOLT[i], w = p - BOLT[i];
    vec2 b = w - e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0);
    d = min(d, dot(b, b));
    bvec3 c = bvec3(p.y >= BOLT[i].y, p.y < BOLT[j].y, e.x * w.y > e.y * w.x);
    if (all(c) || all(not(c))) s = -s;
  }
  return s * sqrt(d);
}
float sdDrop(vec2 p) {
  const float r1 = 0.2, r2 = 0.03, h = 0.34;
  p.x = abs(p.x);
  float b = (r1 - r2) / h, a = sqrt(1.0 - b * b), k = dot(p, vec2(-b, a));
  if (k < 0.0) return length(p) - r1;
  if (k > a * h) return length(p - vec2(0.0, h)) - r2;
  return dot(p, vec2(a, b)) - r1;
}
// Three travelling ripples bend the rim.
float sdWobble(vec2 p) {
  float a = atan(p.y, p.x);
  float rr = 0.27 + 0.035 * sin(3.0 * a + uTime * 1.7) + 0.022 * sin(5.0 * a - uTime * 2.3) + 0.012 * sin(7.0 * a + uTime * 3.1);
  return (length(p) - rr) * 0.8;
}
// A disc with cut eyes and smile; the eyes blink.
float sdSmiley(vec2 p) {
  float open = clamp(abs(fract(uTime * 0.3) - 0.5) * 30.0 - 0.4, 0.0, 1.0);
  vec2 e = vec2(abs(p.x) - 0.1, p.y - 0.085);
  float eye = sdSeg(e, vec2(0.0, -0.035 * open), vec2(0.0, 0.035 * open)) - 0.036 * (0.45 + 0.55 * open);
  vec2 m = vec2(abs(p.x), 0.02 - p.y);
  const vec2 sc = vec2(0.8, 0.6);
  float mouth = (sc.y * m.x > sc.x * m.y ? length(m - sc * 0.15) : abs(length(m) - 0.15)) - 0.03;
  return max(length(p) - 0.3, -min(eye, mouth));
}
// The field sums every form that has a live weight.
#define ADD(w, e) if ((w) != 0.0) d += (w) * (e);
float field(vec2 p) {
  float d = 0.0;
  ADD(uW[0].x, sdCircle(p, 0.3))
  ADD(uW[0].y, sdTri(p + vec2(0.0, 0.045), 0.29) - 0.045)
  ADD(uW[0].z, sdBox(p, vec2(0.27), 0.07))
  ADD(uW[0].w, sdPent(vec2(p.x, -p.y - 0.03), 0.25) - 0.03)
  ADD(uW[1].x, sdHex(p, 0.27) - 0.035)
  ADD(uW[1].y, sdStar5(p + vec2(0.0, 0.02), 0.34, 0.5) - 0.022)
  ADD(uW[1].z, sdRose(p, 0.34))
  ADD(uW[1].w, sdHeart((p + vec2(0.0, 0.3)) / 0.54) * 0.54 - 0.012)
  ADD(uW[2].x, sdMoon(rot(-0.6) * p - vec2(0.1, 0.0), 0.17, 0.31, 0.26) - 0.008)
  ADD(uW[2].y, sdCross(p, vec2(0.29, 0.1)) - 0.03)
  ADD(uW[2].z, abs(length(p) - 0.21) - 0.09)
  ADD(uW[2].w, sdRhombus(p, vec2(0.25, 0.36)) - 0.025)
  ADD(uW[3].x, sdGear(p))
  ADD(uW[3].y, sdBurst(p) - 0.008)
  ADD(uW[3].z, sdClover(p))
  ADD(uW[3].w, sdBean(p))
  ADD(uW[4].x, sdBolt(p / 0.9) * 0.9 - 0.012)
  ADD(uW[4].y, sdDrop(p + vec2(0.0, 0.08)) - 0.006)
  ADD(uW[4].z, sdWobble(p))
  ADD(uW[4].w, sdSmiley(p))
  if (uW[5].x != 0.0) {
    vec2 uv = clamp(p, -0.5, 0.5);
    vec2 bytes = texture2D(uSketch, uv + 0.5).rg * 255.0;
    d += uW[5].x * ((dot(bytes, vec2(256.0, 1.0)) - 32768.0) / 32767.0 + length(p - uv));
  }
  return d;
}
vec3 toLin(vec3 lab) {
  vec3 l = mat3(1.0, 1.0, 1.0, 0.3963377774, -0.1055613458, -0.0894841775, 0.2158037573, -0.0638541728, -1.2914855480) * lab;
  l = l * l * l;
  return mat3(4.0767416621, -1.2684380046, -0.0041960863, -3.3077115913, 2.6097574011, -0.7034186147, 0.2309699292, -0.3413193965, 1.7076147010) * l;
}
// The whole panel's distance; cB is the blob colour, h the shape's share.
float scene(vec2 p, out vec3 cB, out float h) {
  // A grab pulls a narrow band of the field toward the pointer.
  // The band lengthens with the pull, so the warp never folds.
  vec2 pw = p;
  float pl = length(uPull.xy);
  if (pl > 1e-4) {
    vec2 u = uPull.xy / pl, r = p - uPull.zw;
    float ra = dot(r, u) / max(0.15, pl * 0.95), rp = dot(r, vec2(-u.y, u.x)) / 0.12;
    pw -= uPull.xy * exp(-ra * ra - rp * rp);
  }
  // The shape twists mid-morph and squashes like jelly.
  // Between morphs the form breathes and slowly writhes.
  float br = 1.0 + uBr * (0.035 * sin(uTime * 0.9) + 0.015 * sin(uTime * 2.3 + 1.0));
  vec2 q = rot(uTw + uBr * 0.07 * sin(uTime * 0.37)) * pw / (uSq * br);
  q += uBr * 0.018 * vec2(sin(q.y * 7.0 + uTime * 0.8), sin(q.x * 6.0 - uTime * 0.7));
  float split = length(uSplit);
  float scale = 1.0 - 0.48 * split;
  float dS = field((q - 0.26 * uSplit) / scale);
  if (split > 0.0) {
    dS = smin(dS, field((q + 0.26 * uSplit) / scale), 0.12 * split);
  }
  dS *= scale * min(uSq.x, uSq.y) * br;
  // The pip stretches toward its spring tail; blobs and trail fuse with it.
  float kb = uK * 0.7;
  float dB = mix(10.0, sdSeg(p, uPip.xy, uPip.xy - uVel) - uPip.z, uPip.w);
  cB = uPC;
  for (int k = 0; k < 32; k++) {
    if (k >= uN) break;
    vec4 b = uBl[k], c = uBc[k];
    // Each blob is a capsule stretched back along its flight.
    float db = sdSeg(p, b.xy, b.xy + b.zw) - c.w;
    float hb = clamp(0.5 + 0.5 * (dB - db) / kb, 0.0, 1.0);
    dB = mix(dB, db, hb) - kb * hb * (1.0 - hb);
    cB = mix(cB, c.xyz, hb);
  }
  // h is the shape's share of each pixel; colour blends with the same weight.
  h = clamp(0.5 + 0.5 * (dB - dS) / uK, 0.0, 1.0);
  return mix(dB, dS, h) - uK * h * (1.0 - h);
}
// Liquid stands on the panel as a bead: a quarter circle of radius LR at the rim.
const float LR = 0.22;
float lh(float d) { float q = clamp(d, -LR, 0.0); return 0.82 * sqrt(max(-q * (2.0 * LR + q), 0.0)); }
// Liquid: the field becomes a 3D bead of glossy coloured liquid.
vec4 liquid(vec2 p, float px, float d, vec3 lab) {
  vec3 c0;
  float h0;
  // A soft key from the upper left keeps the mass round.
  const vec3 L = vec3(-0.5, 0.56, 0.8);
  float z = lh(d);
  float fw = clamp(length(vec2(dFdx(d), dFdy(d))), 0.5 * px, 2.0 * px);
  float a = clamp(0.5 - d / fw, 0.0, 1.0);
  vec3 alb = toLin(vec3(lab.x * 0.9, lab.yz * 1.15));
  // The goo lights the panel round it with its own colour.
  float gw = exp(-max(d, 0.0) * 15.0) * 0.34 * (1.0 - a);
  vec3 glc = pow(clamp(alb * 1.2, 0.0, 1.0), vec3(1.0 / 2.2));
  if (a <= 0.0) return vec4(glc * gw, gw);
  // Central differences of the height give the normal.
  // The stencil widens inside the bead, so medial ridges round off like surface tension.
  float e = mix(1.5 * px, 0.06, smoothstep(0.02, 0.22, z));
  vec2 gz = vec2(lh(scene(p + vec2(e, 0.0), c0, h0)) - lh(scene(p - vec2(e, 0.0), c0, h0)), lh(scene(p + vec2(0.0, e), c0, h0)) - lh(scene(p - vec2(0.0, e), c0, h0))) / (2.0 * e);
  // Slow ripples keep the surface alive.
  vec2 rip = 0.02 * vec2(sin(p.y * 19.0 + uTime * 1.1) + sin((p.x + p.y) * 13.0 - uTime * 0.7), cos(p.x * 17.0 - uTime * 0.9) + sin((p.x - p.y) * 11.0 + uTime * 0.6));
  vec3 n = normalize(vec3(-clamp(gz, -9.0, 9.0) + rip, 1.0));
  vec3 v = vec3(0.0, 0.0, 1.0), l = normalize(L);
  float nv = max(n.z, 0.0);
  // Light comes from inside: thick parts glow brighter and hotter.
  float th = z / (0.82 * LR);
  vec3 col = alb * (0.5 + 1.1 * th) + alb * alb * 0.6 * th * th;
  // A soft wrapped key shades the mass only a little.
  col *= 0.7 + 0.3 * clamp((dot(n, l) + 0.6) / 1.6, 0.0, 1.0);
  // Thin edges scatter light, so the rim glows pale.
  col += alb * 0.55 * pow(1.0 - nv, 2.0);
  // A very broad, dim sheen; no glints or mirrored lights.
  vec3 hk = normalize(l + v);
  col += vec3(1.0, 0.97, 0.9) * pow(max(dot(n, hk), 0.0), 6.0) * 0.07;
  // ACES filmic tone curve, then gamma.
  col = col * (2.51 * col + 0.03) / (col * (2.43 * col + 0.59) + 0.14);
  vec3 outc = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
  // Thin edges are translucent.
  float op = a * mix(0.7, 1.0, smoothstep(0.0, 0.06, z));
  return vec4(outc * op + glc * gw, op + gw);
}
// Colours arrive in OKLab, converted once on the CPU.
void main() {
  float px = 1.0 / min(uRes.x, uRes.y);
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) * px;
  vec3 cB;
  float h;
  float d = scene(p, cB, h);
  if (uLiquid > 0.5) {
    if (d > 0.4) { gl_FragColor = vec4(0.0); return; }
    vec2 dir = vec2(cos(uTime * 0.4), sin(uTime * 0.4));
    float t = clamp(dot(p, dir) * 1.3 + 0.5, 0.0, 1.0);
    gl_FragColor = liquid(p, px, d, mix(cB, mix(uSA, uSB, t), h));
    return;
  }
  // The edge resolves within one device pixel.
  vec2 gd = vec2(dFdx(d), dFdy(d));
  float fw = clamp(length(gd), 0.5 * px, 2.0 * px);
  float a = clamp(0.5 - d / fw, 0.0, 1.0);
  // A soft glow halo spreads just past the edge.
  float g = exp(-max(d, 0.0) * 16.0) * 0.32 * (1.0 - a);
  if (a + g <= 0.002) { gl_FragColor = vec4(0.0); return; }
  vec2 dir = vec2(cos(uTime * 0.4), sin(uTime * 0.4));
  float t = clamp(dot(p, dir) * 1.3 + 0.5, 0.0, 1.0);
  vec3 lab = mix(cB + vec3(0.08 * (0.5 - t), 0.0, 0.0), mix(uSA, uSB, t), h);
  vec3 col = toLin(lab);
  // A soft highlight sits upper left.
  col += 0.2 * exp(-length(p - vec2(-0.16, 0.2)) * 5.0);
  // The lit rim brightens toward the upper left.
  vec2 n = normalize(gd + 1e-6);
  col += 0.5 * smoothstep(0.022, 0.0, -d) * max(0.0, dot(n, vec2(-0.7071, 0.7071)));
  float alpha = a + g;
  vec3 outc = pow(clamp((col * a + toLin(lab) * g) / max(alpha, 1e-4), 0.0, 1.0), vec3(1.0 / 2.2));
  gl_FragColor = vec4(outc * alpha, alpha);
}`;

/* ---------- state ---------- */
const PIP = 0.065, TRAIL = 6, MAXN = 32, MAXB = 24, HOLD = 15;
// Morph weights ride a slightly bouncy spring: rate and damping ratio.
// Changing morphs at the slower rate.
const OM = 8, OM_AUTO = 1.8, ZETA = 0.62;
let THREE: ThreeModule | null = null, renderer: Three.WebGLRenderer | null = null, scene: Three.Scene | null = null, cam: Three.OrthographicCamera | null = null;
let U: Uniforms | null = null, bl: Three.Vector4[] | null = null, bc: Three.Vector4[] | null = null, uw: Three.Vector4[] | null = null;
interface Press extends Point { id: number; grab: boolean; held?: Drop }
let ready = false, auto = true, down: Press | null = null, rect: DOMRect | null = null, kbd = false;
let divided = false, split = 0, drawingOn = false, hasSketch = false;
const stroke: Point[] = [];
const ink = document.createElement('canvas');
ink.setAttribute('aria-hidden', 'true');
ink.style.cssText = 'pointer-events:none;transition:none';
stage.append(ink);
let breath = 0, clock = 0, nextId = 1, lowDpr = false, slow = 0, nextC = 0;
// tgt: the form the weights seek.
let tgt = 0, twSign = 1, autoT = 2.4, bag: number[] = [];
const W = new Float64Array(NS), V = new Float64Array(NS);
W[0] = 1;
// Reduced motion starts on the circle, picked, with no roaming.
if (reduce) {
  auto = false;
  if (!ui.choice) throw new Error('Shape choice is not initialized');
  ui.choice.set('0');
}
// The jelly spring squashes the shape on each change and each gulp.
const jel = { s: 0, v: 0 };
const ptr = { x: 0, y: 0, vx: 0, vy: 0, t: 0, on: false, w: 0 };
const tail = { x: 0, y: 0, vx: 0, vy: 0 };
// A press on the shape grabs it at (x, y); the pull springs toward the pointer.
const GRAB_R = 0.3, PULL_MAX = 0.42;
const grab = { x: 0, y: 0, on: false };
const pull = { x: 0, y: 0, vx: 0, vy: 0 };
const chain = Array.from({ length: 8 }, () => ({ x: 0, y: 0 }));
const drops: Drop[] = [];
// Pairs of blobs that touch; each new touch makes both blobs boing.
const touching = new Set<number>();
// The stage's shorter side is one unit; half() gives its half-width and half-height in units.
function half() {
  const w = U ? U.uRes.value.x : stage.clientWidth, h = U ? U.uRes.value.y : stage.clientHeight, u = Math.max(1, Math.min(w, h));
  return [w / u / 2, h / u / 2];
}
function kick(v: number) {
  if (!reduce) jel.v = clamp(jel.v + v, -2.2, 2.2);
}
function setTarget(i: number) {
  if (i === tgt) return;
  tgt = i;
  twSign = -twSign;
  kick(0.9);
  wakeToy();
}
// Changing draws forms from a shuffled bag, without back-to-back repeats.
function nextAuto(): number {
  if (!bag.length) {
    bag = AUTO.slice();
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    if (bag[bag.length - 1] === tgt) bag.reverse();
  }
  const next = bag.pop();
  if (next === undefined) throw new Error('Shape bag is empty');
  return next;
}

/* ---------- controls ---------- */
// A picked form holds; Changing roams the hidden forms.
// Under reduced motion, Changing morphs once to a roaming form and rests.
function choose(v: string) {
  drawMode(false);
  if (+v === CUSTOM && !hasSketch) {
    ui.choice?.set(auto ? 'auto' : String(tgt));
    drawMode(true);
    return;
  }
  auto = v === 'auto';
  if (!auto) setTarget(+v);
  else if (reduce) setTarget(nextAuto());
  else autoT = 0.25;
  wakeToy();
}
function toggleSplit() {
  divided = !divided;
  ui.action('split').label = divided ? 'Merge' : 'Split';
  kick(0.65);
  wakeToy();
}
function drawMode(on: boolean) {
  drawingOn = on;
  stroke.length = 0;
  ink.classList.toggle('on', on);
  canvas.style.opacity = on ? '0.25' : '';
  stage.style.cursor = on ? 'crosshair' : '';
  ui.action('draw').label = on ? 'Cancel' : 'Draw';
  if (on) {
    const r = stage.getBoundingClientRect();
    ink.width = r.width * Math.min(devicePixelRatio, 2);
    ink.height = r.height * Math.min(devicePixelRatio, 2);
  }
  down = null;
  grab.on = ptr.on = false;
  wakeToy();
}
function addPoint() {
  const c = ink.getContext('2d'), last = stroke[stroke.length - 1];
  if (!c || (last && Math.hypot(last.x - ptr.x, last.y - ptr.y) < 0.003)) return;
  const scale = Math.min(ink.width, ink.height);
  c.setTransform(scale, 0, 0, -scale, ink.width / 2, ink.height / 2);
  c.lineWidth = 0.014;
  c.lineCap = 'round';
  c.strokeStyle = '#a1ffed';
  c.beginPath();
  c.moveTo(last?.x ?? ptr.x, last?.y ?? ptr.y);
  c.lineTo(ptr.x, ptr.y);
  c.stroke();
  stroke.push({ x: ptr.x, y: ptr.y });
}
function finishDrawing() {
  const bytes = drawing(stroke);
  if (!bytes || !U) { drawMode(true); return; }
  const texture = U.uSketch.value;
  texture.image.data!.set(bytes);
  texture.needsUpdate = true;
  hasSketch = true;
  drawMode(false);
  ui.choice?.set(String(CUSTOM));
  auto = false;
  setTarget(CUSTOM);
  showClear();
}
let clearOn = false;
function showClear() {
  const on = drops.length > 0 || hasSketch;
  if (on !== clearOn) { clearOn = on; ui.action('clear').disabled = !on; }
}
function clear() {
  drawMode(false);
  if (tgt === CUSTOM) { ui.choice?.set('0'); setTarget(0); }
  hasSketch = false;
  drops.length = 0;
  touching.clear();
  showClear();
  wakeToy();
}
onReducedChange((v: boolean) => {
  reduce = v;
  wakeToy();
  drawFig();
  wake();
});

/* ---------- input: the pip follows the pointer ---------- */
// A scroll under a still cursor may skip pointerleave, so the pip hides until the next move.
addEventListener('scroll', () => { rect = null; if (!down && !kbd) { ptr.on = false; wakeToy(); } }, { passive: true });
// The head sits on the pointer; speed comes from event timestamps, not frames.
function track(e: PointerEvent) {
  const r = rect || (rect = stage.getBoundingClientRect());
  const u = Math.min(r.width, r.height), x = (e.clientX - r.left - r.width / 2) / u, y = (r.height / 2 - (e.clientY - r.top)) / u;
  const dt = (e.timeStamp - ptr.t) / 1000;
  if (!ptr.on) {
    // A fresh entry snaps the tail and trail to the pointer.
    tail.x = x; tail.y = y; tail.vx = tail.vy = 0;
    chain.forEach(c => { c.x = x; c.y = y; });
    ptr.vx = ptr.vy = 0;
  } else if (dt >= 0.1) {
    ptr.vx = ptr.vy = 0;
  } else if (dt > 0) {
    const k = 1 - Math.exp(-dt * 20);
    ptr.vx += ((x - ptr.x) / dt - ptr.vx) * k;
    ptr.vy += ((y - ptr.y) / dt - ptr.vy) * k;
  }
  ptr.x = x; ptr.y = y; ptr.t = e.timeStamp; ptr.on = true;
  wakeToy();
}
// Past the cap, the oldest live blob shrinks away instead of vanishing.
function drop(x: number, y: number, vx: number, vy: number) {
  const live = drops.filter(b => !b.dying);
  if (live.length >= MAXB) live[0].dying = true;
  const blob = { id: nextId++, x, y, vx, vy, r: PIP * 1.15, s: reduce ? 0 : -0.75, sv: 0, c: CANDY[nextC], dying: false, eaten: false };
  drops.push(blob);
  nextC = (nextC + 1) % CANDY.length;
  while (drops.length > MAXB + 2) drops.shift();
  showClear();
  wakeToy();
  return blob;
}
function dragTo(e: PointerEvent) {
  if (down && e.pointerId !== down.id) return;
  kbd = false;
  track(e);
  if (!down) return;
  if (drawingOn) { addPoint(); return; }
  const reach = Math.hypot(ptr.x - down.x, ptr.y - down.y);
  const outside = U && Math.hypot(Math.abs(ptr.x) - 0.26 * U.uSplit.value.x,
    Math.abs(ptr.y) - 0.26 * U.uSplit.value.y) > 0.405 - split * 0.17;
  if (grab.on && (reach > 0.38 - split * 0.15 || (outside && reach > 0.12))) {
    grab.on = false;
    down.held = drop(ptr.x, ptr.y, 0, 0);
    down.held.s = 0;
    kick(-1.4);
  }
  if (down.held) {
    down.held.x = ptr.x; down.held.y = ptr.y;
    down.held.vx = down.held.vy = 0;
  }
}
stage.addEventListener('pointermove', dragTo);
stage.addEventListener('pointerdown', e => {
  if (!ready || down || e.button !== 0) return;
  kbd = false;
  track(e);
  ptr.vx = ptr.vy = 0;
  const held = drawingOn ? undefined : drops.find(b => !b.dying && Math.hypot(b.x - ptr.x, b.y - ptr.y) < b.r);
  const [hw, hh] = half();
  const dx = Math.abs(ptr.x) - (hw >= hh ? split * 0.26 : 0);
  const dy = Math.abs(ptr.y) - (hw < hh ? split * 0.26 : 0);
  const hit = !drawingOn && !held && Math.hypot(dx, dy) < GRAB_R * (1 - 0.48 * split);
  down = { x: ptr.x, y: ptr.y, grab: hit, id: e.pointerId, held };
  if (drawingOn) addPoint();
  if (hit) { grab.x = ptr.x; grab.y = ptr.y; grab.on = true; wakeToy(); }
  try { stage.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
});
stage.addEventListener('pointerup', e => {
  if (!down || down.id !== e.pointerId) return;
  dragTo(e);
  if (drawingOn) { finishDrawing(); return; }
  // A drag throws the blob with the pointer's velocity; a click just drops it.
  const thrown = Math.hypot(ptr.x - down.x, ptr.y - down.y) > 0.02;
  grab.on = false;
  // A released stretch snaps back and jiggles; a tap on the shape still drops.
  if (down.held) {
    const speed = Math.hypot(ptr.vx, ptr.vy);
    const scale = !thrown || reduce ? 0 : Math.min(1, 1.7 / Math.max(speed, 0.001));
    down.held.vx = ptr.vx * scale;
    down.held.vy = ptr.vy * scale;
  } else if (down.grab && thrown) kick(Math.hypot(pull.x, pull.y) * 1.6);
  else if (thrown) drop(ptr.x, ptr.y, ptr.vx, ptr.vy);
  else drop(ptr.x, ptr.y, 0, 0);
  down = null;
  if (e.pointerType === 'touch') ptr.on = false;
  wakeToy();
});
function cancelPress(e: PointerEvent) {
  if (down?.id === e.pointerId) drawMode(false);
}
stage.addEventListener('pointercancel', cancelPress);
stage.addEventListener('lostpointercapture', cancelPress);
stage.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch' && !down) { ptr.on = false; wakeToy(); } });

// Keys: the pip becomes an aim point that the arrows move.
function aim() {
  if (!kbd || !ptr.on) {
    if (!ptr.on) {
      const [hw, hh] = half();
      ptr.x = hw * 0.55; ptr.y = hh * 0.36;
      tail.x = ptr.x; tail.y = ptr.y; tail.vx = tail.vy = 0;
      chain.forEach(c => { c.x = ptr.x; c.y = ptr.y; });
    }
    ptr.vx = ptr.vy = 0;
    ptr.on = true;
    kbd = true;
  }
  ptr.t = performance.now();
  wakeToy();
}
stage.addEventListener('focus', () => { if (stage.matches(':focus-visible')) aim(); });
stage.addEventListener('blur', () => { if (kbd) { kbd = false; ptr.on = false; wakeToy(); } });
const ARROWS: Record<string, number[]> = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
// The shell binds C to Clear.
// Space and the arrows scroll the page while the stage is out of view.
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || !toyOn) return;
  if (!(e.target instanceof Element)) return;
  const target = e.target;
  if (target.closest?.('input, textarea, select, [contenteditable]')) return;
  const k = e.key;
  if (k === ' ') {
    if (target.closest?.('button, a')) return;
    e.preventDefault();
    if (e.repeat || !ready) return;
    aim();
    drop(ptr.x, ptr.y, 0, 0);
  } else if (ARROWS[k]) {
    if (target.closest?.('button, a')) return;
    e.preventDefault();
    if (!ready) return;
    aim();
    const [hw, hh] = half(), st = e.shiftKey ? 0.12 : 0.045;
    ptr.x = clamp(ptr.x + ARROWS[k][0] * st, -hw + PIP, hw - PIP);
    ptr.y = clamp(ptr.y + ARROWS[k][1] * st, -hh + PIP, hh - PIP);
  }
});

/* ---------- one step of the toy; true while anything still moves ---------- */
function step(dt: number) {
  if (!U || !bl || !bc || !uw) throw new Error('Morpher is not initialized');
  // A still pointer sends no events, so its speed decays here.
  if (performance.now() - ptr.t > 50) { const k = Math.exp(-dt * 20); ptr.vx *= k; ptr.vy *= k; }
  // The pip hides while a grab holds the shape.
  const wT = ptr.on && !drawingOn && !grab.on && !down?.held ? 1 : 0;
  ptr.w += (wT - ptr.w) * (1 - Math.exp(-dt * 12));
  if (Math.abs(ptr.w - wT) < 1e-3) ptr.w = wT;
  // The pull target eases off toward PULL_MAX, like stiff rubber.
  let gx = 0, gy = 0;
  if (grab.on) {
    gx = ptr.x - grab.x; gy = ptr.y - grab.y;
    const gl = Math.hypot(gx, gy);
    if (gl > 1e-6) { const f = (PULL_MAX * Math.tanh(gl / PULL_MAX)) / gl; gx *= f; gy *= f; }
  }
  // Held, the pull follows closely; released, it wobbles home.
  const pk = grab.on ? 320 : 150, pd = grab.on ? 30 : 7;
  // The tail, pull, weight and jelly springs run in small fixed steps.
  const steps = Math.max(1, Math.ceil(dt * 120)), h = dt / steps;
  for (let s = 0; s < steps; s++) {
    tail.vx += (260 * (ptr.x - tail.x) - 32 * tail.vx) * h;
    tail.vy += (260 * (ptr.y - tail.y) - 32 * tail.vy) * h;
    tail.x += tail.vx * h; tail.y += tail.vy * h;
    if (reduce) continue;
    pull.vx += (pk * (gx - pull.x) - pd * pull.vx) * h;
    pull.vy += (pk * (gy - pull.y) - pd * pull.vy) * h;
    pull.x += pull.vx * h; pull.y += pull.vy * h;
    const om = auto ? OM_AUTO : OM;
    for (let i = 0; i < NS; i++) {
      if (!W[i] && !V[i] && i !== tgt) continue;
      V[i] += (om * om * ((i === tgt ? 1 : 0) - W[i]) - 2 * ZETA * om * V[i]) * h;
      W[i] += V[i] * h;
    }
    jel.v += (-110 * jel.s - 7 * jel.v) * h;
    jel.s = clamp(jel.s + jel.v * h, -0.16, 0.16);
  }
  // Settled weights snap home, so the shader skips dead forms.
  let morphing = false;
  for (let i = 0; i < NS; i++) {
    const goal = i === tgt ? 1 : 0;
    if (reduce || (Math.abs(goal - W[i]) < 1e-4 && Math.abs(V[i]) < 1e-3)) { W[i] = goal; V[i] = 0; } else morphing = true;
  }
  if (reduce || (Math.abs(jel.s) < 1e-4 && Math.abs(jel.v) < 1e-3)) jel.s = jel.v = 0;
  // A settled pull snaps to its target; reduced motion skips the spring.
  const pulling = Math.abs(gx - pull.x) + Math.abs(gy - pull.y) > 1e-4 || Math.abs(pull.vx) + Math.abs(pull.vy) > 1e-3;
  if (reduce || !pulling) { pull.x = gx; pull.y = gy; pull.vx = pull.vy = 0; }
  U.uPull.value.set(pull.x, pull.y, grab.x + pull.x, grab.y + pull.y);
  let sx = reduce ? 0 : ptr.x - tail.x, sy = reduce ? 0 : ptr.y - tail.y;
  const sl = Math.hypot(sx, sy);
  if (sl > 0.16) { sx *= 0.16 / sl; sy *= 0.16 / sl; }
  U.uPip.value.set(ptr.x, ptr.y, PIP * (1 - Math.min(sl, 0.16) * 2), ptr.w);
  U.uVel.value.set(sx, sy);
  U.uPC.value.fromArray(CANDY[nextC]);
  // Each trail link eases toward the one ahead, like a rope.
  const kc = reduce ? 1 : 1 - Math.exp(-dt * 26);
  let ax = ptr.x, ay = ptr.y;
  for (const c of chain) { c.x += (ax - c.x) * kc; c.y += (ay - c.y) * kc; ax = c.x; ay = c.y; }
  // Dropped blobs orbit for a few seconds, then spiral in and dissolve.
  const [hw, hh] = half();
  const goalSplit = divided ? 1 : 0;
  split += (goalSplit - split) * (reduce ? 1 : 1 - Math.exp(-dt * 6));
  if (Math.abs(split - goalSplit) < 0.001) split = goalSplit;
  U.uSplit.value.set(hw >= hh ? split : 0, hw < hh ? split : 0);
  for (const b of drops) {
    if (b === down?.held) continue;
    // Each half attracts blobs on its own side of the split.
    const side = (hw >= hh ? b.x : b.y) < 0 ? -1 : 1;
    const x = b.x - side * 0.26 * U.uSplit.value.x, y = b.y - side * 0.26 * U.uSplit.value.y;
    const ax = -2.4 * x - y - 0.9 * b.vx, ay = -2.4 * y + x - 0.9 * b.vy;
    b.vx += ax * dt; b.vy += ay * dt;
    b.x += b.vx * dt; b.y += b.vy * dt;
    // Panel edges bounce blobs back.
    if (Math.abs(b.x) > hw - b.r) { b.x = Math.sign(b.x) * (hw - b.r); b.vx *= -0.6; b.sv += 1.5; }
    if (Math.abs(b.y) > hh - b.r) { b.y = Math.sign(b.y) * (hh - b.r); b.vy *= -0.6; b.sv += 1.5; }
    if (b.dying) b.r -= dt * 0.5;
    else if (Math.hypot(x, y) < 0.2 - 0.05 * split) {
      // The shape gulps once as each blob reaches its middle.
      if (!b.eaten) { b.eaten = true; kick(-0.45); }
      b.r -= dt * 0.025;
    }
    // Each blob pops in and boings on its own spring.
    if (reduce) b.s = b.sv = 0;
    else { b.sv += (-170 * b.s - 9 * b.sv) * dt; b.s = clamp(b.s + b.sv * dt, -0.8, 0.5); }
  }
  for (let k = drops.length - 1; k >= 0; k--) if (drops[k].r <= 0.004) drops.splice(k, 1);
  showClear();
  meet();
  let cnt = 0;
  for (const b of drops) {
    const r = Math.max(0, b.r * (1 + b.s));
    // Fast blobs stretch back along their flight and thin out.
    let tx = 0, ty = 0;
    if (!reduce) {
      tx = -b.vx * 0.05; ty = -b.vy * 0.05;
      const l = Math.hypot(tx, ty), m = r * 0.9;
      if (l > m) { tx *= m / l; ty *= m / l; }
    }
    bl[cnt].set(b.x, b.y, tx, ty);
    bc[cnt++].set(b.c[0], b.c[1], b.c[2], r * (1 - (0.18 * Math.hypot(tx, ty)) / Math.max(r, 1e-4)));
  }
  // A hidden pip's trail sinks far below the field, as the pip does, so it never tugs the shape.
  const pc = CANDY[nextC];
  for (let k = 0; k < TRAIL && cnt < MAXN; k++) {
    bl[cnt].set(chain[k].x, chain[k].y, 0, 0);
    bc[cnt++].set(pc[0], pc[1], pc[2], PIP * (1 - (k + 1) / (TRAIL + 1)) * ptr.w - 10 * (1 - ptr.w));
  }
  U.uN.value = cnt;

  const cycling = auto && !reduce;
  if (cycling && (autoT -= dt) <= 0) { autoT = HOLD; setTarget(nextAuto()); }
  // Changing breathes; the breath eases in and out.
  breath += ((cycling ? 1 : 0) - breath) * (reduce ? 1 : 1 - Math.exp(-dt * 1.5));
  if (breath < 1e-3 && !cycling) breath = 0;
  U.uBr.value = breath;
  // The weights and their colours go to the shader.
  const A = [0, 0, 0], B = [0, 0, 0];
  for (let i = 0; i < NS; i++) {
    uw[i >> 2].setComponent(i & 3, W[i]);
    if (!W[i]) continue;
    for (let c = 0; c < 3; c++) { A[c] += W[i] * PAL[i][0][c]; B[c] += W[i] * PAL[i][1][c]; }
  }
  // The shape's hues drift round the OKLCH wheel once a minute (Tom, 2026-11-30).
  // Reduced motion holds each shape's own colour.
  if (!reduce) {
    const turn = (performance.now() / 1000 / HUE_TURN) * Math.PI * 2, cos = Math.cos(turn), sin = Math.sin(turn);
    for (const C of [A, B]) [C[1], C[2]] = [C[1] * cos - C[2] * sin, C[1] * sin + C[2] * cos];
  }
  U.uSA.value.fromArray(A);
  U.uSB.value.fromArray(B);
  // The twist peaks mid-morph and swings back on the overshoot.
  U.uTw.value = reduce ? 0 : twSign * 2.2 * W[tgt] * (1 - W[tgt]);
  U.uSq.value.set(1 + jel.s, 1 - jel.s);
  if (!reduce) clock += dt;
  U.uTime.value = clock;

  // Settled: no cycle, no blobs, form home, jelly still.
  // The pip also rests or is gone.
  if (split !== goalSplit || cycling || breath || drops.length || morphing || jel.s || jel.v || ptr.w !== wT || (pulling && !reduce)) return true;
  if (ptr.w === 0) return drift();
  const last = chain[TRAIL - 1];
  return Math.abs(ptr.x - tail.x) + Math.abs(ptr.y - tail.y) > 1e-4 || Math.abs(tail.vx) + Math.abs(tail.vy) > 1e-3 ||
    Math.abs(ptr.x - last.x) + Math.abs(ptr.y - last.y) > 1e-4 || drift();
}
// A settled shape still drifts in colour: one frame every 100 ms keeps that cheap.
function drift() {
  if (!reduce && !driftTimer) driftTimer = setTimeout(() => { driftTimer = 0; wakeToy(); }, 100);
  return false;
}
// Blobs meet when the blend bridges their gap; both boing.
function meet() {
  if (!drops.length) { touching.clear(); return; }
  if (!U) throw new Error('Morpher is not initialized');
  const k = U.uK.value * 0.7;
  for (let i = 0; i < drops.length; i++) {
    for (let j = i + 1; j < drops.length; j++) {
      const A = drops[i], B = drops[j], key = A.id * 4096 + B.id;
      const gap = Math.hypot(A.x - B.x, A.y - B.y) - A.r - B.r;
      if (!touching.has(key)) {
        if (gap < k * 0.45) { touching.add(key); A.sv += 2.2; B.sv += 2.2; }
      } else if (gap > k * 0.8) touching.delete(key);
    }
  }
  if (touching.size > 1024) touching.clear();
}

/* ---------- the vignette figure: contours of a blended circle and square ---------- */
const fig = document.querySelector<HTMLCanvasElement>('#contours')!;
const fctx = fig.getContext('2d');
if (!fctx) throw new Error('Contour canvas is not available');
const contourCtx = fctx;
const VW = 420, VH = 260, STEP = 2, NX = VW / STEP + 1, NY = VH / STEP + 1, SP = 10, L0 = -40, NL = 14;
const F = new Float32Array(NX * NY);
const CIR = { x: 150, y: 130, r: 54 }, BOX = { x: 290, y: 130, h: 48, r: 12 };
const KMAX = 120, PERIOD = 9;
let figOn = false, figT = 0, fsz: FitSize | null = null;
const sdC = (x: number, y: number) => Math.hypot(x - CIR.x, y - CIR.y) - CIR.r;
function sdB(x: number, y: number) {
  const qx = Math.abs(x - BOX.x) - BOX.h + BOX.r, qy = Math.abs(y - BOX.y) - BOX.h + BOX.r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - BOX.r;
}
// The same smooth minimum as the shader.
function smin(a: number, b: number, k: number) {
  if (k <= 0) return Math.min(a, b);
  const h = clamp(0.5 + (0.5 * (b - a)) / k);
  return b + (a - b) * h - k * h * (1 - h);
}
// Lines are drawn opaque, pre-mixed with the panel, so overlapping caps never darken.
const BG = oklchRgb(0.195, 0.014, 275);
const WARM = oklchRgb(0.82, 0.13, 58), COOL = oklchRgb(0.76, 0.1, 252), ZERO = oklchRgb(0.97, 0.04, 80);
const tone = (c: number[], a: number) => `rgb(${c.map((v, i) => Math.round((BG[i] + (v - BG[i]) * a) * 255)).join(' ')})`;
const LV = Array.from({ length: NL }, (_, i) => {
  const v = L0 + i * SP;
  if (v === 0) return { v, c: tone(ZERO, 1), w: 1.6 };
  if (v < 0) return { v, c: tone(WARM, 0.62 - 0.08 * (-v / SP - 1)), w: 1 };
  return { v, c: tone(COOL, 0.5 * (1 - (v / SP - 1) / (NL - 5)) ** 1.3 + 0.04), w: 1 };
});
const BGC = tone(BG, 1);
// Reduced motion holds the moment the outlines have just joined.
const kAt = (t: number) => (reduce ? KMAX * 0.82 : KMAX * (0.5 - 0.5 * Math.cos((t / PERIOD) * Math.PI * 2)));
function edge(p: Path2D, x: number, y: number, a: number, b: number, c: number, d: number) {
  const id = (a > 0 ? 8 : 0) | (b > 0 ? 4 : 0) | (c > 0 ? 2 : 0) | (d > 0 ? 1 : 0);
  if (id === 0 || id === 15) return;
  const T = () => [x + a / (a - b), y], R = () => [x + 1, y + b / (b - c)];
  const B = () => [x + d / (d - c), y + 1], L = () => [x, y + a / (a - d)];
  const seg = (P: number[], Q: number[]) => { p.moveTo(P[0] * STEP, P[1] * STEP); p.lineTo(Q[0] * STEP, Q[1] * STEP); };
  const mid = a + b + c + d > 0;
  switch (id) {
    case 1: case 14: seg(L(), B()); break;
    case 2: case 13: seg(B(), R()); break;
    case 3: case 12: seg(L(), R()); break;
    case 4: case 11: seg(T(), R()); break;
    case 6: case 9: seg(T(), B()); break;
    case 7: case 8: seg(L(), T()); break;
    case 5: if (mid) { seg(T(), L()); seg(B(), R()); } else { seg(T(), R()); seg(L(), B()); } break;
    case 10: if (mid) { seg(T(), R()); seg(L(), B()); } else { seg(T(), L()); seg(B(), R()); } break;
  }
}
function drawFig() {
  const size = fsz;
  if (!size) return;
  const k = kAt(figT);
  for (let j = 0; j < NY; j++) {
    const y = j * STEP;
    for (let i = 0; i < NX; i++) { const x = i * STEP; F[j * NX + i] = smin(sdC(x, y), sdB(x, y), k); }
  }
  const paths = LV.map(() => new Path2D());
  for (let j = 0; j < NY - 1; j++) {
    for (let i = 0; i < NX - 1; i++) {
      const o = j * NX + i, a = F[o], b = F[o + 1], c = F[o + NX + 1], d = F[o + NX];
      const lo = Math.max(0, Math.ceil((Math.min(a, b, c, d) - L0) / SP)), hi = Math.min(NL - 1, Math.floor((Math.max(a, b, c, d) - L0) / SP));
      for (let l = lo; l <= hi; l++) { const v = LV[l].v; edge(paths[l], i, j, a - v, b - v, c - v, d - v); }
    }
  }
  const s = size.W / VW;
  contourCtx.setTransform(1, 0, 0, 1, 0, 0);
  contourCtx.fillStyle = BGC;
  contourCtx.fillRect(0, 0, size.W, size.H);
  contourCtx.setTransform(s, 0, 0, size.H / VH, 0, 0);
  contourCtx.lineCap = contourCtx.lineJoin = 'round';
  LV.forEach((l, i) => { contourCtx.strokeStyle = l.c; contourCtx.lineWidth = l.w * (size.w / VW) ** -1; contourCtx.stroke(paths[i]); });
}
new ResizeObserver(() => { fsz = fitCanvas(fig, { budget: 6e5 }); drawFig(); }).observe(fig);
whenVisible(fig, (v: boolean) => { figOn = v; if (v) { drawFig(); wake(); } });

/* ---------- one loop for the toy and the figure, only while something moves ---------- */
let raf = 0, lastMs = 0, toyOn = true, toyBusy = true;
const wanted = () => (ready && toyOn && toyBusy) || (figOn && !reduce);
function wake() {
  if (!raf && wanted()) { lastMs = performance.now(); raf = requestAnimationFrame(frame); }
}
function wakeToy() { toyBusy = true; wake(); }
function frame(ms: number) {
  raf = 0;
  const raw = Math.max(0, (ms - lastMs) / 1000), dt = Math.min(raw, 0.05);
  lastMs = ms;
  if (ready && toyOn && toyBusy) {
    // Sustained slow frames drop the pixel ratio to 1.
    if (!lowDpr) {
      slow = raw > 0.03 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 20) { lowDpr = true; dispatchEvent(new Event('perf-low')); }
    }
    toyBusy = step(dt);
    if (!renderer || !scene || !cam) throw new Error('Morpher is not initialized');
    renderer.render(scene, cam);
  }
  if (figOn && !reduce) { figT += dt; drawFig(); }
  // A step can wake the loop itself; only one loop runs.
  if (!raf && wanted()) raf = requestAnimationFrame(frame);
}
whenVisible(stage, (v: boolean) => { toyOn = v; if (v) wake(); });

/* ---------- start: WebGL setup on load ---------- */
// Budget caps drawing-buffer pixels, so big screens keep their frame rate.
function fitRenderer(renderer: Three.WebGLRenderer, panel: HTMLElement, cap: number, onSize: (w: number, h: number) => void, budget = Infinity) {
  const apply = () => {
    const w = panel.clientWidth, h = panel.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(pixelRatio(w, h, { maxDpr: cap, budget, low: lowDpr }));
    renderer.setSize(w, h, false);
    onSize(w, h);
  };
  new ResizeObserver(apply).observe(panel);
  addEventListener('perf-low', apply);
  // A new quality setting clears the slow-frame step and re-fits the renderer.
  onQuality(() => { lowDpr = false; slow = 0; apply(); });
  apply();
}
// A page that cannot draw keeps only the back block and the name.
function failed() {
  ui.hideControls();
  canvas.hidden = true;
  stage.querySelector<HTMLElement>('.fail')!.hidden = false;
}
async function start() {
  let three: ThreeModule;
  try {
    three = await import('three');
    THREE = three;
  } catch (err) {
    console.error(err);
    return failed();
  }
  mark('build');
  let r: Three.WebGLRenderer;
  try {
    r = new three.WebGLRenderer({ canvas, antialias: false, alpha: true });
    renderer = r;
  } catch (err) {
    console.error(err);
    return failed();
  }
  const blobs = Array.from({ length: MAXN }, () => new three.Vector4());
  const colours = Array.from({ length: MAXN }, () => new three.Vector4());
  const weights = Array.from({ length: Math.ceil(NS / 4) }, () => new three.Vector4());
  const sketch = new three.DataTexture(new Uint8Array(SIZE * SIZE * 2), SIZE, SIZE, three.RGFormat);
  sketch.magFilter = sketch.minFilter = three.LinearFilter;
  sketch.needsUpdate = true;
  bl = blobs; bc = colours; uw = weights;
  if (!ui.slider) throw new Error('Blend slider is not initialized');
  const uniforms: Uniforms = {
    uSketch: { value: sketch }, uSplit: { value: new three.Vector2() },
    uRes: { value: new three.Vector2(1, 1) }, uVel: { value: new three.Vector2() }, uSq: { value: new three.Vector2(1, 1) },
    uTime: { value: 0 }, uK: { value: ui.slider.value }, uTw: { value: 0 }, uLiquid: { value: liquidOn ? 1 : 0 }, uBr: { value: 0 },
    uPip: { value: new three.Vector4(0, 0, PIP, 0) }, uPull: { value: new three.Vector4() }, uPC: { value: new three.Vector3() },
    uSA: { value: new three.Vector3() }, uSB: { value: new three.Vector3() }, uW: { value: weights },
    uBl: { value: blobs }, uBc: { value: colours }, uN: { value: 0 },
  };
  U = uniforms;
  const mat = new three.ShaderMaterial({ uniforms, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FRAG });
  const sc = new three.Scene(), camera = new three.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene = sc; cam = camera;
  sc.add(new three.Mesh(new three.PlaneGeometry(2, 2), mat));
  await idle();
  await r.compileAsync(sc, camera);
  // The field renders at up to twice CSS pixel density.
  fitRenderer(r, stage, 2, () => { rect = null; r.getDrawingBufferSize(uniforms.uRes.value); if (ready) wakeToy(); }, 3e6);
  ready = true;
  stage.classList.add('live');
  // The shape arrives with a boing.
  kick(1.1);
  wakeToy();
  requestAnimationFrame(() => { canvas.classList.add('on'); mark('first-frame'); });
}
start().catch(err => { console.error(err); failed(); });
