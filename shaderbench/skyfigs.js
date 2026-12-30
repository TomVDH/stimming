// The Shader bench's figures for Daytime, Weather, Clouds, Precip and Fog, drawn from the modules' own maths. The kit is in figs.js.
import { dayAt, photocell } from '../shared/daytime.js';
import { weather } from '../shared/weather.js';
import { clShaftGate } from '../shared/clouds.js';
import { deckLight, deckTop } from '../shared/clouddeck-fx.js';
import { wallDrop, wallProfile } from '../shared/stormbase.js';
import { bankMarch, rushMarch } from '../shared/fog-fx.js';
import { clamp, dot, many, n1, part, path, plot, text } from './figs.js';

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
  name: 'Visibility', tip: 'How far the eye sees against the fog, on a log scale up to 100 km. Under 1 km is fog; over it is mist (WMO).',
  draw: v => {
    const far = f => Math.log10(weather(0, { fog: f }).vis), p = plot(0, 1, 1, 5, [[0, '0'], [0.5, '0.5'], [1, '1']], [[1, '10 m'], [3, '1 km'], [5, '100']]), m = weather(0, { fog: v.fog }).vis;
    return [p.grid + p.line(far, 'line') + dot(p.X(v.fog), p.Y(far(v.fog))), m >= 1e5 ? 'clear' : m >= 1000 ? `${n1(m / 1000)} km` : `${Math.round(m)} m`];
  },
};
/** Each part of the scene takes its amount from weather(). */
const scene = {
  name: 'Parts of the weather', h: 168, parts: true,
  tip: 'What weather() gives, in one view: the cloud\u2019s share of the sky, the rain in the air, the wind as an arrow, the sea\u2019s swell and chop, and the fog layer to scale at the left. Click a name to go to its control.',
  draw: v => {
    const w = weather(v.storm, { fog: v.fog }), ground = 136, deck = many(12, i => {
      // The cloud fills the sky from the middle out, one block to a twelfth.
      const on = clamp(w.clouds * 12 - (Math.abs(i - 5.5) * 2 - 1), 0, 1);
      return on > 0 ? `<path class="glass" opacity="${f2(on)}" d="M${8 + i * 28} 52a14 ${n1(10 + 6 * ((i * 0.618) % 1))} 0 0 1 28 0z"/>` : '';
    }).join('');
    const slant = clamp(w.wind * 0.9, 0, 14), drops = Math.round(34 * w.air), rain = many(drops, i => { const x = 20 + (i * 0.618034 % 1) * 312, y = 60 + (i * 0.754878 % 1) * 52; return `<path class="line slim" opacity="0.6" d="M${n1(x)} ${n1(y)}l${n1(slant)} 13"/>`; }).join('');
    const sea = path(many(173, i => { const x = 4 + i * 2; return [x, ground + 8 * w.swell / 0.028 * Math.sin(x / 26) + 3 * w.chop / 0.34 * Math.sin(x / 5.3 + Math.sin(x / 11))]; }), 'line');
    const long = 14 + 70 * w.wind / 14, blow = `<path class="now-line" d="M${n1(176 - long / 2)} 84H${n1(176 + long / 2)}m-6 -5l6 5l-6 5"/>`;
    // The layer's top stands at the height where a third of the fog is left.
    const high = w.fogH / 200 * 74, thick = clamp(0.12 + 0.6 * v.fog, 0, 0.8), fog = `<rect x="4" y="${n1(ground - high)}" width="344" height="${n1(high)}" fill="var(--fg)" fill-opacity="${f2(thick)}"/><path class="axis" d="M4 ${n1(ground - high)}H348"/>${text(12, ground - high - 4, `${Math.round(w.fogH)} m`, 'start')}`;
    const sun = `<circle class="now" cx="316" cy="28" r="9" opacity="${f2(w.sunK)}"/>`;
    return [`<path class="grid" d="M4 ${ground}H348"/>` + part('storm', 'Cloud', w.clouds > 0, 12, 18, 'start', deck) + part('storm', 'Rain', w.air > 0, 12, 160, 'start', rain) + part('storm', 'Waves', true, 176, 160, 'middle', sea)
      + part('storm', 'Wind', w.wind > 0.05, 176, 18, 'middle', w.wind > 0.05 ? blow : '') + part('fog', 'Fog layer', v.fog > 0, 340, 160, 'end', v.fog > 0 ? fog : '') + part('fog', 'Sun', w.sunK > 0, 300, 18, 'end', sun),
    `wind ${n1(w.wind)} m/s`];
  },
};
const LINES = [['clouds', 'cloud', 1], ['wind', 'wind', 14], ['air', 'rain', 1], ['haze', 'haze', 1]];
const curves = {
  name: 'Values by storm', h: 110, tip: 'How the cloud, the wind, the rain and the haze grow with Storm, each against its own top, at this fog.',
  draw: v => {
    const p = plot(0, 1, 0, 1, [[0, '0'], [0.5, '0.5'], [1, 'storm']], [[0, '0'], [1, '1']], { l: 32, r: 306, t: 10, b: 92 }), f = (k, top) => x => weather(x, { fog: v.fog })[k] / top;
    // The names stand at the right end, at least eleven units apart.
    const at = LINES.map(([k, n, top]) => [p.Y(f(k, top)(1)) + 4, n]).sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < at.length; i++) at[i][0] = Math.max(at[i][0], at[i - 1][0] + 11);
    return [p.grid + path([[p.X(v.storm), 10], [p.X(v.storm), 92]], 'axis') + LINES.map(([k, , top]) => p.line(f(k, top), k === 'wind' ? 'now-line' : k === 'haze' ? 'thin' : 'line') + dot(p.X(v.storm), p.Y(f(k, top)(v.storm)), 2.5)).join('') + at.map(([y, n]) => text(310, y, n, 'start')).join(''), `cloud ${Math.round(f('clouds', 1)(v.storm) * 100)} %`];
  },
};
const gusts = {
  name: 'Gusts', tip: 'The wind over one minute: the mean, times the gust factor that weather() gives with a time.',
  draw: v => {
    const f = t => { const w = weather(v.storm, { fog: v.fog, t }); return w.wind * w.gust; }, all = many(121, i => f(i / 2)), top = [2, 5, 10, 15, 20, 30].find(x => x >= Math.max(...all)) ?? 30, mean = weather(v.storm, { fog: v.fog }).wind;
    const p = plot(0, 60, 0, top, [[0, '0'], [30, '30'], [60, '60 s']], [[0, '0'], [top, `${top}`]]);
    return [p.grid + p.line(() => mean, 'thin', 2) + p.line(f, 'line', 160), `${n1(Math.min(...all))} to ${n1(Math.max(...all))} m/s`];
  },
};
const layer = {
  name: 'Fog by height', h: 100, hide: v => !(v.fog > 0), tip: 'How much of the ground\u2019s fog is left against height: it thins by exp(\u2212height \u00f7 layer height). Thick fog lies low.',
  draw: v => {
    const w = weather(0, { fog: v.fog }), p = plot(0, 1, 0, 400, [[0, '0'], [0.5, '50'], [1, '100 %']], [[0, '0'], [200, '200'], [400, '400']], { l: 32, r: 336, t: 8, b: 82 });
    return [p.grid + path(many(65, i => { const h = i / 64 * 400; return [p.X(Math.exp(-h / w.fogH)), p.Y(h)]; }), 'line') + dot(p.X(Math.exp(-1)), p.Y(w.fogH)), `layer ${Math.round(w.fogH)} m`];
  },
};
const direct = {
  name: 'Direct sun', tip: 'The share of the sun\u2019s own light that reaches the ground, against the fog.',
  draw: v => { const f = x => weather(0, { fog: x }).sunK, p = plot(0, 1, 0, 1, [[0, '0'], [0.5, '0.5'], [1, '1']], [[0, '0'], [1, '1']]); return [p.grid + p.line(f, 'line') + dot(p.X(v.fog), p.Y(f(v.fog))), `${Math.round(f(v.fog) * 100)} %`]; },
};
/** Weather's figures, by section of WEATHER_FX. @type {Record<string, import('./figs.js').Fig[]>} */
export const WEATHER_FIGS = { Storm: [scene, drives, curves, gusts], Fog: [sight, layer, direct] };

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

/* ---------- clouds ---------- */
const EARTH = 6371;
const deckOff = v => v.call === 'light', lightOff = v => v.call !== 'light';
const hash = (i, seed) => { const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; return x - Math.floor(x); };
/** A height over the whole width, with its number at the right. */
const kmLine = (y, s, under = false) => `<path class="grid" d="M4 ${n1(y)}H348"/>${text(344, under ? y + 10 : y - 3, s, 'end', 'small')}`;
const deckSection = {
  name: 'Sky in section', h: 200, parts: true, hide: deckOff,
  tip: 'The two cloud layers to scale, 36 km wide and 13 km high. The clouds are drawn, not simulated: their share of the width is the cover, their height follows the deck\u2019s own rule, their weight is the density. Click a name to go to its control.',
  draw: v => {
    const k = 344 / 36, Y = h => 164 - h * k, base = v.base, top = deckTop(v.cover, base, v.top), n = 18, seed = Math.round(v.pattern) + 1;
    const cells = many(n, i => hash(i, seed)), order = [...cells].sort((a, b) => a - b), full = v.cover * n, solid = 0.12 + 0.6 * (1 - Math.exp(-v.dens / 9));
    const domes = cells.map((c, i) => {
      const on = clamp(full - order.indexOf(c), 0, 1), size = 0.35 + 0.65 * (1 - order.indexOf(c) / n);
      if (on <= 0) return '';
      // The deck stands a cell of strength c at 0.6 c + 0.27 of its height; the strongest fills most of it.
      const tall = (top - base) * (0.6 * size + 0.27) * k, x = 4 + (i + 0.5) * 344 / n, r = 344 / n * (0.4 + 0.25 * on);
      return `<path d="M${n1(x - r)} ${n1(Y(base))}C${n1(x - r)} ${n1(Y(base) - tall * 1.33)} ${n1(x + r)} ${n1(Y(base) - tall * 1.33)} ${n1(x + r)} ${n1(Y(base))}Z" fill="var(--fg)" fill-opacity="${f2(solid * on)}" stroke="var(--fg)" stroke-opacity="${f2(on * 0.8)}"/>`;
    }).join('');
    const on = v.cover > 0, high = v.high > 0, sheet = high ? many(20, i => (hash(i, 7) < v.high ? `<path class="line" d="M${n1(5 + i * 17.2)} ${n1(Y(v.sheet) + 2 * hash(i, 3))}h15"/>` : '')).join('') : '';
    return [`<path class="grid" d="M4 164H348"/>` + part('cover', 'Cloud cover', on, 8, 192, 'start', domes)
      + part('dens', 'Density', on, 176, 192, 'middle') + part('pattern', 'Pattern', on, 344, 192, 'end')
      + part('base', 'Cloud base', on, 8, Y(base) + 13, 'start', on ? kmLine(Y(base), `${n1(base)} km`, true) : '')
      + part('top', 'Cloud top', on, 8, Math.min(Y(top) - 4, Y(base) - 10), 'start', on ? kmLine(Y(top), `${n1(top)} km`) : '')
      + part('high', 'High cloud', high, 8, 14, 'start', sheet) + part('sheet', 'High cloud height', high, 344, 14, 'end', high ? kmLine(Y(v.sheet), `${n1(v.sheet)} km`) : ''),
    on ? `${n1(top - base)} km deep` : 'no low cloud'];
  },
};
const growth = {
  name: 'Cloud top by cover', hide: v => deckOff(v) || !(v.cover > 0), tip: 'The height the tallest cloud reaches against the cover. Scattered cloud stays low. The thin line is the base.',
  draw: v => {
    const top = Math.max(2, Math.ceil(v.top)), p = plot(0, 1, 0, top, [[0, 'clear'], [0.5, '50 %'], [1, 'overcast']], [[0, '0'], [top, `${top} km`]]);
    return [p.grid + p.line(() => v.base, 'thin', 2) + p.line(x => deckTop(x, v.base, v.top), 'line') + dot(p.X(v.cover), p.Y(deckTop(v.cover, v.base, v.top))), `${n1(deckTop(v.cover, v.base, v.top))} km`];
  },
};
const through = {
  name: 'Light through the cloud', hide: v => deckOff(v) || !(v.cover > 0), tip: 'The sunlight that is left against the depth of solid cloud, with the scattered light the deck adds. The thin line is the direct light alone.',
  draw: v => {
    const p = plot(0, 2, 0, 1, [[0, '0'], [1, '1'], [2, '2 km']], [[0, '0'], [1, '1']]), half = many(401, i => i / 200).find(x => deckLight(x * v.dens) <= 0.5);
    return [p.grid + p.line(x => Math.exp(-x * v.dens), 'thin') + p.line(x => deckLight(x * v.dens), 'line') + (half ? dot(p.X(half), p.Y(0.5)) : ''), half ? `half in ${Math.round(half * 1000)} m` : ''];
  },
};
/** How far the sun is under the horizon, in degrees, when it leaves a cloud at this height. */
const lastSun = km => Math.acos(EARTH / (EARTH + km)) * 180 / Math.PI;
const afterglow = {
  name: 'Last sun by height', hide: v => deckOff(v) || !(v.high > 0), tip: 'How far the sun stands under the horizon when it leaves a cloud, against the cloud\u2019s height. The dots are the cloud base and the high sheet: between them only the sheet is lit, from below.',
  draw: v => { const p = plot(0, 12, 0, 4, [[0, '0'], [6, '6'], [12, '12 km']], [[0, '0'], [2, '\u22122\u00b0'], [4, '\u22124\u00b0']]); return [p.grid + p.line(lastSun, 'line') + dot(p.X(v.base), p.Y(lastSun(v.base)), 2.5) + dot(p.X(v.sheet), p.Y(lastSun(v.sheet))), `lit to \u2212${n1(lastSun(v.sheet))}\u00b0`]; },
};
/** The sun over the Cloud light model, and how far the shafts are let in. @param {Record<string, any>} v */
export const shaftSun = v => { const d = dayAt(v.cHour), gate = clShaftGate(d.sun[1], 1 - d.day); return { up: d.sun[1], night: 1 - d.day, deg: Math.asin(clamp(d.sun[1], -1, 1)) * 180 / Math.PI, gate, k: gate * v.gain }; };
const shafts = {
  name: 'Shafts in section', h: 158, parts: true, hide: lightOff,
  tip: 'The deck and the sun\u2019s rays to scale, 16 km wide. A ray in the shade of a cloud is cut; the marked length is the longest path through the deck that counts. Click a name to go to its control.',
  draw: v => {
    const k = 344 / 16, Y = h => 124 - h * k, top = Math.max(v.top, v.base + 0.05), { up, k: strength, deg } = shaftSun(v), sun = Math.max(up, 0.03), run = Math.sqrt(1 - sun * sun) / sun, n = 8, cells = many(n, i => hash(i, 4)), order = [...cells].sort((a, b) => a - b);
    const lit = many(n, i => order.indexOf(cells[i]) >= v.cover * n);
    const cloud = many(n, i => (lit[i] ? '' : `<rect class="glass" x="${n1(4 + i * 43 + 1)}" y="${n1(Y(top))}" width="41" height="${n1((top - v.base) * k)}" rx="9"/>`)).join('');
    const ray = (x, from, to, cls, more = '') => path([[x + (from - v.base) * run * k, Y(from)], [x + (to - v.base) * run * k, Y(to)]], cls, more);
    const beams = up > 0.01 ? many(n, i => (lit[i] ? ray(4 + (i + 0.5) * 43, v.base, 0, 'ray', `style="stroke-width:7" opacity="${f2(clamp(0.15 + strength * 0.5, 0, 1))}"`) : '')).join('') : '';
    const inside = Math.min(v.reach, (top - v.base) / sun) * sun, marked = lit.findIndex((x, i) => !x && i > 1), at = 4 + ((marked < 0 ? 3 : marked) + 0.5) * 43;
    return [`<clipPath id="skS"><rect x="4" y="4" width="344" height="120"/></clipPath><path class="grid" d="M4 124H348"/><g clip-path="url(#skS)">${cloud}</g>`
      + part('gain', 'Shaft intensity', v.gain > 0, 8, 150, 'start', `<g clip-path="url(#skS)">${v.gain > 0 ? beams : ''}</g>`) + part('ext', 'Extinction', true, 196, 150, 'middle')
      + part('reach', 'Shade depth', v.gain > 0, 344, 150, 'end', v.gain > 0 && up > 0.01 ? `<g clip-path="url(#skS)">${ray(at, v.base, v.base + inside, 'now-line', 'style="stroke-width:3"')}</g>` : '')
      + part('base', 'Cloud base', true, 8, Y(v.base) + 13, 'start', kmLine(Y(v.base), `${n1(v.base)} km`, true)) + part('top', 'Cloud top', true, 8, Y(top) - 4, 'start', kmLine(Y(top), `${n1(top)} km`)),
    `sun ${deg < 0 ? '\u2212' : ''}${n1(Math.abs(deg))}\u00b0`];
  },
};
const lobes = (mu, f, b, share) => { const hg = g => (1 - g * g) / (1 + g * g - 2 * g * mu) ** 1.5; return hg(f) * (1 - share) + hg(b) * share; };
const phase = {
  name: 'Phase function', hide: lightOff, tip: 'How bright the cloud is against the angle to the sun, on a log scale. 0\u00b0 looks at the sun; 1 is even light. The thin line is the shipped curve, clPhase(); the line is the lab\u2019s, from the three phase controls in Test scene.',
  draw: v => {
    const p = plot(0, 180, -1, 2, [[0, '0\u00b0'], [90, '90\u00b0'], [180, '180\u00b0']], [[-1, '0.1'], [0, '1'], [1, '10'], [2, '100']]), f = (...g) => a => Math.log10(Math.max(1e-3, lobes(Math.cos(a * Math.PI / 180), ...g)));
    return [p.grid + p.line(f(0.72, -0.2, 0.35), 'thin') + p.line(f(v.gF, v.gB, v.lobe), 'line'), `${n1(lobes(1, v.gF, v.gB, v.lobe))}\u00d7 at the sun`];
  },
};
const gate = {
  name: 'Shafts by sun height', hide: lightOff, tip: 'The strength of the shafts against the sun\u2019s height: they show with a low sun, at dawn and late in the day. Shaft intensity scales it.',
  draw: v => {
    const s = shaftSun(v), top = Math.max(1, Math.ceil(v.gain)), p = plot(-10, 60, 0, top, [[-10, '\u221210\u00b0'], [0, '0\u00b0'], [30, '30\u00b0'], [60, '60\u00b0']], [[0, '0'], [top, `${top}`]]);
    return [p.grid + p.line(a => clShaftGate(Math.sin(a * Math.PI / 180), s.night) * v.gain, 'line', 140) + dot(p.X(clamp(s.deg, -10, 60)), p.Y(s.k)), f2(s.k)];
  },
};
const veil = {
  name: 'Shade under the cloud', hide: lightOff, tip: 'The sunlight that is left behind a cloud of full density, against the path through it. The line ends its fall at Shade depth.',
  draw: v => { const p = plot(0, 3, 0, 1, [[0, '0'], [1.5, '1.5'], [3, '3']], [[0, '0'], [1, '1']]), f = x => Math.exp(-Math.min(x, v.reach) * v.ext); return [p.grid + p.line(f, 'line', 192) + dot(p.X(v.reach), p.Y(f(v.reach))), `${(f(9) * 100).toFixed(f(9) < 0.1 ? 1 : 0)} % left`]; },
};
const stormSection = {
  name: 'Storm base in section', h: 124, parts: true, hide: v => v.call !== 'storm',
  tip: 'A sketch of the folds and the wall above an updraft. The height is at the centre of the wall.',
  draw: v => {
    const wall = wallDrop(v, v.base, 1), floor = v.base - wall;
    const line = many(161, i => {
      const x = (i - 80) / 16, pit = v.wall > 0 ? wallProfile(x / 1.8, 0, 0) : 0;
      const fold = v.folds * Math.cos(x * 3.6 / v.span);
      return [176 + 34 * x, 44 + 62 * Math.min(v.base - 0.12, fold * (1 - pit) + wall * pit)];
    });
    return [path([[6, 44], [346, 44]], 'grid') + path(line, 'line')
      + part('folds', 'Fold depth', v.folds > 0, 6, 103, 'start')
      + part('span', 'Fold width', v.folds > 0, 6, 119, 'start')
      + part('wall', 'Wall cloud drop', v.wall > 0, 176, 103, 'middle')
      + part('grazing', 'Edge light', v.grazing > 0, 344, 103, 'end'),
    v.cover ? `${Math.round(floor * 1000)} m above ground` : 'no low cloud'];
  },
};
/** The Clouds card's figures, by section of CLOUDS_FX. @type {Record<string, import('./figs.js').Fig[]>} */
export const CLOUD_FIGS = { 'Storm base': [stormSection], 'Low cloud': [deckSection, growth, through, shafts, phase], 'High cloud': [afterglow], 'Light shafts': [gate, veil] };
