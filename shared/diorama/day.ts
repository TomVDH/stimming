// The time of day on a diorama: one hour drives the sun, the sky's light, the lamps and the exposure.
// The shared hour is daytime.js, and the weather holds the sun back. Front: day-fx.ts.
import { Color, Vector3 } from 'three';
import type { WebGLRenderer } from 'three';
import { dayAt, dayClock } from '../daytime.js';
import { makeSkyWeather } from '../system-skyweather.js';
import { reduced } from '../stim.js';
import type { Cut } from './cut.js';
import type { Light } from './light.js';
import type { Lit } from './lit.js';
import type { Probes } from './probes.js';
import type { Rays } from './rays.js';
import type { Weather } from './weather.js';
import type { World } from './world.js';

/** How the streets change with the hour: at once, by fading, or by people who walk in and out. */
export type How = 'now' | 'fade' | 'walk';
/** What the day needs from the host. hour is where the clock starts, and runs lets the day run by itself.
 * front is an hour and the way to the sun at it: the block turns the shared sun, so that its light falls on the open side.
 * pace gives the hours that pass in a second at an hour. streets fills the streets for an hour.
 * tell hands on what the host's own lamps, clocks and people need: lamps is their light, 0 to 1. */
export interface DayPlace {
  renderer: WebGLRenderer; world: World; lit: Lit; gi: Probes; lights: Light; rays: Rays; cut: Cut; weather: Weather;
  hour: number; tau?: number; runs: boolean; front: { hour: number; way: readonly [number, number, number] };
  pace: (hour: number, speed: number) => number; streets: (hour: number, how: How) => void;
  tell: (now: { hour: number; lamps: number; exposure: number; day: number }) => void;
}
const soft = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// The bounced light follows the running day once in this many seconds.
const BOUNCE = 1;

/** Makes the day. world.values holds the knobs of DAYLIGHT_FX. */
export function makeDay({ renderer, world, lit, gi, lights, rays, cut, weather, hour: start, tau, runs, front, pace, streets, tell }: DayPlace) {
  const { key, fill, values } = world, clock = dayClock({ hour: start, tau }), { conditions } = weather;
  // The frame loop moves the weather's own clock, so the system only reads it.
  const env = makeSkyWeather({ day: clock, weather: Object.create(conditions, { to: { value: () => {} } }) as typeof conditions });
  // The shared sun rises on the left of a viewer who looks north.
  const way = new Vector3(...front.way).normalize(), noon = dayAt(front.hour);
  const turn = Math.atan2(way.z, way.x) - Math.atan2(noon.key[2], noon.key[0]), cos = Math.cos(turn), sin = Math.sin(turn);
  const dir = new Vector3(), SKY = new Color().copy(fill.color), GROUND = new Color().copy(fill.groundColor), dark = new Color();

  let t = 0;
  /** Sets every light for the hour and the weather now. probes is false between two updates of the bounced light. */
  function apply(probes = true) {
    env.to(t);
    const { key: k, keyColour, keyLevel, ambient, day, night, lamps } = env.now as Required<typeof env.now>, sky = clock.at().sky;
    // A sun on the horizon would shade the whole block, so it stays a little over it.
    dir.set(k[0] * cos - k[2] * sin, Math.max(k[1], 0.17), k[0] * sin + k[2] * cos).normalize();
    world.aimKey(dir);
    // A low sun reads against a weaker sky.
    const low = (1 - soft(0.1, 0.44, dir.y)) * (1 - night);
    const warm = 1 + 1.3 * low;
    key.color.setRGB(keyColour[0] ** warm, keyColour[1] ** warm, keyColour[2] ** warm);
    lights.lowSun(1 - soft(0.26, 0.36, dir.y));
    key.intensity = values.sun * keyLevel * (1 - (1 - values.moon) * night) * (1 + 1.3 * low);
    fill.intensity = values.sky * (1 - 0.4 * low);
    // The sky's fill follows the zenith. The dusk's band adds a little warmth, and the night keeps a trace of blue.
    const full = noon.ambient, trace = [0.012, 0.018, 0.032], share = (i: number) => Math.min(1, ambient[i] / full[i] + trace[i] + 0.07 * sky.band[i] * (1 - day));
    fill.color.setRGB(SKY.r * share(0), SKY.g * share(1), SKY.b * share(2));
    fill.groundColor.setRGB(GROUND.r * share(0), GROUND.g * share(1), GROUND.b * share(2));
    // Rain clouds hold the sun back and turn the sky's light grey.
    const cloud = soft(0.17, 0.62, env.now.cover ?? 0), grey = (c: Color, k: number) => { const l = 0.3 * c.r + 0.6 * c.g + 0.1 * c.b; c.lerp(dark.setRGB(l * 0.94, l, l * 1.07), k); };
    // At night the town's own glow on the clouds takes the moon's place.
    key.intensity *= 1 - (0.9 - 0.6 * night) * cloud;
    grey(key.color, 0.6 * cloud);
    grey(fill.color, 0.8 * cloud);
    fill.intensity *= 1 - 0.15 * cloud;
    const on = soft(0.45, 0.8, lamps + 0.35 * cloud) * values.lamps;
    lit.uniforms.uLampK.value = on;
    renderer.toneMappingExposure = 1 + values.expose * night;
    cut.uCut.value = (0.12 + 0.88 * day) / renderer.toneMappingExposure;
    // The dark round the block goes down with the light.
    dark.copy(world.dark).multiplyScalar(0.35 + 0.65 * Math.sqrt(day));
    (world.scene.background as Color).copy(dark);
    cut.uDark.value.copyLinearToSRGB(dark);
    tell({ hour: clock.hour, lamps: on, exposure: renderer.toneMappingExposure, day });
    if (probes) gi.relight(); else lit.tellSun();
    // A low sun throws long shadows, and their edges widen on the way.
    lit.uniforms.uSunWide.value = lit.values.sun * (1 + 1.2 * low) * (1 + 5 * cloud);
  }
  let running = runs, old = 0;
  /** Lets the hours run on from now. */
  function run() { running = true; }
  let owes = true;
  /** Eases to an hour. */
  function goTo(hour: number) {
    running = false;
    clock.to(hour);
    if (reduced()) { clock.snap(); streets(clock.hour, 'now'); }
    owes = true;
    rays.sun(false);
  }
  /** Sets the hour at once. The running day goes on from there. */
  function set(hour: number) { clock.to(hour); clock.snap(); env.to(0); apply(); streets(clock.hour, 'now'); rays.sun(true); owes = false; }
  /** Moves the clock on by dt seconds. live is how fast the scene itself runs, 0 to 1. True while the light still changes. */
  function step(dt: number, live: number): boolean {
    const turns = weather.step(dt);
    if (running && !owes && live > 0 && !reduced()) {
      t += dt;
      clock.to(clock.hour + dt * live * pace(clock.hour, values.speed));
      clock.snap();
      env.to(t);
      apply((old += dt) > BOUNCE || turns);
      if (old > BOUNCE) old = 0;
      streets(clock.hour, 'walk');
      rays.follow();
      return true;
    }
    if (!owes && !turns) return false;
    t += dt;
    env.to(t);
    apply();
    if (!owes) return true;
    streets(clock.hour, 'fade');
    // The rays need the sun to stand still.
    if (!clock.moving) { clock.snap(); env.to(t); apply(); rays.sun(true); owes = false; }
    return true;
  }
  return { apply, run, goTo, set, step };
}
export type Day = ReturnType<typeof makeDay>;
