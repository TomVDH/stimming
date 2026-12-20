// Tests for the maths in shared/film.ts. Run `npm run build` first: the test reads the built shared/film.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FINISH, finishMul, FILM, FILM_GAP, FILM_RANGE, FILM_TAPS, filmLook, filmDue, filmStale, filmMove, filmTap, filmJitter, filmSmear, filmMix, filmTrail, filmSmearPx, filmNdcZ, FILM_FX, FILM_MEDIUM, FILM_MEDIUM_RANGE, filmIdle, filmMedium, filmRig, filmShot, filmGate } from '../shared/film.js';
import { LENS_FX, LENS_OFF, LENS_RANGE, lensIdle, lensLook, lensOn } from '../shared/lens-fx.js';

test('the default look is Star Chart Cinema', () => {
  assert.deepEqual({ ...FILM }, { fps: 30, blend: 0.15, shutter: 0.55 });
  assert.deepEqual(filmLook(), { ...FILM });
});

test('filmLook fills missing values and clamps each to its range', () => {
  assert.deepEqual(filmLook({ shutter: 0.2 }), { fps: 30, blend: 0.15, shutter: 0.2 });
  const lo = filmLook({ fps: 1, blend: -1, shutter: -1 }), hi = filmLook({ fps: 500, blend: 5, shutter: 9 });
  for (const k of ['fps', 'blend', 'shutter']) {
    assert.equal(lo[k], FILM_RANGE[k][0]);
    assert.equal(hi[k], FILM_RANGE[k][1]);
  }
});

test('the frame cap lets a 60 Hz screen draw every other frame at 30 fps', () => {
  assert.ok(filmDue(100, 0, 30));
  let last = 1000, drawn = 0;
  for (let i = 1; i <= 60; i++) {
    const t = 1000 + i * (1000 / 60);
    if (filmDue(t, last, 30)) { last = t; drawn++; }
  }
  assert.equal(drawn, 30);
});

test('the cap waits for the gap, less 2 ms', () => {
  assert.equal(filmDue(1030, 1000, 30), false);
  assert.equal(filmDue(1031.4, 1000, 30), true);
  assert.equal(filmDue(1010, 1000, 60), false);
  assert.equal(filmDue(1015, 1000, 60), true);
});

test('a frame older than the gap is stale; none yet is stale', () => {
  assert.ok(filmStale(500, 0));
  assert.equal(filmStale(1000 + FILM_GAP, 1000), false);
  assert.ok(filmStale(1000 + FILM_GAP + 1, 1000));
});

test('the move scales with the shutter and keeps its sign', () => {
  assert.ok(Math.abs(filmMove(0.6, 0.5, 0.5) - 0.05) < 1e-12);
  assert.ok(filmMove(0.4, 0.5, 0.55) < 0);
  assert.equal(filmMove(0.6, 0.5, 0), 0);
});

test('taps span one move, shifted by the jitter', () => {
  assert.equal(filmTap(0, 0), 0);
  assert.ok(filmTap(FILM_TAPS - 1, 0) < 1);
  assert.ok(Math.abs(filmTap(FILM_TAPS - 1, 1) - 1) < 1e-12);
  assert.ok(Math.abs(filmTap(3, 0.5) - 3.5 / FILM_TAPS) < 1e-12);
});

test('jitter stays inside 0 to 1 and varies by pixel', () => {
  const seen = new Set();
  for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) {
    const j = filmJitter(x, y);
    assert.ok(j >= 0 && j < 1);
    seen.add(j.toFixed(4));
  }
  assert.ok(seen.size > 200);
});

test('smear of a flat field is the field; with no move it is the sample', () => {
  assert.ok(Math.abs(filmSmear(() => 0.7, 0.3, 0.4) - 0.7) < 1e-12);
  assert.equal(filmSmear(t => t, 0, 0.5), 0);
});

test('smear of a ramp is the ramp at the mean tap', () => {
  const s = filmSmear(t => t, 0.2, 0.5);
  assert.ok(Math.abs(s - 0.2 * 0.5) < 1e-12);
});

test('blend 0 gives the new frame and blend 1 the last', () => {
  assert.equal(filmMix(0.8, 0.2, 0), 0.8);
  assert.equal(filmMix(0.8, 0.2, 1), 0.2);
  assert.ok(Math.abs(filmMix(1, 0, 0.15) - 0.85) < 1e-12);
});

test('trail counts the frames until a step falls under 5 %', () => {
  assert.equal(filmTrail(0), 0);
  assert.equal(filmTrail(0.15), 2);
  assert.equal(filmTrail(0.5), 5);
  assert.ok(filmTrail(0.9) > filmTrail(0.5));
});

test('the blur length is the move in pixels times the shutter', () => {
  assert.equal(filmSmearPx(20, 0.55), 11);
  assert.equal(filmSmearPx(-20, 0.55), 11);
});

test('the finish holds Star Chart final-pass values, as Planetarium ports them', () => {
  assert.equal(FINISH.grain, 0.018 * 0.9);
  assert.equal(FINISH.grainFps, 24);
  assert.equal(FINISH.split, 0.0025);
  assert.deepEqual([...FINISH.halTint], [1, 0.42, 0.12]);
  assert.equal(FINISH.hal, 0.45);
  assert.equal(FINISH.dirt, 0.35 * 0.35);
  assert.equal(FINISH.dirtFall, 0.12);
  assert.equal(FINISH.roll, 0.35);
});

test('a view distance gives its NDC depth through a GL projection', () => {
  // A column-major perspective projection with near 0.5 and far 100.
  const n = 0.5, f = 100, proj = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0];
  assert.ok(Math.abs(filmNdcZ(proj, n) + 1) < 1e-9);
  assert.ok(Math.abs(filmNdcZ(proj, f) - 1) < 1e-9);
  const mid = filmNdcZ(proj, 5);
  assert.ok(mid > -1 && mid < 1 && mid > filmNdcZ(proj, 2));
});

test('an ortho projection gives a depth that runs evenly with distance', () => {
  const n = 1, f = 11, proj = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1];
  assert.ok(Math.abs(filmNdcZ(proj, n) + 1) < 1e-9);
  assert.ok(Math.abs(filmNdcZ(proj, 6)) < 1e-9);
});

test('finishMul fills 1 and clamps each amount to 0 to 4', () => {
  assert.deepEqual(finishMul(), { grain: 1, split: 1, hal: 1, dirt: 1, roll: 1 });
  assert.deepEqual(finishMul({ grain: -2, roll: 9, hal: NaN, dirt: 0.5 }), { grain: 0, split: 1, hal: 1, dirt: 0.5, roll: 4 });
});

test('a front writes each default once: every key has one row, and the row reads it', () => {
  for (const fx of [FILM_FX, LENS_FX]) {
    assert.deepEqual(fx.rows.map(r => r[0]).sort(), Object.keys(fx.defaults).sort());
    for (const [k, label, lo, hi, step, def, hint] of fx.rows) {
      assert.equal(def, fx.defaults[k], k);
      assert.ok(label && hint && lo < hi && step > 0 && def >= lo && def <= hi, k);
    }
  }
  // One Film takes both fronts, so no key may stand in both.
  assert.deepEqual(Object.keys(LENS_FX.defaults).filter(k => k in FILM_FX.defaults), []);
});

test('every knob has one section, and every named knob counts its names', () => {
  for (const fx of [FILM_FX, LENS_FX]) {
    const placed = fx.sections.flatMap(([, keys]) => keys);
    assert.deepEqual([...placed].sort(), Object.keys(fx.defaults).sort());
    for (const [k, names] of Object.entries(fx.names)) {
      const [, , lo, hi, step] = fx.rows.find(r => r[0] === k);
      assert.deepEqual([lo, hi, step], [0, names.length - 1, 1], k);
    }
  }
});

test('a Film starts with no lens and no medium, so the stage never loads', () => {
  const m = filmMedium(), l = lensLook(), look = filmLook();
  assert.equal(filmRig(m, l), false);
  assert.deepEqual(filmShot(m, look), { rollS: 0, roll: 0, keep: 0 });
  assert.deepEqual(filmGate(12345, m, look), { x: 0, y: 0, gain: 1 });
  // The knobs that need a lens or a medium do not call the stage alone.
  for (const k of ['lensK', 'stop', 'coat', 'blades', 'flare', 'size', 'streakLen', 'ghostSize', 'coatNm', 'dirtScale', 'ring']) assert.equal(filmRig(m, lensLook({ [k]: 2 })), false, k);
  for (const k of ['stock', 'gauge', 'push', 'weave', 'dust', 'sensor', 'iso', 'rollShutter', 'bulb']) assert.equal(filmRig(filmMedium({ [k]: 1 }), l), false, k);
  for (const o of [{ body: 1 }, { body: 2 }, { ev: -1 }, { temp: 0.2 }, { soft: 0.5 }, { expose: 1 }]) assert.equal(filmRig(filmMedium(o), l), true, JSON.stringify(o));
  for (const k of ['lens', 'bend', 'vig', 'swirl', 'veil', 'ghost', 'star', 'streak', 'mist', 'smudge']) assert.equal(filmRig(m, lensLook({ [k]: 1 })), true, k);
  assert.equal(lensOn(lensLook({ flare: 2, ring: 1 })), true);
});

test('the lens and the medium clamp each value and keep the choices whole', () => {
  for (const [fill, base, range] of [[filmMedium, FILM_MEDIUM, FILM_MEDIUM_RANGE], [lensLook, LENS_OFF, LENS_RANGE]]) {
    const keys = Object.keys(base), hi = fill(Object.fromEntries(keys.map(k => [k, 9999]))), lo = fill(Object.fromEntries(keys.map(k => [k, -9999])));
    for (const k of keys) assert.deepEqual([lo[k], hi[k]], [...range[k]], k);
  }
  assert.deepEqual([filmMedium({ stock: 2.4 }).stock, lensLook({ lens: 1.6 }).lens], [2, 2]);
  assert.equal(filmMedium({ weave: NaN }).weave, 0);
});

test('film has a gate and digital has a readout', () => {
  const all = { weave: 2, flicker: 0.2, rollShutter: 20 }, look = filmLook({ fps: 25 });
  const film = filmMedium({ ...all, body: 1 }), cmos = filmMedium({ ...all, body: 2, sensor: 0 }), global = filmMedium({ ...all, body: 2, sensor: 3 });
  assert.equal(filmShot(film, look).roll, 0);
  assert.notEqual(filmGate(1000, film, look).x, 0);
  assert.equal(filmShot(cmos, look).roll, 0.5);
  assert.deepEqual(filmGate(1000, cmos, look), { x: 0, y: 0, gain: 1 });
  assert.equal(filmShot(global, look).roll, 0);
});

test('a panel hides the knobs of the other medium', () => {
  const at = o => k => filmIdle(k, { ...FILM_FX.defaults, ...o });
  const none = at({}), film = at({ body: 1 }), slide = at({ body: 1, stock: 7 }), digital = at({ body: 2 });
  assert.deepEqual(['stock', 'iso', 'grain', 'ev'].map(none), [true, true, false, false]);
  assert.deepEqual(['stock', 'print', 'iso'].map(film), [false, false, true]);
  assert.equal(slide('print'), true);
  assert.deepEqual(['stock', 'iso', 'grain', 'hal', 'smear'].map(digital), [true, false, true, true, true]);
});

test('a panel shows a flare type its own knobs only', () => {
  const at = o => k => lensIdle(k, { ...LENS_FX.defaults, ...o });
  // The coating shapes the flare alone.
  assert.deepEqual(['lensK', 'stop', 'coat', 'blades'].map(at({ lens: 1 })), [false, false, true, false]);
  assert.deepEqual(['lensK', 'stop', 'ghostSize', 'warmth'].map(at({})), [true, true, true, true]);
  const on = { veil: 1, streak: 1, ghost: 1 };
  const own = ['ring', 'size', 'warmth', 'streakW', 'coatNm'];
  assert.deepEqual(own.map(at({ ...on })), [true, true, true, true, false]);
  assert.deepEqual(own.map(at({ ...on, flare: 1 })), [false, false, true, false, false]);
  assert.deepEqual(own.map(at({ ...on, flare: 2 })), [false, false, true, false, true]);
  assert.deepEqual(own.map(at({ ...on, flare: 3 })), [false, false, false, false, true]);
});

test('the gate holds one place for a film frame, then moves; reduced motion holds it', () => {
  const m = filmMedium({ body: 1, weave: 2, flicker: 0.1 }), look = filmLook({ fps: 10 });
  assert.deepEqual(filmGate(1000, m, look), filmGate(1099, m, look));
  assert.notDeepEqual(filmGate(1000, m, look), filmGate(1100, m, look));
  assert.deepEqual(filmGate(1000, m, look, true), { x: 0, y: 0, gain: 1 });
  for (let t = 0; t < 20000; t += 100) { const g = filmGate(t, m, look); assert.ok(Math.abs(g.x) < 4.5 && g.gain > 0.8 && g.gain < 1.2); }
});

test('exposure counts in stops, a shorter shutter darkens it, and a light trail fades to 5 % in its time', () => {
  assert.equal(filmGate(0, filmMedium({ ev: 1 }), filmLook()).gain, 2);
  assert.equal(filmGate(0, filmMedium({ expose: 1 }), filmLook({ shutter: 0.25 })).gain, 0.5);
  const { keep } = filmShot(filmMedium({ bulb: 2 }), filmLook({ fps: 30 }));
  assert.ok(Math.abs(keep ** 60 - 0.05) < 1e-9);
});

test('at neutral the film leaves the picture alone', () => {
  const v = { ...FILM_FX.defaults, ...FILM_FX.neutral, ...LENS_FX.defaults, ...LENS_FX.neutral };
  assert.equal(filmRig(filmMedium(v), lensLook(v)), false);
  assert.deepEqual(finishMul(v), { grain: 0, split: 0, hal: 0, dirt: 0, roll: 0 });
  const look = filmLook(v);
  assert.deepEqual([look.blend, look.shutter], [0, 0]);
});
