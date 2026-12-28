// Transit hub, Brussels: the signs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROUTES } from '../transit/src/brussels/buses.ts';
import { BOXES, DECK, HALL, STREET } from '../transit/src/brussels/dims.ts';
import { FLOORS } from '../transit/src/brussels/floors.ts';
import { offRoads } from '../transit/src/brussels/lamps.ts';
import { HALTS, PLATFORMS, ROADS, TRACKS } from '../transit/src/brussels/map.ts';
import { BOARDS, footOf, ROAD_SIGNS, SCREENS } from '../transit/src/brussels/signs.ts';
import { nearest, within } from '../transit/src/lines.ts';
import { poseAt } from '../transit/src/ways.ts';

test('each platform with stairs has its two track numbers, on the side where each track lies', () => {
  for (const { tracks, line } of PLATFORMS) {
    const n = tracks.split(', ').map(Number);
    if (n[0] < 5) continue;
    const own = BOARDS.filter(b => b.marks.includes(n[0]) && b.y > DECK.platform);
    assert.ok(own.length >= 3, tracks);
    for (const b of own) {
      assert.ok(within([b.x, b.z], line) || b.x > -28.1, tracks);
      // The first number is the track of lower z. A reader sees it on the right when the board looks along x.
      const u = b.marks.indexOf(n[0]) - b.marks.indexOf(n[1]);
      assert.equal(Math.sign(u), Math.sign(b.dx), tracks);
      if (b.back) assert.equal(Math.sign(b.back.indexOf(n[0]) - b.back.indexOf(n[1])), -Math.sign(b.dx));
    }
  }
});

test('every board hangs over the heads, and clear of the trains', () => {
  for (const b of [...BOARDS, ...SCREENS]) {
    const floor = b.y > DECK.platform ? DECK.platform : b.y > 0 ? STREET.walk : b.y > HALL ? HALL : null;
    if (floor !== null) assert.ok(b.y - b.high / 2 > floor + 2.05, `${b.x}, ${b.z}: ${b.y - b.high / 2 - floor}`);
    if (b.y > DECK.platform && b.dx) for (const t of TRACKS) assert.ok(nearest(t, [b.x, b.z]).d > b.wide / 2 + BOXES.train.wide / 2, `${b.x}, ${b.z}`);
    if (b.hang) assert.ok(b.hang > b.y + b.high / 2 - 0.01, `${b.x}, ${b.z}`);
    assert.ok(Math.abs(Math.hypot(b.dx, b.dz) - 1) < 1e-9);
  }
});

test('the road signs stand beside the road, in nobody\'s way', () => {
  const pose = {};
  assert.ok(ROAD_SIGNS.filter(s => s.kind === 'crossing').length > 9 && ROAD_SIGNS.some(s => s.kind === 'closed') && ROAD_SIGNS.filter(s => s.kind === 'stop').length > 8);
  for (const s of ROAD_SIGNS) {
    const at = [s.x, s.z];
    // The platforms of the trams lie within the trams' own ground.
    assert.ok(footOf(s) > 0.2 ? HALTS.some(l => within(at, l)) : offRoads(at) > 0.25, `${s.kind} at ${at}`);
    for (const { line } of ROADS) assert.ok(nearest(line, at).d > 1.2, `a car at ${at}`);
    for (const r of ROUTES) for (let i = 0; i < 400; i++) { poseAt(r, i, pose); assert.ok(Math.hypot(pose.x - s.x, pose.z - s.z) > 1.4, `a bus at ${at}`); }
    for (const f of Object.values(FLOORS)) if (Math.abs(f.y - 0.15) < 0.01) assert.ok(!f.inside(...at), `${at}`);
    assert.ok(footOf(s) >= STREET.walk);
  }
});
