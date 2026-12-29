import test from 'node:test';
import assert from 'node:assert/strict';
import { BENCH } from '../shaderbench/cards.js';
import { DEV_WIRES } from '../shared/devrows.js';
import { FX_PRESETS } from '../shared/fx-presets.js';
import { FLARE_KEYS, LENS_RANGE, lensLook, lensOn } from '../shared/lens-fx.js';
import { lensShot } from '../shared/lens.js';
import { GROUPS, STYLES, groupsFor, TOYS, rayPick, sameStyle, stylePick, toggleFlare } from '../shaderbench/flarelooks.js';
import { defaultValues, sidesOf, sideValues, startValues, toyPatch } from '../shaderbench/values.js';

const named = name => Object.values(GROUPS).flat().find(s => s.name === name);
const audit = (id, values) => ({ users: [{ id, name: id }], sites: [{ id, values }] });

test('each gallery style stands alone and stays inside the Lens controls', () => {
  const seen = new Set();
  for (const { name, values } of STYLES) {
    assert.deepEqual(Object.keys(values).sort(), [...FLARE_KEYS].sort(), name);
    for (const [k, x] of Object.entries(values)) {
      const [lo, hi] = LENS_RANGE[k];
      assert.ok(x >= lo && x <= hi, `${name}: ${k} ${x}`);
    }
    assert.ok(lensOn(lensLook(values)), name);
    const id = JSON.stringify(lensLook(values));
    assert.ok(!seen.has(id), `duplicate style: ${name}`);
    seen.add(id);
  }
});

test('toy gains survive Lens calibration and distinct calls stay separate', () => {
  const calls = TOYS.Sunlight.filter(s => s.name === 'Calaeno').concat(TOYS.Flight.filter(s => s.name === 'Calaeno'));
  const flares = calls.map(s => lensShot(lensLook(s.values), 1.6).flare);
  assert.deepEqual(flares.map(f => f.size), [1, 0.22, 0.11]);
  assert.deepEqual(flares[0].k, [0.2, 0, 0.35]);
  assert.deepEqual(flares[1].k, [0.3, 0, 0.12]);
  assert.deepEqual(lensShot(lensLook(TOYS['Night lights'][0].values), 1.6).flare.k, [0.05, 0.05, 0.02]);
});

test('styles carry glass between cards and remain editable independently of rays', () => {
  const film = startValues('film'), lens = startValues('lens');
  for (const s of Object.values(GROUPS).flat()) {
    Object.assign(film, { lens: 6, blades: 12, coat: 0, stop: 7, body: 2 }, stylePick(s));
    BENCH.film.share('film', { film, lens });
    assert.equal(film.body, 2);
    assert.ok(sameStyle(lens, s), s.name);
    assert.deepEqual(lensLook(lens), lensLook({ ...s.glass, ...s.values }), s.name);
    assert.ok(lens.lens > 0, s.name);
    assert.equal(lensShot(lensLook(lens), 1.6).ghostOn, s.values.ghost > 0, `${s.name} traces its ghosts`);
    Object.assign(lens, rayPick(lens, 4));
    assert.ok(sameStyle(lens, s), s.name);
    lens.stop += 0.5;
    assert.ok(!sameStyle(lens, s), s.name);
  }
});

test('a style on one light keeps the camera glass', () => {
  const lens = startValues('lens'), glass = [lens.lens, lens.stop, lens.coatNm], blue = named('Blue scope');
  lens.sel = 1;
  const one = BENCH.lens.edit(lens);
  Object.assign(one, stylePick(blue, true));
  assert.deepEqual([lens.lens, lens.stop, lens.coatNm], glass);
  assert.ok(sameStyle(one, blue, true));
  assert.ok(!sameStyle(one, blue));
  assert.deepEqual(Object.keys(groupsFor(one)), ['Glass', 'Rays']);
  Object.assign(lens, blue.glass);
  assert.deepEqual(Object.keys(groupsFor(one)), ['Glass', 'Rays', 'Cinema']);
});

test('Film and Lens open on a named style', () => {
  for (const id of ['film', 'lens']) assert.ok(sameStyle(startValues(id), named('Stopped down')), id);
});

test('editing just the rays on one light keeps its streak when All changes', () => {
  const lens = startValues('lens'), picked = BENCH.lens.edit(lens), blue = named('Blue scope');
  Object.assign(lens, blue.values, { sel: 1 });
  Object.assign(picked, rayPick(picked, 3));
  const one = lensLook(picked);
  Object.assign(lens, named('Sunstar').values);
  assert.deepEqual(lensLook(picked), one);
  assert.equal(picked.spikes, 2);
  assert.equal(picked.streakEcho, blue.values.streakEcho);
  assert.equal(lens.streak, 0);
});

test('Film and Lens carry a tuned flare, per-light overrides and the shot, independently of the medium', () => {
  const film = startValues('film'), lens = startValues('lens'), all = { film, lens };
  assert.equal(film.hour, lens.hour);
  assert.deepEqual(lensLook(film), lensLook(lens));
  Object.assign(film, { body: 2, iso: 5, subject: 1, sel: 2, on2: 1, x2: 0.3 });
  const pick = BENCH.film.edit(film), blue = named('Blue scope').values;
  Object.assign(pick, blue);
  BENCH.film.share('film', all);
  assert.equal(lens.sel, 2);
  assert.equal(lens.x2, 0.3);
  assert.equal(lens.body, undefined);
  const v = BENCH.lens.edit(lens);
  Object.assign(v, rayPick(v, 4));
  assert.equal(v.spikes, 3);
  assert.ok(v.star > 0);
  assert.equal(v.streakEcho, blue.streakEcho);
  assert.equal(v.ghostOval, blue.ghostOval);
  assert.equal(lens.flare, 1);
  const tuned = lensLook(v);
  Object.assign(v, toggleFlare(v));
  const dark = lensShot(lensLook(v), 1.6);
  assert.deepEqual([dark.flare, dark.ghostOn, dark.rays.length, dark.stars.length], [null, false, 0, 0]);
  BENCH.lens.share('lens', all);
  Object.assign(pick, toggleFlare(pick));
  assert.deepEqual(lensLook(pick), tuned);
  assert.equal(film.body, 2);
  assert.equal(film.iso, 5);
  const follow = BENCH.film.chips(pick).find(r => r[2][0][0] === 'Follow All');
  Object.assign(pick, follow[2][0][2]);
  assert.deepEqual(lensLook(pick), lensLook(film));
});

test('the module default keeps the lab\'s scene and resets the module\'s knobs', () => {
  const v = { ...startValues('bokeh'), hour: 3, radius: 0.05 };
  const d = defaultValues(BENCH.bokeh, v);
  assert.equal(d.hour, 3);
  assert.equal(d.radius, 0.018);
  assert.equal(v.radius, 0.05, 'the knobs stay as they are');
});

test('a model\'s own preset is its default', () => {
  const v = { ...startValues('precip'), ...BENCH.precip.presets.rain, call: 'rain', fall: 0 };
  assert.equal(defaultValues(BENCH.precip, v).fall, BENCH.precip.presets.rain.fall);
});

test('a key with a row per call takes the open call\'s default', () => {
  const card = { knobs: [['reach', 'Reach', 0, 9, 1, 3, '', 'a'], ['reach', 'Reach', 0, 9, 1, 5, '', 'b']] };
  assert.equal(defaultValues(card, { call: 'b', reach: 2 }).reach, 5);
});

test('a toy side is the defaults, the toy\'s numbers and the present scene', () => {
  const v = { ...startValues('film'), grain: 3, stock: 4, lamp: 0.2 };
  const s = sideValues(BENCH.film, 'toy:starchart', v);
  assert.equal(s.kind, 'values');
  assert.equal(s.values.hal, FX_PRESETS.starchart.film.hal);
  assert.equal(s.values.grain, 1);
  assert.equal(s.values.stock, BENCH.film.fx.defaults.stock);
  assert.equal(s.values.lamp, 0.2);
});

test('an empty preset still names its toy', () => {
  assert.deepEqual(toyPatch(BENCH.film, 'railgun'), {});
  assert.equal(toyPatch(BENCH.film, 'no-such-toy'), null);
});

test('a card with a front takes every number of a toy\u2019s preset', () => {
  assert.deepEqual({ ...toyPatch(BENCH.film, 'whiteout'), ...toyPatch(BENCH.lens, 'whiteout') }, FX_PRESETS.whiteout.film);
});

test('where WebGL2 is forced, every card with two backends starts on it', () => {
  // Zen froze on WebGPU: a card that skips the page's rule froze it again (stimming-zc7w).
  for (const [id, card] of Object.entries(BENCH)) if (card.fx?.backends && !card.start?.backend) assert.equal(startValues(id, true).backend, 'webgl2', id);
  assert.equal(startValues('compact').backend, 'webgpu');
});
test('an effect with two backends starts on WebGPU, and a toy side keeps the backend', () => {
  const v = startValues('film');
  assert.equal(v.backend, 'webgpu');
  assert.equal(sideValues(BENCH.film, 'toy:rain', { ...v, backend: 'webgl2' }).values.backend, 'webgl2');
  assert.equal(sideValues(BENCH.film, 'look:1', v).values.backend, 'webgl2');
});

test('an audited call sets numbers, its mode and its curve', () => {
  assert.deepEqual(toyPatch(BENCH.grade, 'x', audit('x', { ev: 0.5, curve: 7 })), { ev: 0.5, curve: 7 });
  assert.deepEqual(toyPatch(BENCH.grade, 'x', audit('x', { exposure: { expr: 'k' }, curve: 'parts' })), null);
  // A toy with a flare and no film never had Film's split and dirt.
  assert.deepEqual(toyPatch(BENCH.lens, 'x', audit('x', { flare: 3, veil: 0.5 })), { split: 0, dirt: 0, flare: 3, veil: 0.5 });
});

test('a wired toy drives its roots; the knobs side writes them back', () => {
  const [toy, wire] = Object.entries(DEV_WIRES.glow).find(([, w]) => 'threshold' in w.fixed);
  const v = startValues('glow');
  assert.equal(sideValues(BENCH.glow, `toy:${toy}`, v).values.threshold, wire.fixed.threshold);
  assert.equal(v.call, 'roots', 'the other side leaves the knobs alone');
  v.call = toy;
  const own = sideValues(BENCH.glow, 'knobs', v);
  assert.equal(own.values, v);
  assert.equal(v.threshold, wire.fixed.threshold);
});

test('Effect off is a patch, or the card\'s own clean frame', () => {
  assert.equal(sideValues(BENCH.smoke, 'off', startValues('smoke')).values.dens, 0);
  assert.equal(sideValues(BENCH.film, 'off', startValues('film')).kind, 'off');
});

test('every side of every card gives values for every knob', () => {
  for (const [id, card] of Object.entries(BENCH)) {
    const v = startValues(id), s = sidesOf(card);
    for (const [key] of [...s.plain, ...s.toys]) {
      const { values } = sideValues(card, key, v);
      for (const [k] of card.knobs) assert.ok(Number.isFinite(values[k]), `${id}, ${key}: ${k} is ${values[k]}`);
    }
  }
});
