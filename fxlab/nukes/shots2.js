// Ten more blasts: five as the tests were, five as they never were.
// Names say what the picture shows.
import { ease, shockOf } from './physics.js';
import { fadeOut } from './shots.js';

/** The camera's shake when a shock reaches it: when, how far in metres, how long, how fast. */
const jolt = (hit, size, last = 0.8, rate = 24) => t => (t < hit ? 0 : size * Math.exp(-(t - hit) / last) * Math.sin((t - hit) * rate));

// Warm sea seen from a beach: sky, far cumulus, a low island, anchored ships, and the water.
const LAGOON = /* glsl */`
#define FRONT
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
  vec3 water = mix(vec3(0.012, 0.07, 0.11), vec3(0.03, 0.26, 0.24), smoothstep(700.0, 60.0, tG) * 0.8 + 0.2 * smoothstep(0.45, 0.7, nsFbm2(p.xz * 0.0007)));
  vec3 c = skyAt(normalize(rf)) * F + water * (uAmb + sun * max(uSunD.y, 0.0) * 0.3183) * (1.0 - F);
  vec3 h = normalize(uSunD - rd);
  float c2 = max(dot(n, h), 1e-3);
  c2 *= c2;
  float rough = mix(0.004, 0.03, smoothstep(50.0, 4000.0, tG));
  c += sun * F * min(exp(-(1.0 - c2) / (c2 * rough)) / (3.14159 * rough * c2 * c2 * 4.0 * cosV), 25.0) * 0.3183;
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
}`;

const lagoonHit = shockOf(20).arrival(5200);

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
];
