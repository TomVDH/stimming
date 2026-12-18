// Sonder `?psx`: every line the look replaces still stands once in the real shaders.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ROOM_EDITS, GLASS_EDITS, SKY_EDITS, FOLK_EDITS, patchGLSL } from '../sonder/psx-patch.js';

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const once = (src, edits) => { for (const [from] of edits) assert.equal(src.split(from).length, 2, from.slice(0, 80)); };

test('the room shader keeps the lines the look replaces', () => once(read('shared/megacity/near/rooms.js'), [...ROOM_EDITS, ...GLASS_EDITS]));
test('the sky shader keeps its line', () => once(read('sonder/sky.js'), SKY_EDITS));
test('the balcony figures keep their line', () => {
  const src = read('shared/megacity/vancouver.js'), at = src.indexOf('const FOLK_FS');
  once(src.slice(at, src.indexOf('`;', at)), FOLK_EDITS);
});
test('a shader with no marker passes unchanged', () => assert.equal(patchGLSL('void main() {}'), 'void main() {}'));
