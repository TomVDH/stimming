// Transit hub: all places start from the same picture, so that they look like one toy.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FX_PRESETS } from '../shared/fx-presets.js';
import { IDS, PLACES } from '../transit/src/place.ts';

// The name that a place saves its settings under.
const toyOf = id => { const file = PLACES[id].bundle === 'hub' ? '' : `${PLACES[id].bundle}/`; return /TOY = '([^']+)'/.exec(readFileSync(new URL(`../transit/src/${file}setup.ts`, import.meta.url), 'utf8'))[1]; };

test('each place has its picture values, with the tone curve, the film and the light of Classic', () => {
  const base = FX_PRESETS[toyOf('belgium')];
  for (const id of IDS) {
    const own = FX_PRESETS[toyOf(id)];
    assert.ok(own, `${id} has no row in shared/fx-presets.js`);
    for (const k of ['film', 'colour', 'probegi', 'daytime', 'wetground']) assert.deepEqual(own[k], base[k], `${id}: ${k}`);
    assert.equal(own.vehicles.trace, 1, `${id} has no traced reflections on its vehicles`);
  }
});

test('each place shows its spring rows only where cars or buses drive on springs', () => {
  for (const id of IDS.filter(i => i !== 'belgium')) {
    const at = new URL(`../transit/src/${PLACES[id].bundle}/`, import.meta.url), bar = readFileSync(new URL('ui/bar.ts', at), 'utf8');
    if (/VEHICLE_ROWS\.cars/.test(bar)) assert.match(readFileSync(new URL('scene/cars.ts', at), 'utf8'), /carsOf\(/);
    if (/VEHICLE_ROWS\.buses/.test(bar)) assert.match(readFileSync(new URL('scene/buses.ts', at), 'utf8'), /busesOf\(|busSprings/);
  }
});
