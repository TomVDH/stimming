// Load order: station/shed runs first.
import './shed.ts';
import * as THREE from 'three';
import { OUTU } from '../world/land.ts';
import { HAZE } from '../sky/haze.ts';
import { STNL, platform } from './platform.ts';

// People waiting on an open platform: Frietkot's flat figures, as in the shed.
// The page sets CROWD: x is the share of people shown, y is 1 at a halt.
export const CROWD = { value: new THREE.Vector2(0.5, 0) };
export const people = new THREE.Mesh();
people.visible = false;
{
  const { FIG_GLSL } = await import('../../../frietkot/figures.js') as { FIG_GLSL: string };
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
  const n = spots.length, pos = new Float32Array(n * 4), vars = new Float32Array(n * 4);
  // Builds and poses for people waiting, as in the shed.
  const BUILDS = [0, 0, 1, 2, 3, 4, 5, 6, 7, 8], POSES = [0, 1, 1, 2, 3, 3, 4];
  spots.forEach(([x, z, s], i) => {
    pos.set([x, TOP, z, s], i * 4);
    vars.set([BUILDS[Math.floor(r() * BUILDS.length)], POSES[Math.floor(r() * POSES.length)], r() * 10, r() < 0.5 ? 1 : -1], i * 4);
  });
  const geo = new THREE.InstancedBufferGeometry();
  geo.copy(new THREE.PlaneGeometry(1.4, 2.0).translate(0, 1.0, 0) as unknown as THREE.InstancedBufferGeometry);
  geo.instanceCount = n;
  geo.setAttribute('aPos', new THREE.InstancedBufferAttribute(pos, 4));
  geo.setAttribute('aVar', new THREE.InstancedBufferAttribute(vars, 4));
  people.geometry = geo;
  people.material = new THREE.ShaderMaterial({
    uniforms: { ...OUTU, uCrowd: CROWD },
    alphaToCoverage: true,
    vertexShader: /* glsl */`
    attribute vec4 aPos, aVar;
    uniform vec2 uCrowd;
    uniform vec2 uStn;
    uniform vec4 uPlat;
    uniform float uDay;
    varying vec2 vQ;
    varying vec3 vP;
    varying vec4 vVar;
    float h1(float v) { return fract(sin(v * 12.9898) * 43758.5453); }
    void main() {
      vVar = aVar;
      vQ = vec2(position.x * aVar.w, position.y) / aPos.w;
      // Each station draws its own crowd from the same spots; night thins it.
      float k = aVar.z * 7.31 + uStn.x * 0.0137;
      vec3 a = aPos.xyz + vec3((h1(k + 3.1) - 0.5) * 8.0, 0.0, 0.0);
      bool off = h1(k) > uCrowd.x * mix(0.45, 1.0, uDay) || abs(a.x) > uPlat.y - 8.0;
      // A halt's slab is short and narrow.
      off = off || (uCrowd.y > 0.5 && (a.z < -6.0 || abs(a.x) > 70.0));
      // Upright cards: they turn to the lens round the vertical only.
      vec3 right = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
      vec4 w = modelMatrix * vec4(a, 1.0);
      vP = w.xyz + right * position.x + vec3(0.0, position.y, 0.0);
      gl_Position = off ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vP, 1.0);
    }`,
    fragmentShader: /* glsl */`
    uniform float uTime;
    varying vec2 vQ;
    varying vec3 vP;
    varying vec4 vVar;
    ${HAZE}
    ${STNL}
    ${FIG_GLSL}
    void main() {
      vec2 hand;
      float d = walker(vQ, 0.0, 0.0, 0.0, -1.0, vVar.x, vVar.y, uTime, vVar.z, hand);
      float aa = max(fwidth(d), 0.004);
      float a = smoothstep(aa + 0.008, -aa - 0.008, d);
      if (a < 0.02) discard;
      // A dark shape with a thin rim: the sky by day, the canopy strips and masts by night.
      float rim = smoothstep(-0.05, 0.0, d);
      vec3 light = skyA(0.8) * 1.4 * uDay + stnLight(vP, vec3(0.0, 0.3, 0.95)) * 0.8;
      // Open daylight wants a faint rim; the sky also fills the body a little.
      float rk = mix(0.5, 0.1, uDay);
      vec3 c = vec3(0.012) + light * (0.035 + rk * rim) + skyA(0.5) * 0.05 * uDay + light * 0.03 * (1.0 - smoothstep(0.2, 1.2, vQ.y));
      vec3 V = normalize(vP - cameraPosition);
      gl_FragColor = vec4(mix(c, hazeCol(V, vP), hazeAmt(vP)), a);
    }`,
  });
  people.frustumCulled = false;
  platform.add(people);
}
