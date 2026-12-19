import test from 'node:test';
import assert from 'node:assert/strict';
import { LAMPS, LAMP_FROM, LAMP_PARTS, LAMP_ROWS, lampBox, packLamp } from '../shared/megacity/near/lamps.js';
import { SET_MAX } from '../shared/megacity/near/sets.js';
import { ROOM_FS } from '../shared/megacity/near/rooms.js';
import { shaderFor } from '../shared/megacity/near/uses.js';
import { shaderKey, stripRoom } from '../sonder/sheet-patch.js';
import { GROUPS } from '../sonder/sheet-items.js';

test('every light fixture fits its rows and its place', () => {
  const room = SET_MAX * 3 * LAMP_ROWS;
  assert.ok(LAMP_PARTS * 3 + 6 <= room);
  for (const l of LAMPS) {
    const [lo, hi] = lampBox(l), data = new Float32Array(room * 4 + 4);
    assert.ok(l.parts.length <= LAMP_PARTS, `${l.name}: ${l.parts.length} parts`);
    packLamp(data, 0, l);
    assert.ok(data.every(Number.isFinite) && data.slice(room * 4).every(v => v === 0), l.name);
    for (const p of l.parts) if (p.line) assert.ok(p.line[3] >= p.line[1] - 1e-9, `${l.name} runs down`);
    if (l.on === 'ceiling') assert.ok(lo[1] > -1.2 && l.at[1] < 0, l.name);
    if (l.on === 'floor') assert.ok(lo[1] > -0.01 && hi[1] < 2, l.name);
    if (l.on === 'wall') assert.ok(hi[2] < 0.35 && l.at[2] > 0, l.name);
    if (l.on !== 'wall') assert.ok(Math.max(hi[0], -lo[0], hi[2], -lo[2]) < 0.7, l.name);
  }
});

test('every light fixture has a cell, and only the sheet draws them', () => {
  const cells = GROUPS.find(g => g.key === 'light').items.map(i => i.fix);
  assert.deepEqual(cells, Array.from({ length: LAMP_FROM + LAMPS.length }, (_, i) => i));
  const draws = src => /float rmLampSet\([^)]*\) \{\s*return float\(0\.0\); \}/.test(src);
  assert.ok(!draws(stripRoom(ROOM_FS, shaderKey('light'))));
  for (const use of ['living', 'bedroom', 'street', 'office']) assert.ok(draws(shaderFor(ROOM_FS, use)), use);
});
