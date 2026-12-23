import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTrail, LENGTH, SEGMENTS } from '../windfarm/src/trail.ts';

const cell = LENGTH / SEGMENTS;
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-5, `${actual} != ${expected}`);

test('a steady rotor leaves a continuous spiral across a full turn, at any frame interval', () => {
  const rotor = { ang: 6.2, omega: 1.2, plume: 1 };
  const speed = 27;
  const trail = createTrail([rotor], speed);
  for (const dt of [0.08, 0.03, 0.04, 0.08, 0.07, 0.3, 0.42]) {
    rotor.ang += rotor.omega * dt;
    trail.advance(speed * dt);
    for (let k = 0; k <= SEGMENTS; k++) {
      close(trail.samples[k * 2], rotor.ang - rotor.omega * cell * k / speed);
    }
  }
});

test('a gust moves down one wake without stretching old turns or leaking into the next row', () => {
  const a = { ang: 1, omega: 1, plume: 0 };
  const b = { ang: 2, omega: 0, plume: 0.3 };
  const trail = createTrail([a, b], cell);
  a.plume = 3;
  a.ang += 1;
  trail.advance(cell);
  a.plume = 0;
  for (let i = 0; i < 12; i++) trail.advance(cell / 4);
  close(trail.samples[7], 3);
  close(trail.samples[9], 0);
  close(trail.samples[10], 0);
  for (let k = SEGMENTS + 1; k < 2 * (SEGMENTS + 1); k++) {
    close(trail.samples[k * 2], 2);
    close(trail.samples[k * 2 + 1], b.plume);
  }
});
