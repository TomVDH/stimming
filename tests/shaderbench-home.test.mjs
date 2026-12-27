// The bench's home (shaderbench/home.js): the systems first, then a tile for each card.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homeHtml, tileFacts } from '../shaderbench/home.js';
import { SYSTEMS, systemsMap } from '../shaderbench/wiring.js';
import { BENCH, FAMILIES } from '../shaderbench/cards.js';

const TOYS = JSON.parse(readFileSync(new URL('../shaderbench/data.json', import.meta.url), 'utf8')).files;
const html = homeHtml(BENCH, FAMILIES, TOYS);
const ids = [...html.matchAll(/data-id="([\w-]+)"/g)].map(m => m[1]);

test('every button of the home opens a card that exists', () => {
  assert.ok(ids.length > 40);
  for (const id of ids) assert.ok(BENCH[id], `${id} is no card`);
});

test('every card has one tile, but a system card stands with its system', () => {
  const tiles = [...html.matchAll(/<button type="button" data-id="([\w-]+)"><b>/g)].map(m => m[1]);
  assert.deepEqual([...tiles].sort(), Object.keys(BENCH).filter(id => BENCH[id].family !== 'system').sort());
  for (const id of Object.keys(BENCH).filter(k => BENCH[k].family === 'system')) assert.ok(html.includes(`<h2><button type="button" data-id="${id}">`), `${id} heads no system`);
});

test('every system shows its drivers, its modules and the signals it adds', () => {
  const map = systemsMap(BENCH);
  assert.deepEqual(map.map(s => s.id), SYSTEMS.map(s => s.id));
  for (const [i, s] of SYSTEMS.entries()) {
    const m = map[i];
    assert.deepEqual(m.drivers.map(d => d.id), [...s.drivers]);
    assert.deepEqual(m.modules.map(d => d.id), s.modules.filter(x => !s.drivers.includes(x)));
    assert.deepEqual(m.gives, [...s.gives ?? []]);
    assert.ok(html.includes(`>${s.name}<`), s.name);
    for (const g of m.gives) assert.ok(html.includes(`<span>${g}</span>`), g);
    // A module with a card is a button; one with none is plain text.
    for (const p of [...m.drivers, ...m.modules]) assert.ok(p.card ? BENCH[p.card] : html.includes(`<span>${p.name}</span>`), `${s.id}: ${p.id}`);
  }
});

test('a tile says the role, the backends and the toys, and leaves out what it does not know', () => {
  assert.deepEqual(tileFacts('weather', BENCH, { 'weather.js': { users: [{}, {}] } }).slice(0, 2), ['Driver', 'WebGPU, WebGL2']);
  assert.equal(tileFacts('weather', BENCH, {}).some(f => /toy/.test(f)), false);
  assert.equal(tileFacts('weather', BENCH, { [BENCH.weather.file]: { users: [{}] } }).at(-1), '1 toy');
});
