// The Film card's buttons: what each format, frame rate and shutter angle is for.
// Each one only sets a knob of FILM_FX.
/** Film formats, as name, grain size in pixels and tip. A small gate has big grain. @type {[string, number, string][]} */
export const FORMATS = [
  ['Super 8', 2.6, 'Home movies: a tiny gate, big grain.'],
  ['16 mm', 1.7, 'Documentary and TV film.'],
  ['35 mm', 1, 'Cinema: fine grain.'],
];
/** @type {[number, string][]} */
export const RATES = [
  [8, 'Hand-cranked Super 8'], [12, 'Animation on twos'], [24, 'Cinema'], [25, 'PAL television'], [30, 'Video'], [60, 'Smooth video and games'],
];
/** Shutter angles in degrees. @type {[number, string][]} */
export const ANGLES = [
  [45, 'Very short: crisp and staccato, as in battle scenes'], [90, 'Short: sharp and a little jittery'], [180, 'Film\'s standard'],
  [270, 'Long: smooth and soft'], [360, 'Open the whole frame: the most blur'],
];
