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
  let air = read(storm, fog);
  const most = () => soak((air as { air?: number }).air ?? 0);
  // The ground starts as wet as this rain leaves it.
  let wet = most();
  // The clouds start where their own clock would have them, so a first frame keeps its sky.
  const travel = { low: { x: DECK_DRIFT.low.x * time, z: DECK_DRIFT.low.z * time }, high: { x: DECK_DRIFT.high.x * time, z: DECK_DRIFT.high.z * time } };
  const speed = () => mean(storm, air);
  return {
    get storm() { return storm; },
    get fog() { return fog; },
    get time() { return time; },
    get direction() { return direction; },
    /** The values for this storm and fog: weather()'s keys, or the scene's own. */
    get air() { return air; },
    /** Water on the ground, 0 to 1. It follows the rain: fast up, slowly down. */
    get wet() { return wet; },
    /** How far the clouds have come, in metres. It adds up, so a new storm changes their pace and never their place. */
    travel,
    /** The mean wind near the ground in m/s. */
    get speed() { return speed(); },
    /** The clouds' velocity in m/s. */
    get clouds(): Flat { const v = up(speed()); return { x: direction.x * v, z: direction.z * v }; },
    /** wet sets the ground at once: soak(rain) for a scene that starts in this weather. */
    set(next: { storm?: number; fog?: number; direction?: Readonly<Flat>; wet?: number }) {
      ({ storm = storm, fog = fog, direction = direction, wet = wet } = next);
      air = read(storm, fog);
    },
    /** Moves the clock to t seconds. A jump back takes the clouds back too. */
    to(t: number) {
      const go = (t - time) * up(speed()), aim = most();
      wet += (aim - wet) * (1 - Math.exp(-Math.abs(t - time) / (aim > wet ? wets : dries)));
      if (Math.abs(aim - wet) < 0.004) wet = aim;
      time = t;
      if (!go) return;
      travel.low.x += direction.x * go; travel.low.z += direction.z * go;
      travel.high.x += direction.x * go * HIGH; travel.high.z += direction.z * go * HIGH;
    },
    /** The wind now in m/s, with its gusts. gain scales it, as for a sheltered corner. */
    wind: (gain = 1): Flat => (gust ? windAt(speed(), { gain: gain * gust(time), direction }) : windAt(speed(), { t: time, gain, direction })),
    /** The wind in m/s without gusts. */
    steady: (gain = 1): Flat => windAt(speed(), { gain, direction }),
  };
}
export type Conditions = ReturnType<typeof makeConditions>;
