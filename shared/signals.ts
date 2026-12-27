// Signals: the values that pass between shared modules, each with one name, one unit and one form.
// A driver gives signals. A module takes the ones it needs. A system hands them on (docs/standards/shared-fx.md, Signals).
// A module keeps its own inner names. Its front maps a signal to the module's own call or key.
// This file loads no effect.

/** A flat vector in the world: metres, or metres per second. */
export type Flat = { readonly x: number; readonly z: number };
/** A direction or a linear colour. A direction is a unit vector, y up. */
export type Triple = readonly number[];
/** How far each cloud layer has come, in metres. */
export type CloudTravel = { readonly low: Flat; readonly high: Flat };
/** The light on a cloud layer: its direction, its strength and the night floor. */
export type CloudLight = { readonly dir: Triple; readonly gain: number; readonly night?: Triple; readonly haze?: number; readonly hazeKm?: number; readonly smoke?: number };

/** One frame's signals. A signal is absent when the system has no driver that gives it. */
export type Signals = {
  /** The scene's clock. */
  time?: number;
  /** The step since the last frame. */
  dt?: number;
  hour?: number;
  sun?: Triple;
  moon?: Triple;
  /** The key light: the sun, eased into the moon at night. */
  key?: Triple;
  /** The key light's colour, with 1 as its largest part. */
  keyColour?: Triple;
  /** The key light's strength, 0 to 1. */
  keyLevel?: number;
  /** The sky's fill light. */
  ambient?: Triple;
  day?: number;
  night?: number;
  stars?: number;
  lamps?: number;
  storm?: number;
  /** Fog in the air. Mist on a pane is paneMist. */
  fog?: number;
  /** The wind now, with its gusts. */
  wind?: Flat;
  windSteady?: Flat;
  /** Downwind, as a unit vector. */
  windDirection?: Flat;
  cover?: number;
  cloudTravel?: CloudTravel;
  cloudLight?: CloudLight;
  /** Rain or snow in the air. */
  rain?: number;
  /** Water on the ground. It lags the rain. */
  wet?: number;
  /** Rain on a pane. */
  paneRain?: number;
  /** The water a pane holds now. It follows paneRain: fast up, slowly down. */
  paneWet?: number;
  /** The air's speed over a pane. */
  paneSpeed?: number;
  paneMist?: number;
  /** The lake's long waves, as a slope. */
  lakeSwell?: number;
  /** The lake's fine waves, as a slope. */
  lakeChop?: number;
  /** 0 is even waves; 1 is groups with calm between. */
  lakeSets?: number;
  /** How rough the water is: 0 is calm, 1 is a full storm. */
  seaState?: number;
  /** The water's own clock. */
  seaTime?: number;
  /** Rain rings on still water. */
  rings?: number;
  haze?: number;
  fogDensity?: number;
  fogHeight?: number;
  visibility?: number;
  /** The share of direct sun that reaches the ground. */
  sunShare?: number;
  /** The picture's exposure, in stops. A toy's own recipe gives it. */
  exposure?: number;
  /** 1 while Film draws the frame. Film then owns the grain. */
  filming?: number;
};
export type SignalName = keyof Signals;

/** Each signal's unit and meaning, for the bench's Wiring tab and the standard's test. */
export const SIGNALS: Readonly<Record<SignalName, readonly [unit: string, meaning: string]>> = Object.freeze({
  time: ['s', 'Scene clock'],
  dt: ['s', 'Frame step'],
  hour: ['h, 0 to 24', 'Time of day'],
  sun: ['unit vector, y up', 'Sun direction'],
  moon: ['unit vector, y up', 'Moon direction'],
  key: ['unit vector, y up', 'Key light direction'],
  keyColour: ['linear RGB, peak 1', 'Key light colour'],
  keyLevel: ['0 to 1', 'Key light strength'],
  ambient: ['linear RGB', 'Sky fill light'],
  day: ['0 to 1', 'Daylight'],
  night: ['0 to 1', 'Night'],
  stars: ['0 to 1', 'Star visibility'],
  lamps: ['0 to 1', 'Lamp level'],
  storm: ['0 to 1', 'Storm'],
  fog: ['0 to 1', 'Fog in the air'],
  wind: ['m/s, flat x and z', 'Wind with gusts'],
  windSteady: ['m/s, flat x and z', 'Wind without gusts'],
  windDirection: ['unit vector, flat x and z', 'Downwind'],
  cover: ['0 to 1', 'Cloud cover'],
  cloudTravel: ['m, flat x and z, per layer', 'Cloud travel'],
  cloudLight: ['direction, gain, night RGB', 'Light on the clouds'],
  rain: ['0 to 1', 'Rain or snow in the air'],
  wet: ['0 to 1', 'Water on the ground'],
  paneRain: ['0 to 1.4', 'Rain on a pane'],
  paneWet: ['0 to 1.4', 'Water a pane holds'],
  paneSpeed: ['m/s', 'Air speed over a pane'],
  paneMist: ['0 to 0.5', 'Mist on a pane'],
  rings: ['0 to 1', 'Rain rings on water'],
  lakeSwell: ['slope', 'Long waves on a lake'],
  lakeChop: ['slope', 'Fine waves on a lake'],
  lakeSets: ['0 to 1', 'Wave grouping on a lake'],
  seaState: ['0 to 1', 'Sea state'],
  seaTime: ['s', 'Water clock'],
  haze: ['0 to 1', 'Haze'],
  fogDensity: ['1/m', 'Fog density at the ground'],
  fogHeight: ['m', 'Fog layer height'],
  visibility: ['m', 'Visibility'],
  sunShare: ['0 to 1', 'Direct sun that reaches the ground'],
  exposure: ['EV', 'Exposure'],
  filming: ['0 or 1', 'Film draws the frame'],
});
