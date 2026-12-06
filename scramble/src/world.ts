// The scene: the two cameras, the sun, the sky fill and the city.
import { Color, DirectionalLight, HemisphereLight, OrthographicCamera, PerspectiveCamera, Scene } from 'three';
import { dayAt, HOURS } from '../../shared/daytime.js';
import { qs } from './setup.ts';
import { buildCity, TOKYO } from './city/build.ts';
import type { City } from './city/build.ts';
import type { Site } from './city/site.ts';
import { findCrossings, layout } from './crowd/junction.ts';
import { Signals } from './city/signals.ts';
import { Crowd } from './crowd/crowd.ts';
import { Cycle } from './crowd/cycle.ts';
import { findPavements } from './city/pavement.ts';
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

// QA can pick an hour with ?hour=<preset or number>.
const asked = qs.get('hour');
export let hour: number = asked && asked in HOURS ? HOURS[asked as keyof typeof HOURS] : asked ? +asked || HOURS.afternoon : HOURS.afternoon;

// Sets the sun, the fill and the sky colour from one hour.
export function setHour(h: number) {
  hour = h;
  const d = dayAt(h);
  // The sun stands far out along its direction; the target stays at the centre.
  sun.position.set(d.sun[0] * 800, Math.max(0.05, d.sun[1]) * 800, d.sun[2] * 800);
  sun.color.setRGB(d.light[0], d.light[1], d.light[2]);
  sun.intensity = 3.2 * d.level * Math.max(d.sunUp, d.moonUp);
  // The sky fill keeps a third of the zenith's blue, so shade stays grey.
  const a = d.ambient, g = (a[0] + a[1] + a[2]) / 3;
  fill.color.setRGB(g + (a[0] - g) / 3, g + (a[1] - g) / 3, g + (a[2] - g) / 3).multiplyScalar(1 / Math.max(1e-3, g));
  fill.intensity = 0.25 + 0.5 * d.day;
  const s = d.sky.mid;
  back.setRGB(s[0], s[1], s[2]);
}
setHour(hour);

let city: City | null = null;
let crowd: Crowd | null = null;
let cycle: Cycle | null = null;
let street: Street | null = null;
let signals: Signals | null = null;
// The sim runs in fixed steps of 1/30 s, so its feel never hangs on the frame rate.
const DT = 1 / 30;
let acc = 0;
export function showSite(site: Site) {
  if (city) { scene.remove(city.group); city.dispose(); }
  if (crowd) { scene.remove(crowd.mesh); crowd.dispose(); }
  if (street) { scene.remove(street.mesh); street.dispose(); }
  if (signals) { scene.remove(signals.group); signals.dispose(); }
  city = buildCity(site, TOKYO);
  scene.add(city.group);
  const crossings = findCrossings(site, city.surface);
  crowd = new Crowd(crossings);
  cycle = new Cycle(crowd);
  signals = new Signals(crossings, layout(crossings));
  scene.add(signals.group);
  // The first frame shows a crowd already gathering.
  for (let t = 0; t < 9; t += DT) cycle.step(DT);
  crowd.sync();
  signals.set(cycle.lights);
  scene.add(crowd.mesh);
  street = new Street(findPavements(site, city.surface));
  street.sync();
  scene.add(street.mesh);
}
// A tap on the ground at x, z; true when it picked a corner.
export const boostAt = (x: number, z: number) => crowd?.boost(x, z) ?? false;
export const qaCrowd = () => ({ stages: crowd?.stages(), phase: cycle?.phase, t: cycle?.t, street: street?.n, lights: cycle?.lights });
export function stepWorld(dt: number) {
  if (!cycle || !crowd || !street || !signals) return;
  acc = Math.min(acc + dt, 0.2);
  while (acc >= DT) { cycle.step(DT); street.step(DT); acc -= DT; }
  crowd.sync();
  street.sync();
  signals.set(cycle.lights);
}
