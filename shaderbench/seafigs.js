// The Shader bench's figures for the Water card, lake and sea, drawn from the modules' own maths. The kit is in figs.js.
// It also holds the sea state of a weather value, for the card's readout and its presets.
import { ringDrops, swellHeight, waveSets } from '../shared/water.js';
import { oceanDensity } from '../shared/ocean.js';
import { SEA_CASCADES, SEA_PALETTE_NAMES, STORM_FFT, applySeaPalette, seaState } from '../shared/ocean-recipe.js';
import { FOAM_FADE, ROLLERS, legSway, rollerAlong } from '../shared/ocean-rollers.js';
import { FOAM_CELLS, FOAM_SIZES } from '../shared/foamfluid.js';
import { FOAMFIELD_CELLS, FOAMFIELD_DEFAULTS, FOAMFIELD_SIZES, fieldSizes } from '../shared/foamfield.js';
import { SEA_FX, SPUME_FROM, seaIdle } from '../shared/water-fx.js';
import { csEta, csFocus, csRay } from '../shared/caustics-fx.js';
import { wdSpread } from '../shared/wetground-fx.js';
import { FIG_W, clamp, dot, ends, many, n1, part, path, plot, text } from './figs.js';

const f2 = x => x.toFixed(2);
/** The lab's own sea colours, in linear light: deep water, and the light through the waves. */
export const LAB_SEA = { deep: [0.003, 0.016, 0.026], scatter: [0.001, 0.071, 0.068] };

/* ---------- the sea state ---------- */
const cache = new Map();
/** seaState() at one weather with rollers at 1, kept: a figure asks for a whole curve on every redraw. */
const recipe = w => {
  const k = Math.round(w * 200) / 200;
  if (!cache.has(k)) cache.set(k, { ...seaState(k, { waves: 1, stormFft: STORM_FFT.fine }), short: seaState(k, { waves: 0, stormFft: STORM_FFT.fine }).hs });
  return cache.get(k);
};
/** The significant wave height in metres, as the shader takes it. @param {number} w Weather. @param {number} waves Roller height. */
export const seaHeight = (w, waves = 1) => { const s = recipe(w); return s.short + (s.hs - s.short) * waves; };
// WMO code table 3700: each sea state's lowest significant wave height, in metres.
const WMO = [[0, 'Calm'], [0.1, 'Smooth'], [0.5, 'Slight'], [1.25, 'Moderate'], [2.5, 'Rough'], [4, 'Very rough'], [6, 'High'], [9, 'Very high'], [14, 'Phenomenal']];
/** The name of a wave height, by WMO code table 3700. @param {number} hs */
export const seaName = hs => WMO.findLast(([lo]) => hs >= lo)?.[1] ?? 'Calm';
/** The weather that brings each sea state, with rollers at 1: near the middle of its band. */
export const SEA_STATES = /** @type {[string, number][]} */ ([['Slight', 0.05], ['Moderate', 0.2], ['Rough', 0.35], ['Very rough', 0.5], ['High', 0.7], ['Very high', 0.9]]);
const storm = v => !!v.engine;

/* ---------- waves in section ---------- */
const DIR = Math.atan2(ROLLERS[0][1], ROLLERS[0][0]), CX = Math.cos(DIR), CZ = Math.sin(DIR), LONG = 600, SHORT = 48;
const cuts = new Map();
/** The short waves down the wind: wavenumber, amplitude and phase of each part, from the module's spectrum. */
const shortWaves = w => {
  const key = Math.round(w * 200) / 200;
  if (!cuts.has(key)) {
    const { systems, fft } = recipe(key), k0 = 2 * Math.PI / 300, step = (300 / 5) ** (1 / SHORT);
    cuts.set(key, many(SHORT, i => {
      const k = k0 * step ** (i + 0.5), dk = k0 * step ** i * (step - 1);
      let s = 0;
      // All the waves that cross the cut with this spacing.
      for (let j = -14; j < 14; j++) { const q = (j + 0.5) * k / 5; s += (oceanDensity(k * CX - q * CZ, k * CZ + q * CX, systems, 0.08) + oceanDensity(-k * CX - q * CZ, -k * CZ + q * CX, systems, 0.08)) * k / 5; }
      return { k, a: Math.sqrt(2 * s * dk) * fft, p: 2 * Math.PI * ((i * 0.618034 + 0.13) % 1) };
    }));
  }
  return cuts.get(key);
};
const AT = { x: 0, z: 0, set(x, z) { this.x = x; this.z = z; } };
/** The water that rests s metres down the wind: where the waves carry it, and its height. The rollers alone, then all. */
export function water(v, s) {
  const r = recipe(v.weather), h = legSway(s * CX, s * CZ, 0, r.hero * v.waves, r.red, AT, undefined, v.lean ? r.lean : 0, !!v.lulls), x = s + (s * CX - AT.x) * CX + (s * CZ - AT.z) * CZ;
  let dx = 0, y = h;
  // The card's sea pulls the water to the crests (waterscape.ts, pinch).
  for (const { k, a, p } of shortWaves(v.weather)) { y += a * Math.cos(k * s + p); dx -= a * Math.sin(k * s + p); }
  return { roll: [x, h], all: [x + dx * r.chopK * v.seaChop, y] };
}
/** Where the cut starts: the tallest roller of the first 4 km stands at 0.6 of the picture. */
const FROM = (() => {
  const { hero, red } = recipe(SEA_FX.defaults.weather);
  let best = 0, top = 0;
  for (let s = 400; s < 4000; s += 5) { const h = legSway(s * CX, s * CZ, 0, hero, red, AT); if (h > top) { top = h; best = s; } }
  return best - 0.6 * LONG;
})();
const section = {
  name: 'Wave profile', h: 176, parts: true, hide: storm,
  tip: 'The sea in section, 600 m down the wind. The thin line is the big rollers alone. Height is drawn larger than width by the factor in the reading. Click a name to go to its control.',
  draw: v => {
    const pts = many(451, i => water(v, FROM + (i / 450 * 1.2 - 0.1) * LONG)).map(p => ({ all: [p.all[0] - FROM, p.all[1]], roll: [p.roll[0] - FROM, p.roll[1]] })), all = pts.map(p => p.all), roll = pts.map(p => p.roll);
    const most = Math.max(0.5, ...all.map(p => Math.abs(p[1]))), X = x => 4 + x / LONG * 344, k = [1, 2, 3, 4, 5, 6, 8, 10, 15, 20, 30].findLast(n => n * most * 344 / LONG <= 46) ?? 1, Y = y => 90 - y * k * 344 / LONG;
    const inside = roll.filter(p => p[0] > 40 && p[0] < LONG - 40), top = inside.reduce((a, p) => (p[1] > a[1] ? p : a)), low = inside.filter(p => p[0] < top[0]).reduce((a, p) => (p[1] < a[1] ? p : a), [40, 0]);
    // A short wave behind the crest.
    const chop = pts.filter(p => p.all[0] > 60 && p.all[0] < top[0] - 90).reduce((a, p) => (p.all[1] - p.roll[1] > a.all[1] - a.roll[1] ? p : a), pts[90]);
    const s = recipe(v.weather), tx = X(top[0]), lx = X(low[0]);
    const height = `<path class="now-line" d="M${n1(lx)} ${n1(Y(top[1]))}V${n1(Y(low[1]))}M${n1(lx - 4)} ${n1(Y(top[1]))}h8M${n1(lx - 4)} ${n1(Y(low[1]))}h8"/><path class="grid" d="M${n1(lx)} ${n1(Y(top[1]))}H${n1(tx)}"/>`;
    // A leaning crest moves ahead by its height times the lean.
    const lean = `<path class="axis" d="M${n1(tx)} 24V${n1(Y(top[1]))}"/>`;
    const push = `<path class="grid" d="M${n1(X(chop.all[0]))} ${n1(Y(chop.all[1]))}L${n1(X(chop.all[0]))} 24"/>${dot(X(chop.all[0]), Y(chop.all[1]), 3)}`;
    return [`<clipPath id="sgP"><rect x="4" y="4" width="344" height="168"/></clipPath><g clip-path="url(#sgP)"><path class="axis" d="M4 90H348"/>${path(roll.map(p => [X(p[0]), Y(p[1])]), 'thin')}${path(all.map(p => [X(p[0]), Y(p[1])]), 'line')}</g>`
      + part('seaChop', 'Choppiness', true, 90, 18, 'middle', push) + part('lean', 'Crest lean', !!v.lean, 262, 18, 'middle', lean) + part('waves', 'Roller height', s.hero > 0, 8, 164, 'start', height) + part('lulls', 'Roller lulls', !!v.lulls, 344, 164, 'end')
      + `<path class="line slim" d="M176 160h34m-5 -4l5 4l-5 4"/>${text(172, 164, 'wind', 'end')}`,
    `height \u00d7${k}`];
  },
};
const height = {
  name: 'Wave height by weather', hide: storm, tip: 'Significant wave height against the weather, as the shader takes it: 1.2 times the roller height, plus the short waves. The thin line is the short waves alone. The reading names the sea state by WMO code table 3700.',
  draw: v => {
    const p = plot(0, 1, 0, 24, [[0, 'dry'], [0.5, '0.5'], [1, 'storm']], [[0, '0'], [12, '12'], [24, '24 m']]), hs = seaHeight(v.weather, v.waves);
    return [p.grid + p.line(w => recipe(w).short, 'thin', 48) + p.line(w => seaHeight(w, v.waves), 'line', 48) + dot(p.X(v.weather), p.Y(hs)), `${n1(hs)} m, ${seaName(hs).toLowerCase()}`];
  },
};
const spectrum = {
  name: 'Wave spectrum', hide: storm, h: 92, tip: 'Line: the height of the short waves by wavelength, against its own top. Bars: the four big rollers, against the tallest. The dashed lines part the three tiles the short waves come from, at 45 m and 7 m.',
  draw: v => {
    const box = { l: 32, r: 336, t: 8, b: 74 }, waves = shortWaves(v.weather), crest = waves.reduce((a, w) => (w.a > a.a ? w : a)), lg = Math.log10;
    const p = plot(lg(5), lg(300), 0, 1, [[lg(5), '5'], [lg(20), '20'], [2, '100'], [lg(300), '300 m']], [[0, '0'], [1, '1']], box);
    const cuts = SEA_CASCADES.map(c => 2 * Math.PI / c.kMax).filter(x => x > 0).map(x => `<path class="axis" d="M${n1(p.X(lg(x)))} 8V74"/>`).join('');
    return [p.grid + cuts + path(waves.map(w => [p.X(lg(2 * Math.PI / w.k)), p.Y(w.a / crest.a)]), 'line')
      + ROLLERS.map(([, , len, rel]) => `<rect class="pick" x="${n1(p.X(lg(len)) - 3)}" y="${n1(p.Y(rel))}" width="6" height="${n1(74 - p.Y(rel))}"/>`).join(''), `short waves peak at ${Math.round(2 * Math.PI / crest.k)} m`];
  },
};
const along = {
  name: 'Height along a crest', hide: storm, tip: 'One big roller seen along its crest, 3 km of it, as a share of its full height. Roller lulls makes it dip and rise.',
  draw: v => {
    const [, , len] = ROLLERS[0], k = 2 * Math.PI / len, red = recipe(v.weather).red, f = x => (v.lulls ? rollerAlong(k, x * 1000, len, red) : 1), all = many(97, i => f(i / 32));
    const p = plot(0, 3, 0, 1, [[0, '0'], [1.5, '1.5'], [3, '3 km']], [[0, '0'], [1, '1']]);
    return [p.grid + p.line(f, 'line', 192), `${Math.round(Math.min(...all) * 100)} to ${Math.round(Math.max(...all) * 100)} %`];
  },
};

/* ---------- foam ---------- */
const NAME = Object.fromEntries(SEA_FX.rows.map(r => [r[0], r[1]]));
/** One crest that runs to the right, in section: steep ahead, long behind. */
const crestY = x => 104 - 34 * Math.exp(-(((x - 236) / (x < 236 ? 62 : 26)) ** 2)) + 6 * Math.exp(-(((x - 292) / 26) ** 2));
const run = (a, b, lift = 0, n = 24) => many(n + 1, i => { const x = a + (b - a) * i / n; return [x, crestY(x) - lift]; });
// Each part of the foam: its label's place, where its line starts and where it lies on the wave, and its mark.
const FOAM_AT = /** @type {[string, number, number, 'start' | 'middle' | 'end', number, number, () => string][]} */ ([
  ['fp_headOld', 8, 16, 'start', 96, 196, () => many(5, i => `<circle class="line slim" cx="${178 + i * 9}" cy="${n1(crestY(178 + i * 9) - 3)}" r="4"/>`).join('')],
  ['fp_headFroth', 176, 16, 'middle', 190, 222, () => many(9, i => `<circle class="line slim" cx="${n1(206 + i * 4)}" cy="${n1(crestY(206 + i * 4) - 5 - (i % 3) * 3)}" r="1.6"/>`).join('')],
  ['fp_headCaps', 344, 16, 'end', 286, 240, () => path(run(224, 250, 1), 'line', 'stroke-width="5" style="stroke-width:5"')],
  ['fp_rollerCaps', 344, 36, 'end', 300, 262, () => path(run(250, 276, 1), 'line', 'style="stroke-width:3" stroke-dasharray="7 3"')],
  ['fp_fieldFoam', 8, 158, 'start', 30, 40, () => path(run(8, 78, 1), 'line', 'style="stroke-width:3" stroke-dasharray="2 4"')],
  ['fp_oldFoam', 8, 178, 'start', 68, 112, () => path(run(84, 138, 1), 'line', 'style="stroke-width:3" stroke-dasharray="10 5"')],
  ['fp_foldWash', 176, 158, 'middle', 176, 162, () => path(run(144, 180, 1), 'line', 'style="stroke-width:6" stroke-opacity="0.5"')],
  ['fp_spume', 344, 158, 'end', 326, 318, () => path(run(286, 346, 2), 'line slim', 'stroke-dasharray="26 5"') + path(run(292, 340, 6), 'line slim', 'stroke-dasharray="18 7"')],
  ['fp_laceHoles', 176, 178, 'middle', 138, 124, () => many(4, i => `<ellipse cx="${96 + i * 22}" cy="${n1(crestY(96 + i * 22) - 1)}" rx="4" ry="2.4" fill="var(--well)" stroke="var(--muted)"/>`).join('')],
  ['fp_veil', 344, 178, 'end', 272, 214, () => `<path d="M${run(150, 276).concat(run(276, 150, -15)).map(p => p.map(n1).join(' ')).join('L')}Z" fill="var(--fg)" fill-opacity="0.22"/>`],
]);
const CREST = new Set(SEA_FX.parts.foamCrest), LULL = new Set(SEA_FX.parts.foamLull);
/** How strong a part stands now, 0 to 1. */
const strong = (k, v) => (seaIdle(k, v) ? 0 : clamp(v[k] * (CREST.has(k) ? v.foamCrest : LULL.has(k) ? v.foamLull : 1), 0, 1));
const anatomy = {
  name: 'Parts of the foam', h: 186, parts: true, hide: storm,
  tip: 'One breaking crest in section; it runs to the right, down the wind. Each mark is as strong as its control. A dim name is off, or nothing feeds it. Click a name to go to its control.',
  draw: v => {
    const list = FOAM_AT.map(([k, x, y, at, from, on, mark]) => {
      const a = strong(k, v), low = y > 100, side = Math.abs(from - x) > 60 || k === 'fp_laceHoles' || k === 'fp_headCaps' || k === 'fp_oldFoam';
      const lead = `<path class="grid" d="M${from} ${side ? y - 4 : low ? y - 13 : y + 5}L${on} ${n1(crestY(on) + (low ? 8 : -9))}"/>`;
      return [k, part(k, NAME[k], a > 0, x, y, at, lead + (a > 0 ? `<g opacity="${f2(0.35 + 0.65 * a)}">${mark()}</g>` : ''))];
    });
    const on = FOAM_AT.filter(([k]) => strong(k, v) > 0).length, veil = list.pop(), wave = path(run(4, 348, 0, 90), 'line');
    return [veil[1] + wave + list.map(x => x[1]).join(''), `${on} of ${FOAM_AT.length} on`];
  },
};
const breaking = {
  name: 'Foam by weather', hide: v => storm(v) || !(v.foam > 0),
  tip: 'How hard the big rollers break against the weather, scaled by Foam. The thin line is the wind that tears spume: it starts at 0.75.',
  draw: v => {
    const f = w => recipe(w).break * v.foam, p = plot(0, 1, 0, 2, [[0, 'dry'], [SPUME_FROM, `${SPUME_FROM}`], [1, 'storm']], [[0, '0'], [1, '1'], [2, '2']]);
    return [p.grid + p.line(w => recipe(w).red, 'thin', 100) + p.line(f, 'line', 100) + dot(p.X(v.weather), p.Y(f(v.weather))), f2(f(v.weather))];
  },
};
const fade = ([gone, full], d) => { const t = clamp((d - gone) / (full - gone), 0, 1); return t * t * (3 - 2 * t); };
const metres = d => (d >= 1000 ? `${n1(d / 1000)} km` : `${Math.round(d)} m`);
const detail = {
  name: 'Foam detail by distance', hide: v => seaIdle('foamLod', v), h: 92,
  tip: 'How much of each detail is left against the distance from the eye, on a log scale: the lace, the fine bubbles, then the crest heads.',
  draw: v => {
    const box = { l: 32, r: 336, t: 18, b: 74 }, p = plot(1, 4.1, 0, 1, [[1, '10'], [2, '100 m'], [3, '1 km'], [4.1, '12 km']], [[0, '0'], [1, '1']], box), all = [['lace', 'Lace'], ['fine', 'Bubbles'], ['heads', 'Heads']];
    return [p.grid + all.map(([k, name], i) => {
      const f = FOAM_FADE[k], half = Math.log10((f[0] + f[1]) / 2 * v.foamLod);
      return p.line(x => fade(f, 10 ** x / v.foamLod), i ? 'line' : 'now-line', 120) + text(clamp(p.X(half), 50, 330), 13, name);
    }).join(''), `lace to ${metres(FOAM_FADE.lace[0] * v.foamLod)}`];
  },
};

/* ---------- simulation ---------- */
const field = v => ({ sides: fieldSizes({ ...FOAMFIELD_DEFAULTS, size: FOAMFIELD_SIZES[v.simSize] }), cells: FOAMFIELD_CELLS[v.simCells] });
const noSim = v => storm(v) || !(v.sim >= 1);
const centi = m => (m < 1 ? `${Math.round(m * 100)} cm` : `${n1(m)} m`);
const reach = {
  name: 'Simulated area', h: 120, hide: noSim,
  tip: 'Left: the simulated squares from above, to one scale, the eye at the dot. The filled square is the fluid, round the rig. Right: the size of a foam cell against the distance from the eye, on log scales.',
  draw: v => {
    const { sides, cells } = field(v), fluid = v.sim >= 2 ? FOAM_SIZES[v.domain] : 0, k = 94 / Math.max(...sides), sq = (s, cls) => `<rect class="${cls}" x="${n1(60 - s * k / 2)}" y="${n1(53 - s * k / 2)}" width="${n1(s * k)}" height="${n1(s * k)}"/>`;
    const box = { l: 190, r: 336, t: 10, b: 96 }, hi = Math.log10(sides.at(-1) / 2), p = plot(0.5, hi, -1.5, 1.5, [[0.5, '3 m'], [hi, metres(sides.at(-1) / 2)]], [[-1, '10 cm'], [0, '1 m'], [1, '10 m']], box);
    const cell = d => Math.log10((sides.find(s => d <= s / 2) ?? sides.at(-1)) / cells);
    return [sides.map(s => sq(s, 'thin')).join('') + (fluid ? sq(fluid, 'pick') : '') + dot(60, 53, 2.5) + p.grid + p.line(x => cell(10 ** x), 'line', 160)
      + (fluid ? path([[p.X(0.5), p.Y(Math.log10(fluid / FOAM_CELLS[v.grid]))], [p.X(Math.min(hi, Math.log10(fluid / 2))), p.Y(Math.log10(fluid / FOAM_CELLS[v.grid]))]], 'now-line') : '') + text(60, 115, `${metres(sides.at(-1))} wide`),
    `${centi(sides[0] / cells)}${fluid ? `, fluid ${centi(fluid / FOAM_CELLS[v.grid])}` : ''} a cell`];
  },
};
const lasting = {
  name: 'Foam over time', hide: noSim, tip: 'The foam that is left after a crest has passed. The accent line is the fluid\u2019s foam.',
  draw: v => {
    const p = plot(0, 40, 0, 1, [[0, '0'], [20, '20'], [40, '40 s']], [[0, '0'], [1, '1']]), left = life => t => Math.exp(-t / life);
    return [p.grid + p.line(left(v.simLife), 'line') + dot(p.X(v.simLife * Math.LN2), p.Y(0.5)) + (v.sim >= 2 ? p.line(left(v.life), 'now-line') : ''), `half in ${n1(v.simLife * Math.LN2)} s${v.sim >= 2 ? `, fluid ${n1(v.life * Math.LN2)} s` : ''}`];
  },
};

/* ---------- colour and geometry ---------- */
/** A palette's two body colours in linear light: 0 is the lab's own. */
const colours = (i, bright) => {
  const sink = () => ({ value: { c: [0, 0, 0], set(...c) { this.c = c; } } }), u = { uDeep: sink(), uScatter: sink() };
  if (!i) return { deep: LAB_SEA.deep.map(c => c * bright), glow: LAB_SEA.scatter };
  applySeaPalette(/** @type {any} */ (u), SEA_PALETTE_NAMES[i - 1], bright);
  return { deep: u.uDeep.value.c, glow: u.uScatter.value.c };
};
// The body colours are dark: a lit surface shows them brighter, by the factors applySeaPalette() takes off.
const paint = (c, k) => `rgb(${c.map(x => { const y = clamp(x / k, 0, 1); return Math.round(255 * (y <= 0.0031308 ? 12.92 * y : 1.055 * y ** (1 / 2.4) - 0.055)); })})`;
const swatches = {
  name: 'Palettes', hide: storm, h: 66, tip: 'Each palette as lit water: the deep water above, the light through the waves below. Water brightness scales the deep water alone.',
  draw: v => {
    const names = SEA_FX.names.palette, w = (FIG_W - 8) / names.length;
    return [names.map((n, i) => { const c = colours(i, v.deep), x = 4 + i * w; return `<rect x="${n1(x + 2)}" y="6" width="${n1(w - 4)}" height="34" fill="${paint(c.deep, 0.22)}"/><rect x="${n1(x + 2)}" y="40" width="${n1(w - 4)}" height="20" fill="${paint(c.glow, 0.15)}"/>${i === v.palette ? `<rect class="now-line" x="${n1(x + 2)}" y="6" width="${n1(w - 4)}" height="54"/>` : ''}`; }).join(''), names[v.palette]];
  },
};
const cloud = {
  name: 'Cloud cover by weather', hide: storm, tip: 'How much of the sky the cloud fills against the weather. The thin line is the weather\u2019s own cover, before Clear sky.',
  draw: v => { const f = w => recipe(w).cover * (1 - v.clear), p = plot(0, 1, 0, 1, [[0, 'dry'], [0.5, '0.5'], [1, 'storm']], [[0, '0'], [1, '1']]); return [p.grid + p.line(w => recipe(w).cover, 'thin', 32) + p.line(f, 'line', 32) + dot(p.X(v.weather), p.Y(f(v.weather))), `${Math.round(f(v.weather) * 100)} %`]; },
};
const R = 6371000;
const horizon = {
  name: 'Drop of the far water', hide: storm, tip: 'How far the water falls below a flat sea, in metres, against distance: distance squared over twice the earth\u2019s radius.',
  draw: v => { const f = km => (v.curve ? -((km * 1000) ** 2) / (2 * R) : 0), p = plot(0, 12, -12, 0, [[0, '0'], [6, '6'], [12, '12 km']], [[0, '0'], [-6, '\u22126'], [-12, '\u221212']]); return [p.grid + p.line(f, 'line'), v.curve ? `${n1(-f(12))} m at 12 km` : 'flat']; },
};

/* ---------- the lake ---------- */
/** The long waves' height, crest to trough, over 200 m. @param {number} slope */
export const swellRange = slope => { const all = many(97, i => swellHeight(i / 96 * 200, 0, 0, slope)); return Math.max(...all) - Math.min(...all); };
const swell = {
  name: 'Swell', tip: 'A cut through the long waves, 200 m wide. Height is drawn larger than width.',
  draw: v => {
    const h = x => swellHeight(x, 0, 0, v.swell), p = plot(0, 200, -1, 1, [[0, '0'], [100, '100'], [200, '200 m']], [[-1, '\u22121 m'], [0, '0'], [1, '1 m']]);
    return [p.grid + p.line(h, 'line'), `${f2(swellRange(v.swell))} m high`];
  },
};
const groups = {
  name: 'Wave groups', tip: 'How the wave height varies over 1 km of water, as a factor on the swell and the chop.',
  draw: v => {
    const f = x => waveSets(x, 0, 0, v.sets), all = many(97, i => f(i / 96 * 1000)), p = plot(0, 1000, 0, 2, [[0, '0'], [500, '500'], [1000, '1 km']], [[0, '0'], [1, '\u00d71'], [2, '\u00d72']]);
    return [p.grid + p.line(f, 'line'), `\u00d7${f2(Math.min(...all))} to \u00d7${f2(Math.max(...all))}`];
  },
};
const rings = {
  name: 'Rain rings', h: 100, hide: v => !(v.rain > 0), tip: 'One moment of rain from above, to scale, 12 m wide. Each drop lays a ring that spreads and fades, with a fainter one inside it.',
  draw: v => {
    const k = 344 / 12, cell = 3 * v.ringSize, drops = ringDrops(0, Math.ceil(12 / cell), 0, Math.ceil(3.3 / cell), 1, v.rain, v.ringSize);
    return [`<clipPath id="sgR"><rect x="4" y="3" width="344" height="94"/></clipPath><g clip-path="url(#sgR)">${drops.map(d => `<circle class="line" cx="${n1(4 + d.x * k)}" cy="${n1(3 + d.z * k)}" r="${n1(d.r * k)}" opacity="${f2(0.2 + 0.8 * d.k)}"/><circle class="line slim" cx="${n1(4 + d.x * k)}" cy="${n1(3 + d.z * k)}" r="${n1(d.inner * k)}" opacity="${f2(d.k * 0.5)}"/>`).join('')}</g>`, `up to ${n1(2.8 * v.ringSize)} m wide`];
  },
};

/* ---------- caustics ---------- */
const bend = {
  name: 'Light rays', h: 112, tip: 'Light from overhead through one wave of the card\u2019s length and slope, to the floor. Length and depth are to scale; the wave\u2019s height is not. The floor is bright where the rays meet.',
  draw: v => {
    const top = 14, floor = 104, k = (floor - top) / v.depth, eta = csEta(v)[1], slope = v.slope * v.gain, wave = 2 * Math.PI / v.len;
    const crest = x => Math.cos(wave * (x - FIG_W / k / 2)), X = x => x * k;
    const rays = many(71, i => {
      const x = (i + 0.5) / 71 * FIG_W / k, r = csRay([0, 1, 0], [-slope * Math.sin(wave * (x - FIG_W / k / 2)), 0], eta);
      return path([[X(x), top - 4 * crest(x)], [clamp(X(x - v.depth * r[0] / r[1]), 0, FIG_W), floor]], 'thin');
    });
    const water = path(many(177, i => [i * 2, top - (slope ? 4 : 0) * crest(i * 2 / k)]), 'line'), at = slope && eta < 1 ? csFocus(slope, v.len, eta) : 0;
    return [`${rays.join('')}${water}<path class="grid" d="M0 ${floor}H${FIG_W}"/>`, at ? `focus at ${f2(at)} m, floor at ${f2(v.depth)} m` : 'no focus'];
  },
};
/** Caustics' figure, by section of CAUSTICS_FX. @type {Record<string, import('./figs.js').Fig[]>} */
export const CAUSTICS_FIGS = { Refraction: [bend] };

/* ---------- wet ground ---------- */
const spread = {
  name: 'Mirror blur', h: 122, tip: 'A post on a puddle, and on the wet film beside it. The image blurs more the higher the point stands. Widths are three times too large.',
  draw: v => {
    const level = 58, k = 25, side = 75, high = 2, half = 0.08;
    const post = (x, rough, name) => {
      const w = h => (half + wdSpread(rough, h) / 2) * side;
      return `<path class="line" d="M${n1(x - half * side)} ${level}V${level - high * k}H${n1(x + half * side)}V${level}"/>`
        + `<path class="thin" d="M${n1(x - w(0))} ${level}L${n1(x - w(high))} ${level + high * k}H${n1(x + w(high))}L${n1(x + w(0))} ${level}"/>${text(x + 24, level - 6, name, 'start')}`;
    };
    return [`${post(90, v.still, 'Puddle')}${post(240, v.film, 'Film')}<path class="grid" d="M0 ${level}H${FIG_W}"/>`, `${high} m up: ${Math.round(wdSpread(v.still, high) * 100)} cm in a puddle, ${Math.round(wdSpread(v.film, high) * 100)} cm on the film`];
  },
};
/** Wet ground's figure, by section of WETGROUND_FX. @type {Record<string, import('./figs.js').Fig[]>} */
export const WETGROUND_FIGS = { Mirror: [spread] };

/** Water's figures, by section of WATERS_FX. @type {Record<string, import('./figs.js').Fig[]>} */
export const WATER_FIGS = {
  Waves: [swell, groups], Rain: [rings],
  'Sea state': [section, height, spectrum, along],
  Foam: [anatomy, breaking, detail],
  'Foam simulation': [reach, lasting],
  Colour: [swatches, cloud],
  Geometry: [horizon],
};
