import test from 'node:test';
import assert from 'node:assert/strict';
import { SETS } from '../shared/megacity/near/sets.js';
import { GROUPS } from '../sonder/sheet-items.js';
import { checkLibrary } from '../tools/sonder-furniture.mjs';

test('the hybrid builds every furniture row and fixture with finite geometry and valid contact bounds', () => {
  const rows = checkLibrary();
  assert.equal(rows.length, SETS.length);
  for (const { row, name, parts } of rows) {
    assert.ok(name, `unnamed set ${row}`);
    assert.ok(parts.length, `empty set ${row}`);
  }
  for (const { items } of GROUPS) for (const it of items) {
    if (it.row != null) assert.equal(rows[it.row].group, 'room', it.id);
  }
});
