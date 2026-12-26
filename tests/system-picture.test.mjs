// The Picture chain system (shared/system-picture.ts): any subset of passes joins, and each gets its signals.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makePicture, PICTURE, KEY_LIGHT } from '../shared/system-picture.js';
import { makeSkyWeather } from '../shared/system-skyweather.js';
import { makeConditions } from '../shared/conditions.js';
import { dayClock } from '../shared/daytime.js';
import { DAYTIME_FX } from '../shared/daytime-fx.js';
import { WEATHER_FX } from '../shared/weather-fx.js';
import { FILM_FX } from '../shared/film.js';
import { LENS_FX } from '../shared/lens-fx.js';
import { GRADE_FX } from '../shared/grade-fx.js';
import { THREEPOST_FX } from '../shared/threepost-fx.js';
import { GLOW_FX } from '../shared/glow-fx.js';
import { BOKEH_FX } from '../shared/bokeh-fx.js';

const FRONTS = { daytime: DAYTIME_FX, weather: WEATHER_FX, film: FILM_FX, lens: LENS_FX, colour: GRADE_FX, post3: THREEPOST_FX, glow: GLOW_FX, bokeh: BOKEH_FX };
const camera = { projectionMatrix: { elements: [] }, matrixWorldInverse: { elements: [] } };
/** Stub passes with the real modules' own names. */
const stubs = () => ({
  film: { live: true },
  lens: { puts: [], put(name, at, o) { this.puts.push({ name, at, o }); } },
  colour: { sets: [], set(v) { this.sets.push(v); } },
  post3: { uniforms: { uGrain: { value: 0.075 } } },
});
const drivers = () => ({ day: dayClock({ hour: 12 }), weather: makeConditions({ storm: 0 }) });
const touched = { film: () => null, lens: m => m.puts.length > 0, colour: m => m.sets.length > 0, post3: m => m.uniforms.uGrain.value === 0 };

test('the system names fronts that exist, and its roots are their rows', () => {
  for (const id of [...PICTURE.modules, ...PICTURE.order]) assert.equal(FRONTS[id]?.id, id, `${id}: no front`);
  for (const id of PICTURE.drivers) assert.equal(FRONTS[id].role, 'driver', `${id}: not a driver`);
  for (const r of PICTURE.roots) { const [id, key] = r.split('.'); assert.ok(FRONTS[id].rows.some(x => x[0] === key), r); }
  for (const id of PICTURE.modules) assert.ok(PICTURE.use[id], `${id}: no code to copy`);
});

test('every signal a pass takes has a driver or the system that gives it', () => {
  const given = new Set(['dt', ...PICTURE.gives, ...PICTURE.drivers.flatMap(id => FRONTS[id].gives)]);
  for (const id of PICTURE.modules) for (const s of Object.keys(FRONTS[id].takes ?? {})) assert.ok(given.has(s), `${id} takes ${s}; nothing gives it`);
});

test('every subset of the passes joins, and only the joined ones get values', () => {
  const ids = ['lens', 'colour', 'post3'];
  for (let mask = 0; mask < 1 << ids.length; mask++) {
    const s = stubs(), pic = makePicture({ ...drivers(), camera, exposure: () => 0.5 }), pick = ids.filter((_, i) => mask >> i & 1);
    pic.join({ film: s.film, ...Object.fromEntries(pick.map(id => [id, s[id]])) });
    pic.to(1); pic.to(1.5);
    assert.deepEqual(pic.joined, ['film', ...pick]);
    for (const id of ids) assert.equal(touched[id](s[id]), pick.includes(id), `${pick.join('+') || 'none'}: ${id}`);
  }
});

test('the key light goes to the lens lights, far along its direction', () => {
  const s = stubs(), pic = makePicture({ ...drivers(), camera, lensGain: 0.5 });
  pic.join({ lens: s.lens });
  pic.to(2);
  const { name, at, o } = s.lens.puts.at(-1), { key, keyLevel, sunShare, keyColour } = pic.now;
  assert.equal(name, KEY_LIGHT);
  assert.equal(o.camera, camera);
  assert.ok(Math.abs(o.k - keyLevel * sunShare * 0.5) < 1e-9);
  assert.equal(o.col, keyColour);
  const len = Math.hypot(at.x, at.y, at.z);
  assert.ok(len > 1e5);
  assert.ok(Math.abs(at.y / len - key[1]) < 1e-9);
});

test('with no camera, the lens lights get no key light', () => {
  const s = stubs(), pic = makePicture(drivers());
  pic.join({ lens: s.lens });
  pic.to(1);
  assert.equal(s.lens.puts.length, 0);
});

test('Film owns the grain while it draws, and gives it back', () => {
  const s = stubs(), pic = makePicture();
  pic.join({ post3: s.post3, film: s.film });
  pic.to(1);
  assert.equal(pic.now.filming, 1);
  assert.equal(s.post3.uniforms.uGrain.value, 0);
  // A Dev row that sets the grain while Film runs is kept for later.
  s.post3.uniforms.uGrain.value = 0.2;
  pic.to(2);
  assert.equal(s.post3.uniforms.uGrain.value, 0);
  s.film.live = false;
  pic.to(3);
  assert.equal(pic.now.filming, 0);
  assert.equal(s.post3.uniforms.uGrain.value, 0.2);
});

test('a grade with no Film keeps its grain, and a Film that leaves gives it back', () => {
  const a = stubs(), alone = makePicture();
  alone.join({ post3: a.post3 });
  alone.to(1);
  assert.equal(a.post3.uniforms.uGrain.value, 0.075);
  const s = stubs(), pic = makePicture();
  pic.join({ film: s.film, post3: s.post3 });
  pic.to(1);
  pic.leave('film');
  pic.to(2);
  assert.equal(s.post3.uniforms.uGrain.value, 0.075);
});

test('the exposure recipe reaches the grade, once for each new value', () => {
  const s = stubs();
  let ev = -0.5;
  const pic = makePicture({ ...drivers(), exposure: now => ev * now.day });
  pic.join({ colour: s.colour });
  pic.to(1); pic.to(2);
  assert.equal(s.colour.sets.length, 1);
  assert.equal(s.colour.sets[0].ev, pic.now.exposure);
  ev = 1;
  pic.to(3);
  assert.equal(s.colour.sets.length, 2);
  // No recipe: the grade keeps its own exposure.
  const t = stubs(), plain = makePicture(drivers());
  plain.join({ colour: t.colour });
  plain.to(1);
  assert.equal(t.colour.sets.length, 0);
});

test('a scene with Sky and weather gives it to the Picture chain', () => {
  const env = makeSkyWeather(drivers()), s = stubs(), pic = makePicture({ from: env, camera });
  pic.join({ lens: s.lens });
  env.to(5); pic.to(5);
  assert.equal(pic.now.key, env.now.key);
  assert.equal(s.lens.puts.at(-1).o.col, env.now.keyColour);
});
