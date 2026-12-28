import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { OBJECTS, objectOf, dropObject } from '../../../emmerich/src/sim/objects.js';
import { STRIKE_CARDS } from '../../../emmerich/src/sim/military.js';
import { buildWorld, tickWorld } from '../../../emmerich/src/sim/world.js';
import { restoreWorld } from '../../../emmerich/src/sim/snapshot.js';
import { TICK } from '../../../emmerich/src/sim/clock.js';
import { LOOKS } from '../../../emmerich/src/ui/looks.js';
import { VIEWS } from '../../../emmerich/src/ui/views.js';

const w = buildWorld('havoc-1'), at = w.layout.points.plateau;

test('ids are unique and every strike has an object', () => {
  assert.equal(new Set(OBJECTS.map((o) => o.id)).size, OBJECTS.length);
  for (const id of STRIKE_CARDS) assert.ok(objectOf(id), id);
});

test('every tray tile has its baked picture', () => {
  for (const name of [...OBJECTS.map((o) => o.id), ...LOOKS.map((l) => `look-${l.id}`), ...VIEWS.map(([id]) => `view-${id}`)]) {
    assert.ok(existsSync(new URL(`../../../emmerich/assets/tray/${name}.webp`, import.meta.url)), name);
  }
});

test('an unknown object throws and starts nothing', () => {
  assert.throws(() => dropObject(w, 'anvil', at), /unknown object/);
  assert.equal(w.havocSince, null);
});

// A tap must answer: the tsunami is the one slow burn.
for (const o of OBJECTS.filter((x) => x.id !== 'tsunami')) {
  test(`${o.id} lands within seven seconds of the tap`, () => {
    dropObject(w, o.id, at);
    const t0 = w.tick;
    let hit = null;
    for (let i = 0; i < 7 / TICK && hit === null; i++) { tickWorld(w); if (w.events.some((e) => e.type === 'blast' || e.type === 'rod.impact')) hit = (w.tick - t0) * TICK; }
    assert.ok(hit !== null, 'no impact');
    restoreWorld(w, w.calm);
  });
}
