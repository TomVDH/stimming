// The Shader bench's figures for Pane drops, CRT, Opal, Photon2D, Volume noise and Spacecraft camera. The kit is in figs.js.
import { crtUnwarp } from '../shared/crtscreen.js';
import { runPlace } from '../shared/glass-fx.js';
import { probeTone } from '../shared/probecam-fx.js';
import { clamp, dot, many, n1, path, plot, text } from './figs.js';

const f2 = x => x.toFixed(2), pct = x => `${Math.round(x * 100)} %`;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a || 1e-6), 0, 1); return t * t * (3 - 2 * t); };

const slip = {
  name: 'Run over time', tip: 'How far a drop runs as the flow moves on. Flat parts are drops that cling.',
  draw: v => { const p = plot(0, 3, 0, 3, [[0, '0'], [1, '1'], [2, '2'], [3, '3 flow']], [[0, '0'], [3, '3']]); return [p.grid + p.line(x => x, 'thin') + p.line(x => runPlace(x, v.stick), 'line', 192), v.stick < 0.05 ? 'slides' : v.stick > 0.95 ? 'clings, then slips' : `${pct(v.stick)} cling`]; },
};
const wind = {
  name: 'Wind', tip: 'Where the air pushes the drops, and how hard.',
  draw: v => { const a = v.simDir * Math.PI / 180, l = 34 * v.simWind, x = 176 + Math.cos(a) * l, y = 39 + Math.sin(a) * l; return [`<circle class="thin" cx="176" cy="39" r="34"/>${path([[176, 39], [x, y]], 'line')}${dot(x, y)}`, v.simWind ? `${pct(v.simWind)} at ${Math.round(v.simDir)}\u00b0` : 'still air']; },
};
export const GLASS_FIGS = { Runs: [slip], Wind: [wind] };

const face = {
  name: 'Face', tip: 'Where a square grid lands on the tube.',
  draw: v => {
    const w = 128, h = 72, at = (x, y) => { const [a, b] = crtUnwarp(v, x, y, w, h); return [a + 112, b + 3]; };
    const row = y => path(many(17, i => at(i / 16 * w, y)), y % h ? 'thin' : 'line'), col = x => path(many(9, i => at(x, i / 8 * h)), x % w ? 'thin' : 'line');
    return [many(5, i => row(i * h / 4)).join('') + many(9, i => col(i * w / 8)).join(''), v.warp ? `${n1(v.warp * 100)} % bulge` : 'flat'];
  },
};
// The beam's width at half light, as CRT_SCREEN has it.
const lines = {
  name: 'Scanlines', tip: 'The light across three scanlines, at half brightness.',
  draw: v => {
    const w = 0.36, at = x => { const s = x - Math.floor(x) - 0.5; return 1 + (Math.exp(-s * s / (w * w)) * 1.55 - 1) * v.scan; };
    const p = plot(0, 3, 0, 1.6, [[0, '0'], [1, '1'], [2, '2'], [3, '3 lines']], [[0, '0'], [1, '1']]);
    return [p.grid + p.line(at, 'line', 192), `gaps at ${pct(at(0) / at(0.5))}`];
  },
};
const fall = {
  name: 'Light to the corner', tip: 'The light from the centre of a wide screen to its corner.',
  draw: v => {
    const far = Math.hypot(16 / 9, 1) / 2, at = x => 1 - v.vig * smooth(v.vigIn, v.vigOut, (x * far) ** 2);
    const p = plot(0, 1, 0, 1, [[0, 'centre'], [1, 'corner']], [[0, '0'], [1, '1']]);
    return [p.grid + p.line(at, 'line'), `${pct(at(1))} at the corner`];
  },
};
export const CRT_FIGS = { Face: [face], Raster: [lines], Falloff: [fall] };

/** Bars of shares that add up to 1, with their names. */
const shares = list => {
  let x = 8;
  return list.map(([n, s, hue]) => {
    const w = 336 * s, at = x; x += w;
    return `<rect x="${n1(at)}" y="22" width="${n1(Math.max(0, w - 1))}" height="20" fill="${hue}"/>${w > 34 ? text(at + w / 2, 58, n) : ''}`;
  }).join('');
};
const mixOf = {
  name: 'Flash colours', tip: 'The share of the domains for each colour. Potch has no order and hardly flashes.',
  draw: v => {
    const live = 1 - v.dead, red = Math.min(1, v.red), green = clamp(v.green, 0, 1 - red), blue = Math.max(0, 1 - red - green);
    return [shares([['red', red * live, 'oklch(0.62 0.19 28)'], ['green', green * live, 'oklch(0.7 0.16 150)'], ['blue', blue * live, 'oklch(0.55 0.16 260)'], ['potch', v.dead, 'oklch(0.4 0.01 260)']]), `${pct(live)} flash`];
  },
};
export const OPAL_FIGS = { Domains: [mixOf] };

const pulse = {
  name: 'Source', tip: 'The wave that leaves the source.',
  draw: v => {
    const tau = Math.max(1, v.pulseLen), env = t => (v.pulse ? Math.exp(-(((t - 15) / tau) ** 2)) : 1), p = plot(0, 30, -1, 1, [[0, '0'], [15, '15'], [30, '30 periods']], [[-1, '\u22121'], [0, '0'], [1, '1']]);
    return [p.grid + p.line(t => env(t) * Math.sin(t * 2 * Math.PI), 'line', 480), v.pulse ? `${n1(v.pulseLen)} periods` : 'steady'];
  },
};
export const PHOTON_FIGS = { Source: [pulse] };

const cost = {
  name: 'Memory', tip: 'What the texture takes on the graphics card, at 4 bytes a texel.',
  draw: v => { const mb = s => 4 * s ** 3 / 2 ** 20, p = plot(32, 128, 0, 8, [[32, '32'], [64, '64'], [96, '96'], [128, '128']], [[0, '0'], [4, '4'], [8, '8 MB']]), s = clamp(v.size, 32, 128); return [p.grid + p.line(mb, 'line') + dot(p.X(s), p.Y(mb(s))), `${n1(mb(s))} MB`]; },
};
export const NOISE_FIGS = { Texture: [cost] };

const tone = {
  name: 'Tone curve', tip: 'The print\u2019s level against the light, with the camera\u2019s own steps.',
  draw: v => {
    const at = x => probeTone(x, v), p = plot(0, 1, 0, 1, [[0, '0'], [0.5, '0.5'], [1, '1']], [[0, '0'], [1, '1']]), n = v.bits > 0 ? 2 ** Math.round(v.bits) : 0;
    const used = n && Math.max(1, Math.round((n - 1) * Math.max(0, v.rangeHi - v.rangeLo)) + 1);
    return [p.grid + p.line(x => x, 'thin') + p.line(at, 'line', 304), n ? `${used} step${used === 1 ? '' : 's'}` : 'no steps'];
  },
};
const bands = {
  name: 'Filter curves', tip: 'Red, green and blue out against the band\u2019s light.',
  draw: v => {
    const p = plot(0, 1, 0, 1, [[0, '0'], [0.5, '0.5'], [1, '1']], [[0, '0'], [1, '1']]);
    const c = (k, hue) => path(many(97, i => { const x = i / 96; return [p.X(x), p.Y((x * v[`band.gain${k}`]) ** v[`band.curve${k}`])]; }), 'line', `style="stroke: ${hue}"`);
    return [p.grid + c('R', 'oklch(0.65 0.19 28)') + c('G', 'oklch(0.75 0.17 150)') + c('B', 'oklch(0.62 0.16 260)'), ['R', 'G', 'B'].map(k => f2(v[`band.curve${k}`])).join(', ')];
  },
};
export const PROBE_FIGS = { Tone: [tone], 'Filter tone': [bands] };
