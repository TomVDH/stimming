// Tests for shared/fx-presets.js, the film group of devrows.js and filmClock. Run `npm run build` first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FX_PRESETS, fxPreset, fxJson } from '../shared/fx-presets.js';
import { DEV_ROWS, moduleRows } from '../shared/devrows.js';
import { filmValues } from '../shared/film-dev.js';
import { FILM, FILM_RANGE, FINISH_RANGE, filmClock } from '../shared/film.js';

test('the film group holds the look and the five finish amounts, from film.ts', () => {
  const g = DEV_ROWS.film;
  assert.equal(g.group, 'Film');
  assert.deepEqual(g.rows.map(r => r[0]), ['fps', 'blend', 'shutter', 'grain', 'split', 'hal', 'dirt', 'roll']);
  for (const k of ['fps', 'blend', 'shutter']) {
    const r = g.rows.find(x => x[0] === k);
    assert.deepEqual([r[2], r[3]], [...FILM_RANGE[k]]);
    assert.equal(r[5], FILM[k]);
  }
  for (const k of ['grain', 'split', 'hal', 'dirt', 'roll']) {
    const r = g.rows.find(x => x[0] === k);
    assert.deepEqual([r[2], r[3], r[5]], [FINISH_RANGE[0], FINISH_RANGE[1], 1]);
  }
  const rows = moduleRows('film', {}, () => {});
  assert.equal(rows.length, 8);
  assert.equal(rows[0].id, 'film.fps');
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
