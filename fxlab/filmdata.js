// The Camera card's optics: formats, stocks, sensors and the lens sums.
// It needs no renderer, so the card data and the tests read it.
/**
 * Formats by medium (Tom, 2026-12-08: "can't we have a toggle between digital / analog -- optics are the same for either").
 * id, name, width of the gate or sensor in mm, grain or noise scale. A small gate has big grain; a small sensor, more noise.
 * @type {Record<'analog' | 'digital', [string, string, number, number][]>}
 */
export const FORMATS = {
  analog: [['s8', 'Super 8', 5.79, 2.4], ['16', '16 mm', 10.26, 1.6], ['s35', '35 mm', 24.89, 1]],
  digital: [['phone', 'Phone', 9.8, 1.8], ['apsc', 'APS-C', 23.5, 1], ['ff', 'Full frame', 36, 0.7]],
};
/**
 * Kinds by medium (Tom, 2026-12-08: "expand both film and digital (ccd, cmos etc etc)"): film stocks, sensor types.
 * id, name, traits, tooltip. sat and con are colour and contrast; grain, halo and noise scale those knobs;
 * tint is the stock's cast; roll keeps the rolling shutter; band is CMOS row banding; smear is a CCD's streak.
 * @typedef {{ sat?: number, con?: number, grain?: number, halo?: number, noise?: number, tint?: [number, number, number], roll?: boolean, band?: number, smear?: boolean }} Traits
 * @type {Record<'analog' | 'digital', [string, string, Traits, string][]>}
 */
export const KINDS = {
  analog: [
    ['neg', 'Colour negative', { sat: 0.95, con: 0.92 }, 'Cinema\'s usual stock: soft highlights, gentle colour, some grain.'],
    ['slide', 'Slide', { sat: 1.3, con: 1.18, grain: 0.6, halo: 0.6 }, 'Reversal film, as for slides: punchy colour and contrast, fine grain, little room in the highlights.'],
    ['bw', 'Black and white', { sat: 0, con: 1.12, grain: 1.35, halo: 0.4 }, 'Silver only: no colour, strong grain.'],
    ['night', 'Night', { grain: 1.2, halo: 3, tint: [0.93, 1, 1.1] }, 'Tungsten stock with its anti-halation layer taken off: a cool cast and big red halos round lights.'],
  ],
  digital: [
    ['cmos', 'CMOS', { roll: true, band: 1 }, 'Most cameras and phones: the rows read one after another (rolling shutter), with faint row banding in deep shadow.'],
    ['global', 'Global shutter', { noise: 1.25 }, 'A CMOS sensor that reads every row at once: no lean, a little more noise.'],
    ['ccd', 'CCD', { sat: 1.12, noise: 0.8, smear: true }, 'Older video and still cameras: the whole frame at once, rich colour, and a bright light bleeds a vertical streak (smear).'],
  ],
};
/** The kind's traits by id; the medium's first kind when unknown. */
export const kindOf = (medium, id) => { const l = KINDS[medium === 'digital' ? 'digital' : 'analog']; return (l.find(k => k[0] === id) ?? l[0])[2]; };
/** The format by id, 35 mm when unknown. */
export const formatOf = id => [...FORMATS.analog, ...FORMATS.digital].find(f => f[0] === id) ?? FORMATS.analog[2];
/** A lens that gives each format the view of a 28 mm lens on full frame, to the half mm. */
export const lensFor = id => Math.round(28 * formatOf(id)[2] / 36 * 2) / 2;
/** The lens's focal length on full frame with the same view. */
export const fullFrame = (id, mm) => mm * 36 / formatOf(id)[2];
/** The gain from the shutter when Expose is on: 180 degrees (0.5) is 1. */
export function exposure(v) { return v.expose ? Math.max(1 / 16, v.shutter / 0.5) : 1; }
/** What each format, frame rate and shutter angle is for. */
export const FORMAT_TIP = { s8: 'Home movies: a tiny gate, big grain', 16: 'Documentary and TV film', s35: 'Cinema', phone: 'A small sensor: more noise', apsc: 'Most system cameras', ff: 'The 35 mm still frame: least noise' };
export const FPS_TIP = { 8: 'Hand-cranked Super 8', 12: 'Animation on twos', 24: 'Cinema', 25: 'PAL television', 30: 'Video', 60: 'Smooth video and games' };
export const ANGLE_TIP = { 45: 'Very short: crisp and staccato, as in battle scenes', 90: 'Short: sharp and a little jittery', 180: 'Film\'s standard', 270: 'Long: smooth and soft', 360: 'Open the whole frame: the most blur' };
