import test from 'node:test';
import assert from 'node:assert/strict';
import { createLance, joinStreams, moveLeaves } from '../washer/lance.js';

test('pressure builds independently of frame rate and decays after release', () => {
  const pumps = [20, 60, 120].map(fps => {
    const pump = createLance();
    for (let i = 0; i < fps / 2; i++) pump.step(1 / fps, true, 1, false);
    return pump;
  });
  for (const pump of pumps) {
    assert.ok(pump.pressure > 0.98 && pump.pressure < 1);
    assert.ok(Math.abs(pump.pressure - pumps[0].pressure) < 1e-8);
  }
  const pump = pumps[0], angle = pump.angle;
  pump.step(0.5, false, 1, false);
  assert.ok(pump.pressure < 0.001);
  assert.equal(pump.angle, angle);
});

test('lifting the lance trades cutting force for coverage, even in calm mode', () => {
  const pump = createLance();
  pump.step(1, true, 1, true);
  const { spread, force } = pump;
  pump.target = 1.7;
  pump.step(1, true, 1, true);
  assert.ok(pump.spread > spread && pump.force < force);
  assert.equal(pump.sweep, 0);
  assert.equal(pump.kick, 0);
});

test('a fast pass lifts only the leaves in its path', () => {
  const leaves = [0.03, 0.4].map(y => ({ x: 0, y, vx: 0, vy: 0, spin: 0, alpha: 1, angle: 0 }));
  moveLeaves(leaves, 0.04, [-1, 0], [1, 0], 0.1, 1, false);
  assert.ok(leaves[0].loose && leaves[0].vy > 0);
  assert.equal(leaves[1].y, 0.4);
  for (let i = 0; i < 60; i++) moveLeaves(leaves, 0.05, [0, 0], [0, 0], 0, 0, false);
  assert.equal(leaves[0].alpha, 0);
  assert.equal(leaves[1].alpha, 1);
});

test('streams merge without creating mud or pulling distant streams in', () => {
  const streams = [
    { x: 0, y: 0, vol: 1, mud: 0.3, lean: 0 },
    { x: 0.01, y: 0, vol: 0.5, mud: 0.9, lean: 0.2 },
    { x: 0.1, y: 0, vol: 0.8, mud: 0, lean: 0 },
  ];
  joinStreams(streams);
  assert.equal(streams.length, 2);
  assert.equal(streams[0].vol, 1.5);
  assert.equal(streams[0].mud * streams[0].vol, 0.75);
  assert.equal(streams[1].x, 0.1);
});
