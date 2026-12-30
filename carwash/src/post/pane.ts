// Load order: post/shaders runs first.
import './shaders.ts';
import { GLASS_RAIN } from '../../../shared/glassrain.js';
import { WET_GLASS } from '../../../shared/wetglass.js';
import { CONSTS, NOISE, GLASS_GL } from '../place.ts';
import { CAR_BRDF } from '../scene/outside.ts';

// The windscreen, seen in perspective: everything on it lives in glass metres.
// Sheet water, beads and runs, lather, the wipers, then the car round the glass.
export const PANE_FS = `#version 300 es
precision highp float;
out vec4 outC;
uniform sampler2D tScene, tBokS, tBokL, tWide, tFar, tFar2, tS0, tS1;
uniform vec2 uRes, uSimRes, uM;
uniform float uAsp, uTime, uF, uHZ, uFlow, uWind, uSheetT, uFog, uShift, uShiver;
// Blade angles: driver, passenger.
uniform vec2 uWipA;
// The dryer's air line: its gh, how hard it blows; and its colour.
uniform vec3 uKnife, uKnifeC;
uniform vec3 uDash;
// This run's suds: a touch warm, plain or a touch cool.
uniform vec3 uSuds;
uniform sampler2D tDial;
uniform sampler2D tRain;
uniform float uSimRain, uWet;
uniform float uMph;
// The floods' light on the car: it lights the lather from outside.
uniform vec3 uAmb;
// The key light's direction on the glass, for glints; the car's place, for the sliding highlight.
uniform vec2 uGlint;
// The camera: the eye in the car's frame, and its turn.
uniform vec3 uEye;
uniform mat3 uRot;
uniform float uCarS, uShot, uMirror;
${CONSTS}
${NOISE}
${GLASS_GL}
${GLASS_RAIN}
${WET_GLASS}
${CAR_BRDF}
vec2 toScreen(vec3 P) { vec3 Q = transpose(uRot) * (P - uEye); return vec2(0.5 + Q.x / -Q.z * uF / uAsp, uHZ + Q.y / -Q.z * uF); }
// Foam cells: distance to the nearest cell wall, distance to the cell's middle, and its hash.
vec3 cells(vec2 p, out vec2 rel) {
  vec2 n = floor(p), f = fract(p);
  float d1 = 8.0, d2 = 8.0, id = 0.0;
  rel = vec2(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(i, j), o = 0.15 + 0.7 * vec2(cwH(n + g), cwH(n + g + 19.19));
    vec2 r = g + o - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; id = cwH(n + g + 7.7); rel = r; } else if (d < d2) d2 = d;
  }
  return vec3(sqrt(d2) - sqrt(d1), sqrt(d1), id);
}
// Distance from p to the segment a-b.
float seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
// White suds: a touch warm on one side of the glass, a touch cool on the other.
// A dye up to 1 is soap, cream to cool white; above 1 it is wax: pink, yellow, blue.
vec3 dyeOf(float h) {
  vec3 soap = mix(vec3(1.0, 0.95, 0.86), vec3(0.92, 0.96, 1.0), smoothstep(0.25, 0.75, h)) * uSuds;
  float w = clamp((h - 1.1) / 0.9, 0.0, 1.0);
  vec3 wax = mix(mix(vec3(1.0, 0.42, 0.62), vec3(1.0, 0.86, 0.3), smoothstep(0.25, 0.45, w)), vec3(0.35, 0.6, 1.0), smoothstep(0.58, 0.78, w));
  return mix(soap, wax, smoothstep(1.0, 1.1, h));
}
// The nearest arch moves over the wheel as the chain pulls.
vec3 cabinSurface(vec3 n, vec3 V, vec3 light, vec3 base, float rough, float metal) {
  vec3 l = normalize(vec3(uGlint.x, 0.82, uGlint.y * 0.7));
  vec3 dif = base * (1.0 - metal);
  vec3 f0 = mix(vec3(0.04), base, metal);
  vec3 bounce = (dif + f0) * (0.11 + 0.16 * max(n.y, 0.0));
  vec3 key = carBRDF(n, V, l, dif, f0, rough);
  return light * (bounce + key / (1.0 + key * 0.22));
}
vec3 rolled(vec2 axis, float t) {
  t = clamp(t, -0.985, 0.985);
  return vec3(axis * t, sqrt(1.0 - t * t));
}
const vec3 CHROME = vec3(0.72, 0.74, 0.78);
// The instrument binnacle and the wheel sit at separate depths.
vec3 cockpit(vec3 view, vec3 d, vec3 light) {
  vec2 slope = d.xy / max(-d.z, 0.01);
  vec2 q = uEye.xy + slope * (0.70 + uEye.z) + vec2(0.034, 0.442);
  vec2 w = uEye.xy + slope * (0.46 + uEye.z) + vec2(0.034, 0.486);
  float px = (0.7 + uEye.z) / (uF * uRes.y);
  vec3 enamel = uDash;
  vec3 steel = cabinSurface(vec3(0.0, 0.48, 0.877), -d, light, CHROME, 0.38, 1.0);
  // Light from the bay rolls across the stamped lip.
  float lip = q.y - 0.086 + q.x * q.x * 0.055;
  if (lip < 0.0) {
    vec3 face = rolled(vec2(0.0, 1.0), exp(lip * 67.0));
    vec3 paint = cabinSurface(face, -d, light, enamel, 0.34, 0.0);
    float trim = abs(lip + 0.038);
    if (trim < 0.005) {
      vec3 band = rolled(vec2(0.0, 1.0), (lip + 0.038) / 0.005);
      paint = mix(paint, cabinSurface(band, -d, light, CHROME, 0.29, 1.0), 1.0 - smoothstep(0.003, 0.005, trim));
    }
    // A ribbed speaker grille sits between two bakelite knobs.
    vec2 radio = q - vec2(0.385, 0.002);
    vec2 edge = abs(radio) - vec2(0.122, 0.034);
    float box = length(max(edge, 0.0)) + min(0.0, max(edge.x, edge.y)) - 0.009;
    if (box < 0.0) {
      float rib = 0.5 + 0.5 * cos(870.0 * radio.y);
      paint = steel * (box > -0.004 ? 1.05 : 0.12 + 0.42 * rib);
      vec2 knob = vec2(abs(radio.x) - 0.101, radio.y);
      float r = length(knob);
      if (r < 0.023) {
        float glint = exp(-abs(r - 0.02) * 755.0);
        paint = steel * (0.13 + 0.45 * smoothstep(0.0, 0.019, knob.y) + 1.6 * glint);
      }
      if (abs(radio.x) < 0.071 && abs(radio.y) < 0.012) {
        paint = steel * 0.11;
        paint += vec3(0.012, 0.006, 0.002) * smoothstep(0.0, 0.95, cos(radio.x * 1005.31 + 0.72)) * smoothstep(0.0, 0.002, radio.y);
        paint += vec3(0.018, 0.004, 0.001) * (1.0 - smoothstep(0.0, 0.0023, abs(radio.x - 0.019)));
      }
    }
    view = mix(view, paint, 1.0 - smoothstep(-px, 0.0, lip));
  }
  // The chrome bezel surrounds a half-round glass speedometer.
  vec2 p = q * vec2(0.77, 1.0);
  float r = length(p);
  float hood = length(vec2(p.x, max(p.y, 0.0)));
  if (hood < 0.135) {
    vec2 radial = p / max(r, 1e-5);
    vec3 pod = cabinSurface(rolled(radial, smoothstep(0.12, 0.135, hood)), -d, light, enamel, 0.43, 0.0);
    float ring = abs(max(r - 0.118, -p.y));
    if (ring < 0.006) {
      vec3 bevel = r - 0.118 > -p.y ? rolled(radial, (r - 0.118) / 0.006) : rolled(vec2(0.0, 1.0), p.y / 0.006);
      pod = cabinSurface(bevel, -d, light, CHROME, 0.28, 1.0);
    }
    if (r < 0.113 && p.y > 0.005) {
      vec2 uv = vec2(0.5 + p.x / 0.226, 1.0 - p.y / 0.113);
      vec4 ink = textureLod(tDial, uv, max(2.25, log2(px * 4450.0) + 0.55));
      pod = cabinSurface(normalize(vec3(p * 1.6, 1.0)), -d, light, vec3(0.012), 0.16, 0.0);
      pod += ink.rgb * ink.a * 0.048;
      float angle = -1.29 + 2.58 * clamp(uMph / 120.0, 0.0, 1.0);
      float needle = seg(p, vec2(0.0), 0.098 * vec2(sin(angle), cos(angle)));
      pod += vec3(0.036, 0.007, 0.002) * (1.0 - smoothstep(0.0, 0.0021 + px, needle));
    }
    if (r < 0.014) pod = steel * (0.19 + 0.72 * smoothstep(0.005, 0.014, r));
    // The recessed lamp grazes the inside of the instrument hood.
    pod += vec3(0.003, 0.007, 0.005) * exp(-abs(r - 0.107) * 95.0) * smoothstep(0.0, 0.06, p.y);
    view = mix(view, pod, 1.0 - smoothstep(0.133, 0.135, hood));
  }
  // A thin chrome horn ring sits inside the ivory rim.
  float radius = length(w);
  float horn = abs(radius - 0.111);
  if (horn < 0.0025 + px) {
    vec3 n = rolled(w / radius, (radius - 0.111) / 0.003);
    view = mix(view, cabinSurface(n, -d, light, CHROME, 0.34, 1.0), 1.0 - smoothstep(0.0015, 0.0025 + px, horn));
  }
  float band = (radius - 0.234) / 0.013;
  if (abs(band) < 1.1) {
    vec3 n = rolled(w / radius, band);
    float collar = abs(abs(atan(w.x, w.y)) - 0.74);
    float metal = step(collar, 0.041);
    vec3 ivory = cabinSurface(n, -d, light, mix(vec3(0.62, 0.50, 0.32), CHROME, metal), 0.32 - 0.11 * metal, metal);
    view = mix(view, ivory, 1.0 - smoothstep(0.93, 1.07, abs(band)));
  }
  return view;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 d = uRot * normalize(vec3((uv.x - 0.5) * uAsp, uv.y - uHZ, -uF));
  // The establishing shot has no glass: the scene passes straight through.
  if (uShot > 0.5) { outC = vec4(texture(tScene, uv).rgb, 1.0); return; }
  vec3 H = glassHit(uEye, d);
  vec2 g = H.yz;
  vec3 P = uEye + d * max(H.x, 0.05);
  // Screen motion per metre of glass, across and up the rake: the glass's own perspective.
  mat2 J = mat2(toScreen(P + vec3(0.003, 0.0, 0.0)) - uv, toScreen(P + GR * 0.003) - uv) / 0.003;
  vec2 su = (g - GM.xy) / GM.zw;
  vec4 s0 = texture(tS0, su), s1 = texture(tS1, su);
  float hw = glassHW(g.y);
  // How far inside the glass the pixel is, in metres; negative outside it.
  float inside = min(min(g.y, GLEN - g.y), hw - abs(g.x));
  vec3 room = texture(tFar2, vec2(0.5, 0.55)).rgb;

  // Sheet water: its slope bends the view; crests run down the rake.
  vec2 tx = 1.0 / uSimRes;
  float sgx = texture(tS0, su + vec2(tx.x, 0.0)).g - texture(tS0, su - vec2(tx.x, 0.0)).g;
  float sgy = texture(tS0, su + vec2(0.0, tx.y)).g - texture(tS0, su - vec2(0.0, tx.y)).g;
  float sheet = min(s0.g, 1.2), film = s1.b, smear = s1.a;
  vec2 rp = vec2(g.x * 9.0, g.y * 34.0 + uSheetT * 3.0);
  float r0 = cwN(rp);
  vec2 rip = vec2(cwN(rp + vec2(0.1, 0.0)) - r0, cwN(rp + vec2(0.0, 0.1)) - r0);
  float soak = smoothstep(A_SOAK - 1.0, A_SOAK - 0.85, uCarS) * (1.0 - smoothstep(A_FOAM - 0.95, A_FOAM - 0.4, uCarS));
  // Under the Soak the water runs off in thin streams that bend the view sideways.
  vec2 tp = vec2(g.x * 70.0, g.y * 5.0 + uSheetT * 1.2);
  float thin = cwN(tp + vec2(0.1, 0.0)) - cwN(tp);
  vec2 bend = (vec2(sgx, sgy) * (0.008 + 0.026 * soak) + rip * 0.05 + vec2(thin, 0.0) * 0.1 * soak) * sheet;
  // A wiped film shows the blade's chatter as fine arcs round its pivot.
  if (smear > 0.02) {
    vec2 pr = g - PIV1;
    bend += normalize(pr) * (cwN(vec2(length(pr) * 900.0, atan(pr.y, pr.x) * 3.0)) - 0.5) * 0.0016 * smear;
  }
  // Beads and runs: the shared wet glass, in glass metres. Foam covers the beads under it.
  float wet = s0.b * (1.0 - smoothstep(0.05, 0.35, s0.r)) * (1.0 - soak * smoothstep(0.12, 0.6, sheet));
  // The air carries the beads up the rake.
  vec2 gb = g - vec2(0.0, uShift) + vec2(sin(uTime * 53.0), sin(uTime * 41.0 + 1.0)) * 0.0007 * uShiver;
  vec2 dropOffset = vec2(0.0);
  float cover = 0.0;
  WgPane wg;
  if (uSimRain < 0.5) {
    wg = wgPane(gb, 1.3, uM, uFlow, wet * uWet, uWind, 0.45, uFog + film * 0.25, 0.0, -inside);
    dropOffset = wg.off;
    cover = wg.cover;
  }
  vec2 at = uv + J * (dropOffset + bend);
  // The eye focuses on the glass. Wiped glass shows tighter discs; water swells and smears them.
  float wiped = smear * (1.0 - min(sheet * 2.0, 1.0));
  float swell = clamp(0.35 + sheet * 0.9 + film * 0.35 - wiped * 0.4, 0.0, 1.0);
  swell *= mix(1.0, 0.08 + 0.75 * smoothstep(0.24, 1.2, sheet), soak);
  vec3 near = texture(tBokS, at).rgb, far = texture(tBokL, at).rgb;
  vec2 run = J * vec2(0.0, 0.03) * sheet;
  far = (far * 2.0 + texture(tBokL, at + run).rgb + texture(tBokL, at - run).rgb) * 0.25;
  // A drop is a small lens: inside it the view is tight.
  vec3 view = mix(mix(near, far, swell), near, cover * 0.6);
  if (soak > 0.0) view = mix(view, texture(tScene, at).rgb, soak * (0.64 - 0.54 * smoothstep(0.05, 0.85, sheet)));
  vec3 wide = texture(tWide, uv).rgb;
  vec3 col = view;
  if (uSimRain > 0.5) {
    // The wash map masks drops under flowing sheets and behind blades.
    float amount = clamp(wet * uWet, 0.0, 1.0) * smoothstep(0.0, 0.006, inside);
    amount *= 1.0 - smoothstep(0.12, 0.78, sheet);
    col = mix(view, texture(tRain, su).rgb, amount);
  } else {
    col = wgView(wg, view, far, 0.0, vec3(0.95, 0.97, 0.96), vec3(0.0015), vec3(0.6, 0.62, 0.66) * (0.15 + wide * 1.5));
  }
  // A running sheet catches the light in soft crests.
  col += texture(tWide, uv + J * bend * 3.0).rgb * sheet * (0.05 + 0.25 * smoothstep(0.5, 0.8, r0));
  // A soap film greys the view a touch and shimmers faintly.
  vec3 sheen = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + cwN(g * 30.0) * 1.5));
  col = col * (1.0 - 0.15 * film) + (room * 0.05 + sheen * wide * 0.04) * film;

  // The glass itself, where it is dry: dust and dried spots catch the light behind them.
  float dry = (1.0 - clamp(s0.g * 2.0 + s0.b * 0.8 + s0.r * 3.0, 0.0, 1.0)) * smoothstep(0.0, 0.02, inside);
  vec2 sp = g * 26.0, spi = floor(sp), spf = fract(sp);
  float spot = 0.0;
  if (cwH(spi + 77.0) > 0.84) {
    float rr = length(spf - 0.3 - 0.4 * vec2(cwH(spi + 1.0), cwH(spi + 2.0))), rad = 0.07 + 0.1 * cwH(spi + 3.0);
    spot = smoothstep(0.035, 0.0, abs(rr - rad)) * 0.8 + smoothstep(rad, 0.0, rr) * 0.12;
  }
  float dust = cwN(g * 240.0) * cwN(g * 31.0 + 3.0);
  col += (wide * 0.7 + 0.0015) * (dust * 0.16 + spot * 0.55) * dry;
  // The bowed glass carries a soft highlight that slides as the car moves.
  float hb = g.y - (0.42 + 0.22 * sin(uCarS * 0.33));
  col += vec3(0.55, 0.65, 0.85) * 0.01 * exp(-hb * hb / 0.003) * smoothstep(0.75, 0.1, abs(g.x - 0.1));

  // Lather on the glass: soft heaped froth, a fine grain, a few bubbles, lace where it thins.
  float f = s0.r;
  vec2 fg = vec2(texture(tS0, su + vec2(tx.x * 2.0, 0.0)).r - texture(tS0, su - vec2(tx.x * 2.0, 0.0)).r,
                 texture(tS0, su + vec2(0.0, tx.y * 2.0)).r - texture(tS0, su - vec2(0.0, tx.y * 2.0)).r);
  // The lamps are overhead: thick foam just up the rake shades the clear glass below it.
  float upF = texture(tS0, su + vec2(0.0, tx.y * 7.0)).r;
  col *= 1.0 - 0.4 * smoothstep(0.2, 0.9, upF) * (1.0 - smoothstep(0.03, 0.25, f));
  if (f > 0.008) {
    vec2 mq = g + s1.rg;
    // Heaps of froth at two sizes; the sim's depth sets how much there is.
    float heap = cwFbm(mq * vec2(9.0, 7.0) + 3.0), curd = cwFbm(mq * vec2(31.0, 25.0) + 11.0);
    float th = f * (0.35 + 0.95 * heap + 0.3 * curd);
    // The froth's relief: the sim's slope and the heaps' own.
    vec2 hg = vec2(cwFbm((mq + vec2(0.006, 0.0)) * vec2(9.0, 7.0) + 3.0), cwFbm((mq + vec2(0.0, 0.006)) * vec2(9.0, 7.0) + 3.0)) - heap;
    float relief = clamp(-dot(fg * 4.0 + hg * 12.0 * min(f, 1.2), vec2(0.3, 1.0)), -0.6, 0.6);
    // A fine grain: bubbles too small to see one by one.
    float grain = cwN(mq * 520.0) * 0.55 + cwN(mq * 1300.0) * 0.45;
    float solid = smoothstep(0.12, 0.4, th);
    // As it drains, thin froth opens into a net of large, uneven cells.
    vec2 rl;
    vec3 lc = cells(mq * 42.0, rl);
    float lace = (1.0 - smoothstep(0.0, 0.08 + 0.12 * cwN(mq * 60.0), lc.x)) * smoothstep(0.04, 0.16, th);
    float cov = max(solid, lace * 0.55);
    // The light outside, its hue tamed so white suds stay white.
    vec3 farL = mix(texture(tFar, uv).rgb, texture(tFar2, uv).rgb, 0.6);
    vec3 Lf = uAmb * 1.5 + farL * 2.2 + 0.015;
    Lf = mix(vec3(dot(Lf, vec3(0.3, 0.55, 0.15))), Lf, 0.35);
    vec3 tint = dyeOf(s0.a);
    // Froth faces the lamps brightly; light soaks through thin froth and dims in deep froth.
    vec3 glow = Lf * tint * (0.84 + 0.2 * grain) * (0.8 + 0.4 * curd) * (0.72 + 0.45 * heap) * (1.0 + relief) * (1.3 - 0.6 * smoothstep(0.4, 2.0, th));
    // Heaps round over at their edges: a bright lip that light passes through.
    float lip = smoothstep(0.04, 0.22, length(fg)) * smoothstep(0.12, 0.45, f) * (1.0 - smoothstep(0.8, 1.4, th));
    glow += Lf * tint * lip * 0.35;
    // A few clear bubbles of many sizes sit where the froth is thin or broken.
    float open_ = 1.0 - smoothstep(0.25, 1.0, th) * (0.4 + 0.6 * heap);
    for (int i = 0; i < 3; i++) {
      float sc = i == 0 ? 30.0 : i == 1 ? 64.0 : 140.0;
      vec2 bp = mq * sc + float(i) * 7.3, bi = floor(bp);
      float hh = cwH(bi + 17.0 * float(i));
      if (hh < (i == 0 ? 0.9 : i == 1 ? 0.82 : 0.74)) continue;
      vec2 o = (fract(bp) - 0.5 - 0.3 * (vec2(cwH(bi + 3.1), cwH(bi + 5.7)) - 0.5)) / (0.16 + 0.2 * cwH(bi + 9.2));
      // A bubble needs froth round it: none stands alone on a thin film.
      float dd = length(o), k = open_ * (i == 2 ? 0.7 : 1.0) * smoothstep(0.1, 0.3, th);
      if (dd > 1.1 || k <= 0.0) continue;
      // The largest pop after a while and leave a ring.
      float life = i == 0 ? fract(uTime * 0.06 + hh * 13.0) : 0.0;
      if (life > 0.86) { glow += Lf * tint * 0.7 * smoothstep(0.1, 0.0, abs(dd - 1.0 - 0.5 * (life - 0.86) / 0.14)) * k; continue; }
      float inner = smoothstep(1.0, 0.8, dd);
      vec2 hl = o - uGlint * 0.35 + vec2(0.3, -0.35);
      glow = mix(glow, mix(col, far, 0.4) * 0.75 + glow * 0.3, inner * 0.55 * k);
      glow += Lf * tint * 0.55 * smoothstep(0.82, 0.97, dd) * smoothstep(1.1, 0.98, dd) * k;
      glow += vec3(1.0, 0.97, 0.9) * 0.45 * exp(-dot(hl, hl) * 18.0) * inner * k;
      cov = max(cov, inner * k * 0.9);
    }
    float T = exp(-(0.3 + 1.7 * th));
    vec3 lather = mix(col, far, 0.6) * T + glow;
    // As it thins, lather turns to a soap film that shimmers, then to clear wet glass.
    float filmEdge = smoothstep(0.02, 0.1, f) * (1.0 - smoothstep(0.12, 0.3, th));
    // The hue turns slowly across the film, so it does not speckle.
    vec3 irid = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + th * 1.2 + cwN(g * 9.0) * 0.6));
    col += mix(vec3(dot(irid, vec3(0.333))), irid, 0.5) * (wide * 0.04 + Lf * 0.02) * filmEdge;
    col = mix(col, lather, cov);
  }

  // The dryer's air line tears the water into a bright mist along the glass.
  if (uKnife.y > 0.0) {
    float dk = g.y - uKnife.x;
    float mist = exp(-dk * dk / 0.00012) * (0.5 + 0.9 * cwN(vec2(g.x * 60.0 - uTime * 9.0, uTime * 3.0)));
    col += uKnifeC * (mist * 0.35 + smoothstep(0.0, 0.06, dk) * smoothstep(0.14, 0.06, dk) * 0.03) * uKnife.y;
  }

  // The wipers: arms and blades on the glass, a little soft this close.
  for (int b = 0; b < 2; b++) {
    vec2 piv = b == 0 ? PIV1 : PIV2, bl = b == 0 ? BL1 : BL2;
    float a = b == 0 ? uWipA.x : uWipA.y;
    vec2 dir = vec2(cos(a), sin(a));
    float db = seg(g, piv + dir * bl.x, piv + dir * bl.y);
    float darm = seg(g, piv, piv + dir * (bl.x + bl.y) * 0.5);
    float blade = smoothstep(0.017, 0.011, db), arm = smoothstep(0.012, 0.007, darm);
    vec3 shine = wide * 0.6 * smoothstep(0.005, 0.0, abs(db - 0.011));
    col = mix(col, vec3(0.002) + shine, max(blade, arm) * 0.96);
  }

  // The car round the glass. Low on the glass the dash and its vents are mirrored faintly.
  vec3 spill = min(room * 0.29 + wide * 0.045 + uAmb * 0.34, 0.044);
  col += spill * (0.12 + uDash) * (0.55 + 0.45 * step(0.5, fract(g.x * 40.0))) * exp(-max(g.y, 0.0) * 9.0) * 0.5 * smoothstep(-0.01, 0.01, g.y);
  // Along the header: a tint strip, then the black frit band breaking into dots.
  float topD = GLEN - g.y;
  col *= mix(vec3(1.0), vec3(0.55, 0.72, 0.8), smoothstep(0.2, 0.07, topD) * 0.55);
  vec2 fp = fract(g * vec2(170.0, 170.0)) - 0.5;
  float frit = max(step(topD, 0.022), step(length(fp), mix(0.45, 0.0, smoothstep(0.022, 0.055, topD))));
  col = mix(col, vec3(0.0025) + room * 0.02, frit * step(0.0, topD) * smoothstep(0.06, 0.045, topD) * mix(1.0, 0.55, step(0.022, topD)));
  float aa = max(fwidth(g.y), 1e-4);
  // Beside the glass: the leaning pillar, then the side window.
  float side = abs(g.x) - hw;
  if (side > -0.01) {
    float pillar = smoothstep(-aa * 3.0, aa * 2.0, side) * (1.0 - smoothstep(0.062 - aa, 0.062 + aa, side));
    vec3 pc = spill * (0.06 + (vec3(0.29, 0.24, 0.19) + uDash) * smoothstep(0.0, 0.03, side));
    pc += spill * (1.0 - smoothstep(0.001, 0.004, abs(side - 0.012)));
    col = mix(col * mix(1.0, 0.55, smoothstep(0.05, 0.065, side)), pc, pillar);
  }
  // Above the glass: the header, then the roof lining, lit a little by the glass.
  if (g.y > GLEN - 0.01) {
    float head = smoothstep(GLEN - aa * 2.0, GLEN + aa * 2.0, g.y);
    vec3 hc = mix(vec3(0.0025), room * 0.12 + vec3(0.004), smoothstep(GLEN + 0.06, GLEN + 0.2, g.y) * exp(-(g.y - GLEN) * 2.0));
    // A chrome strip runs along the header, as on the pillar.
    hc += spill * 0.7 * (1.0 - smoothstep(0.001, 0.004, abs(g.y - GLEN - 0.012)));
    col = mix(col, hc, head);
  }
  // The mirror stays inside a narrow frame.
  vec2 centre = toScreen(vec3(0.22, 0.077, -0.61));
  float unit = min(uF / (0.61 + uEye.z), uAsp * 1.95);
  centre.x = min(centre.x, 0.965 - 0.105 * unit / uAsp);
  vec2 m = (uv - centre) * vec2(uAsp, 1.0) / unit;
  m.y += m.x * 0.038;
  vec2 corner = abs(m) - vec2(0.092, 0.018);
  float rim = length(max(corner, 0.0)) + min(max(corner.x, corner.y), 0.0) - 0.013;
  float px = 1.0 / (uRes.y * unit);
  float stem = seg(m, vec2(0.0, 0.02), vec2(0.017, 0.142)) - 0.003;
  stem = min(stem, length((m - vec2(0.017, 0.142)) * vec2(0.5, 1.0)) - 0.006);
  vec3 metal = spill * 0.4;
  col = mix(col, metal * (1.0 + smoothstep(-0.002, 0.0, stem)), 1.0 - smoothstep(-px, px, stem));
  if (rim < px) {
    vec3 frame = metal * (0.27 + 3.1 * exp(-abs(rim + 0.002) * 920.0));
    vec3 rear = vec3(0.009, 0.013, 0.026) + min(room, 0.4) * 0.045;
    // The view behind: the lit door falls back, and each lamp shows after the car passes it.
    vec2 back = (m - vec2(-0.012, 0.002)) / 0.03;
    if (uCarS > -0.5) {
      float far = uCarS + 1.0;
      // The tunnel runs back to the door: walls, wet floor and roof.
      float zw = 1.9 / max(abs(back.x), 0.001), zf = 1.2 / max(-back.y, 0.001), zc = 1.7 / max(back.y, 0.001);
      float zn = min(zw, min(zf, zc));
      // Past the exit the mirror shows the building in the night, its door lit.
      float gone = uCarS - 19.3;
      vec2 eq = back * gone;
      bool hole = abs(eq.x) < 1.7 && eq.y < 1.7;
      if (gone > 0.0 && zf < gone) {
        rear = vec3(0.005) + vec3(0.034, 0.032, 0.026) * exp(-(gone - zf) * 0.4 - abs(back.x * zf) * 0.45);
      } else if (gone > 0.0 && !hole) {
        if (abs(eq.x) < 5.0 && eq.y < 3.0) rear = vec3(0.011, 0.01, 0.009) * (1.0 + 2.0 * exp(-length(eq - vec2(0.0, 0.3)) * 0.9));
      } else if (zn < far) {
        vec3 shell = zn == zf ? vec3(0.03, 0.032, 0.03) : zn == zc ? vec3(0.008) : vec3(0.02, 0.024, 0.02);
        rear += shell * (0.6 + 4.0 * min(room, 0.6)) * (0.675 + 0.325 * sin(zn * 3.14159)) / (1.0 + zn * 0.12);
      } else {
        // The end wall has a dark frame; the lot shows warm through the opening.
        vec2 dq = back * far;
        float open = step(abs(dq.x), 1.45) * step(dq.y, 1.25);
        vec3 lot = mix(vec3(0.05, 0.03, 0.013), vec3(0.11, 0.075, 0.035), smoothstep(-0.2, 1.2, dq.y));
        lot = mix(lot, vec3(0.022, 0.016, 0.01), smoothstep(-0.35, -0.5, dq.y));
        rear += mix(vec3(0.006), lot, open);
      }
    }
    for (int k = 0; k < 9; k++) {
      float dz = uCarS - AK[k] + 0.3;
      if (k == 3 || dz < 1.0) continue;
      vec2 lq = back * dz - vec2(0.0, 1.6);
      float thick = 0.05 + px * dz / 0.03;
      rear += vec3(0.85, 0.9, 1.0) * 0.5 * smoothstep(0.66, 0.5, abs(lq.x)) * exp(-lq.y * lq.y / (thick * thick)) / (1.0 + dz * 0.15);
    }
    rear *= 0.28 + 0.72 * smoothstep(-0.008, 0.002, m.y + 0.006 + sin(m.x * 85.0) * 0.002);
    rear += vec3(0.035, 0.023, 0.009) * exp(-abs(m.x + 0.071) * 75.0) * (1.0 - smoothstep(-5.0, 0.0, uCarS));
    // The distant headlights stay behind the rear window.
    vec2 lights = vec2(abs(m.x + 0.012) - 0.014, m.y + 0.006);
    rear += vec3(1.0, 0.92, 0.75) * exp(-dot(lights, lights) / 0.000009) * 3.0 * uMirror;
    col = mix(col, mix(rear, frame, smoothstep(-0.005 - px, -0.005 + px, rim)), 1.0 - smoothstep(-px, px, rim));
  }
  // Below the glass: the dash top, dark, with the vent slots along the cowl.
  spill *= 0.16;
  if (g.y < 0.01 || H.x < 0.0) {
    float dash = H.x < 0.0 ? 1.0 : smoothstep(aa * 2.0, -aa * 2.0, g.y);
    float vent = step(0.5, fract(g.x * 40.0)) * smoothstep(-0.07, -0.05, g.y) * smoothstep(-0.015, -0.03, g.y);
    vec3 dc = cabinSurface(normalize(vec3(0.0, 1.0, 0.24 - g.y)), -d, spill, uDash, 0.48, 0.0);
    dc *= (1.0 - 0.76 * vent) * (0.6 + 0.4 * smoothstep(-0.3, 0.0, g.y));
    col = mix(col, dc, dash);
  }
  // A chrome trim runs along the cowl, under the glass.
  float trim = smoothstep(aa * 3.0, 0.0, abs(g.y + 0.009) - 0.0035) * step(abs(g.x), hw);
  col = mix(col, spill * 0.54, trim * 0.85);
  // The wheel and the binnacle stand nearer the glass and take more of the wash light.
  col = cockpit(col, d, spill * 5.0);
  outC = vec4(col, 1.0);
}`;
