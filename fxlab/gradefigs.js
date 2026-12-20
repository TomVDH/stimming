// The Grade card's figures. Each one computes from the module's own maths (figs.js holds the parts).
import { aces2 } from '../shared/aces2.js';
import { REC709, luma, toSrgb } from '../shared/colourspace.js';
import { gradeLook } from '../shared/grade-fx.js';
import { toneCurve } from '../shared/tonemap.js';
import { clamp, dot, plot } from './figs.js';

/** ACES 2.0's tables, from the first figure that needs them. @type {ReturnType<typeof aces2> | undefined} */
let sdr;
const curve = {
  name: 'Tone curve', h: 110, tip: 'Display output against scene light, in stops from 18 % grey. The thin line has no tone curve; the dot is 18 % grey.',
  draw: (/** @type {Record<string, any>} */ v) => {
    const look = gradeLook(v), f = toneCurve(look, look.curve === 6 ? (sdr ??= aces2(100, REC709)) : null);
    const light = (/** @type {number} */ s) => 0.18 * 2 ** (s + look.ev), out = (/** @type {number} */ x) => luma(f([x, x, x]));
    const p = plot(-8, 8, 0, 1, [[-8, '\u22128'], [-4, '\u22124'], [0, '0'], [4, '+4'], [8, '+8']], [[0, '0'], [0.5, '50'], [1, '100']], { l: 32, r: 336, t: 7, b: 92 });
    const grey = out(light(0));
    return [p.grid + p.line((/** @type {number} */ s) => clamp(toSrgb(0.18 * 2 ** s), 0, 1), 'thin') + p.line((/** @type {number} */ s) => clamp(toSrgb(out(light(s))), 0, 1), 'line', 160) + dot(p.X(0), p.Y(toSrgb(grey))),
      `18 % grey at ${(grey * 100).toFixed(1)} %`];
  },
};
/** By section of GRADE_FX. @type {Record<string, import('./figs.js').Fig[]>} */
export const GRADE_FIGS = { 'Tone mapping': [curve] };
