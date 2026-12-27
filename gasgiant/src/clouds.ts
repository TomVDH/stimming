// S 4417 b, pass 3: the cloud march at half size.
// LAYERS in world.ts lists the decks down to 640 km.
// Light follows Fire's smoke: HG phase, Beer with multiple scatter and powder, a shadow ambient.
// Output: one RGBA16F target. rgb is the light in front of the sky, a is the cover.
import { BROWN_TOP, BROWN_BASE, WATER_TOP, WATER_BASE, PIT_TOP, PIT_FUNNELS, PIT_BANDS, cycloneTrack, COMMON, DECK, PLANET, ROLL_MAP } from './world.js';
import { SHELVES } from './shelves.js';
import { FUNNEL, MAP_START } from './map.js';
import { CLOUDS } from '../../shared/clouds.js';
import { RUSH_FOG } from '../../shared/fogvolume.js';
import { BANK } from './ammonia.js';
import { PANE } from './port.js';
import { TW_DECL, TW_MARCH, CARD_GL } from '../twisters.js';

/* ---------- K: Railgun's tiled 3D billow noise (copied from volcano/clouds.js) ---------- */
const VOL_NOISE = /* glsl */`
vec3 vh3(vec3 p) {
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
  return fract(sin(p) * 43758.5453123);
}
float vworley(vec3 uv, float f) {
  vec3 id = floor(uv * f), p = fract(uv * f);
  float md = 9.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 o = vec3(float(x), float(y), float(z));
    vec3 d = o + vh3(mod(id + o, f)) * 0.8 + 0.1 - p;
    md = min(md, dot(d, d));
  }
  return clamp(1.0 - sqrt(md), 0.0, 1.0);
}
float vgrad(vec3 i, vec3 w, vec3 o, float f) { return dot(vh3(mod(i + o, f)) * 2.0 - 1.0, w - o); }
float vperlin(vec3 uv, float f) {
  vec3 p = uv * f, i = floor(p), w = fract(p);
  vec3 u = w * w * w * (w * (w * 6.0 - 15.0) + 10.0);
  return mix(mix(mix(vgrad(i, w, vec3(0, 0, 0), f), vgrad(i, w, vec3(1, 0, 0), f), u.x), mix(vgrad(i, w, vec3(0, 1, 0), f), vgrad(i, w, vec3(1, 1, 0), f), u.x), u.y),
             mix(mix(vgrad(i, w, vec3(0, 0, 1), f), vgrad(i, w, vec3(1, 0, 1), f), u.x), mix(vgrad(i, w, vec3(0, 1, 1), f), vgrad(i, w, vec3(1, 1, 1), f), u.x), u.y), u.z);
}
vec4 volAt(vec3 p) {
  float pf = clamp(0.5 + 0.8 * (vperlin(p, 4.0) + 0.5 * vperlin(p, 8.0) + 0.25 * vperlin(p, 16.0)), 0.0, 1.0);
  float wf = vworley(p, 4.0) * 0.625 + vworley(p, 8.0) * 0.25 + vworley(p, 16.0) * 0.125;
  float fine = vworley(p, 6.0) * 0.625 + vworley(p, 12.0) * 0.25 + vworley(p, 24.0) * 0.125;
  return vec4(wf + pf * (1.0 - wf), fine, wf, pf);
}`;
/* ---------- end K ---------- */

// Bakes one z layer of the 64 cubed noise volume per draw.
export const BAKE_FS = /* glsl */`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform float uZ;
${VOL_NOISE}
void main() { o = volAt(vec3(vUv, uZ)); }`;

// The top deck's bands and swirls, baked once in planet coordinates.
// A few whirls sit in east-west bands (Tom, 2026-11-24); each drags the band lines round it.
// The drag runs on log radius inside the whirl, after Tornado alley's deck, so arms never wind up.
// r: the billow height. g: fine streaks along the bands. b: the whirl weight. a: folded ridges.
export const SWIRL_FS = /* glsl */`#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 vUv;
out vec4 o;
uniform sampler3D uVol;
${ROLL_MAP}
// Centre and radius in km, then spin. The first stands ahead of the start view.
const vec4 WH[5] = vec4[5](vec4(-123,-348,300,1), vec4(860,-573,180,-1),
  vec4(-1024,-1270,420,1), vec4(1761,860,240,-1), vec4(737,-2294,150,1));
// The noise at a point in volume units; the volume repeats every unit.
vec4 nz(vec3 p) { return textureLod(uVol, p, 0.0); }
// The billow, streak and ridge values at one noise point.
vec3 layer(vec3 p, vec3 ps) {
  vec4 a = nz(p), b = nz(p * vec3(2.0, 2.0, 1.0) + 0.37), s = nz(ps);
  float bill = a.a * 0.7 + b.a * 0.3;
  float rg = 1.0 - abs(2.0 * (a.r * 0.6 + b.r * 0.4) - 1.0);
  return vec3(bill, s.g, rg * rg);
}
void main() {
  vec2 v = rollPoint(vUv);
  float wt = 0.0, core = 0.0;
  for (int i = 0; i < 5; i++) {
    vec2 c = WH[i].xy;
    vec2 q = v - c;
    float R = WH[i].z, r = max(length(q), 0.5), k = r / R;
    // The bands bend round the whirl and wind into it; inside 0.3 R the core is calm.
    float turn = WH[i].w * (1.6 * exp(-k * k * 1.2) + 0.8 * max(0.0, log(R / max(r, 0.3 * R))));
    float cs = cos(turn), sn = sin(turn);
    v = c + vec2(cs * q.x - sn * q.y, sn * q.x + cs * q.y);
    wt = max(wt, 1.0 - smoothstep(0.5, 1.3, k));
    core = max(core, 1.0 - smoothstep(0.0, 0.3, k));
  }
  // Oblique cuts through the volume keep neighbouring rolls distinct.
  vec2 u = v / 4096.0;
  float slice = dot(u,vec2(1.37,-2.63));
  vec4 wa = nz(vec3(u * vec2(3.7, 7.1), 0.71+slice));
  vec4 wb = nz(vec3(u * vec2(11.3, 25.7), 0.29-2.3*slice));
  u += (wa.ag - 0.5) * vec2(0.051,0.028) + (wb.rg - 0.5) * vec2(0.012,0.006);
  vec3 n = layer(vec3(u.x*4.0,u.y*16.0,0.13+slice+wa.b), vec3(u.x*12.0,u.y*64.0,0.57-3.1*slice));
  // A whirl's core is a calm dome.
  n.x = mix(n.x, 0.62, core * 0.7);
  n.z *= 1.0 - 0.8 * core;
  o = vec4(n.x, n.y, wt, n.z);
}`;

const MARCH_SRC = /* glsl */`#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 vUv;
layout(location = 0) out vec4 o;
// Half-cover distance and transmission at three depths along this ray.
layout(location = 1) out vec4 oD;
uniform vec3 uRanges;
uniform sampler2D uMap, uLut;
uniform sampler3D uVol;
// The top deck's baked swirls: SWIRL_FS.
uniform sampler2D uSwirl;
uniform vec3 uCam, uFwd, uRight, uUp;
// @seg pit
uniform vec2 uPit;
uniform float uFall;
// @end
${PANE}
uniform mat3 uLook;
uniform vec3 uEye;
uniform vec2 uTan;
uniform float uT, uTMap, uSteps, uFine, uWin, uSeed;
// A sub-pixel shift each frame; the history pass builds full detail from it.
uniform vec2 uJit;
// The twisters this pass draws, by index: from uTwLo up to uTwHi.
uniform float uTwLo, uTwHi;
// uMode 0 marches the whole ray. 1 marches to uNear and reads the baked far view past it.
// 2 bakes the far view: it marches from uNear on.
uniform float uMode, uNear;
uniform samplerCube uFar, uFarD;
// The old bake and how far the view has faded to the new one: 1 is all new.
uniform samplerCube uFarO, uFarDO;
uniform float uFarMix;
uniform vec4 uFlash[4];
// Dev tuning: multiple scatter, ambient, bounce, haze reach.
uniform vec4 uTune;
// Dev tuning: the strength of the god rays.
uniform float uRays;
// ?qa: 1 slope, 2 fold, 3 sun, 4 inner, 5 sky and diffuse, 9 many twisters.
uniform float uDbg;
${COMMON}
${FUNNEL}
${CLOUDS}
// @seg ammonia
${BANK}
// @end
// @seg shelves
${SHELVES}
// @end
const float SIG = 1.1;
${PLANET}
${DECK}
const float TOP = 42.0, BOT = -505.0;
const float BROWN_TOP = ${BROWN_TOP.toFixed(1)}, BROWN_BASE = ${BROWN_BASE.toFixed(1)};
const float WATER_TOP = ${WATER_TOP.toFixed(1)}, WATER_BASE = ${WATER_BASE.toFixed(1)};
// This program's zone: it holds only the layers in it.
const float ZLO = 0.0, ZHI = 0.0;
const vec3 FLASH_C = vec3(0.64, 0.72, 1.0);
// Light the dense folds from inside, leaving the skin translucent.
vec3 stormLight(vec3 p, float body) {
  float light = 0.0;
  for (int k = 0; k < 4; k++) {
    vec4 f = uFlash[k];
    if (f.w <= 0.0) continue;
    vec3 delta = f.xyz - p;
    float d2 = dot(delta,delta);
    // @seg pit
    if (uCam.y <= ${PIT_TOP.toFixed(1)} && uCam.y > -470.0) {
      // Let the far bank light its own folds. Keep the foreground dark.
      float radial = length(f.xz-uPit)-length(p.xz-uPit);
      float farBank = smoothstep(50.0,260.0,length(f.xz));
      float span = mix(31.0,145.0,farBank);
      float arc = (d2+4.0*radial*radial+8.0*delta.y*delta.y)/(span*span);
      float veil = smoothstep(19.0,66.0,length(p-uCam));
      light += f.w*veil*mix(0.32,0.78,farBank)*(exp(-arc)+0.21*exp(-0.23*arc));
      continue;
    }
    // @end
    float radius = 4.0 + 2.2 * smoothstep(0.0,1.2,f.w);
    float core = exp(-d2/(radius*radius));
    float halo = exp(-sqrt(d2)/(2.2*radius));
    light += f.w * (2.8*core + 0.44*halo);
  }
  return FLASH_C * light * mix(0.28,1.55,body);
}
const vec3 SKY_C = vec3(0.07, 0.14, 0.17);
vec4 lut(float h) { return textureLod(uLut, vec2(clamp((h - LUT_LO) / (LUT_HI - LUT_LO), 0.0, 1.0), 0.5), 0.0); }
vec3 gAlb = vec3(1.0);
float gOpen = 0.0;
// gUnder: 1 on a void's ceiling, where the floor's light bounces up.
float gUnder = 0.0;
// gFold: 1 in the top deck's folds and valleys, 0 on its crests.
float gFold = 0.0;
// gTw: a twister's side to the light (-1 to 1), its depth 0 core to 1 rim, its height 0 to 1.
// gTw.w is 1 where a twister sets the density.
vec4 gTw = vec4(0.0);
// gFace: the sun on the top deck's slope over the sun on flat cloud; 1 off the deck.
float gFace = 1.0;
// gDeep: km under a deck's top, for the light that diffuses down into it; -1 outside.
float gDeep = -1.0;
// The floor's colour, for the light it bounces up.
vec3 gBounceC = vec3(1.0);
vec3 th3(vec2 c) { vec3 p = vec3(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)), dot(c, vec2(419.2, 371.9))); return fract(sin(p) * 43758.5453); }
// A tower in a void: one per cs km cell at most.
// Towers gather in clusters and lines, as convection does; open plains lie between.
// A third join floor and ceiling, a third rise as plumes, a third hang from the ceiling.
// fill is the share of cells with a tower in a cluster.
float tower(vec3 p, float h, float flo, float cei, float seed, float nb, float cs, float fill, out float f) {
  vec2 cell = floor(p.xz / cs);
  vec3 r = th3(cell + seed);
  vec3 r2 = th3(cell + seed + 41.0);
  float cl = textureLod(uVol, vec3((cell + 0.5) * 0.09, fract(seed * 0.13) + 0.31), 0.0).a;
  float on = step(1.0 - fill * 1.8 * smoothstep(0.4, 0.66, cl), r.z);
  float k = cs / 48.0 * (0.5 + 0.9 * r2.x);
  f = clamp((h - flo) / (cei - flo), 0.0, 1.0);
  float len = r2.y < 0.34 ? 1.0 : 0.3 + 0.6 * r2.z;
  float g = r2.y < 0.67 ? f / len : (f - 1.0 + len) / len;
  float inside = step(0.0, g) * step(g, 1.0);
  g = clamp(g, 0.0, 1.0);
  float lean = (g - 0.5) * (r.z - 0.5) * 9.0 * k;
  vec2 c = (cell + 0.25 + 0.5 * r.xy) * cs + vec2(lean, lean * 0.6) + 2.0 * k * vec2(sin(g * 7.0 + r.x * 6.0), cos(g * 5.0 + r.y * 6.0));
  // Joined towers flare at both ends; plumes spread an anvil; pendants taper to a tip.
  float e = r2.y < 0.34 ? abs(2.0 * g - 1.0) : g;
  float rad = k * (1.6 + 2.4 * r.y) * (0.45 + 1.5 * e * e * e) * (0.75 + 0.5 * nb);
  rad *= r2.y < 0.34 ? 1.0 : r2.y < 0.67 ? 1.0 - smoothstep(0.88, 1.0, g) * 0.8 : smoothstep(0.0, 0.15, g);
  float dl = rad - length(p.xz - c);
  // The upper void's towers fray at the rim and fade at each end (Tom, 2026-11-24).
  // The density climbs over most of the radius, so the rim shows no hard edge.
  if (seed == 3.1) {
    float g0 = r2.y < 0.67 ? f / len : (f - 1.0 + len) / len;
    float ends = smoothstep(-0.06, 0.04, g0) * (1.0 - smoothstep(0.86, 1.0, g0));
    float rim = smoothstep(-0.2 * rad, 0.9 * rad + 1.6 * k, dl + (nb - 0.5) * rad * 0.8);
    return on * ends * rim * rim;
  }
  return on * inside * smoothstep(0.0, 1.6 * k, dl);
}
// Thin sheets stacked from bot up, one in each gap km.
// Each sheet has its own height, thickness and cover; id names it.
float sheets(float h, float bot, float gap, float thick, float nb, float hole, float lod, out vec3 id) {
  float s = (h - bot) / gap;
  id = th3(vec2(floor(s), bot));
  float y = (fract(s) - 0.35 - 0.3 * id.x) * gap + 0.12 * gap * (nb - 0.5);
  float th = thick * (0.5 + id.y);
  float cov = smoothstep(0.0, 0.12, hole - 0.25 - 0.45 * id.z);
  return (1.0 - smoothstep(th * 0.3, th + 0.4 + lod, abs(y))) * cov;
}
float band(float h, float lo, float hi, float w) { return smoothstep(lo - w, lo + w, h) * (1.0 - smoothstep(hi - w, hi + w, h)); }
// The violet front keeps its original wind direction.
const vec2 GY_C = vec2(-120.0, -420.0);
// The break lies beyond the right-hand column. Its light travels across the void.
const vec2 RIFT = vec2(77.0, -117.0);
vec3 riftDir(vec2 xz, float h) {
  return normalize(vec3(RIFT.x - xz.x, max(2.0 - h, 0.1), RIFT.y - xz.y));
}
// Project the ragged shade of the lip along the rays from the opening.
// The finite width at the throat keeps the source soft at grazing angles.
float riftLight(vec2 xz, float h) {
  float drop = max(0.0, -h);
  vec2 slope = (xz - RIFT) / (drop + 2.0);
  vec2 edge = (slope + vec2(2.36, -1.12)) * vec2(0.52, 2.6);
  float r2 = dot(edge, edge);
  if (r2 >= 1.0) return 0.0;
  vec4 lip = textureLod(uVol, vec3(edge * vec2(1.18, 0.09) + vec2(0.21, 0.62), 0.47 + uT * 0.0008), 0.0);
  // The broad gaps overlap in the haze. Smaller breaks split the bright bands.
  float u = edge.x + 0.07 * (lip.g - 0.5);
  vec4 x = (u - vec4(-0.63, -0.17, 0.24, 0.56)) / vec4(0.105, 0.125, 0.085, 0.11);
  vec3 y = (u - vec3(-0.39, 0.055, 0.405)) / vec3(0.065, 0.055, 0.045);
  float slits = dot(exp(-x * x), vec4(0.52, 0.83, 0.6, 0.46))
              + dot(exp(-y * y), vec3(0.48, 0.38, 0.3));
  float lanes = 0.09 + slits * (0.45 + 0.6 * smoothstep(0.2, 0.8, lip.a));
  return (1.0 - smoothstep(0.12, 1.0, r2)) * mix(1.0, lanes, smoothstep(0.0, 5.0, drop));
}
// @seg brown
// Wind cuts a narrowing passage through the last banks.
float violetWall(vec3 p, float width, vec4 eddy, vec3 wind) {
  float lip = length(p.xz + 3.4 * (eddy.ag - 0.5)) + 3.0 * (eddy.b - 0.5);
  float fringe = textureLod(uVol, (p + 0.5 * eddy.agb) / 2.6 - wind, 0.0).g;
  return smoothstep(width - 0.65, width + 0.6, lip + 1.7 * (fringe - 0.48));
}
// The lower current follows the tangent of the deep gyre.
vec4 passageCell(vec3 p, bool water) {
  vec3 q;
  float depth = (WATER_TOP - p.y) / (WATER_TOP - WATER_BASE);
  float closeIn = smoothstep(0.48, 1.0, depth);
  if (water) {
    vec2 radial = normalize(-GY_C);
    float y = 16.0 * (1.0 - depth) - 1.6 * sin(3.14159 * depth);
    float along = dot(p.xz, vec2(radial.y, -radial.x));
    float across = dot(p.xz, radial);
    // The lower shelf curls across the descent column.
    q = vec3(0.74 * along - 0.22 * (y - 8.0), 0.91 * y, 0.78 * across - 0.8 - 5.2 * closeIn);
  } else {
    float y = (p.y - WATER_TOP) * (18.0 / (BROWN_TOP - WATER_TOP));
    q = vec3(0.8 * p.x + 0.14 * (y - 6.0), y * 0.94, p.z * 0.86);
  }
  vec4 fold = textureLod(uVol, q / 31.0 - vec3(uT * 0.001, 0.0, 0.0), 0.0);
  q += (fold.agb - 0.5) * vec3(4.2, 3.0, 3.0);
  vec4 bank = ammoniaBank(q, uFine);
  // The bake holds the long shadow. A nearer fold screens skylight.
  float cover = textureLod(uBank, (q.xzy + vec3(0.46, -0.22, 0.72) - BANK_LO) / BANK_SPAN, 0.0).r;
  bank.g *= 1.0 - 0.66 * smoothstep(0.3, 0.86, cover);
  // The downdraft cuts through the shelf towards the violet deck.
  vec2 centre = water ? vec2(-0.6 + 0.15 * q.z, 10.0 + 0.23 * q.z)
                      : vec2(1.2 - 0.18 * q.z, 9.2 + 0.32 * q.z);
  vec2 throat = q.xy - centre;
  float pocket = length(throat * vec2(0.24, 0.32)) + 0.78 * (fold.g - 0.5);
  float gap = max(1.0 - smoothstep(0.52, 1.25, pocket),
                  smoothstep(0.5, 0.74, fold.a + 0.35 * (fold.b - 0.5)));
  gap *= 1.0 - closeIn;
  bank.r = smoothstep(0.05, 0.96, bank.r * (1.0 - gap));
  bank.ga = mix(bank.ga, vec2(1.0), gap);
  if (water) {
    vec3 wind = vec3(uT * 0.004, 0.0, 0.0);
    vec4 eddy = textureLod(uVol, p / 9.0 - wind, 0.0);
    float width = 4.6 * (1.0 - closeIn * closeIn);
    float wall = violetWall(p, width, eddy, wind);
    float veil = closeIn * smoothstep(0.26, 0.85, eddy.g + 0.23 * closeIn);
    bank.r = mix(bank.r, 1.0, 0.52 * veil) * wall;
    bank.ga *= 1.0 - veil * vec2(0.64, 0.27);
    // The new cuts expose ridges that the original bake shaded.
    if (bank.r > 0.0) {
      vec3 above = p + vec3(0.21, 0.38, -0.11);
      float shade = violetWall(above, width, textureLod(uVol, above / 9.0 - wind, 0.0), wind);
      float exposed = max(0.0, wall - shade);
      bank.g = mix(bank.g, 0.94, exposed) * (1.0 - 0.42 * shade * closeIn);
      bank.b = clamp(bank.b + 0.58 * (wall - shade), 0.0, 1.0);
    }
  }
  return bank;
}
// Overlap the ragged edges, keeping each cell's light with its density.
vec4 passageBank(vec3 p) {
  float above = p.y - WATER_TOP;
  if (above >= 5.0) return passageCell(p, false);
  if (above <= -3.0) return passageCell(p, true);
  float roll = textureLod(uVol, p / 26.0 - vec3(uT * 0.001, 0.0, 0.0), 0.0).a;
  float green = smoothstep(-2.0, 4.0, above + 2.0 * (roll - 0.5));
  vec4 a = passageCell(p, false), b = passageCell(p, true);
  float density = mix(b.r, a.r, green);
  return vec4(density, mix(b.gba, a.gba, green * a.r / max(density, 1e-5)));
}
// The bright lip sees light from higher, greener cloud.
vec3 passageLight(vec4 bank, float h, float mu) {
  float violet = 1.0 - smoothstep(WATER_TOP - 5.0, WATER_TOP + 8.0, h);
  float crest = smoothstep(0.18, 0.82, bank.b);
  float open = bank.g * (0.14 + 2.2 * crest) * (1.0 - 0.62 * bank.r);
  float powder = 1.0 - 0.48 * (1.0 - max(mu, 0.0)) * exp(-5.0 * bank.r);
  vec3 sky = lut(h + 6.0).rgb;
  vec3 body = lut(h).rgb * mix(vec3(0.79, 1.0, 0.94), vec3(1.32, 0.86, 1.27), violet);
  // Scattered light penetrates the banks below the last bright ridges.
  vec3 fill = body * (vec3(0.05, 0.06, 0.12) + bank.a * (0.12 + 0.64 * uTune.x)) * uTune.y;
  vec3 rim = mix(body, sky, 0.68) * open * powder * (1.46 + 0.72 * clPhase(mu));
  return fill + rim;
}
// @end
// A break in a void's ceiling: ragged gaps 20 to 40 km across that drift slowly.
// The same gap runs through the deck above, so light falls through it.
// soft widens the edge: light through a thick deck spreads into a penumbra.
float breakAt(vec2 xz, float seed, float soft) {
  vec4 v = textureLod(uVol, vec3(xz / 260.0 + vec2(uT * 0.00004, fract(seed * 0.71)), fract(seed * 0.37)), 0.0);
  // The brown deck under the upper void stays mostly closed (Tom, 2026-11-24).
  float th = seed == 7.7 ? 0.08 : 0.0;
  float b = smoothstep(0.64 + th - soft, 0.72 + th + 0.3 * soft, v.a + 0.1 * (v.r - 0.5));
  // @seg nave
  // Slots in the veil also admit the shafts that cross the nave.
  if (seed == 11.3) {
    vec2 q = xz + (v.gb-0.5)*8.0 + vec2(2.3,-0.8)*sin(0.052*uT+0.026*xz.y);
    float slot = min(length((q-vec2(22.0,-42.0))*vec2(1.0,0.36)),
                     length((q-vec2(49.0,-93.0))*vec2(1.0,0.52)));
    b = max(0.66*b,1.0-smoothstep(3.0-14.0*soft,7.0+34.0*soft,slot));
    b = max(b,1.0-smoothstep(3.5,10.0+12.0*soft,length(q*vec2(1.0,0.52))));
  }
  // @end
  // @seg indigo
  // The storm below sees the same opening as the descending probe.
  if (seed == 5.9) {
    float mouth = length((xz-vec2(3.0,-9.0))*vec2(1.0,0.58))+4.0*(v.g-0.5);
    b = max(b,1.0-smoothstep(8.0,14.0+20.0*soft,mouth));
  }
  // @end
  // Under the top deck, narrow rifts 2 to 8 km across let shafts in close by.
  // Two crossed scales hide the noise tile's repeat.
  if (seed == 3.1) {
    // At grazing range the march cannot resolve the narrow gaps. Keep the
    // wide field and the mean transmission of the smaller openings.
    float farK = smoothstep(110.0, 390.0, length(xz - uCam.xz));
    float broad = 0.72 * b + (soft > 0.0 ? 0.045 : 0.02);
    if (farK >= 1.0) return broad;
    vec2 xr = vec2(0.8 * xz.x - 0.6 * xz.y, 0.6 * xz.x + 0.8 * xz.y);
    float w1 = textureLod(uVol, vec3(xz / 37.0 + vec2(uT * 0.0001, 0.29), 0.83), 0.0).a;
    float w2 = textureLod(uVol, vec3(xr / 53.0 + vec2(0.61, uT * 0.00007), 0.17), 0.0).g;
    float rift = smoothstep(0.71 - 0.6 * soft, 0.81 + 0.2 * soft, w1 * 0.65 + w2 * 0.45);
    b = max(b * (0.51 + 0.49 * smoothstep(0.19,0.72,w2)), rift);
    if (soft == 0.0) b = max(b, 1.0 - smoothstep(2.0, 5.5, length(xz - RIFT) + 2.0 * (w2 - 0.5)));
    b = mix(b, broad, farK);
  }
  return b;
}
// The void round a height, floor included: its ceiling and its seed. x under -1000 means none.
vec2 voidOver(float h) {
  // @seg nave
  // Start transmitting shaft light in the last six km of the Veil.
  if (h >= -158.0 && h < -152.0) return vec2(-158.0, 11.3);
  // @end
  return h > BROWN_TOP - 6.0 && h < 0.0 ? vec2(2.0, 3.1) : h > WATER_TOP - 6.0 && h < BROWN_BASE ? vec2(BROWN_BASE, 7.7)
    : h > -236.0 && h < -158.0 ? vec2(-158.0, 11.3) : vec2(-1e4, 0.0);
}
// The hanging folds and water crowns soften both light boundaries.
float fallLight(float h) {
  return smoothstep(0.0, 2.0, BROWN_BASE - h) * smoothstep(WATER_TOP - 4.0, WATER_TOP + 3.0, h);
}
// The share of the light from above that reaches p through a break.
float shaftAt(vec3 p, float h, vec3 ld, vec3 upv, vec2 vo) {
  vec3 q = p + ld * ((vo.x - h) / max(dot(ld, upv), 0.2));
  return breakAt(q.xz, vo.y, 0.12);
}
vec3 deepLight(vec3 upv) { return normalize(upv * 0.75 + normalize(SUN - upv * dot(SUN, upv)) * 0.66); }
// @seg upper
${TW_DECL}
// @end
// @seg upper
const vec4 CROSSWIND = vec4(77.0, 27.0, -24.0, -0.15);
const vec3 ICE_TINT = vec3(0.81, 0.98, 0.9);
// Condensation in three wind layers. The middle current crosses the flatter
// ones. Sample in wind coordinates so the filaments travel with their folds.
float shearMist(vec3 p, float h, float t, float ds) {
  if (h > -6.0 || h < BROWN_TOP + 6.0 || t > 320.0) return 0.0;
  float z = -p.z + 0.13 * p.x;
  // Centre downwind, half depth, height and crosswind slope in km.
  vec4 layer = z < 40.0 ? vec4(18.0, 9.0, -22.0, 0.044)
             : z < 118.0 ? CROSSWIND
             : vec4(196.0, 72.0, -30.0, 0.018);
  float depth = (z - layer.x) / layer.y;
  float scale = 0.36 + layer.x * 0.009;
  float y = h - layer.z - layer.w * p.x;
  // A second pocket condenses beneath the main stream as the wind turns.
  if (z < 118.0 && y < -8.0) y += 15.0 + clamp(0.065 * p.x, -2.0, 5.0);
  y /= scale;
  if (abs(depth) >= 1.0 || abs(y) > 7.0) return 0.0;
  float x = (p.x - uT * (0.33 + layer.w)) / scale;
  vec4 roll = textureLod(uVol, vec3(x / 113.0, z / 240.0, 0.61), 0.0);
  y += 4.1 * (roll.a - 0.5) + depth * 0.7 + 1.4 * (roll.g - 0.5);
  float w = 1.0 - smoothstep(0.15, 1.0, abs(depth));
  // A gust peels a second, thinner strand from the cloud.
  float strand = y + 2.8 + 2.2 * (roll.b - 0.5);
  float sheet = 1.0 - smoothstep(0.0, 1.0 + 1.65 * roll.b, abs(y))
              + 0.55 * (1.0 - smoothstep(0.0, 1.1, abs(strand)));
  if (sheet * w <= 0.0) return 0.0;
  vec3 q = vec3(x / 97.0, y / 4.5, z / 175.0) + 0.12 * roll.bag;
  vec4 streak = textureLod(uVol, q, 0.0);
  // Lose fine strands before a step spans an entire strand.
  float detail = 1.0 - smoothstep(0.9, 4.0, ds);
  float thread = textureLod(uVol, q * vec3(2.1, 3.4, 1.4) + 0.15 * streak.bag, 0.0).b;
  float veil = smoothstep(0.38, 0.8, streak.a + 0.45 * (roll.b - 0.5) + detail * 0.44 * (thread - 0.5));
  return w * sheet * veil * (0.51 / layer.y) * (1.0 - smoothstep(210.0, 320.0, t))
    * band(h, BROWN_TOP + 8.0, -8.0, 2.0);
}
// @end
// Storm curtains and rare twisters in a void from flo to cei.
// cu is the share of storm cells with a curtain; tw the share of curtains with a twister.
// Storms gather where convection does, as the towers do.
float stormsIn(vec3 p, float h, float flo, float cei, float seed, float cs, float tw, float cu, float lod) {
  float H = cei - flo;
  float f = clamp((h - flo) / H, 0.0, 1.0);
  float res = 0.0;
  vec2 cell = floor(p.xz / cs);
  vec3 r = th3(cell + seed + 29.0);
  vec3 r2 = th3(cell + seed + 53.0);
  float cl = textureLod(uVol, vec3((cell + 0.5) * 0.11, fract(seed * 0.13) + 0.62), 0.0).a;
  if (r.z > 1.0 - cu * 1.8 * smoothstep(0.42, 0.66, cl)) {
    vec2 c = (cell + 0.5) * cs + (r.xy - 0.5) * cs * 0.3;
    float rc = cs * (0.14 + 0.14 * r.y);
    // A curtain: rain that hangs from the ceiling in streaks and dries before the floor.
    float e = length((p.xz - c) * vec2(1.0, 1.7));
    if (e < rc) {
      float st = textureLod(uVol, vec3(p.x / 4.0, h / 60.0 - uT * 0.004, p.z / 4.0) + r, 0.0).g;
      float reach = 0.3 + 0.6 * r.x;
      float hang = smoothstep(1.0 - reach, 1.0 - reach + 0.35, f);
      // A distant step spans many rain streaks. Resolve the curtain's broad
      // folds instead of baking isolated opaque drops into the horizon.
      float rain = smoothstep(0.45, 0.8, st);
      if (seed == 3.1) {
        float wide = textureLod(uVol, vec3(p.x / 55.0, h / 160.0 - uT * 0.001, p.z / 88.0) + r, 0.0).a;
        rain = mix(rain, 0.065 + 0.18 * wide, smoothstep(0.1, 0.65, lod));
      }
      res = 0.3 * smoothstep(rc, rc * 0.4, e) * rain * hang;
    }
    // A twister drops from the rain-free base at the curtain's edge.
    // ?qa view 9 drops a twister at every curtain.
    if (r2.z > 1.0 - (uDbg > 8.5 && tw > 0.0 ? 1.0 : tw)) {
      float an = r2.x * 6.2832;
      vec2 tc = c + vec2(cos(an), sin(an) / 1.7) * rc * 1.05;
      // It wanders slowly; the foot trails the top; the rope sways.
      tc += rc * 0.15 * vec2(sin(uT * 0.013 + r2.y * 6.3), cos(uT * 0.011 + r2.x * 6.3));
      tc += vec2(cos(an), sin(an)) * (1.0 - f) * H * 0.35 * (r2.y - 0.3);
      tc += H * 0.04 * vec2(sin(f * 6.0 + uT * 0.07 + r2.y * 9.0), cos(f * 5.0 + uT * 0.06 + r2.x * 9.0));
      vec2 q = p.xz - tc;
      float rr = length(q);
      float f3 = f * f * f;
      float rad = H * (0.008 + 0.01 * r2.y) * (1.0 + 9.0 * f3 * f3) + H * 0.05 * exp(-f * 20.0);
      if (rr < rad * 1.6 + 0.4) {
        // The wall swirls on angle and log radius, as in Tornado alley, so it never winds up.
        float a = atan(q.y, q.x) - uT * (0.4 + 0.5 * r2.x) - 2.0 * log(max(rr, 0.05));
        float sw = textureLod(uVol, vec3(cos(a) * 0.4 + r2.x, h / (H * 0.6) - uT * 0.01, sin(a) * 0.4 + r2.y), 0.0).r;
        float twd = smoothstep(rad * 1.25 + 0.3, rad * 0.5, rr) * (0.35 + 0.9 * sw) * mix(0.45, 1.0, smoothstep(0.0, 0.15, f));
        if (twd > res) {
          res = twd;
          // Its side to the light comes from above, slanted to the sun, as deepLight() sets it.
          vec3 lt = deepLight(normalize(p - PC));
          gTw = vec4(dot(q / max(rr, 1e-3), normalize(lt.xz + 1e-5)), clamp(rr / (rad * 1.25 + 0.3), 0.0, 1.0), f, 1.0);
        }
      }
    }
  }
  return res;
}
// Thunderheads grow out of the deck. Both lighting and view rays see the same crown.
float thunderhead(vec3 p, float h, float sr, float lod, out float depth) {
  depth = -1.0;
  if (h < 4.0 || sr < 0.3) return 0.0;
  // Stagger the rows so the crowns do not line up along the wind.
  mat2 grid = mat2(0.96,0.28,-0.28,0.96);
  vec2 field = grid*p.xz/90.0;
  vec2 shift = vec2(0.5*mod(floor(field.y),2.0),0.0);
  vec2 cell = floor(field+shift);
  vec3 seed = th3(cell + 71.0);
  if (seed.z < 0.917) return 0.0;
  vec2 centre = transpose(grid)*(cell-shift + 0.335 + 0.33 * seed.xy) * 90.0;
  vec2 q = p.xz - centre;
  if (dot(q,q) > 900.0) return 0.0;
  float edgeFade = 1.0 - smoothstep(576.0, 900.0, dot(q,q));
  float zone = mapAt(centre).r;
  // Towers group on high banks. Vary their footprint and the windward lobe.
  vec3 shape = th3(cell + 33.7);
  float lift = smoothstep(0.93, 1.015, seed.z + 0.043 * zone);
  float base = 7.0 + 12.0 * zone;
  float height = (32.0 + 6.0 * seed.x - base) * lift;
  float g = max((h - base) / max(height, 1.0), 0.0);
  float lean = min(g, 1.0);
  vec3 pos = vec3(q.x, h - 0.02 * uT, q.y);
  vec4 rolls = textureLod(uVol, pos / 32.0 + seed, 0.0);
  vec4 lobes = textureLod(uVol, (pos + rolls.agb * 3.0) / 9.0, 0.0);
  q -= vec2(4.5, 1.1) * lean * lean + (rolls.ag - 0.5) * 6.0;
  vec2 u = q * vec2(0.89, 1.12) / (10.0 + 11.0 * shape.x);
  vec2 v = u + vec2(0.54, shape.y-0.5), w = u - vec2(0.51, shape.z-0.5);
  // Measure through each crown, so billows wrap round its sides.
  float centreCap = 1.0 - sqrt(1.65 * dot(u,u) + g * g);
  float sides = max(0.52 + 0.4*shape.z - sqrt(dot(v,v) + g*g), 0.48 + 0.4*shape.y - sqrt(dot(w,w) + g*g));
  float skirt = 0.39 - 0.16 * dot(u,u) - g;
  float dome = height * max(max(centreCap, sides), skirt);
  depth = dome + 8.0 * (rolls.b - 0.48) + 3.5 * (lobes.g - 0.48);
  depth = min(depth, h - 4.0);
  return lift * edgeFade * smoothstep(0.3, 0.45, sr) * smoothstep(-0.8, 1.4 + lod, depth) * (0.35 + 0.55 * lobes.r);
}
// The same rounded cells cast the short shadows on the ammonia deck.
float cloudRelief(vec3 p, float h, float throat, out float crease) {
  crease = 0.0;
  float cells = (1.0 - smoothstep(95.0, 390.0, distance(p, uCam))) * throat;
  if (cells <= 0.0) return 0.0;
  vec3 puff = vec3(p.x, h * 0.78 - uT * 0.018, p.z);
  puff.y += dot(p.xz,vec2(0.237,-0.361));
  vec4 body = textureLod(uVol, puff / 36.0 + vec3(0.29, 0.0, 0.58), 0.0);
  puff += (body.agb - 0.5) * 2.6;
  vec4 head = textureLod(uVol, puff / 10.3, 0.0);
  vec4 fray = textureLod(uVol, (puff + head.gba * 0.55) / 3.2, 0.0);
  float detail = 1.0 - smoothstep(35.0, 165.0, distance(p, uCam));
  float crest = smoothstep(0.32, 0.82, body.b) - 0.42;
  float relief = 5.6 * crest + 3.3 * (head.b - 0.44) + detail * 1.4 * (fray.g - 0.44);
  crease = cells * (0.36 * crest + 0.66 * (head.b - 0.44) + detail * 0.42 * (fray.g - 0.44));
  return cells * clamp(relief, -4.5, 5.5);
}
// Light and view rays cross the same gaps between ammonia banks.
float ammoniaFill(vec3 p, float h, float deep) {
  float inside = smoothstep(1.0, 4.5, deep) * (1.0 - smoothstep(70.0, 180.0, distance(p, uCam)));
  if (inside <= 0.0) return 1.0;
  vec3 q = vec3(p.x, h - uT * 0.045, p.z);
  vec4 roll = textureLod(uVol, q / 23.0 + vec3(0.17, 0.34, 0.57), 0.0);
  vec4 curl = textureLod(uVol, (q + 2.8 * (roll.agb - 0.5)) / 7.5, 0.0);
  float bank = roll.b + 0.44 * (curl.g - 0.5) + 0.22 * (roll.a - 0.5);
  // The capsule crosses a thin pocket between the banks.
  bank -= 0.2 * (1.0 - smoothstep(0.5, 4.5, length(p.xz)));
  return mix(1.0, 0.025 + 0.54 * smoothstep(0.46, 0.75, bank), inside);
}
// The void ceilings share one profile. Flat maps keep the folds coherent
// through their depth. The last two terms only roughen nearby skins.
float voidRoll(vec2 xz, float seed, float fine, float skin) {
  vec3 lq = vec3(xz.x,0.0,xz.y);
  vec4 wq = textureLod(uVol, lq / 90.0 + vec3(0.0, seed * 0.1 + uT * 0.0002, 0.0), 0.0);
  lq += (wq.xyz - 0.5) * 34.0;
  float roll = textureLod(uVol, vec3(lq.x / 160.0, seed * 0.1 + 0.5, lq.z / 60.0), 0.0).a;
  float l1 = textureLod(uVol, lq / 48.0 + vec3(0.0, seed * 0.1 + 0.25, 0.0), 0.0).b;
  float k1 = smoothstep(0.3, 0.95, l1);
  float drop = 3.0 * (roll - 0.5) + 4.5 * k1 * k1;
  if (fine>0.0) {
    float l2 = textureLod(uVol, lq / 16.0 + vec3(0.5, seed * 0.1 + 0.75, 0.2), 0.0).b;
    drop += (1.5 * smoothstep(0.4, 0.95, l2) + 0.6 * (skin - 0.5)) * fine;
  }
  return drop;
}
// @seg pit
${CARD_GL}
${RUSH_FOG}
uniform float uInflow;
vec4 rfNoise(vec3 s) {
  return textureLod(uVol,s,0.0).agbr;
}
float rfGust(float u) {
  return smoothstep(0.48,0.85,rfNoise(vec3((u-uRfTravel)/230.0,0.2,0.6)).r);
}
vec3 rfLight(vec3 p, vec3 d, float t, float g, float fine) {
  return vec3(0.046,0.061,0.126)*(0.41+0.94*g)+stormLight(p,0.12);
}
const vec4 fronts[${PIT_BANDS.length}] = vec4[](
  ${PIT_BANDS.map(b => `vec4(${[b.alt,b.width,b.slope,b.intercept].map(n=>n.toFixed(5)).join(',')})`).join(',\n  ')});
// The long tendrils cross the glide obliquely. Sample the shared fog through
// their whole thickness, including the portion behind the moving observer.
float pitFront(vec3 p, out float light) {
  vec2 q = p.xz-uPit;
  light = 0.0;
  if (q.y<165.0 || q.y>750.0 || abs(q.x)>370.0) return 0.0;
  float r = length(q), h = altOf(p);
  for (int i=0; i<${PIT_BANDS.length}; i++) {
    vec4 b = fronts[i];
    float x = (r+b.z*q.x-b.w+0.72*(h-b.x))/b.y;
    if (abs(x)>1.6 || abs(h-b.x)>49.0) continue;
    vec3 wind = vec3(-0.52*r,0.65*(h-b.x),0.18*q.x);
    vec3 flow = wind-vec3(uRfTravel,0,0);
    vec4 curl = rfNoise(flow/vec3(100,73,55));
    vec4 fold = rfNoise(flow/vec3(45,34,24)+curl.agb*0.18);
    float skin = abs(x+0.73*(curl.a-0.5)+0.34*(fold.g-0.5));
    float drift = h-b.x+13.0*(curl.g-0.5)+5.0*(fold.a-0.5);
    float mass = (1.0-smoothstep(0.04,0.84,skin))*(1.0-smoothstep(1.5,11.5,abs(drift)));
    mass *= smoothstep(165.0,246.0,q.y)*(1.0-smoothstep(195.0,370.0,abs(q.x)));
    wind.yz += (curl.gb-0.5)*vec2(13.0,6.0);
    float strand = rfDens(wind,rfGustAt(wind));
    light = smoothstep(0.17,0.78,fold.a+0.49*(curl.g-0.5));
    return uInflow*mass*(0.016+0.085*light+0.76*strand);
  }
  return 0.0;
}
// Two broad streams descend with the spiral. Their positions and scale
// depend only on the storm, including when the capsule stops or reverses.
float pitWisp(vec3 p, out float light) {
  vec2 q = p.xz-uPit;
  float r = length(q);
  light = 0.0;
  if (r<100.0 || r>820.0) return 0.0;
  float turn = 0.68*log(r/600.0);
  vec2 lane = mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*q;
  if (lane.y<0.0) return 0.0;
  float angle = atan(lane.x,lane.y);
  float height = altOf(p)+285.0-0.16*(r-600.0)+57.0*(1.0-smoothstep(98.0,342.0,r));
  float span = smoothstep(100.0,180.0,r)*(1.0-smoothstep(640.0,820.0,r));
  if (abs(height)>67.0 || angle< -0.91 || angle>0.6) return 0.0;
  // Map the shared fog's curtains onto the streamlines in kilometres.
  vec3 wind = vec3(-0.24*r,0.53*height,54.0*angle);
  vec3 flow = wind-vec3(uRfTravel,0.0,0.0);
  vec4 curl = rfNoise(flow/vec3(152.0,54.0,92.0));
  vec2 bend = vec2(angle,height)+vec2(0.23,47.0)*(curl.gr-0.5);
  vec2 left = (bend-vec2(-0.45,7.0))/vec2(0.19,19.0);
  vec2 right = (bend-vec2(0.18,-16.0))/vec2(0.16,16.0);
  float edge = sqrt(min(dot(left,left),dot(right,right)));
  span *= 1.0-smoothstep(0.18,1.25,edge+0.83*(curl.b-0.5));
  if (span<=0.0) return 0.0;
  vec4 roll = rfNoise(flow/vec3(62.0,34.0,43.0)+0.42*curl.gbr);
  wind.yz += (curl.bg-0.5)*vec2(18.0,9.0)+5.0*(roll.rg-0.5);
  light = smoothstep(0.22,0.74,roll.b+0.5*(curl.r-0.5));
  return uInflow*span*(0.19+1.15*light)*rfDens(wind,rfGustAt(wind));
}
uniform float uPixA, uCardK, uRimK;
const vec3 farStorms[${PIT_FUNNELS.length}] = vec3[](
  ${PIT_FUNNELS.map(f => `vec3(${f.map(v => v.toFixed(1)).join(',')})`).join(',\n  ')});
const float PIT_RISE = 570.0;
const vec2 PIT_ENTRY = vec2(${cycloneTrack(PIT_TOP).centre.join(',')});
// Flare out from the downdraft before a low ray can hit the near roof.
float pitLift(vec2 q) {
  float x = clamp((length(q+PIT_ENTRY)-12.0)/810.0,0.0,1.0);
  // Set the underside in place while the lip still hides it.
  return PIT_RISE*x*(2.0-x)*smoothstep(230.0,238.0,-uCam.y);
}
// Keep the deck's lighting coordinates through the raised underside.
float pitHeight(vec3 p, float h) {
  if (h<=-293.0) return h;
  float lift = pitLift(p.xz-uPit);
  float deck = h-lift*min(1.0,(h+293.0)/(34.0+lift));
  // Long steps into the distant roof must stay in Indigo's light.
  return mix(deck,min(deck,-258.0),smoothstep(80.0,250.0,lift));
}
vec3 roofLight(float crest) {
  return mix(vec3(0.003,0.008,0.022),vec3(0.016,0.041,0.079),crest);
}
float pitRoll(vec2 ceiling) {
  // Broad folds stay legible across the far half of the chamber.
  float farK = smoothstep(440.0,1580.0,length(ceiling));
  if (farK>=1.0) return voidRoll(ceiling/24.0,5.9,0.0,0.5);
  if (farK<=0.0) return voidRoll(ceiling/8.0,5.9,0.0,0.5);
  return mix(voidRoll(ceiling/8.0,5.9,0.0,0.5),voidRoll(ceiling/24.0,5.9,0.0,0.5),farK);
}
// Project the gas back to one slit between Indigo's rolls.
float pitSlit(vec3 p, vec3 light) {
  float top = PIT_RISE-259.0;
  float depth = max(0.0,top-altOf(p));
  vec2 q = p.xz-uPit-vec2(154.0,-497.0)-light.xz*(altOf(p)+133.0)/light.y;
  q /= vec2(17.0,66.0)+depth*0.045;
  float r2 = dot(q,q);
  float core = exp(-r2)*(0.82+0.65*exp(-9.0*q.x*q.x));
  return (core+0.18*exp(-0.13*r2))*exp(-depth*0.0019);
}
// Insert the nearest card at its ray depth. The cloud march supplies
// the gas in front of it and hides the parts inside the roof and floor.
vec4 pitColumn(vec3 rd, vec3 light, inout float nearest) {
  float horizontal = dot(rd.xz,rd.xz);
  if (horizontal<0.001 || uCardK<=0.0) return vec4(0.0);
  vec2 right = normalize(vec2(rd.z,-rd.x));
  vec4 front = vec4(0.0);
  for (int j=0;j<${PIT_FUNNELS.length};j++) {
    vec3 foot = farStorms[j];
    vec2 centre = uPit+foot.xy;
    float t = dot(centre,rd.xz)/horizontal;
    if (t<190.0 || t>nearest) continue;
    float off = dot(centre,right);
    float w = 2.0*CD_FX*(foot.z==2.0 ? 18.0 : 13.0+3.5*sin(float(j)*3.7));
    if (abs(off)>0.74*w) continue;
    vec3 p = uCam+t*rd;
    vec2 q = p.xz-uPit;
    float fold = pitRoll(q+PIT_ENTRY);
    float roof = -262.0+pitLift(q)-5.6*fold;
    // Sink the foot into the deck so its edge, not the card, ends the shadow.
    float height = (altOf(p)+437.0)/(roof+437.0);
    if (height<=0.0 || height>1.08) continue;
    float join = smoothstep(0.45,0.98,height);
    // Pull a narrow foot out of the roll. Broad shear breaks up the rim.
    vec4 roll = textureLod(uVol,vec3(q.x,altOf(p)-0.5*uT,q.y)/vec3(196.0,257.0,196.0),0.0);
    float bend = sin(float(j)*4.2+height*3.5)*0.11+0.026*(roll.a-0.5);
    float span = 0.58+0.62*smoothstep(0.06,0.94,height)+0.32*join;
    vec2 uv = vec2(0.5+(off/w+bend)/span,0.11+0.66*height);
    if (abs(uv.x-0.5)>0.5) continue;
    float lod = max(1.75,log2(max(1.0,t*uPixA*CD_W/w)));
    vec4 c = card(int(foot.z),uv,uT,float(j)*2.7,0.36,lod,0.72*uRimK);
    if (c.a<0.001) continue;
    float relief = dot(c.rgb,vec3(0.3,0.5,0.2))/c.a;
    float crest = smoothstep(-1.0,4.5,fold);
    vec3 crown = roofLight(crest)+vec3(0.058,0.063,0.21)*pitSlit(p,light)*uRays;
    vec3 body = mix(vec3(0.004,0.004,0.012),roofLight(0.19),height);
    body *= (0.32+0.41*roll.g+1.6*sqrt(relief))*uCardK;
    vec3 shade = mix(body,crown,join)+stormLight(p,0.14);
    float root = smoothstep(0.035,0.165,height+0.08*(roll.b-0.5));
    float alpha = c.a*root*(0.7+0.29*roll.a-0.43*join);
    front = vec4(shade,1.0)*alpha;
    nearest = t;
  }
  return front;
}
// The light comes up through the last deck, below the 470 km lip.
// Narrow the bright core at the opening. The diffuse spill reaches higher.
vec3 pitLight(vec2 q, float h) {
  float r2 = dot(q,q);
  float depth = h+489.0;
  float spill = exp(-r2/4010.0-depth*depth/2290.0);
  float core = exp(-r2/833.0-depth*depth/620.0);
  return (vec3(0.115,0.05,0.245)*spill+vec3(0.77,0.36,0.32)*core)
    *band(h,-491.0,-382.0,14.0);
}
// The nearest bank occludes the distant storm.
vec3 chamber(vec3 rd, float reach, vec3 col, float transmission) {
  if (reach < 100.0) return col;
  vec3 bank = vec3(0.0);
  for (int k=0;k<4;k++) {
    vec4 f = uFlash[k];
    if (f.w<=0.0 || length(f.xz)<450.0 || length(f.xz-uPit)<500.0) continue;
    vec3 delta = f.xyz-uCam;
    float t = dot(rd,delta);
    if (t<=0.0) continue;
    vec3 gap = (delta-rd*t)/vec3(508.0,218.0,508.0);
    vec3 air = uCam+rd*t-vec3(uPit.x,0.0,uPit.y);
    vec4 roll = textureLod(uVol,air*0.00063,0.0);
    float cloud = textureLod(uVol,air*0.0016+roll.agb*0.21,0.0).b;
    gap.y += (roll.a-0.5)*0.85;
    float pulse = (0.09+roll.a*0.34+cloud*0.31)*exp(-dot(gap,gap));
    bank += FLASH_C*f.w*pulse*smoothstep(0.58,1.08,reach/t)*exp(-t/5400.0);
  }
  return col+bank*transmission;
}
// Each formation reports space to its skin, before the first density hit.
float pitClearance = 1e4;
// The updraft stays over one vent while the spiral strips its crown.
float pitSpill(vec2 q, float h, float fine, float bank) {
  float s = 440.0-q.y;
  if (s < -50.0 || s > 528.0 || abs(q.x)>213.0) return bank;
  // Follow the anvil over the lip, then down the inside wall.
  float bend = smoothstep(84.0,247.0,s);
  float tail = smoothstep(194.0,478.0,s);
  float across = q.x+92.0-237.0*smoothstep(24.0,302.0,s)+56.0*smoothstep(314.0,524.0,s);
  float above = h+315.0+12.0*smoothstep(3.0,155.0,s)+45.0*bend+81.0*tail;
  float crown = 1.0-smoothstep(38.0,112.0,s);
  float gap = max(abs(across)-49.0,abs(above)-22.0-38.0*crown);
  pitClearance = min(pitClearance,max(8.0,gap));
  if (abs(across)>63.0+7.0*crown || abs(above)>29.0+44.0*crown) return bank;

  // Boiling cells stretch into parallel folds as the wind takes them.
  float stream = 1.0-crown;
  vec3 rise = vec3(across,above-0.34*uT,s-27.0);
  vec3 flow = vec3(across,above,s-1.15*uT);
  vec4 warp = textureLod(uVol,flow/vec3(66.0,58.0,160.0),0.0);
  if (crown>0.0) warp = mix(warp,textureLod(uVol,rise/vec3(85.0,68.0,91.0),0.0),crown);
  vec2 w = vec2(across,above)+vec2(15.0,11.0)*(warp.ag-0.48);
  vec4 cell = textureLod(uVol,(flow+9.0*warp.agb)/vec3(20.0,23.0,98.0),0.0);
  if (crown>0.0) cell = mix(cell,textureLod(uVol,(rise+11.0*warp.gba)/34.0,0.0),crown);
  float relief = 9.0*(cell.a-0.5)+5.0*(cell.b-0.44);

  // Broad shoulders rise from a narrower, tilted stem.
  float head = -100.0;
  if (crown>0.0) {
    float base = smoothstep(11.0,53.0,-w.y);
    vec2 foot = vec2(w.x+9.0*base,rise.z+15.0*base+9.0*(warp.b-0.46));
    float stem = min(18.0+15.0*base-length(foot),-w.y);
    float dome = 13.0-length(vec3(w.x*0.34,w.y+2.5,rise.z*0.29));
    head = max(stem,dome)+5.0*(warp.a-0.5);
  }
  // Two skirts part at the ridge. The thinner one frays first.
  float split = smoothstep(118.0,195.0,s);
  float width = (30.0+5.0*crown-15.0*tail)*(0.74+0.55*warp.b);
  float crest = w.y+4.0*sin(0.17*w.x+3.0*warp.b)+0.14*w.x;
  crest += 7.0*split*smoothstep(0.0,16.0,w.x);
  float sheet = 6.5-1.5*tail-abs(crest)-7.0*w.x*w.x/(width*width);
  sheet = min(sheet,abs(w.x-4.0)-6.0*split+12.0*(1.0-split));
  sheet = min(sheet,s-28.0)-16.0*smoothstep(474.0,528.0,s);
  float skin = max(head,sheet)+relief+stream*5.5*(warp.b-0.55);
  pitClearance = min(pitClearance,max(0.0,-skin-2.5));
  if (skin < -3.5) return bank;
  if (fine>0.0 && skin<7.0) {
    vec3 fray = mix(rise,vec3(w,flow.z),stream)+4.0*cell.agb;
    vec4 lace = textureLod(uVol,fray/vec3(8.0,8.0,9.0+20.0*stream),0.0);
    skin += fine*(3.4*(lace.b-0.46)+1.5*(lace.a-0.5));
  }
  float density = smoothstep(-1.1,2.6,skin)*(0.27+0.55*cell.a);
  if (density<=0.0) return bank;
  float k = density/(density+bank);
  float crestLight = smoothstep(-2.5,3.6,relief+0.7*crest*stream+0.24*max(-5.0,w.y)*crown);
  vec3 pearl = mix(vec3(0.25,0.27,0.41),vec3(0.74,0.79,0.92),crestLight);
  pearl *= 1.0-0.47*bend;
  gAlb = mix(gAlb,pearl,k);
  gOpen = mix(gOpen,(0.45+0.55*crestLight)*exp(-0.12*max(0.0,skin)),k);
  gFold = mix(gFold,0.75*(1.0-crestLight),k);
  gFace = mix(gFace,0.48+0.52*crestLight+0.38*crown,k);
  return bank+density*(1.0-bank);
}
// Two eddies lift the same feeder band and hollow its surface.
void satellites(vec2 q, float h, inout float top, out vec2 foam) {
  foam = vec2(0.0);
  if (h> -335.0 || q.y<114.0 || q.y>432.0 || q.x< -50.0 || q.x>140.0) return;
  // Tie the smaller eye's collapse to capture, including depth scrubs.
  float drift = smoothstep(274.0,338.0,-uCam.y);
  float pull = smoothstep(311.0,341.0,-uCam.y);
  vec2 large = vec2(-6.0,389.0)+vec2(26.0,-31.0)*drift;
  vec2 small = vec2(33.0,336.0)+vec2(23.0,-24.0)*drift+vec2(41.0,-109.0)*pull;
  vec2 d = (q-large)/22.5;
  d.x += 0.28*d.y;
  vec2 trail = q-small;
  trail.x += 0.38*trail.y;
  trail /= vec2(10.0-6.0*pull,10.0+39.0*pull);
  bool torn = dot(trail,trail)<dot(d,d);
  if (torn) d = trail;
  float radius = length(d);
  if (radius>=1.8) return;
  float weight = 1.0-smoothstep(0.64,1.8,radius);
  if (torn) weight *= 1.0-smoothstep(0.64,1.0,pull);
  float twist = (torn ? 0.145 : 0.078)*uT + 5.1*radius + 0.035*(h+360.0);
  vec2 wind = mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*d;
  vec4 roll = textureLod(uVol,vec3(wind*0.49,h*0.027),0.0);
  float arm = 0.5+0.5*cos(2.0*atan(wind.y,wind.x+0.0001)+2.6*(roll.a-0.5));
  float eye = smoothstep(0.25,0.48,radius+0.19*(roll.b-0.5));
  float lip = eye*(1.0-smoothstep(0.48,1.35,radius));
  float ridge = eye*arm*arm*0.76+lip*0.24;
  float deck = torn ? -373.0-14.0*pull : -372.0;
  float height = mix(top,deck,0.7)+(torn ? 0.58 : 1.0)
    *(6.0*ridge-15.0*(1.0-eye)+6.0*(roll.a-0.5));
  top = mix(top,height,weight);
  foam = vec2(weight,weight*ridge);
}
// Noise stretched along the arms. Whole turns keep the tile seamless.
vec4 strand(float a, float lr, float h, vec3 k) {
  return textureLod(uVol,vec3(a*k.x*0.15915494,(lr+0.0011*uT)*k.y,h*k.z),0.0);
}
// The camera follows the inflow. The wall turns independently.
float cyclone(vec2 q, float h, float fine) {
  if (h > -319.0) return 0.0;
  float r = length(q);
  if (r < 49.0) return 0.0;
  // The outer deck is a height field. Twist with depth only inside the bowl.
  float level = mix(h,-365.0,smoothstep(118.0,285.0,r));
  float turn = 0.007*uT + 2.55*log(r/280.0) + 0.019*min(level+350.0,0.0);
  vec2 sw = mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*q;
  float a = atan(sw.y,sw.x);
  vec4 eddy = textureLod(uVol,vec3(sw/530.0,0.24+0.0017*uT),0.0);
  float phase = 2.0*a + 3.4*(eddy.a-0.5);
  float arm = 0.5+0.5*cos(phase);
  float rib = 0.5+0.5*cos(3.0*phase+4.0*eddy.b+sin(phase));
  float ridge = arm*arm + 0.52*rib*rib;
  // The continuous deck sinks into the throat inside the lip.
  float radial = r + (eddy.a-0.5)*25.0 + (ridge-0.6)*13.0;
  // The outer bank falls steeply before the throat turns away.
  float span = clamp((radial-70.0)/210.0,0.0,1.0);
  float bowl = span * mix(0.58,1.0,span);
  float slope = -0.046*q.y*exp(-pow(abs(r-260.0)/205.0,2.0));
  float top = -474.0 + 109.0*bowl + slope
    + 10.0*(ridge-0.6) + 15.0*(eddy.b-0.48);
  // The outer bands run on past the rim at a broader scale.
  if (r>520.0) {
    float rolls = voidRoll(q/23.0,3.1,0.0,0.5);
    top += smoothstep(520.0,1530.0,r)*(8.0*rolls+13.0*eddy.a+7.0*ridge-10.0);
    top = min(top,-329.0);
  }
  vec2 satellite;
  satellites(q,h,top,satellite);
  float face = min(top-h,radial-70.0);
  if (face < -10.0) {
    pitClearance = min(pitClearance,-face-5.0);
    return 0.0;
  }
  // The first two octaves also cast shadows across the next fold.
  // Inside the bowl the cells draw out into strands along each arm.
  float lr = log(r/280.0);
  float coil = 1.0-smoothstep(165.0,290.0,r);
  vec4 billow = vec4(0.0), curl = vec4(0.0);
  vec3 uv = vec3(0.0);
  if (coil<1.0) {
    float spin = 0.007*uT + 0.72*lr;
    vec2 cells = mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*q;
    uv = vec3(cells*0.008, h*0.014) + 0.18*eddy.gba;
    billow = textureLod(uVol,uv,0.0);
    curl = textureLod(uVol,uv*3.1+0.23*billow.agb,0.0);
  }
  if (coil>0.0) {
    billow = mix(billow,strand(a+0.5*(eddy.g-0.5),lr,h,vec3(3.0,1.7,0.011)),coil);
    curl = mix(curl,strand(a+0.24*(billow.a-0.5),lr,h,vec3(9.0,5.0,0.016)),coil);
  }
  float relief = 11.0*(billow.b-0.47)+4.7*(curl.g-0.5)+6.5*coil*(ridge-0.6);
  if (fine>0.0 && abs(face)<9.0) {
    vec4 fray = coil>0.5 ? strand(a+0.05*curl.a,lr,h,vec3(24.0,11.0,0.04))
      : textureLod(uVol,uv*9.7+0.24*curl.gba,0.0);
    relief += 2.1*fine*(fray.b-0.48);
  }
  relief *= 1.0-0.38*satellite.x;
  float skin = face+relief;
  pitClearance = min(pitClearance,max(0.0,-skin-1.0));
  float d = smoothstep(-0.8,2.4,skin)*(0.39+0.57*billow.a);
  if (d>0.0) {
    float lit = smoothstep(-1.5,3.0,relief+2.6*(ridge-0.5)+1.5*(curl.b-0.5));
    float foam = smoothstep(0.34,1.28,ridge+0.38*(eddy.g-0.5));
    vec3 shade = mix(vec3(0.26,0.26,0.4),vec3(0.52,0.56,0.67),lit);
    gAlb = mix(shade,vec3(0.69,0.71,0.82),foam*lit);
    gOpen = (0.32+0.68*lit)*exp(-0.09*max(0.0,skin));
    gFold = (1.0-lit)*(0.93-0.42*foam);
    gFace = foam;
    gAlb = mix(gAlb,vec3(0.76,0.83,0.97),satellite.y);
    gOpen = mix(gOpen,1.0,satellite.y);
    gFace += 2.2*satellite.y;
  }
  return d;
}
// @end
// The branches follow LAYERS in world.ts, top down.
// fine scales the small billows; lod grows with distance.
// full is 0 for the light taps: they skip the details that cast no shade, so the compiler drops them.
float dens(vec3 p, float lod, float fine, float full) {
  float h = altOf(p);
  float d = 0.0;
  gAlb = vec3(0.9);
  gOpen = 0.0;
  gUnder = 0.0;
  gDeep = -1.0;
  gFold = 0.0;
  gFace = 1.0;
  gTw = vec4(0.0);
  // @seg indigo
  vec2 ceiling = p.xz;
  float drop = 0.0;
  // @end
  // @seg pit
  pitClearance = 1e4;
  float actual = h;
  h = pitHeight(p,actual);
  vec2 q = p.xz-uPit;
  if (h < -292.0 && h > -452.0) {
    d = cyclone(q,h,fine);
    d = pitSpill(q,h,fine,d);
    // Shorten the last strides down to the deck under the throat.
    pitClearance = min(pitClearance,max(3.0,h+449.0));
  }
  if ((h<=-311.0 && h> -452.0) || d>0.0) return d;
  // Slide the ceiling past the capsule with the floor.
  ceiling += PIT_ENTRY - uPit;
  if (h < -249.0 && h > -311.0) {
    // Scale the Nave's rolls up beyond the downdraft.
    float base = actual+259.0-pitLift(q);
    if (base < -40.0) return 0.0;
    float dist = length(ceiling);
    float outer = smoothstep(12.0,66.0,dist);
    float fold = pitRoll(ceiling);
    drop = outer * (3.0+5.6*fold);
    float skin = base+drop-12.0*(1.0-outer);
    if (skin < -2.0) return 0.0;
    if (dist>=12.0) {
      float crest = smoothstep(-1.0,4.5,fold);
      gOpen = 0.14+0.32*crest;
      gUnder = 0.1+0.44*crest;
      gFold = 0.7*(1.0-crest);
      gAlb = mix(vec3(0.21,0.23,0.38),vec3(0.54,0.64,0.81),crest);
      gBounceC = vec3(0.36,0.49,0.71);
      return smoothstep(-2.0,3.5+lod,skin)*0.82*smoothstep(12.0,30.0,dist);
    }
  }
  // @end
  // @seg upper
  // Between the sagging ceiling and the highest floor billow only
  // towers and rain curtains have density. Test the coarse cells before
  // fetching the warped noise field. The gas still scatters at every step.
  if (h > BROWN_TOP + 8.0 && h < (full < 0.5 ? 0.0 : -8.0) && uTwCard < 2.5) {
    // At most 1 + 0.3 * 0.5. The largest noise value gives the
    // widest possible rim, including the windward fringe.
    float height;
    float bound = tower(p,h,BROWN_TOP,2.0,3.1,1.15,48.0,0.5,height);
    if (bound == 0.0) {
      if (full < 0.5) return 0.0;
      if (h < -17.0 || h < -8.0 - twSag(p.xz)) {
        // Curtains cast no shadow and have no twister in this cavity.
        if (stormsIn(p,h,BROWN_TOP,2.0,3.1,70.0,0.0,0.35,lod) <= 0.0) return 0.0;
      }
    }
  }
  // @end
  if (h < min(TOP, ZHI) && h > max(BOT, ZLO)) {
    vec4 m = mapAt(p.xz);
    // A slow, wide warp breaks the noise lattice; the fine octave turns off its axes.
    vec4 nw = textureLod(uVol, vec3(p.x, h, p.z) / 1300.0 + vec3(0.3, 0.1, 0.7), 0.0);
    vec3 q = vec3(p.x, h * 2.5, p.z) + (nw.xyz - 0.5) * 110.0;
    vec4 n1 = textureLod(uVol, q / 70.0 + vec3(0.0, uT * 0.0006, 0.0), 0.0);
    vec3 qr = vec3(0.8 * q.x - 0.6 * q.z, q.y, 0.6 * q.x + 0.8 * q.z);
    vec4 n2 = textureLod(uVol, qr / 17.3 + vec3(0.37, uT * 0.0015, 0.71), 0.0);
    float nb = n1.r + fine * 0.3 * (n2.r - 0.5);
    // Wide cells break each deck here and there.
    vec4 nc = textureLod(uVol, vec3(0.6 * q.x + 0.8 * q.z, h * 4.0, 0.8 * q.x - 0.6 * q.z) / 157.0 + vec3(0.11, 0.0, 0.53), 0.0);
    float f = 0.0;
    // A void sets vd (floor, ceiling, seed, hue) and vk (storm cell km, twister share, curtain share, ceiling hue).
    vec4 vd = vec4(0.0);
    vec4 vk = vec4(0.0);
    // @seg ammonia
    if (h > 0.0) {
      // Follow the sloping deck through the baked cloud column.
      vec2 se = (p.xz - ST_C) / ST_AX;
      float sr = length(se);
      float wS = 1.0 - smoothstep(0.9, 1.2, sr);
      float spiral = 1.0 - smoothstep(0.37, 1.30, sr);
      float wall = sr / eyeScale();
      float throat = smoothstep(0.025, 0.19, wall);
      vec4 bank = vec4(0.5);
      if (spiral > 0.0) {
        float level = 0.5 + (h - 6.0 - 14.0 * m.r) / 28.0;
        // Break up the polar texel grid with the deck's Cartesian billows.
        vec2 parcel = se + (nc.ag-0.5)*0.018*throat;
        bank = inflow(parcel, length(parcel), uTMap - ${MAP_START.toFixed(1)}, 0.0, level);
        n1 = mix(n1, bank, 0.74*spiral);
        n2 = mix(n2, bank.abga, 0.58*spiral);
        nb = mix(nb, bank.r, spiral);
      }
      // The ammonia deck: tops follow the map; billows stand on them; a lumpy ceiling below.
      // Billows stand taller in the zones and the storm, where the cloud is thick.
      // The swirls set the big forms: arms, rolls and folds, after Tornado alley's deck.
      // The mip level follows the pixel's footprint.
      float tk = 120.0 * (exp2(lod) - 1.0);
      float mip = max(0.0, log2(max(tk, 1.0) * 0.00075));
      vec4 sw = rollAt(p.xz, mip);
      float big = swH(sw) + 2.0 * fine * (sw.g - 0.5);
      float crowns = 3.5 * (bank.a - 0.5) + 7.0 * (bank.g - 0.45) + 4.0 * (bank.b - 0.45) + 5.0 * (nc.b - 0.45);
      big = mix(big, (0.28 + throat) * crowns, spiral);
      if (full > 0.5) gFace = deckFace(p.xz, m.r, swH(sw), spiral, mip);
      float top = 6.0 + 14.0 * m.r + big + 2.5 * (nb - 0.5);
      // Relief at Juno's scale: cells, popcorn heads and folded ridges, in km.
      // Convective cells 4 km across heap the tops.
      float rel = 5.0 * (n2.b - 0.45);
      // Popcorn heads stand up to 6 km over the deck.
      float pop = max(n2.b - 0.42, 0.0) / 0.58;
      rel += 6.0 * pop * pop;
      // Folded ridges run along the bands, with sharp crests.
      vec4 n3 = textureLod(uVol, vec3(qr.x / 150.0, h * 0.03, qr.z / 34.0) + vec3(0.21, 0.4, 0.47), 0.0);
      float rg = 1.0 - abs(2.0 * n3.a - 1.0);
      rel += 4.0 * rg * rg * rg - 1.4;
      rel *= fine * (0.25 + 0.4 * m.r);
      // Resolve smaller cells as the capsule skims a feeder band.
      // Shadow taps need the same surface as the view ray.
      float crease = 0.0;
      if (abs(top + rel - h) < 7.0) rel += cloudRelief(p, h, throat, crease);
      top += rel;
      // Deep troughs still close above the first void.
      top = mix(top, max(3.5, top), spiral);
      // The underside belongs to the void below: the deck runs down to 0.
      float base = -1.0 + 2.0 * (nb - 0.5);
      float sh = min(top - h, (h - base) * 0.7);
      // The cover is whole: no holes, no breaks (Tom, 2026-11-24). The void's rays keep their own breaks.
      // A crisp top near the eye lets the heads cast shadows.
      d = smoothstep(-0.35, 0.75 + 0.9 * lod, sh) * (0.55 + 0.45 * n1.b);
      // Soft streamers cross the gaps between dense banks.
      float plume = smoothstep(-2.5, 1.0, sh) * smoothstep(0.35, 0.84, bank.r + bank.b - 0.5);
      d = mix(d, max(d * (0.52 + 0.76 * bank.g), 0.19 * plume), spiral);
      d *= ammoniaFill(p, h, top - h);
      // Near the eye the cloud shows fine wisps a kilometre across, rising slowly.
      if (full > 0.5 && lod < 0.4 && top - h > 1.0) d *= 0.35 + 1.3 * textureLod(uVol, q / 5.0 + vec3(0.0, uT * 0.004, 0.0), 0.0).g;
      gDeep = max(top - h, 0.0);
      // Hue drifts a little with the billows, so the colours blend in the cloud.
      // Valleys between heads see less sky; their colour runs deeper.
      float ao = clamp(0.55 + 0.17 * rel + crease, 0.2, 1.15);
      float sat = clamp(m.b + 0.23 * (1.0 - ao), 0.0, 1.0);
      float hue = m.g + 0.13 * (n1.a - 0.5) + 0.08 * (n2.a - 0.5);
      // Let the belts tint the crests as they enter the spiral.
      gAlb = deckTint(hue, sat, spiral);
      // The wall shields the lower, purple cloud from the grazing sun.
      float shelter = wS * (1.0 - smoothstep(0.08, 0.72, m.r));
      shelter = mix(shelter, 1.0 - smoothstep(0.04, 0.24, wall + 0.065 * (bank.r - 0.5)), spiral);
      shelter = mix(shelter, 1.0 - smoothstep(-0.09, 0.68, m.r), eyeLip(sr, eyeScale()));
      gAlb *= mix(vec3(1.0), vec3(0.052, 0.044, 0.105), shelter);
      gOpen = clamp(1.0 - (top - h) / 6.0, 0.0, 1.0) * ao;
      // Folds and troughs between the arms go dark; the crests keep the light.
      gFold = clamp((1.0 - smoothstep(-6.0, 1.5, big + 0.6 * rel)) * 0.6 + 0.6 * (1.0 - smoothstep(0.2, 0.9, gFace)), 0.0, 1.0);
      float depth;
      float th = thunderhead(p, h, sr, lod, depth);
      float joinK = smoothstep(-0.12, 0.32, th - d) * smoothstep(0.0, 0.2, th);
      d += th * (1.0 - min(d, 1.0));
      gAlb = mix(gAlb, mix(vec3(0.9, 0.94, 0.92), pal(hue), 0.34), joinK);
      gOpen = mix(gOpen, clamp(1.0 - depth / 6.0, 0.3, 1.0), joinK);
      gDeep = mix(gDeep, max(depth, 0.0), joinK);
      gFold *= 1.0 - joinK;
      gFace = mix(gFace, 1.0, joinK);
      // The haze lid: thin teal sheets over the tops.
      if (full > 0.5 && h > 20.0) {
        vec3 hid;
        // Near the eye the sheets read as veils; far off they stay faint, so the horizon stays clear.
        float hz = sheets(h, 22.0, 5.5, 0.6, nb, nc.a - 0.05, lod, hid) * mix(0.07, 0.0, smoothstep(0.1, 2.0, lod)) * band(h, 22.0, 40.0, 2.0);
        // Shear bends the streaks around the rising heads.
        vec3 wind = vec3(qr.x-0.17*uT,h+0.8*(nc.a-0.5),qr.z+2.2*(n1.a-0.5));
        vec4 ice = textureLod(uVol,wind/vec3(60.0,9.0,3.0)+vec3(0.13,0.0,0.41),0.0);
        hz *= smoothstep(0.41,0.82,ice.a+0.31*(ice.g-0.48));
        // Veils catch light between crowns without replacing their colour.
        float veil = hz * (1.0 - smoothstep(0.0, 0.25, d));
        d += veil;
        float weight = veil / max(d, 0.001);
        gAlb = mix(gAlb, mix(pal(0.55), vec3(0.92), ice.b), weight);
        gOpen = mix(gOpen, 1.0, weight);
        gFace = mix(gFace, 1.0, weight);
        gFold *= 1.0 - weight;
      }
    } else
    // @end
    // @seg upper
    if (h > BROWN_TOP) {
      // The upper void: towers stand between the brown floor and the white ceiling.
      d = tower(p, h, BROWN_TOP, 2.0, 3.1, nb, 48.0, 0.5, f) * (0.6 + 0.4 * n1.b);
      gAlb = mix(pal(0.5 + 0.3 * n1.a), pal(0.1), f);
      gOpen = f;
      // Dust heaps round the twisters' feet, ragged and torn by the noise.
      if (full > 0.5 && h < BROWN_TOP + 6.0) {
        // Over a hole in the deck no dust rises.
        float dh = twDust(p.xz);
        if (dh > 0.05) dh *= twGround(p.xz);
        float du = smoothstep(0.0, 1.2, BROWN_TOP + dh * (0.5 + 0.7 * n1.b) - h) * smoothstep(0.3, 0.6, n2.r + 0.25) * 0.8;
        if (du > d) { d = du; gAlb = mix(pal(0.34), pal(0.6), n1.a); gOpen = 0.4; }
      }
      vd = vec4(BROWN_TOP, 2.0, 3.1, 0.5);
      vk = vec4(70.0, 0.0, 0.35, 0.05);
    } else
    // @end
    // @seg brown
    // The floor below spans both sides of the pressure boundary.
    if (h > BROWN_BASE) {} else
    // @end
    // @seg mushball
    if (h > WATER_TOP) {
      // The mushball fall: darker towers, and slush hail falling in streaks.
      d = tower(p, h, WATER_TOP, BROWN_BASE, 7.7, nb, 48.0, 0.5, f) * (0.6 + 0.4 * n1.b);
      gAlb = mix(pal(0.95 + 0.15 * n1.a), pal(0.45), f);
      gOpen = f;
      // The hail falls in patches 50 to 100 km across, at 0.6 km/s.
      float mp = full > 0.5 ? smoothstep(0.5, 0.75, textureLod(uVol, vec3(p.xz / 220.0, 0.83), 0.0).a) : 0.0;
      if (mp > 0.0) {
        float st = textureLod(uVol, vec3(p.x / 2.2, h / 24.0 + uT * 0.025, p.z / 2.2), 0.0).g;
        float mb = 0.18 * mp * smoothstep(0.62, 0.85, st);
        if (mb > d) { d = mb; gAlb = vec3(0.85, 0.9, 0.95); gOpen = 0.6; }
      }
      vd = vec4(WATER_TOP, BROWN_BASE, 7.7, 0.95);
      vk = vec4(60.0, 0.15, 0.4, 0.45);
    } else
    // @end
    // @seg water
    if (h > WATER_BASE) {} else
    // @end
    // @seg shelves
    if (h > -140.0) {
      // Beyond the bake, carry the same three levels into haze.
      float y = mod(shelfHeight(p.xz, h + 140.0), SHELF_GAP) - 4.5;
      float level = y - 2.7*(nc.a-0.5) - 0.85*(n1.a-0.5);
      float skin = 1.8 + 2.2*(n1.b-0.46) + 1.2*(n2.b-0.46) - abs(level);
      d = smoothstep(-0.8-lod,0.8+lod,skin) * smoothstep(0.24,0.55,nc.a);
      d *= 0.8*(1.0-smoothstep(3.35,4.46,abs(y)));
      gAlb = mix(vec3(0.61,0.47,0.89),vec3(0.94,0.83,0.99),n1.a);
      gOpen = smoothstep(-1.6,1.6,level);
    } else
    // @end
    // @seg veil
    if (h > -158.0) {
      // The veil overlaps both neighbours below.
      d = 0.0;
    } else
    // @end
    // @seg nave
    if (h > -230.0) {
      // A downdraft separates two lanes of buoyant gas. The upper flow
      // bends across the lower one. Advect the cell coordinates before
      // selecting a plume so both sides of each boundary move together.
      d = tower(p, h, -230.0, -158.0, 11.3, nb, 64.0, 0.75, f) * (0.55 + 0.45 * n1.b);
      vec2 aisle = vec2(0.97*p.x+0.243*p.z,0.243*p.x-0.97*p.z);
      float shear = smoothstep(0.12,0.93,f);
      aisle.x += (shear-0.5)*6.0+2.8*sin(aisle.y*0.037+f*4.0-uT*0.047);
      aisle.y += 4.5*sin(0.031*uT+aisle.x*0.022)-3.5*shear;
      float flank = abs(aisle.x);
      float reach = 1.0-smoothstep(125.0,200.0,abs(aisle.y));
      d *= 1.0-reach*(1.0-smoothstep(18.0,50.0,flank));
      float pillar = 0.0;
      if (flank<65.0 && reach>0.0) {
        float z = aisle.y+step(0.0,aisle.x)*14.0;
        float row = floor(z/39.0);
        vec3 seed = th3(vec2(row,sign(aisle.x)+13.4));
        vec2 r = vec2(flank-17.0-16.0*seed.x,mod(z,39.0)-13.0-13.0*seed.y);
        float rise = h-uT*(0.21+0.16*seed.z);
        r.x += (f-0.5)*(seed.z-0.5)*11.0+1.9*sin(0.104*rise+seed.x*9.0);
        float radial = length(r);
        if (radial<22.0) {
          vec3 wall = vec3(r.x,rise,r.y);
          vec4 ribs = textureLod(uVol,wall/vec3(17.0,42.0,17.0)+seed,0.0);
          // The warming column expands into thinner gas. Only the
          // strongest plumes reach the ceiling and spread beneath it.
          float cap = 0.60+0.57*seed.y+0.12*(ribs.g-0.5);
          float head = smoothstep(cap-0.22,cap,f);
          float flare = 4.4*head+3.6*pow(1.0-f,4.0)+1.7*f;
          float radius = 4.4+3.2*seed.y+flare+6.5*(ribs.a-0.5)+1.6*(n2.b-0.5);
          float rim = radius-radial;
          if (abs(rim)<5.0 && fine>0.0 && lod<1.4) {
            // A faster updraft feeds curls that peel off downwind.
            wall += 2.6*(ribs.agb-0.5)+vec3(-0.16*uT,-0.13*uT,0.0);
            float wisp = textureLod(uVol,wall/vec3(7.8,9.6,5.4),0.0).g;
            rim += (wisp-0.46)*3.4*fine*(1.0-smoothstep(0.6,1.4,lod))*(1.0-smoothstep(3.0,5.0,abs(rim)));
          }
          pillar = smoothstep(-1.6,2.4+lod,rim)*reach*smoothstep(0.0,4.0,19.5-abs(mod(z,39.0)-19.5));
          pillar *= (0.42+0.54*ribs.b)*(1.0-smoothstep(cap-0.04,cap+0.08,f));
          d = max(d,pillar);
        }
      }
      gAlb = mix(vec3(0.23,0.34,0.54),vec3(0.74,0.59,0.97),f);
      gAlb += vec3(0.26,0.32,0.29)*(1.0-pillar)*n2.a;
      gOpen = 0.18+0.52*f+0.25*(1.0-pillar);
      vd = vec4(-230.0, -158.0, 11.3, 0.55);
      vk = vec4(110.0, 0.0, 0.14, 1.05);
    } else
    // @end
    // @seg indigo
    if (h > -311.0) {
      // The deck below also reaches up between the feet of the columns.
      d = 0.0;
    } else
    // @end
    // @seg last
    {
      // The wall sinks between the crowns of the next deck.
      if (h > -482.0) d = cyclone(p.xz-uPit,h,fine)*smoothstep(-482.0,-464.0,h);
      vec2 r = p.xz-uPit;
      float depth = -470.0-h;
      float reach = max(length(r),2.0);
      float lr = log(reach/280.0);
      // The arms leave the wall at its own pitch, then wind tighter to the eye.
      float a = atan(r.y,r.x+0.0001)+0.007*uT+2.55*lr+0.019*(h+350.0)
        +0.95*log(reach*reach/(reach*reach+3600.0));
      vec4 roll = strand(a,lr,h,vec3(2.0,1.3,0.013));
      float phase = 2.0*a+1.5*(roll.a-0.5);
      vec4 bulb = strand(a+0.3*(roll.g-0.5),lr,h,vec3(6.0,2.6,0.016));
      float arm = 0.5+0.5*cos(phase);
      // A thinner band rides between the two main arms.
      float band2 = 0.5+0.5*cos(3.0*phase+2.2*roll.b);
      float ridge = 0.74*arm*arm*(3.0-2.0*arm)+0.26*band2;
      float eye = exp(-reach*reach/190.0);
      float relief = 15.0*(ridge-0.5)+6.0*(roll.b-0.45)+3.6*(bulb.b-0.45)-13.0*eye;
      float puff = 0.45;
      // Round heads break the strands near the capsule.
      // Finer detail than the far steps resolve would weave a mesh.
      float body = 1.0-smoothstep(30.0,125.0,distance(p,uCam));
      if (body>0.0) {
        relief += 1.6*fine*body*(strand(a+0.08*bulb.a,lr,h,vec3(21.0,13.0,0.05)).g-0.48);
        float turn = 0.007*uT-0.032*depth;
        vec2 bent = mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*r;
        vec3 wind = vec3(bent.x,depth+0.16*uT,bent.y);
        vec4 heap = textureLod(uVol,wind/vec3(52.0,35.0,39.0),0.0);
        puff = mix(puff,textureLod(uVol,(wind+6.0*heap.agb)/13.0,0.0).b,body);
        relief += body*(9.0*(heap.b-0.45)+5.0*(puff-0.45));
      }
      float crown = smoothstep(0.2,0.86,ridge+0.42*(bulb.b-0.45)+0.25*(roll.a-0.5)+0.9*(puff-0.45));
      float lip = reach+1.5*relief+9.0*(crown-0.5)-68.0+87.0*smoothstep(-3.0,20.0,depth);
      float sh = min(min(depth+relief+9.0*crown,lip),30.0-depth+0.55*relief);
      pitClearance = min(pitClearance,max(0.0,-0.6*sh-0.4));
      float bank = smoothstep(-0.65,1.6+lod,sh)*(0.37+0.56*bulb.a)
        *smoothstep(-18.0,-11.0,depth)*(1.0-smoothstep(26.0,32.0,depth));
      float k = bank/max(0.001,d+bank);
      d += bank*(1.0-d);
      gAlb = mix(gAlb,mix(vec3(0.22,0.08,0.21),vec3(0.84,0.44,0.78),crown),k);
      gOpen = mix(gOpen,exp(-0.28*max(0.0,sh)),k);
      gFold = mix(gFold,0.87*(1.0-crown),k);
      gDeep = max(0.0,sh)*k;
    }
    // @end
    {}
    // One call for every void: the storms in it.
    if (full > 0.5 && vk.x > 0.0) {
      // The ceiling is a storm base, after Tornado alley's: deep folded lumps on a warped field,
      // broad rolls, billows on the skin, ragged scud under it.
      // The lumps come from flat maps, so each keeps its shape through its depth.
      float cb = vd.y - 1.0;
      // @seg upper
      // The base sags into a wall cloud round each twister's top, so the flare grows out of it.
      // Sag reaches nine km. The hanging folds reach nine more.
      if (vd.z == 3.1 && h > cb - 18.0) cb -= twSag(p.xz);
      // @end
      float sc = 0.0, ex = 0.0;
      if (h > cb - 9.0) {
        float drop = voidRoll(p.xz,vd.z,fine,n2.r);
        cb -= drop;
        // How far the skin hangs: crests catch the floor's light, folds go black.
        ex = clamp((drop + 1.0) / 7.0, 0.0, 1.0);
        sc = smoothstep(0.6, 0.8, n2.r + 0.2 * (n1.b - 0.5)) * band(h, cb - 3.0, cb - 0.3, 0.6) * 0.45;
      }
      float dc = smoothstep(0.0, 0.25 + 0.5 * lod, h - cb) * (0.7 + 0.3 * n1.b);
      float br = 0.0;
      if (dc > 0.0 || sc > 0.0) br = breakAt(p.xz, vd.z, 0.0);
      float dd = max(dc * (1.0 - br), sc * (1.0 - 0.5 * br));
      // @seg nave
      if (vd.z == 11.3) dd *= smoothstep(0.0,1.8,vd.y-h);
      // @end
      if (dd > d) {
        d = dd;
        gAlb = mix(pal(vk.w + 0.08 * n1.a), vec3(0.8), 0.25);
        gOpen = 0.1;
        gUnder = (1.0 - smoothstep(cb + 0.3, cb + 1.6, h)) * (0.06 + 1.4 * ex * ex);
        gBounceC = pal(vd.w);
      }
      float sd = stormsIn(p, h, vd.x, vd.y, vd.z, vk.x, vk.y, vk.z, lod);
      // @seg upper
      // Dev mode 3: the upper void's twisters are the ceiling's own cloud, pulled down.
      if (vd.z == 3.1 && uTwCard > 2.5) {
        vec4 tw2;
        float fd2 = ceilFunnel(p, h, n1, n2, tw2);
        if (fd2 > sd) {
          sd = fd2; gTw = tw2;
          // Its own light terms, so none of the ceiling's switch on or off with height.
          // The floor's light reaches up under the flare, as under the ceiling.
          gUnder = 0.35 * smoothstep(0.55, 0.95, tw2.z); gDeep = -1.0; gFold = 0.0; gFace = 1.0;
        }
      }
      // @end
      if (sd <= d) gTw = vec4(0.0);
      if (sd > d) {
        d = sd;
        gAlb = mix(pal(vd.w + 0.1 * n1.a), vec3(0.85), 0.35);
        gOpen = 0.5;
      }
    }
    // @seg nave
    if (h > -230.0 && h < -158.0) {
      // Erode the caps into the veil and bury the roots in Indigo.
      d *= band(h,-228.0,-160.0,2.0);
    }
    // @end
    // @seg veil
    if (h > -164.0 && h < -137.0 && d<0.92) {
      // Two crosswinds stretch the last shelf into overlapping, torn folds.
      float y = h+149.0;
      vec3 wind = vec3(p.x-0.29*uT+0.83*y,y,p.z+0.12*uT);
      vec4 roll = textureLod(uVol,wind/vec3(58.0,24.0,32.0),0.0);
      wind += 3.2*(roll.agb-0.5);
      vec4 silk = textureLod(uVol,(wind+vec3(0.0,0.0,0.16*uT))/vec3(27.0,4.6,8.0),0.0);
      float fold = y+6.0*(roll.a-0.5)+1.8*(silk.g-0.5);
      float ribbons = exp(-0.68*abs(fold-3.2))+0.8*exp(-0.64*abs(fold+5.3));
      float part = breakAt(p.xz+vec2(y+9.0,0.0)*0.30,11.3,0.0);
      float strands = smoothstep(0.24,0.77,roll.b+0.53*(silk.a-0.5)+0.23*(n2.r-0.5));
      float veil = (0.003+0.16*strands)*ribbons*band(y,-11.0,8.0,4.0)*(1.0-part)*(1.0-d);
      d += veil;
      float mixK = veil/max(0.001,d);
      vec3 tint = mix(vec3(0.29,0.16,0.47),vec3(0.96,0.81,1.0),smoothstep(0.24,0.75,silk.b));
      gAlb = mix(gAlb,tint,mixK);
      gOpen = mix(gOpen,0.22+0.74*max(part,smoothstep(-6.0,6.0,fold)),mixK);
      gFold = mix(gFold,0.78*strands,mixK);
    }
    // @end
    // @seg indigo
    if (h > -311.0 && h < -221.0) {
      // Overlapping lobes build the floor. Wind turns their inner faces
      // around a narrowing downdraft before the gap opens above the pit.
      float depth = -230.0-h;
      vec2 axis = vec2(3.0,-9.0)+vec2(-3.4,6.2)*sin(0.09817*depth);
      vec2 r = (p.xz-axis)*vec2(1.0,0.58);
      // Descending gas tightens its turn toward the core.
      float dist = length(r);
      float turn = 0.038*depth+0.018*uT;
      vec2 spiral = mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*r;
      vec3 qd = vec3(spiral.x,depth-0.26*uT,spiral.y*1.72);
      float outer = smoothstep(12.0,36.0,dist);
      vec3 drift = vec3(ceiling.x-0.10*uT,depth,ceiling.y+0.06*uT);
      vec3 span = vec3(39.0,27.0,32.0);
      // Distant banks need only the prevailing wind.
      vec3 sampleAt = outer>=1.0 ? drift : qd;
      vec4 lobe = textureLod(uVol,sampleAt/span,0.0);
      if (outer>0.0 && outer<1.0) lobe = mix(lobe,textureLod(uVol,drift/span,0.0),outer);
      vec4 frill = textureLod(uVol,(sampleAt+4.0*lobe.agb)/9.5,0.0);
      if (outer>0.0 && outer<1.0) frill = mix(frill,textureLod(uVol,(drift+4.0*lobe.agb)/9.5,0.0),outer);
      float billow = 6.0*(lobe.b-0.46)+2.2*(frill.g-0.5)+1.3*(n2.a-0.5);
      float sh = depth+billow+2.0*(nb-0.5);
      float radius = 6.8+6.0*smoothstep(25.0,41.0,depth)+1.6*cos(depth*0.36);
      float relief = frill.b;
      if (full>0.5 && abs(dist-radius)<7.0 && lod<1.0) {
        vec3 shear = (qd+1.5*frill.agb)/vec3(3.8,2.9,4.4);
        float detail = (1.0-smoothstep(0.5,1.0,lod))*(1.0-smoothstep(4.0,7.0,abs(dist-radius)));
        float fineRoll = textureLod(uVol,shear,0.0).g;
        relief = mix(relief,fineRoll,detail);
        billow += 1.6*(fineRoll-0.46)*detail;
      }
      float lip = dist-radius+billow;
      float cover = smoothstep(-0.55,1.5,lip);
      if (depth>19.0) {
        float hang = smoothstep(0.24,0.8,lobe.a+0.35*(frill.b-0.5));
        float bottom = 28.0+drop+8.0*hang-depth+billow;
        sh = min(sh,bottom);
        float gap = max(breakAt(p.xz,5.9,0.0),1.0-smoothstep(13.0,31.0,dist+billow));
        cover *= (1.0-gap*smoothstep(29.0,41.0,depth))*(1.0-smoothstep(74.0,81.0,depth));
      }
      float indigo = smoothstep(-0.5,1.6+lod,sh)*cover*(0.55+0.44*lobe.a);
      if (indigo>0.0) {
        float k = indigo/max(d+indigo,0.001);
        d += indigo*(1.0-d);
        float skin = max(0.0,min(sh,lip));
        float curl = smoothstep(0.27,0.78,mix(frill.b,relief,0.45)+0.22*(n2.a-0.5));
        vec3 tint = mix(vec3(0.16,0.13,0.48),vec3(0.61,0.72,1.0),0.52*curl+0.48*smoothstep(-1.5,2.6,billow));
        gAlb = mix(gAlb,tint,k);
        gOpen = mix(gOpen,0.1+0.83*exp(-0.21*skin),k);
        gFold = mix(gFold,0.78*(1.0-curl),k);
        gDeep = skin;
        // Light from the deck reaches protruding lobes, not their roots.
        float under = smoothstep(21.0,34.0,depth);
        gUnder = under*(0.04+0.48*smoothstep(1.0,31.0,drop))*gOpen;
        gBounceC = vec3(0.59,0.68,0.46);
        gAlb = mix(gAlb,vec3(0.41,0.45,0.46)*(0.67+0.5*curl),under);
        gTw = vec4(0.0);
      }
    }
    // @end
    // @seg water
    // The distant water deck rises through the same broken boundary.
    if (h > WATER_BASE && h < WATER_TOP + 5.0) {
      float top = WATER_TOP + 3.5 * m.a * n1.a + 6.0 * (nb - 0.5) + 2.0 * (n2.b - 0.5);
      float sh = min(top - h, (h - WATER_BASE) * 0.8);
      float cov = smoothstep(0.3, 0.5, nc.a + 0.4 * m.a + 0.08 * (nb - 0.5));
      float water = smoothstep(0.0, 1.6 + lod, sh) * (0.5 + 0.5 * n1.b) * cov;
      float k = smoothstep(0.0, 5.0, WATER_TOP + 5.0 - h);
      d = mix(d, water, k);
      gAlb = mix(gAlb, mix(vec3(0.72, 0.66, 0.84), pal(0.9), 0.4 * n1.a), k);
      gOpen = mix(gOpen, clamp(1.0 - (top - h) / 8.0, 0.0, 1.0), k);
      gUnder *= 1.0 - k;
      gTw.w *= 1.0 - k;
    }
    // @end
    // @seg brown
    if (h > BROWN_BASE - 2.0 && h < BROWN_TOP + 8.0) {
      // Shear stretches the lower banks across the funnel roots.
      vec3 base = vec3(p.x-0.047*uT,h-BROWN_TOP,p.z);
      vec4 roll = textureLod(uVol,base/vec3(68.0,61.0,33.0)+0.43,0.0);
      base += (roll.agb-0.5)*4.2;
      vec4 bulb = textureLod(uVol,base/14.0,0.0);
      float crown = smoothstep(0.31,0.88,roll.b);
      float rise = 5.6*crown + 2.8*(bulb.b-0.45) + 1.5*(n1.a-0.5);
      float fringe = 1.0-smoothstep(0.4,1.8,lod);
      if (fringe > 0.0) rise += fringe*1.35*(textureLod(uVol,(base+bulb.agb)/4.6,0.0).g-0.45);
      float sh = min(BROWN_TOP-1.3+rise-h,(h-BROWN_BASE+2.0)*0.8);
      if (sh > -0.45) {
        float cov = smoothstep(0.18,0.36,1.0-nc.a+0.08*(nb-0.5));
        float floorD = smoothstep(-0.45,1.05+lod,sh)*cov*0.85*(1.0-breakAt(p.xz,7.7,0.0));
        // Blend the underside into the hanging folds below the deck.
        if (floorD > d || h < BROWN_BASE) {
          float k = smoothstep(BROWN_BASE - 2.0, BROWN_BASE, h);
          d = mix(d, floorD, k);
          gOpen = mix(gOpen, clamp(1.0-sh/4.0,0.0,1.0), k);
          float crest = smoothstep(0.35,4.6,rise);
          gAlb = mix(gAlb, mix(pal(0.38+0.26*n1.a),vec3(0.83,0.84,0.73),0.65*crest), k);
          gFold = (1.0-crest)*0.66*smoothstep(BROWN_TOP-7.0,BROWN_TOP,h);
          gUnder *= 1.0 - k;
          gTw.w *= 1.0 - k;
        }
      }
    }
    // @end
  }
  return d;
}
// The short shadow march omits the map's fine streaks.
float topDens(vec3 q) {
  float h = altOf(q);
  if (h > 40.0 || h < 0.0) return 0.0;
  vec4 m = mapAt(q.xz);
  float sr = length((q.xz - ST_C) / ST_AX);
  float top = 6.0 + 14.0 * m.r + smoothstep(0.37, 1.30, sr) * swH(rollAt(q.xz, 2.0));
  float crease;
  if (abs(top - h) < 7.0) top += cloudRelief(q, h, smoothstep(0.025, 0.19, sr / eyeScale()), crease);
  float d = smoothstep(-0.35, 1.5, top - h) * 0.8 * ammoniaFill(q, h, top - h);
  float depth;
  return d + (1.0 - d) * thunderhead(q, h, sr, 1.5, depth);
}
// Optical depth toward the light over four growing taps, to 33 km.
// A low sun needs the reach: a 6 km head throws a 34 km shadow.
// j shifts the taps along the light by up to one step; 0 keeps them fixed.
float lightOD(vec3 p, vec3 ld, float lod, float j) {
  float od = 0.0, st = 1.2 * (1.0 + j);
  bool cheap = altOf(p) > 0.0 && (lod > 0.8 || uCam.y > 0.0);
  // @seg pit
  cheap = false;
  // @end
  for (int j = 0; j < 4; j++) {
    p += ld * st;
    od += (cheap ? topDens(p) : dens(p, lod + 1.0, 0.0, 0.0)) * st;
    st *= 2.6;
  }
  return od;
}
// @seg upper
// The upper void's twisters: baked walls, lit live (twisters.js).
${CARD_GL}
${TW_MARCH}
// A twister layer over the baked far view. fd is the depth where the bake's clouds reach half cover.
// The twister stays opaque (Tom, 2026-11-24): the haze in front tints it toward the horizon's colour,
// and behind the bake's clouds only what shows through counts.
vec4 twFar(vec4 f, float fd, vec4 L, float tL, vec3 hz, vec3 rd) {
  if (tL <= 0.0 || L.a < 1e-3) return f;
  // The glow of the lit haze in front counts as haze too, so the fade runs faster than the gas alone.
  float th = exp(-max(tL - uNear, 0.0) * 1.95 / (920.0 * uTune.w));
  // A twister that enters a cloud fades into it over a few km.
  float k = L.a * mix(1.0, 1.0 - f.a, smoothstep(fd - 4.0, fd + 4.0, tL));
  vec3 wall = mix(hz, L.rgb / L.a, th);
  // The live card covers the cube. Restore the crossing strand in front
  // of it with two samples across the middle layer, only on the silhouette.
  float along = 0.13 * rd.x - rd.z;
  if (along * tL > CROSSWIND.x - CROSSWIND.y && along > 0.2) {
    float a = max(uNear, (CROSSWIND.x - 0.66 * CROSSWIND.y) / along);
    float b = min(tL, (CROSSWIND.x + 0.66 * CROSSWIND.y) / along);
    if (b > a) {
      float mist = 0.0;
      for (int j = 0; j < 2; j++) {
        float t = mix(a, b, 0.25 + 0.5 * float(j));
        vec3 p = uCam + t * rd;
        mist += shearMist(p, altOf(p), t, 0.3 + 0.024 * t);
      }
      float lum = dot(lut(8.0).rgb, vec3(0.3, 0.5, 0.2));
      wall = mix(wall, ICE_TINT * lum, 1.0 - exp(-mist * (b - a) * 0.36));
    }
  }
  return vec4(mix(f.rgb, wall, k), mix(f.a, 1.0, k));
}
// @end
// @seg last
// The Furnace sits below the last opaque deck.
// Coordinates follow the final bearing out of the cyclone.
vec3 furnace(vec3 rd) {
  vec3 ray = vec3(dot(rd.xz,vec2(-0.990,0.138)),rd.y,dot(rd.xz,vec2(0.138,0.990)));
  float depth = -uCam.y;
  float dawn = smoothstep(505.0,563.0,depth);
  float gold = smoothstep(538.0,613.0,depth);
  float updraft = smoothstep(597.0,640.0,depth);
  // The capsule sinks into the rising front after the breach.
  float surge = uFall*uFall;
  vec3 eye = vec3(3.0*uFall,687.0-depth-17.0*surge,11.0*uFall);
  float rise = uT*0.86;
  float jitter = fract(52.9829189*fract(dot(gl_FragCoord.xy+uSeed*5.588,vec2(0.06711056,0.00583715))));
  vec3 col = vec3(0.0);
  float T = 1.0;
  float t = 0.0;
  // Large, thin folds cross the updrafts in staggered groups.
  float passage = smoothstep(577.0,598.0,depth)*(1.0-smoothstep(618.0,635.0,depth));
  float drift = (depth-603.0)*1.65+12.0*sin(0.043*uT);
  for (int i=0;i<92;i++) {
    if (T<0.008 || t>540.0) break;
    float ds = 1.45+0.029*t;
    vec3 p = eye+ray*(t+ds*jitter);
    t += ds;
    // The cooler return flow folds over the hot cells.
    vec3 wind = p-vec3(0.13*uT,rise,0.0);
    vec4 curl = textureLod(uVol,wind/vec3(370.0,480.0,320.0)+0.23,0.0);
    vec3 q = p+vec3(44.0,32.0,37.0)*(curl.agb-0.48);
    vec4 cell = textureLod(uVol,vec3(q.x,0.38*q.y-0.13*rise,q.z)/510.0,0.0);
    vec4 roll = textureLod(uVol,(q-vec3(0.0,rise,0.0))/vec3(92.0,145.0,85.0),0.0);
    vec4 lace = textureLod(uVol,(wind+8.0*roll.agb)/29.0,0.0);
    float billow = 11.0*(roll.a-0.5)+6.0*(lace.b-0.44);
    float height = q.y-billow;
    float cellTop = 6.0+43.0*(cell.b-0.38)+15.0*(cell.a-0.5);
    float floorK = smoothstep(-5.0,8.0,cellTop-height);
    // Rising sheets curl back into the gas on either side.
    vec3 arc = mix(p,q,0.81)+billow*vec3(0.74,-0.5,0.84);
    arc.x += 0.004*arc.y*(arc.y-49.0);
    arc.y += 0.19*arc.x;
    vec2 arch = vec2(arc.x+34.0,arc.y)/vec2(61.0,86.0);
    float loop = length(vec2((length(arch)-1.0)*67.0,arc.z-178.0-0.24*arc.x));
    float fin = length(vec2(q.x-74.0+0.38*height+billow,q.z-140.0+0.22*height));
    float plasma = 0.47+0.78*roll.a+0.69*(lace.a-0.48);
    float plume = max(1.0-smoothstep(0.0,16.0,loop),
      (1.0-smoothstep(0.0,20.0,fin))*(1.0-smoothstep(53.0,119.0,height)))*plasma;
    float column = smoothstep(0.61,0.82,cell.a+0.32*(cell.b-0.45));
    float tower = column*(1.0-smoothstep(8.0,81.0,height))*smoothstep(48.0,97.0,t);
    float hot = smoothstep(0.32,0.8,roll.b+0.58*(lace.a-0.48)+0.18*(curl.a-0.5));
    float crown = max(plume,tower)*smoothstep(0.2,0.77,roll.a+0.42*(lace.b-0.36));
    float black = smoothstep(0.36,0.63,cell.b+0.37*(roll.a-0.45)+0.17*(lace.a-0.5));
    float bank = floorK*(0.24+0.86*roll.b);
    // Hot seams well up between folds of cooler gas.
    float seam = 0.0;
    if (height<48.0) {
      vec3 sheet = vec3(q.x,0.16*wind.y,q.z)+13.0*(roll.agb-0.45);
      vec4 edge = textureLod(uVol,sheet/137.0,0.0);
      float lane = abs(edge.a+0.18*(lace.a-0.5)-0.5);
      seam = (1.0-smoothstep(0.0,0.14,lane))*(0.27+0.84*edge.b);
    }
    float heat = clamp((0.31+0.67*hot)*(1.0-0.88*black)+0.76*plume+0.43*tower
      +floorK*(0.14+1.07*seam),0.0,1.0);
    vec3 gas = vec3(0.002,0.0004,0.0007)+heat*heat*vec3(0.42,0.035,0.006)
      +pow(heat,5.4)*vec3(1.36,0.86,0.19)*(0.68+1.72*crown);
    float density = 0.32*bank+0.145*crown;
    // A cooler skin tears open over the last upwelling.
    if (updraft>0.0 && t<142.0) {
      vec3 lift = vec3(p.x,p.y-2.2*rise-24.0*surge,p.z);
      vec4 twist = textureLod(uVol,lift/vec3(42.0,116.0,57.0),0.0);
      vec4 fibre = textureLod(uVol,(lift+5.5*twist.agb)/vec3(11.0,49.0,16.0),0.0);
      float opening = abs(twist.a+0.32*(fibre.b-0.44)+0.38*(roll.a-0.5)-0.5);
      float crest = height-cellTop-24.0*surge-13.0*(twist.b-0.45);
      float curtain = (1.0-smoothstep(0.0,0.15,opening))*smoothstep(0.24,0.69,fibre.a);
      float torn = curtain*(1.0-smoothstep(0.0,18.0,crest));
      float front = updraft*smoothstep(4.0,24.0,t)*(1.0-smoothstep(77.0,142.0,t));
      vec3 core = vec3(1.45,0.57,0.065)+vec3(2.6,2.4,1.8)*surge;
      gas += front*core*(0.045+1.6*torn+0.48*seam)*(0.09+hot+surge);
      density += (0.025+0.11*surge)*front*torn;
    }
    // Shafts leak upwards through gaps between the sinking banks.
    float shaft = smoothstep(0.53,0.76,cell.a+0.32*(curl.b-0.44))*(1.0-black);
    vec3 glow = vec3(0.000055,0.000006,0.000005)
      +vec3(0.0045,0.0019,0.00029)*shaft*uRays*exp(-max(0.0,height)/72.0);
    float veil = 0.0019/max(0.1,uTune.w)+0.032*smoothstep(142.0,183.0,height);
    // The membranes dim only the light behind them.
    if (passage>0.0 && p.z>68.0 && p.z<218.0) {
      float n = clamp(floor((p.z-68.0)/50.0),0.0,2.0);
      float x = (p.x-drift+19.0-37.0*n)/(19.0+3.0*n);
      float z = (p.z-93.0-50.0*n-10.0*x*x)/10.0;
      float span = 1.0-x*x-z*z;
      if (span>0.0) {
        float y = p.y-62.0+7.0*n-4.0*span-3.0*sin(4.3*x+0.29*uT+n)-1.4*z;
        float fold = exp(-abs(y)/(0.42+1.28*span));
        float skin = fold*passage*smoothstep(0.0,0.16,span);
        veil += skin*(0.18+0.34*span);
        glow += skin*(0.007+0.037*lace.b+0.35*exp(-6.0*span))*vec3(1.0,0.53,0.23);
      }
    }
    float extinction = density+veil;
    float alpha = 1.0-exp(-ds*extinction);
    col += T*alpha*(gas*density+glow)/extinction;
    T *= 1.0-alpha;
  }
  col += T*vec3(0.084,0.015,0.004);
  vec3 tint = vec3(1.0,0.19+0.81*gold,0.23+0.77*gold);
  return col*tint*dawn*(0.12+0.215*dawn+0.41*gold+0.45*surge)+vec3(0.00065,0.00025,0.001);
}
// @end
void main() {
  vec3 ro = uCam;
  vec2 c = (vUv + uJit) * 2.0 - 1.0;
  // Leave room for wet glass and bloom around the port.
  if (uEye.z > 0.0 && uMode < 1.5 && max(abs(c.x), abs(c.y)) > 0.31) {
    vec3 d = uLook * vec3(c * uTan, -1.0);
    vec2 pane = uEye.xy * -d.z + d.xy * (DEPTH + uEye.z);
    if (any(greaterThan(abs(pane), (INB + 0.05) * -d.z))) {
      o = vec4(0.0, 0.0, 0.0, 1.0);
      oD = vec4(0.0);
      return;
    }
  }
  vec3 rd = normalize(uFwd + c.x * uRight + c.y * uUp);
  float camH = altOf(ro);
  // @seg last
  if (camH <= -505.0) {
    o = vec4(furnace(rd),1.0);
    oD = vec4(0.0);
    return;
  }
  // @end
  // The slab of cloud between the top shell and the bottom shell.
  // Rays stop at the zone's floor: nothing under it shows from this zone.
  vec2 hT = sphereHit(ro, rd, R + TOP), hB = sphereHit(ro, rd, R + max(BOT, ZLO));
  // @seg pit
  if (camH < -230.0) hT = sphereHit(ro,rd,R+PIT_RISE-155.0);
  // @end
  float t0 = camH > TOP ? hT.x : 0.0;
  float t1 = hB.x > 0.0 && hB.x < 1e8 ? hB.x : hT.y;
  if (camH > TOP && hT.x > hT.y) t1 = -1.0;
  float air = 1.0 - smoothstep(24.0, 42.0, camH);
  bool inWin = air > 0.0;
  // In a void the window opens to 1,600 km and the steps grow faster.
  float vw = clamp((uWin - 220.0) / 1380.0, 0.0, 1.0);
  float grow = mix(0.012, 0.024, vw), cap = mix(9.0, 30.0, vw);
  // A ray that the window cuts ends in fog; one that leaves through the top sees the sky.
  float reach = mix(4800.0, uWin, air);
  // @seg pit
  float chamberView = smoothstep(218.0,230.0,-camH)*smoothstep(-475.0,-441.0,camH);
  vec3 pitSun = deepLight(vec3(0.0,1.0,0.0));
  float litGas = 0.0;
  reach += 3200.0*chamberView;
  float columnT = min(t1,reach), backlight = 1.0;
  vec4 column = vec4(0.0);
  if (chamberView>0.0) column = pitColumn(rd,pitSun,columnT)*chamberView;
  // @end
  bool winEnd = inWin && reach < t1;
  if (inWin) t1 = min(t1, reach);
  float t0a = t0;
  bool nearOnly = uMode > 0.5 && uMode < 1.5;
  // @seg upper
  // The twisters stay live in every mode but the bake, to the ray's full length.
  float twT = -1.0, twT2 = -1.0;
  vec4 twC = vec4(0.0), twC2 = vec4(0.0);
  if (t1 > t0) twC = twisters(ro, rd, t0, t1, twT, twC2, twT2);
  // @end
  if (uMode > 1.5) t0 = max(t0, uNear);
  if (nearOnly && t1 > uNear) { t1 = uNear; winEnd = false; }
  // The window fog, the deck's far haze and the aerial perspective belong to the far view.
  bool tail = !nearOnly;
  vec4 res = vec4(0.0);
  float hitD = 1e4;
  vec3 through = vec3(1.0);
  float farProbe = max(uRanges.x,max(uRanges.y,uRanges.z));
  // @seg upper
  // The separate funnel layers can lie beyond the live part of a cube bake.
  if (twT>0.0) through *= 1.0-twC.a*step(vec3(twT),uRanges);
  if (twT2>0.0) through *= 1.0-twC2.a*step(vec3(twT2),uRanges);
  // @end
  if (t1 > t0) {
    float mu = dot(rd, SUN);
    float ph = clPhase(mu);
    // Interleaved gradient noise: an even spread that the history pass settles fast.
    float stride = 0.3 + 0.006 * t0;
    // @seg orbit
    stride = min(stride,3.0);
    // @end
    float t = t0 + stride * fract(52.9829189 * fract(dot(gl_FragCoord.xy + uSeed * 5.588, vec2(0.06711056, 0.00583715))));
    vec3 col = vec3(0.0);
    float T = 1.0, tHit = -1.0;
    // The bake's depth is where the clouds alone reach half cover, so a thin wisp does not hide a twister.
    float Tc = 1.0, tHalf = -1.0;
    // @seg upper
    // @end
    // The fog at the window's end, as winEnd adds it.
    vec4 Lw = lut(camH - 0.15 * min(uWin, 220.0));
    vec3 fogC = vec3(0.74, 0.8, 0.82) * Lw.rgb * (0.5 + 0.5 * (1.0 - Lw.a));
    // In a void, what lies near the window's end melts into that fog (Tom, 2026-11-24).
    // So the far floor draws no hard line against the fog.
    float fogA = inWin ? 0.4 * reach : 1e9, fogB = inWin ? reach : 2e9;
    // @seg pit
    vec3 night = vec3(0.005,0.006,0.016);
    fogC = mix(fogC,night,chamberView);
    // @end
    float ring = 1.0;
    // sk shrinks the steps after the first hit, so a crisp skin is not stepped over.
    float sk = 1.0;
    bool refined = false;
    int n = int(uSteps);
    // @seg pit
    // The lowest quality rung used to stop in open gas before the far columns.
    n = max(n,int(292.0*chamberView));
    // @end
    for (int i = 0; i < 400; i++) {
      if (i >= n || t > t1 || T < 0.02) break;
      // @seg upper
      // The march reaches a twister: it covers what lies behind it.
      if (twT > 0.0 && t >= twT) { col += T * twC.rgb; T *= 1.0 - twC.a; twT = -1.0; }
      if (twT2 > 0.0 && t >= twT2) { col += T * twC2.rgb; T *= 1.0 - twC2.a; twT2 = -1.0; }
      // @end
      vec3 p = ro + rd * t;
      float ds = min(0.3 + mix(0.0075, grow, air) * t, cap + (0.004 + 0.006 * vw) * t) * sk;
      // @seg orbit
      // The distant camera must still resolve the thin cloud shell.
      ds = mix(ds,min(ds,6.0*sk),smoothstep(260.0,900.0,camH));
      // @end
      // @seg pit
      if (column.a>0.0 && t>=columnT) {
        col += T*column.rgb;
        T *= 1.0-column.a;
        backlight = 1.0-smoothstep(0.0,0.77,column.a)*0.96;
        column.a = 0.0;
      }
      // @end
      sk = min(1.0, sk * 1.3);
      float lod = clamp(log2(1.0 + t / 120.0), 0.0, 4.0);
      float local = 0.0;
      vec4 bank = vec4(0.0);
      // @seg ammonia
      // The banks replace the broad storm field near the descent.
      if (p.y > -4.0 && p.y < 22.0) {
        float radius = length(p.xz-vec2(2.0,-5.0));
        local = (1.0-smoothstep(12.0,17.0,radius))*band(p.y,-2.0,20.0,2.0);
        if (local > 0.0) bank = ammoniaBank(p,uFine);
      }
      // @end
      // @seg brown
      if (p.y < BROWN_TOP && p.y > WATER_BASE - 3.0) {
        float radius = length(p.xz - vec2(1.0, -5.0));
        local = (1.0 - smoothstep(11.0, 16.0, radius)) * band(p.y, WATER_BASE - 1.5, BROWN_TOP - 1.5, 1.5);
        if (local > 0.0) bank = passageBank(p);
      }
      // @end
      // @seg shelves
      if (p.y < WATER_BASE && p.y > -140.0) {
        // Keep distant cloud out of the gap between banks.
        float weight = (1.0 - local) * (1.0 - smoothstep(31.0, 42.0, length(p.xz - SHELF_C)));
        if (weight > 0.0) {
          vec4 shelf = shelfBank(p, uFine);
          float mass = local*bank.r + weight*shelf.r;
          local += weight;
          bank = vec4(mass/local, mix(bank.gba, shelf.gba, weight*shelf.r/max(mass,1e-5)));
        }
      }
      // @end
      float dn = 0.0;
      if (local < 1.0) dn = dens(p, lod, uFine * (1.0 - smoothstep(1.5, 3.0, lod)), 1.0);
      dn = mix(dn,bank.r*1.12,local);
      // @seg pit
      float wispLight = 0.0, wisps = 0.0;
      if (uInflow>0.0 && dn<=0.003 && p.y< -180.0 && p.y> -460.0) {
        wisps = pitWisp(p,wispLight);
        float gleam;
        float front = pitFront(p,gleam);
        if (front>0.0) {
          wispLight = mix(wispLight,gleam,front/(wisps+front));
          wisps += front;
        }
        if (wisps>0.0) pitClearance = min(pitClearance,5.0+0.002/wisps);
      }
      // Approach the skin in small steps, including on a grazing ray.
      // The same intervals integrate gas and cloud across the density cutoff.
      if (chamberView>0.0 && t<3100.0) {
        float free = pitClearance;
        // A level ray above the deck can cross the gap in one long stride.
        if (p.y> -319.0 && rd.y<0.0) free = min(free,8.0+(p.y+319.0)/-rd.y);
        // Beyond the eye, resolve the ridges but skip subpixel curls.
        float stepKm = 0.38+0.0013*t+0.39*free+0.008*max(0.0,t-870.0);
        float near = chamberView*(1.0-smoothstep(1880.0,3100.0,t));
        float gas = dn>0.003 ? 1.0 : 1.6;
        ds = mix(ds,min(ds,stepKm/gas),near);
        if (near>0.0 && dn>0.003 && pitClearance<1.0) refined = true;
      }
      // @end
      // Cross the open gas in longer steps. Keep the first cloud hit, the
      // floor, ceiling and the separately marched funnels at full detail.
      // @seg upper
      if (dn <= 0.003 && sk >= 1.0 && uTwCard < 2.5 && p.y < -8.0 && p.y > BROWN_TOP + 9.0) {
        ds += min(ds * 0.8, max(0.0, 2.2 - ds));
      }
      // @end
      // At the first hit, step back and come in again at a fifth of the step.
      if (dn > 0.003 && !refined && ds > 0.5) {
        refined = true;
        // The loop's end adds this step back, so step back two.
        t -= ds * 3.2;
        sk = 0.2;
        dn = 0.0;
      }
      if (dn > 0.003 && tHit < 0.0) { tHit = t; ring = ringShadow(p); }
      vec3 Lc = vec3(0.0);
      // Shadow samples below overwrite the cloud's local openness.
      float exposure = local >= 1.0 ? bank.g : mix(gOpen,bank.g,local);
      if (dn > 0.003 && local < 1.0) {
        float h = altOf(p);
        // @seg pit
        h = pitHeight(p,h);
        // @end
        vec4 L = lut(h);
        vec3 alb = gAlb;
        float open = gOpen;
        float under = gUnder;
        float deep = gDeep;
        vec3 bc = gBounceC;
        float fold = gFold;
        float face = gFace;
        vec4 tw = gTw;
        // Under the deck tops the light comes down through the ceiling, slanted to the sun's side.
        vec3 upv = normalize(p - PC);
        vec3 ld = normalize(mix(deepLight(upv), SUN, L.a));
        // Inside a deck the light comes down from the bright cloud above, so the taps look up.
        if (deep > 0.0) ld = normalize(mix(ld, upv, smoothstep(1.5, 4.0, deep)));
        // Fire's smoke: Beer, multiple scatter, powder, a shadow ambient.
        // Far clouds in the decks take a mean depth; far ones seen from above take none.
        // A funnel's smooth wall shows the taps as bands where the ceiling enters each one.
        // Its taps shift per pixel, and the frame history blends them smooth.
        float lj = tw.w > 0.5 ? fract(52.9829189 * fract(dot(gl_FragCoord.xy + uSeed * 7.31, vec2(0.06711056, 0.00583715)))) : 0.0;
        float od = lod < 2.5 ? lightOD(p, ld, lod, lj) : 3.0 * air;
        // Ease into slope shading before the shadow taps run out.
        od *= 1.0 - (1.0 - air) * smoothstep(2.05, 2.5, lod);
        float tau = SIG * od;
        float beer = exp(-tau);
        // The multiple-scatter term carries the light into the cloud, so thin parts glow.
        float lit = beer + uTune.x * exp(-0.22 * tau);
        if (h > 0.0) lit += 0.16 * uTune.x * (exp(-0.075 * tau) - exp(-0.22 * tau));
        float powder = 1.0 - exp(-2.0 * tau - 0.6);
        lit = mix(lit, lit * powder, 0.35) + 0.025;
        // The skin takes the slope's light; deeper in, the cloud does not.
        vec3 sun = L.rgb * L.a * lit * ph * ring * 0.85 * mix(1.0, face, open);
        // The light from above lights what it reaches; it glows forward when the eye looks toward it.
        float phD = mix(1.0, clPhase(dot(rd, ld)), 0.4);
        vec3 diffuse = L.rgb * (1.0 - L.a) * (0.07 + 0.45 * open * open + 1.0 * lit * phD) * uTune.y;
        // In a void the light comes mostly through the breaks: pools of light, wide shade.
        vec2 vo = voidOver(h);
        if (vo.x > -1e3) {
          float shade = mix(0.5, 1.0 + 0.9 * uRays, shaftAt(p, h, ld, upv, vo));
          if (vo.y == 7.7) shade = mix(1.0, shade, fallLight(h));
          // @seg nave
          if (vo.y == 11.3) shade = mix(1.0,shade,band(h,-230.0,-158.0,6.0));
          // @end
          diffuse *= shade;
        }
        // @seg veil
        if (h < -137.0 && h > -162.0) {
          diffuse += L.rgb*vec3(1.1,0.92,1.35)*lit*open*open*1.8*uRays*band(h,-158.0,-141.0,4.0);
        }
        // @end
        // @seg indigo
        if (h < -226.0 && h > -278.0) {
          // Light scatters down the open core onto the exposed sides.
          float well = band(h,-271.0,-229.0,5.0)*exp(-length(p.xz)*0.024);
          float side = smoothstep(-9.0,10.0,p.x+0.19*p.z);
          diffuse += L.rgb*vec3(0.58,0.87,1.32)*well*open*open*(0.35+2.2*lit)*(0.45+3.8*side)*uRays;
          diffuse += vec3(0.024,0.028,0.063)*well*open*(1.0-fold)*smoothstep(15.0,27.0,-230.0-h);
        }
        // @end
        // Transmitted light catches the ragged lip and the banks below the opening.
        if (h > BROWN_TOP - 6.0 && h < 5.0) {
          vec3 gap = vec3(p.x - RIFT.x, h, p.z - RIFT.y);
          float lip = exp(-dot(gap, gap) / 78.0);
          float pool = riftLight(p.xz, h) * smoothstep(BROWN_TOP - 6.0, BROWN_TOP, h);
          diffuse += vec3(0.88, 1.0, 0.81) * (8.0 * lip + 0.86 * pool) * (0.36 + lit)
            * (1.0 - smoothstep(0.0, 5.0, h)) * uRays;
        }
        vec3 sky = SKY_C * L.a * (0.25 + 0.75 * open) * (0.6 + 0.4 * ring);
        // The lit floor bounces its light up onto the ceiling's underside.
        vec3 bounce = L.rgb * mix(vec3(1.0), bc * 1.3, 0.5) * (1.0 - L.a) * uTune.z * 2.0 * under;
        // Sunlight diffuses down into a deck: none at the skin, most 3 to 6 km in, then it fades.
        vec3 inner = deep >= 0.0 ? L.rgb * 1.2 * (1.0 - exp(-deep / 1.5)) * exp(-deep / 14.0) * (0.25 + 0.75 * lit) : vec3(0.0);
        // A roll turned from the sun glows little inside; its folds stay dark.
        inner *= (0.15 + 0.85 * clamp(face, 0.0, 1.0)) * (1.0 - 0.8 * fold);
        // After Tornado alley's storm base: folds lose the light from above and the sky.
        diffuse *= mix(1.0, 0.22, fold);
        sky *= mix(1.0, 0.35, fold);
        // On the top deck the sun leads; shade keeps little fill, as under Tornado alley's deck.
        float topK = h > 0.0 && deep >= 0.0 ? 1.0 : 0.0;
        float shK = mix(1.0, mix(0.25, 1.0, clamp(lit, 0.0, 1.0)), topK);
        sky *= shK;
        diffuse *= shK;
        sun *= 1.0 + 0.6 * topK;
        Lc = alb * (sun + diffuse + sky + bounce + inner);
        // @seg pit
        // Cool reflected light reaches the underside of Indigo. Keep the
        // violet inner wall in shadow across the intervening strip of sky.
        if (h > -311.0 && h < -246.0) {
          float base = band(h,-311.0,-246.0,10.0)*chamberView*smoothstep(0.0,0.028,under);
          Lc = mix(Lc,0.45*Lc+roofLight(clamp((under-0.1)/0.44,0.0,1.0)),base);
          Lc += vec3(0.058,0.063,0.21)*pitSlit(p,pitSun)*base*uRays;
        }
        if (h < -312.0 && h > -482.0) {
          float r = length(p.xz-uPit);
          // Diffuse light narrows to a strip above the inner wall.
          float opening = smoothstep(93.0,287.0,r);
          float rim = 1.0-smoothstep(260.0,485.0,r);
          float fill = (0.32+0.68*opening)*(0.72+0.55*rim);
          vec3 wall = (Lc*0.62+L.rgb*alb*(0.19+0.46*open))*fill;
          wall += vec3(0.015,0.016,0.023)*open*face*alb*rim;
          // Let the upper lip cast a broad shadow down the shaft.
          float shaft = smoothstep(-463.0,-361.0,h);
          wall *= 0.16+0.84*shaft;
          // The eye adapts to light scattered along the nearest ridges.
          float inside = 1.0-smoothstep(-381.0,-329.0,camH);
          wall += vec3(0.046,0.054,0.094)*inside*exp(-0.005*t)*alb*open*(0.42+face);
          // Scattered light grazes the banks beyond the eye.
          float beyond = smoothstep(195.0,760.0,t)*chamberView*opening;
          vec2 bankPos = p.xz-uPit;
          float cover = textureLod(uVol,vec3(bankPos/1480.0,0.36),0.0).a;
          wall += vec3(0.061,0.075,0.15)*beyond*alb*open*(0.32+face)*(0.36+2.4*cover*cover);
          float ridge = 0.21+0.54*cover+0.25*open;
          wall = mix(wall,night+vec3(0.023,0.032,0.066)*ridge,smoothstep(930.0,2240.0,t)*chamberView);
          wall *= smoothstep(-478.0,-435.0,h);
          Lc = mix(Lc,wall,smoothstep(-482.0,-459.0,h)*(1.0-smoothstep(-319.0,-312.0,h)));
        }
        // Broken crowns transmit light from underneath. Keep dense folds dark.
        if (h < -368.0) {
          vec3 upglow = pitLight(p.xz-uPit,h);
          Lc += upglow*(0.18+0.82*open)*(0.24+0.76*alb)*(1.0-0.68*fold);
        }
        if (h < -452.0) {
          // The near crowns catch the last light through the throat.
          float light = band(h,-491.0,-467.0,12.0)*exp(-0.026*t);
          Lc += vec3(0.079,0.055,0.104)*alb*light*open*(0.22+lit)*(1.0-0.76*fold);
        }
        // @end
        // A twister takes Tornado alley's funnel light (shellCol in tornado/funnel.js).
        // The lit side falls off into the body; the shade side fills cool slate, less with depth.
        if (tw.w > 0.5) {
          float tod = (1.0 - tw.x) * 1.1 + (1.0 - tw.y) * 0.9 * (0.5 - 0.5 * tw.x) + smoothstep(0.45, 1.0, tw.z) * 0.9;
          float tl = (exp(-tod) + 0.3 * exp(-tod * 0.4) + 0.05 * exp(-tod * 0.16)) / 1.35;
          vec3 amb = (sky + bounce + diffuse * 0.3) * vec3(0.7, 0.85, 1.2) * (0.3 + 0.55 * tw.z) * exp(-max(0.0, 1.0 - tw.y) * 1.6);
          Lc = alb * ((sun + diffuse) * tl * 1.8 + amb * 1.5);
          // @seg upper
          // Ceiling funnels are backlit and side-lit (Tom, 2026-11-24): the thin outer wall glows
          // toward the light behind them, the side to the light lifts, and the body is brighter.
          if (tw.w > 1.5) {
            vec3 lb = riftDir(p.xz, h);
            float back = min(clPhase(dot(rd, lb)), 4.0);
            // The rim is where the view grazes the wall: the silhouette, not the face.
            float fa = (tw.w - 2.0) * 6.2831853;
            float graze = 1.0 - abs(dot(vec2(cos(fa), sin(fa)), normalize(rd.xz + 1e-5)));
            float rim = smoothstep(0.4, 1.0, tw.y) * graze * graze * smoothstep(-0.2, 0.3, tw.x);
            vec3 lv = L.rgb * mix(1.0, 0.85, L.a) * uTune.y;
            Lc = Lc * mix(1.0, 1.2, uRimK) + alb * lv * (rim * back * 1.6 + rim * (0.5 + 0.5 * tw.x) * 0.6 + 0.15 * (0.5 + 0.5 * tw.x)) * uRimK;
          }
          // @end
        }
        // Shade in the folds takes a bruised violet, never a grey wash.
        Lc *= mix(vec3(1.0), vec3(0.88, 0.8, 1.1), fold * (1.0 - clamp(lit, 0.0, 1.0)) * 0.8);
        // Deep in a deck, dense cores shade themselves and thin wisps catch the light between them.
        if (deep > 1.5) Lc *= mix(1.0, mix(1.35, 0.45, smoothstep(0.08, 0.5, dn)), smoothstep(1.5, 4.0, deep));
        if (uDbg > 0.5 && uDbg < 8.5) Lc = uDbg < 1.5 ? vec3(face * 0.25) : uDbg < 2.5 ? vec3(fold * 0.5) : uDbg < 3.5 ? alb * sun : uDbg < 4.5 ? alb * inner : alb * (sky + diffuse);
      }
      if (dn > 0.003) {
        // @seg ammonia
        if (local > 0.0 && p.y > -4.0) {
          Lc = mix(Lc, lut(p.y).rgb * bankLight(bank, ph, ring), local * bank.r * 1.12 / dn);
        }
        // @end
        // @seg brown
        if (local > 0.0 && p.y < BROWN_TOP) {
          float incidence = dot(rd, normalize(vec3(0.55, 1.0, -0.29)));
          Lc = mix(Lc, passageLight(bank, p.y, incidence), local * bank.r * 1.12 / dn);
        }
        // @end
        // @seg shelves
        if (local > 0.0 && p.y < WATER_BASE) {
          // Scattered light turns lilac on the exposed shelf crests.
          float crest = smoothstep(0.27, 0.74, bank.b) * bank.g;
          float weight = local * bank.r * 1.12 / dn;
          Lc += lut(p.y + 6.0).rgb * vec3(2.7, 3.7, 2.1) * crest * uTune.y
              * weight * smoothstep(0.0, 3.0, WATER_BASE - p.y);
        }
        // @end
        Lc = mix(Lc, fogC, smoothstep(fogA, fogB, t) * vw);
        float body = smoothstep(0.03,0.64,dn) * (1.0-0.6*clamp(exposure,0.0,1.0));
        Lc += stormLight(p,body);
        float di = min(ds, 4.0 + 0.004 * t);
        float a = 1.0 - exp(-SIG * dn * di);
        col += T * Lc * a;
        T *= 1.0 - a;
        Tc *= 1.0 - a;
        // Integrate the fraction of the last step in front of each lamp.
        if (t-0.5*di<farProbe) through *= 1.0-a*clamp((uRanges-t)/di+0.5,0.0,1.0);
        if (tHalf < 0.0 && Tc < 0.5) tHalf = t;
      }
      // Clear gas between the clouds: a thin haze that thickens with depth.
      if (inWin && dn <= 0.003) {
        float hg = altOf(p);
        // @seg pit
        hg = pitHeight(p,hg);
        // @end
        // The voids stay clear to the horizon; the gaps between sheets stay fairly clear.
        // Over the tops the air clears, so the deck runs to its far horizon.
        float mfp = mix(45.0, 170.0, smoothstep(-90.0, 0.0, hg)) + 700.0 * smoothstep(16.0, 34.0, hg) + 780.0 * band(hg, BROWN_TOP, 0.0, 3.0) + 300.0 * band(hg, WATER_TOP, BROWN_BASE, 3.0)
          + 500.0 * band(hg, -230.0, -158.0, 6.0) + 1900.0 * band(hg, -470.0, -262.0, 6.0)
          + 60.0 * band(hg, -140.0, WATER_BASE, 6.0) + 40.0 * step(hg, -500.0);
        float sg = air / (mfp * uTune.w);
        vec3 gs = lut(hg).rgb * vec3(0.38, 0.42, 0.44);
        // @seg pit
        float throatShade = smoothstep(-495.0,-471.0,hg)*(1.0-smoothstep(-471.0,-439.0,hg));
        gs *= 1.0-0.94*throatShade;
        gs += vec3(0.004,0.005,0.013)*band(hg,-337.0,-267.0,18.0);
        if (chamberView>0.0 && hg > -389.0 && hg < -249.0) {
          float depth = band(hg,-381.0,-257.0,8.0);
          litGas += T*depth*pitSlit(p,pitSun)*ds*1.6;
          // Let the ceiling and far wall share the intervening gas.
          float mist = smoothstep(380.0,2100.0,t)*chamberView*depth;
          sg *= 1.0-0.69*chamberView*depth;
          if (mist>0.0) {
            // The lifted roof compresses lighting coordinates. Keep the
            // haze in real kilometres so each column crosses a different bank.
            vec3 airPos = vec3(p.x-uPit.x,altOf(p),p.z-uPit.y);
            vec2 cloud = textureLod(uVol,airPos/vec3(2150.0,790.0,1940.0),0.0).ag;
            float low = 1.0-smoothstep(-314.0,190.0,airPos.y+185.0*(cloud.x-0.5));
            float pool = smoothstep(0.31,0.73,cloud.x+0.38*(cloud.y-0.5));
            vec3 scatter = vec3(0.066,0.086,0.176)*(0.29+1.36*pool)*low;
            gs = mix(gs,night+scatter,mist);
            sg += mist*(0.00008+0.00056*cloud.y)*low;
          }
        }
        // Mix the wisps into the gas before the next opaque ridge.
        if (wisps>0.0) {
          sg += wisps;
          gs = mix(gs,rfLight(p,rd,t,wispLight,1.0),wisps/sg);
        }
        if (hg < -368.0) col += T*ds*0.0028*pitLight(p.xz-uPit,hg);
        // @end
        // Under the top deck: white haze near the eye, the void's green bleeding in far off.
        float nearK = 1.0 - smoothstep(8.0, 110.0, t);
        if (hg > BROWN_TOP - 2.0 && hg < 0.0) {
          float lw = dot(lut(hg).rgb, vec3(0.3, 0.5, 0.2));
          sg += nearK * nearK / (420.0 * uTune.w);
          gs = mix(lut(hg).rgb * vec3(0.36, 0.72, 0.5), vec3(lw * 0.66), nearK * nearK);
        }
        float ag = 1.0 - exp(-sg * ds * 1.6);
        // God rays: in a void the gas glows where light falls through a break.
        // The shafts glow most when the eye looks toward the light.
        vec2 vo = voidOver(hg);
        if (vo.x > -1e3) {
          vec3 upg = normalize(p - PC);
          vec3 lg = deepLight(upg);
          float sh = shaftAt(p, hg, lg, upg, vo);
          float phS = mix(1.0, clPhase(dot(rd, lg)), 0.8);
          if (vo.y != 3.1) {
            vec3 shafts = gs * 0.55 + lut(vo.x + 6.0).rgb * sh * phS * 4.0 * uRays;
            // @seg nave
            if (vo.y == 11.3) {
              float beam = sh*sh*exp(-0.010*t)*band(hg,-230.0,-160.0,5.0);
              shafts += vec3(0.068,0.065,0.108)*beam*18.0*phS*uRays;
              shafts = mix(gs,shafts,band(hg,-230.0,-158.0,6.0));
            }
            // @end
            if (vo.y == 7.7) shafts = mix(gs, shafts, fallLight(hg));
            gs = shafts;
          } else {
            // Let the broad breaks recede behind the light from the near opening.
            float fall = clamp((vo.x - hg) / (vo.x - BROWN_TOP), 0.0, 1.0);
            float fan = riftLight(p.xz, hg);
            float shT = mix(0.36, 0.13, smoothstep(125.0, 510.0, t)) * pow(sh, 1.5 + 3.0 * fall) * phS;
            if (fan > 0.0) {
              vec3 toGap = riftDir(p.xz, hg);
              float phase = mix(1.0, clPhase(dot(rd, toGap)), 0.38);
              shT += 21.0 * fan * phase / (1.0 - hg * 0.14);
            }
            // The green filter strengthens along the path through the gas.
            vec3 rc = mix(vec3(0.94, 1.0, 0.84), vec3(0.61, 0.93, 0.77), smoothstep(0.0, 0.65, fall));
            float lum = dot(lut(vo.x + 6.0).rgb, vec3(0.3, 0.5, 0.2));
            // @seg upper
            // Thin ice scatters light without a second cloud shadow march.
            float mist = shearMist(p, hg, t, ds);
            if (mist > 0.0) {
              float a = 1.0 - exp(-mist * ds * 1.6);
              col += T * a * lum * ICE_TINT * (0.99 + 0.34 * fan * uRays);
              T *= 1.0 - a;
              if (t-0.5*ds<farProbe) through *= 1.0-a*clamp((uRanges-t)/ds+0.5,0.0,1.0);
            }
            // @end
            // Far off, the shafts take the void's green too.
            rc = mix(rc, normalize(lut(hg).rgb * vec3(0.36, 0.72, 0.5)) * 1.5, smoothstep(60.0, 420.0, t) * 0.75);
            col += T * rc * lum * shT * min(ds, 6.0) * 0.029 * uRays * (1.0 - 0.7 * fall);
            // The haze glows in the light: pale near the eye, green far off.
            gs = gs * 0.55 + mix(lut(vo.x + 6.0).rgb, vec3(lum * 1.3), 0.1 + 0.6 * nearK) * sh * phS * 2.8 * uRays;
          }
        }
        col += T * mix(gs, fogC, smoothstep(fogA, fogB, t) * vw) * ag;
        T *= 1.0 - ag;
        if (t-0.5*ds<farProbe) through *= 1.0-ag*clamp((uRanges-t)/ds+0.5,0.0,1.0);
      }
      t += ds * (dn > 0.003 ? 1.0 : 1.6);
    }
    // @seg upper
    // Layers past the march's end go on in depth order; past the near reach they go over the bake.
    if (!nearOnly) {
      if (twT2 > 0.0 && twT2 < twT) { col += T * twC2.rgb; T *= 1.0 - twC2.a; twT2 = -1.0; }
      if (twT > 0.0) { col += T * twC.rgb; T *= 1.0 - twC.a; twT = -1.0; }
      if (twT2 > 0.0) { col += T * twC2.rgb; T *= 1.0 - twC2.a; twT2 = -1.0; }
    }
    // @end
    // Inside the decks, the medium past the window is fog of the same light.
    if (winEnd && t >= t1 - 0.01 && T > 0.02) {
      col += T * fogC;
      T = 0.0;
    }
    // A grazing ray that runs out of steps over the deck ends in the deck's haze, not in space.
    vec3 oc = ro - PC;
    float bq = dot(oc, rd);
    float hMin = (bq < 0.0 ? length(oc - rd * bq) : length(oc)) - R;
    if (tail && air < 1.0 && T > 0.02 && hMin < 30.0) {
      if (tHit < 0.0) tHit = t1;
      float cover = (1.0 - air) * (1.0 - smoothstep(5.0, 30.0, hMin));
      col += T * cover * vec3(0.38, 0.66, 0.68) * 0.46;
      T *= 1.0 - cover;
    }
    float al = 1.0 - T;
    // Aerial perspective over the deck: far bands fade into the limb's teal, brightest toward the sun.
    // The colour matches the sky's limb haze in sky.js, so the far deck melts into the horizon.
    if (tail && air < 1.0 && tHit > 0.0) {
      // The low sightline crosses more haze above the cloud shell.
      float slant = max(t0a - 650.0, 0.0);
      // @seg orbit
      // Only the grazing rays cross a long column of gas.
      float facing = -dot(rd,normalize(ro+rd*t0a-PC));
      slant = min(slant,900.0+2500.0*(1.0-smoothstep(0.06,0.34,facing)));
      // @end
      float hz = 1.0 - exp(-max(tHit - t0a + slant * 0.85, 0.0) / 1100.0);
      vec3 hzC = deckHaze(ph);
      col = mix(col, hzC * al, hz * 0.85 * (1.0 - air));
    }
    // @seg pit
    if (chamberView>0.0) {
      float clear = tHalf>0.0 ? tHalf : min(t,reach);
      vec3 airLight = chamber(rd,clear,col+T*night,backlight);
      airLight = clShaftLook(airLight,rd,vec2(1.0,1000.0*litGas),pitSun,vec3(0.42,0.36,1.25),uRays);
      col = mix(col,airLight,chamberView);
      al = mix(al,1.0,chamberView);
    }
    // @end
    res = vec4(col, al);
    if (tHalf > 0.0) hitD = tHalf;
    // ?qa view 6: red the cover, green a hit, blue what passes.
    if (uDbg > 5.5 && uDbg < 6.5) res = vec4(al * 0.3, tHit > 0.0 ? 0.3 : 0.0, T * 0.3, 1.0);
  }
  // Past the near reach, the baked far view.
  if (nearOnly) {
    vec4 far = texture(uFar, rd);
    if (uFarMix < 0.999) far = mix(texture(uFarO, rd), far, uFarMix);
    // The cube stores the first half-opaque cloud depth without lightning.
    float fd = texture(uFarD, rd).r;
    if (uFarMix < 0.999) fd = mix(texture(uFarDO, rd).r, fd, uFarMix);
    hitD = min(hitD,fd);
    vec3 penumbra = max(vec3(1.0),0.06*uRanges);
    through *= smoothstep(uRanges-penumbra,uRanges+penumbra,vec3(fd));
    if (fd < 1e4) far.rgb += far.a * stormLight(ro + rd*fd,0.55);
    // @seg upper
    // Twisters past the near reach go over the bake, the farther first.
    // The horizon's colour in this bearing: what the haze turns a far twister to.
    vec3 hz = texture(uFar, normalize(vec3(rd.x, 0.02, rd.z))).rgb;
    far = twFar(far, fd, twC2, twT2, hz, rd);
    far = twFar(far, fd, twC, twT, hz, rd);
    // @end
    res = vec4(res.rgb + (1.0 - res.a) * far.rgb, res.a + (1.0 - res.a) * far.a);
  }
  // A distant discharge shows through a small bank, not the foreground mist.
  if (uMode < 1.5 && camH <= 0.0) {
    for (int k = 0; k < 4; k++) {
      // @seg pit
      if (camH <= ${PIT_TOP.toFixed(1)} && camH > -470.0) break;
      // @end
      vec4 fl = uFlash[k];
      if (fl.w <= 0.0) continue;
      vec3 delta = fl.xyz - ro;
      float km = length(delta);
      if (km < 14.0 || km > 55.0) continue;
      float angle = max(0.0,1.0-dot(rd,delta/km));
      float bank = exp(-angle*km*km/18.0);
      float scatter = min(res.a,1.0)*smoothstep(14.0,20.0,km)*exp(-km/38.0);
      res.rgb += FLASH_C * fl.w * bank * scatter * 0.34;
    }
  }
  // @seg last
  // Let the last tatters of the ceiling recede into darkness.
  if (camH < -499.0) res = mix(res,vec4(0.00065,0.00025,0.001,1.0),smoothstep(499.0,505.0,-camH));
  // @end
  o = res;
  oD = vec4(hitD,through);
}`;

// The march in four zone programs, so each links fast and the others link in the background.
// Each zone holds its layers and the ones the eye sees from it: the deck above, the deck below.
export const ZONES = {
  // Over the top deck only the deck shows: its cover is whole (Tom, 2026-11-24).
  tops: { lo: -2, hi: 42, segs: ['ammonia', 'orbit'] },
  top: { lo: WATER_BASE, hi: 42, segs: ['ammonia', 'upper', 'brown', 'mushball', 'water'] },
  mid: { lo: -262, hi: 22, segs: ['ammonia', 'upper', 'brown', 'mushball', 'water', 'shelves', 'veil', 'nave', 'indigo'] },
  deep: { lo: -505, hi: -140, segs: ['veil', 'nave', 'indigo', 'pit', 'last'] },
};
export type Zone = keyof typeof ZONES;
/** The zone the eye at altitude h needs. */
// Include the pit before the window tips into Indigo.
export const zoneFor = (h: number): Zone => (h > 12 ? 'tops' : h > -20 ? 'top' : h > -218 ? 'mid' : 'deep');
/** The march source for one zone: the segments it holds and its height range. */
export function marchFS(zone: Zone) {
  const z = ZONES[zone];
  return MARCH_SRC
    .replace(/[ ]*\/\/ @seg (\w+)\n([\s\S]*?)[ ]*\/\/ @end\n/g, (m, name, body) => (z.segs.includes(name) ? body : ''))
    .replace('const float ZLO = 0.0, ZHI = 0.0;', `const float ZLO = ${z.lo.toFixed(1)}, ZHI = ${z.hi.toFixed(1)};`);
}

