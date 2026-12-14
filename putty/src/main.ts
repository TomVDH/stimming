import { intro as playIntro } from '../../shared/intro.js';
import { pageReady } from '../../shared/stim.js';
// The intro holds until the page, its font and the first frame are in.
playIntro({ ready: pageReady() });

import { initPage, audioKit, whenVisible, reduced, fitCanvas, linFit, onQuality, stage as mark } from '../../shared/stim.js';
import type * as Tone from 'tone';
mark('libs');

type Lch = [number, number, number];
type Vec2 = [number, number];
type ToneModule = typeof Tone;
interface Program { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }
interface Target { tex: WebGLTexture; fb: WebGLFramebuffer }
interface Voices {
  sq: Tone.NoiseSynth; sqf: Tone.Filter;
  sl: Tone.NoiseSynth; slf: Tone.Filter;
  thump: Tone.MembraneSynth; rg: Tone.Gain; rf: Tone.Filter;
}

/* ---------- palettes ---------- */
// Each putty is a bold duotone: dyed cold, base pigment hot.
// Values are OKLCH: lightness, chroma, hue.
const PUTTY: { name: string; cold: Lch; hot: Lch; hue: number }[] = [
  { name: 'Violet', cold: [0.4, 0.19, 298], hot: [0.74, 0.19, 356], hue: 300 },
  { name: 'Teal', cold: [0.48, 0.1, 210], hot: [0.9, 0.19, 115], hue: 215 },
  { name: 'Noir', cold: [0.22, 0.012, 280], hot: [0.74, 0.17, 55], hue: 280 },
  { name: 'Cobalt', cold: [0.42, 0.19, 262], hot: [0.88, 0.08, 230], hue: 262 },
  { name: 'Crimson', cold: [0.42, 0.17, 18], hot: [0.85, 0.17, 88], hue: 18 },
  { name: 'Forest', cold: [0.38, 0.1, 150], hot: [0.95, 0.16, 102], hue: 150 },
  { name: 'Magenta', cold: [0.48, 0.23, 340], hot: [0.86, 0.1, 60], hue: 340 },
  { name: 'Navy', cold: [0.28, 0.1, 268], hot: [0.89, 0.11, 165], hue: 268 },
  { name: 'Plum', cold: [0.31, 0.11, 325], hot: [0.72, 0.18, 30], hue: 325 },
  { name: 'Moss', cold: [0.44, 0.09, 120], hot: [0.85, 0.06, 80], hue: 120 },
  { name: 'Ink', cold: [0.24, 0.07, 245], hot: [0.84, 0.14, 200], hue: 245 },
  { name: 'Brick', cold: [0.45, 0.13, 35], hot: [0.95, 0.045, 92], hue: 35 },
];
const PICK_KEY = 'stimming.putty.putty';
const saved = (() => { try { return localStorage.getItem(PICK_KEY); } catch { return null; } })();
const first = PUTTY[Number(saved)] ? String(Number(saved)) : '0';
// Each dot shows the cold dye over the hot base, split on the diagonal.
const lch = (c: Lch) => `oklch(${c[0]} ${c[1]} ${c[2]})`;
// Keys 1 to 9 and 0 pick the first ten.
const OPTS = PUTTY.map((P, i) => ({ value: String(i), label: P.name, key: i < 10 ? String((i + 1) % 10) : undefined,
  dot: `linear-gradient(135deg, ${lch(P.cold)} 50%, ${lch(P.hot)} 50%)` }));
/* ---------- types: what the putty is made of ---------- */
// The list order is the shader's uType number.
const TYPES = [
  { value: 'thermal', label: 'Thermal', dot: 'linear-gradient(135deg, #6a35c8 50%, #ff74b0 50%)' },
  { value: 'glitter', label: 'Glitter', dot: 'radial-gradient(circle, #fff 15%, #b06ad8 60%)' },
  { value: 'magnetic', label: 'Magnetic', dot: 'linear-gradient(135deg, #565a66, #101116)' },
  { value: 'glow', label: 'Glow', dot: 'radial-gradient(circle, #b6ffc8, #1c5a34)' },
  { value: 'clear', label: 'Clear flakes', dot: 'linear-gradient(135deg, #cfe6ff, #7d8fb0)' },
];
const TYPE_KEY = 'stimming.putty.type';
let type = (() => { try { return localStorage.getItem(TYPE_KEY) ?? 'thermal'; } catch { return 'thermal'; } })();
if (!TYPES.some(t => t.value === type)) type = 'thermal';
const typeNo = () => TYPES.findIndex(t => t.value === type);
/* ---------- tools: what touches the putty ---------- */
// The list order is the shader's uTool number.
const TOOLS = [
  { value: 'finger', label: 'Finger', dot: 'radial-gradient(circle, #f0b7a0, #a96a58)' },
  { value: 'dryer', label: 'Hairdryer', dot: 'radial-gradient(circle, #ffd08a, #e0502a)' },
  { value: 'ice', label: 'Ice pack', dot: 'radial-gradient(circle, #e8fbff, #3f8fd0)' },
  { value: 'magnet', label: 'Magnet', dot: 'linear-gradient(90deg, #d8303a 50%, #c8ccd4 50%)' },
  { value: 'pinch', label: 'Stretch', dot: 'linear-gradient(90deg, #f0b7a0 30%, #2a1a40 45% 55%, #f0b7a0 70%)' },
  { value: 'fold', label: 'Fold', dot: 'linear-gradient(135deg, #8a4fd0 49%, #e8d0ff 50%, #3a1d68 52%)' },
];
let tool = 'finger';
const toolNo = () => TOOLS.findIndex(t => t.value === tool);
// The tray draws `preview`, so each tile gets a swatch from its dot.
const swatch = <T extends { dot: string }>(list: T[]) => list.map(t => ({ ...t,
  preview: `<i style="display:block;width:100%;height:100%;background:${t.dot}"></i>` }));
const trayOf = (verb: string) => ui.action(verb).tray as { toggle(): void } | null;
// Handlers bind once the slab exists.
const act: { pick: (v: string) => void; type: (v: string) => void; tool: (v: string) => void; clear: () => void } = { pick() {}, type() {}, tool() {}, clear() {} };
const ui = initPage({ id: 'putty', bar: {
  choice: { label: 'Putty', value: first, options: OPTS, onPick: v => act.pick(v) },
  actions: [
    { verb: 'type', label: 'Type', key: 'T', onPress: () => trayOf('type')?.toggle(),
      tray: { ribbon: true, title: 'Type', options: swatch(TYPES), closeKey: 'T', get: () => type, onPick: v => act.type(v) } },
    { verb: 'tool', label: 'Tool', key: 'O', onPress: () => trayOf('tool')?.toggle(),
      tray: { ribbon: true, title: 'Tool', options: swatch(TOOLS), closeKey: 'O', get: () => tool, onPick: v => act.tool(v) } },
    { verb: 'clear', key: 'C', onPress: () => act.clear() },
  ],
  quality: true,
  keys: [['drag', 'smear the putty'], ['hold', 'press a handprint'], ['1-0', 'change the putty'], ['t', 'pick a type'], ['o', 'pick a tool'], ['c', 'clear the putty']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['drag', 'Smear the putty'], ['click', 'Press a dent'], ['double-click', 'Poke a hole'], ['hold', 'Press a handprint'], ['1-0', 'Change the putty'], ['T', 'Pick a type'], ['O', 'Pick a tool'], ['C', 'Clear the putty']],
} });

mark('build');
const stage = document.getElementById('stage')!, canvas = stage.querySelector('canvas')!;
const fail = (): never => { stage.querySelector<HTMLElement>('.fail')!.hidden = false; ui.hideControls(); throw new Error('no webgl2'); };
const gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: false }) ?? fail();
if (!gl.getExtension('EXT_color_buffer_float')) fail();
// Full floats need linear filtering; half floats always have it.
const FMT = gl.getExtension('OES_texture_float_linear') ? [gl.RGBA32F, gl.FLOAT] : [gl.RGBA16F, gl.HALF_FLOAT];

/* ---------- tuning ---------- */
// The sim steps at a fixed rate, whatever the display rate.
const DT = 1 / 60;
// Heat above this value shows the hot colour.
const T0 = 0.45;
// One unit of thickness stands this many CSS pixels tall.
const HEIGHT_PX = 22;
// Thick putty cools slower; this is the slowest time constant, in seconds.
const TAU_MAX = 6 * (0.6 + 0.4 * 2.6);

/* ---------- shaders ---------- */
const VS = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

// Shared helpers: value noise and the hand outline.
const LIB = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float capsule(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - r;
}
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
// A right hand, palm down, fingers up. The units are hand lengths.
float hand(vec2 q) {
  vec2 b = abs(q - vec2(0.0, -0.13)) - vec2(0.15, 0.14);
  float palm = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.07;
  float f = capsule(q, vec2(-0.155, 0.05), vec2(-0.19, 0.36), 0.047);
  f = min(f, capsule(q, vec2(-0.05, 0.07), vec2(-0.056, 0.44), 0.05));
  f = min(f, capsule(q, vec2(0.055, 0.06), vec2(0.078, 0.4), 0.047));
  f = min(f, capsule(q, vec2(0.155, 0.02), vec2(0.215, 0.29), 0.041));
  f = min(f, capsule(q, vec2(-0.17, -0.2), vec2(-0.37, 0.0), 0.055));
  return smin(palm, f, 0.04);
}`;

// The state texel: R heat, G thickness, BA velocity in slab units per second.
// Slab units: the slab is one unit tall and uAspect units wide.
const SIM = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uState;
uniform vec2 uTexel;
uniform float uAspect, uDt, uCool, uYield, uDiff;
uniform vec4 uSeg;
uniform vec2 uVel, uFinger;
uniform vec4 uHand;
uniform float uTool;
uniform vec3 uPoke;
${LIB}
float slump(float a, float b) {
  float d = a - b;
  return min(a, b) < 0.08 ? 0.0 : sign(d) * max(abs(d) - uYield, 0.0) * 0.12;
}
void main() {
  // Rates are per 60 Hz step; k scales them for substeps.
  float k = uDt * 60.0;
  vec2 A = vec2(uAspect, 1.0), p = vUv * A;
  vec4 s = texture(uState, vUv);
  vec4 l = texture(uState, vUv - vec2(uTexel.x, 0.0)), r = texture(uState, vUv + vec2(uTexel.x, 0.0));
  vec4 d = texture(uState, vUv - vec2(0.0, uTexel.y)), u = texture(uState, vUv + vec2(0.0, uTexel.y));
  // Semi-Lagrangian advection carries heat and thickness with the flow.
  vec4 a = texture(uState, vUv - s.zw * uDt / A);
  float heat = a.r, m = a.g;
  // Converging flow piles putty up; diverging flow thins it.
  float div = (r.z - l.z) / (2.0 * uTexel.x * uAspect) + (u.w - d.w) / (2.0 * uTexel.y);
  m *= 1.0 - clamp(div * uDt, -0.2, 0.2);
  // Putty has a yield stress: only slopes past it slump.
  m += k * (slump(l.g, s.g) + slump(r.g, s.g) + slump(d.g, s.g) + slump(u.g, s.g));
  // Flowing putty loses its fine ripples; resting putty keeps its shape.
  float flow = smoothstep(0.02, 0.25, length(s.zw));
  m += 0.07 * k * flow * (l.g + r.g + d.g + u.g - 4.0 * s.g);
  heat += uDiff * k * (l.r + r.r + d.r + u.r - 4.0 * s.r);
  heat *= exp(-uDt * uCool / (6.0 * (0.6 + 0.4 * clamp(m, 0.3, 2.6))));
  // Viscous putty stops almost at once without a push.
  // Velocity blurs with its neighbours, which kills odd-even stripes.
  vec2 v = (s.zw * 0.5 + (l.zw + r.zw + d.zw + u.zw) * 0.125) * pow(0.55, k);
  // The dents push against a smoothed thickness, for the same reason.
  float ms = m * 0.5 + (l.g + r.g + d.g + u.g) * 0.125;

  // Only a poke, a tear or a fold may bare the table.
  bool cut = false;

  // The finger is a capsule from the last step's spot to this one.
  if (uFinger.y > 0.0) {
    vec2 fa = uSeg.xy, ab = uSeg.zw - uSeg.xy;
    float t = clamp(dot(p - fa, ab) / max(dot(ab, ab), 1e-9), 0.0, 1.0);
    vec2 dv = p - (fa + ab * t);
    float dist = length(dv), rad = uFinger.x, q = dist / rad;
    float g = exp(-q * q);
    if (uTool < 0.5) {
      // Putty under the finger moves with the finger.
      v = mix(v, uVel, 1.0 - pow(1.0 - g * 0.85 * uFinger.y, k));
      // The fingertip is a rigid dent; excess putty flows out of it.
      float prof = 0.5 + 1.4 * q * q;
      vec2 dir = dist > 1e-6 ? dv / dist : vec2(0.0);
      // Putty behind the fingertip goes sideways, never back into the groove.
      float seg = length(ab);
      if (seg > 1e-6) { vec2 md = ab / seg; dir -= md * min(dot(dir, md), 0.0); }
      v += dir * max(ms - prof, 0.0) * rad * 14.0 * uFinger.y * k;
      // Skin warms by contact; a fast drag adds friction heat.
      // Friction scales with speed, so a quick swipe still flips the dye.
      float touch = exp(-q * q * 2.0);
      heat += uDt * uFinger.y * (touch * 6.0 * max(1.2 - heat, 0.0) + g * 9.0 * length(uVel) * max(1.25 - heat, 0.0));
    } else if (uTool < 1.5) {
      // The hairdryer warms a wide patch and blows it outward a little.
      float wide = exp(-q * q * 0.05);
      heat += uDt * wide * 1.6 * max(1.2 - heat, 0.0);
      v += (dist > 1e-6 ? dv / dist : vec2(0.0)) * wide * smoothstep(0.0, rad * 3.0, dist) * 0.003 * k;
    } else if (uTool < 2.5) {
      // The ice pack chills a wide patch below the resting heat.
      float wide = exp(-q * q * 0.08);
      heat = mix(heat, -0.6, 1.0 - pow(1.0 - 0.07 * wide, k));
    } else if (uTool < 3.5) {
      // The magnet draws iron putty towards itself.
      float reach = exp(-dist * dist / (22.0 * rad * rad));
      v -= (dist > rad * 0.3 ? dv / dist : vec2(0.0)) * reach * 0.16 * k;
    } else if (uTool < 4.5) {
      // Stretch: a wide grip drags the putty, and thin necks snap.
      float grip = exp(-q * q * 0.3);
      v = mix(v, uVel * 1.1, 1.0 - pow(1.0 - grip * 0.55, k));
      // Pulled putty loses its ripples, so the drag leaves no ribs.
      m += 0.12 * k * grip * (l.g + r.g + d.g + u.g - 4.0 * s.g);
      heat += uDt * grip * 1.2 * length(uVel) * max(1.2 - heat, 0.0);
      // A thin neck drains away and snaps.
      if (m < 0.32 && grip > 0.05 && length(uVel) > 0.15) { m = 0.0; cut = true; }
    }
  }

  // The handprint presses the hand outline down and warms it.
  if (uHand.w > 0.0) {
    vec2 hq = (p - uHand.xy) / uHand.z;
    float sd = hand(hq) * uHand.z, e = 0.004;
    vec2 gq = vec2(hand(hq + vec2(e, 0.0)) - hand(hq - vec2(e, 0.0)), hand(hq + vec2(0.0, e)) - hand(hq - vec2(0.0, e)));
    float prof = 0.6 + max(sd, 0.0) * 60.0;
    float ex = max(ms - prof, 0.0) * uHand.w;
    // Only a band at the outline flows out; that builds the rim.
    float band = smoothstep(-0.014, -0.004, sd);
    v += normalize(gq + 1e-7) * ex * 0.35 * band * k;
    // The flat of the hand presses the inside down directly.
    m -= max(m - prof, 0.0) * uHand.w * mix(0.08, 0.02, band) * k;
    heat += uDt * uHand.w * smoothstep(0.004, -0.004, sd) * 2.2 * max(1.2 - heat, 0.0);
  }

  // A poke opens a hole and raises a small collar.
  if (uPoke.z > 0.0) {
    float dp = length(p - uPoke.xy) / uPoke.z;
    if (dp < 1.0) { m = 0.0; cut = true; }
    else if (dp < 2.0 && m > 0.08) m += 0.5 * (2.0 - dp);
  }

  v /= max(1.0, length(v) / 3.0);
  // Worn putty keeps a thin floor; holes stay open.
  float lo = (s.g < 0.08 || cut) ? 0.0 : 0.2;
  o = vec4(clamp(heat, -0.6, 1.25), clamp(m, lo, 4.0), v);
}`;

// A fresh slab: cold, at rest, with a faint low lumpiness.
const INIT = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform float uAspect, uSeed;
${LIB}
void main() {
  vec2 p = vUv * vec2(uAspect, 1.0);
  // A fresh slab is 1.7 units thick, so there is plenty to smear.
  float m = 1.7 + 0.08 * (vnoise(p * 4.0 + uSeed) - 0.5) + 0.03 * (vnoise(p * 11.0 - uSeed) - 0.5);
  o = vec4(0.0, m, 0.0, 0.0);
}`;

// A resize stretches the old slab onto the new grid.
const COPY = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uState;
void main() { o = texture(uState, vUv); }`;

// Fold: the flap on the grab side flips over its crease.
const FOLD = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uState;
uniform vec2 uA, uB;
uniform float uAspect;
void main() {
  vec2 A = vec2(uAspect, 1.0), p = vUv * A;
  vec2 dir = normalize(uB - uA);
  float side = dot(p - (uA + uB) * 0.5, dir);
  vec4 s = texture(uState, vUv);
  // The mirror spot across the crease.
  vec2 q = (p - 2.0 * side * dir) / A;
  bool inside = q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0;
  vec4 f = inside ? texture(uState, q) : vec4(0.0);
  // The lifted side is bare table; the far side gains the flap.
  if (side < 0.0) { if (inside) s = vec4(0.0); }
  else if (f.g > 0.08) { s.g = min(s.g + f.g * 0.85, 4.0); s.r = max(s.r, f.r * 0.8); }
  o = s;
}`;

// The table, the slab with a cut bevel, and lit thermochromic putty.
const VIEW = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uState;
uniform vec2 uTexel, uShadow;
uniform vec4 uSlab;
uniform float uRad, uBevel, uDpr, uT0, uTexCss, uHeight, uType;
uniform vec4 uTip, uFold;
uniform vec3 uCold, uHot, uTable, uShade;
${LIB}
float rbox(vec2 p, vec2 c, vec2 h, float r) {
  vec2 q = abs(p - c) - h + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec3 encode(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
// The outline in CSS pixels: thick putty bulges out, pressed putty sinks in.
// A slow wobble makes the outline hand-rolled, not machine-cut.
float grow(vec2 px) {
  vec2 uv = clamp((px - uSlab.xy) / (uSlab.zw - uSlab.xy), 0.0, 1.0);
  vec2 q = px / uDpr;
  float m = clamp(texture(uState, uv).g, 0.2, 4.0);
  return (m - 1.7) * 4.0 + (vnoise(q * 0.045) - 0.5) * 2.2 + (vnoise(q * 0.13 + 7.0) - 0.5) * 0.8;
}
void main() {
  vec2 px = gl_FragCoord.xy;
  vec2 c = (uSlab.xy + uSlab.zw) * 0.5, h = (uSlab.zw - uSlab.xy) * 0.5;
  float sd = rbox(px, c, h, uRad) - grow(px) * uDpr;
  // The slab casts a hard offset block, not a soft shadow.
  float sh = rbox(px - uShadow, c, h, uRad) - grow(px - uShadow) * uDpr;
  vec3 col = mix(uTable, uShade, clamp(0.5 - sh, 0.0, 1.0));
  // A soft contact line grounds the slab on the table.
  col *= 1.0 - 0.4 * exp(-max(sd, 0.0) / (4.0 * uDpr));
  bool glitter = abs(uType - 1.0) < 0.5, magnetic = abs(uType - 2.0) < 0.5;
  bool glow = abs(uType - 3.0) < 0.5, glass = abs(uType - 4.0) < 0.5;
  // Glow putty sits in a dark room.
  if (glow) col *= 0.55;

  if (sd < 1.0) {
    vec2 uv = clamp((px - uSlab.xy) / (uSlab.zw - uSlab.xy), 0.0, 1.0);
    vec2 tx = uTexel;
    vec4 s = texture(uState, uv);
    vec4 l = texture(uState, uv - vec2(tx.x, 0.0)), r = texture(uState, uv + vec2(tx.x, 0.0));
    vec4 d = texture(uState, uv - vec2(0.0, tx.y)), u = texture(uState, uv + vec2(0.0, tx.y));
    float heat = s.r, m = s.g;
    // Gradients are per texel, from samples one texel apart.
    vec2 gm = vec2(r.g - l.g, u.g - d.g) * 0.5;

    // A leuco dye over the base pigment turns clear as it warms.
    // A wide ring of heat samples feathers the edge in space.
    float hk = 5.0;
    float hr = (texture(uState, uv + vec2(tx.x, tx.y) * hk).r + texture(uState, uv - vec2(tx.x, tx.y) * hk).r
              + texture(uState, uv + vec2(tx.x, -tx.y) * hk).r + texture(uState, uv - vec2(tx.x, -tx.y) * hk).r
              + texture(uState, uv + vec2(tx.x * hk * 1.4, 0.0)).r + texture(uState, uv - vec2(tx.x * hk * 1.4, 0.0)).r
              + texture(uState, uv + vec2(0.0, tx.y * hk * 1.4)).r + texture(uState, uv - vec2(0.0, tx.y * hk * 1.4)).r) * 0.125;
    float hf = mix(heat, hr, 0.55);
    // Pigment grains switch at slightly different heats, so the feather is uneven.
    vec2 pc0 = px / uDpr;
    float th = uT0 + (vnoise(pc0 * 0.11) - 0.5) * 0.05 + (vnoise(pc0 * 0.45 + 31.0) - 0.5) * 0.015;
    // The dye clears over a wide heat band, so the colour fades out softly.
    float clear = smoothstep(th - 0.24, th + 0.08, hf);
    // Dye absorbance follows Beer-Lambert, so midtones mix like paint.
    vec3 dye = clamp(uCold / max(uHot, vec3(1e-4)), 0.003, 6.0);
    vec3 alb = uHot * pow(dye, vec3(1.0 - clear));
    // Only putty pressed near the table goes darker; ridges hold more pigment.
    alb = mix(alb * 0.78, alb, smoothstep(0.2, 0.55, m)) * (1.0 + 0.06 * clamp(m - 1.7, -0.5, 1.2));
    // Hand-mixed pigment is faintly mottled, never one flat fill.
    alb *= 1.0 + (vnoise(pc0 * 0.02) - 0.5) * 0.07 + (vnoise(pc0 * 0.08 + 3.0) - 0.5) * 0.035;

    // Magnetic putty is iron dust: dark grey with bright grains.
    if (magnetic) alb = mix(vec3(0.014, 0.016, 0.022), alb, 0.05) + step(0.94, hash(floor(pc0 / 2.0))) * 0.04;
    // Glow putty is pale by day and dim in the dark.
    float emit = glow ? smoothstep(0.02, 0.9, max(hf, 0.0)) : 0.0;
    if (glow) alb = mix(alb, vec3(0.3, 0.55, 0.3), 0.85) * 0.055;
    // Clear putty shows the table through its thin parts.
    if (glass) alb = mix(vec3(0.09, 0.11, 0.15), alb, 0.3 + 0.3 * clamp(m * 0.5, 0.0, 1.0));

    // The surface slope comes from the thickness gradient.
    vec2 slope = -gm * uHeight / uTexCss;
    // Two octaves of fine grain keep the surface matte.
    slope += (vec2(vnoise(pc0 * 0.9), vnoise(pc0 * 0.9 + 17.0)) - 0.5) * 0.05
           + (vec2(vnoise(pc0 * 2.3 + 5.0), vnoise(pc0 * 2.3 + 41.0)) - 0.5) * 0.025;
    // The edge rolls over in a quarter-round lip, lower where the putty is thin.
    // The lip is never wider than the corner, so the corners have no seam.
    vec2 ge = vec2(rbox(px + vec2(1.0, 0.0), c, h, uRad) - rbox(px - vec2(1.0, 0.0), c, h, uRad),
                   rbox(px + vec2(0.0, 1.0), c, h, uRad) - rbox(px - vec2(0.0, 1.0), c, h, uRad));
    vec2 outw = normalize(ge + 1e-6);
    float lipW = uBevel * mix(0.5, 1.0, smoothstep(0.3, 1.2, m));
    float lip = 1.0 - clamp(-sd / lipW, 0.0, 1.0);
    float rise = sqrt(max(1.0 - lip * lip, 0.0));
    slope += outw * min(lip / max(rise, 0.15), 6.0);
    vec3 n = normalize(vec3(slope, 1.0));

    // Cavities darken and crests lift, from a wider ring of samples.
    float k = 3.0;
    float ring = (texture(uState, uv + vec2(tx.x * k, 0.0)).g + texture(uState, uv - vec2(tx.x * k, 0.0)).g
                + texture(uState, uv + vec2(0.0, tx.y * k)).g + texture(uState, uv - vec2(0.0, tx.y * k)).g) * 0.25;
    float ao = clamp(1.0 - (ring - m) * 1.6, 0.62, 1.12);
    // The foot of the lip sits in the table's shadow.
    ao *= mix(0.66, 1.0, smoothstep(0.55, 1.0, rise));

    vec3 L = normalize(vec3(-0.45, 0.55, 0.72)), V = vec3(0.0, 0.0, 1.0), H = normalize(L + V);
    float ndl = dot(n, L);
    float wrap = clamp((ndl + 0.5) / 1.5, 0.0, 1.0);
    // Light scatters inside the putty: shade turns deep and saturated, not grey.
    vec3 deep = alb * alb * 1.6;
    vec3 diff = alb * (0.22 + 0.86 * wrap) + deep * (1.0 - wrap) * 0.3;
    // A weak cool fill from low right keeps the shadow side round.
    diff += alb * max(dot(n, normalize(vec3(0.6, -0.45, 0.5))), 0.0) * 0.1;
    // A broad key falls off across the slab, away from the light.
    diff *= mix(0.93, 1.04, clamp(dot(uv - 0.5, vec2(-0.5, 0.5)) + 0.5, 0.0, 1.0));
    float nh = max(dot(n, H), 0.0);
    // Putty is satin: a soft broad sheen and a weak tight one.
    float spec = pow(nh, 20.0) * 0.07 + pow(nh, 90.0) * 0.08;
    float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 3.0) * 0.14;
    vec3 pc = diff * ao + spec + fres * mix(alb, vec3(0.9), 0.3);
    if (glitter) {
      // Each flake has its own tilt, so dents make them flash.
      vec2 gq = pc0 / 4.5, cell = floor(gq);
      vec2 gf = fract(gq) - 0.5 - (vec2(hash(cell + 4.0), hash(cell + 8.0)) - 0.5) * 0.4;
      vec3 fn = normalize(n + vec3(hash(cell) - 0.5, hash(cell + 3.1) - 0.5, 0.0) * 1.7);
      float sp = pow(max(dot(fn, H), 0.0), 40.0) * step(0.72, hash(cell + 9.0));
      sp *= 1.0 - smoothstep(0.18, 0.34, length(gf));
      pc += sp * mix(vec3(1.0), uHot * 1.6, hash(cell + 17.0)) * 1.1;
    }
    if (magnetic) pc += pow(nh, 14.0) * 0.09 + pow(nh, 70.0) * 0.25;
    if (glass) {
      // Flakes float at two depths, so they shift with the slope.
      for (int i = 0; i < 2; i++) {
        float size = i == 0 ? 20.0 : 32.0;
        vec2 q = (pc0 + n.xy * (i == 0 ? 6.0 : 14.0)) / size + float(i) * 0.37;
        vec2 cell = floor(q), f = fract(q) - 0.5 - (vec2(hash(cell + 2.0), hash(cell + 5.0)) - 0.5) * 0.4;
        float tilt = hash(cell + 13.0) * 1.6 - 0.8;
        float disc = 1.0 - smoothstep(0.22, 0.3, max(abs(f.x + f.y * tilt), abs(f.y - f.x * tilt) * 2.2));
        float hu = hash(cell + 11.0);
        vec3 flake = (hu < 0.33 ? uHot * 1.5 : hu < 0.66 ? vec3(0.55, 0.85, 1.0) : vec3(1.0, 0.82, 0.45)) * (0.55 + 1.3 * pow(nh, 8.0));
        pc = mix(pc, flake, disc * step(0.66, hash(cell + float(i) * 7.0)) * (i == 0 ? 0.75 : 0.35));
      }
      pc += pow(nh, 90.0) * 0.35 + fres * 1.6;
    }
    // Warm glow putty shines.
    pc += vec3(0.16, 1.0, 0.42) * emit * 0.8 * (0.85 + 0.15 * ao);
    // Chilled putty grows a speckled frost.
    float frost = smoothstep(0.02, 0.45, -hf) * (0.25 + 0.55 * vnoise(pc0 * 0.35) * vnoise(pc0 * 0.09 + 3.0) * 2.0);
    pc = mix(pc, vec3(0.55, 0.72, 0.86) * (0.6 + 0.6 * wrap), clamp(frost, 0.0, 0.85));
    pc += (hash(floor(px / uDpr)) - 0.5) * 0.012;
    // Bare spots show the table, with a soft shade at the hole's foot.
    // A blurred thickness keeps the hole edge smooth, not stepped.
    float mb = (m * 4.0 + l.g + r.g + d.g + u.g) / 8.0;
    float solid = smoothstep(0.05, 0.2, mb);
    // Putty casts the same offset shadow into its holes as onto the table.
    vec2 so = uShadow / (uSlab.zw - uSlab.xy);
    float occ = smoothstep(0.08, 0.25, texture(uState, uv - so).g);
    vec3 hole = mix(uTable, uShade, occ) * (1.0 - 0.3 * smoothstep(0.0, 0.1, mb));
    col = mix(col, mix(hole, pc, solid), clamp(0.5 - sd, 0.0, 1.0));
  }
  if (uFold.z != uFold.x || uFold.w != uFold.y) {
    // A dashed crease shows where the fold lands.
    vec2 dir = normalize(uFold.zw - uFold.xy), rel = px - (uFold.xy + uFold.zw) * 0.5;
    float line = 1.0 - smoothstep(uDpr, 2.5 * uDpr, abs(dot(rel, dir)));
    float dash = step(0.45, fract(dot(rel, vec2(-dir.y, dir.x)) / (14.0 * uDpr)));
    col = mix(col, vec3(1.0), line * dash * 0.65);
  }
  if (uTip.w > 0.0) {
    // The held tool shows its reach as a soft glow and a ring.
    float d = length(px - uTip.xy);
    vec3 tint = uTip.w < 1.5 ? vec3(1.0, 0.42, 0.12) : uTip.w < 2.5 ? vec3(0.45, 0.8, 1.0) : vec3(0.85, 0.86, 0.9);
    float ring = 1.0 - smoothstep(0.8 * uDpr, 2.0 * uDpr, abs(d - uTip.z));
    col += tint * (exp(-d * d / (uTip.z * uTip.z * 0.5)) * 0.14 + ring * 0.5);
  }
  o = vec4(encode(col), 1.0);
}`;

function program(fs: string): Program {
  const p = gl.createProgram();
  if (!p) throw new Error('Cannot create WebGL program');
  const shaders: [number, string][] = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]];
  shaders.forEach(([t, src]) => {
    const sh = gl.createShader(t);
    if (!sh) throw new Error('Cannot create WebGL shader');
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(sh)); fail(); }
    gl.attachShader(p, sh);
  });
  gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p);
  const u: Program['u'] = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const info = gl.getActiveUniform(p, i);
    if (!info) throw new Error('Cannot read WebGL uniform');
    u[info.name] = gl.getUniformLocation(p, info.name);
  }
  return { p, u };
}
const sim = program(SIM), init = program(INIT), copy = program(COPY), view = program(VIEW), folder = program(FOLD);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);
gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

/* ---------- palette ---------- */
let pal: { cold: number[]; hot: number[]; table: number[]; shade: number[] } | null = null;
function setPutty(i: number) {
  const P = PUTTY[i];
  pal = { cold: linFit(P.cold), hot: linFit(P.hot), table: linFit([0.19, 0.035, P.hue]), shade: linFit([0.125, 0.03, P.hue]) };
  // The stage behind the canvas takes the same table colour.
  stage.style.setProperty('--stage', `oklch(0.19 0.035 ${P.hue})`);
}
setPutty(+first);

/* ---------- targets ---------- */
let GW = 0, GH = 0, targets: [Target, Target] | null = null, flip = 0;
function makeTarget(w: number, h: number): Target {
  const tex = gl.createTexture();
  if (!tex) throw new Error('Cannot create WebGL texture');
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, FMT[0], w, h, 0, gl.RGBA, FMT[1], null);
  [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
  [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
  const fb = gl.createFramebuffer();
  if (!fb) throw new Error('Cannot create WebGL framebuffer');
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  return { tex, fb };
}
function pass(prog: Program, dst: Target | null, w: number, h: number, src?: Target) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null); gl.viewport(0, 0, w, h);
  gl.useProgram(prog.p);
  if (src) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex); gl.uniform1i(prog.u.uState, 0); }
}
const draw = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
function knead() {
  if (!targets) throw new Error('Targets are not initialized');
  pass(init, targets[flip], GW, GH);
  gl.uniform1f(init.u.uAspect, GW / GH);
  gl.uniform1f(init.u.uSeed, Math.random() * 100);
  draw();
}
function fold(a: Vec2, b: Vec2) {
  if (!targets) return;
  pass(folder, targets[1 - flip], GW, GH, targets[flip]);
  gl.uniform2f(folder.u.uA, a[0], a[1]); gl.uniform2f(folder.u.uB, b[0], b[1]);
  gl.uniform1f(folder.u.uAspect, GW / GH);
  draw();
  flip = 1 - flip;
}
// A new grid copies the old slab across; the first grid kneads a fresh one.
function grid(w: number, h: number) {
  const old = targets ? targets[flip] : null, next: [Target, Target] = [makeTarget(w, h), makeTarget(w, h)];
  GW = w; GH = h;
  if (old) { pass(copy, next[0], w, h, old); draw(); }
  targets?.forEach(t => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); });
  targets = next; flip = 0;
  if (!old) knead();
}

/* ---------- layout ---------- */
// The slab sits inset on the stage, clear of the bar.
let slab = { x: 0, y: 0, w: 1, h: 1 }, css = { w: 1, h: 1 }, dev = { W: 1, H: 1 }, dpr = 1;
// The strips that the last fit kept clear, in CSS pixels.
let barTop = 0, barFoot = 0;
function fit() {
  const f = fitCanvas(canvas, { budget: 2.2e6 });
  css = { w: f.w, h: f.h }; dev = { W: f.W, H: f.H }; dpr = f.W / f.w;
  const m = Math.round(Math.min(40, Math.max(14, Math.min(f.w, f.h) * 0.04)));
  // The slab keeps a gap from the strips that hold the bar's parts.
  const c = ui.cover();
  barTop = Math.ceil(c.top); barFoot = Math.ceil(c.bottom);
  const above = Math.max(m, barTop + 10), below = Math.max(m, barFoot + 10);
  // A stage too short for the gaps lets the slab run under the bar.
  const sh = f.h - above - below >= 160 ? f.h - above - below : f.h - 2 * m;
  slab = { x: m, y: sh === f.h - 2 * m ? m : above, w: f.w - 2 * m, h: sh };
  // The grid keeps about one texel per 1.5 CSS pixels, 720 at most.
  const tc = Math.max(1.5, Math.max(slab.w, slab.h) / 720);
  const w = Math.round(slab.w / tc), h = Math.round(slab.h / tc);
  // Small resizes keep the grid; a big change moves to a new one.
  if (!targets || Math.abs(w - GW) / GW > 0.2 || Math.abs(h - GH) / GH > 0.2) grid(w, h);
  render();
}

/* ---------- finger and hand ---------- */
// Positions are in slab units: one unit tall, origin bottom left.
const F: { down: boolean; id: number; pos: Vec2; at: Vec2; last: Vec2; vel: Vec2; t: number; anchor: Vec2; still: number; touch: boolean } = { down: false, id: -1, pos: [0, 0], at: [0, 0], last: [0, 0], vel: [0, 0], t: 0, anchor: [0, 0], still: 0, touch: false };
const hand: { on: boolean; c: Vec2; amt: number } = { on: false, c: [0, 0], amt: 0 };
const aspect = () => slab.w / slab.h;
const handSize = () => 0.6 * Math.min(aspect(), 1);

let hb = 0, quiet = 0, frosted = false;
let poke: Vec2 | null = null, tapAt = 0, tapPos: Vec2 = [0, 0], grabbed: Vec2 = [0, 0];
function step() {
  if (!targets) throw new Error('Targets are not initialized');
  const now = performance.now();
  // A finger that stops sending moves has no speed.
  if (now - F.t > 70) F.vel = [0, 0];
  // A still hold of 450 ms presses a handprint.
  if (F.down && tool === 'finger' && !hand.on && now - F.still > 450) {
    hand.on = true; hand.amt = 0;
    hand.c = [F.pos[0], F.pos[1] - 0.07 * handSize()];
    squelch();
  }
  if (hand.on) hand.amt = Math.min(1, hand.amt + DT / 0.7);
  const press = F.down && !hand.on ? 1 : 0;
  const cool = reduced() && !F.down ? 8 : 1;

  // The sim finger eases after the pointer, so sparse events do not stamp.
  F.at = [F.at[0] + (F.pos[0] - F.at[0]) * 0.5, F.at[1] + (F.pos[1] - F.at[1]) * 0.5];
  const rad = (F.touch ? 22 : 18) / slab.h;
  // A fast finger takes substeps of a quarter radius, so its path stays smooth.
  const travel = press ? Math.hypot(F.at[0] - F.last[0], F.at[1] - F.last[1]) : 0;
  const n = Math.min(8, Math.max(1, Math.ceil(travel / (0.25 * rad))));
  const texCss = slab.w / GW;
  for (let i = 0; i < n; i++) {
    pass(sim, targets[1 - flip], GW, GH, targets[flip]);
    const u = sim.u;
    gl.uniform2f(u.uTexel, 1 / GW, 1 / GH);
    gl.uniform1f(u.uAspect, GW / GH);
    gl.uniform1f(u.uDt, DT / n);
    gl.uniform1f(u.uCool, cool);
    gl.uniform1f(u.uYield, 0.03 * texCss);
    gl.uniform1f(u.uDiff, Math.min(0.2, 0.05 * (1.5 / texCss) ** 2));
    const a = i / n, b = (i + 1) / n;
    gl.uniform4f(u.uSeg,
      F.last[0] + (F.at[0] - F.last[0]) * a, F.last[1] + (F.at[1] - F.last[1]) * a,
      F.last[0] + (F.at[0] - F.last[0]) * b, F.last[1] + (F.at[1] - F.last[1]) * b);
    gl.uniform2f(u.uVel, F.vel[0], F.vel[1]);
    gl.uniform2f(u.uFinger, rad, press && tool !== 'fold' && (tool !== 'magnet' || type === 'magnetic') ? 1 : 0);
    gl.uniform1f(u.uTool, toolNo());
    gl.uniform3f(u.uPoke, poke ? poke[0] : 0, poke ? poke[1] : 0, poke && i === 0 ? 14 / slab.h : 0);
    gl.uniform4f(u.uHand, hand.c[0], hand.c[1], handSize(), hand.on ? hand.amt : 0);
    draw();
    flip = 1 - flip;
  }
  poke = null;
  F.last = [...F.at];

  // The heat bound decays at the slowest cooling rate.
  if (F.down && tool === 'ice') frosted = true;
  if (F.down) { hb = 1.25; quiet = 0; } else { hb *= Math.exp(-DT * cool / TAU_MAX); quiet++; }
}

let shown = false;
function render() {
  if (!targets) return;
  if (!pal) throw new Error('Palette is not initialized');
  pass(view, null, dev.W, dev.H, targets[flip]);
  const u = view.u, sx = dev.W / css.w, sy = dev.H / css.h;
  gl.uniform2f(u.uTexel, 1 / GW, 1 / GH);
  gl.uniform4f(u.uSlab, slab.x * sx, (css.h - slab.y - slab.h) * sy, (slab.x + slab.w) * sx, (css.h - slab.y) * sy);
  gl.uniform1f(u.uRad, 22 * sx);
  gl.uniform1f(u.uBevel, 24 * sx);
  gl.uniform2f(u.uShadow, 10 * sx, -13 * sy);
  gl.uniform1f(u.uDpr, sx);
  gl.uniform1f(u.uT0, T0);
  gl.uniform1f(u.uType, typeNo());
  // The tool ring follows the pointer while it is down.
  const held = F.down && tool !== 'finger' && tool !== 'fold';
  const reach = (tool === 'magnet' ? 80 : tool === 'dryer' ? 80 : 65) * sx;
  // Fold preview endpoints in device pixels.
  const devPx = (p: Vec2): Vec2 => [(slab.x + p[0] * slab.h) * sx, (css.h - slab.y - slab.h + p[1] * slab.h) * sy];
  const folding = F.down && tool === 'fold';
  const fa = devPx(folding ? grabbed : [0, 0]), fb = devPx(folding ? F.pos : [0, 0]);
  gl.uniform4f(u.uFold, fa[0], fa[1], fb[0], fb[1]);
  gl.uniform4f(u.uTip, (slab.x + F.pos[0] * slab.h) * sx, (css.h - slab.y - slab.h + F.pos[1] * slab.h) * sy, reach, held && tool !== 'pinch' ? toolNo() : 0);
  gl.uniform1f(u.uTexCss, slab.w / GW);
  gl.uniform1f(u.uHeight, HEIGHT_PX);
  gl.uniform3f(u.uCold, pal.cold[0], pal.cold[1], pal.cold[2]); gl.uniform3f(u.uHot, pal.hot[0], pal.hot[1], pal.hot[2]);
  gl.uniform3f(u.uTable, pal.table[0], pal.table[1], pal.table[2]); gl.uniform3f(u.uShade, pal.shade[0], pal.shade[1], pal.shade[2]);
  draw();
  if (!shown) { shown = true; mark('first-frame'); }
}

/* ---------- sound ---------- */
// Tone runs on the kit's context and output, so mute and sleep still hold.
const kit = audioKit({ gain: 0.45, noiseSeconds: 0 });
let V: Voices | null = null, T: ToneModule | null = null, toneLoad: Promise<void> | null = null;
// The first live call starts the load; voices answer once it lands.
function voices() {
  if (!kit.live()) return null;
  if (V) return V;
  toneLoad ||= kit.tone().then(m => {
    toneLoad = null;
    if (m && !V) { T = m; V = buildVoices(); }
  });
  return null;
}
function buildVoices(): Voices {
  if (!T || !kit.out) throw new Error('Tone is not initialized');
  // A press gives a short noise burst through a resonant low pass.
  const sqf = new T.Filter({ type: 'lowpass', Q: 6, frequency: 300 }).connect(kit.out);
  const sq = new T.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.05, decay: 0.22, sustain: 0, release: 0.02 }, volume: -9 }).connect(sqf);
  // The handprint gives a slower, darker squelch over a soft thump.
  const slf = new T.Filter({ type: 'lowpass', Q: 9, frequency: 900 }).connect(kit.out);
  const sl = new T.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.08, decay: 0.5, sustain: 0, release: 0.05 }, volume: -6 }).connect(slf);
  const thump = new T.MembraneSynth({ pitchDecay: 0.3, octaves: 1, envelope: { attack: 0.02, decay: 0.33, sustain: 0, release: 0.05 }, volume: -10 }).connect(kit.out);
  // The rub bed runs all the time at zero gain; drag speed opens it.
  const rg = new T.Gain(0).connect(kit.out);
  const rf = new T.Filter({ type: 'bandpass', Q: 1.4, frequency: 300 }).connect(rg);
  new T.Noise('white').connect(rf).start();
  return { sq, sqf, sl, slf, thump, rg, rf };
}
// A soft squish when the putty is pressed.
function squish() {
  const v = voices(); if (!v) return;
  if (!T) throw new Error('Tone is not initialized');
  const t = T.now();
  v.sqf.frequency.cancelScheduledValues(t).setValueAtTime(300, t).exponentialRampToValueAtTime(1400, t + 0.15);
  v.sq.triggerAttackRelease(0.28, t);
}
// The handprint gives a deep, slow squelch and a soft thump.
function squelch() {
  const v = voices(); if (!v) return;
  if (!T) throw new Error('Tone is not initialized');
  const t = T.now();
  v.slf.frequency.cancelScheduledValues(t).setValueAtTime(900, t).exponentialRampToValueAtTime(160, t + 0.5);
  v.sl.triggerAttackRelease(0.6, t);
  v.thump.triggerAttackRelease(55, 0.35, t);
}
// A rub bed of filtered noise follows the drag speed.
function rubTo(s: number) {
  const v = s > 0 ? voices() : V;
  if (!v) return;
  v.rg.gain.rampTo(s * 0.2, 0.05);
  v.rf.frequency.rampTo(240 + s * 760, 0.08);
}

/* ---------- loop ---------- */
// Steps run at 60 Hz from an accumulator; the loop sleeps once all is cold.
let raf = 0, prev = 0, acc = 0, visible = true;
const idle = () => !F.down && quiet > (reduced() ? 30 : 150) && hb < (frosted ? 0.06 : T0 - 0.03);
function frame(now: number) {
  raf = 0;
  acc += prev ? Math.min(0.1, (now - prev) / 1000) : DT;
  prev = now;
  let n = 0;
  while (acc >= DT && n < 4) { step(); acc -= DT; n++; }
  if (n === 4) acc = 0;
  render();
  // The hairdryer roars evenly while held; the finger rubs with speed.
  rubTo(!F.down || hand.on ? 0 : tool === 'dryer' ? 1 : tool === 'finger' ? Math.min(1, Math.hypot(...F.vel) / 1.2) : 0);
  // Reduced motion keeps the loop for direct drags and a fast cool only.
  if (visible && !idle()) raf = requestAnimationFrame(frame);
  else { prev = 0; acc = 0; kit.rest(() => !raf); }
}
function wake() { if (!raf && visible) raf = requestAnimationFrame(frame); }
whenVisible(stage, (v: boolean) => { visible = v; if (v) wake(); });

/* ---------- input ---------- */
function at(e: PointerEvent): Vec2 {
  const r = canvas.getBoundingClientRect();
  return [(e.clientX - r.left - slab.x) / slab.h, 1 - (e.clientY - r.top - slab.y) / slab.h];
}
canvas.addEventListener('pointerdown', e => {
  if (F.down) return;
  ui.action('clear').disabled = false;
  canvas.setPointerCapture(e.pointerId);
  const p = at(e);
  Object.assign(F, { down: true, id: e.pointerId, pos: p, at: p, last: p, vel: [0, 0], t: performance.now(), anchor: [e.clientX, e.clientY], still: performance.now(), touch: e.pointerType !== 'mouse' });
  hb = 1.25; quiet = 0;
  grabbed = p;
  if (tool === 'finger') {
    // Two quick taps on one spot poke a hole.
    const now = performance.now();
    if (now - tapAt < 350 && Math.hypot(e.clientX - tapPos[0], e.clientY - tapPos[1]) < 24) { poke = p; tapAt = 0; squelch(); }
    else { tapAt = now; tapPos = [e.clientX, e.clientY]; squish(); }
  }
  wake();
});
canvas.addEventListener('pointermove', e => {
  if (!F.down || e.pointerId !== F.id) return;
  const p = at(e), now = performance.now(), dt = (now - F.t) / 1000;
  if (dt > 0.004) {
    // Speed is smoothed and capped in slab units per second.
    let vx = (p[0] - F.pos[0]) / dt, vy = (p[1] - F.pos[1]) / dt;
    const k = Math.min(1, 2.5 / Math.max(1e-6, Math.hypot(vx, vy)));
    vx *= k; vy *= k;
    F.vel = [F.vel[0] * 0.5 + vx * 0.5, F.vel[1] * 0.5 + vy * 0.5];
    F.t = now;
  }
  F.pos = p;
  // Moving off the anchor restarts the hold timer and lifts the hand.
  if (Math.hypot(e.clientX - F.anchor[0], e.clientY - F.anchor[1]) > 7) {
    F.anchor = [e.clientX, e.clientY]; F.still = now;
    if (hand.on) { hand.on = false; F.at = [...p]; F.last = [...p]; }
  }
  wake();
});
const lift = (e: PointerEvent) => {
  if (e.pointerId !== F.id) return;
  F.down = false; F.id = -1; F.vel = [0, 0]; hand.on = false;
  // A fold drag longer than a finger's width flips the flap.
  if (tool === 'fold' && e.type === 'pointerup') {
    const p = at(e);
    if (Math.hypot(p[0] - grabbed[0], p[1] - grabbed[1]) > 0.08) { fold(grabbed, p); hb = 1.25; quiet = 0; squelch(); }
  }
  render(); wake();
};
canvas.addEventListener('pointerup', lift);
canvas.addEventListener('pointercancel', lift);

act.pick = (v: string) => {
  setPutty(+v); render();
  try { localStorage.setItem(PICK_KEY, v); } catch {}
};
act.type = (v: string) => {
  type = v; render();
  try { localStorage.setItem(TYPE_KEY, v); } catch {}
};
act.tool = (v: string) => {
  tool = v;
  // The magnet only moves iron putty.
  if (v === 'magnet' && type !== 'magnetic') act.type('magnetic');
};
// Clear kneads a fresh, cold slab; it rests until the next touch.
act.clear = () => { knead(); hb = 0; frosted = false; render(); ui.action('clear').disabled = true; };
ui.action('clear').disabled = true;

new ResizeObserver(fit).observe(stage);
// Bar v3 mounts late and can wrap; new strips refit the slab.
ui.onCover(() => {
  const c = ui.cover();
  if (Math.ceil(c.top) !== barTop || Math.ceil(c.bottom) !== barFoot) fit();
});
onQuality(fit);
fit();
