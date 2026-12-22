// FX lab's figures for Daytime, Weather, Precip and Fog, drawn from the modules' own maths. The kit is in figs.js.
import { dayAt, photocell } from '../shared/daytime.js';
import { weather } from '../shared/weather.js';
import { bankMarch, rushMarch } from '../shared/fog-fx.js';
import { clamp, dot, many, n1, path, plot, text } from './figs.js';

const f2 = x => x.toFixed(2);
const now = (p, x) => path([[p.X(x), 7], [p.X(x), 60]], 'thin');

const light = {
  name: 'Light over the day', tip: 'The key light\u2019s level against the hour. The thin line is the lamps.',
  draw: v => {
    const p = plot(0, 24, 0, 1, [0, 6, 12, 18, 24].map(h => [h, `${h}`]), [[0, '0'], [1, '1']]), d = dayAt(v.hour), x = v.hour >= 24 ? 24 : d.hour;
    return [p.grid + p.line(h => dayAt(h).lamps, 'thin') + p.line(h => dayAt(h).level, 'line') + now(p, x) + dot(p.X(x), p.Y(d.level)), `sun ${n1(d.elevation * 180 / Math.PI)}\u00b0, light ${f2(d.level)}, lamps ${f2(d.lamps)}`];
  },
};
const cell = {
  name: 'Photocell', tip: 'One lamp against the dark, with its mark at 0.5.',
  hide: v => v.scene !== 1,
  draw: v => { const p = plot(0.4, 0.8, 0, 1, [[0.4, '0.4'], [0.6, '0.6'], [0.8, '0.8 dark']], [[0, 'off'], [1, 'on']]); return [p.grid + p.line(x => photocell(x, 0.5, v.cell), 'line', 192), `on by ${f2(0.5 + v.cell)}`]; },
};
export const DAYTIME_FIGS = { Time: [light], Lamps: [cell] };

// Each value against its own top in a full storm.
const DRIVEN = [['rain', 'rain', 1.4], ['wind', 'wind', 14], ['clouds', 'cloud', 1], ['haze', 'haze', 1], ['chop', 'chop', 0.34], ['swell', 'swell', 0.028], ['rings', 'rings', 1]];
const drives = {
  name: 'What it drives', tip: 'The values weather() gives, each against its own top. Fog stills the wind and the water.',
  draw: v => {
    const w = weather(v.storm, { fog: v.fog }), step = 336 / DRIVEN.length;
    return [DRIVEN.map(([k, n, top], i) => { const x = clamp(w[k] / top, 0, 1); return `<rect class="pick" x="${n1(8 + step * (i + 0.2))}" y="${n1(58 - 50 * x)}" width="${n1(step * 0.6)}" height="${n1(50 * x)}"/>${text(8 + step * (i + 0.5), 74, n)}`; }).join(''), `wind ${n1(w.wind)} m/s`];
  },
};
const sight = {
  name: 'Visibility', tip: 'How far the eye sees against the fog, on a log scale.',
  draw: v => {
    const far = f => Math.log10(weather(0, { fog: f }).vis), p = plot(0, 1, 1, 5, [[0, '0'], [0.5, '0.5'], [1, '1']], [[1, '10 m'], [3, '1 km'], [5, '100']]), m = weather(0, { fog: v.fog }).vis;
    return [p.grid + p.line(far, 'line') + dot(p.X(v.fog), p.Y(far(v.fog))), m >= 1e5 ? 'clear' : m >= 1000 ? `${n1(m / 1000)} km` : `${Math.round(m)} m`];
  },
};
export const WEATHER_FIGS = { Weather: [drives, sight] };

const streak = {
  name: 'Streak', tip: 'One drop to scale: as wide as it is, as long as it falls in one exposure.',
  draw: v => {
    const long = v.fall * v.expo * 1000, wide = v.radius * 2000, k = Math.min(300 / Math.max(long + wide, 1e-3), 12), r = wide * k / 2, l = long * k;
    return [`<rect class="pick" x="${n1(176 - l / 2 - r)}" y="${n1(39 - r)}" width="${n1(l + 2 * r)}" height="${n1(2 * r)}" rx="${n1(r)}"/>`, `${n1(wide)} mm wide, ${n1(long)} mm long`];
  },
};
const lobe = {
  name: 'Light by angle', tip: 'How bright a drop is against the angle to the lamp. 0\u00b0 looks at the lamp.',
  draw: v => {
    const g = v.lobe, hg = a => Math.log10((1 - g * g) / (1 + g * g - 2 * g * Math.cos(a * Math.PI / 180)) ** 1.5), p = plot(0, 180, -2, 3, [[0, '0\u00b0'], [90, '90\u00b0'], [180, '180\u00b0']], [[-2, '0.01'], [0, '1'], [3, '1000']]);
    return [p.grid + p.line(hg, 'line'), `${Math.round(10 ** (hg(0) - hg(180)))}\u00d7 toward the lamp`];
  },
};
export const PRECIP_FIGS = { Drops: [lobe], Motion: [streak] };

const FAR = 5000;
/** Steps on a log scale of metres. @param {[number[], string][]} sets */
const steps = (sets, lo, hi) => {
  const p = plot(Math.log10(lo), Math.log10(hi), 0, 1, [lo, Math.round(Math.sqrt(lo * hi)), hi].map(m => [Math.log10(m), `${m} m`]), []);
  return `<path class="grid" d="M32 60H336"/>${p.grid}${sets.map(([ts, cls]) => many(ts.length, i => { const x = p.X(clamp(Math.log10(Math.max(ts[i], lo)), Math.log10(lo), Math.log10(hi))); return path([[x, cls === 'line' ? 12 : 30], [x, 60]], cls); }).join('')).join('')}`;
};
const banks = {
  name: 'Steps along a ray', tip: 'Where fvMarch() samples a ray of 5 km. The steps grow with distance.',
  draw: v => [steps([[bankMarch(Math.round(v.marchSteps), FAR), 'line']], 1, FAR), `${Math.round(v.marchSteps)} steps`],
};
const rush = {
  name: 'Steps along a ray', tip: 'Where rfMarch() samples. Tall lines are the fine steps, short ones the coarse tail.',
  draw: v => { const m = rushMarch(v); return [steps([[m.fine, 'line'], [m.coarse, 'thin']], 0.1, 1000), `${m.fine.length} fine, ${m.coarse.length} coarse`]; },
};
export const FOG_FIGS = { Banks: [banks], March: [rush] };
