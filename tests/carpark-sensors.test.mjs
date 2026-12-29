// Robot car park: which lamps are on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { due, SENSE, setRest, sleep, wakeBox, wakeTurn, wanted } from '../carpark/src/tower/sensors.ts';
import { B, ENTRIES, EXITS, F, R } from '../carpark/src/tower/dims.ts';

const N = B * F * R, out = new Float32Array(N);
const lit = (t, ...cars) => { wanted(out, t, cars); return [...out.keys()].filter(i => out[i] > 0); };

test('at rest a few lamps are on, with the doors, on every row', () => {
  sleep();
  const on = lit(0);
  assert.equal(on.length, Math.round(SENSE.rest * N));
  for (const e of [...EXITS, ...ENTRIES]) assert.ok(on.includes(e));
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
  assert.ok(lit(1).filter(i => i >= 2 * B * F).length < 0.3 * 2 * B * F, 'the far side sleeps');
});

test('in a run only the cars and the boxes just behind them are lit', () => {
  sleep();
  wakeBox(0, 5 * B);
  assert.deepEqual(lit(1, { x: 0, y: 5, z: 0 }), [5 * B]);
  assert.ok(!wakeBox(1, 40), 'a touch wakes nothing in a run');
  assert.deepEqual(lit(2, { x: 0, y: 4, z: 0 }), [4 * B, 5 * B]);
  assert.deepEqual(lit(3.5, { x: 0, y: 3, z: 0 }), [3 * B, 4 * B]);
  // Two doors work at one time.
  assert.deepEqual(lit(6, { x: 0, y: 0, z: 0 }, { x: 5, y: 2, z: 3 }), [0, (3 * F + 2) * B + 5]);
  // The end of the run wakes the doors.
  const on = lit(9);
  for (const e of EXITS) assert.ok(on.includes(e + 1));
  for (const e of ENTRIES) assert.ok(on.includes(e - 1));
  setRest();
  sleep();
});
