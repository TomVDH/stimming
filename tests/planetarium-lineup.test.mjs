// Planetarium: camera and filter lineup ids against their source records.
// Run: node --test tests/planetarium-lineup.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { WHEEL, HERE } from '../planetarium/src/ui/lineup.ts';
import { PROBE_LOOKS, PROBE_BANDS } from '../shared/probecam.ts';
import { WORLDS } from '../planetarium/src/world/bodies.ts';

const cameras = new Set(PROBE_LOOKS.map(look => look.id));
const bands = new Set(PROBE_BANDS.map(band => band.id));

test('every camera has one wheel with known, unique band ids', () => {
  assert.deepEqual(Object.keys(WHEEL).sort(), [...cameras].sort());
  for (const [camera, wheel] of Object.entries(WHEEL)) {
    assert.ok(cameras.has(camera), `unknown camera: ${camera}`);
    assert.ok(wheel.length > 0, `${camera} has an empty wheel`);
    assert.equal(new Set(wheel).size, wheel.length, `${camera} repeats a band`);
    for (const band of wheel) assert.ok(bands.has(band), `${camera}: unknown band ${band}`);
  }
});

test('every world has a lineup of known cameras with wheels', () => {
  assert.deepEqual(Object.keys(HERE).sort(), Object.keys(WORLDS).sort());
  for (const [world, lineup] of Object.entries(HERE)) {
    assert.ok(world in WORLDS, `unknown world: ${world}`);
    assert.equal(new Set(lineup).size, lineup.length, `${world} repeats a camera`);
    for (const camera of lineup) {
      assert.ok(cameras.has(camera), `${world}: unknown camera ${camera}`);
      assert.ok(WHEEL[camera], `${world}: ${camera} has no wheel`);
    }
  }
});
