import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ROOM_FS } from '../shared/megacity/near/rooms.js';
import { SETS } from '../shared/megacity/near/sets.js';
import { FOLK } from '../shared/megacity/near/folk.js';
import { ART_N, FRAMES, PRINTS } from '../shared/megacity/near/art.js';
import { GROUPS } from '../sonder/sheet-items.js';
import { patchRoom, patchTower } from '../sonder/sheet-patch.js';

const items = GROUPS.flatMap(g => g.items), tower = readFileSync(new URL('../shared/megacity/vancouver.js', import.meta.url), 'utf8');

test('the sheet still fits the room shader and the balcony builder', () => {
  assert.ok(patchRoom(ROOM_FS).includes('return uRec[i];'));
  assert.ok(patchTower(tower).includes('b.lamp ??'));
});

test('every set and every figure has one cell', () => {
  assert.deepEqual(items.filter(i => i.row !== undefined).map(i => i.row).sort((a, b) => a - b), SETS.map((_, i) => i));
  assert.deepEqual(items.filter(i => i.who !== undefined).map(i => i.who), Object.values(FOLK));
});

test('every balcony prop and string light has a cell', () => {
  const body = (from, to) => tower.slice(tower.indexOf(from), tower.indexOf(to));
  const names = [...body('const PROPS = {', 'const SIZE = {').matchAll(/^ {4}(\w+)\(b/gm), ...body('const LIGHTS = {', 'const HANG = ').matchAll(/^ {4}(\w+)\(b/gm)].map(m => m[1]);
  assert.ok(names.length > 15);
  assert.deepEqual(names.filter(n => !items.some(i => i.show === n)), []);
});

test('no two items share an id', () => assert.equal(new Set(items.map(i => i.id)).size, items.length));

test('every picture and every frame has a cell, and each still exists', () => {
  assert.ok(ART_N >= 25);
  assert.equal(items.filter(i => i.id.startsWith('picture ')).length, ART_N);
  assert.equal(items.filter(i => i.id.startsWith('frame ')).length, FRAMES.length);
  for (const id of PRINTS) assert.ok(existsSync(new URL(`../shared/stills/${id}.webp`, import.meta.url)), id);
});
