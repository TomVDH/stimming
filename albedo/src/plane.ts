// The airplane: the shared airframe (shared/airframe.ts), painted in the city's light.
// Trip 1 flies level over the towers; trip 2 comes in to land over the terrace.
import * as THREE from 'three';
import { AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, ShaderMaterial, Vector3 } from 'three';
import type { PerspectiveCamera } from 'three';
import { airframe, BODY, DARK, landing, LIGHTS, METAL, pose, RED, TRIPS } from '../../shared/airframe.js';
import { U } from './setup.ts';
import { LIGHT_GLSL, LIGHT_U } from './sky.ts';
import { DECK_Y, QUAY_LOOK } from './view.ts';

// The terrace's metres in the world: the terrace group turns by -QUAY_LOOK.
const c = Math.cos(QUAY_LOOK), s = Math.sin(QUAY_LOOK);
const world = (x: number, y: number, z: number) => [c * x - s * z, y + DECK_Y, s * x + c * z];
const PU = { uT: { value: 0 }, uPx: { value: 0.001 } };

const PAINT_VS = /* glsl */`
attribute float aPart;
varying vec3 vN, vQ, vP;
varying float vPart;
void main() {
  vN = mat3(modelMatrix) * normal;
  vQ = position;
  vPart = aPart;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vP = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const PAINT_FS = /* glsl */`
varying vec3 vN, vQ, vP;
varying float vPart;
uniform vec3 uKeyD, uKeyC, uBounce;
uniform float uLampK;
${LIGHT_GLSL}
bool isPart(float n) { return abs(vPart - n) < 0.5; }
void main() {
  vec3 N = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), toP = vP - uCam, V = normalize(toP);
  // Cabin windows 0.53 m apart, and the flight deck's glass; far off they fade to their mean.
  float fw = fwidth(vQ.z), cabin = step(abs(vQ.y - 0.5), 0.17) * step(abs(vQ.z - 0.4), 12.4);
  float pane = mix(step(abs(fract(vQ.z / 0.53) - 0.5), 0.23), 0.46, clamp(fw * 3.0, 0.0, 1.0)) * cabin;
  float deckGlass = step(abs(vQ.y - 0.62) + (vQ.z - 15.6) * 0.12, 0.26) * smoothstep(15.0, 15.05, vQ.z) * step(vQ.z, 16.6);
  float glass = isPart(${BODY}.0) ? max(pane, deckGlass) : 0.0;
  vec3 base = isPart(${RED}.0) ? vec3(0.62, 0.035, 0.03) : isPart(${DARK}.0) ? vec3(0.025) : isPart(${METAL}.0) ? vec3(0.4) : vec3(0.8);
  base = mix(base, vec3(0.02), glass);
  vec3 lit = uKeyC * max(dot(N, uKeyD), 0.0) + fillAt(N) * (N.y * 0.35 + 0.65) + uBounce * (0.5 - 0.5 * N.y) * 0.5;
  // Gloss paint: the sky at a glance, and the sun's own highlight.
  vec3 R = reflect(V, N);
  float F = pow(1.0 - max(dot(N, -V), 0.0), 5.0) * 0.6 + (isPart(${DARK}.0) ? 0.01 : 0.045);
  vec3 sky = cloudy(normalize(vec3(R.x, max(R.y, 0.01), R.z))) * smoothstep(-0.3, 0.1, R.y);
  vec3 sun = uKeyC * exp((1.0 - dot(R, uKeyD)) * -500.0) * 14.0;
  vec3 col = base * lit + (sky + sun) * F + vec3(1.0, 0.8, 0.5) * glass * uLampK * 0.35;
  vec3 clear = clearAt(vP);
  gl_FragColor = vec4(mix(hazeAt(V, clear), col, clear), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// Each light is a soft disc that faces the eye and never falls under three pixels.
// aSpot.z is its kind: 0 burns, 1 is a strobe, 2 a beacon, 3 a landing light that looks ahead.
const GLOW_VS = /* glsl */`
attribute vec3 aHue, aSpot;
varying vec3 vHue, vAir;
varying vec2 vUvq;
varying float vLevel;
uniform float uT, uPx, uLampK;
${LIGHT_GLSL}
bool isKind(float n) { return abs(aSpot.z - n) < 0.5; }
void main() {
  vec3 C = (modelMatrix * vec4(position, 1.0)).xyz, toEye = uCam - C;
  float dist = length(toEye);
  vec3 fwd = normalize((modelMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
  float beat = fract(uT / 1.1), strobe = step(beat, 0.05) + step(abs(beat - 0.14), 0.025), beacon = pow(max(sin(uT * 5.2), 0.0), 12.0);
  float ahead = pow(max(dot(fwd, toEye / dist), 0.0), 12.0);
  // A lamp's level against the day: the landing light beats the sky, the rest show from dusk.
  vLevel = (isKind(3.0) ? ahead * mix(16.0, 1.6, uLampK) : isKind(1.0) ? strobe * 4.0 : isKind(2.0) ? beacon * 1.2 : uLampK * 1.4 + 0.12) * (uLampK * 0.6 + 0.4);
  float big = max(isKind(3.0) ? 1.7 : 0.28, uPx * dist * (isKind(3.0) ? 6.0 : 1.8));
  vHue = aHue;
  vUvq = aSpot.xy;
  vAir = clearAt(C);
  vec4 seen = viewMatrix * vec4(C, 1.0);
  gl_Position = projectionMatrix * (seen + vec4(aSpot.xy * big, big * 1.5, 0.0));
}`;
const GLOW_FS = /* glsl */`
varying vec3 vHue, vAir;
varying vec2 vUvq;
varying float vLevel;
void main() {
  float r = dot(vUvq, vUvq), k = (exp(r * -22.0) + exp(r * -5.0) * 0.1) * smoothstep(1.0, 0.6, r);
  gl_FragColor = vec4(vHue * vLevel * k * (vAir * 0.8 + 0.2), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function makePlane() {
  const group = new Group(), kept: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(o: T) => { kept.push(o); return o; };
  const uniforms = { ...U, ...LIGHT_U, ...PU };
  const paint = keep(new ShaderMaterial({ vertexShader: PAINT_VS, fragmentShader: PAINT_FS, uniforms, side: DoubleSide }));
  const jet = new Mesh(keep(airframe(THREE)), paint), gear = new Mesh(keep(landing(THREE)), paint);
  const g = keep(new BufferGeometry());
  const put = (name: string, n: number, f: (l: typeof LIGHTS[number], i: number) => number[]) =>
    g.setAttribute(name, new BufferAttribute(new Float32Array(LIGHTS.flatMap(l => [0, 1, 2, 3].flatMap(i => f(l, i)))), n));
  put('position', 3, l => l[0]);
  put('aHue', 3, l => l[1]);
  put('aSpot', 3, (l, i) => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, l[2]]);
  g.setIndex(LIGHTS.flatMap((_, i) => [0, 1, 2, 1, 3, 2].map(j => i * 4 + j)));
  const glow = keep(new ShaderMaterial({ vertexShader: GLOW_VS, fragmentShader: GLOW_FS, uniforms, blending: AdditiveBlending, transparent: true, depthWrite: false, side: DoubleSide }));
  const lamps = new Mesh(g, glow);
  for (const m of [jet, gear, lamps]) { m.frustumCulled = false; group.add(m); }
  group.visible = false;

  let trip = 0, t = 0;
  const place = () => {
    group.visible = !!TRIPS[trip];
    if (!group.visible) return;
    const p = pose(trip, t, world);
    group.position.set(p.at[0], p.at[1], p.at[2]);
    group.lookAt(new Vector3(p.look[0], p.look[1], p.look[2]));
    group.rotateZ(p.roll);
    gear.visible = trip === 2;
  };
  return {
    group,
    /** 0 off, 1 distant, 2 overhead. */
    set(next: number) { if (next !== trip) { trip = next; t = TRIPS[trip]?.open ?? 0; place(); } },
    get on() { return trip > 0; },
    /** Moves it on by dt seconds; camera sets the lights' smallest size. */
    move(dt: number, camera: PerspectiveCamera, height: number) {
      PU.uT.value += dt;
      PU.uPx.value = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(1, height);
      if (!trip) return;
      t = (t + dt) % TRIPS[trip].long;
      place();
    },
    dispose() { kept.splice(0).forEach(o => o.dispose()); },
  };
}
