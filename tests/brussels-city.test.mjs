// Transit hub, Brussels: the city behind the block (transit/src/brussels/city.ts), and the ways that go on into it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BEHIND, CITY, CITY_STREETS, CITY_TREES } from '../transit/src/brussels/city.ts';
import { BLOCK, MORE } from '../transit/src/brussels/dims.ts';
import { ROUTES as CARS } from '../transit/src/brussels/streets.ts';
import { ROUTES as BUSES } from '../transit/src/brussels/buses.ts';

test('the city stands behind the block, at true heights, and no part of it on the block', () => {
  assert.ok(CITY.length > 200 && CITY_STREETS.length > 60 && CITY_TREES.length > 60);
  for (const { line, top: [a, b, c] } of CITY) for (const [x, z] of line) {
    assert.ok(z <= BLOCK.back + 0.1 && z >= BLOCK.back - BEHIND - 7 && x >= BLOCK.x0 - 45.1 && x <= BLOCK.x1 + 45.1, `${x}, ${z}`);
    const high = a + b * x + c * z;
    assert.ok(high > 1.5 && high < 75, `${high} m at ${x}, ${z}`);
  }
  for (const [x, z] of CITY_TREES) assert.ok(z < BLOCK.back, `${x}, ${z}`);
});

test('no car and no bus comes in or goes out where the city shows', () => {
  const shows = ([x, z]) => x > BLOCK.x0 - MORE && x < BLOCK.x1 + MORE && z < BLOCK.back - 60 && z > BLOCK.back - BEHIND;
  for (const { id, spots } of [...CARS, ...BUSES]) for (const p of [spots.slice(0, 2), spots.slice(-2)]) assert.ok(!shows(p), `${id} ends at ${p.map(Math.round)}`);
});
