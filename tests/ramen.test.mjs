import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBodies, makeBody } from '../ramen/src/sim/bodies.ts';
import { soupR } from '../ramen/src/scene/stage.ts';

function cook(id, seconds) {
  const bodies = createBodies(), drops = [];
  const world = {
    rs: soupR(0), level: 0, surfY: () => 0, flow: () => [0, 0], spinAt: () => 0,
    omega: 0, heat: 1, draining: false, reduced: true, emit: drop => drops.push(drop), imps: [],
  };
  bodies.list.push(makeBody(id, 0, 0));
  for (let frame = 0; frame < seconds * 60; frame++) bodies.step(1 / 60, world);
  return { drops, pieces: bodies.list };
}

test('Planet bao splits once into three small moon pebbles', () => {
  const { pieces } = cook('planet', 30);
  assert.equal(pieces.length, 3);
  for (const piece of pieces) {
    assert.equal(piece.kind, 'moon');
    assert.ok(piece.scale > 0 && piece.scale < 1);
    assert.equal(piece.rad, piece.K.W * piece.scale);
  }
});

test('Comet chilli releases oil and red tint before melting', t => {
  t.mock.method(Math, 'random', () => 0.01);
  const { pieces, drops } = cook('comet', 25);
  assert.ok(drops.some(drop => drop.type === 1 && drop.mass > 0));
  assert.ok(drops.some(drop => drop.type === 0 && drop.tint[2] === 29));
  assert.equal(pieces.length, 0);
});
