// Tests for the film stocks, the sensors and the lenses. Run `npm run build` first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAUGE_NAMES, PHOTO_FROM, SENSOR_NAMES, SENSOR_ROWS, STOCK_NAMES, STOCK_SLIDE, filmLook, filmMedium } from '../shared/film.js';
import { LENS_LIGHTS, LENS_NAMES, lensLook } from '../shared/lens-fx.js';
import { CURVE_N, CURVE_TOP, GAUGES, SENSORS, STOCKS, TILE_N, bodyShot, density, filmDust, noiseTile, readNoise, sensorNoise, toneCurve } from '../shared/stock.js';
import { table } from '../tools/lenstrace.mjs';
import { GLOW_LEVELS, GRIME_H, GRIME_W, LENSES, LENS_GHOSTS, LINE_TAPS, coatColour, lensGrime, lensKeys, lensOpen, lensShot, lensWarp, lensLines, lensGlow } from '../shared/lens.js';

const near = (a, b, d, note) => assert.ok(Math.abs(a - b) <= d, `${note}: ${a.toFixed(3)} against ${b}`);
const stock = name => STOCKS[STOCK_NAMES.indexOf(name)];
const finite = (x, note) => { for (const v of x) assert.ok(Number.isFinite(v), note); };

test('the names in film.ts are the lists in stock.ts and lens.ts, in order', () => {
  assert.deepEqual(STOCKS.map(s => s.name), [...STOCK_NAMES]);
  assert.deepEqual(SENSORS.map(s => s.name), [...SENSOR_NAMES]);
  assert.deepEqual(LENSES.map(l => l.key), LENS_NAMES.slice(1).map(n => n.toLowerCase()));
  assert.equal(GAUGES.length, GAUGE_NAMES.length);
  assert.deepEqual([...STOCK_SLIDE], STOCKS.flatMap((s, i) => (s.kind === 'slide' ? [i] : [])));
  assert.equal(STOCK_NAMES[PHOTO_FROM], 'Portra 400');
  assert.equal(SENSOR_ROWS.size, 3);
});

// Green density at stops from mid-grey, read off the makers' charts (CREDITS.md). The module counts from clear film.
const CHARTS = {
  '500T': [[-8, 0.58], [-3, 0.92], [0, 1.41], [4, 2.07], [8, 2.57]],
  '250D': [[-8, 0.57], [0, 1.40], [4, 2.08], [8, 2.56]],
  '50D': [[-8, 0.57], [0, 1.45], [8, 2.6]],
};
test('a negative follows its data sheet within 0.15 density', () => {
  for (const [name, points] of Object.entries(CHARTS)) {
    const s = stock(name), base = points[0][1] - density(s, points[0][0]);
    for (const [x, d] of points) near(density(s, x) + base, d, 0.15, `${name} at ${x} stops`);
  }
});

test('a negative darkens with light and a slide clears with it', () => {
  for (const s of STOCKS) for (let x = -8; x < 8; x += 0.5) {
    const step = density(s, x + 0.5) - density(s, x);
    assert.ok(s.kind === 'slide' ? step <= 1e-9 : step >= -1e-9, `${s.name} at ${x}`);
  }
});

test('every tone curve is finite, never turns down, and keeps mid-grey near mid-grey', () => {
  for (let i = -1; i < STOCKS.length; i++) for (const more of [{}, { push: 2 }, { print: 1 }, { soft: 1 }]) {
    const c = toneCurve(filmMedium({ body: i < 0 ? 0 : 1, stock: Math.max(0, i), ...more })), note = `${STOCKS[i]?.name ?? 'None'} ${JSON.stringify(more)}`;
    finite(c, note);
    for (let k = 1; k < CURVE_N; k++) assert.ok(c[k * 4 + 1] >= c[(k - 1) * 4 + 1] - 1e-4, `${note} at ${k}`);
    if (!more.soft && !more.push && !more.print) near(c[Math.round(0.46 / CURVE_TOP * (CURVE_N - 1)) * 4 + 1], 0.46, 0.05, note);
  }
});

test('a small frame shows more grain, and more halation', () => {
  const at = gauge => bodyShot(filmMedium({ body: 1, gauge }), { grain: 1, hal: 1 }, 1280, [1, 0.4, 0.1]);
  const all = GAUGES.map((_, i) => at(i));
  for (let i = 1; i < all.length; i++) {
    assert.ok(all[i - 1].reach > all[i].reach);
    assert.ok(all[i - 1].size >= all[i].size);
  }
  assert.deepEqual([at(2).digital, at(2).shot[0]], [false, 0]);
});

test('read noise falls at the second gain; shot and read noise rise with ISO', () => {
  const s = SENSORS[0];
  assert.ok(readNoise(s, 640) < readNoise(s, 600) / 2);
  for (const x of SENSORS) for (let iso = 100; iso < 100000; iso *= 2) {
    const a = sensorNoise(x, iso), b = sensorNoise(x, iso * 2);
    for (let c = 0; c < 3; c++) assert.ok(b.shot[c] >= a.shot[c], `${x.name} at ${iso}`);
  }
});

test('the noise tile has a level mean, and the dust is none with no film', () => {
  const t = noiseTile();
  assert.equal(t.length % (TILE_N * TILE_N), 0);
  near(t.reduce((a, b) => a + b, 0) / t.length, 127.5, 2, 'mean');
  assert.ok(filmDust(1000, filmMedium({ body: 2, dust: 1 }), filmLook(), false).as.every(x => x === 0));
  let seen = 0;
  for (let i = 0; i < 50; i++) seen += filmDust(i * 40, filmMedium({ body: 1, dust: 1 }), filmLook(), false).as.some(x => x !== 0) ? 1 : 0;
  assert.ok(seen > 25);
});

test('no lens and no knob draws nothing; each lens gives finite numbers at every stop', () => {
  assert.deepEqual([lensShot(lensLook(), 16 / 9).on, lensShot(lensLook(), 16 / 9).light], [false, false]);
  for (let lens = 1; lens <= LENSES.length; lens++) for (const stop of [0, 3, 7]) for (const asp of [0.5, 1, 2.4]) {
    const s = lensShot(lensLook({ lens, stop, ghost: 1, star: 1 }), asp), note = `${LENS_NAMES[lens]} at ${stop}, ${asp}`;
    finite([...s.dist, s.fit, ...s.vig, ...s.rims, ...s.blur, ...s.taps, ...s.few, ...s.ghosts.flatMap(g => [g.m, g.b, ...g.rgb])], note);
    assert.equal(s.ghosts.length, LENS_GHOSTS, note);
    // The warped corner stays on the picture.
    const r = Math.hypot(asp, 1), [x, y] = lensWarp(s, asp / r, 1 / r);
    assert.ok(x <= asp / r + 1e-6 && y <= 1 / r + 1e-6, note);
  }
});

test('closing the aperture opens the corner', () => {
  for (const l of LENSES) assert.ok(lensOpen(l.rims, 1, 0.25) >= lensOpen(l.rims, 1, 1), l.key);
});

test('the dirt is faint: most of the glass is nearly clear, and no mark is solid', () => {
  const g = lensGrime();
  assert.equal(g.length, GRIME_W * GRIME_H);
  const mean = g.reduce((a, b) => a + b, 0) / g.length / 255;
  assert.ok(mean > 0.005 && mean < 0.35, `mean ${mean}`);
});

test('the lens table is what the patents trace to, so no one edits it by hand', () => {
  const source = readFileSync(new URL('../shared/lens.ts', import.meta.url), 'utf8').replace(/\r/g, '');
  assert.ok(source.includes(table()), 'run node tools/lenstrace.mjs --write');
});

test('each spike source gives its own spikes, and the turn, reach and dispersion move them', () => {
  const at = o => lensShot(lensLook({ star: 1, ...o }), 16 / 9), lines = o => at(o).spikes.length;
  // Parallel edges share a line; an odd blade count gives twice the spikes.
  assert.deepEqual([4, 5, 6, 7, 8].map(blades => lines({ blades })), [2, 5, 3, 7, 4]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(spikes => lines({ spikes })), [2, 3, 4, 2, 4, 4]);
  // Moire veils' two cloths: the second cross turns by the twist.
  const [w0, , w2] = at({ spikes: 6, spikeTwist: 8 }).spikes;
  near(w0.a - w2.a, 8 * Math.PI / 180, 1e-9, 'twist');
  const a = at({ spikes: 2 }).spikes[0], b = at({ spikes: 2, spikeTurn: 90, spikeLen: 2 }).spikes[0];
  near(b.a - a.a, Math.PI / 2, 1e-9, 'turn');
  near(b.reach, a.reach * 2, 1e-9, 'reach');
  const last = ca => { const { passes } = lensLines(at({ spikeCa: ca }), 16 / 9, 540)[0]; return passes[passes.length - 1].rgb; };
  const [r0, , b0] = last(0), [r1, , b1] = last(1);
  near(r0, b0, 1e-9, 'no dispersion is white');
  assert.ok(r1 / b1 > 1.5, 'the far end is red');
});

test('the glow keeps its light at every size, and none of it falls off the pyramid', () => {
  const sum = a => a.reduce((x, y) => x + y, 0);
  for (const [w, h] of [[960, 540], [320, 180], [40, 24]]) {
    const g = lensGlow({ mist: 1, haze: 1, smudge: 1, dirt: [1, 1, 0, 1] }, 1, 0.01, w, h), top = Math.floor(Math.log2(w));
    near(sum(g.veil), 0.94, 1e-6, 'veil');
    near(sum(g.lit), 2.1, 1e-6, 'lit');
    near(sum(g.skin), 1.15, 1e-6, 'skin');
    for (const a of Object.values(g)) { assert.equal(a.length, GLOW_LEVELS + 1); a.forEach((x, i) => assert.ok(x >= 0 && (i <= top || x === 0) && (i > 0 || x === 0))); }
  }
  assert.equal(sum(lensGlow({ mist: 0, haze: 0, smudge: 0 }, 0, 0.01, 960, 540).veil), 0);
});

test('no spike line skips pixels: each pass reaches over the gap its step leaves', () => {
  for (const blades of [4, 5, 8]) for (const reach of [1, 3]) {
    const line = lensLines(lensShot(lensLook({ star: 1, blades, spikeLen: reach }), 16 / 9), 16 / 9, 540)[0];
    const steps = line.passes.map(p => p.px);
    assert.ok(steps[0] <= 1.5, `${blades} blades: the first pass steps ${steps[0]} px`);
    // A pass spans 2 * LINE_TAPS steps; the next one may step no further than that.
    for (let i = 1; i < steps.length; i++) assert.ok(steps[i] <= steps[i - 1] * LINE_TAPS, `${blades} blades: pass ${i}`);
  }
});

test('the Moiré flare draws two spectral crosses at the named lights, beside the spikes', () => {
  const at = o => lensShot(lensLook({ flare: 4, streak: 1, spikeCa: 1, ...o }), 16 / 9), s = at({});
  assert.deepEqual([s.named, s.flare, s.streak, s.star, s.spikes.length], [true, null, 0, 1, 4]);
  assert.ok(s.spikes.every(l => l.orders));
  // Streak is its strength: at 0 it draws nothing.
  assert.equal(at({ streak: 0 }).star, 0);
  // Spikes of their own keep their strength beside it.
  const both = at({ star: 0.5, spikes: 1 }), own = lensShot(lensLook({ star: 0.5, spikes: 1 }), 16 / 9);
  const sum = (x, orders) => x.spikes.filter(l => !!l.orders === orders).reduce((n, l) => n + l.k * x.star, 0);
  near(sum(both, false), sum(own, false), 1e-9, 'own spikes');
  near(sum(both, true), sum(s, true), 1e-9, 'cloth');
});

test('a flare type picks its model: traced at highlights or named lights, or a formula', () => {
  const at = o => lensShot(lensLook({ veil: 1, streak: 1, ghost: 1, ...o }), 16 / 9), lit = s => s.ghosts.some(g => Math.max(...g.rgb) > 0);
  const [all, key, rule, buoy] = [0, 1, 2, 3].map(flare => at({ flare }));
  assert.deepEqual([all, key, rule, buoy].map(s => [s.named, lit(s), s.streak > 0, s.flare?.model ?? null]),
    [[false, true, true, null], [true, true, true, 0], [true, false, false, 0], [true, false, false, 1]]);
  // At 1 the formulas run at flFlare()'s and flBuoy()'s own numbers.
  near(buoy.flare.look[0], 209, 1e-9, 'line');
  near(buoy.flare.look[1], 0.22, 1e-9, 'length');
  assert.deepEqual(rule.flare.look.slice(0, 2), [1, 1.4]);
  // A lens on its own keeps its ghosts out of a formula flare.
  assert.equal(lit(lensShot(lensLook({ lens: 1, flare: 3 }), 16 / 9)), false);
});

test('a coat of 100 nm reflects magenta, and the ghosts keep their brightness', () => {
  const [r, g, b] = coatColour(100, 100);
  assert.ok(r > g && b > g, `${r} ${g} ${b}`);
  for (let nm = 0; nm <= 600; nm += 50) assert.equal(Math.max(...coatColour(nm, nm + 40)), 1);
  finite(coatColour(0, 600), 'coat');
});

test('the shaders take as many lights as they have room for, and none that is off', () => {
  const s = lensShot(lensLook({ flare: 3, veil: 1 }), 16 / 9), l = { at: [0.25, 0.75], k: 1 };
  assert.equal(lensKeys(s, Array(9).fill(l), 16 / 9).length, LENS_LIGHTS);
  assert.deepEqual(lensKeys(s, [{ ...l, k: 0 }, l], 16 / 9).map(x => [x.x, x.y, x.k]), [[0.25, 0.75, 1]]);
  assert.deepEqual(lensKeys(lensShot(lensLook({ veil: 1 }), 16 / 9), [l], 16 / 9), []);
});

test('ghost spacing 0 folds every ghost on the light, and no ghost divides by zero', () => {
  for (const ghostGap of [0, 0.5, 1, 2.5]) for (const g of lensShot(lensLook({ ghost: 1, ghostGap }), 16 / 9).ghosts) assert.ok(Math.abs(g.m) >= 0.02);
  assert.ok(lensShot(lensLook({ ghost: 1, ghostGap: 0 }), 16 / 9).ghosts.every(g => g.m === 1));
});
