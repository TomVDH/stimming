import test from 'node:test';
import assert from 'node:assert/strict';
import { SETS, SILL_ROW } from '../shared/megacity/near/sets.js';
import { SILL_ALTS } from '../shared/megacity/near/sill.js';
import { turned } from '../shared/megacity/near/turned.js';
import { profilePlans } from '../sonder/gpu/spike-surface.js';
import { GROUPS } from '../sonder/sheet-items.js';
import { checkLibrary } from '../tools/sonder-furniture.mjs';

test('the hybrid builds every furniture row, profile variant and fixture with valid bounds and paints', async () => {
  const rows = await checkLibrary();
  assert.equal(rows.length, SETS.length);
  for (const { row, name, parts } of rows) {
    assert.ok(name, `unnamed set ${row}`);
    assert.ok(parts.length, `empty set ${row}`);
  }
  for (const { items } of GROUPS) for (const it of items) {
    if (it.row != null) assert.equal(rows[it.row].group, 'room', it.id);
  }
});

test('one lookup uses room owners, paired shapes, window numbers and plant positions', async () => {
  const room = { col: 3, f: 2, pitch: 2, depth: 5, sills: 2 };
  const layout = { items: [], sill: [0, 17, 2, 3] };
  const before = structuredClone(layout);
  let calls = 0;
  const [plan] = await profilePlans([{ room, layout }], { x0: 9, y0: 7 }, async requests => {
    calls++;
    const groups = [[], [], [], []], plants = [];
    const picks = new Uint8Array(requests.length / 8);
    for (let i = 0; i < picks.length; i++) {
      const [col, floor, wi, group, x, y] = requests.slice(i * 8);
      assert.deepEqual([col, floor], [12, 9]);
      if (group < 0) picks[i] = wi === 2 ? 1 : 0;
      else {
        groups[wi].push(group);
        if (wi === 1 && group === turned('succulent') - 50) plants.push([x, y]);
        picks[i] = wi;
      }
    }
    assert.deepEqual(groups[0], []);
    assert.deepEqual(plants.slice(0, 3).map(([x, y]) => [Math.round(x * 100), Math.round(y * 100)]),
      [[322, 683], [342, 683], [362, 683]]);
    assert.ok(groups[2].filter(g => g === turned('teapot') - 50).length >= 3);
    assert.ok(groups[3].filter(g => g === turned('bottle') - 50).length >= 3);
    return picks;
  });
  assert.equal(calls, 1);
  assert.deepEqual(layout, before);
  assert.deepEqual(plan.shelves.map(it => it?.row),
    [undefined, SILL_ROW, SILL_ROW + SILL_ALTS + 1, SILL_ROW + 2 * SILL_ALTS]);
  assert.deepEqual(plan.shelves[2].kinds, [undefined, 2, 2]);
  assert.deepEqual(plan.shelves[3].kinds, [3, 3, 3]);
});
