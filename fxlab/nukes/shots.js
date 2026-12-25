// The five blasts. Each is a place, a time of day, a camera and a film, with the numbers of its burst.
// Names say what the picture shows.
import { ease, shockOf } from './physics.js';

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
// Fair-weather cumulus on a flat base, 600 m up. The layer is 800 m deep.
const float CU0 = 600.0, CUD = 800.0;
// The noise between its texels, with no crease at a texel's edge.
float cuBase(vec2 at) {
  vec2 t = at * 96.0 + 0.5, i = floor(t), f = t - i;
  return texture(uVol, vec3((i + f * f * (3.0 - 2.0 * f) - 0.5) / 96.0, 0.63)).b;
}
// Far clouds lose their small parts: a long step cannot find them.
float gCuFine;
// How high a crown stands at a place, as a share of the layer. 0 is clear air.
float cuTop(vec2 x) {
  // Fields of cloud lie between stretches of clear sea, and no two clouds match.
  float field = texture(uVol, vec3(x / 71000.0, 0.21)).r - 0.71;
  vec2 y = mat2(0.8, 0.6, -0.6, 0.8) * x + 5000.0 * (texture(uVol, vec3(x / 23000.0, 0.77)).gb - 0.42);
  // The noise is cones: this turns each cone into a dome.
  float base = 1.0 - cuBase(y / 7000.0);
  float cover = (1.0 - base * base) + 0.5 * field - 0.865;
  // The heat of the flash dries the clouds under the burst.
  cover -= 0.3 * smoothstep(9000.0, 3000.0, length(x)) * smoothstep(0.5, 6.0, uAge);
  if (cover < -0.06) return 0.0;
  // Round turrets stand on each crown.
  float fine = (texture(uVol, vec3(y / 2600.0, 0.4)).r - 0.71) * gCuFine;
  cover += 0.06 * fine;
  if (cover <= 0.0) return 0.0;
  return min(sqrt(min(cover * 7.0, 1.0)) * (0.75 + 0.8 * fine), 1.0);
}
float cuUnder(vec3 p) { return (altOf(p) - CU0) / CUD - cuTop(p.xz); }
// The cumulus on a ray: its light with its cover in alpha, and the way to it.
vec4 gCu;
float gCuT;
void cumulus(vec3 ro, vec3 rd) {
  gCu = vec4(0.0); gCuT = 1e9;
  vec2 top = shellT(ro, rd, RE + CU0 + CUD), foot = shellT(ro, rd, RE + CU0);
  // A ray that points away from the layer has both of its hits behind it.
  if (top.y <= 0.0) return;
  float a = max(top.x, 0.0), b = foot.x > 0.0 && foot.x < 1e8 ? foot.x : top.y;
  if (b <= a || a > 2.3e5) return;
  vec3 sun = uSunE * sbSun(1.5, uSunD.y) * 0.3183;
  // Far off the gaps close: the layer there is a deck, seen through haze.
  float through = b - a, deck = (1.0 - exp(-max(through - 16000.0, 0.0) / 60000.0)) * smoothstep(2.2e5, 1.0e5, a);
  b = min(b, a + 16000.0);
  float ds = (b - a) / 28.0, t = a, was = a, hit = -1.0;
  gCuFine = 1.0 - smoothstep(200.0, 560.0, ds);
  for (int i = 0; i < 28; i++) {
    t += ds;
    if (cuUnder(ro + rd * t) < 0.0) { hit = t; break; }
    was = t;
  }
  if (hit > 0.0) {
    for (int k = 0; k < 4; k++) {
      float m = 0.5 * (was + hit);
      if (cuUnder(ro + rd * m) < 0.0) hit = m; else was = m;
    }
    vec3 p = ro + rd * hit;
    float h = cuTop(p.xz), e = 90.0 + 0.002 * hit;
    vec3 n = normalize(vec3((cuTop(p.xz - vec2(e, 0.0)) - cuTop(p.xz + vec2(e, 0.0))) * CUD, 2.0 * e, (cuTop(p.xz - vec2(0.0, e)) - cuTop(p.xz + vec2(0.0, e))) * CUD));
    float up = clamp((altOf(p) - CU0) / CUD, 0.0, 1.0);
    // A crown shades the cloud behind it.
    float shade = 1.0 - 0.7 * max(smoothstep(0.0, 0.2, -cuUnder(p + uSunD * 250.0)), smoothstep(0.0, 0.25, -cuUnder(p + uSunD * 700.0)));
    vec3 L = uFireAt - p;
    float d2 = dot(L, L);
    vec3 light = sun * cloudShade(p) * shade * (0.12 + 0.95 * smoothstep(-0.4, 0.9, dot(n, uSunD)));
    light += uAmb * 0.3183 * (0.25 + 0.6 * up) + uFireE / d2 * 0.3183 * (0.35 + 0.65 * max(dot(n, L * inversesqrt(d2)), 0.0));
    float al = smoothstep(0.0, 0.1, h);
    gCu = vec4(hazed(light * 0.8, rd, hit) * al, al);
    gCuT = hit;
  }
  if (deck > 0.003) {
    float cover = 0.55 * deck * (1.0 - gCu.a);
    gCu += vec4(hazed((sun * 0.6 + uAmb * 0.3183 + uFireE / (uFar * uFar) * 0.2) * 0.8, rd, b) * cover, cover);
    gCuT = min(gCuT, b);
  }
}
// The sea from high up: the sky in it, the deep blue under it, and the fireball's glitter.
vec3 glitter(vec3 E, vec3 L, vec3 rd, vec3 up, float cosV) {
  vec3 h = normalize(L - rd);
  float ch = max(dot(h, up), 1e-3), c2 = ch * ch, D = exp(-(1.0 - c2) / (c2 * 0.03)) / (3.14159 * 0.03 * c2 * c2);
  float F = 0.02 + 0.98 * pow(1.0 - max(dot(h, -rd), 0.0), 5.0);
  return E * F * D / (4.0 * cosV);
}
vec3 seaAt(vec3 ro, vec3 rd, float tG) {
  vec3 p = ro + rd * tG, up = normalize(p + vec3(0.0, RE, 0.0));
  float cosV = max(dot(-rd, up), 0.004);
  // Waves too small to see turn the mirror into a soft one. Wind lanes change its shine.
  float fr = min(0.02 + 0.98 * pow(1.0 - cosV, 5.0), 0.42) * (0.8 + 0.4 * nsFbm2(p.xz * vec2(0.00011, 0.0004) + 2.0));
  vec3 sky = sbAt(normalize(reflect(rd, up) + up * 0.07));
  gCuFine = 0.0;
  float shade = 1.0 - 0.75 * smoothstep(0.0, 0.3, cuTop(p.xz + uSunD.xz * (CU0 + 250.0) / max(uSunD.y, 0.1)));
  vec3 sun = uSunE * sbSun(0.0, uSunD.y) * shade * cloudShade(p);
  vec3 L = uFireAt - p;
  float d2 = dot(L, L);
  vec3 fire = uFireE / d2, Lf = L * inversesqrt(d2);
  vec3 lit = (sun * max(uSunD.y, 0.0) + uAmb + fire * max(Lf.y, 0.0)) * 0.3183;
  vec3 c = sky * fr + vec3(0.008, 0.035, 0.08) * lit * (1.0 - fr);
  c += glitter(sun, uSunD, rd, up, cosV) + 0.02 * glitter(fire, Lf, rd, up, cosV);
  // The shock runs over the water: a pale ring of spray that fades as it grows.
  float Rs = sqrt(max(uFront.x * uFront.x - uBurst * uBurst, 0.0)), r = length(p.xz);
  float edge = r < Rs ? exp(-(Rs - r) / (500.0 + 0.12 * Rs)) * smoothstep(0.0, 400.0, Rs - r) : 0.0;
  c = mix(c, vec3(0.7) * lit, edge * 0.2 / (1.0 + pow(Rs / 14000.0, 2.0)));
  return hazed(c, rd, tG);
}
vec3 backdrop(vec3 ro, vec3 rd, float tG) {
  vec3 c = tG > 1e8 ? sbAt(rd) + fireAir(rd) : seaAt(ro, rd, tG);
  cumulus(ro, rd);
  if (gCuT > uFar) c = c * (1.0 - gCu.a) + gCu.rgb;
  return c;
}
// Damp air behind the shock turns to cloud for a few seconds: a white ring low over the sea.
vec4 wilson(vec3 rd) {
  float R = uFront.x * 0.95, on = smoothstep(2400.0, 4400.0, R) * (1.0 - smoothstep(11000.0, 20000.0, R));
  if (on <= 0.0) return vec4(0.0);
  vec3 C = vec3(0.0, uBurst, 0.0), oc = uCam - C;
  float b = dot(oc, rd), h = b * b - dot(oc, oc) + R * R;
  if (h <= 0.0 || rd.y > -1e-4) return vec4(0.0);
  h = sqrt(h);
  // The damp air lies under 2600 m.
  float a = max(max(-b - h, 0.0), (2600.0 - uCam.y) / rd.y), e = min(-b + h, -uCam.y / rd.y);
  if (e <= a) return vec4(0.0);
  // It clears from the middle as the pressure comes back.
  float inner = 0.42 + 0.4 * smoothstep(5000.0, 17000.0, R), ds = (e - a) / 12.0, t = a + 0.5 * ds, tr = 1.0;
  vec3 col = vec3(0.0), sun = uSunE * sbSun(1.0, uSunD.y) * 0.3183;
  for (int i = 0; i < 12; i++) {
    vec3 p = uCam + rd * t;
    float x = length(p - C) / R;
    float d = smoothstep(inner, inner + 0.16, x) * smoothstep(0.99, 0.86, x) * smoothstep(60.0, 900.0, p.y);
    if (d > 0.0) {
      // Dry patches stay clear, and the top is not level.
      d *= smoothstep(0.38, 0.62, texture(uVol, vec3(p.xz / 21000.0, 0.5)).r);
      d *= 1.0 - smoothstep(1500.0, 2500.0, p.y + 900.0 * (texture(uVol, vec3(p.xz / 5200.0, 0.3)).g - 0.42));
      float al = 1.0 - exp(-d * on * 0.0022 * ds);
      vec3 L = uFireAt - p;
      vec3 light = sun * (0.35 + 0.65 * smoothstep(500.0, 2300.0, p.y)) + uAmb * 0.3183 + uFireE / dot(L, L) * 0.3183 * 0.5;
      col += tr * al * hazed(light * 0.95, rd, t);
      tr *= 1.0 - al;
    }
    t += ds;
  }
  return vec4(col, 1.0 - tr);
}
vec3 front(vec3 rd, vec3 c) {
  vec4 w = wilson(rd);
  c = c * (1.0 - w.a) + w.rgb * uExpo;
  if (gCuT <= uFar) c = c * (1.0 - gCu.a) + gCu.rgb * uExpo;
  return c;
}`;

/** The picture fades out over the shot's last seconds. */
const fadeOut = (length, over = 5) => t => 1 - ease(length - over, length - 0.5, t);

/** When the megaton's shock reaches the aircraft, and the shake it gives the camera, in metres at the blast. */
const seaHit = shockOf(1100).arrival(55800);
const jolt = t => (t < seaHit ? 0 : 260 * Math.exp(-(t - seaHit) / 1.1) * Math.sin((t - seaHit) * 21));
/** The megaton's smoke thins as its cloud grows: the march's gain keeps it in sight. */
const seaGain = t => 1 + (t / 13) ** 1.6;
/** A value read from a table of [time, value] pairs, straight between them. */
const along = (table, t) => {
  let i = 1;
  while (i < table.length - 1 && table[i][0] < t) i++;
  const [t0, v0] = table[i - 1], [t1, v1] = table[i];
  return v0 + (v1 - v0) * Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
};
/** The megaton cloud's top and its cap's radius, measured from its gas. */
const SEA_TOP = [[0, 3500], [10, 3550], [30, 5350], [60, 8550], [100, 11600], [130, 13350], [160, 14800], [195, 15900]];
const SEA_CAP = [[0, 750], [10, 750], [30, 1100], [60, 2350], [100, 2600], [130, 2950], [160, 3250], [195, 3500]];

/** Every blast, the drafts too. */
export const ALL = [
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
      g.uCool.value = 1; g.uFoot.value.set(-0.3, 0.5, 1.6); g.uCold.value = 0;
    },
  },
  {
    id: 'sea',
    name: 'Megaton over the open sea, from an aircraft',
    // 1.1 megatons, 2.6 km up: the fireball never touches the water, so the cloud is white.
    kt: 1100, height: 2600, length: 200, lead: 3, step: 1 / 20, planet: true,
    gas: { nr: 256, ny: 512, cell: 50, memory: 400 },
    life: 22,
    sources: { smoke: 1.6, heat: 0.75, hold: 0.5, swell: 8, kick: 0, push: 60, dustReach: 6000, scour: 3500, byWind: 0, steady: 0, feed: [30, 160] },
    uniforms: { uBurst: 2600 },
    light: { sunDeg: 38, sunAz: 75, eyeKm: 9.5, air: { haze: 1 / 160, hazeKm: 1.2, smoke: 0 }, expo: 0.44, ground: [0.05, 0.09, 0.14] },
    camera: {
      yaw: -8, pitch: 0, dist: 55000, height: 9500, floor: 500,
      // The aircraft flies on; its shake is the shock, which reaches it late.
      yawOf: t => 0.08 * t,
      aim: t => [0, 2600 + 4600 * ease(10, 160, t) + jolt(t), 0],
      fov: t => 13 + 19 * ease(6, 150, t),
    },
    // The hot core climbs with the cloud, and its light with it.
    riseOf: t => 55 * Math.max(0, Math.min(t, 60) - 5),
    glow: 0.5, iris: { k: 0.5, p: 0.86, close: 0.06, open: 2.5 }, glare: [0.5, 0.012], shell: { k: 1, reach: 9000 },
    scene: OCEAN,
    out: fadeOut(200),
    look(e, t) {
      const U = e.U, gain = seaGain(t);
      U.uGain.value = gain;
      const top = along(SEA_TOP, t), R = along(SEA_CAP, t);
      U.uCap.value.set(top - 2.1 * R, 1.2 * R, 2.4);
      U.uLobe.value.set(250 + 450 * ease(4, 150, t), 0.5, 0.3, 0.14);
      U.uDens.value.set(0.006, 0.55, 0.12, 0.16);
      U.uLean.value.set(1.2 * t, 0.5 * t, 0.6 * t, -0.4 * t);
      U.uWarp.value.set(Math.min(900, 100 + 7 * t), 15000, 1500);
      U.uBound.value.set(2.2 * R + 1500, top + 2000, 96);
      U.uHot.value.set(0.8, 0.4, 0.42 * ease(2, 20, t));
      U.uNitro.value = 0.6 * (1 - ease(35, 150, t));
      U.uTintSmoke.value.set(0.93, 0.9, 0.87);
      U.uTintMist.value.set(0.97, 0.97, 0.98);
      U.uClear.value.set(160000, 120000, 80000);
      U.uSm.value.set(2, 1, 0.59, 0.15);
      U.uSoft.value.set(0.35, 0.45);
    },
    drive(e, t) {
      const g = e.gas.u;
      g.uForce.value.set(1.0, 0.15, 0.002, 0.5);
      g.uLoad.value.set(0.01, 0, 0.01);
      // The air is layered: the cloud stops and spreads under the lid, 11 km up.
      g.uStrat.value.set(3e-6, 6e-5, 10500, 12500); g.uCold.value = -2;
      g.uFade.value.set(0.0006, 0.0008, 0.002, 0.004);
      g.uFall.value.set(1, 0);
      g.uMix.value.set(0.3 + 0.9 * ease(10, 60, t), 0.3 + 0.9 * ease(10, 60, t));
      g.uCool.value = 0.3; g.uFoot.value.set(-1.2, -0.6, 2.4);
      // Damp air near the sea and thin ice air high up: lifted, both turn to mist.
      g.uMoistA.value.set(1500, 600, 1, 260);
      g.uMoistB.value.set(7500, 1100, 0.8, 500);
      // The march makes thin smoke easy to see; the mist must not grow with it.
      g.uMoistK.value.set(0.9 / seaGain(t), 0.5 / seaGain(t));
    },
  },
];

/** The finished blasts. */
export const SHOTS = ALL.filter(s => !s.draft);
