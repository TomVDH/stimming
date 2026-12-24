// Rose window: each room gives every part that the shared passes read.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import cathedral from '../rosewindow/rooms/cathedral.js';
import cafe from '../rosewindow/rooms/cafe.js';
import { shadersFor } from '../rosewindow/shaders.js';

for (const room of [cathedral, cafe]) {
  test(`${room.id}: the GLSL holds every part`, () => {
    for (const name of ['ZG', 'WC', 'W2', 'WA', 'SNAP', 'MIRRORS', 'MX']) assert.match(room.scene, new RegExp(`\\b${name}\\b[^;]*=`), name);
    for (const name of ['mapRoom', 'map', 'glassEdge', 'mirrorAt', 'fold']) assert.match(room.scene, new RegExp(`\\b${name}\\(`), name);
    for (const name of ['fillAt', 'polish', 'scatter', 'beyond']) assert.match(room.look, new RegExp(`\\b${name}\\(`), name);
    assert.match(room.surface, /void surface\(/);
    assert.match(room.gi, /vec3 giAlbedo\(/);
    assert.match(room.lamp, /float lampSelf\(/);
    assert.ok(!Object.values(shadersFor(room)).some(s => typeof s === 'string' && s.includes('undefined')));
  });
  test(`${room.id}: the maps keep the glass's shape`, () => {
    const [w, h] = /W2 = vec2\(([^)]+)\)/.exec(room.scene)[1].split(',').map(Number);
    assert.equal(room.glassWidth, 2 * w);
    for (const [x, y] of [room.glassSize, room.lightSize]) assert.equal(x / y, w / (h || w));
  });
  test(`${room.id}: the lamps fit the twelve channels, and each view has a tall eye`, () => {
    assert.ok(room.lamps.length <= 12);
    assert.ok(room.glow.color.length === 3 && room.tap.size > 0 && room.light.adapt >= 0);
    for (const k of ['label', 'key', 'short', 'tap', 'all', 'icon']) assert.ok(room.words[k], k);
    assert.ok(room.views.length > 0 && room.views.every(v => v.pos && v.at && v.tall.pos && v.tall.at));
  });
}
test('the café lights each globe at its own middle', () => {
  const at = name => new RegExp(`\\b${name} = vec3\\(([^)]+)\\)`).exec(cafe.scene)[1].split(',').map(Number);
  assert.deepEqual(cafe.lamps[1], at('HANG'));
  const [face, y, z] = at('ARM'), [x, ly, lz] = cafe.lamps[3];
  assert.ok(Math.abs(face - x) < 1e-9 && y === ly && z === lz);
});
test('each room has its echo; only the cathedral has a bell', () => {
  for (const { sound: { echo } } of [cathedral, cafe]) for (const k of ['len', 'fall', 'bright', 'dim', 'near', 'ring']) assert.ok(echo[k] > 0, k);
  assert.equal(cathedral.sound.bell, true);
  assert.equal(cafe.sound.bell, false);
  assert.ok(cafe.sound.echo.len < 1.5);
});
test('the midnight moon and the candle order stay with the cathedral', () => {
  assert.equal(cathedral.eggs, true);
  assert.equal(cafe.eggs, false);
});
