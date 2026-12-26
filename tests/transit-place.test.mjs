// Transit hub: which place opens.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { addressOf, placeOf } from '../transit/src/place.ts';

test('the address wins over the saved place, and Classic is the first one', () => {
  assert.equal(placeOf('', null), 'belgium');
  assert.equal(placeOf('?dev', 'vancouver'), 'vancouver');
  assert.equal(placeOf('?place=belgium', 'vancouver'), 'belgium');
  assert.equal(placeOf('?place=vancouver', null), 'vancouver');
  assert.equal(placeOf('?place=brussels', 'vancouver'), 'brussels');
  assert.equal(placeOf('?place=mechelen', 'vancouver'), 'mechelen');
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
