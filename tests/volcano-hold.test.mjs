// Volcano's long hold: full pressure at 2.5 s, overpressure to 12 s, then the mountain blows by itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { blast, charge, clear, FULL, HOLD, lastLine, makeWorld, step } from '../volcano/erupt.js';

const run = (W, secs, stop = () => false) => { let t = 0; for (; t < secs && !stop(); t += 1 / 60) step(W, 1 / 60); return t; };

test('pressure fills first, then the strain, and one burst comes at 12 s', () => {
  const W = makeWorld();
  charge(W, true);
  run(W, FULL - 0.1);
  assert.equal(W.over, 0);
  const t = FULL - 0.1 + run(W, 20, () => W.events.some(e => e.type === 'burst'));
  assert.ok(Math.abs(t - FULL - HOLD) < 0.2, `${t}`);
  run(W, 5);
  assert.equal(W.events.filter(e => e.type === 'burst').length, 1);
});

test('overpressure makes a bigger blast, and the cracks heal after it', () => {
  const plain = makeWorld(), big = makeWorld();
  blast(plain, 1); blast(big, 1, 1);
  assert.ok(big.sparks.length > plain.sparks.length && big.rings[0].amp > plain.rings[0].amp);
  const W = makeWorld();
  charge(W, true); run(W, 12);
  assert.ok(W.wound > 0.9);
  blast(W, 1, W.over);
  assert.equal(W.over, 0);
  run(W, 6);
  assert.ok(W.wound > 0.4, 'still hot after 6 s');
  run(W, 60);
  assert.ok(W.wound < 0.02, 'healed');
});

test('a hold that is let go without a blast eases off, and a clear heals all', () => {
  const W = makeWorld();
  charge(W, true); run(W, 8);
  charge(W, false); run(W, 4);
  assert.equal(W.over, 0);
  charge(W, true); run(W, 8); clear(W);
  assert.deepEqual([W.over, W.wound, W.pressure], [0, 0, 0]);
});

test('three long holds fill the dread and open the last line; 4 quiet minutes empty it', () => {
  const W = makeWorld();
  blast(W, 1);
  assert.equal(W.dread, 0, 'a plain full hold adds none');
  for (let i = 0; i < 3; i++) { blast(W, 1, 0.6); run(W, 8); if (i < 2) assert.equal(lastLine(W), 0); }
  assert.equal(W.dread, 1);
  run(W, 15);
  assert.ok(lastLine(W) > 0.9 && W.wound > 0.25, 'the cracks stay open');
  run(W, 240);
  assert.ok(W.dread === 0 && W.gloom < 0.05 && lastLine(W) === 0);
  blast(W, 1, 1); clear(W);
  assert.deepEqual([W.dread, W.gloom], [0, 0]);
});
