// Load order: station/shed runs first.
import './shed.ts';
import * as THREE from 'three';
import { OUTU } from '../world/land.ts';
import { HAZE } from '../sky/haze.ts';
import { STNL, platform } from './platform.ts';
import { FIG_CARD_VS, FIG_GLSL, FIG_INK, WAIT_BUILDS, WAIT_POSES, figureCards } from '../../../shared/figures.js';
import type { FigureSpot } from '../../../shared/figures.js';

// People waiting on an open platform: the shared flat figures, as in the shed.
// The page sets CROWD: x is the share of people shown, y is 1 at a halt.
export const CROWD = { value: new THREE.Vector2(0.5, 0) };
export const people = new THREE.Mesh();
people.visible = false;
{
  // Its own stream keeps the world's seeded placements where they are.
  let seed = 7919;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const TOP = -1.9, BENCHX = [-57, -33, -9, 15, 39, 63];
  const spots: number[][] = [];
  // Half the groups wait near where the train stops; the rest spread down the platform.
  for (let g = 0; g < 46; g++) {
    const x = g % 2 ? (r() - 0.5) * 290 : (r() - 0.5) * 60, z = -2.7 - r() * 6.6;
    if (Math.abs(x) < 4 && z > -4.5) continue;
    if (z < -6.8 && BENCHX.some(b => Math.abs(b - x) < 1.4)) continue;
    const n = 1 + Math.floor(r() * r() * 4);
    for (let k = 0; k < n; k++) spots.push([x + (r() - 0.5) * 2.2, z + (r() - 0.5) * 1.4, 0.92 + r() * 0.14]);
  }
  const list: FigureSpot[] = spots.map(([x, z, sc]) => ({
    x, y: TOP, z, s: sc, build: WAIT_BUILDS[Math.floor(r() * WAIT_BUILDS.length)],
    pose: WAIT_POSES[Math.floor(r() * WAIT_POSES.length)], seed: r() * 10, flip: r() < 0.5 ? 1 : -1,
  }));
  const geo = figureCards(THREE, list);
  people.geometry = geo;
  people.material = new THREE.ShaderMaterial({
    uniforms: { ...OUTU, uCrowd: CROWD },
    alphaToCoverage: true,
    vertexShader: /* glsl */`
    uniform vec2 uCrowd;
    uniform vec2 uStn;
    uniform vec4 uPlat;
    uniform float uDay;
    varying vec3 vP;
    ${FIG_CARD_VS}
    float h1(float v) { return fract(sin(v * 12.9898) * 43758.5453); }
    void main() {
      // Each station draws its own crowd from the same spots; night thins it.
      float k = aVar.z * 7.31 + uStn.x * 0.0137;
      vec3 a = aPos.xyz + vec3((h1(k + 3.1) - 0.5) * 8.0, 0.0, 0.0);
      bool off = h1(k) > uCrowd.x * mix(0.45, 1.0, uDay) || abs(a.x) > uPlat.y - 8.0;
      // A halt's slab is short and narrow.
      off = off || (uCrowd.y > 0.5 && (a.z < -6.0 || abs(a.x) > 70.0));
      vP = figCard(a);
      gl_Position = off ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vP, 1.0);
    }`,
    fragmentShader: /* glsl */`
    uniform float uTime;
    varying vec3 vP;
    ${HAZE}
    ${STNL}
    ${FIG_GLSL}
    ${FIG_INK}
    void main() {
      // The rim takes the sky by day and the canopy strips and masts by night.
      vec3 light = skyA(0.8) * 1.4 * uDay + stnLight(vP, vec3(0.0, 0.3, 0.95)) * 0.8;
      vec4 f = figInk(uTime, light, skyA(0.5), uDay);
      if (f.a < 0.02) discard;
      vec3 V = normalize(vP - cameraPosition);
      gl_FragColor = vec4(mix(f.rgb, hazeCol(V, vP), hazeAmt(vP)), f.a);
    }`,
  });
  people.frustumCulled = false;
  platform.add(people);
}
