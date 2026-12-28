import assert from 'node:assert/strict';
import test from 'node:test';
import { discSamples, TILE } from '../deepfield/src/objects/disc-samples.ts';

const tile = discSamples();

test('ray starts are repeatable and cover every depth bin equally', () => {
  assert.deepEqual(discSamples(), tile);
  const counts = new Uint32Array(256);
  for (const v of tile) counts[v]++;
  assert.ok(counts.every(n => n === TILE * TILE / 256));
});

test('the wrapped offsets suppress clumps without repeating on short diagonals', () => {
  const at = (x, y) => tile[((y + TILE) % TILE) * TILE + (x + TILE) % TILE] - 127.5;
  function correlation(dx, dy) {
    let sum = 0;
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) sum += at(x, y) * at(x + dx, y + dy);
    return sum / tile.length;
  }
  const power = correlation(0, 0);
  assert.ok(correlation(1, 0) < -0.1 * power && correlation(0, 1) < -0.1 * power);
  for (let y = 0; y < 12; y++) for (let x = -11; x < 12; x++) {
    if (x * x + y * y >= 4) assert.ok(Math.abs(correlation(x, y)) < 0.15 * power, `offset ${x}, ${y}`);
  }
});
