// Ten more blasts: five as the tests were, five as they never were.
// Names say what the picture shows.
import { ease, shockOf } from './physics.js';
import { fadeOut, along, follow, NIGHT_GAS, NIGHT_REAL } from './shots.js';

/** The camera's shake when a shock reaches it: when, how far in metres, how long, how fast. */
const jolt = (hit, size, last = 0.8, rate = 24) => t => (t < hit ? 0 : size * Math.exp(-(t - hit) / last) * Math.sin((t - hit) * rate));

/** Warm sea from low down: sky, far cumulus and the water. near adds a lagoon's island, ships, shallows and mist. */
const water = near => /* glsl */`
${near ? '#define FRONT' : ''}
#define NEAR ${near ? 1 : 0}
// How far the foam has spread, and the burst's depth as a height.
uniform float uFoam, uBurst;
vec3 fireAir(vec3 d) {
  float near = max(dot(d, normalize(uFireAt - uCam)), 0.0);
  return uFireE / (uFar * uFar) * (0.02 + 0.1 * exp(-max(d.y, 0.0) * 9.0)) * (0.35 + 2.0 * pow(near, 60.0));
}
vec3 airlight(vec3 rd) { vec3 d = normalize(vec3(rd.x, 0.012, rd.z)); return sbAt(d) + fireAir(d); }
vec3 sunNow() { return uSunE * sbSun(uEyeKm, uSunD.y); }
// Fair-weather cumulus stand far off, in one flat layer.
vec3 skyAt(vec3 d) {
  d = normalize(vec3(d.x, max(d.y, 0.002), d.z));
  vec3 c = sbAt(d) + fireAir(d);
  float t = 1000.0 / d.y;
  vec2 w = uCam.xz + d.xz * t;
  float n = nsFbm2(w * 0.0004 + 2.0), cover = smoothstep(0.55, 0.68, n) * smoothstep(9000.0, 16000.0, t);
  if (cover > 0.0) {
    float lit = clamp(0.5 + (n - nsFbm2((w + uSunD.xz * 600.0) * 0.0004 + 2.0)) * 7.0, 0.0, 1.0);
    vec3 cu = mix(uAmb * 0.55, sunNow() * 0.3183 * 0.8 + uAmb * 0.45, lit), thr = exp(-t / uClear);
    c = mix(c, cu * thr + airlight(d) * (1.0 - thr), cover * 0.95);
  }
  #if NEAR == 0
  return c;
  #endif
  // A low island with palms closes the lagoon.
  float az = atan(d.x, -d.z);
  float land = (0.0015 + 0.006 * nsValue1(az * 190.0) * nsValue1(az * 53.0 + 2.0)) * smoothstep(-0.5, -0.38, az) * smoothstep(0.16, 0.05, az);
  vec3 thr = exp(-11000.0 / uClear);
  vec3 green = vec3(0.05, 0.09, 0.035) * (uAmb + sunNow() * 0.3183 * 0.5) * thr + airlight(d) * (1.0 - thr);
  return mix(c, green, smoothstep(land, land - 0.0005, d.y));
}
// A ship as two boxes. Returns the way to it, or 1e9; n takes the face it shows.
float boxT(vec3 ro, vec3 rd, vec3 hw, out vec3 n) {
  vec3 m = 1.0 / rd, k = abs(m) * hw, a = -m * ro - k, b = -m * ro + k;
  float tn = max(max(a.x, a.y), a.z), tf = min(min(b.x, b.y), b.z);
  n = -sign(rd) * step(a.yzx, a.xyz) * step(a.zxy, a.xyz);
  return tn > tf || tf < 0.0 ? 1e9 : tn;
}
float shipT(vec3 ro, vec3 rd, vec3 at, float turn, out vec3 n) {
  float c = cos(turn), s = sin(turn);
  vec3 o = ro - at, d = vec3(c * rd.x - s * rd.z, rd.y, s * rd.x + c * rd.z);
  o = vec3(c * o.x - s * o.z, o.y, s * o.x + c * o.z);
  vec3 n1, n2;
  float t1 = boxT(o - vec3(0.0, 5.0, 0.0), d, vec3(80.0, 6.0, 9.0), n1), t2 = boxT(o - vec3(8.0, 17.0, 0.0), d, vec3(20.0, 7.0, 6.0), n2);
  n = t1 < t2 ? n1 : n2;
  n = vec3(c * n.x + s * n.z, n.y, -s * n.x + c * n.z);
  return min(t1, t2);
}
vec3 seaAt(vec3 ro, vec3 rd, float tG) {
  vec3 p = ro + rd * tG;
  float near = 1.0 / (1.0 + tG / 300.0), r = length(p.xz);
  vec2 q = p.xz * vec2(0.1, 0.3);
  vec2 slope = (vec2(nsValue2(q + uTime * 0.3), nsValue2(q * 1.3 + 17.0 - uTime * 0.25)) - 0.5) * vec2(0.04, 0.12) * (0.3 + 0.7 * near);
  slope += (vec2(nsValue2(q * 3.1 - uTime * 0.5), nsValue2(q * 2.7 + 5.0 + uTime * 0.4)) - 0.5) * vec2(0.03, 0.08) * near;
  vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
  float cosV = max(dot(-rd, n), 0.02), F = 0.02 + 0.98 * pow(1.0 - cosV, 5.0);
  vec3 rf = reflect(rd, n);
  rf.y = abs(rf.y) + 0.01;
  float shade = cloudShade(p);
  vec3 sun = sunNow() * shade;
  // Sand shows through shallow water near the beach; the middle is deep.
  vec3 water = mix(vec3(0.012, 0.07, 0.11), vec3(0.03, 0.26, 0.24), float(NEAR) * (smoothstep(700.0, 60.0, tG) * 0.8 + 0.2 * smoothstep(0.45, 0.7, nsFbm2(p.xz * 0.0007))));
  vec3 c = skyAt(normalize(rf)) * F + water * (uAmb + sun * max(uSunD.y, 0.0) * 0.3183) * (1.0 - F);
  vec3 h = normalize(uSunD - rd);
  float c2 = max(dot(n, h), 1e-3);
  c2 *= c2;
  float rough = mix(0.004, 0.03, smoothstep(50.0, 4000.0, tG));
  c += sun * F * min(exp(-(1.0 - c2) / (c2 * rough)) / (3.14159 * rough * c2 * c2 * 4.0 * cosV), 25.0) * 0.3183;
  // The fireball lays its own path of light on the water.
  vec3 L = uFireAt - p;
  float d2 = dot(L, L);
  h = normalize(L * inversesqrt(d2) - rd);
  c2 = max(dot(n, h), 1e-3);
  c2 *= c2;
  c += uFireE / d2 * (F * min(exp(-(1.0 - c2) / (c2 * rough)) / (3.14159 * rough * c2 * c2 * 4.0 * cosV), 400.0) + water * max(L.y, 0.0) * inversesqrt(d2) * 0.3183);
  // Foam lies where the column fell; the shock's edge whitens the water for a moment.
  vec3 white = vec3(0.8) * (uAmb + sun * max(uSunD.y, 0.0) * 0.3183);
  float foam = smoothstep(uFoam, uFoam * 0.55, r) * (0.55 + 0.45 * nsFbm2(p.xz * 0.004)) * step(1.0, uFoam);
  float Rs = uFront.x, edge = r < Rs ? exp(-(Rs - r) / (40.0 + 0.05 * Rs)) / (1.0 + pow(Rs / 3500.0, 2.0)) : 0.0;
  c = mix(c, white, clamp(foam * 0.85 + edge * 0.7, 0.0, 1.0));
  vec3 thr = exp(-tG / uClear);
  return c * thr + airlight(rd) * (1.0 - thr);
}
vec3 backdrop(vec3 ro, vec3 rd, float tG) {
  vec3 c = tG > 1e8 ? skyAt(rd) : seaAt(ro, rd, tG);
  #if NEAR == 0
  return c;
  #endif
  // Old ships lie at anchor round the burst.
  float best = tG;
  vec3 n, nb = vec3(0.0);
  for (int i = 0; i < 7; i++) {
    float f = float(i), a = f * 2.4 + 0.7, d = 620.0 + 230.0 * mod(f * 3.0, 5.0);
    float t = shipT(ro, rd, vec3(sin(a) * d, 0.0, cos(a) * d * 0.8 - 250.0), f * 1.9, n);
    if (t < best) { best = t; nb = n; }
  }
  if (best < tG) {
    vec3 p = ro + rd * best;
    vec3 grey = vec3(0.2, 0.21, 0.23) * (uAmb * (0.6 + 0.4 * nb.y) + sunNow() * cloudShade(p) * max(dot(nb, uSunD), 0.0) * 0.3183);
    vec3 thr = exp(-best / uClear);
    c = grey * thr + airlight(rd) * (1.0 - thr);
  }
  return c;
}
#if NEAR == 1
// Damp air behind the shock turns to cloud for a few seconds, and clears from the middle.
vec3 front(vec3 rd, vec3 c) {
  float R = uFront.x * 0.95, on = smoothstep(450.0, 800.0, R) * (1.0 - smoothstep(1700.0, 2700.0, R));
  if (on <= 0.0) return c;
  vec3 C = vec3(0.0, 0.0, 0.0), oc = uCam - C;
  float b = dot(oc, rd), h = b * b - dot(oc, oc) + R * R;
  if (h <= 0.0) return c;
  h = sqrt(h);
  float a = max(-b - h, 0.0), e = -b + h;
  if (rd.y < -1e-5) e = min(e, -uCam.y / rd.y);
  if (e <= a) return c;
  float inner = 0.3 + 0.62 * smoothstep(800.0, 2300.0, R), ds = (e - a) / 14.0, t = a + 0.5 * ds, tr = 1.0;
  vec3 col = vec3(0.0), light = (uAmb + sunNow() * 0.3183 * 0.7) * 0.85;
  for (int i = 0; i < 14; i++) {
    vec3 p = uCam + rd * t;
    float x = length(p - C) / R;
    float d = smoothstep(inner, inner + 0.18, x) * smoothstep(0.99, 0.84, x) * exp(-p.y / 650.0);
    d *= 0.45 + 1.2 * texture(uVol, vec3(p / 2100.0 + 0.2)).r * texture(uVol, vec3(p / 700.0)).g;
    float al = 1.0 - exp(-d * on * 0.006 * ds);
    col += tr * al * light * exp(-t / uClear);
    tr *= 1.0 - al;
    t += ds;
  }
  return c * tr + col * uExpo;
}
#endif`;
const LAGOON = water(true), OPEN_SEA = water(false);

// A snow plain with frozen lakes, and round white hills behind it, under a low winter sun.
const TUNDRA = /* glsl */`uniform vec3 uBound;
vec3 fireAir(vec3 d) {
  float near = max(dot(d, normalize(uFireAt - uCam)), 0.0);
  return uFireE / (uFar * uFar) * (0.02 + 0.1 * exp(-max(d.y, 0.0) * 9.0)) * (0.35 + 2.0 * pow(near, 60.0));
}
// The baked sky is too yellow near the horizon for ice air: this turns that band to rose.
vec3 iceSky(vec3 d) { return sbAt(d) * mix(vec3(1.0), vec3(1.12, 0.9, 1.12), exp(-max(d.y, 0.0) * 9.0)); }
vec3 airlight(vec3 rd) { vec3 d = normalize(vec3(rd.x, 0.012, rd.z)); return iceSky(d) + fireAir(d); }
vec3 sunNow() { return uSunE * sbSun(uEyeKm, uSunD.y); }
vec3 skyAt(vec3 d) {
  d = normalize(vec3(d.x, max(d.y, 0.002), d.z));
  vec3 c = iceSky(d);
  // A few thin streaks of high ice cloud.
  vec2 w = d.xz / (d.y + 0.12);
  float ci = nsFbm2(vec2(w.x * 0.5 + w.y * 0.2, w.y * 0.9) + 6.0) * 0.75 + nsFbm2(vec2(w.x * 1.9 + w.y, w.y * 3.4) + 8.0) * 0.25;
  return c + (uSunE * sbSun(9.0, uSunD.y) * 0.1 + uAmb * 0.3) * smoothstep(0.52, 0.85, ci) * smoothstep(0.02, 0.14, d.y) * 0.12;
}
// The sun is so low that the shade runs for miles: look where its ray passes nearest the cloud.
float longShade(vec3 p) {
  float len = length(uSunD.xz);
  vec2 s = uSunD.xz / len;
  if (abs(p.x * s.y - p.z * s.x) > uBound.x) return 1.0;
  float mid = -dot(p.xz, s), sh = 0.0;
  for (int i = -5; i <= 5; i++) {
    float k = mid + float(i) * uBound.x * 0.07;
    if (k > 0.0) sh += bodyAt(toGas(p + uSunD * (k / len)));
  }
  return exp(-sh * 0.9);
}
float hillAt(float x) {
  float a = nsValue1(x * 0.5), b = nsValue1(x * 0.21 + 9.0);
  return 0.004 + 0.034 * a * b + 0.0035 * nsValue1(x * 1.7 + 4.0) + 0.0008 * nsValue1(x * 5.3);
}
// Four lines of hills. Each stands on the plain and hides what is behind it.
vec3 hills(vec3 rd, vec3 col, float tG) {
  float az = atan(rd.x, -rd.z), px = uTan * 2.0 / uRes.y;
  vec3 toEye = -normalize(vec3(rd.x, 0.0, rd.z)), side = vec3(-toEye.z, 0.0, toEye.x);
  for (int i = 3; i >= 0; i--) {
    float f = float(i), far = 21000.0 + f * 11000.0, turn = 15.0 + f * 5.0, x = az * turn + f * 17.3;
    float h = hillAt(x), e = rd.y + uCam.y / far, in1 = smoothstep(h + px, h - px, e);
    if (in1 <= 0.0 || tG < far) continue;
    float up = clamp(e / h, 0.0, 1.0), gul = nsFbm2(vec2(x * 4.0 + up, up * 2.2 + f * 7.0)) - 0.5;
    float tilt = (hillAt(x + 0.03) - hillAt(x - 0.03)) / 0.06 * turn;
    vec3 n = normalize(toEye * (0.4 - 0.25 * up) - side * (tilt * 1.6 + gul * 0.7) + vec3(0.0, 1.0, 0.0));
    // Wind strips the snow from a few steep ribs.
    vec3 alb = mix(vec3(0.8, 0.83, 0.88), vec3(0.2, 0.19, 0.19), 0.55 * smoothstep(0.1, 0.24, gul) * smoothstep(0.35, 0.8, up));
    vec3 lit = alb * (uAmb * (0.6 + 0.4 * n.y) + (sunNow() * max(dot(n, uSunD), 0.0) + fireOn(uCam + rd * far, n)) * 0.3183);
    vec3 thr = exp(-far / uClear);
    col = mix(col, lit * thr + airlight(rd) * (1.0 - thr), in1);
  }
  return col;
}
// The plain's height in metres: broad swells, and long drifts along the wind.
float snowAt(vec2 p) {
  vec2 q = vec2(p.x * 0.92 + p.y * 0.39, p.y * 0.92 - p.x * 0.39);
  return 34.0 * nsFbm2(p * 0.0007 + 4.0) + 9.0 * nsFbm2(q * vec2(0.0014, 0.0052));
}
vec3 plain(vec3 ro, vec3 rd, float tG) {
  vec3 p = ro + rd * tG;
  float lake = smoothstep(0.6, 0.63, nsFbm2(p.xz * vec2(0.00055, 0.0004) + 21.0)), h = snowAt(p.xz);
  vec3 n = normalize(vec3(h - snowAt(p.xz + vec2(30.0, 0.0)), 30.0, h - snowAt(p.xz + vec2(0.0, 30.0))));
  n = normalize(mix(n, vec3(0.0, 1.0, 0.0), lake));
  // Wind clears some of the lakes' ice, and leaves streaks of snow on it.
  float bare = lake * smoothstep(0.62, 0.4, nsFbm2(p.xz * vec2(0.002, 0.008)));
  vec3 alb = mix(vec3(0.82, 0.85, 0.9), vec3(0.2, 0.3, 0.38), bare * 0.85);
  vec3 sun = sunNow() * longShade(p);
  vec3 c = alb * (uAmb + (sun * max(dot(n, uSunD), 0.0) + fireOn(p, n)) * 0.3183);
  c += skyAt(reflect(rd, vec3(0.0, 1.0, 0.0))) * bare * (0.02 + 0.98 * pow(1.0 - max(-rd.y, 0.0), 5.0)) * 0.6;
  vec3 thr = exp(-tG / uClear);
  return c * thr + airlight(rd) * (1.0 - thr);
}
// The shock lifts loose snow: a low ragged wall runs out over the plain, thins and settles.
vec3 snowWall(vec3 ro, vec3 rd, float tG, vec3 c) {
  const float TALL = 170.0;
  float R = uFront.x, on = smoothstep(500.0, 1100.0, R) * (1.0 - smoothstep(3000.0, 8500.0, R));
  if (on <= 0.0 || rd.y > -1e-4) return c;
  float a = (TALL - ro.y) / rd.y, ds = (tG - a) / 16.0;
  float t = a + ds * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), tr = 1.0;
  vec3 sum = vec3(0.0), sun = sunNow() * 0.3183;
  for (int i = 0; i < 16; i++) {
    vec3 p = ro + rd * t;
    // Its edge is ragged: gullies and swells hold parts of it back.
    float r = length(p.xz) * (1.0 + 0.16 * texture(uVol, vec3(normalize(p.xz) * 0.45, 0.2)).b);
    if (r < R) {
      // Heaps in the wall ride out with it.
      vec3 q = vec3(p.xz - normalize(p.xz) * R * 0.7, p.y * 1.5).xzy;
      float big = texture(uVol, q / 2600.0).r, small = texture(uVol, q / 800.0 + 0.3).g, back = (R - r) / (220.0 + 0.16 * R);
      float tall = TALL * (0.15 + 0.85 * big) * (0.35 + 0.65 * exp(-back)) * 0.6;
      float d = exp(-back * 0.8) * smoothstep(0.0, 0.2, back) * exp(-p.y / (tall * min(1.0, 0.2 + back * 2.0)) * 2.2) * smoothstep(0.44, 0.76, big * 0.6 + small * 0.6);
      float al = 1.0 - exp(-d * on * 0.007 * ds);
      sum += tr * al * 0.88 * (uAmb * 0.8 + sun * (0.45 + 0.5 * small) + fireOn(p, vec3(0.0, 1.0, 0.0)) * 0.3183);
      tr *= 1.0 - al;
    }
    t += ds;
  }
  vec3 thr = exp(-tG / uClear);
  return c * tr + sum * thr + airlight(rd) * (1.0 - thr) * (1.0 - tr);
}
vec3 backdrop(vec3 ro, vec3 rd, float tG) {
  vec3 c = hills(rd, tG > 1e8 ? skyAt(rd) + fireAir(rd) : plain(ro, rd, tG), tG);
  return tG > 1e8 ? c : snowWall(ro, rd, tG, c);
}`;

const lagoonHit = shockOf(20).arrival(5200);
/** The tundra airdrop: when its shock reaches the camera, and its smoke's gain. */
const tundraHit = shockOf(40).arrival(14000);
const tundraGain = t => 1 + (t / 8.5) ** 1.55;
/** The reef burst: when its shock reaches the ship, its smoke's gain, its top and its cap. */
const reefHit = shockOf(1100).arrival(42000);
const reefGain = t => 1 + (t / 13) ** 1.6;
const REEF_TOP = [[0, 1000], [10, 1250], [30, 3500], [60, 6750], [100, 10250], [130, 12400], [160, 14150], [195, 15550]];
const REEF_CAP = [[0, 650], [10, 650], [30, 800], [60, 2150], [100, 2750], [130, 3000], [160, 3300], [195, 3600]];

/** The ten, the drafts too. */
export const MORE = [
  {
    id: 'lagoon',
    name: 'Shallow underwater burst in a lagoon',
    // 20 kilotons, 27 m under a lagoon. No fireball shows: a hollow column of water, then a ring of spray.
    kt: 20, height: 0, length: 80, lead: 3,
    gas: { nr: 256, ny: 256, cell: 14 },
    life: 9,
    sources: { smoke: 0, heat: 0, swell: 0, kick: 0, push: 0, dustReach: 1, scour: 1, byWind: 0, steady: 0 },
    uniforms: { uFoam: 0, uBurst: 0 },
    glow: 0,
    light: { sunDeg: 48, sunAz: 118, eyeKm: 0.01, air: { haze: 1 / 140, hazeKm: 1.2, smoke: 0 }, expo: 0.62, ground: [0.03, 0.12, 0.14] },
    camera: {
      yaw: 0, pitch: 0, dist: 5200, height: 5, floor: 2,
      aim: t => [0, 260 + 640 * ease(0.5, 9, t) + 300 * ease(25, 60, t) + jolt(lagoonHit, 14)(t), 0],
      fov: t => 17 + 13 * ease(0.5, 9, t) + 17 * ease(12, 55, t),
    },
    shell: { k: 0.5, reach: 2500 },
    scene: LAGOON,
    out: fadeOut(80),
    look(e, t) {
      const U = e.U;
      U.uGain.value = 1 + (t / 30) ** 1.5;
      U.uCap.value.set(0, 1, 1);
      U.uLobe.value.set(40 + 120 * ease(2, 60, t), 0.5, 0.3, 0.14);
      U.uDens.value.set(0.04, 0.55, 0.12, 0.1);
      U.uLean.value.set(1.2 * t, 0.4 * t, 0.3 * t, -0.2 * t);
      U.uWarp.value.set(Math.min(140, 8 * t), 2400, 200);
      U.uBound.value.set(Math.min(3500, 600 + 45 * t), Math.min(3500, 500 + 800 * Math.sqrt(t)), 72);
      U.uHot.value.set(0, 0.5, 0);
      U.uNitro.value = 0;
      // Water in the air is white.
      U.uTintDust.value.set(0.9, 0.92, 0.94);
      U.uSoft.value.set(0.8, 0.9 - 0.3 * ease(0.8, 3, t) - 0.3 * ease(9, 18, t));
      U.uSm.value.set(2, 1, 0.59, 0.3);
      U.uHeave.value.set(0.4 * ease(20, 50, t), 600);
      e.extra.uFoam.value = 350 + 900 * ease(9, 40, t);
    },
    drive(e, t) {
      const g = e.gas.u;
      g.uForce.value.set(1.0, 0.2, 0.004, 0.6);
      // Spray flies up like stones; then it weighs on the air, falls and runs out over the water.
      g.uLoad.value.set(0.02, 0, 0.02 + 0.3 * ease(8, 13, t) - 0.2 * ease(30, 60, t));
      g.uStrat.value.set(1.2e-5, 6e-5, 9000, 11000); g.uCold.value = 0;
      g.uFade.value.set(0.002, 0.004, 0, 0.004);
      g.uFall.value.set(4 + 22 * ease(8, 12, t) - 23 * ease(16, 30, t), 0);
      g.uMix.value.set(0.05 + 0.25 * ease(20, 50, t), 0.2 + 0.4 * ease(20, 50, t));
      g.uCool.value = 0.5;
      if (t < 0.9) {
        // The water domes up over the bubble.
        g.uJet.value.set(330, 20 + 200 * t * t, 160 * t, 0.1);
        g.uJetK.value.set(7, 0, 0, 1);
      } else if (t < 9) {
        // The bubble vents: a hollow column of water, with warm steam in it.
        g.uJet.value.set(300, 1000, 340 - 180 * ease(0.9, 9, t), 0.22);
        g.uJetK.value.set(9, 0, 0.25, 0.32);
      } else g.uJet.value.set(300, 900, 0, 0.22);
    },
  },
  {
    id: 'reef',
    name: 'Surface burst on a reef at sunrise, from a ship',
    // 1.1 megatons on a reef, 42 km off. The fireball sits on the water and takes the reef up with it.
    kt: 1100, height: 60, length: 200, lead: 3, step: 1 / 20, planet: true,
    gas: { nr: 256, ny: 512, cell: 50, memory: 400 },
    life: 22,
    sources: { smoke: 1.6, heat: 1.15, hold: 0.5, swell: 8, kick: 2, push: 60, dustReach: 3500, scour: 1700, layer: 1.5, byWind: 1.3, steady: 0.07, feed: [30, 120] },
    uniforms: { uFoam: 0, uBurst: 0 },
    light: { sunDeg: 5, sunAz: 105, eyeKm: 0.02, air: { haze: 1 / 320, hazeKm: 1.0, smoke: 0 }, expo: 0.75, ground: [0.04, 0.07, 0.1] },
    camera: {
      yaw: 0, pitch: 0, dist: 42000, height: 18, floor: 4,
      aim: t => [0, 1300 + 5600 * ease(8, 150, t) + jolt(reefHit, 180, 1.1, 21)(t), 0],
      fov: t => 13 + 22 * ease(5, 150, t),
    },
    riseOf: t => 55 * Math.max(0, Math.min(t, 60) - 5),
    glow: 0.5, iris: { k: 0.5, p: 0.86, close: 0.06, open: 2.5 }, glare: [0.5, 0.012], shell: { k: 1, reach: 9000 },
    scene: OPEN_SEA,
    out: fadeOut(200),
    look(e, t) {
      const U = e.U, gain = reefGain(t);
      U.uGain.value = gain;
      const top = along(REEF_TOP, t), R = along(REEF_CAP, t);
      U.uCap.value.set(top - 2.1 * R, 1.2 * R, 2.4);
      U.uLobe.value.set(250 + 450 * ease(4, 150, t), 0.5, 0.3, 0.14);
      U.uDens.value.set(0.006, 0.55, 0.12, 0.16);
      U.uLean.value.set(1.2 * t, 0.5 * t, 0.6 * t, -0.4 * t);
      U.uWarp.value.set(Math.min(900, 100 + 7 * t), 15000, 1500);
      U.uBound.value.set(2.2 * R + 4000, top + 2000, 96);
      U.uHot.value.set(0.8, 0.4, 0.42 * ease(2, 20, t));
      U.uNitro.value = 0.6 * (1 - ease(35, 150, t));
      // Burnt coral and mud make the cloud dirty; its mist stays white.
      U.uTintSmoke.value.set(0.55, 0.45, 0.38);
      U.uTintDust.value.set(0.3, 0.25, 0.2);
      U.uTintMist.value.set(0.97, 0.97, 0.98);
      U.uClear.value.set(260000, 200000, 130000);
      U.uSm.value.set(2, 1, 0.59, 0.15);
      U.uSoft.value.set(0.35, 0.45);
    },
    drive(e, t) {
      const g = e.gas.u;
      g.uForce.value.set(1.0, 0.15, 0.002, 0.5);
      g.uLoad.value.set(0.01, 0, 0.004);
      g.uStrat.value.set(3e-6, 6e-5, 10500, 12500); g.uCold.value = -2;
      g.uFade.value.set(0.0006, 0.0008, 0.002, 0.003);
      g.uFall.value.set(3, 0.2);
      g.uMix.value.set(0.3 + 0.9 * ease(10, 60, t), 0.3 + 0.9 * ease(10, 60, t));
      g.uCool.value = 0.3; g.uFoot.value.set(-1.2, -0.6, 2.9);
      // The low air gives little mist here: the stem stays dirty.
      g.uMoistA.value.set(1500, 600, 0.25, 260);
      g.uMoistB.value.set(7500, 1100, 0.8, 500);
      g.uMoistK.value.set(0.9 / reefGain(t), 0.5 / reefGain(t));
    },
  },
  {
    id: 'tundra',
    name: 'Airdrop over tundra in winter',
    // 40 kilotons, 600 m over snow, from a hill 14 km off. The fireball stays off the ground: the cloud is white, and so is its dust.
    kt: 40, height: 600, length: 85, lead: 3,
    gas: { nr: 256, ny: 512, cell: 16 },
    life: 9,
    sources: { smoke: 1.6, heat: 2.3, swell: 8, kick: 0, push: 60, dustReach: 1100, scour: 400, layer: 7, byWind: 0.6, steady: 0.045, feed: [10, 34] },
    // The sun stands 5 degrees up on the right: one side of the cloud is gold, the other blue.
    light: { sunDeg: 5, sunAz: 84, eyeKm: 0.7, air: { haze: 1 / 900, hazeKm: 0.8, smoke: 0 }, expo: 0.85, ground: [0.7, 0.72, 0.76] },
    camera: {
      yaw: 0, pitch: 0, dist: 14000, height: 700,
      aim: t => [0, 560 + 1950 * ease(6, 70, t) + jolt(tundraHit, 55, 0.9, 23)(t), 0],
      fov: t => 21 + 11 * ease(10, 78, t),
    },
    riseOf: t => along([[0, 0], [5, 250], [10, 750], [18, 1200], [30, 1750]], t),
    glow: 0.5, iris: { k: 0.5, p: 0.86, close: 0.06, open: 1.8 }, glare: [0.5, 0.012], shell: { k: 1, reach: 5000 },
    film: { look: { fps: 24, blend: 0.12, shutter: 0.5 }, medium: { body: 1, stock: 8, gauge: 2, weave: 0.4, flicker: 0.02, dust: 0.1, fade: 0, halo: 0.4, grainSize: 1 }, finish: { grain: 1, hal: 1 } },
    scene: TUNDRA,
    out: fadeOut(85),
    look(e, t) {
      const U = e.U;
      U.uGain.value = tundraGain(t);
      U.uCap.value.z = 1.5;
      // The night burst has the same yield and height, so its cloud's rise serves here.
      const cap = follow(U, t, NIGHT_GAS, NIGHT_REAL, 40, 600, { low: 1.6, stem: 1.1 + 0.4 * ease(8, 50, t), dome: 1 + 0.3 * ease(20, 80, t), apart: ease(8, 17, t) });
      U.uSkirt.value.set(0.35 * ease(15, 40, t), 700);
      // White smoke scatters light deep, but a low sun leaves the far side to the blue sky.
      U.uSm.value.set(4, 1, 0.59, 0.15);
      U.uLobe.value.set(110 + 170 * ease(3, 80, t), 0.72, 0.42, 0.2);
      U.uDens.value.set(0.03, 0.24, 0.1, 0.08);
      U.uLean.value.set(0.8 * t, 0.3 * t, 0.4 * t, -0.3 * t);
      U.uWarp.value.set(Math.min(260, 30 + 3.2 * t), 4200, 350);
      U.uBound.value.set(1.3 * cap + 350, along(NIGHT_REAL, t) + 700, 110);
      U.uHot.value.set(1.5, 0.4, 0.42 * ease(0.6, 6, t));
      U.uNitro.value = 0.4 * (1 - ease(8, 30, t));
      U.uTintSmoke.value.set(0.9, 0.91, 0.93);
      // Snow and steam, not earth.
      U.uTintDust.value.set(0.9, 0.92, 0.95);
      U.uSoft.value.set(0.4, 0.85);
    },
    drive(e, t) {
      const g = e.gas.u;
      g.uForce.value.set(1.0, 0.15, 0.004, 0.5);
      g.uLoad.value.set(0.015, 0, 0.01);
      g.uStrat.value.set(1.2e-5, 6e-5, 9000, 11000); g.uCold.value = 0;
      // The lifted snow settles once the updraft tires.
      g.uFade.value.set(0.0015, 0.002, 0.002, 0.004 + 0.11 * ease(28, 50, t));
      // The flash warms the snow's top, so the lifted snow climbs into the stem.
      g.uFall.value.set(1, 1.7 - 1.7 * ease(13, 25, t));
      g.uMix.value.set(0.03 + 0.07 * ease(20, 100, t), 0.15 + 0.35 * ease(20, 100, t));
      g.uCool.value = 0.05; g.uFoot.value.set(-1.2, -0.6, 1.6);
      // Cold air holds little water: the stem is lifted snow with a thin mist in it.
      g.uMoistA.value.set(80, 220, 0.6 * ease(7, 13, t) * (1 - 0.55 * ease(38, 58, t)), 40);
      g.uMoistB.value.set(380, 450, 0.45 * ease(6, 13, t), 60);
      g.uMoistK.value.set(0.9 / tundraGain(t), 0.5 / tundraGain(t));
    },
  },
];
