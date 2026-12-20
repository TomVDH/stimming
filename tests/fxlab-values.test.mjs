import test from 'node:test';
import assert from 'node:assert/strict';
import { BENCH } from '../fxlab/cards.js';
import { DEV_WIRES } from '../shared/devrows.js';
import { FX_PRESETS } from '../shared/fx-presets.js';
import { defaultValues, sidesOf, sideValues, startValues, toyPatch } from '../fxlab/values.js';

const audit = (id, values) => ({ users: [{ id, name: id }], sites: [{ id, values }] });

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

test('an effect with two backends starts on WebGPU, and a toy side keeps the backend', () => {
  const v = startValues('film');
  assert.equal(v.backend, 'webgpu');
  assert.equal(sideValues(BENCH.film, 'toy:rain', { ...v, backend: 'webgl2' }).values.backend, 'webgl2');
  assert.equal(sideValues(BENCH.film, 'look:1', v).values.backend, 'webgl2');
});

test('an audited call sets numbers, its mode and its curve', () => {
  assert.deepEqual(toyPatch(BENCH.output, 'x', audit('x', { exposure: 1.4, curve: 'knee' })), { exposure: 1.4, curve: 'knee' });
  assert.deepEqual(toyPatch(BENCH.output, 'x', audit('x', { exposure: { expr: 'k' }, curve: 'parts' })), null);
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
