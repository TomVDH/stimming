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

/** The picture fades out over the shot's last seconds. */
const fadeOut = (length, over = 5) => t => 1 - ease(length - over, length - 0.5, t);

export const SHOTS = [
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
];
