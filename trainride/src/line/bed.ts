// Load order: station/platform runs first.
import '../station/platform.ts';
import * as THREE from 'three';
import { NL, out } from '../world/base.ts';
import { solid } from '../station/platform.ts';

/* The track bed: an embankment with the second track, then a slope down to the land. */
// The bed follows the camera; ballast and sleepers blur with the smear.
export const bed = new THREE.Group();
out.add(bed);
{
  const top = new THREE.PlaneGeometry(500, 9.5).rotateX(-Math.PI / 2).translate(0, -2.5, -5.25);
  const slope = new THREE.PlaneGeometry(500, 7.2).rotateX(-Math.PI / 2).rotateX(Math.atan2(-3.5, 6.2)).translate(0, -4.25, -13.1);
  const body = /* glsl */`
  // On a bridge the bank gives way to the deck: nothing stands past its edge.
  if (brIn(vP.x) > 0.0 && (N.y < 0.95 || vP.z < -8.3)) discard;
  // A road deck overhead shades the bed by day.
  shade *= 1.0 - 0.85 * max(step(abs(vP.x - uOv.x), uOv.y), step(abs(vP.x - uOv.z), uOv.w));
  // zc runs across the second track from its centre line, 5.6 m out.
  float zc = vP.z + 5.6;
  float s = uSmear;
  // Ballast, filtered: rotated layers of gradient noise, no cell grid.
  // Each layer fades by its own footprint: along the track (pixel plus motion smear) and across it.
  // Detail goes along x first, so at speed the stones become clean streaks; far off all fades to the mean.
  float stones = 0.55;
  {
    float a = 1.0, fq = 9.0;
    for (int o = 0; o < 4; o++) {
      float ang = 0.6 + float(o) * 1.3;
      vec2 r = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * vP.xz;
      // The footprint in noise cells: along x it includes the shutter's smear.
      float fx = (fwidth(vP.x) + s) * fq, fz = fwidth(vP.z) * fq;
      float keepX = 1.0 - smoothstep(0.35, 0.9, fx), keepZ = 1.0 - smoothstep(0.35, 0.9, fz);
      float full = gnoise(r * fq);
      // With the along-track detail blurred away, only the across-track variation stays.
      float streak = gnoise(vec2(float(o) * 13.0, vP.z * fq));
      stones += 0.32 * a * mix(streak * keepZ * 0.7, full, keepX) * keepZ;
      a *= 0.6; fq *= 2.1;
    }
  }
  // Warm grey ballast, a touch lighter toward the dusty far edge.
  alb = vec3(0.15, 0.135, 0.115) * (0.45 + 0.75 * clamp(stones, 0.0, 1.2)) * (1.0 + 0.15 * smoothstep(1.5, -3.5, zc));
  if (N.y > 0.95) {
    // Concrete sleepers every 0.6 m: a box convolved with the motion box.
    float dx = abs(fract(vP.x / 0.6 + 0.5) - 0.5) * 0.6;
    float cov = clamp((0.26 + s + 0.001 - dx * 2.0) / (2.0 * s + 0.002), 0.0, 1.0) * min(1.0, 0.26 / (s + 0.001));
    // Far off, the sleepers settle to their average cover before they can shimmer.
    cov = mix(cov, 0.26 / 0.6, smoothstep(0.25, 0.6, fwidth(vP.x / 0.6)));
    float onS = step(abs(zc), 1.3);
    alb = mix(alb, vec3(0.2, 0.195, 0.19) * (0.92 + 0.08 * vnoise(vP.xz * 30.0)), cov * onS);
    // Each rail sits on a dark rubber pad held by two steel clips.
    float rd = min(abs(zc - 0.7175), abs(zc + 0.7175));
    alb = mix(alb, vec3(0.06), cov * onS * smoothstep(0.11, 0.09, rd));
    // Each rail shades the ballast right under and beside it.
    alb *= 1.0 - 0.4 * exp(-rd * rd / 0.006);
    // A concrete cable trough runs along the bed between the tracks.
    alb = mix(alb, vec3(0.32, 0.31, 0.29), smoothstep(0.26, 0.2, abs(zc - 2.9)) * 0.8);
    // Weeds and grass take the far verge, so the bed melts into the slope.
    // A tunnel holds no grass.
    float verge = smoothstep(-2.6, -4.0, zc + (vnoise(vec2(vP.x * 0.8, 1.0)) - 0.5) * 0.8) * step(brIn(vP.x), 0.0) * (1.0 - tunIn(vP.x));
    alb = mix(alb, vec3(0.08, 0.15, 0.04) * (0.8 + 0.4 * mix(vnoise(vP.xz * 3.0), 0.5, smoothstep(0.3, 0.8, (fwidth(vP.x) + s) * 3.0))), verge);
  } else {
    // The slope is grass, with a little stone near its top.
    alb = mix(alb, vec3(0.08, 0.15, 0.04) * (0.85 + 0.3 * vnoise(vP.xz * 2.0)), smoothstep(-2.6, -3.4, vP.y) * (1.0 - tunIn(vP.x)));
  }
  // Rain wets the bed: the stones darken and the sleepers take a sky sheen.
  alb *= 1.0 - 0.3 * uWet;
  float Fb = 0.02 + 0.98 * pow(1.0 - max(dot(N, -V), 0.0), 5.0);
  glow += skyCol(reflect(V, N)) * Fb * uWet * 0.25 * uDay;`;
  for (const g of [top, slope]) {
    const m = new THREE.Mesh(g, solid(body));
    m.frustumCulled = false;
    bed.add(m);
  }
  // The rails: real 15 cm profiles; a polished head over a rust-brown web.
  const railMat = solid(/* glsl */`
  if (N.y > 0.5) {
    // The head shines: it mirrors the sky by day and the carriage windows by night.
    alb = vec3(0.5, 0.5, 0.5) * (0.85 + 0.15 * vnoise(vec2(vP.x * 0.4, vP.z * 90.0)));
    vec3 R = reflect(V, N);
    float F = 0.3 + 0.7 * pow(1.0 - max(-V.y, 0.0), 4.0);
    glow += (skyCol(R) * 0.8 * uDay + vec3(1.0, 0.8, 0.6) * trainLight(vP) * 0.5 + stnLight(vP, vec3(0.0, 1.0, 0.0)) * 0.08) * F;
    // Metallic glint, stretched along the rail as polished steel shows it.
    vec3 Ra = normalize(vec3(R.x * 0.25, R.y, R.z));
    float gl = 0.0;
    for (int i = 0; i < ${NL}; i++) {
      vec3 Ld = uLP[i].xyz - vP;
      vec3 La = normalize(vec3(Ld.x * 0.25, Ld.y, Ld.z));
      gl += uLP[i].w * pow(max(dot(Ra, La), 0.0), 90.0) * 6.0 / (1.0 + dot(Ld, Ld) * 0.01);
    }
    glow += LAMPC * gl;
    glow += vec3(0.7, 0.76, 0.88) * pow(max(dot(Ra, normalize(vec3(uMoon.x * 0.25, uMoon.y, uMoon.z))), 0.0), 220.0) * 2.0 * (1.0 - uDay);
    glow += sunC() * pow(max(dot(Ra, normalize(vec3(uSun.x * 0.25, uSun.y, uSun.z))), 0.0), 260.0) * 1.2 * uDay * (1.0 - uRain);
  } else {
    // The web and foot: rust, darker toward the ballast; the head's lip catches light.
    alb = vec3(0.16, 0.1, 0.07) * (0.8 + 0.3 * vnoise(vec2(vP.x * 2.0, vP.y * 40.0)));
    // The head overhangs the web, so the web sits in its shadow.
    float lip = smoothstep(-2.37, -2.35, vP.y);
    shade = mix(0.6, 1.0, lip);
    alb = mix(alb, vec3(0.3, 0.29, 0.28), lip);
  }
  alb *= 1.0 - 0.2 * uRain;`);
  for (const z of [-5.6 + 0.7175, -5.6 - 0.7175]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(500, 0.15, 0.07).translate(0, -2.5 + 0.11, z), railMat);
    m.frustumCulled = false;
    bed.add(m);
  }
}
