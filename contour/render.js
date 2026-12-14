// Contour map renderer: raw WebGL2, one full-screen program.
// The height grid is sampled as a smooth B-spline surface.
// Tints, hill shading, contour lines, water and labels' gaps follow in one pass.
import { program, linked, TRI_VS } from '../shared/gl.js';
import { N, CELL, STEP, INDEX, H_MIN, H_MAX, PATCH, EGG_LON0, EGG_LAT0, eggRelief } from './terrain.js?v=20261213i';

export const MAX_LABELS = 40;

// Map colourings. The shader reads these lists; the legend reads them too.
// Colours are gamma sRGB. Change a list here and both follow.
// Bathymetric: the sea's colour at the centre of each 50 m band.
export const BATHY_SHALLOW = [0.9, 0.96, 0.99];
export const BATHY_STOPS = [
  [25, [0.8, 0.9, 0.96]], [75, [0.62, 0.79, 0.91]], [125, [0.45, 0.67, 0.85]], [225, [0.28, 0.5, 0.74]], [425, [0.12, 0.27, 0.48]],
];
export const BATHY_LAND = [0.93, 0.89, 0.78];
// Slope: pale green, yellow-green, yellow, orange, red, purple. Edges at 5, 15, 25, 35, 45 degrees.
export const SLOPE_COLS = [[0.78, 0.9, 0.7], [0.66, 0.82, 0.36], [0.97, 0.9, 0.35], [0.96, 0.62, 0.22], [0.84, 0.22, 0.18], [0.52, 0.24, 0.58]];
// Geology: alluvium, sandstone, limestone, shale, marl, granite.
export const GEO_COLS = [[0.95, 0.91, 0.68], [0.66, 0.78, 0.6], [0.62, 0.76, 0.86], [0.9, 0.72, 0.74], [0.84, 0.67, 0.36], [0.7, 0.35, 0.28]];
// The sea colour at a depth in metres, as the shader makes it.
export function bathyAt(d) {
  if (d < 10) return BATHY_SHALLOW;
  const c = (Math.floor(d / 50) + 0.5) * 50, S = BATHY_STOPS;
  if (c <= S[0][0]) return S[0][1];
  for (let i = 1; i < S.length; i++) {
    if (c <= S[i][0]) { const f = (c - S[i - 1][0]) / (S[i][0] - S[i - 1][0]); return S[i][1].map((v, k) => S[i - 1][1][k] + (v - S[i - 1][1][k]) * f); }
  }
  return S[S.length - 1][1];
}
const v3 = c => `vec3(${c.map(x => x.toFixed(3)).join(', ')})`;
const arr3 = l => `vec3[${l.length}](${l.map(v3).join(', ')})`;

// The parts both programs share: tints, map colours, lines and the view.
const COMMON = `
uniform sampler2D uLut;
uniform vec2 uOrg;
uniform float uPx, uDpr;
uniform int uMode;
// The view: the crossfade from globe (0) to flat map (1), the globe's disc and the turn.
// uFlat is 1 when the turn is zero: the sheet's grid is the stage's grid.
uniform float uWarp, uFlat;
uniform vec3 uOrtho;
uniform mat3 uRot;
const float NN = ${N}.0;
const float CELLM = ${CELL}.0;
const float STEPM = ${STEP}.0;
const float INDEXM = ${INDEX}.0;
const float HMIN = ${H_MIN}.0, HMAX = ${H_MAX}.0;
// The sheet's half-width on the globe, in radians.
const float PATCH = ${PATCH};
float hash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// The tint table holds gamma sRGB, so the dark sea does not band.
// Row 0 is the land, 0 to HMAX; row 1 is the sea, HMIN to 0.
vec3 tint(float h) {
  vec2 uv = h >= 0.0 ? vec2(h / HMAX, 0.25) : vec2(h / HMIN, 0.75);
  return pow(texture(uLut, vec2(uv.x * 255.0 / 256.0 + 0.5 / 256.0, uv.y)).rgb, vec3(2.2));
}
// Map colour tables. They match BATHY_*, SLOPE_COLS and GEO_COLS in render.js.
const vec3 BATHY_C[${BATHY_STOPS.length}] = ${arr3(BATHY_STOPS.map(s => s[1]))};
const float BATHY_D[${BATHY_STOPS.length}] = float[${BATHY_STOPS.length}](${BATHY_STOPS.map(s => s[0].toFixed(1)).join(', ')});
const vec3 SLOPE_C[6] = ${arr3(SLOPE_COLS)};
const vec3 GEO_C[6] = ${arr3(GEO_COLS)};
vec3 gam(vec3 c) { return pow(c, vec3(2.2)); }
// Sea colour in bathymetric mode: flat bands, 50 m each.
vec3 bathyCol(float d) {
  if (d < 10.0) return gam(${v3(BATHY_SHALLOW)});
  float c = (floor(d / 50.0) + 0.5) * 50.0;
  vec3 r = BATHY_C[0];
  for (int i = 1; i < ${BATHY_STOPS.length}; i++) {
    r = mix(r, BATHY_C[i], clamp((c - BATHY_D[i - 1]) / (BATHY_D[i] - BATHY_D[i - 1]), 0.0, 1.0));
  }
  return gam(r);
}
// Distance in pixels to the nearest line of a spacing, and the line spacing in pixels.
float lineA(float h, float spacing, float gpx, float halfW) {
  float d = abs(fract(h / spacing + 0.5) - 0.5) * spacing / max(gpx, 1e-5);
  return 1.0 - smoothstep(halfW - 0.6, halfW + 0.6, d);
}

// The sea's colour at a depth, before foam and lines.
vec3 seaBase(float depth, vec2 px) {
  vec3 sea = uMode == 1 ? bathyCol(max(depth, 0.01)) : tint(-max(depth, 0.01));
  // The slope map greys the sea by half.
  if (uMode == 2) sea = mix(vec3(dot(sea, vec3(0.2126, 0.7152, 0.0722))), sea, 0.5);
  // A soft swell of light on the water, fixed in place.
  return sea * (0.96 + 0.06 * vnoise(px / uDpr * 0.05 + 3.0));
}
// The direction of a sheet cell in the sheet's frame, and the cell of a direction.
vec3 dirOfCell(vec2 c) {
  float lon = ((c.x + 0.5) / NN * 2.0 - 1.0) * PATCH, lat = -((c.y + 0.5) / NN * 2.0 - 1.0) * PATCH;
  return vec3(cos(lat) * sin(lon), sin(lat), cos(lat) * cos(lon));
}
vec2 cellOfDir(vec3 d) {
  float lon = atan(d.x, d.z), lat = asin(clamp(d.y, -1.0, 1.0));
  return vec2((lon / PATCH * 0.5 + 0.5) * NN - 0.5, (-lat / PATCH * 0.5 + 0.5) * NN - 0.5);
}
// The stage's dark edge.
float vig(vec2 v) { return 1.0 - 0.55 * pow(clamp(dot(v * vec2(1.05, 1.2), v * vec2(1.05, 1.2)) * 1.9, 0.0, 1.0), 1.6); }
`;

const SHEET = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uH, uW, uL, uLava;
uniform vec2 uRes;
uniform float uFrame, uRelief, uSea;
uniform vec4 uLabA[${MAX_LABELS}];
uniform vec4 uLabB[${MAX_LABELS}];
uniform int uLabN;
// The new path: the sheet lies over the globe and melts into it at its edge.
// uSheetA: its cover; uFeather: the melt in cells; the old box keeps its cells while a new sheet fades in.
uniform float uNew, uSheetA, uFeather, uKeep, uPatchA;
uniform vec4 uOldBox;
${COMMON}
// A value-noise fbm of three octaves, 0 to 1.
float fbm3(vec2 p) {
  return (vnoise(p) * 0.5 + vnoise(p * 2.0 + 5.3) * 0.25 + vnoise(p * 4.0 + 11.7) * 0.125) / 0.875;
}
// Land colour before shading, by map mode. g is metres per cell.
vec3 landColour(float h, vec2 g, vec2 cell) {
  // Dry ground below zero keeps the lowland tint, a shade darker.
  if (uMode == 0) return tint(max(h, 0.0)) * (1.0 - 0.18 * smoothstep(0.0, -60.0, h));
  if (uMode == 1) return gam(${v3(BATHY_LAND)});
  float sl = length(g) / CELLM;
  if (uMode == 2) {
    float a = degrees(atan(sl));
    vec3 c = SLOPE_C[0];
    for (int i = 0; i < 5; i++) c = mix(c, SLOPE_C[i + 1], smoothstep(5.0 + 10.0 * float(i) - 0.5, 5.0 + 10.0 * float(i) + 0.5, a));
    return gam(c);
  }
  // Geology: bands of a warped height, cycling through six units.
  float u = h + 140.0 * fbm3(cell / 90.0 + vec2(17.3, 41.7));
  float unit = floor(u / 260.0);
  // Bands cycle the five rocks; alluvium only lies on low flats.
  vec3 c = GEO_C[1 + int(mod(unit, 5.0))];
  // Low, flat ground is alluvium.
  float allu = (1.0 - smoothstep(20.0, 40.0, h)) * (1.0 - smoothstep(0.05, 0.09, sl));
  c = mix(c, GEO_C[0], allu);
  // A boundary line about one pixel wide.
  float w = max(fwidth(u), 1e-3);
  float bd = abs(fract(u / 260.0 + 0.5) - 0.5) * 260.0;
  float ln = (1.0 - smoothstep(0.5 * uDpr * w, 1.3 * uDpr * w, bd)) * (1.0 - allu);
  return gam(mix(c, vec3(0.28, 0.24, 0.2), ln * 0.8));
}
// The land before water: map colour, bare sea floor, hill shade and paper grain.
// It returns the land and gives the shade sh and the fibre fib.
vec3 landLook(float h, vec2 g, vec2 p, vec2 px, float relief, out float sh, out float fib) {
  // Shading uses a raised relief, so low hills still read.
  vec3 n = normalize(vec3(-g * relief / CELLM, 1.0));
  vec3 L = normalize(vec3(-0.62, -0.78, 0.9));
  float flat_ = L.z;
  sh = dot(n, L) - flat_;
  vec3 land = landColour(h, g, p);
  // Bare sea floor: damp grey-brown, darker with depth, with a faint fixed salt speckle.
  float bedA = (1.0 - smoothstep(-6.0, 0.0, h)) * (uMode == 2 ? 0.0 : 1.0);
  if (bedA > 0.0) {
    float deep = 1.0 - smoothstep(-400.0, 0.0, h);
    vec3 bed = pow(vec3(0.34, 0.30, 0.27), vec3(2.2)) * (1.0 - 0.3 * deep) * (0.92 + 0.16 * fbm3(p / 5.0));
    float salt = step(0.92, hash(floor(p * 3.0))) * (0.5 + 0.5 * vnoise(p / 7.0));
    bed = mix(bed, pow(vec3(0.88, 0.87, 0.82), vec3(2.2)), salt * 0.2);
    land = mix(land, bed, bedA);
  }
  // Shade falls cool blue-grey; lit slopes take a warm cream.
  vec3 shadeC = vec3(0.16, 0.19, 0.27);
  float dark = clamp(-sh * 1.25, 0.0, 0.85);
  float lit = clamp(sh * 1.4, 0.0, 0.6);
  // High ground takes more contrast, as in Swiss relief.
  float alt = clamp(h / 1400.0, 0.0, 1.0);
  dark *= 0.8 + 0.45 * alt;
  // Bathymetric and slope maps take half the hill shade.
  float shk = (uMode == 1 || uMode == 2) ? 0.5 : 1.0;
  dark *= shk; lit *= shk;
  land = mix(land, land * shadeC * 2.2, dark);
  land += vec3(0.26, 0.21, 0.12) * lit * (0.6 + 0.6 * alt);
  // Paper grain: fibres and a little tooth.
  fib = vnoise(px / uDpr * vec2(0.9, 0.22)) * 0.6 + vnoise(px / uDpr * 0.45) * 0.4;
  land *= 0.97 + 0.05 * fib;
  return land;
}
// A cubic B-spline sample from four bilinear reads.
// p is in cells; cell i has its centre at p = i.
float bsp(vec2 p) {
  vec2 i = floor(p), f = p - i;
  vec2 f2 = f * f, f3 = f2 * f;
  vec2 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0;
  vec2 w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
  vec2 w2 = (1.0 + 3.0 * f + 3.0 * f2 - 3.0 * f3) / 6.0;
  vec2 w3 = f3 / 6.0;
  vec2 g0 = w0 + w1, g1 = w2 + w3;
  vec2 h0 = (i - 1.0 + w1 / g0 + 0.5) / NN;
  vec2 h1 = (i + 1.0 + w3 / g1 + 0.5) / NN;
  float a = texture(uH, vec2(h0.x, h0.y)).r, b = texture(uH, vec2(h1.x, h0.y)).r;
  float c = texture(uH, vec2(h0.x, h1.y)).r, d = texture(uH, vec2(h1.x, h1.y)).r;
  return g0.y * (g0.x * a + g1.x * b) + g1.y * (g0.x * c + g1.x * d);
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 p = uOrg + px * uPx;
  // Through a turn, the cell comes from the grid cell's direction.
  if (uNew > 0.5 && uFlat < 0.5) p = cellOfDir(uRot * dirOfCell(p));
  float h = bsp(p);
  // The gradient in metres per cell.
  const float E = 0.5;
  vec2 g = vec2(bsp(p + vec2(E, 0.0)) - bsp(p - vec2(E, 0.0)), bsp(p + vec2(0.0, E)) - bsp(p - vec2(0.0, E))) / (2.0 * E);
  // Metres per device pixel, for line widths.
  float gpx = length(g) * uPx;
  float wetS = texture(uW, (p + 0.5) / NN).r;
  vec2 v = vUv - 0.5;

  /* land: tint and hill shade */
  float sh, fib;
  vec3 land = landLook(h, g, p, px, uRelief, sh, fib);

  /* water: the sea and the lakes */
  // Pixels from the coast, by the first-order distance (h - sea) / |grad h|.
  float coastPx = (h - uSea) / max(gpx, 1e-5);
  float landA = smoothstep(-0.75, 0.75, coastPx / uDpr);
  float wetA = smoothstep(0.08, 0.3, wetS);
  float seaA = wetA * (1.0 - landA);
  // A lake: its level over each cell and the pale edge of rising water.
  vec2 lk = texture(uL, (p + 0.5) / NN).rg;
  float near = step(-5000.0, lk.r);
  float dL = lk.r - h;
  float shorePx = dL / max(gpx, 1e-5);
  float lakeA = near * smoothstep(-0.75, 0.75, shorePx / uDpr);
  float isLake = step(seaA, lakeA);
  float waterA = max(seaA, lakeA);
  // Depth under the surface, and CSS pixels out from the shore.
  float depth = mix(uSea - h, dL, isLake);
  float dist = mix(-coastPx, shorePx, isLake) / uDpr;
  vec3 sea = seaBase(depth, px);
  float grain = 0.55 + 0.45 * vnoise(px / uDpr * 0.35);
  // The new sea: a pale front that clears as it settles.
  float fresh = (1.0 - smoothstep(0.35, 1.0, wetS)) * (1.0 - isLake);
  // A rising lake: a pale band at its shore and a lighter skin of new water.
  float rise = lk.g * isLake;
  float edge = rise * (1.0 - smoothstep(0.5, 6.0, dist)) * (0.6 + 0.4 * vnoise(px / uDpr * 0.6 + uFrame * 0.07));
  float foam = max(fresh * grain, edge);
  sea = mix(sea, vec3(0.8, 0.91, 0.96), clamp(foam * 0.75 + rise * 0.12, 0.0, 0.8));

  vec3 col = mix(land, sea, waterA);

  /* label gaps */
  float gap = 0.0;
  for (int i = 0; i < ${MAX_LABELS}; i++) {
    if (i >= uLabN) break;
    vec4 A = uLabA[i], B = uLabB[i];
    vec2 d = px - A.xy;
    vec2 q = vec2(dot(d, A.zw), dot(d, vec2(-A.w, A.z)));
    vec2 e = abs(q) - B.xy;
    float inside = 1.0 - smoothstep(-1.0, 1.0, max(e.x, e.y));
    gap = max(gap, inside * B.z);
  }
  float keep = 1.0 - gap;

  /* contour lines on land */
  float dens = INDEXM / STEPM;
  float spacingPx = STEPM / max(gpx, 1e-5);
  float thin = lineA(h, STEPM, gpx, 0.42 * uDpr) * smoothstep(2.0 * uDpr, 4.2 * uDpr, spacingPx);
  float idx = lineA(h, INDEXM, gpx, 0.8 * uDpr);
  vec3 brown = vec3(0.34, 0.16, 0.06);
  float onLand = 1.0 - waterA;
  float la = max(thin * 0.62, idx * 0.9) * onLand * keep * (uMode == 1 ? 0.6 : 1.0);
  col = mix(col, brown * (0.75 + 0.25 * fib), la);

  /* lines in the water */
  vec3 blue = vec3(0.04, 0.2, 0.42);
  // Depth lines every 50 m, faint.
  float depthL = lineA(depth, 50.0, gpx, 0.4 * uDpr) * smoothstep(2.5 * uDpr, 5.0 * uDpr, 50.0 / max(gpx, 1e-5));
  // Water-lines follow the shore at growing gaps, as on old survey sheets.
  float wl = 0.0;
  wl = max(wl, (1.0 - smoothstep(0.35, 0.95, abs(dist - 3.6))) * 0.55);
  wl = max(wl, (1.0 - smoothstep(0.35, 0.95, abs(dist - 8.2))) * 0.36);
  wl = max(wl, (1.0 - smoothstep(0.35, 0.95, abs(dist - 14.5))) * 0.2);
  // The first-order distance holds only near a clear slope.
  wl *= smoothstep(0.0, 0.004, gpx / max(depth, 1.0)) * step(dist, 18.0);
  float sa = max(depthL * (uMode == 1 ? 0.64 : 0.32), wl) * waterA * keep * (1.0 - foam * 0.8);
  col = mix(col, blue, sa);
  // The shore: a dark blue line where the water meets the land.
  float seaLine = (1.0 - smoothstep(0.55 * uDpr - 0.6, 0.55 * uDpr + 0.6, abs(coastPx))) * wetA;
  float lakeLine = (1.0 - smoothstep(0.55 * uDpr - 0.6, 0.55 * uDpr + 0.6, abs(shorePx))) * near;
  col = mix(col, blue * 0.8, max(seaLine, lakeLine) * 0.92);

  /* lava: molten rock glows; a cooling crust darkens; cracks keep a glow */
  // Four reads half a cell apart round the edge off the grid.
  vec2 lv = 0.25 * (texture(uLava, (p + vec2(0.0, 0.5)) / NN).rg + texture(uLava, (p + vec2(1.0, 0.5)) / NN).rg
    + texture(uLava, (p + vec2(0.5, 0.0)) / NN).rg + texture(uLava, (p + vec2(0.5, 1.0)) / NN).rg);
  float lavaA = smoothstep(0.1, 0.9, lv.x);
  if (lavaA > 0.0) {
    float heat = clamp(lv.y, 0.0, 1.0);
    // Cracks: thin valleys of a noise field fixed to the ground.
    float cn = abs(vnoise(p * 0.2) - 0.5) + 0.25 * abs(vnoise(p * 0.55 + 7.0) - 0.5);
    float cw = 0.012 + 1.3 * fwidth(cn);
    float crack = 1.0 - smoothstep(cw, cw + 0.05, cn);
    // A slow pulse in the cracks while the loop runs.
    float pulse = 0.85 + 0.15 * sin(uFrame * 0.06 + vnoise(p * 0.7) * 9.0);
    vec3 molten = mix(vec3(0.95, 0.16, 0.01), vec3(1.0, 0.72, 0.18), smoothstep(0.7, 1.0, heat));
    vec3 crust = vec3(0.045, 0.035, 0.03) * (1.0 + 0.6 * sh);
    // A crust forms soon; only fresh melt by the vent stays open.
    float skin = smoothstep(0.985, 0.8, heat);
    vec3 lc = mix(molten, crust, skin * (1.0 - crack * heat * pulse));
    col = mix(col, lc, lavaA);
  }

  /* the new path: no paper; the sheet melts into the globe under it */
  if (uNew > 0.5) {
    // The melt runs over the last cells to the edge, along a ragged line.
    vec2 ed = min(p + 0.5, NN - 0.5 - p);
    float dE = min(ed.x, ed.y) + uFeather * 0.35 * (vnoise(p / 23.0) - 0.5);
    float a = smoothstep(0.0, uFeather, dE) * uSheetA;
    // A new sheet fades in; the cells it shares with the old sheet may stay.
    vec2 ob = min(p - uOldBox.xy, uOldBox.zw - p);
    a *= mix(uKeep * smoothstep(0.0, 6.0, min(ob.x, ob.y)), 1.0, uPatchA);
    col *= mix(1.0, vig(v), uWarp);
    col = pow(max(col, 0.0), vec3(1.0 / 2.2));
    col += (hash(gl_FragCoord.xy + uFrame * 7.1) - 0.5) * 0.008;
    o = vec4(col, a);
    return;
  }

  /* outside the sheet: desk paper, a 1.5 px brown border and a thin frame 4 px out */
  vec2 oc = max(vec2(-0.5) - p, p - vec2(NN - 0.5));
  float outPx = max(oc.x, oc.y) / uPx;
  float outA = smoothstep(-0.5, 0.5, outPx);
  if (outA > 0.0) {
    vec3 paper = pow(vec3(0.93, 0.9, 0.83), vec3(2.2)) * (0.985 + 0.03 * fib);
    vec3 ink = pow(vec3(96.0, 52.0, 24.0) / 255.0, vec3(2.2));
    float l1 = 1.0 - smoothstep(1.5 * uDpr - 0.5, 1.5 * uDpr + 0.5, outPx);
    float l2 = 1.0 - smoothstep(0.35 * uDpr, 0.35 * uDpr + 1.2, abs(outPx - 5.9 * uDpr));
    paper = mix(paper, ink, max(l1, l2 * 0.75));
    col = mix(col, paper, outA);
  }

  /* the sheet's edge falls into the dark stage */
  col *= vig(v);
  col = pow(max(col, 0.0), vec3(1.0 / 2.2));
  col += (hash(gl_FragCoord.xy + uFrame * 7.1) - 0.5) * 0.008;
  o = vec4(col, 1.0);
}`;

// The identity turn, for a globe with no world frame.
const IDENT3 = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
// The egg's globe: the sheet seen as one patch of a whole planet, drawn over the sheet.
// It is the old pass, unchanged; it links only when the egg shows.
const GLOBE_EGG = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uH, uLut, uMask;
uniform vec2 uRes, uCen, uOff;
uniform float uR, uA, uSea, uDpr, uEgg, uFrom, uPatchA;
uniform mat3 uRot, uWorld;
const float NN = ${N}.0;
const float HMIN = ${H_MIN}.0, HMAX = ${H_MAX}.0;
// The sheet's half-width on the globe, in radians.
const float PATCH = ${PATCH};
float hash3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vnoise3(vec3 p) {
  vec3 i = floor(p), f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y);
  float b = mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y);
  return mix(a, b, f.z);
}
float fbm(vec3 p) {
  float s = 0.0, a = 0.5;
  for (int k = 0; k < 5; k++) { s += a * vnoise3(p); p = p * 2.03 + 1.7; a *= 0.5; }
  return s;
}
vec3 tint(float h) {
  vec2 uv = h >= 0.0 ? vec2(h / HMAX, 0.25) : vec2(h / HMIN, 0.75);
  return pow(texture(uLut, vec2(uv.x * 255.0 / 256.0 + 0.5 / 256.0, uv.y)).rgb, vec3(2.2));
}
// Far lands of the Strangereal egg, read from the land mask.
float eggFar(vec3 d, float lon, float lat) {
  float wl = lon + uOff.x, wt = clamp(lat + uOff.y, -1.3962634, 1.3962634);
  // R holds the land, G the world relief in metres.
  float h = texture(uMask, vec2(fract(wl / 6.2831853 + 0.5), (1.3962634 - wt) / 2.7925268)).g;
  // Crags roughen the high ground; fine grain roughens the coast.
  return h + (fbm(d * 40.0) - 0.47) * (15.0 + 380.0 * smoothstep(200.0, 1100.0, h));
}
// Height at a direction on the planet, in metres.
float heightAt(vec3 d) {
  float lon = atan(d.x, d.z), lat = asin(clamp(d.y, -1.0, 1.0));
  vec2 uv = vec2(lon, -lat) / PATCH;
  float m = max(abs(uv.x), abs(uv.y));
  // Far lands: low continents from noise, kept off the sheet's own sea.
  // The world turn moves the far lands; the sheet's own frame stays put.
  vec3 W = uWorld * d;
  float far = (fbm(W * 2.1 + 4.0) - 0.56) * 3600.0;
  if (uEgg > 0.5) far = eggFar(d, lon, lat);
  else if (uFrom < 0.5) far = mix(min(far, -380.0 + 80.0 * fbm(W * 6.0)), far, smoothstep(1.15, 1.9, m));
  if (m > 1.05) return far;
  float hs = texture(uH, clamp(uv * 0.5 + 0.5, 0.0, 1.0)).r;
  // A new sheet fades in over the planet's own height.
  if (uEgg < 0.5) hs = mix(far, hs, uPatchA);
  // The sheet's edge melts into the sea along a ragged line.
  float edge = 0.86 + 0.12 * (vnoise3(d * 14.0) - 0.5);
  return mix(hs, (uEgg > 0.5 || uFrom > 0.5) ? far : min(far, -300.0), smoothstep(edge, 1.02, m));
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 q = (px - uCen) / uR;
  float r = length(q);
  // The desk: warm paper and a soft shadow under the globe.
  vec3 paper = pow(vec3(0.93, 0.9, 0.83), vec3(2.2));
  float shadow = smoothstep(1.35, 0.85, length(q - vec2(0.07, 0.1)));
  vec3 col = paper * (1.0 - 0.28 * shadow);
  // A thin sky glow just past the limb.
  col = mix(col, pow(vec3(0.62, 0.78, 0.95), vec3(2.2)), smoothstep(1.06, 1.0, r) * 0.55);
  if (r < 1.0) {
    vec3 n = vec3(q.x, -q.y, sqrt(1.0 - r * r));
    vec3 d = uRot * n;
    float h = heightAt(d);
    // Relief: two more reads along the surface give the slope.
    vec3 t1 = normalize(cross(vec3(0.0, 1.0, 0.0), d) + vec3(1e-4, 0.0, 0.0)), t2 = cross(d, t1);
    const float E = 0.004;
    float gx = heightAt(normalize(d + t1 * E)) - h, gy = heightAt(normalize(d + t2 * E)) - h;
    vec3 nn = normalize(n - (transpose(uRot) * (t1 * gx + t2 * gy)) * (h > uSea ? 0.00022 : 0.0) / E);
    vec3 L = normalize(vec3(-0.55, 0.55, 0.65));
    float dif = max(dot(nn, L), 0.0);
    vec3 c = h > uSea ? tint(h) : tint(min(h - uSea, -0.02));
    c *= 0.22 + 0.9 * dif;
    // The sea takes a soft glint from the sun.
    if (h <= uSea) c += vec3(0.5, 0.55, 0.6) * pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 60.0) * 0.18;
    // Air thickens toward the limb.
    c = mix(c, pow(vec3(0.6, 0.76, 0.95), vec3(2.2)), pow(1.0 - n.z, 2.5) * 0.55);
    float aa = smoothstep(1.0, 1.0 - 1.5 * uDpr / uR, r);
    col = mix(col, c, aa);
  }
  o = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)), uA);
}
`;
// The globe off the egg: it lies under the sheet at every zoom.
// It samples the baked planet grid and runs no noise loops, so it links fast.
const GLOBE = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uH, uPlanet;
uniform vec2 uRes;
uniform float uSea, uFrom, uPatchA;
uniform mat3 uWorld;
// uCover says the sheet hides its inner part.
// uPlanetOn says the baked planet grid has landed.
uniform float uRelief, uCover, uFeather, uPlanetOn;
// The globe image's own turn; uRot is the flat image's turn.
uniform mat3 uGRot;
${COMMON}
float hash3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vnoise3(vec3 p) {
  vec3 i = floor(p), f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y);
  float b = mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y);
  return mix(a, b, f.z);
}
// The new path's height: the planet from its baked grid, no noise per pixel.
// The grid wraps in longitude; the poles clamp. Until it lands the planet is open sea.
float heightN(vec3 d) {
  float lon = atan(d.x, d.z), lat = asin(clamp(d.y, -1.0, 1.0));
  vec2 uv = vec2(lon, -lat) / PATCH;
  float m = max(abs(uv.x), abs(uv.y));
  vec3 W = uWorld * d;
  vec2 pg = vec2(atan(W.x, W.z) / 6.2831853 + 0.5, 0.5 - asin(clamp(W.y, -1.0, 1.0)) / 3.1415927);
  float far = uPlanetOn > 0.5 ? texture(uPlanet, pg).r : -300.0;
  // Round a sheet not cut from the planet, the far lands keep off its sea.
  if (uFrom < 0.5) far = mix(min(far, -380.0 + 40.0 * sin(dot(W, vec3(23.0, 17.0, 31.0)))), far, smoothstep(1.15, 1.9, m));
  if (m > 1.05) return far;
  float hs = mix(far, texture(uH, clamp(uv * 0.5 + 0.5, 0.0, 1.0)).r, uPatchA);
  // The sheet's edge melts into the planet along a ragged line.
  float edge = 0.86 + 0.12 * (vnoise3(d * 14.0) - 0.5);
  return mix(hs, uFrom > 0.5 ? far : min(far, -300.0), smoothstep(edge, 1.02, m));
}
// The map's look at low cost: the colour for the map mode, hill shade, contour and shore lines.
vec3 mapLook(float h, vec2 g, float gpx, vec2 px) {
  float sl = length(g) / CELLM;
  vec3 land;
  if (uMode == 1) land = gam(${v3(BATHY_LAND)});
  else if (uMode == 2) {
    float a = degrees(atan(sl));
    vec3 c = SLOPE_C[0];
    for (int i = 0; i < 5; i++) c = mix(c, SLOPE_C[i + 1], smoothstep(4.5 + 10.0 * float(i), 5.5 + 10.0 * float(i), a));
    land = gam(c);
  } else if (uMode == 3) land = gam(GEO_C[1 + int(mod(floor(h / 260.0), 5.0))]);
  else land = tint(max(h, 0.0));
  // The sheet's light and hill shade.
  vec3 n = normalize(vec3(-g * uRelief / CELLM, 1.0)), L = normalize(vec3(-0.62, -0.78, 0.9));
  float sh = dot(n, L) - L.z, alt = clamp(h / 1400.0, 0.0, 1.0), shk = (uMode == 1 || uMode == 2) ? 0.5 : 1.0;
  float dark = clamp(-sh * 1.25, 0.0, 0.85) * (0.8 + 0.45 * alt) * shk, lit = clamp(sh * 1.4, 0.0, 0.6) * shk;
  land = mix(land, land * vec3(0.16, 0.19, 0.27) * 2.2, dark);
  land += vec3(0.26, 0.21, 0.12) * lit * (0.6 + 0.6 * alt);
  float depth = uSea - h, coastPx = (h - uSea) / max(gpx, 1e-5);
  float waterA = 1.0 - smoothstep(-0.75, 0.75, coastPx / uDpr);
  vec3 col = mix(land, seaBase(depth, px), waterA);
  float spacingPx = STEPM / max(gpx, 1e-5);
  float thin = lineA(h, STEPM, gpx, 0.42 * uDpr) * smoothstep(2.0 * uDpr, 4.2 * uDpr, spacingPx);
  float idx = lineA(h, INDEXM, gpx, 0.8 * uDpr);
  col = mix(col, vec3(0.34, 0.16, 0.06), max(thin * 0.62, idx * 0.9) * (1.0 - waterA) * (uMode == 1 ? 0.6 : 1.0));
  float seaLine = 1.0 - smoothstep(0.55 * uDpr - 0.6, 0.55 * uDpr + 0.6, abs(coastPx));
  return mix(col, vec3(0.04, 0.2, 0.42) * 0.8, seaLine * 0.92);
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec3 flatC = vec3(0.0), globeC = vec3(0.0);
  // The flat image: the sheet's grid, turned, in the map's look.
  if (uWarp > 0.0) {
    vec2 gc = uOrg + px * uPx;
    vec3 e = dirOfCell(gc), d = uRot * e;
    vec2 cell = uFlat > 0.5 ? gc : cellOfDir(d);
    // The sheet hides its inner part; the globe does no work there.
    vec2 ed = min(cell + 0.5, NN - 0.5 - cell);
    if (uCover > 0.5 && min(ed.x, ed.y) > uFeather * 1.25) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }
    float h = heightN(d);
    // Two more reads along the grid's east and north give the slope.
    vec3 t1 = uRot * normalize(cross(vec3(0.0, 1.0, 0.0), e) + vec3(1e-4, 0.0, 0.0)), t2 = cross(d, t1);
    const float E = 0.004, CR = 2.0 * PATCH / NN;
    float gx = heightN(normalize(d + t1 * E)) - h, gy = heightN(normalize(d + t2 * E)) - h;
    // The slope in metres per cell, along the grid's axes.
    vec2 g = vec2(gx * sqrt(max(1.0 - e.y * e.y, 1e-6)), -gy) / E * CR;
    flatC = mapLook(h, g, length(g) * uPx, px);
  }
  // The globe image: a true orthographic sphere with its own tints and light.
  if (uWarp < 1.0) {
    vec2 q = (px - uOrtho.xy) / uOrtho.z;
    float r = length(q);
    // The desk: warm paper and a soft shadow under the globe.
    vec3 paper = pow(vec3(0.93, 0.9, 0.83), vec3(2.2));
    float shadow = smoothstep(1.35, 0.85, length(q - vec2(0.07, 0.1)));
    globeC = paper * (1.0 - 0.28 * shadow);
    // A thin sky glow just past the limb.
    globeC = mix(globeC, pow(vec3(0.62, 0.78, 0.95), vec3(2.2)), smoothstep(1.06, 1.0, r) * 0.55);
    float aa = smoothstep(1.0, 1.0 - 1.5 * uDpr / uOrtho.z, r);
    if (aa > 0.0) {
      vec3 n = vec3(q.x, -q.y, sqrt(max(1.0 - r * r, 0.0)));
      vec3 d = uGRot * n;
      float h = heightN(d);
      // Relief: two more reads along the surface give the slope.
      vec3 t1 = normalize(cross(vec3(0.0, 1.0, 0.0), d) + vec3(1e-4, 0.0, 0.0)), t2 = cross(d, t1);
      const float E = 0.004;
      float gx = heightN(normalize(d + t1 * E)) - h, gy = heightN(normalize(d + t2 * E)) - h;
      vec3 nn = normalize(n - (transpose(uGRot) * (t1 * gx + t2 * gy)) * (h > uSea ? 0.00022 : 0.0) / E);
      vec3 L = normalize(vec3(-0.55, 0.55, 0.65));
      float dif = max(dot(nn, L), 0.0);
      vec3 c = h > uSea ? tint(h) : tint(min(h - uSea, -0.02));
      c *= 0.22 + 0.9 * dif;
      // The sea takes a soft glint from the sun.
      if (h <= uSea) c += vec3(0.5, 0.55, 0.6) * pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 60.0) * 0.18;
      // Air thickens toward the limb.
      c = mix(c, pow(vec3(0.6, 0.76, 0.95), vec3(2.2)), pow(1.0 - n.z, 2.5) * 0.55);
      globeC = mix(globeC, c, aa);
    }
  }
  // The two true images crossfade; neither bends.
  vec3 col = mix(globeC, flatC, uWarp);
  col *= mix(1.0, vig(gl_FragCoord.xy / uRes - 0.5), uWarp);
  o = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)), 1.0);
}
`;

export async function makeRenderer(gl) {
  const P = await linked(gl, { sheet: program(gl, TRI_VS, SHEET), globe: program(gl, TRI_VS, GLOBE) });
  // The egg's globe links on first need, so a normal load does not wait for it.
  let eggP = null;
  const needEgg = () => eggP ||= linked(gl, { egg: program(gl, TRI_VS, GLOBE_EGG) }).then(s => { P.egg = s.egg; });
  const vao = gl.createVertexArray();
  const tex = (fmt, w, h, filt) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filt], [gl.TEXTURE_MAG_FILTER, filt], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  // Heights as half floats: filterable on every WebGL2 device.
  const hTex = tex(gl.R16F, N, N, gl.LINEAR);
  const wTex = tex(gl.R8, N, N, gl.LINEAR);
  const lutTex = tex(gl.RGBA8, 256, 2, gl.LINEAR);
  // The Strangereal land mask; it wraps in longitude.
  let mTex = null;
  // Lakes: the level and the rising edge, as half floats.
  const lTex = tex(gl.RG16F, N, N, gl.LINEAR);
  // The planet's baked heights, as half floats; it wraps in longitude.
  let pTex = null, pW = 0, pH = 0;
  // Lava: thickness in metres and heat, as half floats.
  const vTex = tex(gl.RG16F, N, N, gl.LINEAR);
  const vhalf = new Uint16Array(N * N * 2);
  const lhalf = new Uint16Array(N * N * 2);
  const half = new Uint16Array(N * N);
  // Float to half float, round to nearest.
  const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
  const toHalf = v => {
    f32[0] = v;
    const x = u32[0], s = (x >>> 16) & 0x8000;
    let e = ((x >>> 23) & 0xff) - 112, m = x & 0x7fffff;
    if (e <= 0) return s;
    if (e >= 31) return s | 0x7c00;
    m += 0x1000;
    if (m & 0x800000) { m = 0; e++; }
    return s | (e << 10) | (m >>> 13);
  };

  let W = 2, H = 2;
  // The view's uniforms, the same in both programs.
  // view: org and px as for the sheet, the crossfade, flat, ortho [x, y, r] in device pixels, rot, feather, mode, relief.
  function setView(p, v) {
    gl.uniform2f(p.u.uOrg, v.org[0], v.org[1]);
    gl.uniform1f(p.u.uPx, v.px);
    gl.uniform1f(p.u.uWarp, v.warp);
    gl.uniform1f(p.u.uFlat, v.flat ? 1 : 0);
    gl.uniform3f(p.u.uOrtho, v.ortho[0], v.ortho[1], v.ortho[2]);
    gl.uniformMatrix3fv(p.u.uRot, false, v.rot);
    gl.uniform1f(p.u.uFeather, v.feather);
    gl.uniform1i(p.u.uMode, v.mode);
    gl.uniform1f(p.u.uRelief, v.relief);
  }
  return {
    // Links the egg's globe; the promise ends when it is ready.
    needEgg,
    resize(w, h) { W = Math.max(2, w); H = Math.max(2, h); gl.canvas.width = W; gl.canvas.height = H; },
    // Uploads the box of heights that changed.
    upHeights(hs, box) {
      if (!box) return;
      const [x0, y0, x1, y1] = box, w = x1 - x0 + 1;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) half[y * N + x] = toHalf(hs[y * N + x]);
      gl.bindTexture(gl.TEXTURE_2D, hTex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, N);
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x0);
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y0);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, w, y1 - y0 + 1, gl.RED, gl.HALF_FLOAT, half);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    },
    // Uploads the box of lake levels that changed.
    upLakes(lv, fm, box) {
      if (!box) return;
      const [x0, y0, x1, y1] = box, w = x1 - x0 + 1;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = y * N + x; lhalf[2 * c] = toHalf(lv[c]); lhalf[2 * c + 1] = toHalf(fm[c]); }
      gl.bindTexture(gl.TEXTURE_2D, lTex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, N);
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x0);
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y0);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, w, y1 - y0 + 1, gl.RG, gl.HALF_FLOAT, lhalf);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    },
    // Uploads the box of lava that changed.
    upLava(th, q, box) {
      if (!box) return;
      const [x0, y0, x1, y1] = box, w = x1 - x0 + 1;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = y * N + x, t = th[c]; vhalf[2 * c] = toHalf(t); vhalf[2 * c + 1] = toHalf(t > 0 ? q[c] / t : 0); }
      gl.bindTexture(gl.TEXTURE_2D, vTex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, N);
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x0);
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y0);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, w, y1 - y0 + 1, gl.RG, gl.HALF_FLOAT, vhalf);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    },
    upWet(wet, box) {
      if (!box) return;
      const [x0, y0, x1, y1] = box;
      gl.bindTexture(gl.TEXTURE_2D, wTex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, N);
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x0);
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y0);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1, gl.RED, gl.UNSIGNED_BYTE, wet);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    },
    // The tints: two rows of 256 gamma sRGB colours, land then sea.
    setLut(rgb) {
      const d = new Uint8Array(512 * 4);
      for (let i = 0; i < 512; i++) for (let k = 0; k < 3; k++) d[i * 4 + k] = Math.round(Math.min(1, Math.max(0, rgb[i][k])) * 255);
      gl.bindTexture(gl.TEXTURE_2D, lutTex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 2, gl.RGBA, gl.UNSIGNED_BYTE, d);
    },
    // Uploads the planet's baked heights: W by H metres, row 0 at the north.
    // Half floats from the worker go up as they are.
    setPlanet(data, w, h) {
      if (!pTex || pW !== w || pH !== h) {
        if (pTex) gl.deleteTexture(pTex);
        pTex = tex(gl.R16F, w, h, gl.LINEAR); pW = w; pH = h;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      }
      let d = data;
      if (!(data instanceof Uint16Array)) { d = new Uint16Array(w * h); for (let i = 0; i < d.length; i++) d[i] = toHalf(data[i]); }
      gl.bindTexture(gl.TEXTURE_2D, pTex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RED, gl.HALF_FLOAT, d);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    },
    // Uploads whole rows j0 to j1 of the planet grid, as half floats.
    upPlanetRows(d, j0, j1) {
      if (!pTex) return;
      gl.bindTexture(gl.TEXTURE_2D, pTex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, j0, pW, j1 - j0 + 1, gl.RED, gl.HALF_FLOAT, d);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    },
    // Uploads the land mask and its relief once, as half floats.
    setMask(bytes, w, h) {
      if (!mTex) { mTex = tex(gl.RG16F, w, h, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); }
      const rel = eggRelief(bytes), d = new Uint16Array(bytes.length * 2);
      for (let i = 0; i < bytes.length; i++) { d[i * 2] = toHalf(bytes[i] ? 1 : 0); d[i * 2 + 1] = toHalf(rel[i]); }
      gl.bindTexture(gl.TEXTURE_2D, mTex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RG, gl.HALF_FLOAT, d);
    },
    // org: the cell at the top-left pixel; px: cells per device pixel.
    // The egg's globe goes over the sheet: cen and r in device pixels, a its cover.
    // With a view the globe goes first and fills the stage; the sheet then lies over it.
    drawGlobe({ cen, r, a, rot, sea = 0, dpr, egg = false, world = null, fromWorld = false, patchA = 1, view = null }) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      if (view) {
        const p = P.globe;
        gl.useProgram(p.p);
        gl.disable(gl.BLEND);
        setView(p, view);
        gl.uniform1f(p.u.uCover, view.cover ? 1 : 0);
        gl.uniformMatrix3fv(p.u.uGRot, false, view.grot);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, hTex); gl.uniform1i(p.u.uH, 0);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, lutTex); gl.uniform1i(p.u.uLut, 2);
        gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, pTex); gl.uniform1i(p.u.uPlanet, 6);
        gl.uniform1f(p.u.uPlanetOn, pTex ? 1 : 0);
        gl.uniform2f(p.u.uRes, W, H);
        gl.uniform1f(p.u.uSea, sea);
        gl.uniform1f(p.u.uDpr, dpr);
        gl.uniformMatrix3fv(p.u.uWorld, false, world || IDENT3);
        gl.uniform1f(p.u.uFrom, fromWorld ? 1 : 0);
        gl.uniform1f(p.u.uPatchA, patchA);
        gl.bindVertexArray(vao);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        return;
      }
      // The egg's globe: the old pass, once its program has linked.
      if (!P.egg) { needEgg(); return; }
      const p = P.egg;
      gl.useProgram(p.p);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, hTex); gl.uniform1i(p.u.uH, 0);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, lutTex); gl.uniform1i(p.u.uLut, 2);
      // The mask has its own unit; without a mask the egg stays off.
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, mTex); gl.uniform1i(p.u.uMask, 5);
      gl.uniform1f(p.u.uEgg, egg && mTex ? 1 : 0);
      gl.uniform2f(p.u.uOff, EGG_LON0 * Math.PI / 180, EGG_LAT0 * Math.PI / 180);
      gl.uniform2f(p.u.uRes, W, H);
      gl.uniform2f(p.u.uCen, cen[0], cen[1]);
      gl.uniform1f(p.u.uR, r);
      gl.uniform1f(p.u.uA, a);
      gl.uniform1f(p.u.uSea, sea);
      gl.uniform1f(p.u.uDpr, dpr);
      gl.uniformMatrix3fv(p.u.uRot, false, rot);
      gl.uniformMatrix3fv(p.u.uWorld, false, world || IDENT3);
      gl.uniform1f(p.u.uFrom, fromWorld && !egg ? 1 : 0);
      gl.uniform1f(p.u.uPatchA, egg ? 1 : patchA);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.BLEND);
    },
    // With a view the sheet blends over the globe and melts into it at its edge.
    draw({ org, px, dpr, frame, relief, labA, labB, labN, mode = 0, sea = 0, view = null }) {
      const p = P.sheet;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.useProgram(p.p);
      gl.uniform1f(p.u.uNew, view ? 1 : 0);
      if (view) {
        setView(p, view);
        gl.uniform1f(p.u.uSheetA, view.sheetA);
        gl.uniform1f(p.u.uKeep, view.keep);
        gl.uniform1f(p.u.uPatchA, view.patchA);
        gl.uniform4f(p.u.uOldBox, ...view.oldBox);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      }
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, hTex); gl.uniform1i(p.u.uH, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, wTex); gl.uniform1i(p.u.uW, 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, lutTex); gl.uniform1i(p.u.uLut, 2);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, lTex); gl.uniform1i(p.u.uL, 3);
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, vTex); gl.uniform1i(p.u.uLava, 4);
      gl.uniform2f(p.u.uRes, W, H);
      gl.uniform2f(p.u.uOrg, org[0], org[1]);
      gl.uniform1f(p.u.uPx, px);
      gl.uniform1f(p.u.uDpr, dpr);
      gl.uniform1f(p.u.uFrame, frame);
      gl.uniform1f(p.u.uRelief, relief);
      gl.uniform1f(p.u.uSea, sea);
      if (labN > 0) {
        gl.uniform4fv(p.u.uLabA, labA, 0, labN * 4);
        gl.uniform4fv(p.u.uLabB, labB, 0, labN * 4);
      }
      gl.uniform1i(p.u.uLabN, labN);
      gl.uniform1i(p.u.uMode, mode);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.BLEND);
    },
  };
}
