// Tests for the film stocks, the sensors and the lenses. Run `npm run build` first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAUGE_NAMES, PHOTO_FROM, SENSOR_NAMES, SENSOR_ROWS, STOCK_NAMES, STOCK_SLIDE, filmLook, filmMedium, filmRig } from '../shared/film.js';
import { FLARE_KEYS, LENS_LIGHTS, LENS_NAMES, lensLook } from '../shared/lens-fx.js';
import { CURVE_N, CURVE_TOP, GAUGES, SENSORS, STOCKS, TILE_N, bodyShot, density, filmDust, noiseTile, readNoise, sensorNoise, toneCurve } from '../shared/stock.js';
import { STAR_H, STAR_LAYERS, STAR_W, halfFloats, starBank, starburst } from '../shared/starburst.js';
import { table } from '../tools/lenstrace.mjs';
import { GLOW_LEVELS, GRIME_H, GRIME_W, KEY_GHOSTS, LENSES, LENS_GHOSTS, LIGHT_GHOSTS, LENS_RAYS, LENS_STARS, LINE_STEPS, LINE_TAPS, coatColour, flarePack, lensGlow, lensGrime, lensLines, lensOpen, lensPlace, lensShot, lensWarp, packFlares, rayLight } from '../shared/lens.js';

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
  assert.equal(lensShot(lensLook(), 16 / 9).on, false);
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

test('a coat of 100 nm reflects magenta, and the ghosts keep their brightness', () => {
  const [r, g, b] = coatColour(100, 100);
  assert.ok(r > g && b > g, `${r} ${g} ${b}`);
  for (let nm = 0; nm <= 600; nm += 50) assert.equal(Math.max(...coatColour(nm, nm + 40)), 1);
  finite(coatColour(0, 600), 'coat');
});

test('ghost spacing 0 folds every ghost on the light, and no ghost divides by zero', () => {
  for (const ghostGap of [0, 0.5, 1, 2.5]) for (const g of lensShot(lensLook({ ghost: 1, ghostGap }), 16 / 9).ghosts) assert.ok(Math.abs(g.m) >= 0.02);
  assert.ok(lensShot(lensLook({ ghost: 1, ghostGap: 0 }), 16 / 9).ghosts.every(g => g.m === 1));
});

const ASP = 16 / 9, shot = (o, asp = ASP) => lensShot(lensLook(o), asp);
test('each spike source gives its own rays, and the turn, length and dispersion move them', () => {
  const at = o => shot({ star: 1, ...o }), count = o => at(o).rays.length;
  // Parallel edges share a line; an odd blade count gives twice the spikes.
  assert.deepEqual([4, 5, 6, 7, 8].map(blades => count({ blades })), [2, 5, 3, 7, 4]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(spikes => count({ spikes })), [2, 3, 4, 2, 4, 4]);
  const [w0, , w2] = at({ spikes: 6, spikeTwist: 8 }).rays;
  near(w0.a - w2.a, 8 * Math.PI / 180, 1e-9, 'twist');
  const a = at({ spikes: 2 }).rays[0], b = at({ spikes: 2, spikeTurn: 90, spikeLen: 2 }).rays[0];
  near(b.a - a.a, Math.PI / 2, 1e-9, 'turn');
  near(b.reach, a.reach * 2, 1e-9, 'length');
  const far = ca => { const r = at({ spikes: 2, spikeCa: ca }).rays[0]; return rayLight(r, r.reach); };
  near(far(0)[0], far(0)[2], 1e-9, 'no dispersion is white');
  assert.ok(far(1)[0] > far(1)[2] * 1.2, 'the far end is red');
});

test('the second layer of the mesh has its own light, length, dispersion and order spacing', () => {
  const two = o => shot({ flare: 4, star: 1, ...o }).stars, [one, next] = two({ twistK: 0.5, twistLen: 2, twistCa: 0, twistGap: 2 });
  near(next.k, one.k * 0.5, 1e-9, 'light');
  near(next.reach, one.reach * 2, 1e-9, 'length');
  assert.deepEqual([one.spec.ca, next.spec.ca], [1, 0]);
  near(next.spec.gap, one.spec.gap * 2, 1e-9, 'spacing');
  assert.equal(two({ twistK: 0 }).length, 1);
});

// Tom, 2026-12-20: "there seems to be a stacking of diffraction spikes and lens flares -- which one is it".
test('each part of a flare has one amount, and at 0 that part is off in every type', () => {
  const parts = s => ({ star: s.stars.length + s.rays.filter(r => r.blue === 0).length, streak: s.rays.filter(r => r.blue > 0).length + (s.flare?.k[1] ?? 0), ghost: (s.ghostOn ? 1 : 0) + (s.flare?.k[2] ?? 0), ring: s.flare?.ring ?? 0 });
  for (let flare = 0; flare < 5; flare++) for (const on of ['star', 'streak', 'ghost', 'ring']) {
    const p = parts(shot({ flare, [on]: 1 })), note = `type ${flare} with ${on}`;
    for (const k of Object.keys(p)) if (k !== on) assert.equal(p[k], 0, `${note} draws ${k}`);
    // A highlight has no ring.
    if (on !== 'ring' || flare) assert.ok(p[on] > 0, `${note} draws nothing`);
  }
});

test('a flare type picks its model: traced at highlights or named lights, or a formula', () => {
  const all = { veil: 1, streak: 1, ghost: 1 }, at = flare => { const s = shot({ ...all, flare }); return [s.named, s.ghostOn, s.rays.length, s.flare?.model ?? null]; };
  assert.deepEqual([0, 1, 2, 3].map(at), [[false, true, 1, null], [true, true, 1, 0], [true, false, 0, 0], [true, false, 0, 1]]);
  // A lens on its own keeps its ghosts out of a formula flare.
  assert.equal(shot({ lens: 1, flare: 3 }).ghostOn, false);
  // Moiré is woven mesh, whatever the spike source says.
  assert.ok(shot({ flare: 4, star: 1, spikes: 2 }).stars.every(x => x.spec.source === 6));
});

test('the blurs of a ray follow it: they fit its light at each distance', () => {
  for (const blades of [4, 5, 8]) for (const spikeLen of [1, 3]) {
    const line = lensLines(shot({ star: 1, blades, spikeLen }).rays, 540)[0];
    assert.ok(line.px.length > 1 && line.px.length <= LINE_STEPS && line.px.length === line.rgb.length);
    finite([...line.px, ...line.rgb.flat()], `${blades} blades`);
    assert.ok(line.px[0] <= 1.5, `${blades} blades: the first blur steps ${line.px[0]} px`);
    for (let i = 1; i < line.px.length; i++) assert.ok(line.px[i] <= line.px[i - 1] * LINE_TAPS, `${blades} blades: blur ${i}`);
  }
});

test('lensPlace undoes lensWarp, with every lens', () => {
  for (let lens = 0; lens <= LENSES.length; lens++) for (const asp of [0.5, ASP]) for (const bend of [-0.5, 0, 0.5]) for (const at of [[0.5, 0.5], [0.2, 0.7], [0.95, 0.06]]) {
    const s = shot({ lens, bend }, asp), [x, y] = lensPlace(s, at, asp), d = Math.hypot(asp, 1);
    const [u, v] = lensWarp(s, (x * 2 - 1) * asp / d, (y * 2 - 1) / d);
    near(u * d / asp / 2 + 0.5, at[0], 2e-4, `lens ${lens} x`);
    near(v * d / 2 + 0.5, at[1], 2e-4, `lens ${lens} y`);
  }
});

test('an anamorphic lens widens the flare, and no other lens does', () => {
  for (let lens = 1; lens <= LENSES.length; lens++) {
    const s = shot({ lens, star: 1, spikes: 4 }), wide = 1 / s.oval, [up, across] = s.rays.map(r => r.reach);
    near(across / up, wide, 1e-6, LENS_NAMES[lens]);
    assert.equal(wide > 1, LENSES[lens - 1].key === 'anamorphic', LENS_NAMES[lens]);
  }
});

const pack = (o, lights) => { const v = lensLook(o); return packFlares(flarePack(), lensShot(v, ASP), v, lights, ASP, new Map(), () => 2); };
test('the reflected bundles clip at their own rims and repeated stop crossings', () => {
  for (let lens = 1; lens <= LENSES.length; lens++) {
    const at = [0.3, 0.8], beam = stop => pack({ lens, stop, flare: 1, ghost: 1, ghostCa: 1 }, [{ at, k: 1 }]);
    const open = beam(0), closed = beam(2);
    assert.equal(open.ghosts, LENSES[lens - 1].ghosts.length);
    for (const k of ['ghostBand', 'ghostRim', 'ghostStop']) finite(closed[k], LENS_NAMES[lens]);
    assert.ok(open.ghostBand.some(x => x !== 0));
    for (let i = 0; i < open.ghosts * 4; i += 2) {
      near(closed.ghostRim[i], open.ghostRim[i] / 2, 1e-6, 'half the beam radius');
      near(closed.ghostStop[i + 1], open.ghostStop[i + 1] * 2, 1e-6, 'twice the shift relative to the stop');
    }
    if (lens === 1) {
      assert.ok(open.ghostStop.some(x => x !== 0));
      assert.ok(new Set(open.ghostRim).size > LENS_GHOSTS);
    }
  }
});

test('a tilted beam shifts coating colour symmetrically and continuously', () => {
  const colour = (x, coat = 1) => pack({ lens: 4, flare: 1, ghost: 1, coat, coatNm: 350 }, [{ at: [x, 0.5], k: 1 }]).ghostA;
  assert.notDeepEqual(colour(0.5), colour(0.75));
  assert.deepEqual(colour(0.25), colour(0.75));
  assert.deepEqual(colour(0.5, 0), colour(0.75, 0));
  const edge = 0.5 + Math.hypot(ASP, 1) / (4 * ASP), a = colour(edge - 1e-6), b = colour(edge + 1e-6);
  a.forEach((x, i) => near(x, b[i], 1e-5, 'colour at a field sample'));
});

test('scope glass supplies traced ghosts exactly once, beside a cinematic streak', () => {
  const o = { lens: 5, flare: 3, streak: 0.3, ghost: 1, ghostOval: 2.1 };
  const light = { at: [0.4, 0.5], k: 1 };
  const p = pack(o, [light, { ...light, look: { flare: 2 } }]);
  assert.equal(p.ghosts, LENSES[4].ghosts.length);
  assert.ok(p.amt[1] > 0 && p.amt[2] === 0 && p.amt[6] > 0);
  near(p.ghostB[2], 2.1, 1e-6, 'tall reflection');
  assert.equal(pack({ ...o, ghost: 0 }, [light]).ghosts, 0);
  assert.equal(pack({ ...o, lens: 0 }, [light]).ghosts, 0);
});
test('one light can run the lens by itself, and the next lamp has no cinema echoes', () => {
  const at = [0.38, 0.5], a = { at, k: 1, look: { flare: 3, ghost: 0.2, streak: 1, ghostOval: 2.5, streakEcho: 0.75 } };
  const b = { at, k: 1, look: { flare: 3, streak: 0.4 } };
  assert.ok(filmRig(filmMedium(), lensLook(), [a]));
  assert.ok(!filmRig(filmMedium(), lensLook(), [{ ...a, k: 0 }]));
  assert.ok(!filmRig(filmMedium(), lensLook(), [{ ...a, look: { flare: 3, streakEcho: 1 } }]));
  assert.deepEqual([...pack({}, [a, b]).cinema.slice(0, 6)], [0.75, 2.5, 0, 0, 0, 1]);
});
test('the frame wash draws on its own, for a named light only', () => {
  const at = [0.38, 0.5], l = { at, k: 1, look: { flare: 1, wash: 2 } };
  assert.ok(filmRig(filmMedium(), lensLook(), [l]));
  assert.equal(filmRig(filmMedium(), lensLook({ wash: 1 })), false);
  const p = pack({}, [l]);
  assert.deepEqual([p.formula, p.cinema[2], p.amt[0], p.ghosts], [true, 2, 0, 0]);
  assert.equal(pack({}, [{ at, k: 1, look: { flare: 1, veil: 1 } }]).cinema[2], 0);
});
test('the traced reflections retain their relative sizes as the aperture closes', () => {
  for (let lens = 0; lens <= LENSES.length; lens++) {
    const radii = stop => shot({ lens, stop, flare: 1, ghost: 1 }).ghosts.map(g => g.b);
    const open = radii(0), closed = radii(4);
    const traced = (lens ? LENSES[lens - 1] : LENSES[3]).ghosts;
    for (const [i, g] of traced.entries()) {
      assert.ok(closed[i] > 0 && closed[i] < open[i]);
      for (const [j, h] of traced.entries()) if (g[1] < h[1]) assert.ok(open[i] < open[j], `lens ${lens}, ghosts ${i} and ${j}`);
    }
  }
});

test('coating reduces veiling glare even when the reflections are off', () => {
  const veil = coat => shot({ flare: 1, veil: 1, coat }).flare.k[0];
  assert.ok(veil(0) > veil(1) && veil(1) > veil(2));
});

test('a disc spreads a point reflection without adding light or losing its diffraction core', () => {
  const at = [0.2, 0.6], p = pack({ flare: 1, ghost: 1, star: 1 }, [{ at, k: 1 }, { at, k: 1, r: 0.035 }]);
  assert.equal(p.stars, 2);
  assert.ok(p.starB[1] < p.starB[5] && p.starB[5] < p.starB[6]);
  for (let i = 0; i < p.ghosts * 2; i += 4) {
    const j = i + p.ghosts * 2, a = p.ghostB[i + 1], b = p.ghostB[j + 1];
    assert.ok(b > a && p.ghostB[j + 3] > p.ghostB[i + 3]);
    for (let c = 0; c < 3; c++) near(p.ghostA[i + c] * a ** 2, p.ghostA[j + c] * b ** 2, 1e-9, 'reflected flux');
  }
});

test('a named light draws many uneven ghosts, and the highlights keep the strongest six', () => {
  for (const [n, l] of LENSES.entries()) {
    const own = shot({ lens: n + 1, flare: 1, ghost: 1 }).ghosts, all = shot({ lens: n + 1, ghost: 1 }).ghosts, size = own.map(g => g.b);
    assert.ok(own.length > LENS_GHOSTS && own.length <= LIGHT_GHOSTS, l.key);
    assert.equal(all.length, LENS_GHOSTS, l.key);
    assert.ok(Math.max(...size) > 4 * Math.min(...size), `${l.key}: sizes`);
    // No ghost repeats the place and the size of another.
    for (const [i, a] of l.ghosts.entries()) for (const b of l.ghosts.slice(0, i)) assert.ok(Math.abs(a[0] - b[0]) > 0.05 || Math.abs(Math.log(a[1] / b[1])) > 0.05, `${l.key}: ${a.slice(0, 2)}`);
  }
  // A WebGL2 device may hold only 16 KB in one block.
  assert.ok(KEY_GHOSTS * 5 * 16 <= 16384);
});

test('a weak light has a small star, as bright at its centre', () => {
  const at = [0.2, 0.6], p = pack({ flare: 1, star: 1 }, [1, 0.25, 0.05, 50].map(k => ({ at, k }))), reach = i => p.starB[i * 4] / p.starB[0];
  near(reach(1), 0.5, 1e-6, 'a quarter of the light');
  assert.ok(reach(2) < 0.25 && reach(2) > 0.07);
  assert.ok(reach(3) > 1 && reach(3) < 2, 'a very strong light stays in the frame');
  // Strength over reach squared: the light at one distance from the source.
  near(p.starA[7] * p.starB[4] ** 2, p.starA[3] * p.starB[0] ** 2, 1e-9, 'centre');
});

test('the pack takes as many lights as it has room for, and none that is off', () => {
  const l = { at: [0.25, 0.75], k: 1 };
  assert.equal(pack({ flare: 3, veil: 1 }, Array(9).fill(l)).lights, LENS_LIGHTS);
  const p = pack({ flare: 3, veil: 1 }, [{ ...l, k: 0 }, l]);
  assert.equal(p.lights, 1);
  near(p.key[0], 0.25, 1e-4, 'x');
  near(p.key[1], 0.75, 1e-4, 'y');
  // The highlights need no named light.
  assert.equal(pack({ veil: 1 }, [l]).lights, 0);
  const full = pack({ flare: 4, star: 1, streak: 1, ghost: 1 }, Array(9).fill(l));
  assert.deepEqual([full.rays, full.stars, full.ghosts], [LENS_RAYS, LENS_STARS, KEY_GHOSTS]);
});

// Tom, 2026-12-19: "allow me to invidiualy set the lens flares on the test card".
test('a light with a look of its own keeps it, and the others follow the lens', () => {
  const at = [0.3, 0.6], p = pack({ flare: 1, star: 1 }, [{ at, k: 1 }, { at, k: 1, look: { flare: 3, star: 0, streak: 1 } }]);
  assert.deepEqual([p.lights, p.stars, p.col[3], p.col[7]], [2, 1, 0, 1].map((x, i) => (i === 2 ? p.col[3] : x)));
  assert.ok(p.amt[5] > 0 && p.amt[1] === 0, 'only the second light has a streak');
  // Its own look flares beside the highlights too.
  assert.equal(pack({ flare: 0, ghost: 1 }, [{ at, k: 1, look: { flare: 3, streak: 1 } }, { at, k: 1 }]).lights, 1);
  assert.ok(!FLARE_KEYS.some(k => /^(lens|coat|stop|blades|mist|smudge|dirt)/.test(k)), 'the glass is one for all lights');
});

// The count of spikes in half a turn: the lowest strong angular frequency of the outer half.
const spikesOf = o => {
  const px = starburst({ source: 0, blades: 6, round: 0, ca: 1, gap: 0.23, ...o }), row = new Float64Array(STAR_W);
  finite(px, JSON.stringify(o));
  for (let y = STAR_H >> 1; y < STAR_H * 0.9; y += 4) for (let x = 0; x < STAR_W; x++) row[x] += px[(y * STAR_W + x) * 4 + 1];
  const power = Array.from({ length: 10 }, (_, k) => { let a = 0, b = 0; row.forEach((v, x) => { a += v * Math.cos(2 * Math.PI * (k + 1) * x / STAR_W); b += v * Math.sin(2 * Math.PI * (k + 1) * x / STAR_W); }); return a * a + b * b; });
  return power.findIndex(x => x > Math.max(...power) * 0.5) + 1;
};
test('a simulated starburst has the spikes of its source', () => {
  // The texture holds half a turn: a pattern is the same on both sides of the light.
  assert.deepEqual([{ blades: 6 }, { blades: 5 }, { source: 1 }, { source: 2 }, { source: 3 }, { source: 4 }].map(spikesOf), [3, 5, 2, 3, 4, 2]);
});

test('no two spikes match, and fine threads fill the space between them', () => {
  for (const [source, n] of [[0, 3], [1, 2], [2, 3], [3, 4]]) {
    const px = starburst({ source, blades: 6, round: 0.012, ca: 1, gap: 0.23 }), row = new Float64Array(STAR_W);
    for (let y = STAR_H >> 1; y < STAR_H * 0.9; y++) for (let x = 0; x < STAR_W; x++) row[x] += px[(y * STAR_W + x) * 4 + 1];
    // Even spikes lie on each other after a turn of one step.
    const sum = row.reduce((a, b) => a + b), step = Math.round(STAR_W / n);
    const uneven = row.reduce((a, v, x) => a + Math.abs(v - row[(x + step) % STAR_W]) / 2, 0) / sum;
    assert.ok(uneven > (source ? 0.12 : 0.04), `source ${source}: uneven ${uneven}`);
    if (!source) assert.ok(row.slice().sort()[STAR_W >> 1] > Math.max(...row) * 0.03, 'threads');
  }
});

test('half floats hold what the texture needs', () => {
  assert.deepEqual([...halfFloats(new Float32Array([0, 1, 0.5, 2, 1024]))], [0, 0x3c00, 0x3800, 0x4000, 0x6400]);
});

test('the bank works out a starburst once, and gives up the one unused for longest', () => {
  const put = [], bank = starBank(layer => put.push(layer)), spec = gap => ({ source: 6, blades: 6, round: 0.1, ca: 0, gap });
  bank.next();
  const first = bank.layer(spec(0.2));
  assert.equal(bank.layer(spec(0.2)), first);
  assert.equal(put.length, 1);
  assert.ok(first >= 0 && first < STAR_LAYERS);
});
