// The Shader bench's figures for Glow and Bokeh, drawn from the modules' own maths. The kit is in figs.js.
import { bokehBlade, bokehBlur } from '../shared/bokeh-fx.js';
import { glowBright, glowWeights } from '../shared/glow.js';
import { dot, many, n1, path, plot, text } from './figs.js';

const bright = {
  name: 'Bright pass', tip: 'The light that enters the bloom, against the light of the pixel. The thin line is all of it.',
  draw: v => {
    const top = Math.max(2, Math.min(64, v.cap) * 1.25, v.threshold * 1.5), p = plot(0, top, 0, top, [[0, '0'], [top / 2, n1(top / 2)], [top, n1(top)]], [[0, '0'], [top, n1(top)]]);
    return [p.grid + p.line(x => x, 'thin') + p.line(x => glowBright(x, v.threshold, v.knee, v.cap), 'line', 192), `from ${(v.threshold * (1 - v.knee)).toFixed(2)}, up to ${n1(glowBright(1e3, v.threshold, v.knee, v.cap))}`];
  },
};
const mips = {
  name: 'Mip weights', tip: 'How much each blur level adds. Level 1 is half the frame\u2019s size; each next one is half of that.',
  draw: v => {
    const w = glowWeights(Math.round(v.levels), v.falloff), top = Math.max(1.2, ...w), step = 336 / w.length;
    return [w.map((x, i) => `<rect class="pick" x="${n1(8 + step * i + step * 0.2)}" y="${n1(58 - 50 * x / top)}" width="${n1(step * 0.6)}" height="${n1(50 * x / top)}"/>${text(8 + step * (i + 0.5), 74, `1/${2 ** (i + 1)}`)}`).join(''), `${w.length} levels`];
  },
};
const disc = {
  name: 'Disc', tip: 'The shape of one light out of focus. The thin circle is a round disc; the line\u2019s weight is the rim.',
  draw: v => {
    const R = 32, ring = k => many(97, i => { const a = i / 96 * 2 * Math.PI, r = R * k * bokehBlade(v.blades, a); return [176 + Math.cos(a) * r, 39 - Math.sin(a) * r]; });
    return [`<circle class="thin" cx="176" cy="39" r="${R}"/>${path(ring(1), 'line', `style="stroke-width:${n1(1 + v.rim * 4)}"`)}`, v.blades < 2.5 ? 'round' : `${Math.round(v.blades)} blades`];
  },
};
const focus = {
  name: 'Blur by distance', tip: 'The disc\u2019s radius against the distance from the camera, in per cent of the frame height.',
  hide: v => !v.radius,
  draw: v => {
    const far = Math.min(120, Math.max(20, v.focus + v.range * 1.5)), top = v.radius * 100, p = plot(0, far, 0, top, [[0, '0'], [far / 2, `${n1(far / 2)} m`], [far, `${n1(far)} m`]], [[0, '0'], [top, n1(top)]]);
    return [p.grid + p.line(x => bokehBlur(v, x) * top, 'line'), `sharp at ${n1(v.focus)} m, full at ${n1(v.focus + v.range)} m`];
  },
};
export const GLOW_FIGS = { Bloom: [mips], 'Bright pass': [bright] };
// White plaster gives back 70 % of the light that lands on it.
const depth = {
  name: 'Bounces', tip: 'The bounced light in a white room after each bounce. The thin line is every bounce.',
  draw: v => {
    const at = n => (0.7 - 0.7 ** (n + 1)) / 0.3, all = at(60), p = plot(1, 4, 0, all, [[1, '1'], [2, '2'], [3, '3'], [4, '4 bounces']], [[0, '0'], [all, '100 %']]);
    return [p.grid + p.line(() => all, 'thin') + p.line(at, 'line') + dot(p.X(v.bounces), p.Y(at(v.bounces))), `${Math.round(at(v.bounces) / all * 100)} % at ${v.bounces}`];
  },
};
export const PROBEGI_FIGS = { Light: [depth] };
export const BOKEH_FIGS = { 'Depth of field': [focus], Disc: [disc] };
