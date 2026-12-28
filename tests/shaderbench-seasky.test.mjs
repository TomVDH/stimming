// The Water, Weather and Clouds cards: their presets, their idle settings and the maths their figures share.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BENCH, CONDITIONS } from '../shaderbench/cards.js';
import { SEA_STATES, seaHeight, seaName, water as seaPoint } from '../shaderbench/seafigs.js';
import { neutralValues, sideValues, startValues } from '../shaderbench/values.js';
import { wallDrop, wallProfile } from '../shared/stormbase.js';
import { STORMBASE_FX } from '../shared/clouds-fx.js';
import { fxRows, fxValues } from '../shared/fxrows.js';
import { CLOUDDECK_FX, deckCut, deckLight, deckTop } from '../shared/clouddeck-fx.js';
import { STORM_FFT, seaState } from '../shared/ocean-recipe.js';
import { legSway } from '../shared/ocean-rollers.js';
import { SEA_FX, SPUME_FROM, seaIdle, seaSim } from '../shared/water-fx.js';
import { swellHeight, waveSets } from '../shared/water.js';
import { codeRed, weather } from '../shared/weather.js';

const { water, clouds } = BENCH, sea = { ...startValues('water'), ...water.presets.sea, call: 'sea' };
const lit = (card, v) => { const n = neutralValues(card, Object.keys(card.fx.defaults), v.call); return card.knobs.filter(k => (!k[7] || k[7] === v.call) && k[0] in n && !card.hide(k[0], v) && Math.abs(v[k[0]] - n[k[0]]) > k[4] / 2).map(k => k[0]); };

test('Storm base off keeps the same deck and camera; Cloud deck off clears the sky', () => {
  const storm = { ...startValues('clouds'), ...clouds.presets.storm, call: 'storm', cover: 0.87, view: 1, updraftRim: 1 };
  const { values } = sideValues(clouds, 'off', storm);
  assert.deepEqual(values, { ...storm, folds: 0, wall: 0, grazing: 0 });
  assert.ok(clouds.hide('span', values));
  assert.ok(clouds.hide('updraftRim', values));
  assert.ok(!clouds.hide('updraftRim', storm));
  assert.equal(sideValues(clouds, 'off', { ...storm, call: 'deck' }).values.cover, 0);
});

test('Tornado alley keeps the fold and updraft lights independent on the bench and Dev sheet', () => {
  const v = fxValues(STORMBASE_FX, 'tornado');
  assert.deepEqual(v, { ...STORMBASE_FX.defaults, grazing: 0.24, updraftRim: 0.82 });
  assert.equal(clouds.presets.storm.updraftRim, 0);
  const { values } = sideValues(clouds, 'toy:tornado', { ...clouds.presets.storm, call: 'storm' });
  const rows = fxRows(STORMBASE_FX, v, () => {});
  for (const key of ['grazing', 'updraftRim']) {
    const row = rows.find(r => r.id === `stormbase.${key}`);
    const knob = clouds.knobs.find(k => k[0] === key && k[7] === 'storm');
    assert.deepEqual(knob.slice(1, 5), [row.label, row.min, row.max, row.step]);
    assert.equal(row.value, v[key]);
    assert.equal(values[key], row.value);
    assert.ok(Math.abs(Math.round(row.value / row.step) * row.step - row.value) < 1e-9);
    row.onInput(0);
    assert.equal(v[key], 0);
    if (key === 'grazing') assert.equal(v.updraftRim, 0.82);
  }
});

test('the wall rotates round a fixed joint and leaves clearance under low cloud', () => {
  const v = clouds.presets.storm;
  assert.equal(wallDrop(v, 1.35, 0), 0);
  assert.equal(wallDrop(v, 1.35, 1), v.wall);
  assert.ok(Math.abs(0.3 - wallDrop(v, 0.3, 1) - 0.12) < 1e-9);
  for (const a of [0, 1.1, 4, 19]) {
    assert.equal(wallProfile(0, 0, a), 1);
    assert.equal(wallProfile(1.6, 0, a), 0);
    assert.ok(Math.abs(wallProfile(Math.cos(a), Math.sin(a), a) - wallProfile(1, 0, 0)) < 1e-9);
  }
  assert.notEqual(wallProfile(1, 0, 0), wallProfile(1, 0, Math.PI));
});

test('each sea state button brings the wave height its WMO name asks for', () => {
  for (const [name, w] of SEA_STATES) assert.equal(seaName(seaHeight(w)), name);
  // The figure's height is the recipe's own, at any roller height.
  for (const [w, waves] of [[0.2, 1], [0.85, 1.4], [1, 0.2]]) assert.ok(Math.abs(seaHeight(w, waves) - seaState(w, { waves, stormFft: STORM_FFT.fine }).hs) < 1e-9);
});

test('the Water address keeps the selected sea across ripple backend changes', () => {
  const { read, write } = water.address;
  assert.deepEqual(read(new URLSearchParams('m=water')), {});
  assert.equal(read(new URLSearchParams('m=ocean')).windWaves, 0);
  for (const windWaves of [0, 1]) {
    const query = write({ ...sea, windWaves }).join('&');
    const loaded = read(new URLSearchParams(query + '&gl'));
    assert.equal(loaded.call, 'sea');
    assert.equal(loaded.windWaves, windWaves);
    assert.equal(loaded.weather, sea.weather);
  }
});

test('a sea setting hides when nothing reads it', () => {
  const hid = (k, patch = {}) => seaIdle(k, { ...SEA_FX.defaults, ...patch });
  assert.ok(hid('rogue') && !hid('rogue', { engine: 1 }) && hid('weather', { engine: 1 }) && !hid('spray', { engine: 1 }));
  for (const k of SEA_FX.parts.foamCrest) assert.ok(!hid(k) && hid(k, { foamCrest: 0 }) && hid(k, { foam: 0 }), k);
  for (const k of SEA_FX.parts.foamLull) assert.ok(hid(k, { foamLull: 0 }), k);
  // Spume is wind, so Foam at 0 leaves it.
  assert.ok(!hid('fp_spume', { foam: 0 }) && !hid('foamLull', { foam: 0 }) && hid('fp_spume', { weather: SPUME_FROM }));
  assert.equal(codeRed(SPUME_FROM), 0);
  assert.ok(codeRed(SPUME_FROM + 0.01) > 0);
  for (const sim of [0, 1, 2]) for (const k of seaSim(2)) assert.equal(!hid(k, { sim }), seaSim(sim).includes(k), `${k} at ${sim}`);
  assert.ok(hid('fp_fieldFoam') && !hid('fp_fieldFoam', { sim: 1 }));
});

test('Play stays on the card under Storm Passage', () => {
  assert.ok(!water.hide('play', { ...sea, engine: 1 }));
});

test('a model rests at its own numbers', () => {
  assert.deepEqual(lit(water, sea), []);
  const light = { ...startValues('clouds'), ...clouds.presets.light, call: 'light' };
  assert.deepEqual(lit(clouds, light), ['cover', 'gain']);
  assert.equal(neutralValues(water, ['hour'], 'lake').hour, 8.5);
  assert.equal(neutralValues(water, ['hour'], 'sea').hour, 14);
});

test('Mist and Fog keep to the visibility their names ask for', () => {
  const vis = name => weather(0, CONDITIONS.find(c => c[0] === name)[1]).vis;
  assert.ok(vis('Mist') >= 1000 && vis('Mist') < 5000);
  assert.ok(vis('Fog') < 1000);
});

test('a preset button lights only at its own values', () => {
  const at = (id, v, label) => BENCH[id].chips(v).find(r => r[0] === label)[2].filter(b => b[1]).map(b => b[0]);
  assert.deepEqual(at('water', { ...sea, weather: 0.35 }, 'Sea state'), ['Rough']);
  assert.deepEqual(at('water', { ...sea, weather: 0.36 }, 'Sea state'), []);
  assert.deepEqual(at('clouds', { ...startValues('clouds'), cover: 0.75 }, 'Sky cover'), ['Broken']);
  assert.deepEqual(at('weather', { ...startValues('weather'), storm: 1, fog: 0 }, 'Conditions'), ['Storm']);
});

test('the deck\u2019s shape rules keep their numbers', () => {
  const { base, top } = CLOUDDECK_FX.defaults;
  assert.ok(Math.abs(deckCut(0) - 1.16) < 1e-12 && Math.abs(deckCut(1) - 0.34) < 1e-12);
  assert.ok(Math.abs(deckTop(1, base, top) - top) < 1e-12);
  assert.ok(Math.abs(deckTop(0, base, top) - (base + 0.45 * (top - base))) < 1e-12);
  // A top under the base still leaves a thin deck.
  assert.ok(Math.abs(deckTop(1, 4, 1) - 4.3) < 1e-12);
  assert.ok(Math.abs(deckLight(0) - 1) < 1e-12);
});

test('Roller lulls off stands the rollers taller, and wave groups at 0 stay near even', () => {
  const none = { set() {} }, high = lulls => Math.max(...Array.from({ length: 400 }, (_, i) => legSway(i * 5, 0, 0, 5, 0, none, undefined, 0, lulls)));
  assert.ok(high(false) > high(true));
  const sets = k => Array.from({ length: 300 }, (_, i) => waveSets(i * 5, 0, 0, k));
  assert.ok(Math.min(...sets(0)) > 0.25 && Math.min(...sets(1)) < 0.1);
  assert.equal(swellHeight(3, 0, 0, 0), 0);
});

test('the card\u2019s short waves pull the water to their crests', () => {
  const at = Array.from({ length: 20001 }, (_, i) => seaPoint(SEA_FX.defaults, i / 2)), dy = p => p.all[1] - p.roll[1];
  // The gap that half a metre of resting water fills, less what the rollers do to it.
  let high = 0, low = 0;
  for (let i = 1; i < at.length; i++) {
    const gap = (at[i].all[0] - at[i - 1].all[0]) - (at[i].roll[0] - at[i - 1].roll[0]);
    if (dy(at[i]) > 0) high += gap; else low += gap;
  }
  assert.ok(high < 0 && low > 0, `crests ${high}, troughs ${low}`);
});
