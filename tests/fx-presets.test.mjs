// Tests for shared/fx-presets.js, the film group of devrows.js and filmClock. Run `npm run build` first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FX_PRESETS, fxPreset, fxJson } from '../shared/fx-presets.js';
import { DEV_ROWS, moduleRows } from '../shared/devrows.js';
import { filmValues } from '../shared/film-dev.js';
import { fxRows, fxValues } from '../shared/fxrows.js';
import { LENS_FX, LENS_OFF } from '../shared/lens-fx.js';
import { FILM, FILM_FX, FILM_MEDIUM, FILM_RANGE, FINISH_RANGE, STOCK_NAMES, filmClock } from '../shared/film.js';

test('the film group is Film\u2019s front: the look, the finish amounts and the medium', () => {
  const g = DEV_ROWS.film;
  assert.equal(g.group, 'Film');
  assert.equal(g.rows, FILM_FX.rows);
  const look = ['fps', 'blend', 'shutter'], finish = ['grain', 'hal', 'roll'];
  assert.deepEqual(g.rows.map(r => r[0]).sort(), [...look, ...finish, ...Object.keys(FILM_MEDIUM)].sort());
  for (const k of ['fps', 'blend', 'shutter']) {
    const r = g.rows.find(x => x[0] === k);
    assert.deepEqual([r[2], r[3]], [...FILM_RANGE[k]]);
    assert.equal(r[5], FILM[k]);
  }
  const lens = DEV_ROWS.lens;
  assert.equal(lens.rows, LENS_FX.rows);
  assert.deepEqual(lens.rows.map(r => r[0]).sort(), [...Object.keys(LENS_OFF), 'split', 'dirt'].sort());
  // The finish takes five amounts on one range: three are Film's, two are Lens's.
  for (const k of [...finish, 'split', 'dirt']) {
    const r = [...g.rows, ...lens.rows].find(x => x[0] === k);
    assert.deepEqual([r[2], r[3], r[5]], [FINISH_RANGE[0], FINISH_RANGE[1], 1]);
  }
  const rows = moduleRows('film', {}, () => {});
  assert.equal(rows.length, g.rows.length);
  assert.equal(rows[0].id, 'film.fps');
});

test('fxRows builds the same rows as moduleRows, and takes the same options', () => {
  const plain = rows => rows.map(({ onInput, onPick, ...r }) => r);
  assert.deepEqual(plain(fxRows(FILM_FX, {}, () => {})), plain(moduleRows('film', {}, () => {})));
  const opts = { only: ['fps', 'stock'], range: { fps: [1, 5, 1] }, persist: false };
  assert.deepEqual(plain(fxRows(FILM_FX, { fps: 3 }, () => {}, opts)), plain(moduleRows('film', { fps: 3 }, () => {}, opts)));
  const v = {}, seen = [];
  fxRows(FILM_FX, v, (k, x) => seen.push([k, x]), { only: ['weave'] })[0].onInput(2);
  assert.deepEqual([v, seen], [{ weave: 2 }, [['weave', 2]]]);
});

test('each section of a front is a Dev group, and a knob that counts names is a choice', () => {
  const v = { stock: 1 }, seen = [], rows = fxRows(FILM_FX, v, (k, x) => seen.push([k, x]));
  assert.deepEqual([...new Set(rows.map(r => r.group))], FILM_FX.sections.map(([n]) => `Film: ${n}`));
  const stock = rows.find(r => r.id === 'film.stock');
  assert.equal(stock.type, 'choice');
  assert.deepEqual(stock.options.map(o => o.label), [...STOCK_NAMES]);
  // The shell restores a choice by its string; the toy and the JSON get the number.
  assert.equal(stock.value, '1');
  stock.onPick('4');
  assert.deepEqual([v.stock, seen], [4, [['stock', 4]]]);
  assert.deepEqual(JSON.parse(fxJson('x', [{ id: 'film.stock', value: '4' }], ['film'])), { x: { film: { stock: 4 } } });
});

test('fxPreset gives a copy of the toy overrides, or {}', () => {
  assert.deepEqual(fxPreset('nothing', 'film'), {});
  assert.deepEqual(fxPreset('window', 'glow'), {});
  FX_PRESETS.__t = { film: { fps: 24 } };
  const p = fxPreset('__t', 'film');
  assert.deepEqual(p, { fps: 24 });
  p.fps = 1;
  assert.equal(FX_PRESETS.__t.film.fps, 24);
  assert.equal(filmValues('__t').fps, 24);
  assert.equal(filmValues('__t').blend, FILM.blend);
  delete FX_PRESETS.__t;
});

test('fxJson keeps module rows only, rounded to the step', () => {
  const j = JSON.parse(fxJson('window', [
    { id: 'film.fps', value: 24.0000001, step: 1 },
    { id: 'film.blend', value: 0.30000000004, step: 0.01 },
    { id: 'glow.threshold', value: 0.8, step: 0.001 },
    { id: 'hour', value: 5 },
    { id: 'nomod.x', value: 1 },
    { id: 'film.bad', value: NaN },
  ], ['film', 'glow']));
  assert.deepEqual(j, { window: { film: { fps: 24, blend: 0.3 }, glow: { threshold: 0.8 } } });
  assert.deepEqual(JSON.parse(fxJson('x', [], ['film'])), { x: {} });
});

// Average rate over ten seconds of a screen at hz.
function rate(hz, fps, ms = 10000, clock = filmClock(fps)) {
  let n = 0;
  for (let t = 1000 / hz; t <= ms; t += 1000 / hz) if (clock.due(t)) n++;
  return n / (ms / 1000);
}

test('filmClock averages 30 fps on 60, 120, 144 and 165 Hz', () => {
  for (const hz of [60, 120, 144, 165, 240]) assert.ok(Math.abs(rate(hz, 30) - 30) < 0.15, `${hz} Hz gave ${rate(hz, 30)}`);
});

test('filmClock holds other rates and follows an fps change', () => {
  assert.ok(Math.abs(rate(165, 24) - 24) < 0.15);
  assert.ok(Math.abs(rate(60, 60) - 60) < 0.2);
  const c = filmClock(30);
  let n = 0, t = 0;
  for (let i = 0; i < 165 * 4; i++) { t += 1000 / 165; if (c.due(t)) n++; }
  assert.ok(Math.abs(n / 4 - 30) < 0.5);
  c.fps = 15;
  n = 0;
  for (let i = 0; i < 165 * 4; i++) { t += 1000 / 165; if (c.due(t)) n++; }
  assert.ok(Math.abs(n / 4 - 15) < 0.5, `got ${n / 4}`);
  c.fps = 999;
  assert.equal(c.fps, FILM_RANGE.fps[1]);
});

test('filmClock draws the first call, and a stall never bursts', () => {
  const c = filmClock(30);
  assert.ok(c.due(5000));
  assert.ok(!c.due(5006));
  assert.ok(c.due(15000));
  // After a 10 s stall at most one more frame is owed.
  let burst = 0;
  for (let i = 1; i <= 3; i++) if (c.due(15000 + i * 1)) burst++;
  assert.ok(burst <= 1);
  c.reset();
  assert.ok(c.due(20000));
});

test('a key that moved to a new module keeps the toy\u2019s old value, and the new module\u2019s own wins', () => {
  FX_PRESETS.__m = { film: { split: 0.76, dirt: 4, roll: 2 } };
  assert.deepEqual([filmValues('__m').split, filmValues('__m').dirt, filmValues('__m').roll], [0.76, 4, 2]);
  FX_PRESETS.__m.lens = { split: 0.2 };
  assert.deepEqual([filmValues('__m').split, filmValues('__m').dirt], [0.2, 4]);
  delete FX_PRESETS.__m;
});

test('every toy keeps the finish its preset gave before Lens had a front', () => {
  for (const [toy, p] of Object.entries(FX_PRESETS)) {
    if (!p.film) continue;
    const v = filmValues(toy);
    for (const k of ['grain', 'split', 'hal', 'dirt', 'roll']) assert.equal(v[k], p.film[k] ?? 1, `${toy}.${k}`);
  }
});

test('a Dev sheet lists the groups in the order of the card, so Lens opens with the flare type', () => {
  const ids = fxRows(LENS_FX, fxValues(LENS_FX, 'none'), () => {}).map(r => r.id);
  assert.equal(ids[0], 'lens.flare');
  assert.deepEqual(ids, LENS_FX.sections.flatMap(x => x[1]).map(k => `lens.${k}`));
});
