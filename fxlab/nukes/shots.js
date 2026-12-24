// The five blasts. Each is a place, a time of day, a camera and a film, with the numbers of its burst.
// Names say what the picture shows.
import { ease } from './physics.js';

const DESERT = /* glsl */`
// Thin ice cloud, high enough to take the sun before the ground does.
vec3 skyAt(vec3 d) {
  d = normalize(vec3(d.x, max(d.y, 0.002), d.z));
  vec3 c = sbAt(d);
  vec2 w = d.xz / (d.y + 0.08);
  float ci = nsFbm2(vec2(w.x * 0.9 + w.y * 0.35, w.y * 0.28) + 3.0) * 0.7 + nsFbm2(vec2(w.x * 3.1 + w.y, w.y * 0.9) + 8.0) * 0.3;
  float streak = smoothstep(0.5, 0.8, ci) * smoothstep(0.012, 0.1, d.y);
  c += (uSunE * sbSun(9.0, uSunD.y) * 0.3183 * (0.3 + 1.6 * pow(max(dot(d, uSunD), 0.0), 6.0)) + uAmb * 0.4) * streak * 0.14;
  return c;
}
// The fireball lights the air itself, most of all low down and near it.
vec3 fireAir(vec3 d) {
  float near = max(dot(d, normalize(uFireAt - uCam)), 0.0);
  return uFireE / (uFar * uFar) * (0.02 + 0.1 * exp(-max(d.y, 0.0) * 9.0)) * (0.35 + 2.0 * pow(near, 60.0));
}
vec3 airlight(vec3 rd) { vec3 d = normalize(vec3(rd.x, 0.012, rd.z)); return sbAt(d) + fireAir(d); }
// Bare ranges beyond the plain, four deep; each stands paler in the air.
vec3 ranges(vec3 rd, vec3 col) {
  float az = atan(rd.x, -rd.z), px = uTan * 2.0 / uRes.y;
  for (int i = 3; i >= 0; i--) {
    float f = float(i), km = 21.0 + f * 13.0, x = az * (30.0 + f * 9.0) + f * 17.3;
    float ridge = 1.0 - abs(nsValue1(x * 0.33 + f * 3.1) * 2.0 - 1.0);
    float h = (0.004 + 0.015 * ridge * ridge * (3.0 - 2.0 * ridge) * (0.3 + nsValue1(x * 0.23 + 9.0)) + 0.004 * nsValue1(x * 1.9 + 4.0) + 0.0016 * nsValue1(x * 5.3) + 0.0006 * nsValue1(x * 14.0)) * (1.0 + 0.3 * f) - 0.004;
    float in1 = smoothstep(h + px, h - px, rd.y);
    if (in1 <= 0.0) continue;
    vec3 p = uCam + rd * (km * 1000.0);
    // Gullies run down the slopes and catch light on one side.
    float gul = nsValue2(vec2(x * 6.0 + rd.y * 300.0, rd.y * 520.0 + f * 7.0)) - 0.5;
    vec3 n = normalize(vec3(-rd.x + gul * 0.9 * rd.z, 0.5, -rd.z - gul * 0.9 * rd.x));
    vec3 rock = vec3(0.21, 0.16, 0.12) * (0.85 + 0.5 * gul);
    vec3 lit = rock * (uAmb * (0.7 + 0.5 * n.y) + (uSunE * sbSun(uEyeKm + 0.9, uSunD.y) * max(dot(n, uSunD), 0.0) + fireOn(p, n)) * 0.3183);
    vec3 thr = exp(-km * 1000.0 / uClear);
    col = mix(col, lit * thr + airlight(rd) * (1.0 - thr), in1);
  }
  return col;
}
vec3 backdrop(vec3 ro, vec3 rd, float tG) {
  if (tG > 1e8) return ranges(rd, skyAt(rd) + fireAir(rd));
  vec3 p = ro + rd * tG;
  // A dry lake bed: washes of pale clay, gravel, and low scrub. Detail melts where a pixel covers it.
  float px = tG * uTan * 2.0 / uRes.y / max(-rd.y, 0.01);
  float wash = nsFbm2(p.xz * 0.0004 + 5.0), mid = nsFbm2(p.xz * 0.003);
  vec3 alb = mix(vec3(0.33, 0.26, 0.185), vec3(0.5, 0.43, 0.33), smoothstep(0.4, 0.62, wash)) * (0.85 + 0.3 * mid);
  float bush = smoothstep(0.6, 0.74, nsValue2(p.xz * 0.11)) * smoothstep(0.3, 0.55, mid) * exp(-px * 0.02) * (1.0 - smoothstep(0.5, 0.62, wash));
  alb = mix(alb, vec3(0.07, 0.068, 0.045), bush * 0.8);
  // A graded road runs out to the tower.
  float road = smoothstep(7.0 + px * 0.2, 3.0, abs(p.x + 60.0 + 40.0 * sin(p.z * 0.0006))) * step(900.0, p.z);
  alb = mix(alb, vec3(0.46, 0.4, 0.31), road * 0.6);
  vec3 n = vec3(0.0, 1.0, 0.0);
  float shade = uSunD.y > 0.0 ? cloudShade(p) : 0.0;
  vec3 c = alb * (uAmb + (uSunE * sbSun(uEyeKm, uSunD.y) * max(uSunD.y, 0.0) * shade + fireOn(p, n)) * 0.3183);
  vec3 thr = exp(-tG / uClear);
  return c * thr + airlight(rd) * (1.0 - thr);
}`;


const OCEAN = /* glsl */`
#define FRONT
// The height of the burst above the sea.
uniform float uBurst;
const float RE = 6371000.0;
float altOf(vec3 p) { return length(p + vec3(0.0, RE, 0.0)) - RE; }
vec3 fireAir(vec3 d) {
  float near = max(dot(d, normalize(uFireAt - uCam)), 0.0);
  return uFireE / (uFar * uFar) * (0.03 + 0.08 * exp(-abs(d.y) * 8.0)) * (0.35 + 2.0 * pow(near, 40.0));
}
vec3 airlight(vec3 rd) { vec3 d = normalize(vec3(rd.x, 0.004, rd.z)); return sbAt(d) + fireAir(d); }
vec3 hazed(vec3 c, vec3 rd, float t) { vec3 thr = exp(-t / uClear); return c * thr + airlight(rd) * (1.0 - thr); }
// Where a ray meets the ball of radius R about the Earth's middle: near and far.
vec2 shellT(vec3 ro, vec3 rd, float R) {
  vec3 oc = ro + vec3(0.0, RE, 0.0);
  float b = dot(oc, rd), h = b * b - dot(oc, oc) + R * R;
  if (h < 0.0) return vec2(1e9, -1e9);
  h = sqrt(h);
  return vec2(-b - h, -b + h);
}
// Fair-weather cumulus: flat feet at 900 m, crowns that stand taller where the cell is strong.
const float CU0 = 900.0, CU1 = 2300.0;
float cuAt(vec3 p) {
  float h = (altOf(p) - CU0) / (CU1 - CU0);
  if (h <= 0.0 || h >= 1.0) return 0.0;
  // Fields of cloud lie between stretches of clear sea.
  float field = smoothstep(0.3, 0.7, nsFbm2(p.xz * 0.00006 + 4.0));
  float n = nsFbm2(p.xz * 0.00055 + 9.0) + 0.25 * (nsValue2(p.xz * 0.0031) - 0.5);
  return smoothstep(0.0, 0.07, n - (0.66 - 0.2 * field) - 0.3 * h) * smoothstep(0.0, 0.06, h);
}
// The cumulus along a ray: light with cover in alpha. mid is the way to the layer.
vec4 cumulus(vec3 ro, vec3 rd, out float mid) {
  vec2 top = shellT(ro, rd, RE + CU1), foot = shellT(ro, rd, RE + CU0);
  float a = max(top.x, 0.0), b = foot.x > 0.0 ? foot.x : top.y;
  mid = 0.5 * (a + b);
  if (b <= a || a > 4.0e5) return vec4(0.0);
  b = min(b, a + 60000.0);
  float ds = (b - a) / 10.0, t = a + ds * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), tr = 1.0;
  vec3 col = vec3(0.0), sun = uSunE * sbSun(1.6, uSunD.y) * 0.3183;
  for (int i = 0; i < 10; i++) {
    vec3 p = ro + rd * t;
    float d = cuAt(p);
    if (d > 0.01) {
      float al = 1.0 - exp(-d * 0.012 * ds);
      float shade = exp(-2.2 * (cuAt(p + uSunD * 220.0) + cuAt(p + uSunD * 600.0)));
      vec3 L = uFireAt - p;
      vec3 light = sun * (0.12 + 0.88 * shade) + uAmb * 0.3183 * (0.55 + 0.6 * (altOf(p) - CU0) / (CU1 - CU0)) + uFireE / dot(L, L) * 0.3183 * 0.6;
      col += tr * al * hazed(light * 0.92, rd, t);
      tr *= 1.0 - al;
      if (tr < 0.02) break;
    }
    t += ds;
  }
  return vec4(col, 1.0 - tr);
}
// The sea from high up: the sky in it, the deep blue under it, the sun's glitter and the fireball's.
vec3 glitter(vec3 E, vec3 L, vec3 rd, vec3 up, float cosV) {
  vec3 h = normalize(L - rd);
  float ch = max(dot(h, up), 1e-3), c2 = ch * ch, D = exp(-(1.0 - c2) / (c2 * 0.03)) / (3.14159 * 0.03 * c2 * c2);
  float F = 0.02 + 0.98 * pow(1.0 - max(dot(h, -rd), 0.0), 5.0);
  return E * F * D / (4.0 * cosV);
}
vec3 seaAt(vec3 ro, vec3 rd, float tG) {
  vec3 p = ro + rd * tG, up = normalize(p + vec3(0.0, RE, 0.0));
  float cosV = max(dot(-rd, up), 0.004);
  // Waves too small to see turn the mirror into a soft one.
  float fr = min(0.02 + 0.98 * pow(1.0 - cosV, 5.0), 0.42) * (0.85 + 0.3 * nsFbm2(p.xz * 0.00018 + 2.0));
  vec3 sky = sbAt(normalize(reflect(rd, up) + up * 0.07));
  float shade = 1.0 - 0.8 * smoothstep(0.0, 0.5, cuAt(p + uSunD * (1500.0 / max(uSunD.y, 0.05)))) ;
  vec3 sun = uSunE * sbSun(0.0, uSunD.y) * shade * cloudShade(p);
  vec3 L = uFireAt - p;
  float d2 = dot(L, L);
  vec3 fire = uFireE / d2, Lf = L * inversesqrt(d2);
  vec3 c = sky * fr + vec3(0.01, 0.04, 0.085) * (sun * max(uSunD.y, 0.0) + uAmb + fire * max(Lf.y, 0.0)) * 0.3183 * (1.0 - fr);
  c += glitter(sun, uSunD, rd, up, cosV) + glitter(fire, Lf, rd, up, cosV);
  // The shock runs over the water: a white edge of spray, and a paler sea behind it for a while.
  float Rs = sqrt(max(uFront.x * uFront.x - uBurst * uBurst, 0.0)), r = length(p.xz), far = 1.0 / (1.0 + pow(Rs / 16000.0, 2.0));
  float edge = r < Rs ? exp(-(Rs - r) / (150.0 + 0.04 * Rs)) : 0.0, wake = smoothstep(Rs, Rs * 0.7, r) * exp(-max(uAge, 0.0) / 40.0) * step(1.0, Rs);
  vec3 white = vec3(0.75) * (sun * max(uSunD.y, 0.0) + uAmb + fire * max(Lf.y, 0.0)) * 0.3183;
  c = mix(c, white, clamp(edge * far * 0.8 + wake * 0.12 * (0.5 + nsFbm2(p.xz * 0.0012)), 0.0, 1.0));
  return hazed(c, rd, tG);
}
vec3 backdrop(vec3 ro, vec3 rd, float tG) {
  vec3 c = tG > 1e8 ? sbAt(rd) + fireAir(rd) : seaAt(ro, rd, tG);
  float mid;
  if (rd.y < 0.02) {
    vec2 top = shellT(ro, rd, RE + CU1);
    if (max(top.x, 0.0) > uFar) { vec4 cu = cumulus(ro, rd, mid); c = c * (1.0 - cu.a) + cu.rgb; }
  }
  return c;
}
// Damp air behind the shock turns to cloud for a few seconds: a white dome low over the sea.
vec4 wilson(vec3 rd) {
  float R = uFront.x * 0.94, on = smoothstep(2600.0, 4800.0, R) * (1.0 - smoothstep(9000.0, 17000.0, R));
  if (on <= 0.0) return vec4(0.0);
  vec3 C = vec3(0.0, uBurst, 0.0), oc = uCam - C;
  float b = dot(oc, rd), h = b * b - dot(oc, oc) + R * R;
  if (h <= 0.0) return vec4(0.0);
  h = sqrt(h);
  // Only the near half: the far half stands behind the fireball.
  float a = max(-b - h, 0.0), ds = (-b - a) / 7.0, t = a + 0.5 * ds, sum = 0.0;
  vec3 at = vec3(0.0);
  for (int i = 0; i < 7; i++) {
    vec3 p = uCam + rd * t;
    float x = length(p - C) / R, alt = altOf(p);
    float d = smoothstep(0.55, 0.74, x) * smoothstep(1.0, 0.9, x) * smoothstep(60.0, 500.0, alt) * (1.0 - smoothstep(1500.0, 2700.0, alt));
    d *= 0.45 + 0.9 * nsFbm2(p.xz * 0.0006 + 31.0);
    sum += d; at += p * d;
    t += ds;
  }
  if (sum < 1e-4) return vec4(0.0);
  vec3 p = at / sum, L = uFireAt - p;
  float al = (1.0 - exp(-sum * ds * 0.0016)) * on;
  vec3 light = uSunE * sbSun(1.0, uSunD.y) * 0.3183 * 0.7 + uAmb * 0.3183 + uFireE / dot(L, L) * 0.3183 * 0.5;
  return vec4(hazed(light * 0.95, rd, length(p - uCam)) * al, al);
}
vec3 front(vec3 rd, vec3 c) {
  vec4 w = wilson(rd);
  c = c * (1.0 - w.a) + w.rgb * uExpo;
  if (rd.y < 0.02) {
    vec2 top = shellT(uCam, rd, RE + CU1);
    float mid;
    if (max(top.x, 0.0) <= uFar) { vec4 cu = cumulus(uCam, rd, mid); c = c * (1.0 - cu.a) + cu.rgb * uExpo; }
  }
  return c;
}`;

/** The picture fades out over the shot's last seconds. */
const fadeOut = (length, over = 5) => t => 1 - ease(length - over, length - 0.5, t);

const ALL = [
  {
    id: 'dawn',
    name: 'Desert tower at dawn, old colour film',
    // 22 kilotons on a 90 m tower. The fireball touches the ground, so the stem is thick with dust.
    kt: 22, height: 90, length: 150, lead: 2.5,
    gas: { nr: 256, ny: 512, cell: 14 },
    life: 9,
    sources: { smoke: 1.6, heat: 2.2, swell: 8, kick: 1.2, push: 70, dustReach: 1000, scour: 750, byWind: 0.7, steady: 0.05, feed: [25, 100] },
    // Six minutes before sunrise: the ground is in the Earth's shadow, and the cloud climbs into the sun.
    light: { sunDeg: -1.4, sunAz: 62, eyeKm: 1.0, air: { haze: 1 / 120, hazeKm: 0.8, smoke: 0.02 }, expo: 1.15, ground: [0.36, 0.3, 0.22] },
    camera: {
      yaw: 0, pitch: 0, dist: 12000, height: 140,
      // The operator holds the tower, then tilts up and widens as the cloud climbs.
      aim: t => [0, 330 + 1650 * ease(6, 120, t), 0],
      fov: t => 9.5 + 15.5 * ease(8, 125, t),
    },
    glow: 0.5, iris: { k: 0.5, p: 0.86, close: 0.06, open: 1.6 }, glare: [0.5, 0.012], shell: { k: 1, reach: 5000 },
    film: { look: { fps: 24, blend: 0.12, shutter: 0.5 }, medium: { body: 1, stock: 6, gauge: 1, weave: 1.1, flicker: 0.05, dust: 0.35, fade: 0.3, halo: 0.6, grainSize: 1.3 }, finish: { grain: 1.2, hal: 1.5 } },
    scene: DESERT,
    out: fadeOut(150),
    look(e, t) {
      const U = e.U;
      U.uGain.value = 1 + (t / 9.5) ** 1.55;
      // The cap's top and radius, as the gas gives them.
      const top = Math.max(300, 250 * t ** 0.6 - 250), R = 120 + 36 * Math.sqrt(t);
      U.uCap.value.set(top - 2.1 * R, 1.2 * R, 2.4);
      U.uLobe.value.set(80 + 150 * ease(3, 100, t), 0.5, 0.3, 0.14);
      U.uDens.value.set(0.022, 0.55, 0.12, 0.16);
      // The wind turns with height, so the stem bends.
      U.uLean.value.set(0.9 * t, 0.4 * t, 0.5 * t, -0.3 * t);
      U.uWarp.value.set(Math.min(260, 30 + 3.2 * t), 4200, 350);
      U.uBound.value.set(Math.min(3500, 500 + 420 * Math.sqrt(t) + 4 * t), Math.min(7100, 600 + 75 * t), 96);
      U.uHot.value.set(1.5, 0.4, 0.42 * ease(0.6, 6, t));
      U.uNitro.value = 0.85 * (1 - ease(12, 80, t));
      U.uTintSmoke.value.set(0.82, 0.78, 0.74);
      U.uTintDust.value.set(0.55, 0.44, 0.31);
    },
    drive(e, t) {
      const g = e.gas.u;
      g.uForce.value.set(1.0, 0.15, 0.004, 0.5);
      g.uLoad.value.set(0.015, 0.015, 0.05);
      g.uStrat.value.set(1.2e-5, 6e-5, 9000, 11000);
      g.uFade.value.set(0.0015, 0.002, 0, 0.004);
      g.uFall.value.set(2.5, 0);
      // Eddies grow with the cloud.
      g.uMix.value.set(0.03 + 0.07 * ease(20, 100, t), 0.15 + 0.35 * ease(20, 100, t));
      g.uCool.value = 1; g.uFoot.value.set(-0.3, 0.5, 1.6);
    },
  },
  {
    id: 'sea',
    // Not finished: the cumulus and the sea still look wrong. The page leaves a draft out.
    draft: true,
    name: 'Megaton over the open sea, from an aircraft',
    // 1.1 megatons, 2.6 km up: the fireball never touches the water, so the cloud is white.
    kt: 1100, height: 2600, length: 180, lead: 3, step: 1 / 20, planet: true,
    gas: { nr: 256, ny: 512, cell: 50 },
    life: 22,
    sources: { smoke: 1.6, heat: 1.2, hold: 0.5, swell: 8, kick: 0.4, push: 60, dustReach: 6000, scour: 3500, byWind: 0.25, steady: 0.02, feed: [30, 160] },
    uniforms: { uBurst: 2600 },
    light: { sunDeg: 38, sunAz: 112, eyeKm: 9.5, air: { haze: 1 / 160, hazeKm: 1.2, smoke: 0 }, expo: 1, ground: [0.05, 0.09, 0.14] },
    camera: {
      yaw: 0, pitch: 0, dist: 55000, height: 9500, floor: 500,
      aim: t => [0, 2600 + 5400 * ease(10, 150, t), 0],
      fov: t => 13 + 19 * ease(6, 140, t),
    },
    // The hot core climbs with the cloud, and its light with it.
    riseOf: t => 55 * Math.max(0, Math.min(t, 60) - 5),
    glow: 0.5, iris: { k: 0.5, p: 0.86, close: 0.06, open: 2.5 }, glare: [0.5, 0.012], shell: { k: 1, reach: 30000 },
    scene: OCEAN,
    out: fadeOut(180),
    look(e, t) {
      const U = e.U;
      U.uGain.value = 1 + (t / 40) ** 1.5;
      const top = Math.min(17500, 2600 + 1050 * Math.sqrt(t)), R = 900 + 250 * Math.sqrt(t);
      U.uCap.value.set(top - 2.1 * R, 1.2 * R, 2.4);
      U.uLobe.value.set(300 + 900 * ease(4, 150, t), 0.5, 0.3, 0.14);
      U.uDens.value.set(0.006, 0.55, 0.12, 0.16);
      U.uLean.value.set(1.2 * t, 0.5 * t, 0.6 * t, -0.4 * t);
      U.uWarp.value.set(Math.min(900, 100 + 7 * t), 15000, 1500);
      U.uBound.value.set(Math.min(12500, 2200 + 800 * Math.sqrt(t) + 12 * t), Math.min(25400, 4500 + 150 * t), 96);
      U.uHot.value.set(0.8, 0.4, 0.42 * ease(2, 20, t));
      U.uNitro.value = 0.9 * (1 - ease(35, 150, t));
      U.uTintSmoke.value.set(0.92, 0.9, 0.88);
      U.uTintDust.value.set(0.9, 0.92, 0.95);
      U.uTintMist.value.set(0.97, 0.97, 0.98);
    },
    drive(e, t) {
      const g = e.gas.u;
      g.uForce.value.set(1.0, 0.15, 0.002, 0.5);
      g.uLoad.value.set(0.01, 0, 0.01);
      // The air is layered: the cloud stops and spreads under the lid, 15 km up.
      g.uStrat.value.set(1.0e-5, 4.5e-5, 14000, 16500);
      g.uFade.value.set(0.0006, 0.0008, 0.002, 0.004);
      g.uFall.value.set(1, 0);
      g.uMix.value.set(0.03 + 0.07 * ease(40, 160, t), 0.15 + 0.35 * ease(40, 160, t));
      g.uCool.value = 0.3; g.uFoot.value.set(-1.2, -0.6, 1.5);
      // Damp air near the sea and thin ice air high up: lifted, both turn to mist.
      g.uMoistA.value.set(1500, 600, 1, 260);
      g.uMoistB.value.set(8500, 1300, 0.8, 500);
      g.uMoistK.value.set(1, 0);
    },
  },
];

/** The finished blasts. */
export const SHOTS = ALL.filter(s => !s.draft);
