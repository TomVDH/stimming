// One state of the weather for a whole scene: storm, fog, wind and clock go in, and every module reads from it.
// It draws nothing. It keeps rain, clouds, sea and flags on the same wind and the same clock.
// weather.js holds the numbers for one moment; this holds the scene's moment. Guide: docs/guides/weather.md.
//
//   const now = makeConditions({ storm: 0.2, fog: 0, time: 40 });
//   now.set({ storm: 0.7 });                  // from the Weather slider
//   now.to(seconds);                          // each frame, before anything draws
//   deck.set({ cover: now.air.clouds }); deck.move(now.time, now.travel);   // clouddeck
//   sea.set({ weather: now.storm });          // the shared sea; it rolls down SEA_WIND
//   const v = now.wind();                     // m/s now, with gusts: rain, flags, smoke, flames
//   now.steady();                             // the same without gusts
//   skHaze(cam, P, now.air.fogD, now.air.fogH);
//   now.wet;                                  // water on the ground: wetground.js
// A scene with the shared sea keeps the default direction: that sea cannot turn.
import { DECK_DRIFT } from './clouddeck-fx.js';
import { offshoreWind, SEA_WIND, weather, windAt } from './weather.js';

/** A flat vector in world metres or m/s. */
export type Flat = { x: number; z: number };
/** weather()'s values. */
export type Air = ReturnType<typeof weather>;
/** Only manual values travel with a preset. Omitted signals follow the scene's recipe. */
export type WeatherTune = Partial<Record<'speed' | 'bearing' | 'gustStrength' | 'gustRate' | 'upper' | 'wet' | 'wets' | 'dries' | 'amount' | 'clouddeck_cover' | 'clouddeck_high' | 'mist' | 'height' | 'sunShare' | 'hazeLevel' | 'water_rain' | 'water_swell' | 'water_chop' | 'water_sets' | 'glass_wet' | 'glass_fog', number>>;

export function tuneAir<A extends { wind: number }>(air: A, t: WeatherTune): A {
  const w = { ...air } as A & Air & { high?: number };
  if (t.speed != null) w.wind = t.speed;
  if (t.amount != null) {
    w.air = t.amount;
    w.rings = t.amount;
    w.rain = 1.4 * t.amount;
  }
  w.clouds = t.clouddeck_cover ?? w.clouds;
  if (t.clouddeck_high != null) w.high = t.clouddeck_high;
  w.haze = t.hazeLevel ?? w.haze;
  w.sunK = t.sunShare ?? w.sunK;
  if (t.mist != null) {
    w.fogD = t.mist;
    w.vis = Math.min(100000, 3 / w.fogD);
  }
  w.fogH = t.height ?? w.fogH;
  w.rings = t.water_rain ?? w.rings;
  w.swell = t.water_swell ?? w.swell;
  w.chop = t.water_chop ?? w.chop;
  w.sets = t.water_sets ?? w.sets;
  w.rain = t.glass_wet ?? w.rain;
  w.fog = t.glass_fog ?? w.fog;
  return w;
}
export type ConditionOptions<A extends { wind: number }> = {
  /** 0 is dry and still, 1 is a storm. */
  storm?: number;
  /** 0 to 1, apart from the storm. */
  fog?: number;
  /** The scene's clock at the start, in seconds. */
  time?: number;
  /** Downwind, as a unit vector. */
  direction?: Readonly<Flat>;
  /** The scene's own reading of storm and fog, in weather()'s keys. Default: weather(). */
  air?: (storm: number, fog: number) => A;
  /** The mean wind near the ground in m/s. Default: the air's own wind. Open sea takes offshoreWind(). */
  mean?: (storm: number, air: A) => number;
  /** The wind at the clouds in m/s, from that mean wind. Default: aloft(), for a sheltered place. */
  aloft?: (mean: number) => number;
  /** The scene's own gusts: a factor round 1 on the wind at t seconds, with no veer. Default: windAt()'s gusts. */
  gust?: (t: number) => number;
  /** The seconds the ground takes to wet, and to dry. */
  wets?: number;
  dries?: number;
};

/** Wind at the clouds in m/s, for a mean wind at the ground. It never stands still up there. */
export const aloft = (mean: number) => Math.hypot(DECK_DRIFT.low.x, DECK_DRIFT.low.z) + 1.2 * mean;
/** The mean wind over open sea, for `mean`: offshoreWind(), stilled by the fog. */
export const openSea = (storm: number, air: { wind: number }) => { const dry = weather(storm).wind; return offshoreWind(storm, dry > 0 ? air.wind / dry : 1); };
/** The most water that this rain leaves on the ground, 0 to 1. Light rain wets the ground well. */
export const soak = (rain: number) => (rain > 0.02 ? 0.55 + 0.45 * Math.min(rain, 1) : 0);
/** The high sheet runs this many times faster than the low cloud. */
const HIGH = Math.hypot(DECK_DRIFT.high.x, DECK_DRIFT.high.z) / Math.hypot(DECK_DRIFT.low.x, DECK_DRIFT.low.z);

export function makeConditions<A extends { wind: number } = Air>({ storm = 0, fog = 0, time = 0, direction = SEA_WIND, air: read = (k, f) => weather(k, { fog: f }) as unknown as A, mean = (_k, a) => a.wind, aloft: up = aloft, gust, wets = 5, dries = 12 }: ConditionOptions<A> = {}) {
  let air = read(storm, fog), tune: WeatherTune = {}, downwind = direction;
  const most = () => soak((air as { air?: number }).air ?? 0);
  // The ground starts as wet as this rain leaves it.
  let wet = most();
  // The clouds start where their own clock would have them, so a first frame keeps its sky.
  const travel = { low: { x: DECK_DRIFT.low.x * time, z: DECK_DRIFT.low.z * time }, high: { x: DECK_DRIFT.high.x * time, z: DECK_DRIFT.high.z * time } };
  const speed = () => tune.speed ?? mean(storm, air);
  const upper = () => tune.upper ?? up(speed());
  return {
    get storm() { return storm; },
    get fog() { return fog; },
    get time() { return time; },
    get direction() { return downwind; },
    /** The values for this storm and fog: weather()'s keys, or the scene's own. */
    get air() { return air; },
    /** Water on the ground, 0 to 1. It follows the rain: fast up, slowly down. */
    get wet() { return tune.wet ?? wet; },
    /** How far the clouds have come, in metres. It adds up, so a new storm changes their pace and never their place. */
    travel,
    /** The mean wind near the ground in m/s. */
    get speed() { return speed(); },
    /** The clouds' velocity in m/s. */
    get clouds(): Flat { const v = upper(); return { x: downwind.x * v, z: downwind.z * v }; },
    /** wet sets the ground at once: soak(rain) for a scene that starts in this weather. */
    set(next: { storm?: number; fog?: number; direction?: Readonly<Flat>; wet?: number; tune?: WeatherTune }) {
      ({ storm = storm, fog = fog, direction = direction, wet = wet, tune = tune } = next);
      const angle = (tune.bearing ?? 0) * Math.PI / 180;
      downwind = tune.bearing == null ? direction : { x: Math.sin(angle), z: -Math.cos(angle) };
      air = read(storm, fog);
      if (Object.keys(tune).length) air = tuneAir(air, tune);
    },
    /** Moves the clock to t seconds. A jump back takes the clouds back too. */
    to(t: number) {
      const go = (t - time) * upper(), aim = most();
      wet += (aim - wet) * (1 - Math.exp(-Math.abs(t - time) / (aim > wet ? tune.wets ?? wets : tune.dries ?? dries)));
      if (Math.abs(aim - wet) < 0.004) wet = aim;
      time = t;
      if (!go) return;
      travel.low.x += downwind.x * go; travel.low.z += downwind.z * go;
      travel.high.x += downwind.x * go * HIGH; travel.high.z += downwind.z * go * HIGH;
    },
    /** The wind now in m/s, with its gusts. gain scales it, as for a sheltered corner. */
    wind: (gain = 1): Flat => (gust ? windAt(speed(), { gain: gain * gust(time), direction: downwind }) : windAt(speed(), { t: time * (tune.gustRate ?? 1), strength: tune.gustStrength, gain, direction: downwind })),
    /** The wind in m/s without gusts. */
    steady: (gain = 1): Flat => windAt(speed(), { gain, direction: downwind }),
  };
}
export type Conditions = ReturnType<typeof makeConditions>;

type Sky = { storm: number; fog: number };

/** A sequence uses scene seconds. Each stop holds, then eases to the next. */
export function makeWeatherSequence() {
  let elapsed = 0, oldFade = 1, oldHold = 0;
  return {
    reset() { elapsed = 0; },
    step(dt: number, stops: readonly Sky[], fade: number, hold: number, loop: boolean): Sky {
      if (!stops.length || !Number.isFinite(dt) || !Number.isFinite(fade + hold) || fade <= 0 || hold < 0) throw new RangeError('Weather sequence');
      const leg = fade + hold, duration = leg * stops.length;
      // A timing edit keeps the current sky and fade fraction.
      if (fade !== oldFade || hold !== oldHold) {
        const oldLeg = oldFade + oldHold, at = elapsed % oldLeg;
        const within = at < oldHold ? hold * at / oldHold : hold + fade * (at - oldHold) / oldFade;
        if (elapsed) elapsed = Math.floor(elapsed / oldLeg) * leg + within;
        oldFade = fade;
        oldHold = hold;
      }
      elapsed += Math.max(0, dt);
      if (loop) elapsed %= duration;
      else if (elapsed >= duration) { elapsed = duration; return stops[0]; }
      const i = Math.floor(elapsed / leg), a = stops[i], b = stops[(i + 1) % stops.length];
      const x = (elapsed - leg * i - hold) / fade;
      if (x <= 0) return { storm: a.storm, fog: a.fog };
      const k = x * x * (3 - 2 * x);
      return { storm: a.storm + (b.storm - a.storm) * k, fog: a.fog + (b.fog - a.fog) * k };
    },
  };
}
