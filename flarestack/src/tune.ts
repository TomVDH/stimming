// Dev tuning: each value is a gain on what the hour and the Weather slider set.
// clear takes cloud away; every other value is 1 at rest.
export const TUNE = { clear: 0, cloudLight: 1, cloudSpeed: 1, waves: 1, foam: 1, haze: 1 };
export type TuneKey = keyof typeof TUNE;
