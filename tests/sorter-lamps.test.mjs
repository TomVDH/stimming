// The lamp rows: where they hang, and what they must keep clear of.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dayAt } from '../shared/daytime.js';
import { CORE, DECK, DECKS, GANTRY, GROUPS, LAMPS, lengthOf, lineAt } from '../sorter/src/hub/mega.ts';

test('a deck lamp hangs just under its slab and over the belt below', () => {
  // The slab is 1.4 m thick.
  assert.ok(LAMPS.deck.down > 1.4 && LAMPS.deck.down < 2);
  for (const { edge } of DECKS) assert.ok(Math.abs(edge + LAMPS.deck.in - (edge + 3)) < 1.5);
  assert.ok(LAMPS.deck.long < LAMPS.deck.step);
});

test('one lamp row a gantry keeps to the gantry step', () => {
  assert.ok(LAMPS.gantry.long < GANTRY.step);
  assert.ok(LAMPS.gantry.down > 0 && LAMPS.gantry.down < 1);
  // lamplight.ts has one wave length for both kinds of row.
  assert.equal(GANTRY.step, 12);
  assert.equal(LAMPS.deck.step, 12);
});

test('the core belts stand on even layers, as the shader has them', () => {
  const layer = (CORE.y1 - CORE.y0) / LAMPS.core.turns / CORE.strands;
  for (const n of GROUPS.cores.slice(0, CORE.strands)) {
    const c = n.coil, spot = {};
    for (let k = 0; k < 24; k++) {
      // The belt at each twelfth of a turn.
      const a = k * Math.PI / 6;
      lineAt(n, a / (c.turns * 2 * Math.PI) * lengthOf(n), spot);
      const col = Math.round((c.start + a) / (Math.PI / 6));
      const base = CORE.y0 + layer * ((0.5 * col) % 1), up = (spot.y - base) / layer;
      assert.ok(Math.abs(up - Math.round(up)) < 1e-6, `strand ${c.start}, place ${k}: ${up}`);
    }
  }
  // A lamp hangs over the boxes of the belt below it.
  assert.ok(layer - LAMPS.core.down > 5);
});

test('the lamps are off by day and at dusk, so those hours have no lamp light and no glow', () => {
  // day.ts eases the lamps in above 0.15.
  for (const hour of [11.5, 16.8]) assert.ok(dayAt(hour).lamps < 0.15, `hour ${hour}`);
  assert.ok(dayAt(23).lamps > 0.85);
});
