// @ts-check
// Light that has bounced twice or more in the air, for every height and sun height.
// The method is Sebastien Hillaire's: a small table in place of endless bounces (2020).
// Low air takes reddened light from low air, so a sunset keeps its orange.
// atmosphere.js reads the clean-air table below; atmosphere-tsl.ts makes its own with haze.
//
//   multiTable({ haze, hazeKm, smoke })   the table, as natural logs of linear RGB
//   sunTable({ haze, hazeKm, smoke })     sunlight that reaches each height, linear RGB
//   multiAt(h, mu)                 clean air's light at h km, for a sun of sine mu
//   MULTI_GLSL                     the same as GLSL: arMulti(h, mu)
// A light of strength 1; multiply by the light's own scale.
// Columns: the root of the sun's sine, signed. Rows: the root of the height.

import { FIT } from './air.js';

/** The table's size: sun heights, then eye heights. */
export const MULTI_W = 32, MULTI_H = 12;
/** The sunlight table's size: sun heights, then heights. */
export const SUN_W = 96, SUN_H = 32;
/**
 * Fine smoke, as from summer forest fires: it fades by e every km metres of height.
 * ext and back are shares by channel of its green extinction: small grains take blue first.
 */
export const SMOKE = { km: 2.2, ext: [0.82, 1, 1.4], back: [0.78, 0.93, 1.23], g: 0.62 };

const R = 6371, RA = 6471, TOP = RA - R, PI = Math.PI;
const BR = FIT.gas, BMS = 3.996e-3, BME = 4.44e-3, BO = FIT.ozone;
// The darkest entry: deep night, where logs would run away.
const FLOOR = 1e-12;

const xOf = (/** @type {number} */ mu) => 0.5 + 0.5 * Math.sign(mu) * Math.sqrt(Math.min(1, Math.abs(mu)));
const muOf = (/** @type {number} */ x) => { const s = x * 2 - 1; return s * Math.abs(s); };
/** How the tables place a sun's sine and a height, 0 to 1. */
export { xOf as sunX, yOf as heightY };
const yOf = (/** @type {number} */ h) => Math.sqrt(Math.min(1, Math.max(0, h / TOP)));
const hOf = (/** @type {number} */ y) => y * y * TOP;
const exitAt = (/** @type {number} */ r, /** @type {number} */ mu) => -r * mu + Math.sqrt(Math.max(0, r * r * (mu * mu - 1) + RA * RA));

// Two-way mix in a table of three channels.
function mixAt(/** @type {ArrayLike<number>} */ t, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number[]} */ out) {
  const fx = x * (w - 1), fy = y * (h - 1), i = Math.min(w - 2, Math.floor(fx)), j = Math.min(h - 2, Math.floor(fy)), u = fx - i, v = fy - j, k = (j * w + i) * 3;
  for (let c = 0; c < 3; c++) out[c] = (t[k + c] * (1 - u) + t[k + 3 + c] * u) * (1 - v) + (t[k + w * 3 + c] * (1 - u) + t[k + w * 3 + 3 + c] * u) * v;
  return out;
}

/** @typedef {{ haze?: number, hazeKm?: number, smoke?: number }} Murk haze: extinction per km at the ground. hazeKm: its layer's height. smoke: its optical depth from ground to space, in green. */
// Fills d with the densities at h km: air, dust, ozone and smoke.
const airAt = (/** @type {number[]} */ d, /** @type {number} */ h, /** @type {number} */ haze, /** @type {number} */ hazeKm, /** @type {number} */ smoke) => {
  d[0] = Math.exp(-h / 8);
  d[1] = Math.exp(-h / 1.2) + (haze ? haze / BME * Math.exp(-h / hazeKm) : 0);
  d[2] = Math.max(0, 1 - Math.abs(h - 25) / 15);
  d[3] = smoke ? smoke / SMOKE.km * Math.exp(-h / SMOKE.km) : 0;
};

/**
 * Sunlight that reaches each height, under each sun height. It does not depend on the hour.
 * @param {Murk} [opts]
 * @returns {Float32Array} SUN_W by SUN_H entries of linear RGB, 0 to 1.
 */
export function sunTable({ haze = 0, hazeKm = 0.6, smoke = 0 } = {}) {
  const TW = SUN_W, TH = SUN_H, sunlit = new Float32Array(TW * TH * 3), d = [0, 0, 0, 0];
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const r = R + hOf(y / (TH - 1)), mu = muOf(x / (TW - 1)), k = (y * TW + x) * 3;
    // The Earth's shadow has arSunT's soft 4 km edge.
    const low = mu < 0 ? r * Math.sqrt(1 - mu * mu) : r, v = Math.min(1, Math.max(0, (low - R + 2) / 4)), vis = v * v * (3 - 2 * v);
    if (!vis) continue;
    const t1 = exitAt(r, mu), N = 24, o = [0, 0, 0, 0];
    for (let i = 0; i < N; i++) {
      const a = (i / N) ** 2 * t1, b = ((i + 1) / N) ** 2 * t1, t = (a + b) / 2;
      airAt(d, Math.max(0, Math.sqrt(r * r + t * t + 2 * r * mu * t) - R), haze, hazeKm, smoke);
      for (let c = 0; c < 4; c++) o[c] += d[c] * (b - a);
    }
    for (let c = 0; c < 3; c++) sunlit[k + c] = vis * Math.exp(-BR[c] * o[0] - BME * o[1] - BO[c] * o[2] - SMOKE.ext[c] * o[3]);
  }
  return sunlit;
}

/**
 * The many-bounce table for one kind of air. It does not depend on the hour.
 * @param {Murk & { ground?: number, sunlit?: Float32Array }} [opts] ground: the share of light the ground sends back.
 *   sunlit: the same air's sunTable(), when the caller has it.
 * @returns {Float32Array} MULTI_W by MULTI_H entries of three natural logs.
 */
export function multiTable({ haze = 0, hazeKm = 0.6, smoke = 0, ground = 0.2, sunlit = sunTable({ haze, hazeKm, smoke }) } = {}) {
  const W = MULTI_W, H = MULTI_H, TW = SUN_W, TH = SUN_H, out = new Float32Array(W * H * 3), d = [0, 0, 0, 0];
  // Look round from each height: rings of elevation, half a turn of azimuth.
  // A ring's path through the air is the same for every sun, so it is summed once.
  const RINGS = 16, TURNS = 6, STEPS = 20, l = [0, 0, 0], w = new Float64Array(STEPS * 3);
  for (let j = 0; j < H; j++) {
    const r = R + Math.max(0.01, hOf(j / (H - 1))), L = new Float64Array(W * 3), F = [0, 0, 0];
    for (let e = 0; e < RINGS; e++) {
      const dy = 1 - (e + 0.5) * 2 / RINGS, dx = Math.sqrt(1 - dy * dy);
      const disc = r * r * (dy * dy - 1) + R * R, hit = dy < 0 && disc > 0, t1 = hit ? -r * dy - Math.sqrt(disc) : exitAt(r, dy), T = [1, 1, 1];
      const mid = new Float64Array(STEPS);
      for (let n = 0; n < STEPS; n++) {
        const a = (n / STEPS) ** 2 * t1, b = ((n + 1) / STEPS) ** 2 * t1, t = mid[n] = (a + b) / 2;
        airAt(d, Math.max(0, Math.sqrt(r * r + t * t + 2 * r * dy * t) - R), haze, hazeKm, smoke);
        for (let c = 0; c < 3; c++) {
          const ex = Math.max(1e-9, BR[c] * d[0] + BME * d[1] + BO[c] * d[2] + SMOKE.ext[c] * d[3]), pass = Math.exp(-ex * (b - a)), k = T[c] * (BR[c] * d[0] + BMS * d[1] + SMOKE.back[c] * d[3]) * (1 - pass) / ex;
          w[n * 3 + c] = k / (4 * PI);
          F[c] += k / RINGS;
          T[c] *= pass;
        }
      }
      for (let i = 0; i < W; i++) {
        const ms = muOf(i / (W - 1)), sx = Math.sqrt(1 - ms * ms);
        for (let q = 0; q < TURNS; q++) {
          const ca = Math.cos((q + 0.5) / TURNS * PI) * dx;
          for (let n = 0; n < STEPS; n++) {
            const px = ca * mid[n], py = r + dy * mid[n], rr = Math.sqrt(r * r + mid[n] * mid[n] + 2 * r * dy * mid[n]);
            mixAt(sunlit, TW, TH, xOf((px * sx + py * ms) / rr), yOf(rr - R), l);
            for (let c = 0; c < 3; c++) L[i * 3 + c] += w[n * 3 + c] * l[c];
          }
          if (!hit) continue;
          const mu = (ca * t1 * sx + (r + dy * t1) * ms) / R;
          if (mu <= 0) continue;
          mixAt(sunlit, TW, TH, xOf(mu), 0, l);
          for (let c = 0; c < 3; c++) L[i * 3 + c] += T[c] * l[c] * mu * ground / PI;
        }
      }
    }
    // Each further bounce is the last one times F: a series with a closed sum.
    for (let i = 0; i < W; i++) for (let c = 0; c < 3; c++) out[(j * W + i) * 3 + c] = Math.log(Math.max(FLOOR, L[i * 3 + c] / (RINGS * TURNS) / (1 - F[c])));
  }
  return out;
}

// The table for clean air, in hundredths: multiTable() makes it, and the test checks it.
const CLEAR = Float32Array.from([
  -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -1924, -1924, -1993, -1553, -1544, -1580, -1269, -1253,
  -1248, -1024, -1012, -983, -840, -837, -813, -730, -729, -718, -672, -670, -667, -649, -644, -645, -645, -638, -640, -627, -617, -620, -599, -581, -585, -569, -544, -542, -541, -511, -502, -517,
  -484, -469, -496, -464, -442, -478, -446, -422, -463, -432, -405, -448, -419, -391, -435, -407, -379, -422, -396, -368, -410, -385, -358, -399, -375, -348, -388, -366, -339, -378, -357, -331,
  -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -1919, -1910, -1957, -1545, -1530, -1552, -1263, -1241,
  -1228, -1019, -1003, -969, -836, -829, -800, -724, -721, -705, -665, -661, -654, -643, -635, -632, -638, -629, -626, -620, -607, -606, -593, -572, -570, -563, -534, -527, -535, -501, -486, -511,
  -475, -452, -492, -455, -426, -475, -439, -406, -459, -425, -390, -446, -412, -377, -433, -401, -366, -421, -391, -356, -409, -381, -347, -398, -372, -338, -388, -363, -330, -378, -354, -323,
  -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -1920, -1887, -1882, -1537, -1503, -1491, -1256, -1221,
  -1183, -1012, -986, -937, -826, -812, -772, -710, -702, -676, -652, -641, -624, -630, -615, -601, -625, -609, -595, -608, -587, -574, -582, -552, -537, -552, -516, -494, -526, -485, -454, -503,
  -461, -423, -485, -442, -399, -469, -427, -381, -455, -414, -367, -442, -403, -356, -430, -393, -347, -418, -384, -338, -407, -375, -331, -397, -367, -324, -387, -359, -317, -378, -351, -311,
  -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -1932, -1873, -1811, -1539, -1484, -1430, -1256, -1204,
  -1138, -1011, -972, -904, -816, -796, -742, -694, -681, -645, -640, -620, -591, -620, -596, -567, -615, -590, -561, -599, -570, -540, -573, -538, -504, -545, -504, -466, -520, -476, -432, -498,
  -453, -405, -481, -436, -386, -465, -422, -371, -452, -411, -360, -440, -401, -350, -428, -392, -342, -418, -383, -335, -407, -375, -329, -398, -368, -323, -388, -360, -317, -379, -353, -312,
  -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2623, -2763, -2763, -2048, -2310, -2763, -1685, -1848, -1777, -1420, -1480, -1395, -1196, -1199,
  -1111, -983, -966, -881, -773, -779, -719, -665, -659, -616, -620, -604, -562, -602, -582, -539, -598, -577, -534, -583, -559, -515, -558, -530, -485, -531, -499, -454, -506, -473, -426, -485,
  -452, -404, -468, -435, -388, -454, -422, -375, -442, -412, -365, -431, -402, -357, -421, -394, -350, -411, -386, -344, -402, -378, -338, -393, -371, -333, -385, -364, -328, -376, -357, -323,
  -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2733, -2763, -2763, -1839, -1877, -2062, -1496, -1540, -1705, -1246, -1305, -1373, -1046, -1098,
  -1102, -874, -906, -873, -730, -729, -697, -660, -637, -591, -623, -593, -543, -608, -574, -524, -604, -570, -520, -591, -555, -505, -569, -530, -480, -545, -503, -453, -522, -479, -429, -502,
  -459, -410, -486, -444, -395, -472, -432, -384, -460, -422, -375, -448, -413, -367, -438, -405, -361, -427, -397, -355, -418, -389, -349, -408, -382, -344, -399, -375, -339, -390, -368, -334,
  -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2720, -2763, -2763, -1909, -1810, -1696, -1532, -1452, -1370, -1290, -1222, -1140, -1082, -1031,
  -962, -902, -855, -793, -780, -723, -639, -703, -649, -564, -664, -610, -530, -647, -594, -515, -644, -590, -512, -630, -576, -500, -608, -553, -479, -583, -527, -456, -559, -504, -434, -538,
  -485, -417, -521, -470, -404, -505, -457, -393, -491, -447, -384, -477, -437, -377, -465, -428, -371, -453, -419, -365, -442, -411, -359, -431, -402, -354, -421, -395, -348, -411, -387, -343,
  -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -1863, -1761, -1619, -1509, -1417, -1281, -1280, -1186, -1050, -1098, -1013,
  -883, -937, -859, -739, -798, -740, -637, -719, -669, -580, -680, -631, -550, -664, -615, -537, -660, -611, -534, -647, -597, -522, -624, -573, -502, -598, -547, -479, -574, -523, -458, -552,
  -503, -439, -534, -487, -425, -517, -473, -413, -502, -462, -404, -488, -451, -395, -475, -441, -388, -463, -432, -382, -451, -423, -376, -439, -414, -370, -429, -406, -364, -418, -397, -359,
  -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -1825, -1752, -1667, -1476, -1406, -1312, -1243, -1172, -1080, -1087, -1014,
  -919, -934, -876, -787, -802, -760, -684, -727, -687, -619, -688, -647, -584, -672, -630, -569, -668, -626, -566, -654, -611, -552, -632, -586, -530, -605, -558, -503, -580, -533, -478, -558,
  -512, -457, -538, -495, -441, -521, -480, -428, -506, -468, -417, -491, -457, -408, -478, -446, -400, -465, -437, -393, -453, -427, -386, -442, -418, -380, -431, -410, -374, -420, -401, -368,
  -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -1917, -1857, -1768, -1562, -1488, -1397, -1339, -1265, -1170, -1177, -1108,
  -1016, -949, -917, -845, -806, -773, -708, -730, -695, -634, -692, -654, -596, -676, -637, -580, -672, -633, -577, -659, -617, -563, -636, -592, -539, -609, -563, -511, -583, -536, -484, -560,
  -514, -462, -540, -497, -444, -522, -482, -431, -507, -469, -420, -492, -458, -411, -479, -448, -403, -466, -438, -395, -454, -429, -389, -443, -420, -382, -432, -411, -376, -421, -402, -370,
  -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2161, -2074, -1958, -1682, -1606, -1511, -1467, -1391, -1296, -1170, -1167,
  -1111, -907, -886, -829, -788, -755, -696, -721, -685, -628, -686, -648, -593, -672, -632, -577, -668, -628, -574, -655, -614, -560, -633, -589, -537, -607, -561, -509, -581, -535, -483, -558,
  -513, -461, -539, -495, -443, -521, -481, -430, -506, -468, -419, -491, -457, -410, -478, -447, -402, -466, -437, -395, -454, -428, -388, -442, -419, -382, -431, -410, -376, -421, -402, -370,
  -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -2763, -1856, -1779, -1684, -1618, -1555, -1465, -999, -1015,
  -995, -845, -819, -768, -758, -724, -668, -704, -667, -612, -674, -635, -582, -661, -621, -569, -658, -618, -565, -647, -605, -553, -627, -583, -532, -603, -557, -505, -578, -531, -479, -555,
  -509, -457, -535, -491, -440, -518, -477, -427, -503, -465, -416, -489, -454, -407, -476, -444, -400, -464, -435, -393, -452, -426, -386, -441, -417, -380, -430, -409, -374, -420, -401, -369,
], v => v / 100);

/**
 * Clean air's many-bounce light at a height, for a sun of sine mu and strength 1.
 * @param {number} h Height, km.
 * @param {number} mu The sine of the sun's height there.
 * @param {number[]} [out]
 */
export function multiAt(h, mu, out = [0, 0, 0]) {
  mixAt(CLEAR, MULTI_W, MULTI_H, xOf(mu), yOf(h), out);
  for (let c = 0; c < 3; c++) out[c] = Math.exp(out[c]);
  return out;
}

const entry = (/** @type {number} */ i) => `vec3(${[0, 1, 2].map(c => CLEAR[i * 3 + c].toFixed(2)).join(',')})`;
export const MULTI_GLSL = /* glsl */`
// Clean air's many-bounce light, as logs: airmulti.js makes it.
const vec3 AR_MULTI[${MULTI_W * MULTI_H}] = vec3[${MULTI_W * MULTI_H}](${Array.from({ length: MULTI_W * MULTI_H }, (_, i) => entry(i)).join(',')});
vec3 arMulti(float h, float mu) {
  vec2 f = vec2(0.5 + 0.5 * sign(mu) * sqrt(min(abs(mu), 1.0)), sqrt(clamp(h / 100.0, 0.0, 1.0))) * vec2(${MULTI_W - 1}.0, ${MULTI_H - 1}.0);
  vec2 g = min(floor(f), vec2(${MULTI_W - 2}.0, ${MULTI_H - 2}.0)), u = f - g;
  int i = int(g.y) * ${MULTI_W} + int(g.x);
  return exp(mix(mix(AR_MULTI[i], AR_MULTI[i + 1], u.x), mix(AR_MULTI[i + ${MULTI_W}], AR_MULTI[i + ${MULTI_W + 1}], u.x), u.y));
}
`;
