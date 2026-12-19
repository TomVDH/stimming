// The Film card's buttons for the frame rate and the shutter angle.
// The lenses, stocks, formats and sensors come from shared/lens.ts and shared/stock.ts.
/** @type {[number, string][]} */
export const RATES = [
  [8, '8 mm amateur film'], [12, 'Animation on twos'], [24, 'Motion picture'], [25, 'PAL television'], [30, 'NTSC video'], [60, 'High frame rate'],
];
/** Shutter angles in degrees. @type {[number, string][]} */
export const ANGLES = [
  [45, '1/192 s at 24 fps'], [90, '1/96 s at 24 fps'], [180, '1/48 s at 24 fps: the motion picture standard'],
  [270, '1/32 s at 24 fps'], [360, '1/24 s at 24 fps: no closed phase'],
];
