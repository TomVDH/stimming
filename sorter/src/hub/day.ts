// One hour drives the sun, the sky glass, the haze, the lamps and the shadows.
import { Color, Vector3 } from 'three';
import { dayClock } from '../../../shared/daytime.js';
import { renderer } from '../setup.ts';
import { fill, key, scene } from './build.ts';
import { skyMats } from '../hall/roof.ts';
import { AIR, air, SHAFT } from './air.ts';
import { dust } from './dust.ts';
import { setLamplight } from './lamplight.ts';
import { setGlow } from './glow.ts';
import { cut, SHOTS } from './cuts.ts';

export const TIMES = { dawn: 7.2, day: 11.5, dusk: 16.8, night: 23 };
export type TimeId = keyof typeof TIMES;
export const isTime = (v: string | null): v is TimeId => !!v && v in TIMES;
export const clock = dayClock({ hour: TIMES.dusk });
// Gains the Dev sheet edits.
export const GAIN = { sun: 3.1, fill: 1.15, glass: 1 };

const rgb = (hex: number) => new Color(hex);
const WARM = rgb(0xff9a48), NOON = rgb(0xfff3e2), MOONLIGHT = rgb(0x7f9bd8);
const HAZE_NIGHT = rgb(0x070a12), HAZE_DAY = rgb(0x8d9db8), HAZE_LOW = rgb(0xa8775a);
const GLASS_NIGHT = rgb(0x0b1430), GLASS_DAY = rgb(0xcfe4ff), GLASS_LOW = rgb(0xffc48a);
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ramp = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const dir = new Vector3(), to = new Vector3(), at = new Vector3(), corner = new Vector3();
const haze = new Color();

// The point a ride follows, while one runs.
let focus: { x: number, z: number } | null = null;
export function followShadow(at: { x: number, z: number } | null) {
  focus = at;
  fitShadow();
}
// Fits the shadow map to the view: a near view gets fine shadows.
export function fitShadow() {
  const s = SHOTS[cut.at], area = focus ? undefined : s.area;
  const near = focus ?? (Math.hypot(s.eye[0] - s.look[0], s.eye[2] - s.look[2]) < 20 ? { x: s.look[0], z: s.look[2] } : null);
  const close = !!near;
  const [x0, x1, z0, z1] = area ?? (near
    ? [near.x - 22, near.x + 22, near.z - 24, near.z + 26]
    : [-72, 72, -230, 46]);
  at.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
  key.target.position.copy(at);
  key.position.copy(at).addScaledVector(dir, 1400);
  key.target.updateMatrixWorld();
  const cam = key.shadow.camera;
  cam.position.copy(key.position);
  cam.lookAt(at);
  cam.updateMatrixWorld();
  const min = new Vector3(1e9, 1e9, 1e9), max = new Vector3(-1e9, -1e9, -1e9);
  for (const x of [x0, x1]) for (const y of [-1, close ? 12 : 41]) for (const z of [z0, z1]) {
    corner.set(x, y, z).applyMatrix4(cam.matrixWorldInverse);
    min.min(corner); max.max(corner);
  }
  // A near plane at the light keeps the roof in the map.
  Object.assign(cam, { left: min.x, right: max.x, bottom: min.y, top: max.y, near: 1, far: -min.z + 2 });
  cam.updateProjectionMatrix();
  renderer.shadowMap.needsUpdate = true;
}

export function applyDay() {
  const d = clock.at();
  const sunUp = d.sun[1] > 0.02;
  to.fromArray(sunUp ? d.sun : d.moon);
  // A low floor keeps the shadow camera well behaved.
  dir.set(to.x, Math.max(0.16, to.y), to.z).normalize();
  // A low sun turns warm.
  const low = d.day * (1 - ramp(0.18, 0.75, d.sun[1]));
  key.color.copy(MOONLIGHT).lerp(NOON, d.day).lerp(WARM, low);
  key.intensity = GAIN.sun * (0.12 + 0.88 * d.day);
  fill.color.setRGB(0.55, 0.65, 0.9).lerp(rgb(0xc8dcff), d.day).lerp(WARM, low * 0.3);
  fill.intensity = GAIN.fill * (0.55 + 0.45 * d.day);
  scene.environmentIntensity = 0.12 + 0.4 * d.day;
  haze.copy(HAZE_NIGHT).lerp(HAZE_DAY, d.day).lerp(HAZE_LOW, low * 0.8);
  (scene.background as Color).copy(haze);
  scene.fog!.color.copy(haze);
  skyMats.glass.color.copy(GLASS_NIGHT).lerp(GLASS_DAY, d.day).lerp(GLASS_LOW, low * 0.85).multiplyScalar(GAIN.glass * (1 + d.day * 0.6));
  const lamps = ramp(0.15, 0.85, d.lamps);
  skyMats.lamp.color.setRGB(0.95, 0.97, 1).multiplyScalar(0.18 + 1.9 * lamps);
  setLamplight(lamps);
  setGlow(lamps);
  // The painted pools go when the real light comes.
  skyMats.pool.opacity = 0.08 * (1 - lamps);
  // Moonlight gives half of the day's shafts.
  const beam = Math.max(0.5 * (1 - d.day), d.day * ramp(0.05, 0.3, d.sun[1]) * (1 + low * 0.5));
  air.uAirSun.value.set(dir.x, dir.y, dir.z, 8 * SHAFT.gain * beam);
  air.uAirGlow.value.setFromColor(key.color);
  air.uAirLamp.value.set(0.95, 0.97, 1).multiplyScalar(0.035 * AIR.cones * lamps);
  air.uAirLook.value.set(AIR.streaks, Math.max(1, AIR.reach));
  // Dust takes the light of the sun and of the room, as a matt surface does.
  dust.uDustSun.value.copy(dir);
  dust.uDustKey.value.copy(key.color).multiplyScalar(key.intensity / Math.PI);
  dust.uDustFill.value.copy(fill.color).multiplyScalar(fill.intensity / Math.PI + 0.3 * scene.environmentIntensity);
  skyMats.stars.opacity = d.stars;
  fitShadow();
}
