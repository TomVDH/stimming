import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ROOM_FS } from '../shared/megacity/near/rooms.js';
import { HOBBY, RACK, SETS, SET_MAX, SHOP_LIST, SHOP_ROW, SILL_ROW } from '../shared/megacity/near/sets.js';
import { FOLK } from '../shared/megacity/near/folk.js';
import { ART_N, FRAMES, PRINTS } from '../shared/megacity/near/art.js';
import { KINDS, MAX_PARTS, TURNED, turned } from '../shared/megacity/near/turned.js';
import { PLACES, SHOPS } from '../shared/megacity/near/shop.js';
import { MAX_BOXES, MAX_ITEMS } from '../shared/megacity/near/layout.js';
import { BALCONY } from '../shared/megacity/near/balcony.js';
import { GROUPS } from '../sonder/sheet-items.js';
import { ORDER, pagesOf, ROOMS, sectionsOf, TYPES } from '../sonder/sheet-order.js';
import { patchRoom, patchTower } from '../sonder/sheet-patch.js';

const items = GROUPS.flatMap(g => g.items), tower = readFileSync(new URL('../shared/megacity/vancouver.js', import.meta.url), 'utf8');

test('the sheet still fits the room shader and the balcony builder', () => {
  assert.ok(patchRoom(ROOM_FS).includes('return uRec[i];'));
  assert.ok(patchTower(tower).includes('b.lamp ??'));
});

test('every set and every figure has one cell', () => {
  assert.deepEqual(items.filter(i => i.row !== undefined && i.kind === undefined).map(i => i.row).sort((a, b) => a - b), SETS.map((_, i) => i).filter(i => i < SILL_ROW || i === RACK || HOBBY.includes(i)));
  assert.deepEqual(items.filter(i => i.who !== undefined).map(i => i.who), Object.values(FOLK));
});

test('every street room stays within the shader\'s limits', () => {
  assert.equal(SHOP_LIST.length, SHOPS.length * PLACES);
  assert.ok(SHOP_ROW <= 200 && PLACES <= MAX_ITEMS && SHOP_LIST.length <= SET_MAX * 12);
  SHOPS.forEach((name, s) => {
    const most = SHOP_LIST.slice(s * PLACES, s * PLACES + PLACES).reduce((a, c) => a + Math.max(0, ...SETS.slice(c >> 3, (c >> 3) + (c & 7)).map(set => set.length)), 0);
    assert.ok(most <= MAX_BOXES, `${name}: ${most} boxes`);
  });
  for (const set of SETS.slice(SHOP_ROW)) for (const b of set) assert.ok(b[2] < b[3] && b[4] < b[5] && b[6] < 99.97, String(b));
  assert.deepEqual([...new Set(items.filter(i => i.shop !== undefined).map(i => i.shop))], SHOPS.map((_, i) => i));
});

test('every balcony prop and string light has a cell', () => {
  const body = (from, to) => tower.slice(tower.indexOf(from), tower.indexOf(to));
  const names = [...Object.keys(BALCONY), ...[...body('const LIGHTS = {', 'const HANG = ').matchAll(/^ {4}(\w+)\(b/gm)].map(m => m[1])];
  assert.ok(names.length > 15);
  assert.deepEqual(names.filter(n => !items.some(i => i.show === n)), []);
});

test('every turned shape fits its box, its part budget and its texture row', () => {
  assert.ok(MAX_PARTS <= SET_MAX);
  for (const g of TURNED) {
    assert.equal(g.kinds.length, KINDS, g.name);
    g.kinds.forEach((parts, i) => {
      const at = `${g.name} ${i}`;
      assert.ok(parts.length > 0 && parts.length <= MAX_PARTS, `${at}: ${parts.length} parts`);
      for (const p of parts) {
        const ends = p.line ? [[p.line[0], p.line[1], 0, 0], [p.line[2], p.line[3], 0, 0]] : [[...p.a, p.r], [...p.b, p.r]];
        for (const [x, y, z, r] of ends) assert.ok(Math.hypot(x, z) + r <= g.R + 1e-6 && y - r >= -1e-6 && y + r <= g.H + 1e-6, `${at} leaves its box: ${[x, y, z, r]}`);
        if (p.line) assert.ok(p.line[3] >= p.line[1] - 0.0101, `${at} runs down`);
      }
    });
  }
  for (const b of SETS.flat()) if (b[6] > 49.5 && b[6] < 89.5) assert.ok(TURNED[Math.floor(b[6]) - 50], `material ${b[6]}`);
  assert.equal(turned('table lamp'), 50);
});

test('no two items share an id', () => assert.equal(new Set(items.map(i => i.id)).size, items.length));

test('every picture and every frame has a cell, and each still exists', () => {
  assert.ok(ART_N >= 25);
  assert.equal(items.filter(i => i.id.startsWith('picture ')).length, ART_N);
  assert.equal(items.filter(i => i.id.startsWith('frame ')).length, FRAMES.length);
  for (const id of PRINTS) assert.ok(existsSync(new URL(`../shared/stills/${id}.webp`, import.meta.url)), id);
});

test('every item has one room and one object type, and both views show all items', () => {
  for (const { item, room, type } of ORDER) assert.ok(ROOMS[room] && TYPES[type], `${item.id}: ${room}, ${type}`);
  const all = items.map(i => i.id).sort();
  for (const by of /** @type {const} */ (['room', 'type'])) assert.deepEqual(pagesOf(by).flatMap(([page]) => sectionsOf(page).flatMap(s => s.items.map(i => i.id))).sort(), all);
  assert.deepEqual(sectionsOf('all').flatMap(s => s.items.map(i => i.id)).sort(), all);
});
