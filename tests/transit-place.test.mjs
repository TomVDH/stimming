// Transit hub: which place opens.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { addressOf, CARD, IDS, placeOf, PLACES } from '../transit/src/place.ts';
import { placeIcon } from '../transit/src/icons.ts';

test('the address wins over the saved place, and Classic is the first one', () => {
  assert.equal(placeOf('', null), 'belgium');
  assert.equal(placeOf('?dev', 'vancouver'), 'vancouver');
  assert.equal(placeOf('?place=belgium', 'vancouver'), 'belgium');
  assert.equal(placeOf('?place=vancouver', null), 'vancouver');
  assert.equal(placeOf('?place=brussels', 'vancouver'), 'brussels');
  assert.equal(placeOf('?place=mechelen', 'vancouver'), 'mechelen');
  assert.equal(placeOf('?place=waterfront', 'vancouver'), 'waterfront');
  assert.equal(placeOf('?place=cologne', 'vancouver'), 'cologne');
  assert.equal(placeOf('?place=antwerp', 'vancouver'), 'antwerp');
  // A place that nobody knows counts for nothing.
  assert.equal(placeOf('?place=mars', 'vancouver'), 'vancouver');
  assert.equal(placeOf('', 'mars'), 'belgium');
});

test('a change of place keeps the rest of the address', () => {
  assert.equal(addressOf('http://a.b/transit/?dev&place=belgium#x', 'vancouver'), 'http://a.b/transit/?dev=&place=vancouver#x');
  assert.equal(addressOf('http://a.b/transit/', 'belgium'), 'http://a.b/transit/?place=belgium');
});

test('the old address opens the Vancouver place', () => {
  const page = readFileSync(new URL('../broadway/index.html', import.meta.url), 'utf8');
  assert.match(page, /url=\.\.\/transit\/\?place=vancouver/);
});

test('each place has a bundle that the build makes, a name and an icon with its own ids', () => {
  const build = readFileSync(new URL('../tools/build.mjs', import.meta.url), 'utf8');
  const made = /transit: \[([^\]]+)\]/.exec(build)[1];
  for (const id of IDS) {
    assert.ok(made.includes(`'${PLACES[id].bundle}'`), `${id} has no bundle`);
    assert.ok(PLACES[id].name && PLACES[id].about);
    const [a, b] = [placeIcon(id), placeIcon(id)].map(svg => new Set([...svg.matchAll(/ id="([^"]+)"/g)].map(m => m[1])));
    for (const name of a) assert.ok(!b.has(name), `${id}: two icons share ${name}`);
    // Every colour that a shape asks for is there.
    for (const [, name] of placeIcon(id).matchAll(/url\(#[^-]+-([^)]+)\)/g)) assert.ok([...a].some(x => x.endsWith(`-${name}`)), `${id} has no ${name}`);
  }
});

test('a trial place opens by its address, and the tray leaves it out', () => {
  assert.equal(placeOf('?place=drive', null), 'drive');
  assert.deepEqual(IDS.filter(id => PLACES[id].trial), ['antwerp', 'drive', 'rotterdam']);
  assert.match(readFileSync(new URL('../transit/src/tray.ts', import.meta.url), 'utf8'), /options: shown\(\)/);
});

test('the page puts up the card that the tray leaves for it', () => {
  const page = readFileSync(new URL('../transit/index.html', import.meta.url), 'utf8');
  assert.ok(page.includes(`sessionStorage.getItem('${CARD}')`));
});

test('a place starts at its saved level, and the old GI switch gives High', async () => {
  const { detailRow, savedLevel } = await import('../transit/src/detail.ts');
  const store = map => ({ getItem: k => map[k] ?? null });
  assert.equal(savedLevel('transit', store({})), 'medium');
  assert.equal(savedLevel('transit', store({ 'stimming.transit.detail': 'low', 'stimming.transit.full-light': '1', 'stimming.quality': 'high' })), 'low');
  assert.equal(savedLevel('transit', store({ 'stimming.transit.full-light': '1', 'stimming.quality': 'high' })), 'high');
  assert.equal(savedLevel('transit', store({ 'stimming.transit.full-light': '0', 'stimming.quality': 'high' })), 'medium');
  assert.equal(savedLevel('transit', store({ 'stimming.transit.detail': 'huge' })), 'medium');
  const row = detailRow({ first: 'medium', pick: () => {} });
  assert.deepEqual(row.options.map(o => o.value), ['low', 'medium', 'high']);
});
