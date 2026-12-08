// Fine dust from the cut. The air carries it: the spinning work drags it round,
// eddies stir it, the warm lamp lifts it. It glows where the lamp beam lights it.
import {
  BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, NormalBlending, Points, ShaderMaterial, Vector3,
} from 'three';
import { renderer } from '../setup.ts';
import { state } from '../state.ts';
import { spot } from './lamp.ts';
import { camera, LEN, R0, scene } from './world.ts';
import { woodU } from '../wood.ts';

// Tuning, edited by the Dev sheet: how much dust one unit of cut wood makes.
export const DUST = { amount: 1 };
// The tool in hand scales the dust: a scraper makes most.
export const DUST_TOOL = { share: 1 };

// Motes are single grains; haze is a soft cloud of many.
const MOTES = 6000, HAZE = 300, N = MOTES + HAZE;
// Wood volume for one mote and for one haze puff.
const PER_MOTE = 0.00006, PER_HAZE = 0.0009;
// The share of the work's surface speed that the air near it takes.
const DRAG_AIR = 0.03;
// Where the warm lamp makes a slow updraft: under the shade, in x and z.
const SHADE = spot.position.clone();

const pos = new Float32Array(N * 3), data = new Float32Array(N * 4);
const vel = new Float32Array(N * 3), age = new Float32Array(N), life = new Float32Array(N), size = new Float32Array(N);
const geo = new BufferGeometry();
const aPos = new BufferAttribute(pos, 3), aData = new BufferAttribute(data, 4);
aPos.setUsage(DynamicDrawUsage);
aData.setUsage(DynamicDrawUsage);
geo.setAttribute('position', aPos);
// aData: alpha, size in scene units, seed, kind (0 mote, 1 haze).
geo.setAttribute('aData', aData);

const u = {
  uLamp: { value: SHADE }, uAxis: { value: spot.target.position.clone().sub(SHADE).normalize() },
  uCos: { value: new Vector3() }, uPower: { value: 1 },
  uColor: { value: new Color('#e2c49c') },
  uScale: { value: 1 },
  uPiece: { value: new Vector3(LEN / 2, R0, 0) },
};
const mat = new ShaderMaterial({
  uniforms: u,
  transparent: true, depthWrite: false, blending: NormalBlending,
  vertexShader: /* glsl */`
    attribute vec4 aData;
    uniform vec3 uLamp, uAxis, uCos, uPiece;
    uniform float uScale, uPower;
    varying float vA, vLight, vKind;
    void main() {
      vec3 p = position;
      vec3 toP = p - uLamp;
      float d = length(toP);
      // Inside the lamp cone the dust lights up; outside only the room lights it.
      float cone = smoothstep(uCos.x, uCos.y, dot(toP / d, uAxis));
      float fall = 1.0 / (1.0 + d * d * 0.6);
      // The work blocks the lamp: test the lamp ray against the blank.
      vec2 a = uLamp.yz, b = p.yz, ab = b - a;
      float k = clamp(-dot(a, ab) / dot(ab, ab), 0.0, 1.0);
      float lit = (length(a + ab * k) < uPiece.y && abs(mix(uLamp.x, p.x, k)) < uPiece.x) ? 0.0 : 1.0;
      vLight = 0.35 + 4.0 * uPower * cone * fall * lit;
      vA = aData.x;
      vKind = aData.w;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      float px = aData.y * uScale / -mv.z;
      // A grain under 1.5 px fades rather than shimmers.
      vA *= clamp(px / 1.5, 0.0, 1.0);
      gl_PointSize = clamp(px, 1.5, 180.0);
      if (vA < 0.003) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }`,
  fragmentShader: /* glsl */`
    uniform vec3 uColor;
    varying float vA, vLight, vKind;
    void main() {
      float r = length(gl_PointCoord - 0.5) * 2.0;
      // A grain is a soft dot; haze falls off like a gaussian.
      float a = vKind > 0.5 ? exp(-r * r * 3.5) * (1.0 - r) : smoothstep(1.0, 0.3, r);
      if (a < 0.004) discard;
      gl_FragColor = vec4(uColor * vLight, a * vA);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
const cloud = new Points(geo, mat);
cloud.frustumCulled = false;
cloud.userData.noShadow = true;
// Dust draws after the solid scene, over the work.
cloud.renderOrder = 2;
scene.add(cloud);

let nextMote = 0, nextHaze = MOTES, alive = 0, t = 0;
let owed = { mote: 0, haze: 0 };

// A free slot from `from` on: dead, or near the end of its life. -1 when the air is full.
function free(from: number, lo: number, n: number) {
  for (let k = 0; k < 48; k++) {
    const i = lo + ((from - lo + k) % n);
    if (life[i] <= 0 || age[i] > life[i] * 0.92) return i;
  }
  return -1;
}
function spawn(i: number, x: number, r: number, haze: boolean) {
  if (life[i] <= 0) alive++;
  // Dust leaves the cut in a loose puff at the front of the work.
  pos[i * 3] = x + (Math.random() - 0.5) * 0.12;
  pos[i * 3 + 1] = (Math.random() - 0.7) * 0.12;
  pos[i * 3 + 2] = r + 0.01 + Math.random() * 0.06;
  vel[i * 3] = (Math.random() - 0.5) * 0.3;
  vel[i * 3 + 1] = -(0.1 + Math.random() * 0.3) * Math.min(1, state.spin);
  vel[i * 3 + 2] = 0.1 + Math.random() * 0.3;
  age[i] = 0;
  life[i] = haze ? 6 + Math.random() * 5 : 18 + Math.random() * 14;
  size[i] = haze ? 0.12 + Math.random() * 0.12 : 0.004 + Math.random() * 0.006;
  data[i * 4 + 2] = Math.random();
  data[i * 4 + 3] = haze ? 1 : 0;
}

// The cut removed vol at axis position x, radius r.
export function puff(vol: number, x: number, r: number) {
  if (vol <= 0) return;
  owed.mote += vol * DUST.amount * DUST_TOOL.share / PER_MOTE;
  owed.haze += vol * DUST.amount * DUST_TOOL.share / PER_HAZE;
  // A full air takes no more: no grain is cut short.
  for (let n = 0; owed.mote >= 1 && n < 30; n++, owed.mote--) {
    const i = free(nextMote, 0, MOTES);
    if (i < 0) break;
    spawn(i, x, r, false);
    nextMote = (i + 1) % MOTES;
  }
  for (let n = 0; owed.haze >= 1 && n < 3; n++, owed.haze--) {
    const i = free(nextHaze, MOTES, HAZE);
    if (i < 0) break;
    spawn(i, x, r, true);
    nextHaze = MOTES + ((i - MOTES + 1) % HAZE);
  }
  owed.mote = Math.min(owed.mote, 4);
  owed.haze = Math.min(owed.haze, 1);
}

// The air at a point: the drag of the spinning work, slow eddies, the lamp's updraft.
const air = new Vector3();
const PALE = new Color(0xffffff);
function airAt(x: number, y: number, z: number) {
  const w = Math.PI * 2 * state.spin * DRAG_AIR;
  const d2 = Math.max(y * y + z * z, R0 * R0);
  // Outside the work the swirl falls off as a free vortex.
  const along = Math.abs(x) < LEN / 2 + 0.2 ? R0 * R0 / d2 : 0;
  air.set(0, -w * z * along, w * y * along);
  // Eddies: broad, slow, never still.
  air.x += 0.05 * (Math.sin(y * 1.1 + t * 0.13) + Math.cos(z * 0.9 - t * 0.11));
  air.y += 0.035 * (Math.sin(z * 1.3 + t * 0.12) + Math.cos(x * 0.8 + t * 0.09));
  air.z += 0.04 * (Math.sin(x * 1.0 - t * 0.15) + Math.cos(y * 0.9 + t * 0.08));
  // The hot shade lifts the air under it.
  const dx = x - SHADE.x, dz = z - SHADE.z;
  if (y < SHADE.y - 0.15) air.y += 0.05 * Math.exp(-(dx * dx + dz * dz) * 3);
  // Cool air over the beam holds the dust down under the shade.
  air.y -= Math.max(0, y - 0.8) * 0.4;
  return air;
}

export function stepDust(dt: number) {
  if (!alive) return;
  t += dt;
  // Grains answer the air slowly, so they glide.
  const relax = 1 - Math.exp(-dt * 0.9);
  for (let i = 0; i < N; i++) {
    if (life[i] <= 0) continue;
    age[i] += dt;
    if (age[i] >= life[i]) { life[i] = 0; data[i * 4] = 0; alive--; continue; }
    const j = i * 3;
    const a = airAt(pos[j], pos[j + 1], pos[j + 2]);
    // Each grain wanders on its own and settles very slowly.
    const sd = data[i * 4 + 2] * 40, ta = t + sd;
    vel[j] += (a.x + 0.025 * Math.sin(ta * 0.7 + sd) - vel[j]) * relax;
    vel[j + 1] += (a.y - 0.012 + 0.02 * Math.sin(ta * 0.53 + 2 * sd) - vel[j + 1]) * relax;
    vel[j + 2] += (a.z + 0.025 * Math.cos(ta * 0.61 + 3 * sd) - vel[j + 2]) * relax;
    pos[j] += vel[j] * dt;
    pos[j + 1] += vel[j + 1] * dt;
    pos[j + 2] += vel[j + 2] * dt;
    // Grains do not enter the work.
    const rr = Math.hypot(pos[j + 1], pos[j + 2]);
    if (rr < R0 && Math.abs(pos[j]) < LEN / 2) {
      const k = R0 / Math.max(rr, 1e-4);
      pos[j + 1] *= k; pos[j + 2] *= k;
    }
    const f = age[i] / life[i];
    const haze = data[i * 4 + 3] > 0.5;
    // Fade in, hold, then a long soft fade; haze spreads as it fades.
    data[i * 4] = Math.min(1, f * 10) * (1 - smooth(0.45, 1, f)) * (haze ? 0.1 : 0.85);
    data[i * 4 + 1] = size[i] * (haze ? 1 + f * 2.5 : 1);
  }
  aPos.needsUpdate = true;
  aData.needsUpdate = true;
}
export const dustAlive = () => alive > 0;
function smooth(a: number, b: number, x: number) {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
}
// The lamp, the lens and the canvas size feed the shader before each draw.
export function syncDust() {
  // Dust is the early wood's colour, a little paler.
  u.uColor.value.copy(woodU.uEarly.value).lerp(PALE, 0.25);
  u.uCos.value.set(Math.cos(spot.angle), Math.cos(spot.angle * (1 - spot.penumbra)), 0);
  // The default lamp power is 18.
  u.uPower.value = spot.intensity / 18;
  u.uScale.value = renderer.domElement.height * 0.5 * camera.projectionMatrix.elements[5];
}
export function clearDust() {
  life.fill(0);
  data.fill(0);
  aData.needsUpdate = true;
  alive = 0;
  owed = { mote: 0, haze: 0 };
}
