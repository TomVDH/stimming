import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ROOM_FS, ROOM_FS_LITE } from '../shared/megacity/near/rooms.js';

test('the light room shader is small and keeps every function the window needs', () => {
  const body = s => s.slice(s.indexOf('vec3 rmRoom('), s.indexOf('//#after-room'));
  const room = ROOM_FS_LITE.slice(ROOM_FS_LITE.indexOf('vec3 rmRoom('), ROOM_FS_LITE.indexOf('// Soft value noise.'));
  assert.ok(room.length < body(ROOM_FS).length / 4);
  assert.ok(!/rmFurnish\(|rmContact\(|rmFolk\(/.test(room), 'no furniture in the light room');
  assert.ok(ROOM_FS_LITE.includes('vec4 rmWindow('));
});

test('a resize never shows a tower the load still holds back', () => {
  const src = readFileSync(new URL('../sonder/field.js', import.meta.url), 'utf8');
  assert.match(src, /visible = i < nNear && !t\.held/);
});
