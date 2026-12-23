// Robot car park: which lamps are on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { due, SENSE, setRest, sleep, wakeBox, wakeTurn, wanted } from '../carpark/src/sensors.ts';
import { B, EXIT, F, R } from '../carpark/src/park.ts';

const N = B * F * R, out = new Float32Array(N);
const lit = (t, car = null) => { wanted(out, t, car); return [...out.keys()].filter(i => out[i] > 0); };

test('at rest a few lamps are on, with the exit, on every row', () => {
  sleep();
  const on = lit(0);
  assert.equal(on.length, Math.round(SENSE.rest * N));
  assert.ok(on.includes(EXIT));
  for (let r = 0; r < R; r++) assert.ok(on.some(i => Math.floor(i / (B * F)) === r));
  assert.equal(due(), Infinity);
});

test('a touch wakes the boxes round it, and they go off bay by bay', () => {
  sleep();
  const rest = lit(0).length, i = 4 * B + 5;
  assert.ok(wakeBox(10, i));
  assert.ok(!wakeBox(11, i), 'the same place wakes nothing new');
  assert.ok(lit(11).length > rest + 9);
  // The last touch counts.
  assert.ok(out[i] === 1 && due() > 11 + SENSE.stay && due() < 11 + SENSE.stay + B);
  const counts = [];
  for (let t = 11 + SENSE.stay; t < 11 + SENSE.stay + B; t += 0.1) counts.push(lit(t).length);
  assert.ok(new Set(counts).size >= 3, 'not all at once');
  assert.equal(counts.at(-1), rest);
  assert.equal(due(), Infinity);
});

test('a turn wakes the bays that it passes, on the near side', () => {
  sleep();
  lit(0);
  for (let az = -32; az <= 32; az++) wakeTurn(1, az);
  lit(1);
  assert.ok(out[7 * B + 5] === 1 && out[7 * B + 3] === 1);
  assert.ok(lit(1).filter(i => i >= 2 * B * F).length < 20, 'the far side sleeps');
});

test('in a run only the car and the boxes just behind it are lit', () => {
  sleep();
  wakeBox(0, 5 * B);
  assert.deepEqual(lit(1, { x: 0, y: 5, z: 0 }), [5 * B]);
  assert.ok(!wakeBox(1, 40), 'a touch wakes nothing in a run');
  assert.deepEqual(lit(2, { x: 0, y: 4, z: 0 }), [4 * B, 5 * B]);
  assert.deepEqual(lit(3.5, { x: 0, y: 3, z: 0 }), [3 * B, 4 * B]);
  // The end of the run wakes the exit.
  assert.ok(lit(9).includes(EXIT + 1));
  setRest();
  sleep();
});
