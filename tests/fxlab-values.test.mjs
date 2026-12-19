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
  const v = { ...startValues('flare'), call: 'lens', orbFall: 2 };
  const row = BENCH.flare.knobs.find(k => k[0] === 'orbFall' && k[7] === 'lens');
  assert.equal(defaultValues(BENCH.flare, v).orbFall, row[5]);
});

test('a toy side is the defaults, the toy\'s numbers and the present scene', () => {
  const v = { ...startValues('finish'), grain: 3, lx: 0.2 };
  const s = sideValues(BENCH.finish, 'toy:starchart', v);
  assert.equal(s.kind, 'values');
  assert.equal(s.values.hal, FX_PRESETS.starchart.film.hal);
  assert.equal(s.values.grain, 1);
  assert.equal(s.values.lx, 0.2);
});

test('an empty preset still names its toy', () => {
  assert.deepEqual(toyPatch(BENCH.filmgl, 'railgun'), {});
  assert.equal(toyPatch(BENCH.filmgl, 'no-such-toy'), null);
});

test('the Camera card takes only the knobs it shares with Film', () => {
  // roll is the rolling shutter there, and the roll-off in a preset.
  assert.deepEqual(Object.keys(toyPatch(BENCH.film, 'whiteout')).sort(), ['blend', 'fps', 'shutter']);
});

test('an audited call sets numbers, its mode and its curve', () => {
  assert.deepEqual(toyPatch(BENCH.output, 'x', audit('x', { exposure: 1.4, curve: 'knee' })), { exposure: 1.4, curve: 'knee' });
  assert.deepEqual(toyPatch(BENCH.output, 'x', audit('x', { exposure: { expr: 'k' }, curve: 'parts' })), null);
  assert.equal(toyPatch(BENCH.flare, 'x', audit('x', { orb: 1, mode: 'buoy' })).call, 'buoy');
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
  assert.equal(sideValues(BENCH.filmgl, 'off', startValues('filmgl')).kind, 'off');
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
