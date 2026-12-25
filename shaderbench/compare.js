// The Shader bench's Copies data: each toy's own copy of a shared shader, the knobs and the backdrops the side-by-side checks run on.
// Moved from the page's inline script with no change (stimming-xx3m).
import { gradePass } from '../shared/grade.js';

/* ---------- knobs ---------- */
// Each knob: label, low, high, step, and the value that changes nothing.
export const KNOBS = {
  gain: ['Gain', 0, 3, 0.01, 1], size: ['Size', 0.1, 2, 0.01, 1], band: ['Band', 0, 1, 0.01, 0], hard: ['Hard', 0, 1, 0.01, 0],
  streak: ['Streak', 0, 3, 0.01, 1], ghost: ['Ghosts', 0, 3, 0.01, 1], spread: ['Spread', 0.3, 2, 0.01, 1], warm: ['Warmth', -1, 1, 0.01, 0],
  len: ['Length', 0.05, 1.5, 0.01, 0.35], thin: ['Thinness', 20, 400, 1, 160], extra: ['More ghosts', 0, 3, 0.01, 0], orb: ['Orb', 0, 3, 0.01, 1],
  kVeil: ['Veil', 0, 3, 0.01, 1], kStreak: ['Streak', 0, 3, 0.01, 1], kGhost: ['Ghosts', 0, 3, 0.01, 1], bSize: ['Size', 0.1, 2, 0.01, 1],
  tintK: ['Tint', 0, 40, 0.1, 1], vig: ['Vignette', 0, 1, 0.01, 0.5], vigIn: ['Inner edge', 0, 1, 0.01, 0.4], grain: ['Grain', 0, 0.3, 0.001, 0.03],
  seed: ['Grain seed', 0, 20, 1, 0], box: ['Letterbox', 0, 1, 1, 0], flick: ['Flicker', -0.1, 0.1, 0.001, 0],
  starsK: ['Stars', 0, 3, 0.01, 1], sunAz: ['Sun bearing', -3.14, 3.14, 0.01, 0.6], hazeD: ['Haze', 0, 0.003, 0.00005, 0.0006], hazeH: ['Haze height', 20, 400, 1, 120],
  expo: ['Exposure', 0.2, 3, 0.01, 1],
};
export const FXS = { flare: 'Lens flare', grade: 'Grade', sky: 'Sky and haze', output: 'Output', glow: 'Glow' };
// The lab's tint at Tint 1: the night-scene toys' haze lift.
export const TINT = [0.0008, 0.0009, 0.0014];
export const uName = k => 'u' + k[0].toUpperCase() + k.slice(1);
export const LIGHTS = {
  sun: ['Low sun', [1.0, 0.72, 0.45]], white: ['White lamp', [1.0, 1.0, 1.0]], burst: ['Red burst', [1.6, 0.35, 0.2]],
  cyan: ['Cyan', [0.3, 0.9, 1.0]], violet: ['Violet', [0.7, 0.4, 1.0]],
};
export const BACKS = ['Dusk', 'Night', 'Grey card', 'Day sky'];

/* ---------- lens flare: the copies ---------- */
// A is the toy's own math, with its uniforms renamed to the lab's.
// B draws the same flare from shared/flare.js.
// Left out of both: each toy's cover test, vignette and grade.
export const WALKER_A = `
  const vec3 ORANGE = vec3(1.0, 0.42, 0.1);
  vec3 col = uCol;
  vec2 d = uv - uSrc;
  float ax = d.x * uAsp, ay = d.y;
  float r = length(vec2(ax * 0.6, ay));
  vec3 add = col * (0.025 * exp(-r * 1.5) + 0.08 * exp(-r * 5.0) + 0.4 * exp(-r * 22.0));
  float tall = 1.0 + 3.0 * uBand;
  float line = mix(0.9, 0.45, uBand) * exp(-abs(ay) * 34.0 / tall) + 0.3 * exp(-abs(ay) * 9.0 / tall) + mix(0.07, 0.16, uBand) * exp(-abs(ay) * 2.6 / tall);
  line = mix(line, 1.6 * exp(-abs(ay) * 220.0) + 0.12 * exp(-abs(ay) * 30.0), uHard);
  vec3 streak = mix(mix(col, vec3(0.85, 0.8, 1.0), 0.25), col, uBand) * line * exp(-abs(ax) / 1.4);
  vec2 toC = vec2(0.5) - uSrc;
  vec3 gs[4];
  gs[0] = vec3(0.7, 0.05, 0.9); gs[1] = vec3(1.4, 0.09, 0.6); gs[2] = vec3(2.2, 0.15, 0.4); gs[3] = vec3(-0.45, 0.03, 0.5);
  for (int i = 0; i < 4; i++) {
    vec2 g = (uv - (uSrc + toC * gs[i].x)) * vec2(uAsp, 1.0);
    float gr = sqrt(dot(g, g)) / gs[i].y;
    add += mix(col, col * ORANGE, 0.4) * exp(-gr * gr) * gs[i].z * 0.12 * (1.0 - uHard);
  }
  add *= uGain;
  add += streak * uGain;
  vec3 c = 1.0 - (1.0 - base) * (1.0 - min(add, 1.0));
  float lum = clamp(dot(add, vec3(0.3, 0.5, 0.2)) * 2.2, 0.0, 1.0);
  return mix(c, mix(base, uCol * 0.55, lum), uBand * 0.6);`;

export const PRESETS = [
  {
    id: 'look', name: 'Look rule, one call', a: 'Beach walker', b: 'flFlare()', light: 'sun',
    knobs: { gain: 1 }, bOnly: { bSize: 1, kVeil: 1, kStreak: 1, kGhost: 1 },
    A: WALKER_A,
    B: `
  vec3 add = flFlare(uv, uSrc, uAsp, uCol, uBSize, vec3(uKVeil, uKStreak, uKGhost));
  return flScreen(base, add * uGain);`,
  },
  {
    id: 'walker', name: 'Beach walker', a: 'Beach walker', b: 'Parts', light: 'sun',
    knobs: { gain: 1, band: 0, hard: 0 },
    A: WALKER_A,
    B: `
  vec2 d = flOffset(uv, uSrc, uAsp, 1.0);
  float tall = 1.0 + 3.0 * uBand;
  float soft = flStreak(d, vec3(mix(0.9, 0.45, uBand), 0.3, mix(0.07, 0.16, uBand)), vec3(34.0, 9.0, 2.6) / tall, 1.4);
  float hard = flStreak(d, vec3(1.6, 0.12, 0.0), vec3(220.0, 30.0, 1.0), 1.4);
  vec3 add = uCol * flVeil(d, FL_VEIL);
  add += mix(uCol, uCol * FL_ORANGE, 0.4) * flGhosts(uv, uSrc, uAsp, 1.0, 1.0, 1.0) * 0.12 * (1.0 - uHard);
  add += mix(mix(uCol, FL_COOL, 0.25), uCol, uBand) * mix(soft, hard, uHard);
  add *= uGain;
  vec3 c = flScreen(base, add);
  // Beach walker's own: deep bands tint the frame.
  float lum = clamp(dot(add, vec3(0.3, 0.5, 0.2)) * 2.2, 0.0, 1.0);
  return mix(c, mix(base, uCol * 0.55, lum), uBand * 0.6);`,
  },
  {
    id: 'window', name: 'Window seat', a: 'Window seat', b: 'Parts', light: 'white',
    knobs: { gain: 1, size: 0.6, streak: 1, extra: 0 },
    A: `
  const vec3 ORANGE = vec3(1.0, 0.42, 0.1);
  float aspect = uAsp;
  vec3 col = uCol;
  float streak = uStreak;
  vec2 sp = uSrc;
  vec2 d = (uv - sp) / uSize;
  float ax = d.x * aspect, ay = d.y;
  float r = length(vec2(ax * 0.6, ay));
  vec3 a = col * (0.025 * exp(-r * 1.5) + 0.08 * exp(-r * 5.0) + 0.4 * exp(-r * 22.0));
  float line = 0.9 * exp(-abs(ay) * 40.0) + 0.25 * exp(-abs(ay) * 12.0);
  a += mix(col, vec3(0.85, 0.8, 1.0), 0.25) * line * exp(-abs(ax) / (0.18 * uSize)) * streak;
  vec2 toC = vec2(0.5) - sp;
  for (int k = 0; k < 4; k++) {
    vec3 gs = k == 0 ? vec3(0.7, 0.05, 0.9) : k == 1 ? vec3(1.4, 0.09, 0.6) : k == 2 ? vec3(2.2, 0.15, 0.4) : vec3(-0.45, 0.03, 0.5);
    vec2 g = (uv - (sp + toC * gs.x)) * vec2(aspect, 1.0);
    float gr = length(g) / (gs.y * uSize);
    a += mix(col, col * ORANGE, 0.4) * exp(-gr * gr) * gs.z * 0.12 * (0.3 + 0.7 * streak) * (1.0 + uExtra);
  }
  vec3 add = a * uGain;
  return 1.0 - (1.0 - base) * (1.0 - min(add, 1.0));`,
    B: `
  vec2 d = flOffset(uv, uSrc, uAsp, uSize);
  vec3 add = uCol * flVeil(d, FL_VEIL);
  add += mix(uCol, FL_COOL, 0.25) * flStreak(d, vec3(0.9, 0.25, 0.0), vec3(40.0, 12.0, 1.0), 0.18 * uSize) * uStreak;
  add += mix(uCol, uCol * FL_ORANGE, 0.4) * flGhosts(uv, uSrc, uAsp, uSize, 1.0, 1.0) * 0.12 * (0.3 + 0.7 * uStreak) * (1.0 + uExtra);
  return flScreen(base, add * uGain);`,
  },
  {
    id: 'bread', name: 'Broodautomaat', a: 'Broodautomaat', b: 'Parts', light: 'white',
    knobs: { gain: 1 },
    A: `
  vec2 d = uv - uSrc;
  float ax = d.x * uAsp, ay = d.y;
  float r = length(vec2(ax * 0.6, ay));
  vec3 add = uCol * (0.02 * exp(-r * 1.5) + 0.06 * exp(-r * 5.0) + 0.3 * exp(-r * 22.0));
  float line = 0.4 * exp(-abs(ay) * 130.0) + 0.12 * exp(-abs(ay) * 20.0) + 0.03 * exp(-abs(ay) * 4.0);
  add += mix(uCol, vec3(0.55, 0.72, 1.0), 0.45) * line * exp(-abs(ax) / 1.1);
  vec2 toC = vec2(0.5) - uSrc;
  vec3 gs[4];
  gs[0] = vec3(0.7, 0.05, 0.9); gs[1] = vec3(1.4, 0.09, 0.6); gs[2] = vec3(2.2, 0.15, 0.4); gs[3] = vec3(-0.45, 0.03, 0.5);
  for (int i = 0; i < 4; i++) {
    vec2 g = (uv - (uSrc + toC * gs[i].x)) * vec2(uAsp, 1.0);
    float gr = length(g) / gs[i].y;
    add += mix(uCol, uCol * vec3(1.0, 0.5, 0.2), 0.4) * exp(-gr * gr) * gs[i].z * 0.1;
  }
  add *= uGain;
  return base + add * (1.0 - clamp(base, 0.0, 1.0));`,
    B: `
  vec2 d = flOffset(uv, uSrc, uAsp, 1.0);
  vec3 add = uCol * flVeil(d, vec3(0.02, 0.06, 0.3));
  add += mix(uCol, vec3(0.55, 0.72, 1.0), 0.45) * flStreak(d, vec3(0.4, 0.12, 0.03), vec3(130.0, 20.0, 4.0), 1.1);
  add += mix(uCol, uCol * vec3(1.0, 0.5, 0.2), 0.4) * flGhosts(uv, uSrc, uAsp, 1.0, 1.0, 1.0) * 0.1;
  add *= uGain;
  // Broodautomaat's own blend.
  return base + add * (1.0 - clamp(base, 0.0, 1.0));`,
  },
  {
    id: 'burst', name: 'Fireworks, Coast and meteor', a: 'Fireworks', b: 'Parts', light: 'burst',
    knobs: { streak: 1, len: 0.35, thin: 160, warm: 0.2, ghost: 1, spread: 1 },
    pre: `
// Blue never exceeds green; green never exceeds red.
vec3 warm(vec3 c) { float g = min(c.g, c.r); return vec3(c.r, g, min(c.b, g)); }`,
    A: `
  vec3 c = base;
  vec2 p = uSrc;
  vec3 tint = mix(uCol, uWarm > 0.0 ? vec3(1.0, 0.42, 0.1) : vec3(1.0, 0.93, 0.8), clamp(abs(uWarm), 0.0, 1.0));
  vec3 col = warm(max(tint, 0.0));
  vec2 d = uv - p;
  float ax = d.x * uAsp, ay = abs(d.y);
  float line = exp(-ay * uThin) + 0.3 * exp(-ay * uThin * 0.08);
  c += col * line * exp(-abs(ax) / uLen) * uStreak;
  vec2 tc = (vec2(0.5) - p) * uSpread;
  vec2 g0 = (uv - p - tc * 0.7) * vec2(uAsp, 1.0);
  vec2 g1 = (uv - p - tc * 1.4) * vec2(uAsp, 1.0);
  vec2 g2 = (uv - p - tc * 2.2) * vec2(uAsp, 1.0);
  float gs = 0.9 * exp(-dot(g0, g0) / 0.0025) + 0.6 * exp(-dot(g1, g1) / 0.0081) + 0.4 * exp(-dot(g2, g2) / 0.0225);
  c += col * gs * uGhost * 0.06;
  return c;`,
    B: `
  vec3 col = flWarm(uCol, uWarm);
  vec2 d = flOffset(uv, uSrc, uAsp, 1.0);
  vec3 add = col * flStreak(d, vec3(1.0, 0.3, 0.0), vec3(uThin, uThin * 0.08, 1.0), uLen) * uStreak;
  add += col * flGhosts(uv, uSrc, uAsp, 1.0, uSpread, 0.0) * 0.06 * uGhost;
  // This flare adds light before bloom; it does not screen.
  return base + add;`,
  },
  {
    id: 'buoy', name: 'Anamorphic', a: 'Havoc', b: 'flBuoy()', light: 'white',
    knobs: { orb: 0.6, streak: 0.2, ghost: 0.25, size: 1, spread: 1, len: 0.22, thin: 209, warm: 0 },
    // A: Havoc's lensflare.js and orbNode, line by line, at its look values.
    A: `
  vec3 tint = mix(uCol, uWarm > 0.0 ? vec3(1.0, 0.42, 0.1) : vec3(1.0, 0.93, 0.8), clamp(abs(uWarm), 0.0, 1.0));
  vec3 t = max(tint, 0.0);
  float g = min(t.y, t.x);
  vec3 col = vec3(t.x, g, min(t.z, g));
  vec2 d = uv - uSrc;
  float ax = d.x * uAsp, ay = d.y;
  float line = exp(abs(ay) * -uThin) + exp(abs(ay) * (uThin * -0.08)) * 0.3;
  vec3 acc = col * line * exp(-(abs(ax) / uLen)) * (1.4 * 4.0) * uStreak;
  vec2 toCentre = (vec2(0.5) - uSrc) * uSpread;
  vec3 gh[3]; gh[0] = vec3(0.7, 0.05, 0.9); gh[1] = vec3(1.4, 0.09, 0.6); gh[2] = vec3(2.2, 0.15, 0.4);
  for (int i = 0; i < 3; i++) {
    vec2 q = (uv - (uSrc + toCentre * gh[i].x)) * vec2(uAsp, 1.0);
    acc += col * exp(dot(q, q) / -(gh[i].y * gh[i].y)) * (2.2 * gh[i].z * 1.5) * uGhost;
  }
  float r = length(vec2(d.x * uAsp * 0.6, d.y));
  acc += uCol * uOrb * exp(-(r * 20.0 / uSize));
  return base + acc;`,
    B: `
  return base + flBuoy(uv, uSrc, uAsp, uCol, uSize, vec3(uOrb, uStreak, uGhost), vec4(uThin, uLen, FL_BB.z, uSpread), uWarm);`,
  },
];

/* ---------- grade: the copies ---------- */
// A is the toy's own grade pass; the scene function stands in for tDiffuse.
// B draws the same grade from shared/grade.js.
// With three.js, a preset with pass runs gradePass() on a render target.
export const H_INT = `
// An integer hash per pixel; float hashes draw faint stripes here.
float h(vec2 p) {
  uvec2 q = uvec2(p);
  uint n = (q.x * 1597334677u) ^ (q.y * 3812015801u);
  n *= 1597334677u; n ^= n >> 16; n *= 2246822519u; n ^= n >> 13;
  return float(n) / 4294967295.0;
}`;
export const kitA = at => `
  vec3 c = base + uTint;
  vec2 q = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  c *= 1.0 - uVig * smoothstep(uVigIn, 1.1, length(q));
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c *= 1.0 + (h(${at}) - 0.5) * uGrain * (0.6 + 0.4 * smoothstep(0.0, 0.3, lum)) * 2.0;
  return max(c, 0.0);`;
export const kitB = noise => `
  vec3 c = base + uTint;
  c *= gdVignette(uv, uRes.x / uRes.y, uVig, uVigIn);
  c *= gdGrain(${noise}, gdLuma(c), uGrain, vec2(0.6, 1.0));
  return max(c, 0.0);`;
export const KIT = { tintK: 1, vig: 0.5, vigIn: 0.4, grain: 0.03 };
PRESETS.push(
  {
    fx: 'grade', id: 'kit', name: 'Night scene kit', a: 'Fireworks', b: 'gdGrade()', light: 'sun',
    knobs: KIT, pass: { noise: 'int' },
    use: 'Also Canal at dusk, Broodautomaat, Coast and meteor.\nthree.js: new ShaderPass(gradePass({ tint, vig, vigIn, grain }))',
    pre: H_INT,
    A: kitA('gl_FragCoord.xy'),
    B: `
  return gdGrade(base, uv, uRes.x / uRes.y, gl_FragCoord.xy, uTint, uVig, uVigIn, uGrain);`,
  },
  {
    fx: 'grade', id: 'viaduct', name: 'Night viaduct', a: 'Night viaduct', b: 'Parts', light: 'sun',
    knobs: KIT, pass: { noise: 'sin' },
    use: "three.js: new ShaderPass(gradePass({ tint, vig, vigIn, grain, noise: 'sin' }))\nThe sine hash turns on the last bit of vUv. In the lab's three.js run it draws other grain of the same strength.",
    pre: 'float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }',
    A: kitA('uv * uRes'),
    B: kitB('gdHashSin(uv * uRes)'),
  },
  {
    fx: 'grade', id: 'subway', name: 'Subway', a: 'Subway', b: 'Parts', light: 'white',
    knobs: KIT, pass: { noise: 'ign' },
    use: "Train Ride runs the same grain after its own exposure, saturation and contrast.\nthree.js: new ShaderPass(gradePass({ tint, vig, vigIn, grain, noise: 'ign' }))\nIn the lab's three.js run a few pixels differ: the noise wraps on the last bit of vUv.",
    pre: `
// Interleaved gradient noise: fine grain with no banding.
float h(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }`,
    A: kitA('uv * uRes'),
    B: kitB('gdIgn(uv * uRes)'),
  },
  {
    fx: 'grade', id: 'launch', name: 'Ten seconds', a: 'Ten seconds', b: 'Parts', light: 'sun',
    knobs: { tintK: 1, vig: 0.5, vigIn: 0.4, grain: 0.075, seed: 0, box: 0 },
    pre: H_INT,
    A: `
  // A faint colour fringe toward the frame edge, as a real lens has.
  vec2 cq = uv - 0.5;
  float ca = dot(cq, cq) * 0.006;
  vec3 c = vec3(scene(uv + cq * ca).r, scene(uv).g, scene(uv - cq * ca).b) + uTint;
  // Split tone: cool shadows, warm highlights.
  float l0 = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c *= mix(vec3(0.9, 0.97, 1.12), vec3(1.1, 1.0, 0.88), smoothstep(0.0, 0.5, sqrt(max(l0, 0.0))));
  vec2 q = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  c *= 1.0 - uVig * smoothstep(uVigIn, 1.1, length(q));
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  // Film grain moves with the seed; the exposure holds steady.
  vec2 gp = gl_FragCoord.xy + vec2(uSeed * 37.0, uSeed * 91.0);
  c *= 1.0 + (h(gp) - 0.5) * uGrain * (1.2 - 0.6 * smoothstep(0.0, 0.3, lum)) * 2.0;
  // Bars cover what lies outside a 2.39 frame; tall stages get none.
  float bar = max(0.0, 0.5 - 0.5 * (uRes.x / uRes.y) / 2.39);
  if (uBox > 0.5 && (uv.y < bar || uv.y > 1.0 - bar)) c = vec3(0.0);
  return max(c, 0.0);`,
    B: `
  // Ten seconds' own: a colour fringe, then a split tone.
  vec2 cq = uv - 0.5;
  float ca = dot(cq, cq) * 0.006;
  vec3 c = vec3(scene(uv + cq * ca).r, scene(uv).g, scene(uv - cq * ca).b) + uTint;
  c *= mix(vec3(0.9, 0.97, 1.12), vec3(1.1, 1.0, 0.88), smoothstep(0.0, 0.5, sqrt(max(gdLuma(c), 0.0))));
  c *= gdVignette(uv, uRes.x / uRes.y, uVig, uVigIn);
  // More grain in the shadows than in the lights.
  c *= gdGrain(gdHash(gl_FragCoord.xy + vec2(uSeed * 37.0, uSeed * 91.0)), gdLuma(c), uGrain, vec2(1.2, 0.6));
  // Ten seconds' own: letterbox bars.
  float bar = max(0.0, 0.5 - 0.5 * (uRes.x / uRes.y) / 2.39);
  if (uBox > 0.5 && (uv.y < bar || uv.y > 1.0 - bar)) c = vec3(0.0);
  return max(c, 0.0);`,
  },
  {
    fx: 'grade', id: 'frietkot', name: 'Frietkot', a: 'Frietkot', b: 'Parts', light: 'white',
    knobs: { tintK: 1, vig: 0.55, vigIn: 0.4, grain: 0.03, seed: 0, flick: 0 },
    use: 'The tape look (DV) stays off here; it sits before the grade.',
    pre: `
// An integer hash per pixel; float hashes draw faint stripes here.
float h(vec2 p) {
  // The grain changes every frame, like film.
  uvec2 q = uvec2(p) + uvec2(uint(uSeed) * 7919u, uint(uSeed) * 104729u);
  uint n = (q.x * 1597334677u) ^ (q.y * 3812015801u);
  n *= 1597334677u; n ^= n >> 16; n *= 2246822519u; n ^= n >> 13;
  return float(n) / 4294967295.0;
}`,
    A: `
  vec3 c = base;
  c += uTint;
  // Split tone: cool teal in the shadows, warm in the lights.
  float yl = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c *= mix(vec3(0.9, 1.0, 1.08), vec3(1.06, 1.0, 0.92), smoothstep(0.02, 0.5, yl));
  vec2 q = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  c *= 1.0 - uVig * smoothstep(uVigIn, 1.1, length(q));
  // Stop-motion: the exposure flickers a little from step to step.
  c *= 1.0 + uFlick;
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c *= 1.0 + (h(gl_FragCoord.xy) - 0.5) * uGrain * (0.6 + 0.4 * smoothstep(0.0, 0.3, lum)) * 2.0;
  return max(c, 0.0);`,
    B: `
  vec3 c = base + uTint;
  // Frietkot's own: a split tone.
  c *= mix(vec3(0.9, 1.0, 1.08), vec3(1.06, 1.0, 0.92), smoothstep(0.02, 0.5, gdLuma(c)));
  c *= gdVignette(uv, uRes.x / uRes.y, uVig, uVigIn);
  // Frietkot's own: the exposure flickers.
  c *= 1.0 + uFlick;
  // The grain changes every frame.
  uvec2 px = uvec2(gl_FragCoord.xy) + uvec2(uint(uSeed) * 7919u, uint(uSeed) * 104729u);
  c *= gdGrain(gdHashU(px), gdLuma(c), uGrain, vec2(0.6, 1.0));
  return max(c, 0.0);`,
  },
);

/* ---------- sky and haze: the copies ---------- */
// The view looks up from the horizon; the toys' uniforms become lab names.
export const SKY_PRE = `
float k2hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float k2stars(vec3 dir) {
  vec2 q = vec2(atan(dir.x, -dir.z) * 260.0, dir.y * 260.0);
  vec2 i = floor(q), f = fract(q) - 0.5;
  float h = k2hash(i);
  // About one cell in two hundred holds a star.
  float on = step(0.995, h);
  vec2 o = vec2(k2hash(i + 7.1), k2hash(i + 3.3)) - 0.5;
  return on * exp(-dot(f - o * 0.6, f - o * 0.6) * 60.0) * (0.02 + 0.05 * k2hash(i + 1.7));
}
vec3 skyDir(vec2 uv) { return normalize(vec3((uv.x - 0.5) * uAsp, uv.y * 0.9 + 0.02, -1.2)); }
// Coast and meteor's blue-hour palette.
const vec3 uZen = vec3(0.0059, 0.0201, 0.0796), uMid = vec3(0.1009, 0.0418, 0.1188), uBand = vec3(0.6045, 0.1298, 0.019), uAnti = vec3(0.0299, 0.0323, 0.0776);
vec3 sunV() { return vec3(sin(uSunAz) * 0.994, -0.105, -cos(uSunAz) * 0.994); }
const vec3 CAM = vec3(0.0, 6.0, 0.0);
// A point on the ground under the horizon, or far off in the sky above it.
vec3 hazeP(vec2 uv) {
  vec3 d = normalize(vec3((uv.x - 0.5) * uAsp, uv.y - 0.45, -1.2));
  return CAM + d * (d.y < -0.002 ? min(CAM.y / -d.y, 20000.0) : 20000.0);
}`;
PRESETS.push(
  {
    fx: 'sky', id: 'stars', name: 'Stars (the kit)', a: 'Canal at dusk', b: 'skStars()', light: 'white',
    knobs: { starsK: 1 }, pre: SKY_PRE,
    use: 'Also Ten seconds, Coast and meteor, Fireworks.\nskStarField() is the livelier field: tint and twinkle per star.',
    A: `
  vec3 dir = skyDir(uv);
  return vec3(0.004, 0.006, 0.012) + vec3(0.85, 0.9, 1.0) * k2stars(dir) * uStarsK * 20.0 * smoothstep(0.03, 0.25, dir.y);`,
    B: `
  vec3 dir = skyDir(uv);
  return vec3(0.004, 0.006, 0.012) + vec3(0.85, 0.9, 1.0) * skStars(dir) * uStarsK * 20.0 * smoothstep(0.03, 0.25, dir.y);`,
  },
  {
    fx: 'sky', id: 'dusk', name: 'Coast and meteor sky', a: 'Coast and meteor', b: 'skDusk()', light: 'white',
    knobs: { sunAz: 0.6 }, pre: SKY_PRE,
    A: `
  vec3 dir = skyDir(uv);
  float up = max(dir.y, 0.0);
  float az = dot(normalize(dir.xz + vec2(1e-5)), normalize(sunV().xz));
  float sw = pow(0.5 + 0.5 * az, 3.0);
  vec3 hor = mix(uAnti, uBand, sw);
  vec3 mid = mix(uAnti, uMid, sw);
  vec3 col = mix(uZen, mid, exp(-up * 3.2));
  col = mix(col, hor, exp(-up * 11.0));
  // The afterglow hugs the horizon above the set sun.
  col += uBand * 0.8 * pow(sw, 8.0) * exp(-up * 28.0);
  return col;`,
    B: `
  return skDusk(skyDir(uv), sunV(), uZen, uMid, uBand, uAnti);`,
  },
  {
    fx: 'sky', id: 'haze', name: 'Height haze (the kit)', a: 'Fireworks', b: 'skHaze()', light: 'sun',
    knobs: { hazeD: 0.0006, hazeH: 120 }, pre: SKY_PRE,
    use: 'Also Ten seconds, Coast and meteor, Night viaduct. Canal at dusk caps its haze at 0.86.',
    A: `
  vec3 P = hazeP(uv);
  vec3 v = P - CAM;
  float dist = length(v);
  float k = 1.0 / uHazeH;
  float h0 = max(CAM.y, 0.0), h1 = max(P.y, 0.0), dh = h1 - h0;
  // Exponential height fog integrated along the ray.
  float avg = abs(dh) < 0.01 ? exp(-h0 * k) : (exp(-h0 * k) - exp(-h1 * k)) / (dh * k);
  return mix(base, vec3(0.5, 0.55, 0.62), 1.0 - exp(-dist * uHazeD * max(avg, 0.0)));`,
    B: `
  return mix(base, vec3(0.5, 0.55, 0.62), skHaze(CAM, hazeP(uv), uHazeD, uHazeH));`,
  },
);

/* ---------- output: the copies ---------- */
// These sides return screen colour, so the lab adds no curve of its own.
export const OUT_PRE = `
float hash(vec2 p) {
  vec3 q = fract(p.xyx * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec3 knee(vec3 c) { return mix(c, 0.8 + 0.2 * (1.0 - exp(-(c - 0.8) * 5.0)), step(0.8, c)); }`;
PRESETS.push(
  {
    fx: 'output', id: 'film', name: 'Film curve and sRGB', a: 'Lava lamp', b: 'ouAces(), ouSrgb()', light: 'sun', encoded: true,
    knobs: { expo: 1.05 }, pre: OUT_PRE,
    use: 'The same two functions sit in Caustic pool, Vortex, Dijkstra, Lichtenberg, Chocolate, Rubens, Bismuth, Flame test and Beer.',
    A: `
  return srgb(aces(base * uExpo));`,
    B: `
  return ouSrgb(ouAces(base * uExpo));`,
  },
  {
    fx: 'output', id: 'knee', name: 'Soft knee and dither', a: 'Rain on glass', b: 'ouKnee(), ouDither()', light: 'white', encoded: true,
    knobs: {}, pre: OUT_PRE,
    use: 'Also Frost and Chladni. Twenty-odd raw WebGL2 toys end on the same dither line.',
    A: `
  return srgb(knee(base)) + (hash(gl_FragCoord.xy + 7.0) - 0.5) / 255.0;`,
    B: `
  return ouDither(ouSrgb(ouKnee(base)), gl_FragCoord.xy + 7.0);`,
  },
);

/* ---------- glow: the copies ---------- */
PRESETS.push(
  {
    fx: 'glow', id: 'orb', name: 'Light orb (the kit)', a: 'Fireworks', b: 'gwOrb(), gwRoll()', light: 'sun',
    knobs: { gain: 1, size: 1 },
    use: 'Also Night viaduct and Ten seconds.\nThe bloom chain has no check here: it needs several passes. It is Lichtenberg\'s and Dijkstra\'s chain.',
    A: `
  vec3 c = base;
  vec2 d = uv - uSrc;
  float r = length(vec2(d.x * uAsp * 0.6, d.y));
  // A tight core and a wide skirt; z holds the orb size.
  c += uCol * uGain * (exp(-r * 40.0 / uSize) + 0.35 * exp(-r * 9.0 / uSize));
  // A soft roll-off above 2 keeps bloom free of square tiles.
  float m = max(max(c.r, c.g), c.b);
  c *= m > 2.0 ? (2.0 + log(m - 1.0)) / m : 1.0;
  return c;`,
    B: `
  return gwRoll(base + uCol * uGain * gwOrb(uv, uSrc, uAsp, uSize));`,
  },
);

