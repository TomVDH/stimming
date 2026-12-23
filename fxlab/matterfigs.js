// FX lab's figures for Smoke, Fire, Jet exhaust and Water, drawn from the modules' own maths. The kit is in figs.js.
import { swellHeight } from '../shared/water.js';
import { smokeLight } from '../shared/smoke-fx.js';
import { seaState } from '../shared/ocean-recipe.js';
import { dot, many, n1, path, plot } from './figs.js';

const f2 = x => x.toFixed(2);
/** Henyey-Greenstein at an angle in degrees, as a power of ten. */
const hg = (a, g) => Math.log10((1 - g * g) / (1 + g * g - 2 * g * Math.cos(a * Math.PI / 180)) ** 1.5);
const phase = key => ({
  name: 'Light by angle', tip: 'How bright the smoke is against the angle to the light. 0\u00b0 looks at the light.',
  draw: v => {
    const p = plot(0, 180, -2, 3, [[0, '0\u00b0'], [90, '90\u00b0'], [180, '180\u00b0']], [[-2, '0.01'], [0, '1'], [3, '1000']]), r = 10 ** (hg(0, v[key]) - hg(180, v[key]));
    return [p.grid + p.line(a => hg(a, v[key]), 'line'), r > 1.05 ? `${n1(r)}\u00d7 toward the light` : r < 0.95 ? `${n1(1 / r)}\u00d7 away from it` : 'even'];
  },
});
const depth = (look, gain) => ({
  name: 'Light through the smoke', tip: 'The light that is left, against how deep it goes. The thin line has no ambient light.',
  draw: v => {
    const l = look(v), p = plot(0, 4, 0, 1, [[0, '0'], [2, '2'], [4, '4 deep']], [[0, '0'], [1, '1']]), k = gain(v);
    return [p.grid + p.line(x => smokeLight(x * k, { ...l, ambient: 0 }), 'thin') + p.line(x => smokeLight(x * k, l), 'line'), `${f2(smokeLight(k, l))} at 1`];
  },
});
export const SMOKE_FIGS = { Light: [depth(v => v, v => v.absorb), phase('g')] };

const fade = (key, name, tip) => ({
  name, tip,
  draw: v => { const p = plot(0, 6, 0, 1, [[0, '0'], [3, '3'], [6, '6 s']], [[0, '0'], [1, '1']]), half = Math.LN2 / v[key]; return [p.grid + p.line(t => Math.exp(-v[key] * t), 'line') + (half < 6 ? dot(p.X(half), p.Y(0.5)) : ''), v[key] > 0 ? `half in ${f2(half)} s` : 'it stays']; },
});
export const FIRE_FIGS = {
  Flame: [fade('cooling', 'Heat over time', 'How fast the gas cools after it leaves the burner.')],
  Smoke: [fade('dissipation', 'Smoke over time', 'How fast the smoke thins.'), depth(v => ({ multi: v.multiScattering, powder: v.powder, ambient: v.shadowAmbient }), v => v.shadowAbsorption)],
};

const shape = {
  name: 'Shape', tip: 'The jet from the side, to scale: the nozzle is at the left.',
  draw: v => {
    const end = v.r0 + v.spread * v.len, k = Math.min(300 / v.len, 32 / end), x0 = 176 - v.len * k / 2, x1 = x0 + v.len * k, y = 38;
    return [`<path class="thin" d="M${n1(x0 - 14)} ${y}H${n1(x1 + 14)}"/>${path([[x0, y - v.r0 * k], [x1, y - end * k], [x1, y + end * k], [x0, y + v.r0 * k], [x0, y - v.r0 * k]], 'line')}`, `${n1(v.len)} m long, ${f2(2 * v.r0)} m wide`];
  },
};
// The bench thins soot by 1.1 / sLife a second.
const soot = {
  name: 'Soot over time', tip: 'How fast the soot thins.', hide: v => !v.soot,
  draw: v => { const p = plot(0, 12, 0, 1, [[0, '0'], [6, '6'], [12, '12 s']], [[0, '0'], [1, '1']]), half = Math.LN2 * v.sLife / 1.1; return [p.grid + p.line(t => Math.exp(-1.1 * t / v.sLife), 'line') + dot(p.X(half), p.Y(0.5)), `half in ${n1(half)} s`]; },
};
export const JET_FIGS = { Jet: [shape], Soot: [soot] };

const swell = {
  name: 'Swell', tip: 'A cut through the long waves, 200 m wide. Height is drawn larger than width.',
  draw: v => {
    const h = x => swellHeight(x, 0, 0, v.swell), all = many(97, i => h(i / 96 * 200)), p = plot(0, 200, -1, 1, [[0, '0'], [100, '100'], [200, '200 m']], [[-1, '\u22121 m'], [0, '0'], [1, '1 m']]);
    return [p.grid + p.line(h, 'line'), `${f2(Math.max(...all) - Math.min(...all))} m high`];
  },
};
const state = v => seaState(v.weather, { waves: v.waves, foam: v.foam, clear: v.clear, chopRatio: v.seaChop });
const rollers = {
  name: 'Rollers by weather', tip: 'The big rollers\u2019 height against the weather.', hide: v => !!v.engine,
  draw: v => {
    const at = w => seaState(w, { waves: v.waves }).hero, p = plot(0, 1, 0, 13, [[0, 'dry'], [0.5, '0.5'], [1, 'storm']], [[0, '0'], [6, '6'], [12, '12 m']]);
    return [p.grid + p.line(at, 'line') + dot(p.X(v.weather), p.Y(at(v.weather))), `${n1(state(v).hero)} m`];
  },
};
export const WATER_FIGS = { Waves: [swell], Sea: [rollers] };
