// The scene: the two cameras, the sun, the sky fill and the city.
import { Color, DirectionalLight, HemisphereLight, OrthographicCamera, PerspectiveCamera, Scene } from 'three';
import { dayClock, HOURS } from '../../shared/daytime.js';
import { reduced } from '../../shared/stim.js';
import { qs } from './setup.ts';
import { buildCity, TOKYO, WINDOWS } from './city/build.ts';
import { WET } from './city/wet.ts';
import { Haze } from './city/haze.ts';
import type { City } from './city/build.ts';
import { keepSide } from './city/site.ts';
import type { Site } from './city/site.ts';
import { findCrossings, junctionCentre, layout, withArmZebras } from './crowd/junction.ts';
import { Signals } from './city/signals.ts';
import { Crowd } from './crowd/crowd.ts';
import { Cycle } from './crowd/cycle.ts';
import { findLamps, findPavements } from './city/pavement.ts';
import { Lamps } from './city/lamps.ts';
import { findSigns } from './city/signplace.ts';
import { Signs } from './city/signs.ts';
import { CAM } from './view.ts';
import { findLanes } from './traffic/lanes.ts';
import { Cars } from './traffic/cars.ts';
import { Street } from './crowd/street.ts';

export const scene = new Scene();
// Top looks straight down in perspective; Iso is a parallel view from a corner.
export const top = new PerspectiveCamera(35, 1, 10, 4000);
export const iso = new OrthographicCamera(-1, 1, 1, -1, 1, 4000);

const back = new Color();
scene.background = back;

// The sun casts every shadow; one map covers the visible city.
const SHADOW = 300;
const sun = new DirectionalLight(0xffffff, 1);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
const sc = sun.shadow.camera;
sc.left = sc.bottom = -SHADOW;
sc.right = sc.top = SHADOW;
sc.near = 10;
sc.far = 2000;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.6;
const fill = new HemisphereLight(0xffffff, 0x50483e, 1);
scene.add(sun, sun.target, fill);
// The Iso eye looks down at an angle; Top looks straight down.
const haze = new Haze(scene, c => c === iso ? Math.sin(CAM.elev * Math.PI / 180) : 1);

// The street lamps follow the hour, so they come before it.
let lamps: Lamps | null = null;
let cars: Cars | null = null;
let signs: Signs | null = null;

// 'now' follows the device clock; every other value is a preset in HOURS.
// The toy opens at dusk; QA can ask for a preset or a number with ?hour=.
export type HourKey = 'now' | keyof typeof HOURS;
export const isHour = (v: string | null): v is HourKey => v === 'now' || (v != null && v in HOURS);
const asked = qs.get('hour');
export const hour0: HourKey = isHour(asked) ? asked : 'dusk';
export const clock = dayClock({ hour: hour0 === 'now' ? HOURS.dusk : HOURS[hour0], tau: 0.6 });
let following = false;

// Eases to a picked hour; snap jumps there at once.
export function pickHour(v: HourKey | number, snap = false) {
  following = v === 'now';
  clock.follow(following);
  if (v !== 'now') clock.to(v);
  if (snap || reduced()) { clock.step(0); clock.snap(); }
  light();
}

// Sets the key light, the fill and the sky colour from the clock's hour.
function light() {
  const d = clock.at();
  // The sun is the key by day; the moon takes over at night.
  const from = d.sunUp >= d.moonUp ? d.sun : d.moon;
  sun.position.set(from[0] * 800, Math.max(0.05, from[1]) * 800, from[2] * 800);
  sun.color.setRGB(d.light[0], d.light[1], d.light[2]);
  sun.intensity = 3.2 * d.level * Math.max(d.sunUp, d.moonUp);
  // The sky fill keeps a third of the zenith's blue, so shade stays grey.
  const a = d.ambient, g = (a[0] + a[1] + a[2]) / 3;
  fill.color.setRGB(g + (a[0] - g) / 3, g + (a[1] - g) / 3, g + (a[2] - g) / 3).multiplyScalar(1 / Math.max(1e-3, g));
  fill.intensity = 0.25 + 0.5 * d.day;
  const s = d.sky.mid;
  back.setRGB(s[0], s[1], s[2]);
  WINDOWS.uLamps.value = d.lamps;
  // The wet road mirrors the zenith overhead and the horizon at a glance.
  const z = d.sky.zen, b = d.sky.band, n = d.sky.anti;
  WET.uSkyZen.value.setRGB(z[0], z[1], z[2]);
  WET.uSkyHor.value.setRGB((b[0] + n[0]) / 2, (b[1] + n[1]) / 2, (b[2] + n[2]) / 2);
  haze.set([(b[0] + n[0]) / 2, (b[1] + n[1]) / 2, (b[2] + n[2]) / 2], d.lamps);
  lamps?.set(d.lamps);
  signs?.set(d.lamps);
  cars?.setNight(d.lamps);
}
pickHour(asked && !isHour(asked) && Number.isFinite(+asked) ? +asked : hour0, true);

let city: City | null = null;
let crowd: Crowd | null = null;
let cycle: Cycle | null = null;
let street: Street | null = null;
let signals: Signals | null = null;
// The sim runs in fixed steps of 1/30 s, so its feel never hangs on the frame rate.
const DT = 1 / 30;
let acc = 0, tick = 0;
export function showSite(raw: Site) {
  const site = withArmZebras(raw);
  if (city) { scene.remove(city.group); city.dispose(); }
  if (crowd) { scene.remove(crowd.mesh); crowd.dispose(); }
  if (street) { scene.remove(street.mesh); street.dispose(); }
  if (signals) { scene.remove(signals.group); signals.dispose(); }
  if (lamps) { scene.remove(lamps.group); lamps.dispose(); }
  if (cars) { scene.remove(cars.mesh); cars.dispose(); }
  if (signs) { scene.remove(signs.group); signs.dispose(); }
  city = buildCity(site, TOKYO);
  scene.add(city.group);
  lamps = new Lamps(findLamps(site, city.surface));
  lamps.set(clock.at().lamps);
  scene.add(lamps.group);
  const a = CAM.isoAz * Math.PI / 180;
  signs = new Signs(findSigns(site, city.surface, TOKYO.hMin, TOKYO.hMax, [Math.sin(a), Math.cos(a)]));
  signs.set(clock.at().lamps);
  scene.add(signs.group);
  const crossings = findCrossings(site, city.surface);
  crowd = new Crowd(crossings);
  cycle = new Cycle(crowd);
  const plan = layout(crossings, junctionCentre(site));
  signals = new Signals(crossings, plan, keepSide(site));
  cars = new Cars(findLanes(crossings, plan, city.surface, keepSide(site)));
  cars.setNight(clock.at().lamps);
  scene.add(cars.mesh);
  scene.add(signals.group);
  // The first frame shows a crowd already gathering.
  for (let t = 0; t < 9; t += DT) { cycle.step(DT); cars.step(DT, cycle.lights.cars, crowd.onRoad()); }
  cars.sync();
  crowd.sync();
  signals.set(cycle.lights);
  scene.add(crowd.mesh);
  street = new Street(findPavements(site, city.surface));
  street.sync();
  scene.add(street.mesh);
}
// A tap stirs a still crowd: 1 waits for the next walk, 2 walks it.
let stir = 0;
export const stirring = () => stir > 0;
// A tap on the ground at x, z; true when it picked a corner.
export function boostAt(x: number, z: number) {
  const hit = crowd?.boost(x, z) ?? false;
  if (hit && !stir) stir = 1;
  return hit;
}
export const qaCrowd = () => ({ stir, stages: crowd?.stages(), phase: cycle?.phase, t: cycle?.t, street: street?.n, cars: cars?.count, carsIn: cars?.inJunction(), lights: cycle?.lights });
export function stepWorld(dt: number) {
  if (!cycle || !crowd || !street || !signals || !cars) return;
  // The clock eases a picked hour; 'now' reads the device clock each second.
  if (clock.step(dt)) light();
  else if (following && (tick += dt) > 1) { tick = 0; light(); }
  acc = Math.min(acc + dt, 0.2);
  while (acc >= DT) {
    const was = cycle.phase;
    cycle.step(DT); street.step(DT); cars.step(DT, cycle.lights.cars, crowd.onRoad()); acc -= DT;
    if (stir && was !== cycle.phase) stir = cycle.phase === 'walk' ? 2 : stir === 2 ? 0 : 1;
  }
  crowd.sync();
  street.sync();
  cars.sync();
  signals.set(cycle.lights);
}
