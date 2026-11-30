// The scene: the two rigs, a flat sea, the key light and the clock.
// Steps 2 and 3 of the plan replace the flat sea and the plain sky.
import { Color, DirectionalLight, Fog, HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene } from 'three';
import { dayClock, HOURS } from '../../../shared/daytime.js';
import { qs, saved } from '../setup.ts';
import { buildRig } from './rig.ts';

export const scene = new Scene();
export const camera = new PerspectiveCamera(38, 1, 1, 30000);

export const rig = buildRig();
scene.add(rig.group);
// The far rig stands 3 km out, left of the close rig, for scale.
export const farRig = buildRig();
farRig.group.position.set(-1860, 0, -2200);
farRig.group.rotation.y = 0.7;
scene.add(farRig.group);

const sea = new Mesh(new PlaneGeometry(60000, 60000), new MeshStandardMaterial({ color: 0x1b2a33, roughness: 0.55, metalness: 0 }));
sea.rotation.x = -Math.PI / 2;
scene.add(sea);

const key = new DirectionalLight(0xffffff, 1);
const fill = new HemisphereLight(0xffffff, 0x0a0d10, 1);
scene.add(key, key.target, fill);
const back = new Color();
scene.background = back;
// The fog carries the horizon colour, so the far rig sits in the air.
const fog = new Fog(0x000000, 300, 9000);
scene.fog = fog;

/* ---------- hour ---------- */
// 'now' follows the device clock; every other value is a preset in HOURS.
export type HourKey = 'now' | keyof typeof HOURS;
const isHour = (v: string | null): v is HourKey => v === 'now' || (v != null && v in HOURS);
const asked = qs.get('hour'), kept = saved('hour');
export const hour0: HourKey = isHour(asked) ? asked : isHour(kept) ? kept : 'now';
export const clock = dayClock({ hour: hour0 === 'now' ? HOURS.day : HOURS[hour0], tau: 0.6 });
export function setHour(v: HourKey, snap = false) {
  clock.follow(v === 'now');
  if (v !== 'now') clock.to(v);
  if (snap) { clock.step(0); clock.snap(); }
}
setHour(hour0, true);

// Sets the sky colour and the lights from the clock's hour.
export function applyDay() {
  const d = clock.at(), s = d.sky;
  back.setRGB(s.mid[0], s.mid[1], s.mid[2]);
  fog.color.setRGB(s.band[0], s.band[1], s.band[2]);
  // The sun is the key by day; the moon takes over at night.
  const from = d.sunUp >= d.moonUp ? d.sun : d.moon;
  key.position.set(from[0], Math.max(0.05, from[1]), from[2]).multiplyScalar(1000);
  key.color.setRGB(d.light[0], d.light[1], d.light[2]);
  key.intensity = 3 * d.level;
  fill.color.setRGB(d.ambient[0], d.ambient[1], d.ambient[2]);
  fill.intensity = 1.2;
}
